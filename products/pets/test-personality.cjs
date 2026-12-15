// Run with node test-personality.cjs; no packages or service needed.
const assert=require('node:assert/strict')
global.window=global
require('./personality-data.js')
require('./personality-scenes.js')
for(const species of ['cat','dog']){
 const bank=petQuiz.questions[species]
 assert.equal(bank.length,20)
 for(const r of petQuiz.roles){
  const scene=petScenes[species][r.code]
  for(const k of ['code','theme','place','role'])assert.equal(scene[k],r[k])
  assert.ok(scene.prompt.includes(scene.scene))
  const answers=[]
  for(let j=0;j<12;j++){
   const {next}=petQuiz.score(species,answers)
   assert.equal(next.axis,j%4)
   answers.push({id:next.id,value:Number(r.code[next.axis])})
  }
  const result=petQuiz.score(species,answers)
  assert.equal(result.code,r.code)
  assert.equal(result.next,null)
  assert.equal(result.compatible.length,1)
 }
 const skip=bank.map(q=>({id:q.id,value:'skip'}))
 assert.equal(petQuiz.score(species,skip).code,'****')
 const tie=bank.map(q=>({id:q.id,value:q.axis===0?'same':1}))
 assert.equal(petQuiz.score(species,tie).compatible.length,2)
}
const example=petQuiz.questions.cat.filter((_,i)=>i%5<3).map((q,i)=>({id:q.id,value:Number('110001000111'[i]),star:['C01','C18'].includes(q.id)}))
const result=petQuiz.score('cat',example)
assert.equal(result.code,'1001')
assert.ok(result.evidence[1].includes('顶你的手'))
console.log('32 mappings, uncertain axes and 1001 passed')
