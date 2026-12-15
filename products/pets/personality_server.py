"""Local-only AI image adapter. No secrets or original photos in client requests."""
import base64
import json
import os
import threading
import urllib.request
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
PATH = '/api/personality'
lock = threading.Lock()


def generate(data):
    payload = json.dumps(dict(model=os.environ.get('PET_IMAGE_MODEL', 'gpt-image-1.5'),
                              prompt=data['prompt'], n=1, size='1536x1024', output_format='png')).encode()
    req = urllib.request.Request('https://api.openai.com/v1/images/generations', data=payload,
        headers={'Authorization': 'Bearer ' + os.environ['OPENAI_API_KEY'], 'Content-Type': 'application/json'})
    with urllib.request.urlopen(req, timeout=145) as res:
        raw = json.load(res)['data'][0]['b64_json']
    return base64.b64decode(raw, validate=True)


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def log_message(self, *args):
        pass

    def reply(self, code, content=b'', mime='application/json'):
        self.send_response(code)
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Type', mime)
        self.send_header('Content-Length', str(len(content)))
        self.end_headers()
        self.wfile.write(content)

    def do_GET(self):
        if self.path == PATH:
            self.reply(200, json.dumps({'configured': bool(os.environ.get('OPENAI_API_KEY'))}).encode())
            return
        super().do_GET()

    def list_directory(self, path):
        self.send_error(404)

    def do_POST(self):
        host = '127.0.0.1:' + str(self.server.server_port)
        if self.path != PATH or self.headers.get('Host') != host or self.headers.get('Origin') != 'http://' + host:
            return self.reply(403)
        if not os.environ.get('OPENAI_API_KEY'):
            return self.reply(503)
        try:
            size = int(self.headers.get('Content-Length', '0'))
            if not 0 < size <= 4096 or self.headers.get_content_type() != 'application/json':
                return self.reply(400)
            data = json.loads(self.rfile.read(size))
            if not isinstance(data, dict) or set(data) != {'species','prompt'}:
                return self.reply(400)
            if data['species'] not in ('cat','dog') or not isinstance(data['prompt'],str):
                return self.reply(400)
            if not data['prompt'].startswith('横版3:2手绘水彩插画') or len(data['prompt']) > 600:
                return self.reply(400)
        except (ValueError, TypeError):
            return self.reply(400)
        if not lock.acquire(False):
            return self.reply(429)
        try:
            image = generate(data)
            if not image.startswith(b'\x89PNG\r\n\x1a\n'):
                return self.reply(502)
            self.reply(200, image, 'image/png')
        except Exception:
            self.reply(502)
        finally:
            lock.release()


if __name__ == '__main__':
    with ThreadingHTTPServer(('127.0.0.1', int(os.environ.get('PET_PORT','8765'))), Handler) as server:
        print(f'http://127.0.0.1:{server.server_port}/#c/personality', flush=True)
        server.serve_forever()
