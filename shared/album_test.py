import sys,json,subprocess,tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(tempfile.mkdtemp(prefix='hzz-album-'))
for mode in ('auto','memory'):
 config=json.loads(Path('shared/example-albums.json').read_text('utf8'))
 config['namespace']='album-'+mode
 for row in config['products']:
  k=row['id']
  row['storage']={k+('.negatives' if k=='film' else '.records'):mode}
 file=root/(mode+'.json')
 file.write_text(json.dumps(config),encoding='utf8')
 subprocess.run(['node','shared/delivery.mjs','build',str(file),str(root/mode)],check=True)
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge')
 for mode in ('auto','memory'):
  for k in ('film','food','book','year','pet'):
   t=b.new_page(offline=True,viewport={'width':375,'height':812})
   t.set_default_timeout(5500)
   errors=[]
   t.on('pageerror',lambda e:errors.append(str(e)))
   t.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
   t.goto((root/mode/(k+'.html')).as_uri())
   assert t.evaluate("document.documentElement.scrollWidth<=innerWidth")
   if k=='film':
    t.click('#neg-store');t.fill('#negative-name','暗房一号');t.click('#negative-ok')
    t.locator('#reel-count').filter(has_text='1 份').wait_for()
    t.click('#reels');t.click('.re-open');t.click('#negative-ok')
    t.wait_for_selector('#drawer',state='hidden')
    t.click('#save')
    with t.expect_download() as d:t.click('#download')
    assert d.value.path().read_bytes()[:4]==b'\x89PNG'
    t.reload()
    if mode=='auto':t.locator('#reel-count').filter(has_text='1 份').wait_for()
    else:assert '1 份' not in t.inner_text('#reel-count')
   else:
    if k=='year':t.locator('textarea:visible').first.fill('往事')
    if k=='food':t.locator('.item-grid button:visible').first.click()
    if k in ('book','pet'):t.fill('#nick','往事')
    t.click('#backup summary')
    with t.expect_download() as d:t.click('#backup-save')
    file=d.value.path()
    key='hzz-delivery:album-'+mode+':'+k+'-v1'
    stored=t.evaluate('key=>localStorage.getItem(key)',key)
    assert bool(stored)==(mode=='auto'),(k,mode,stored)
    t.reload();t.click('#backup summary');t.set_input_files('#backup-load',file)
    t.click('#backup-apply')
    t.wait_for_selector('#backup-apply',state='hidden')
    t.click('#backup summary')
    with t.expect_download() as d:t.click('#backup-save')
    after=json.loads(d.value.path().read_text('utf8'))
    before=json.loads(file.read_text('utf8'))
    assert ('往事' in json.dumps(before['data'],ensure_ascii=False)) if k!='food' else bool(before['data']['items'])
    assert before.get('data',before)==after.get('data',after),(k,errors)
   print(mode,k,'passed',errors,flush=True)
   assert not errors
   t.close()
 b.close()
