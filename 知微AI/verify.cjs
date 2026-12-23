// 离线执行 node verify.cjs。仅加载项目自带脚本，无需浏览器或第三方依赖。
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const scripts = ['content','language','art','labs','examples','extensions','deep-content','deep-labs','study']
const context = vm.createContext({})
for(const name of scripts){
  const file=path.join(__dirname,name+'.js')
  vm.runInContext(fs.readFileSync(file,'utf8'),context,{filename:file})
}
const api=vm.runInContext('({units, transfer, examples, deepExamples, deepTopics, deepLabs, attention, distribution, safeStudy, studyData})',context)
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-9, x+' != '+y)
assert.equal(api.units.length,8)
assert.equal(api.transfer.length,24)
assert.equal(api.deepTopics.length,8)
assert.equal(api.examples.length,8)
assert.equal(api.deepExamples.length,8)
assert.equal(api.deepLabs.length,8)
assert.ok(api.safeStudy(undefined))
assert.ok(api.safeStudy(api.studyData()))
assert.ok(!api.safeStudy({...api.studyData(),solved:{'0-9':true}}))
for(const u of api.units){
  assert.equal(u.lessons.length,3)
  assert.equal(u.quiz.length,5)
  for(const question of u.quiz)assert.equal(question.split('|').filter(x=>x.startsWith('*')).length,1)
}
for(const section of api.transfer)assert.ok(section.length===6&&api.deepTopics[section[5]])
for(const [i,t] of api.deepTopics.entries()){
  assert.equal(t.tasks.length,2)
  assert.ok(api.units[t.base[0]].lessons[t.base[1]])
  const [controls,render]=api.deepLabs[i]
  for(const [j,control] of controls.entries()){
    const [,init,choices,max]=control
    const values=Array.isArray(choices)?choices.map((_,k)=>k):[choices,init,max]
    for(const value of values){
      const args=controls.map(c=>c[1])
      args[j]=value
      assert.doesNotMatch(render(args),/NaN|undefined|Infinity/)
    }
  }
}
const a=api.attention()
a.weights.forEach((row,i)=>{
  near(row.reduce((x,y)=>x+y),1)
  row.slice(i+1).forEach(w=>near(w,0))
})
near(a.weights[1][0],0.3302384506733431)
assert.ok(api.attention(false).weights[1][2]>0)
near(a.y[2][1],4.439883019826487)
near(api.attention(true,8).y[1][1],a.y[1][1])
for(const temp of [.1,1,3])for(const k of [1,2,3]){
  const {probs}=api.distribution(temp,k)
  near(probs.reduce((x,y)=>x+y),1)
  assert.equal(probs.filter(x=>x>0).length,k)
}
near(api.distribution(1,3).probs[0],0.3354171122367553)
console.log('通过：24 节入门课、8 节精讲、实验边界、注意力、采样与存储结构')
