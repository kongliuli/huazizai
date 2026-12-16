from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,pymupdf
out=Path(sys.argv[1]);out.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 for w,url in [(320,Path('tools/化自在工具箱.html').resolve().as_uri()),(1366,sys.argv[2] if len(sys.argv)>2 else Path('tools/index.html').resolve().as_uri())]:
  t=b.new_page(offline=url.startswith('file:'),viewport={'width':w,'height':810})
  t.set_default_timeout(7000);t.goto(url+'#5',timeout=60000)
  t.fill('#tool textarea','春风吹绿了河岸，燕子飞过屋檐。\n我把 SECRET 写在纸上。')
  t.fill('[name=words]','春风，燕子，SECRET')
  t.click('#word-blank');t.click('#recite')
  fields=t.locator('.gap-paper input')
  assert fields.count()==3
  fields.first.fill('春风');fields.nth(1).fill('雨燕')
  t.click('#grade')
  assert t.locator('#tool .result [role=status] span').all_text_contents()==['答对 1 / 3 题','答错 1','未答 1']
  t.locator('.gap-paper').evaluate("e=>e.scrollIntoView({block:'center'})")
  t.screenshot(path=str(out/f'grade{w}.png'))
  assert t.evaluate('document.documentElement.scrollWidth<=innerWidth')
  t.click('#retry')
  assert fields.count()==2 and 'SECRET' not in t.inner_text('.gap-paper')
  fields.first.fill('燕子');fields.last.fill('SECRET')
  t.click('#grade')
  assert '答对 2 / 2' in t.inner_text('#tool') and t.is_hidden('#retry')
  fields.last.fill('wrong')
  assert 'SECRET' not in t.inner_text('.gap-paper')
  t.click('#again')
  assert fields.count()==3 and not fields.first.input_value()
  t.click('#recite')
  for n in [1,2]:
   if n==2:t.get_by_label('附上单独答案页').check()
   pdf=t.pdf(path=str(out/f'practice{n}.pdf'),prefer_css_page_size=True)
   with pymupdf.open(stream=pdf,filetype='pdf') as doc:
    assert len(doc)==n and 'SECRET' not in doc[0].get_text()
    if n==2:assert 'SECRET' in doc[1].get_text()
  print(w,'PASS',flush=True)
