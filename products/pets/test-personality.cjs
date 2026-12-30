// Run with node test-personality.cjs; no packages or service needed.
const assert=require('node:assert/strict')
global.window=global
require('./personality-data.js')
require('./personality-scenes.js')
// Independent expectations from the original role sheet and world map.
const expected={
 '1111':['贴身探险队长','月背领航员'],'1110':['随行小旋风','见习驭风师'],
 '1101':['怀里来的鉴定师','气味调查员'],'1100':['膝边见习侦探','水巷乘客'],
 '1011':['客厅陪练员','巡演队长'],'1010':['熟路小跟班','随行向导'],
 '1001':['靠枕征用官','机械造梦师'],'1000':['袖口暖手宝','守灯侍从'],
 '0111':['远征发起人','潮间拾星者'],'0110':['自由巡游员','檐上飞客'],
 '0101':['开箱监理','后台探员'],'0100':['角落收藏家','咒语保管员'],
 '0011':['定点发车员','蒸汽车长'],'0010':['客厅替补飞毛腿','候补队员'],
 '0001':['隔座点名官','当班店长'],'0000':['窗边老住客','旧书看守']
}
const codes=Object.keys(expected).sort()
assert.deepEqual(petQuiz.roles.map(r=>r.code).sort(),codes)
for(const species of ['cat','dog']){
 const bank=petQuiz.questions[species]
 assert.equal(bank.length,20)
 const isCat=species==='cat'
 assert.deepEqual(Object.keys(petScenes[species]).sort(),codes)
 const qid=n=>(isCat?'C':'D')+String(n).padStart(2,'0')
 const first=[1,6,11,16,2,7,12,17,3,8,13,18]
 const score=answers=>petQuiz.score(species,answers)
 for(const r of petQuiz.roles){
  const scene=petScenes[species][r.code]
  const [name,role]=expected[r.code]
  assert.equal(r.name,name)
  assert.equal(scene.role,role)
  for(const k of ['code','theme','place','role'])assert.equal(scene[k],r[k])
  for(const k of ['intro','position','action','prop'])assert.ok(scene[k].trim())
  for(const k of ['position','action','prop'])assert.ok(scene.scene.includes(scene[k]))
  assert.notEqual(scene.scene,petScenes[isCat?'dog':'cat'][r.code].scene)
  assert.ok(scene.prompt.includes(scene.scene))
  assert.ok(scene.prompt.includes('单只'+(isCat?'猫咪':'狗狗')+'扮演'+r.place+'的'+role))
  assert.ok(scene.prompt.includes((isCat?'家猫':'犬类')+'骨架和四足体态'))
  assert.doesNotMatch(scene.prompt,isCat?/狗狗|犬类/:/猫咪|家猫/)
  for(const constraint of ['横版3:2','主体全身','毛色、体型和斑纹','无其他角色、文字、水印或边框']){
   assert.ok(scene.prompt.includes(constraint),species+' '+r.code+' '+constraint)
  }
  const answers=[]
  for(let j=0;j<12;j++){
   const {next}=petQuiz.score(species,answers)
   assert.equal(next.id,qid(first[j]))
   assert.equal(next.axis,j%4)
   answers.push({id:next.id,value:Number(r.code[next.axis])})
  }
  const result=petQuiz.score(species,answers)
  assert.equal(result.code,r.code)
  assert.equal(result.next,null)
  assert.equal(result.compatible.length,1)
  assert.equal(result.compatible[0].name,name)
 }
 // Every axis can request its first reserve, stop immediately or ask its second.
 for(let axis=0;axis<4;axis++){
  const answers=first.map((n,i)=>({id:qid(n),value:i%4===axis?[1,'skip','same'][Math.floor(i/4)]:0}))
  const pending='0'.repeat(axis)+'*'+'0'.repeat(3-axis)
  const one=pending.replace('*','1')
  const reserve=qid(axis*5+4),last=qid(axis*5+5)
  const before=score(answers)
  assert.equal(before.code,pending)
  assert.deepEqual(before.axes[axis],{one:1,zero:0})
  assert.equal(before.next.id,reserve)
  answers.push({id:reserve,value:0,star:true})
  const tied=score(answers)
  assert.equal(tied.next.id,last)
  assert.deepEqual(tied.axes[axis],{one:1,zero:1})
  answers.push({id:last,value:'same'})
  const unresolved=score(answers)
  assert.equal(unresolved.next,null)
  assert.equal(unresolved.code,pending)
  assert.deepEqual(unresolved.compatible.map(x=>x.code).sort(),['0000',one])
  answers.pop()
  assert.deepEqual(score(answers),tied)
  answers.push({id:last,value:0})
  assert.equal(score(answers).code,'0000')
  answers.pop()
  answers.pop()
  assert.deepEqual(score(answers),before)
  answers.push({id:reserve,value:1})
  assert.equal(score(answers).code,one)
  assert.equal(score(answers).next,null)
 }
 // All 20 neutral answers exhaust the bank without manufacturing evidence.
 const neutral=[]
 for(const n of [...first,4,5,9,10,14,15,19,20]){
  assert.equal(score(neutral).next.id,qid(n))
  neutral.push({id:qid(n),value:n%2?'same':'skip',star:true})
 }
 const unknown=score(neutral)
 assert.equal(unknown.next,null)
 assert.equal(unknown.compatible.length,16)
 assert.deepEqual(unknown.evidence,[])
 // Two stars on the same axis cannot crowd out a star on a different axis.
 const stars=first.map(n=>({id:qid(n),value:n===1?'skip':n===6?'same':n===13?0:1,star:[1,6,12,13,18].includes(n)}))
 const quote=(n,side)=>bank[n-1].text+' → '+bank[n-1][side]
 assert.deepEqual(score(stars).evidence,[quote(12,'one'),quote(18,'one')])
 stars.pop()
 assert.equal(score(stars).next.id,qid(18))
 stars.push({id:qid(18),value:0,star:true})
 assert.deepEqual(score(stars).evidence,[quote(12,'one'),quote(18,'zero')])
 assert.equal(score(stars).code,'1111')
 const skip=bank.map(q=>({id:q.id,value:'skip'}))
 assert.equal(petQuiz.score(species,skip).code,'****')
 const tie=bank.map(q=>({id:q.id,value:q.axis===0?'same':1}))
 assert.equal(petQuiz.score(species,tie).compatible.length,2)
}
const example=petQuiz.questions.cat.filter((_,i)=>i%5<3).map((q,i)=>({id:q.id,value:Number('110001000111'[i]),star:['C01','C18'].includes(q.id)}))
const result=petQuiz.score('cat',example)
assert.equal(result.code,'1001')
assert.ok(result.evidence[1].includes('顶你的手'))

// Regression checks for layout, arch portrait framing, standalone a11y/header, and bundle sync.
const fs=require('node:fs')
const os=require('node:os')
const path=require('node:path')
const {execFileSync}=require('node:child_process')
const jsSrc=fs.readFileSync(path.join(__dirname,'personality.js'),'utf8')
const cssSrc=fs.readFileSync(path.join(__dirname,'personality.css'),'utf8')
const packSrc=fs.readFileSync(path.join(__dirname,'pack-personality.cjs'),'utf8')
const standaloneHtml=fs.readFileSync(path.join(__dirname,'personality','index.html'),'utf8')
assert.ok(jsSrc.includes('<div class="startRow">'),'startPage should wrap nickname and start button in .startRow')
assert.ok(jsSrc.includes("img.classList.add('is-fallback')"),'fallback should apply semantic .is-fallback class')
assert.doesNotMatch(jsSrc,/img\.style\.borderRadius\s*=/,'fallback must not inject inline borderRadius')
assert.match(cssSrc,/\.persona \.pets img\{[^}]*object-fit:contain/,'transparent pet cutouts must keep object-fit:contain')
assert.match(cssSrc,/\.persona \.pets img\.is-fallback\{[^}]*border-radius:78px 78px 14px 14px[^}]*object-fit:cover/,'fallback portraits must use arch-matched border-radius and object-fit:cover')
assert.match(cssSrc,/@media\(min-width:640px\)\{[^}]*\.persona \.startRow/,'desktop startRow must switch to two columns at 640px')
for(const token of [
 'header{flex-wrap:nowrap',
 'header>a,footer>a',
 'min-height:44px',
 'header nav{width:auto;flex-shrink:0}',
 'class="skip-link" href="#main-content"',
 '<main id="main-content" tabindex="-1">',
 '<dialog id="artwork" aria-label="放大查看作品图">',
 '<script src="../../../return.js" defer></script>'
]){
 assert.ok(packSrc.includes(token),'pack-personality.cjs missing: '+token)
 assert.ok(standaloneHtml.includes(token),'standalone index.html missing: '+token)
}
const packScript=path.join(__dirname,'pack-personality.cjs')
const tmpBase=path.join(os.tmpdir(),`personality-sync-check-${process.pid}-${Date.now()}`)
const tmpHosted=`${tmpBase}-hosted.html`
const tmpStandalone=`${tmpBase}-standalone.html`
try{
 execFileSync(process.execPath,[packScript,'--hosted',tmpHosted],{stdio:'pipe'})
 assert.equal(standaloneHtml,fs.readFileSync(tmpHosted,'utf8'),'products/pets/personality/index.html is out of sync with pack-personality.cjs --hosted')
 execFileSync(process.execPath,[packScript,tmpStandalone],{stdio:'pipe'})
 const offlineHtml=fs.readFileSync(tmpStandalone,'utf8')
 assert.doesNotMatch(offlineHtml,/<script\b[^>]*\bsrc\s*=/i,'default standalone output must not include external script tags')
 assert.equal(offlineHtml,standaloneHtml.replace('<script src="../../../return.js" defer></script>',''),'standalone output should only omit the hosted return.js script')
 assert.throws(()=>execFileSync(process.execPath,[packScript,'--unknown',`${tmpBase}-bad.html`],{stdio:'pipe'}),/Unknown flag/,'pack-personality.cjs must reject unknown flags')
 assert.throws(()=>execFileSync(process.execPath,[packScript,'--hosted'],{stdio:'pipe'}),/Specify a new \.html output file/,'pack-personality.cjs must require an .html output path')
 assert.throws(()=>execFileSync(process.execPath,[packScript,`${tmpBase}-bad.txt`],{stdio:'pipe'}),/Specify a new \.html output file/,'pack-personality.cjs must reject non-.html output paths')
 assert.throws(()=>execFileSync(process.execPath,[packScript,tmpStandalone],{stdio:'pipe'}),/EEXIST/,'pack-personality.cjs must not overwrite existing files')
}finally{
 fs.rmSync(tmpHosted,{force:true})
 fs.rmSync(tmpStandalone,{force:true})
 fs.rmSync(`${tmpBase}-bad.html`,{force:true})
 fs.rmSync(`${tmpBase}-bad.txt`,{force:true})
}
console.log('32 role and scene prompts, both species, four-axis reserves, backtracking, starred evidence, unknowns, 1001, and layout/framing/bundle-sync regressions passed')
