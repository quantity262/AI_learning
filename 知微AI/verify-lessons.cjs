// 从课程数据中读取三个可直接复制的 Python 示例，分别在新进程中验证。
// 本脚本仅供本地开发验收，浏览器不会执行 Python。
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const {execFileSync}=require('node:child_process')
const ctx=vm.createContext({})
for(const name of ['content','language','extensions','curriculum','advanced-content']){
  vm.runInContext(fs.readFileSync(path.join(__dirname,name+'.js'),'utf8'),ctx)
}
const {units,pathOrder,advancedContent}=vm.runInContext('({units,pathOrder,advancedContent})',ctx)
const outputs=['[2, 3]\n2 2','10.5\n7.0','-16.0\n2.6']
units[pathOrder[2]].lessons.forEach(([title,,,source],j)=>{
  const out=execFileSync(process.env.PYTHON||'python',['-I','-X','utf8','-c',source],{encoding:'utf8',timeout:10000})
  assert.equal(out.trim().replaceAll('\r',''),outputs[j])
  console.log(title+' ✓ '+outputs[j].replaceAll('\n',' / '))
})
// 独立重算进阶题。题面变更时同时检查这里的数据与解题过程。
const checks=[
  [200*.05,3*2+2*7],[-Math.log2(1/8),1.1-.7],
  [Math.ceil(23/5),12%5],[(1+3+8)/3,[1,3,5].reduce((s,x)=>s+(x-3)**2,0)],
  [Math.max(0,-4),8*.25**2],[['课程','答疑','答疑'].filter(s=>s==='答疑').length,1+Math.log(9/9)],
  [6+7,2*8*2*4*2],[2*(16+8),32**2/(32+32)],
  [[0,-1,2.5,30,31].filter(x=>Number.isInteger(x)&&x>=0&&x<=30).length,8-2],
  [2/(3+2),(1+1/4)/2],[20+Math.max(90,140)+30,400-150],[7+5-3,500*2/100-7]
]
checks.forEach((pair,n)=>pair.forEach((value,j)=>{
  const lesson=advancedContent[n].lessons[j]
  assert.ok(Math.abs(value-lesson[6])<1e-8,lesson[5])
}))
console.log('24 道进阶题复算通过')

// 按下载时的分段独立运行，防止某一节无意依赖前一节的变量。
vm.runInContext(fs.readFileSync(path.join(__dirname,'examples.js'),'utf8'),ctx)
for(const source of vm.runInContext('[...examples,...deepExamples]',ctx)){
  const out=execFileSync(process.env.PYTHON||'python',['-I','-B','-X','utf8','-c',source],{encoding:'utf8',timeout:10000})
  assert.ok(out.trim())
  if(/^\d{2} /.test(out))assert.equal(out.slice(0,2),source.match(/^# 阶段 (\d+)/)[1])
}
console.log('20 个阶段及精讲练习独立运行通过')
// 用实际下载的函数重放窗口预算、查询重试和排队事件。
for(const name of ['labs','applied-labs'])vm.runInContext(fs.readFileSync(path.join(__dirname,name+'.js'),'utf8'),ctx)
const {requestTrace,toolTrace,queueTrace,examples}=vm.runInContext('({requestTrace,toolTrace,queueTrace,examples})',ctx)
const replay=python(['-c',examples.slice(9).join('\n')+`
import json
responses = [[3], [0], [None, 2], [None]*3, [None, 0]]
print(json.dumps([
 [[w,h,plan_request(w,h)] for w in range(640,2049,64) for h in range(9)],
 [[c,j,b,lookup(c,r,b)] for c in 'ABX' for j,r in enumerate(responses) for b in range(1,4)],
 [[s,i,k,queue(s,i,k)] for s in range(1,5) for i in range(0,251,25) for k in [False,True]]
]))
`])
const [windows,queries,queues]=JSON.parse(replay.trim().split('\n').at(-1))
for(const [w,h,plan] of windows){
  const {retained,timings}=requestTrace(w,h,400,120)
  assert.deepEqual(timings.length?[retained,[...timings]]:null,plan)
}
for(const [c,j,b,[v,n]] of queries){
  const {status,calls}=toolTrace(c,j,b)
  assert.equal(calls,n)
  assert.equal(status,typeof v==='number'?'剩余 '+v+' 个':v==='未知'?'暂时无法确认':v)
}
for(const [s,i,k,[latency,tail]] of queues){
  const {rows,p95}=queueTrace(s,i,k)
  assert.deepEqual(Array.from(rows,r=>r.latency),latency)
  assert.equal(p95,tail)
}
console.log(windows.length+queries.length+queues.length+' 组网页与下载脚本交叉复算通过')
// 每个实验都用 Python 独立复算，覆盖网页的全部参数组合。
vm.runInContext(fs.readFileSync(path.join(__dirname,'card-model.js'),'utf8'),ctx)
const cardModel=vm.runInContext('CardModel',ctx)
vm.runInContext(fs.readFileSync(path.join(__dirname,'tutorial-labs.js'),'utf8'),ctx)
const experiments=vm.runInContext('TutorialLabs',ctx)
function python(args,input){
  return execFileSync(process.env.PYTHON||'python',['-I','-B','-X','utf8',...args],{
    encoding:'utf8',timeout:20000,maxBuffer:4*1024*1024,cwd:path.join(__dirname,'tutorials'),input
  })
}
for(const name of ['tree','convolution','rope','rerank','mini_bpe','next_token','answer_mask','card_model']){
  assert.ok(python([name+'.py']).includes('PASS '+name))
}
const expected=JSON.parse(python(['-c',`
import json, sys
from itertools import product
sys.path.insert(0, '.')
from tree import gains
from convolution import feature_map
from rope import score
from rerank import select
from mini_bpe import trace
from next_token import evaluate
from answer_mask import supervise
ds = (1, 2, 4, 8, 16)
print(json.dumps({
    'tree': [[i, gains(i)] for i in range(1,5)],
    'convolution': [[args, feature_map(*args)] for args in product(range(2), range(2), (1,2), range(2))],
    'rope': [[args, score(*args)] for args in product(range(13), range(13), (15,30,45,90), range(3))],
    'rerank': [[args, select(*args)] for args in product(range(1,6), range(1,6), range(3))],
    'bpe': [[args, trace(*args)] for args in product(range(5), range(4))],
    'prediction': [[args, evaluate(args)] for args in product(ds, repeat=4)],
    'mask': [[args, supervise(*args)] for args in product(range(2), (3,4,5), range(2), ds)]
}))
`]))
const plain=x=>JSON.parse(JSON.stringify(x))
for(const [min,gains] of expected.tree)gains.forEach((v,i)=>{
  const actual=experiments.tree(i+1,min).gains[i]
  if(v===null)assert.equal(actual,null)
  else assert.ok(actual!==null&&Math.abs(actual-v)<1e-10)
})
for(const [args,map] of expected.convolution)assert.deepEqual(plain(experiments.convolution(...args).output),map)
for(const [args,dot] of expected.rope)assert.ok(Math.abs(experiments.rope(...args).dot-dot)<1e-10)
for(const [args,[selected,evidence]] of expected.rerank){
  assert.deepEqual(plain(experiments.rerank(...args)),{selected,evidence})
}
for(const [args,[history,tokens]] of expected.bpe){
  const js=experiments.bpe(...args)
  assert.deepEqual(plain(js.history),history)
  assert.deepEqual(plain(js.tokens),tokens)
}
for(const [args,[losses,joint,mean,ppl]] of expected.prediction){
  const js=experiments.predict(args)
  assert.deepEqual(plain(js.losses),losses)
  assert.equal(1/js.denom,joint)
  assert.equal(js.mean,mean)
  assert.ok(Math.abs(js.ppl-ppl)<1e-10)
  const [a,b,d,c]=args
  const others=[a,b,c]
  assert.equal(experiments.supervise(0,5,1,d,others).mean,mean)
  assert.equal(experiments.supervise(1,5,1,d,others).mean,(losses[2]+losses[3])/2)
}
for(const [args,[kept,mean]] of expected.mask){
  const js=experiments.supervise(...args)
  assert.deepEqual(plain(js.kept),kept)
  assert.equal(js.mean,mean)
}
const snippets=experiments.defaults.map((values,i)=>experiments.replay(i,values))
snippets.push(experiments.replay(6,[1,5,1,4,[2,2,16]]))
const exampleOutput=python(['-c',"import sys;sys.path.insert(0, '.')\n"+snippets.join('\n')]).trim().split(/\r?\n/)
assert.ok(Math.abs(Number(exampleOutput[0])-.3)<1e-10)
assert.equal(Number(exampleOutput[1]),3)
assert.equal(Number(exampleOutput[2]),.5)
assert.match(exampleOutput[3],/R2.*R4.*09:00.*东楼/)
assert.match(exampleOutput[4],/小猫.*怎么.*叫/)
assert.match(exampleOutput[5],/1\.75/)
assert.match(exampleOutput[6],/喵.*结束.*2\.0/)
assert.match(exampleOutput[7],/0\.73105/)
assert.match(exampleOutput[8],/0\.56183/)
assert.match(exampleOutput[9],/2, 0, 2, 10/)
assert.match(exampleOutput[10],/喵.*结束.*3\.0/)

// 训练过程与换色测验共用这一个 Python 模块，逐轮对照两边的结果。
const cards=JSON.parse(python(['-c',`
import json, sys
from itertools import product
sys.path.insert(0, '.')
from card_model import one_step, train, audit
settings = list(product((0.1, 0.4, 1, 2), range(3)))
runs = [(*args, r) for args in settings for r in range(5)]
print(json.dumps({
    'single': [[args, one_step(*args)] for args in settings],
    'curves': [[args, train(*args, 20)] for args in runs],
    'tests': [[[*args, n], [audit(*args, n, m) for m in range(11)]]
              for args in runs for n in range(21)]
}))
`]))
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,a+' ≠ '+b)
for(const [args,[g,checks,[w,v],p,loss]] of cards.single){
  const actual=cardModel.step(...args)
  for(const [i,grad] of [actual.gw,actual.gv].entries()){
    close(grad,g[i])
    close(actual.checks[i],checks[i])
    close(actual.checks[i],grad)
  }
  close(actual.w,w);close(actual.v,v);close(actual.p,p);close(actual.loss,loss)
}
for(const [args,expected] of cards.curves){
  const result=cardModel.train(...args,20)
  assert.equal(result.length,21)
  expected.forEach(([w,v,loss],i)=>{
    close(result[i].w,w);close(result[i].v,v);close(result[i].loss,loss)
  })
}
for(const [args,results] of cards.tests)results.forEach((expected,m)=>{
  const {original,reverse,flips,correct}=cardModel.audit(...args,m)
  assert.deepEqual([original,reverse,flips,correct],expected,'测验 '+args.join()+' / '+m)
})
console.log('10 个专题实验复算通过，包括 12 次单步更新、60 条训练曲线和 '+cards.tests.length*11+' 组换色测验')
