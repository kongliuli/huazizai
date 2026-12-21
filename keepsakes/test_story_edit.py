from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
root=Path(__file__).resolve().parents[1]
out=Path(sys.argv[1]) if len(sys.argv)>1 else Path('/tmp/keepsakes-story-edit-shots')
out.mkdir(parents=True,exist_ok=True)
url=sys.argv[2] if len(sys.argv)>2 else ((out/'家庭回忆录.html') if len(sys.argv)>1 else root/'apps'/'book'/'index.html').resolve().as_uri()
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 t=b.new_page(offline=url.startswith('file:'),viewport={'width':320,'height':810})
 t.set_default_timeout(6000)
 t.goto(url,timeout=60000)
 for text in ['石榴树开了花。','树下摆了两把竹椅。']:
  t.fill('#author','外婆');t.fill('#place','石榴巷');t.fill('#note',text);t.click('#put')
 t.click('#edition')
 t.locator('#edition-list input[type=file]').first.set_input_files(Path('exhibit/book-small.jpg').resolve())
 t.locator('#edition-list img:visible').first.wait_for()
 src=t.locator('#edition-list img:visible').first.get_attribute('src')
 t.locator('#edition-list input[type=text]').first.fill('院子里的夏天')
 t.click('#edition-close')
 t.fill('#note','保留未完成的新草稿')
 def edit():t.locator('#notes').get_by_text('编辑',exact=True).first.click()
 edit()
 t.fill('#rev-text','树下摆了两把竹椅。')
 assert t.is_disabled('#rev-save')
 t.fill('#rev-name','外公')
 t.fill('#rev-place','南院')
 t.fill('#rev-text','石榴树开花那天，外婆搬来两把竹椅。我们在树下乘凉，听收音机里唱的戏。')
 for w in [320,1366]:
  t.set_viewport_size({'width':w,'height':810})
  assert t.eval_on_selector('#story-edit','e=>e.scrollWidth<=e.clientWidth')
  t.screenshot(path=str(out/f'edit{w}.png'))
 t.click('#rev-save')
 assert t.input_value('#note')=='保留未完成的新草稿'
 assert '外公说' in t.inner_text('#notes'),t.inner_text('#rev-info') if t.is_visible('#rev-info') else ''
 t.reload(timeout=60000)
 assert '南院' in t.inner_text('#notes')
 t.click('#edition')
 assert t.locator('#edition-list img:visible').first.get_attribute('src')==src
 assert t.locator('#edition-list input[type=text]').first.input_value()=='院子里的夏天'
 with t.expect_download() as d:t.click('#edition-save')
 html=d.value.path().read_text('utf8')
 assert '外公说' in html and src in html and '院子里的夏天' in html and '石榴树开了花。' not in html
 t.click('#edition-close')
 edit();t.fill('#rev-text','新内容')
 t.evaluate("()=>{window.__origSetItem=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw new DOMException('Quota exceeded','QuotaExceededError')}}")
 t.click('#rev-save')
 assert '未能保存' in t.inner_text('#rev-info') and '本地存储不可用或已满' in t.inner_text('#rev-info') and '记录已变更' not in t.inner_text('#rev-info') and '外公说' in t.inner_text('#notes')
 t.once('dialog',lambda d:d.accept())
 t.click('#rev-cancel')
 # Post-quota add-story must not mutate state.notes or cause false concurrent-edit conflict on subsequent edit
 t.fill('#note','配额已满时新增的故事')
 t.click('#put')
 assert '本地存储不可用或已满' in t.inner_text('#toast')
 assert t.input_value('#note')=='配额已满时新增的故事'
 assert '配额已满时新增的故事' not in t.inner_text('#notes')
 edit();t.fill('#rev-text','配额后尝试编辑')
 t.click('#rev-save')
 assert '未能保存' in t.inner_text('#rev-info') and '本地存储不可用或已满' in t.inner_text('#rev-info') and '记录已变更' not in t.inner_text('#rev-info')
 t.once('dialog',lambda d:d.accept())
 t.click('#rev-cancel')
 # Failed debounced save (checklist toggle) must also report storage failure instead of concurrent-edit conflict
 t.locator('#editor section button').first.click()
 t.wait_for_timeout(400)
 edit();t.fill('#rev-text','防抖保存失败后再编辑')
 t.click('#rev-save')
 assert '未能保存' in t.inner_text('#rev-info') and '本地存储不可用或已满' in t.inner_text('#rev-info') and '记录已变更' not in t.inner_text('#rev-info')
 t.once('dialog',lambda d:d.accept())
 t.click('#rev-cancel')
 # Genuine cross-tab concurrent edit must still report concurrent-edit conflict
 t.evaluate("()=>{Storage.prototype.setItem=window.__origSetItem}")
 t.reload(timeout=60000)
 t.evaluate("""()=>{
  const data=JSON.parse(localStorage.getItem('book-v1'))
  data.notes.push('另一个标签页新增的故事')
  if(Array.isArray(data.storyDates))data.storyDates.push('')
  localStorage.setItem('book-v1',JSON.stringify(data))
 }""")
 edit();t.fill('#rev-text','跨标签页冲突编辑')
 t.click('#rev-save')
 assert '记录已变更，请复制当前文字并刷新后重试。' in t.inner_text('#rev-info')
 print('STORY EDIT PASS')
