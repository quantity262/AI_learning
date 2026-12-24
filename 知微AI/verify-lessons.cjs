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
