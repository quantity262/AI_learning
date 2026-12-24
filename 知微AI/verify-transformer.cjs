// node verify-transformer.cjs
const assert=require('node:assert/strict')
const T=require('./transformer.js')
const close=(a,b,tol=1e-10)=>assert.ok(Math.abs(a-b)<tol, a+' 与 '+b+' 的差过大')
const params=T.initialize(42),grad=T.emptyParams(params)
const batch=T.samples.filter(s=>!s.held)
assert.equal(batch.length,6)
const before=JSON.stringify(params)
function total(g){
  return batch.reduce((s,t)=>s+T.forward(params,t.ids,t.target,g).loss,0)
}
total(grad)
assert.equal(JSON.stringify(params),before)
let count=0,maxError=0
// 中心差分只改变一个参数，然后恢复。用独立的前向结果核对反传。
for(const [name,W] of Object.entries(params)){
  for(let i=0;i<W.length;i++)for(let j=0;j<W[i].length;j++){
    const value=W[i][j],delta=1e-5
    W[i][j]=value+delta
    const pos=total()
    W[i][j]=value-delta
    const neg=total()
    W[i][j]=value
    const err=Math.abs((pos-neg)/(2*delta)-grad[name][i][j])
    assert.ok(err<1e-6,name+'['+i+','+j+'] error '+err)
    maxError=Math.max(err,maxError)
    count++
  }
}
assert.equal(count,408)
console.log('梯度检查通过，参数数目',count,'最大绝对误差',maxError)
const m=T.create(23)
for(let i=0;i<20;i++)T.train(m)
const report=T.evaluate(m.weights)
assert.deepEqual([report.train.hits,report.test.hits],[6,2])
assert.ok(report.train.loss<m.history[0].train.loss)
assert.deepEqual(T.evaluate(m.weights),report)
const normal=T.forward(m.weights,[0,3,6])
const other=T.forward(m.weights,[0,3,7])
assert.deepEqual(normal.all.slice(0,2),other.all.slice(0,2))
const unmasked=T.forward(m.weights,[0,3,6],null,null,{mask:false})
assert.deepEqual(unmasked.logits,normal.logits)
assert.notDeepEqual(unmasked.all[0],normal.all[0])
for(const h of normal.heads)h.att.forEach((row,i)=>{
  close(row.reduce((a,b)=>a+b),1)
  row.slice(i+1).forEach(w=>assert.equal(w,0))
})
assert.equal(normal.activated[0].length,12)
assert.equal(normal.final[0].length,6)
for(const k of [1,3,5,10])for(const t of [.5,1,2]){
  const sample=T.sample(normal.logits,t,k,.35)
  close(sample.probs.reduce((a,b)=>a+b),1)
  assert.equal(sample.probs.filter(p=>p>0).length,k)
  assert.ok(sample.probs[sample.choice]>0)
}
for(const rate of [.005,.025,.08]){
  const test=T.create()
  for(let i=0;i<120;i++)T.train(test,rate)
  assert.ok(test.history.every(h=>Number.isFinite(h.train.loss)&&Number.isFinite(h.test.loss)))
}
console.log('训练与留出集、因果掩码、维度、采样、三档学习率均通过')
