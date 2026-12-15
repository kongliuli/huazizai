"""Local-only generation and optional image editing. Set PET_EDIT_MODULE to opt in."""
import importlib
from email.parser import BytesParser
from email.policy import default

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


adapter = importlib.import_module(os.environ['PET_EDIT_MODULE']).edit if os.environ.get('PET_EDIT_MODULE') else None


def fields(headers, stream):
    size = int(headers.get('Content-Length','0'))
    if not 0 < size <= 18*1024*1024 or headers.get_content_type() != 'multipart/form-data':
        raise ValueError
    msg = BytesParser(policy=default).parsebytes(
        ('Content-Type: '+headers['Content-Type']+'\r\n\r\n').encode()+stream.read(size))
    values = {}
    for part in msg.iter_parts():
        key = part.get_param('name', header='content-disposition')
        if key in values or key not in ('prompt','image') or part.is_multipart():
            raise ValueError
        values[key] = part.get_payload(decode=True)
    prompt = values.get('prompt',b'').decode().strip()
    if not 1 <= len(prompt) <= 1600:
        raise ValueError
    image = values.get('image')
    if image is not None and (not image.startswith(b'\x89PNG\r\n\x1a\n') or
        any(not 0 < int.from_bytes(image[i:i+4],'big') <= 2048 for i in (16,20))):
        raise ValueError
    return prompt, image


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

    def send_head(self):
        path = Path(self.translate_path(self.path)).resolve()
        if (not path.is_relative_to(ROOT) or any(c.startswith('.') for c in path.relative_to(ROOT).parts)
                or (path != ROOT and path.suffix not in ('.html','.css','.js','.png','.webp','.jpg'))):
            self.send_error(404)
            return
        return super().send_head()

    def do_GET(self):
        if self.path == PATH:
            self.reply(200, json.dumps({'configured': bool(os.environ.get('OPENAI_API_KEY')), 'edit': callable(adapter)}).encode())
            return
        super().do_GET()

    def list_directory(self, path):
        self.send_error(404)

    def do_POST(self):
        host = '127.0.0.1:' + str(self.server.server_port)
        if self.path not in (PATH, PATH+"/edit") or self.headers.get('Host') != host or self.headers.get('Origin') != 'http://' + host:
            return self.reply(403)
        if self.path == PATH+'/edit':
            if not callable(adapter):
                return self.reply(503)
            try:
                prompt, source = fields(self.headers,self.rfile)
                if source is None:
                    return self.reply(400)
            except (ValueError, TypeError, AttributeError):
                return self.reply(400)
            return self.run_generation(lambda: adapter(image=source, prompt=prompt))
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
            if not data['prompt'].strip() or len(data['prompt']) > 1600:
                return self.reply(400)
        except (ValueError, TypeError):
            return self.reply(400)
        self.run_generation(lambda: generate(data))

    def run_generation(self, task):
        if not lock.acquire(False):
            return self.reply(429)
        try:
            image = task()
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
