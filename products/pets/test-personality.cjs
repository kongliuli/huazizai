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
console.log('32 role and scene prompts, both species, four-axis reserves, backtracking, starred evidence, unknowns and 1001 passed')
