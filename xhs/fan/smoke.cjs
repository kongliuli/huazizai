'use strict';
// node smoke.cjs path/to/index.html artifacts-directory [--host]
// Requires playwright-core and Edge. No real app account, network, or posting.
const { chromium } = require('playwright-core');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
const [, , entry, output, flag] = process.argv;
if (!entry || !output) throw Error('Supply index.html and an output directory');
const hosted = flag === '--host';
const compact = process.argv.includes('--compact');
const manual = process.argv.includes('--manual');
fs.mkdirSync(output, {recursive:true});
async function main() {
  const browser = await chromium.launch({channel:'msedge',headless:true});
  try {
    const context = await browser.newContext({
      viewport:compact?{width:360,height:720}:{width:390,height:844}, isMobile:true, hasTouch:true, deviceScaleFactor:2,
      offline:true, acceptDownloads:true
    });
    const errors = [];
    if(hosted) await context.addInitScript(() => {
      const files = {}, saves = [], comments = [], records = {};
      const old = document.createElement('canvas').toDataURL('image/jpeg');
      records.lacquer_fan_box_v2=JSON.stringify([{title:'旧扇',id:7,shape:'folding',palette:'蓝金',thumb:old}]);
      window.mock = {files,saves,comments,records};
      window.xhs = {
        launchOptions:{miniToolEnv:{buildVersion:9500000}},
        miniTool:{
          async writeTempFile({data}) {
            const filePath = 'mock://image-' + Object.keys(files).length + '.png';
            files[filePath] = data;
            return {filePath};
          },
          async saveImageToPhotosAlbum({filePath}) {saves.push(filePath); return {}},
          async interactionOpenApi(options) {comments.push(options); return {routed:true}},
          async getStorage({key}) {return {data:records[key] || ''}},
          async setStorage({key,data}) {records[key]=data;return {}},
          async vibrateShort() {}
        }
      };
    });
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => {if(m.type()==='error') errors.push(m.text())});
    const tap = selector => page.locator(selector).tap();
    const image = path.join(output,'poster.png');
    try {
      await page.goto(pathToFileURL(path.resolve(entry)).href);
      await tap('#stage-0');
      if (hosted && !compact && !manual && !process.argv.includes('--baseline')) {
        await tap('#extra');
        await page.locator('#bench-content button').filter({hasText:'我的扇匣'}).tap();
        assert.match(await page.locator('#fanbox-content').innerText(),/旧扇/);
        await tap('#fanbox-dialog .dialog-close');
        await tap('#library-btn');
        await page.locator('#folio-index button').filter({hasText:'金桂夜航'}).tap();
        await tap('#folio-edit');
        await tap('#extra');
        await page.locator('#bench-content button').filter({hasText:'留存水纹'}).tap();
        await tap('#water-save');
        await page.waitForFunction(()=>document.querySelector('#recipe-status').textContent.length>0);
        const status=await page.locator('#recipe-status').innerText();
        assert.match(status,/已留在/);
        const saved = await page.evaluate(()=>window.mock.records);
        console.log('Storage lengths',Object.values(saved).map(s=>s.length));
        await page.addInitScript(data=>window.addEventListener('DOMContentLoaded',()=>Object.assign(window.mock.records,data)),saved);
        await page.reload();
        await tap('#stage-0');
        await tap('#extra');
        await page.locator('#bench-content button').filter({hasText:'留存水纹'}).tap();
        await tap('.resume-water');
        await page.waitForFunction(()=>!document.querySelector('#water-book').open);
        assert.match(await page.locator('#toast-pill').innerText(),/水面已恢复/);
      }
      await tap('#library-btn');
      await page.locator('#folio-index button').filter({hasText:'金桂夜航'}).tap();
      assert.equal(await page.locator('#folio-name').innerText(),'金桂夜航');
      await tap('#folio-apply');
      if (compact) await tap('#card-folding'); else await tap('#card-round');
      assert.equal(await page.locator(compact?'#card-folding':'#card-round').getAttribute('aria-pressed'),'true');
      await tap('#btn-to-step3');
      if (compact) await tap('[data-method=rotate]');
      if(manual) {
        await tap('[data-method=free]');
        const box=await page.locator('#dip-canvas').boundingBox();
        const x=box.x+box.width/2,y=box.y+box.height*0.2;
        await page.mouse.move(x,y);
        await page.mouse.down();
        await page.mouse.move(x-30,y+box.height*0.32,{steps:15});
        await page.mouse.up();
        await page.mouse.down();
        await page.mouse.move(x+30,y+box.height*0.39,{steps:8});
        await page.mouse.up();
        assert.equal(await page.locator('#btn-start-dip').getAttribute('aria-label'),'收扇');
      }
      await tap('#btn-start-dip');
      if (compact) {
        await tap('#catch-light');
        await tap('#btn-open-inscription');
        await page.locator('#input-title').fill('春雨');
        await tap('#btn-confirm-inscription');
      }
      await tap('#btn-to-step6');
      await page.waitForFunction(() => document.querySelector('#poster-preview-img').naturalWidth === 1080);
      await page.screenshot({path:path.join(output,'mounted.png')});
      if(manual) {
        await tap('#stage-6 .ink-launch');
        await tap('#ink-all');
        await page.waitForFunction(()=>window.mock.saves.length===1);
        const sheet=await page.evaluate(()=>window.mock.saves.pop());
        const data=Buffer.from(sheet.split(',')[1],'base64');
        assert.deepEqual([data.readUInt32BE(16),data.readUInt32BE(20)],[1440,1920]);
        fs.writeFileSync(path.join(output,'folio.png'),data);
        await tap('#ink-studio .close-studio');
      }
      if(hosted) {
        await tap('#collect-fan');
        await page.waitForFunction(() => window.mock.records.lacquer_fan_box_v2);
        const rows = await page.evaluate(()=>JSON.parse(window.mock.records.lacquer_fan_box_v2));
        assert.equal(rows[0].shape,compact?'folding':'round');
        assert.equal(rows[1].title,'旧扇');
        await page.evaluate(()=>document.querySelector('#btn-save-work').click());
        assert.equal(await page.evaluate(()=>window.mock.saves.length),0);
        await page.evaluate(()=>{
          const sdk=window.xhs.miniTool,save=sdk.saveImageToPhotosAlbum;
          sdk.saveImageToPhotosAlbum=()=>{sdk.saveImageToPhotosAlbum=save;throw Error('permission denied')};
        });
        await tap('#btn-save-work');
        await page.waitForFunction(()=>document.querySelector('#toast-pill').textContent.includes('权限'));
        await tap('#btn-save-work');
        await page.waitForFunction(() => window.mock.saves.length === 1);
        await tap('#btn-share-work');
        await page.evaluate(()=>{
          const sdk=window.xhs.miniTool,comment=sdk.interactionOpenApi;
          sdk.interactionOpenApi=()=>{sdk.interactionOpenApi=comment;return {routed:false}};
        });
        await tap('#btn-publish-comment');
        await page.waitForFunction(()=>document.querySelector('.web-status').textContent.includes('未打开'));
        assert.equal(await page.evaluate(()=>window.mock.saves.length),1);
        await tap('#btn-publish-comment');
        await page.waitForFunction(() => window.mock.comments.length === 1);
        const info = await page.evaluate(() => {
          const {comments,files,saves}=window.mock;
          const {action,content,media_bean}=comments[0].payload;
          return {action,content,saved:saves[0],shared:files[media_bean[0].cover_image_url]};
        });
        assert.equal(info.action,'post_comment');
        assert.match(info.content,compact?/春雨.*折扇/:/团扇/);
        assert.equal(info.saved,info.shared);
        assert.match(info.saved,/^data:image\/png;base64,/);
        fs.writeFileSync(image,Buffer.from(info.saved.split(',')[1],'base64'));
      } else {
        const [download] = await Promise.all([page.waitForEvent('download'),tap('#btn-save-work')]);
        await download.saveAs(image);
      }
      const png = fs.readFileSync(image);
      assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
      assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[1080,1440]);
      assert.deepEqual(errors,[]);
      console.log('PASS',hosted?'mock album, storage and comment':'download',compact?'春雨 折扇 1080×1440':'金桂夜航 团扇 1080×1440',png.length,'bytes');
    } catch(error) {
      console.error('stage',await page.locator('.stage.is-active').getAttribute('id',{timeout:1500}).catch(()=>null),errors);
      await page.screenshot({path:path.join(output,'failure.png')});
      throw error;
    }
  } finally { await browser.close(); }
}
main().catch(e=>{console.error(e);process.exitCode=1});
