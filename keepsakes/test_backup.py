from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import sys,json
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 errors=[]
 for kind,name in zip(['food','year','pet','book'],['吃货图鉴','年度总结','毛孩子成就','家庭回忆录']):
  url=(Path(sys.argv[1])/(name+'.html') if len(sys.argv)>1 else root/'apps'/kind/'index.html').resolve().as_uri()
  a,c=[b.new_page(viewport={'width':360,'height':810}) for _ in range(2)]
  for p in (a,c):
   p.set_default_timeout(4000)
   p.on('pageerror',lambda e:errors.append(str(e)))
   p.context.set_offline(True)
   p.goto(url)
   p.click('#backup summary')
  if kind=='year':
   a.fill('textarea','当下');a.select_option('#yr','2025');a.fill('textarea','远行')
  else:
   a.locator('#editor section button').first.click()
   if kind=='pet':
    a.fill('#nick','阿宝');a.click('#new-pet');a.fill('#nick','小花')
    a.fill('#custom-pet','追蝴蝶');a.click('#add-pet')
   if kind=='book':
    a.fill('#note','春天的院子');a.click('#put')
  def backup(p):
   with p.expect_download() as d:p.click('#backup-save')
   return json.loads(d.value.path().read_bytes())
  before=backup(c);src=backup(a)
  assert before!=src
  def load(data):
   c.set_input_files('#backup-load',{'name':'test.json','mimeType':'application/json','buffer':json.dumps(data).encode()})
  load(dict(src,kind='other'))
  expect(c.locator('#backup-info')).to_contain_text('无法读取')
  load(dict(src,data={}))
  expect(c.locator('#backup-actions')).to_be_hidden()
  c.evaluate('''() => {
    window.__origGetItem = Storage.prototype.getItem
    Storage.prototype.getItem = function(){
     throw new DOMException('The operation is insecure.', 'SecurityError')
    }
  }''')
  load(src)
  expect(c.locator('#backup-info')).to_contain_text('当前浏览器禁用了本地存储')
  assert '无法读取' not in c.locator('#backup-info').inner_text()
  expect(c.locator('#backup-actions')).to_be_hidden()
  load(dict(src,kind='other'))
  expect(c.locator('#backup-info')).to_contain_text('无法读取')
  c.evaluate('() => { Storage.prototype.getItem = window.__origGetItem }')
  load(src)
  c.click('#backup-cancel')
  assert backup(c)==before
  load(src)
  with c.expect_navigation():c.click('#backup-apply')
  c.click('#backup summary')
  assert backup(c)==src
  assert c.evaluate('document.documentElement.scrollWidth<=360')
  load(before)
  c.evaluate('''() => {
    window.originalSet=Storage.prototype.setItem
    Storage.prototype.setItem=function(k,v){
     if(k.endsWith('-v1'))throw new Error('simulated quota')
     originalSet.call(this,k,v)
    }
  }''')
  c.click('#backup-apply')
  expect(c.locator('#backup-info')).to_contain_text('未替换')
  c.evaluate('() => {Storage.prototype.setItem=originalSet}')
  assert backup(c)==src
  c.click('#backup-undo')
  with c.expect_navigation():c.click('#backup-apply')
  c.click('#backup summary')
  assert backup(c)==before
  print(kind,'PASS')
  a.close();c.close()
 assert not errors,errors
 b.close()
