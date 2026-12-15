from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from tempfile import TemporaryDirectory
import sys,json,pymupdf
root=Path(__file__).resolve().parents[1]
out=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else None
url=(out/'家庭回忆录.html' if out else root/'apps/book/index.html').as_uri()
with TemporaryDirectory() as tmp,sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 errors=[]
 def tab():
  p=b.new_page(viewport={'width':360,'height':810})
  p.context.set_offline(True)
  p.set_default_timeout(4500)
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto(url)
  return p
 def download(p,id):
  with p.expect_download() as dl:p.click('#'+id)
  return dl.value.path().read_bytes()
 def load(p,obj):
  p.set_input_files('#backup-load',{'name':'family.json','mimeType':'application/json','buffer':json.dumps(obj).encode()})
 def restore(p,obj):
  load(p,obj)
  with p.expect_navigation():p.click('#backup-apply')
 def openbook(p):
  p.click('#edition')
  expect(p.locator('#edition-print')).to_be_enabled()
 def attach(p,i,photo,caption):
  p.locator('#edition-list input[type=file]').nth(i).set_input_files(root/'exhibit'/(photo+'-small.jpg'))
  expect(p.locator('#edition-list [role=status]').nth(i)).to_have_text('已保存到本机')
  p.locator('#edition-list input[type=text]').nth(i).fill(caption)
  expect(p.locator('#edition-print')).to_be_enabled()
 p=tab()
 p.fill('#nick','旧日来信')
 for author,place,story in [('外婆','窗前','每个周末我都在窗边写信。写到一半，茶就凉了。'),('妈妈','巷口','那家小店的味道，我到现在还记得。')]:
  p.fill('#author',author);p.fill('#place',place);p.fill('#note',story);p.click('#put')
 openbook(p)
 attach(p,0,'year','午后的书桌')
 attach(p,1,'food','巷口的一碗面')
 assert p.evaluate('document.querySelector("#edition-modal").scrollWidth<=document.querySelector("#edition-modal").clientWidth')
 p.click('#edition-close')
 p.click('#more details summary')
 relay=download(p,'send')
 assert b'data:image' not in relay and '午后的书桌' not in relay.decode()
 p.click('#backup summary')
 backup=json.loads(download(p,'backup-save'))
 pics=backup['data']['storyPhotos']
 assert len(pics)==2 and pics[0]['src']!=pics[1]['src']
 q=tab();q.click('#backup summary')
 restore(q,backup)
 openbook(q)
 assert q.locator('#edition-list input[type=text]').evaluate_all('els=>els.map(x=>x.value)')==['午后的书桌','巷口的一碗面']
 page=download(q,'edition-save')
 path=Path(tmp)/'book.html';path.write_bytes(page)
 reader=tab();reader.goto(path.as_uri())
 assert reader.locator('article figure img').evaluate_all('els=>els.map(x=>x.naturalWidth>0&&x.src)')==[x['src'] for x in pics]
 pdf=reader.pdf(prefer_css_page_size=True,print_background=True)
 with pymupdf.open(stream=pdf,filetype='pdf') as doc:
  assert len(doc)==3,len(doc)
  for i,x in enumerate(pics,1):
   assert x['caption'] in doc[i].get_text() and doc[i].get_images()
 if out and '--sample' in sys.argv:
  (out/'旧日来信-配图虚构样册.pdf').write_bytes(pdf)
  (out/'旧日来信-配图虚构样册.html').write_bytes(page)
 q.locator('#edition-list input[type=checkbox]').first.uncheck()
 subset=download(q,'edition-save').decode()
 assert pics[0]['src'] not in subset and '午后的书桌' not in subset and pics[1]['src'] in subset
 picker=q.locator('#edition-list input[type=file]').last
 picker.set_input_files({'name':'bad.jpg','mimeType':'image/jpeg','buffer':b'not an image'})
 expect(q.locator('#edition-list [role=status]').last).to_contain_text('无法读取')
 assert pics[1]['src'] in download(q,'edition-save').decode()
 q.evaluate("() => {window.saveFn=Storage.prototype.setItem; Storage.prototype.setItem=()=>{throw Error('quota')}}")
 picker.set_input_files(root/'exhibit/pet-small.jpg')
 expect(q.locator('#edition-list [role=status]').last).to_contain_text('原记录已保留')
 assert pics[1]['src'] in download(q,'edition-save').decode()
 q.evaluate('() => {Storage.prototype.setItem=window.saveFn}')
 attach(q,1,'pet','替换题注')
 assert pics[1]['src'] not in download(q,'edition-save').decode()
 q.get_by_text('移除配图',exact=True).last.click()
 assert '替换题注' not in download(q,'edition-save').decode()
 q.click('#edition-close')
 q.locator('#notes').get_by_text('移除',exact=True).first.click()
 q.click('#backup summary')
 assert json.loads(download(q,'backup-save'))['data']['storyPhotos']==[]
 q.get_by_text('撤销',exact=True).click()
 assert len(json.loads(download(q,'backup-save'))['data']['storyPhotos'])==1
 bad=json.loads(json.dumps(backup))
 bad['data']['storyPhotos'][0]['src']='data:image/jpeg;base64,/9j/AAAA'
 load(q,bad)
 expect(q.locator('#backup-info')).to_contain_text('无法读取')
 assert q.is_hidden('#backup-apply')
 del backup['data']['storyPhotos']
 restore(q,backup)
 openbook(q)
 assert q.locator('#edition-list img:visible').count()==0
 assert not errors,errors
 print('PHOTO PASS')
 b.close()
