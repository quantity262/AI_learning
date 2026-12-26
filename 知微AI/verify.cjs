// 离线执行 node verify.cjs。仅加载项目自带脚本，无需浏览器或第三方依赖。
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const scripts = ['content','language','art','labs','examples','extensions','deep-content','deep-labs','study','curriculum','applied-labs','visuals','advanced-content','advanced-labs','project-files','advanced','interview','guide','connections','lesson-cases','casebook','explanations','tutorial-content','tutorial-code','card-model','tutorial-labs','tutorials','lab-guides','lab-study']
const context = vm.createContext({})
for(const name of scripts){
  const file=path.join(__dirname,name+'.js')
  vm.runInContext(fs.readFileSync(file,'utf8'),context,{filename:file})
}
const api=vm.runInContext('({Explanations,Casebook,lessonCases,Guide,stageLinks,Interview,advancedContent,Applied,Expansion,projectFiles,units, labs, pathOrder, stageNo, Scenes, batchPrediction,requestTrace,toolTrace,queueTrace, transfer, examples, deepExamples, deepTopics, deepLabs, attention, distribution, safeStudy, studyData})',context)
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-9, x+' != '+y)
// 检查每个学习入口和回顾目标都指向有效内容。语义对应仍需人工审读。
// 正文按实际路由检查，阶段课的 ID 与地图顺序不同。
const lessonBody = Object.fromEntries(api.pathOrder.flatMap((id,n)=>[
  ...api.units[id].lessons.map((l,j)=>['lesson/'+id+'/'+j,l[2]]),
  ...api.advancedContent[n].lessons.map((l,j)=>['advance/'+n+'/'+j,l[2]+l[3]])
]))
api.deepTopics.forEach((t,i)=>{lessonBody['deep/'+i]=t.steps.map(s=>s[1]).join('')})
const blocks=api.Explanations.entries
assert.deepEqual(Object.keys(blocks).sort(),Object.keys(lessonBody).sort())
const paragraphs=new Set()
for(const [key,sections] of Object.entries(blocks)){
  assert.ok(sections.length>=(key.startsWith('lesson/')?2:1),key)
  for(const [title,body] of sections){
    assert.ok(title&&body&&!paragraphs.has(body),key)
    assert.ok(api.Explanations.search(key).includes(body),key)
    paragraphs.add(body)
  }
}
for(const type of ['lesson','advance','deep']){
  const keys=Object.keys(lessonBody).filter(key=>key.startsWith(type+'/'))
  const before=keys.reduce((total,key)=>total+lessonBody[key].length,0)
  const added=keys.reduce((total,key)=>total+blocks[key].map(pair=>pair[1]).join('').length,0)
  console.log(type,keys.length,'节，基础段落',before,'扩写段落',added,'正文合计',before+added)
}
console.log('扩写段落数',paragraphs.size)
assert.equal(api.lessonCases.length,12)
assert.ok(api.Casebook.valid(undefined))
assert.ok(api.Casebook.valid({'11-2':0,'8-0':2}))
for(const invalid of [[],null,{'12-0':1},{'0-0':3},{'0-3':0},{'0-1':'1'}])assert.ok(!api.Casebook.valid(invalid))
const titles=new Set()
for(const [n,group] of api.lessonCases.entries()){
  assert.equal(group.length,3)
  for(const [j,row] of group.entries()){
    assert.equal(api.Casebook.get(api.pathOrder[n],j),row)
    assert.equal(row.length,9)
    const [title,story,table,reason,question,a,b,c,answer]=row
    titles.add(title)
    assert.ok(story.length>=40&&reason.length>=60&&question.length>5,title)
    assert.ok(table.length>=3&&table.every(line=>line.length===3&&line.every(Boolean)),title)
    assert.ok([a,b,c].every(o=>o.length===2&&o.every(Boolean)),title)
    assert.ok([0,1,2].includes(answer),title)
  }
}
assert.equal(titles.size,36)
console.log('36 个案例、108 条选项解析与答题记录校验通过')
assert.equal(api.Guide.stages.length,12)
for(const id of api.pathOrder){
  const [,a,b,c]=api.units[id].quiz[4].split('|')
  const hints=[a,b,c].filter(s=>!s.startsWith('*')).map(s=>api.Guide.transferHint(id,s))
  assert.equal(new Set(hints).size,2)
  for(const html of hints)assert.match(html,/transfer-hint.*换个条件再试.*核对推理/)
}
assert.equal(api.Guide.deepNotes.length,8)
assert.equal(api.Guide.bases.length,12)
for(const [n,s] of api.Guide.stages.entries()){
  const u=api.units[api.pathOrder[n]]
  assert.equal(s.goals.length,u.lessons.length)
  assert.ok(s.bridge&&s.goals.every(Boolean)&&s.watch&&u.lessons[s.movie])
  assert.equal(s.quiz.length,u.quiz.length)
  assert.ok(s.quiz.every(j=>u.lessons[j]))
  assert.equal(s.terms.length,4)
  assert.ok(s.terms.every(([word,meaning])=>word&&meaning))
  assert.ok(api.stageLinks[n].every(i=>api.deepTopics[i]))
  assert.equal(api.Guide.bases[n].length,2)
  assert.ok(api.Guide.bases[n].every(j=>u.lessons[j]))
}
assert.equal(api.units.length,12)
assert.equal(api.transfer.length,36)
assert.equal(api.labs.length,12)
// 从闭式解独立核对梯度下降的显示值，微小非零误差也不能被抹去。
for(let rate=1;rate<=50;rate++)for(let n=0;n<=8;n++){
  const r=api.labs[1].run([rate,n])
  const distance=2*Math.abs(1-rate/20)**n
  for(const [j,v] of [distance,2.5*distance**2].entries()){
    const actual=r.metrics[j][1]
    assert.equal(actual===0,v===0)
    assert.ok(Math.abs(actual-v)<=(v<.0001?v*0.0001:0.00000051))
  }
  assert.equal(r.summary.startsWith('w = 3　'),distance===0)
  if(!n)assert.match(r.why,/还没有更新/)
  else if(rate===40)assert.match(r.why,/往返/)
  else if(rate>40)assert.match(r.why,/损失增大/)
}
console.log('450 组梯度下降距离、损失与边界提示通过')
// 精讲 03 只有一个样本。用误差缩放因子独立核对页面显示的平方损失。
for(let w=0;w<=60;w++)for(let rate=0;rate<=400;rate+=5){
  const html=api.deepLabs[2][1]([w,rate])
  const [,before,after]=html.match(/损失 ([\d.]+) → ([\d.]+)/)
  const initial=((w-30)/5)**2
  assert.ok(Math.abs(Number(before)-initial)<1e-10)
  assert.ok(Math.abs(Number(after)-initial*(1-rate/125)**2)<1e-10)
  assert.equal(Number(after)===0,w===30||rate===125)
}
console.log('精讲 03 全部 4941 组更新前后损失通过')
assert.equal(api.Scenes.data.length,12)
assert.equal(new Set(api.pathOrder).size,12)
// 串讲按地图顺序编排，存储仍用旧阶段 ID。避免 03、09、10 等阶段错位。
assert.deepEqual([...api.pathOrder],[0,1,8,2,3,4,5,6,9,7,10,11])
const bridges=vm.runInContext('Connections',context)
assert.equal(bridges.lessons.length,12)
assert.equal(new Set(bridges.lessons.map(t=>t.title)).size,12)
const bridgeKeys=[1,2,0,0,2,1,2,1,0,1,0,2]
for(const [n,id] of api.pathOrder.entries()){
  const t=bridges.get(id)
  assert.equal(t,bridges.lessons[n])
  assert.equal(t.answer,bridgeKeys[n])
  assert.ok(t.story&&t.ask&&t.next)
  assert.equal(t.options.length,3)
  assert.equal(new Set(t.options.map(([option])=>option)).size,3)
  assert.equal(new Set(t.options.map(([,why])=>why)).size,3)
  assert.ok(t.options.every(([option,why])=>option&&why))
}
assert.ok(bridges.valid(undefined)&&bridges.valid({})&&bridges.valid({0:2,11:0}))
for(const invalid of [null,[],false,{'01':2},{12:0},{2:3},{2:1.5},{2:'1'},{1:-1}])assert.ok(!bridges.valid(invalid))
// 对照实验必须只改变一个可操作的参数，核对讲解中的两组结果。
const {LabStudy,labGuides}=vm.runInContext('({LabStudy,labGuides})',context)
for(let t=0;t<=100;t++){
  const values=api.labs[0].run([t]).metrics.map(m=>m[1])
  const hits=[90,82,64,43].filter(s=>s>=t).length
  const sent=hits+[73,56,32,15].filter(s=>s>=t).length
  assert.equal(values[3],sent?Number((100*hits/sent).toFixed(1)):'无定义')
  assert.equal(values[4],25*hits)
}
for(let t=1;t<=25;t++){
  const view=api.labs[4].run([t,42,0]).visual.split('<h4>抽样频率')[0]
  assert.doesNotMatch(view,/<strong>0%/)
}
for(let q=0;q<3;q++){
 const a=api.labs[5].run([q,0]),b=api.labs[5].run([q,1])
 assert.equal(a.metrics[1][1]===b.metrics[1][1],q===2)
}
const pairChecks=[
  [[3,2,1,60,75],[2,0,2,100,50]], [[1,2.5],[2.5,15.625]],
  [[8.5,6,11,4.667],[10.5,7,14,0]], [[100,50],[87.5,100]],
  [[4,0,0.125],[3,1.875,0.125]], [[78.3,73],[47.3,48]],
  [[0,3.3395],[57.6,6.0238]], [[/全天都能交/,/没有说全天/],[/19 点已经超时/,/保留/]],
  [[1,1000],[2,1000]], [[1,'1 / 2',/缺少 R4/],[3,'2 / 2',/R4/]],
  [[1,'暂时无法确认'],[2,'剩余 2 个']], [[375,950],[100,400]]
]
assert.equal(labGuides.length,api.pathOrder.length)
for(const [n,id] of api.pathOrder.entries()){
  const g=labGuides[n]
  assert.ok(g.question&&g.clue&&g.tryNext&&g.check&&g.steps.length===2&&g.steps.every(Boolean))
  assert.equal(g.answers.length,3)
  assert.ok(g.answers.every(([opt,why])=>opt&&why))
  assert.equal(g.correct,[1,2,0,0,1,2,2,1,2,0,1,0][n])
  assert.equal(g.pair.length,2)
  assert.equal(g.pair[0].filter((v,j)=>v!==g.pair[1][j]).length,1)
  for(const [k,params] of g.pair.entries()){
    assert.ok(LabStudy.validParams(id,params))
    const {metrics}=api.labs[id].run(params)
    assert.equal(metrics.length,pairChecks[n][k].length)
    for(const [j,[name,value]] of metrics.entries()){
      assert.ok(name)
      const expected=pairChecks[n][k][j]
      if(expected instanceof RegExp)assert.match(value,expected)
      else assert.equal(value,expected)
    }
  }
  const draft={params:g.pair[1],samples:g.pair,note:'对照'}
  const record={date:'今天',text:'笔记',summary:'比较'}
  assert.ok(LabStudy.valid({labGuesses:{[id]:g.correct},labDrafts:{[id]:draft},records:{[id]:[record,{...record,samples:g.pair}]}}))
  assert.ok(!LabStudy.valid({records:{[id]:[{...record,samples:[g.pair[0],g.pair[0]]}]}}))
}
assert.ok(LabStudy.valid({records:{}}))
for(const data of [
  {labGuesses:{12:1}},{labGuesses:{1:'2'}},{labGuesses:{1:3}},{labDrafts:[]},
  {labDrafts:{'01':{params:[50],samples:[],note:''}}},{labDrafts:{0:{params:[101],samples:[],note:''}}},
  {labDrafts:{2:{params:[2],samples:[],note:''}}},{labDrafts:{4:{params:[5,42,4],samples:[],note:''}}},
  {labDrafts:{0:{params:[50],samples:[[5],[6],[7]],note:''}}},{records:{12:[]}}
])assert.ok(!LabStudy.valid(data))
console.log('12 道实验预测、24 组参数结果、草稿与新旧记录校验通过')
assert.equal(api.stageNo(7),'10')
assert.equal(api.stageNo(8),'03')
for(const [stage,id] of api.pathOrder.entries()){
  const lab=api.labs[id]
  assert.match(api.examples[id],new RegExp('阶段 '+api.stageNo(id)))
  assert.equal(api.units[id].quiz.length,5)
  const params=lab.controls.map(c=>c[1])
  for(const [idx,c] of lab.controls.entries()){
    const options=Array.isArray(c[2])?c[2].map((_,i)=>i):[c[2],c[3]]
    for(const v of options){
      const input=params.slice()
      input[idx]=v
      const result=lab.run(input)
      assert.ok(result.visual&&result.summary&&result.why)
      assert.ok(result.metrics.every(([name,v])=>name&&(typeof v==='string'?v.length>0:Number.isFinite(v)&&v>=0)))
      assert.doesNotMatch(result.visual+result.summary,/NaN|undefined|Infinity/)
    }
  }
  for(const variant of [0,1])for(let i=0;i<api.Scenes.data[stage][2];i++){
    const frame=api.Scenes.frame(stage,i,variant)
    assert.ok(frame.msg&&frame.image.includes('<svg'))
    assert.doesNotMatch(frame.msg+frame.image,/NaN|undefined|Infinity/)
  }
}
assert.equal(api.batchPrediction(4,1).mse,0)
assert.equal(api.requestTrace(640,0,400,120).timings.length,0)
assert.equal(api.requestTrace(1024,4,400,120).timings.at(-1),1000)
assert.equal(api.toolTrace('X',0,1).calls,0)
assert.equal(api.toolTrace('A',1,1).status,'剩余 0 个')
assert.equal(api.toolTrace('A',2,2).calls,2)
assert.equal(api.queueTrace(2,50,0).p95,400)
assert.equal(api.queueTrace(2,50,1).rows[1].latency,20)
assert.equal(api.deepTopics.length,8)
assert.equal(api.examples.length,12)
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
for(const section of api.transfer)assert.ok(section.length===6&&(section[5]===null||api.deepTopics[section[5]]))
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
const {Applied,advancedContent,Expansion,projectFiles}=api
assert.equal(advancedContent.length,12)
assert.equal(Applied.controls.length,12)
const backup={solved:{'11-1':true},wrong:{},projects:{3:true},pins:{}}
assert.ok(Expansion.valid(undefined))
assert.ok(api.safeStudy({...api.studyData(),notes:{'advance/11/1':'test'}}))
assert.ok(!api.safeStudy({...api.studyData(),notes:{'advance/12/0':'test'}}))
for(const [n,unit] of advancedContent.entries()){
  assert.equal(unit.lessons.length,2)
  for(const lesson of unit.lessons){
    assert.equal(lesson.length,8)
    assert.ok(lesson.every((v,i)=>i===6?Number.isFinite(v):typeof v==='string'&&v.length>0))
  }
  const controls=Applied.controls[n],params=controls.map(c=>c[1])
  backup.pins[n]=params
  for(const [j,[,init,min,max]] of controls.entries()){
    for(const v of Array.isArray(min)?min.map((_,i)=>i):[min,init,max]){
      const values=params.slice()
      values[j]=v
      const {html,summary,detail}=Applied.render(n,values)
      assert.ok(html&&summary&&detail)
      assert.doesNotMatch(html+summary+detail,/NaN|undefined|Infinity/)
    }
  }
}
assert.ok(Expansion.valid(backup))
assert.ok(!Expansion.valid({...backup,pins:{0:[1,999]}}))
assert.ok(!Expansion.valid({...backup,pins:{3:[4,0]}}))
assert.ok(!Expansion.valid({...backup,projects:{4:true}}))
const f=Applied.calculators
assert.equal(api.Interview.cases.length,12)
for(const c of api.Interview.cases){
  assert.equal(c.length,7)
  assert.equal(c[4].length,3)
}
assert.ok(api.Interview.valid(undefined))
assert.ok(api.Interview.valid({11:{answer:'ok',follow:'',checks:[true,false,true]}}))
assert.ok(!api.Interview.valid({0:{answer:'ok',follow:'',checks:[true]}}))
assert.equal(f[9]([2,2,1]).hit,false)
assert.equal(f[9]([2,3,1]).hit,true)
near(f[0]([1,1]).best.c,2)
near(f[1]([50,50]).kl,0)
near(f[2]([5,0,1]).unused.length,2)
for(const init of [0,1,2]){
  const {history,sse}=f[3]([init,8])
  assert.ok(history.slice(1).every((h,i)=>h.sse<=history[i].sse+1e-10))
  assert.equal(sse.toFixed(2),['42.67','17.77','28.27'][init])
}
near(f[4]([0,0,3]).passed,1/64)
assert.equal(f[5]([1,1]).scores.indexOf(Math.max(...f[5]([1,1]).scores)),1)
near(f[6]([512,32,8,0]).bytes,2*12*544*8*64*2)
near(f[7]([64,64,32]).ratio,1)
assert.equal(f[8]([2,2]).stop,2)
assert.equal(f[9]([2,60,1]).rank,1)
assert.equal(f[10]([120,200,1]).total,300)
assert.equal(f[11]([90,450]).left,0)
assert.equal(projectFiles.length,4)
for(const [i,{file,solution,starter}] of projectFiles.entries()){
  assert.equal(solution,fs.readFileSync(path.join(__dirname,'projects',file),'utf8'))
  assert.equal(starter,fs.readFileSync(path.join(__dirname,'projects','starter',file),'utf8'))
  assert.equal((starter.match(/TODO 请/g)||[]).length,i===3?1:2)
  assert.doesNotMatch(starter,/BEGIN TODO|END TODO/)
  assert.match(starter,/PASS /)
}
const {tutorialContent,tutorialCode,TutorialLabs,Tutorials}=vm.runInContext('({tutorialContent,tutorialCode,TutorialLabs,Tutorials})',context)
assert.equal(tutorialContent.length,10)
assert.equal(Tutorials.reviewSections.length,tutorialContent.length)
assert.equal(Tutorials.related(api.pathOrder[2],1),'') // 矩阵课尚未引入反向传播
for(const [i,sections] of Tutorials.reviewSections.entries()){
  const t=tutorialContent[i]
  assert.equal(sections.length,t.quiz.length)
  assert.ok(sections.every(n=>Number.isInteger(n)&&t.chapters[n]?.[0]))
}
assert.deepEqual([...new Set(tutorialContent.map(t=>t.file))].sort(),Object.keys(tutorialCode).sort())
assert.equal(new Set(tutorialContent.map(t=>t.stage+'-'+t.base)).size,tutorialContent.length)
assert.equal(Object.keys(lessonBody).length+tutorialContent.length,78)
const bodySizes=[]
for(const [i,t] of tutorialContent.entries()){
  assert.ok(api.units[api.pathOrder[t.stage]].lessons[t.base])
  assert.equal(t.chapters.length,5)
  assert.ok(t.chapters[t.labAt])
  const body=t.chapters.flatMap(c=>{
    assert.equal(c.length,5)
    assert.ok(c.every(s=>typeof s==='string'&&s.trim()))
    return c.slice(1,4)
  })
  assert.equal(new Set(body).size,15)
  bodySizes.push(body.join('').length)
  assert.ok(bodySizes[i]>=2000)
  assert.equal(t.quiz.length,3)
  for(const [q,opts,correct,why] of t.quiz){
    assert.equal(opts.length,3)
    assert.equal(new Set(opts).size,3)
    assert.ok(q&&opts[correct]&&why)
  }
  assert.doesNotMatch(TutorialLabs.draw(i),/undefined|NaN|Infinity/)
  assert.equal(tutorialCode[t.file],fs.readFileSync(path.join(__dirname,'tutorials',t.file),'utf8'))
  assert.ok(api.safeStudy({...api.studyData(),notes:{['tutorial/'+i]:'记录'},stars:{['tutorial/'+i]:true}}))
}
assert.ok(!api.safeStudy({...api.studyData(),notes:{'tutorial/10':'无效'}}))
for(const v of [undefined,{}, {'0-0':1,'3-2':2,'6-0':1,'9-2':1}])assert.ok(Tutorials.valid(v))
for(const v of [[],null,{'0-3':1},{'10-0':1},{'06-0':1},{'0-0':-1},{'0-0':3},{'0-0':'0'}])assert.ok(!Tutorials.valid(v))
near(TutorialLabs.tree(3,1).gains[2],.3)
assert.equal(TutorialLabs.tree(3,4).gains[2],null)
assert.equal(TutorialLabs.tree(5,1).mistakes.join(), '4')
assert.equal(TutorialLabs.convolution(0,0,1,1).output[0][4],-2)
near(TutorialLabs.rope(3,1,30,0).dot,.5)
assert.equal(TutorialLabs.rerank(4,2,2).selected.join(),'R2,R4')
assert.equal(TutorialLabs.rerank(3,2,2).evidence.地点,undefined)
assert.equal(TutorialLabs.bpe(2,0).tokens.join(' '),'小猫 怎么 叫')
assert.equal(TutorialLabs.bpe(3,0).tokens.join(' '),'小猫怎么 叫')
assert.equal(TutorialLabs.bpe(2,1).tokens.join(' '),'小 狗 怎么 睡')
near(TutorialLabs.predict([2,4,8,2]).mean,1.75)
near(TutorialLabs.predict([4,4,4,4]).ppl,4)
assert.equal(TutorialLabs.supervise(1,3,1,8).mean,null)
assert.equal(TutorialLabs.supervise(1,4,1,8).mean,3)
assert.equal(TutorialLabs.supervise(1,5,1,8).mean,2)
assert.equal(TutorialLabs.carried('#tutorial/6/lab/2-4-8-2').join(), '2,4,8,2')
for(const invalid of ['1-0-1-2','1-2-3-4','1-2-4','1-2-4-8-16','2-2-2-2<script>']){
  assert.equal(TutorialLabs.carried('#tutorial/6/lab/'+invalid),null)
}
assert.equal(TutorialLabs.carried('#tutorial/8/lab/0.4-2-0-1').join(),'0.4,2,0,1')
assert.equal(TutorialLabs.carried('#tutorial/9/lab/0.1-0-4-20').join(),'0.1,0,4,20,5')
for(const hash of ['#tutorial/9/lab/1-2-4-21','#tutorial/9/lab/1-3-4-8','#tutorial/8/lab/1-2-5-0','#tutorial/8/lab/0.2-1-0-8','#tutorial/7/lab/1-1-0-8']){
  assert.equal(TutorialLabs.carried(hash),null)
}
const model=vm.runInContext('CardModel',context)
near(model.step(0.4,2).p,0.73105857863)
assert.equal(model.train(0.4,2,0,8)[8].loss.toFixed(5),'0.05851')
for(const [r,changed,correct,flips] of [[0,1,18,2],[0,9,2,2],[1,5,20,0],[2,5,20,0]]){
  const result=model.audit(.4,2,r,8,changed)
  assert.equal(result.correct,correct)
  assert.equal(result.flips,flips)
}
assert.equal(model.audit(.4,1,0,8,5).flips,1)
assert.equal(model.audit(.4,2,0,0,5).correct,10)
console.log('专题长课正文字符数',bodySizes,'合计',bodySizes.reduce((a,b)=>a+b))
console.log('通过 60 道阶段题和 30 道专题题回顾映射、12 道串讲题、12 阶段、78 节课程、12 组图解、42 个实验与推导、4 套项目文件、12 个面试案例、采样与存储结构')
