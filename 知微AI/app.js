'use strict'
const $=s=>document.querySelector(s), app=$('#app'),key='zhiwei.study.v1'
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const textBlock=s=>esc(s).replaceAll('\n','<br>')
const fresh=()=>({version:1,read:{},answers:{},records:{},wrong:{},last:'',final:{},reflection:''})
let state=fresh(), flashTimer, memoryOnly=false
function valid(x){
 if(!Connections.valid(x?.connectionAnswers)||!Tutorials.valid(x?.tutorialAnswers)||!Casebook.valid(x?.caseAnswers)||!Interview.valid(x?.interview)||!Expansion.valid(x?.extra)||!Workshop.valid(x?.workshop)||!safeStudy(x?.study))return false
 if(!x||x.version!==1||!['read','answers','records','wrong','final'].every(k=>x[k]&&typeof x[k]==='object'&&!Array.isArray(x[k])))return false
 if(!LabStudy.valid(x))return false
 if(![...Object.values(x.read),...Object.values(x.wrong)].every(v=>typeof v==='boolean'))return false
 const questionKey=/^(?:[0-9]|1[01])-[0-4]$/
 if(!Object.keys(x.answers).every(k=>questionKey.test(k))||
    !Object.keys(x.final).every(k=>/^[0-9]$/.test(k))||
    !Object.keys(x.read).every(k=>/^(?:[0-9]|1[01])-[0-2]$/.test(k)))return false
 return Object.keys(x.wrong).every(k=>/^(?:[0-9]|1[01])-[0-4]$/.test(k))&&Object.values(x.answers).every(n=>Number.isInteger(n)&&n>=0&&n<3)&&Object.values(x.final).every(n=>Number.isInteger(n)&&n>=0&&n<3)&&typeof x.reflection==='string'&&typeof x.last==='string'&&(!x.last||/^(lesson\/(?:[0-9]|1[01])\/[0-2]|lab\/(?:[0-9]|1[01])|quiz\/(?:[0-9]|1[01]))$/.test(x.last))
}
function parseProgress(raw){
 const data=JSON.parse(raw)
 // 旧记录可以只有答案。清除答错选项等待重答时，独立索引仍需保留。
 if(data?.version===1&&data.wrong===undefined)data.wrong={}
 if(!valid(data))return null
 for(const k of Object.keys(data.wrong))if(!data.wrong[k])delete data.wrong[k]
 for(const [k,v] of Object.entries(data.answers)){
  if(question(...k.split('-').map(Number)).correct===v)delete data.wrong[k]
  else data.wrong[k]=true
 }
 return data
}
function describeProgress(data){
 const lessons=Object.values(data.read).filter(Boolean).length
 const records=Object.values(data.records).reduce((sum,a)=>sum+a.length,0)
 return '已读 '+lessons+' 节阶段课，实验记录 '+records+' 条，实验草稿 '+Object.keys(data.labDrafts||{}).length+' 份，随课笔记 '+Object.keys(data.study?.notes||{}).length+' 篇'
}
let stored,blocked=''
try{
 stored=localStorage.getItem(key)
 if(stored!==null){
  const cached=parseProgress(stored)
  if(cached)state=cached
  else blocked='原进度格式无法识别'
 }
}catch{blocked=stored===undefined?'无法读取浏览器存储':'原进度无法解析'}
function flash(msg){$('#toast').textContent=msg;$('#toast').className='on';clearTimeout(flashTimer);flashTimer=setTimeout(()=>$('#toast').className='',2600)}
const footerText=$('footer').textContent
const storageNotice=document.createElement('div')
storageNotice.className='wrap paper'
storageNotice.setAttribute('role','alert')
app.before(storageNotice)
function showStorageStatus(){
 memoryOnly=!!blocked
 storageNotice.hidden=!memoryOnly
 storageNotice.textContent=memoryOnly?blocked+'。当前更改仅本次有效。请到学习档案导出进度，再刷新或导入备份。':''
 $('footer').textContent=memoryOnly?'当前无法持久保存。请在学习档案中导出备份。':footerText
}
showStorageStatus()
function save(replace=false){
 try{
  const current=localStorage.getItem(key)
  if(replace!==true&&current!==stored)blocked='其他页面的进度已变化，已暂停保存'
  else if(replace===true||!blocked||blocked==='写入失败'){
   const next=JSON.stringify(state)
   localStorage.setItem(key,next)
   stored=next
   blocked=''
  }
 }catch{if(!blocked)blocked='写入失败'}
 showStorageStatus()
}
const num=i=>String(i+1).padStart(2,'0')
const link=(href,label,cls='')=>`<a href="#${href}" class="${cls}">${label}</a>`
const btn=(action,label,cls='btn',disabled=false)=>`<button type="button"${disabled?' disabled':''} class="${cls}" data-do="${action}">${label}</button>`
const progress=p=>`<div class="meter"><i style="width:${p}%"></i></div><small>${p}%</small>`
const back=(to='home',title='学习地图')=>link(to,icon('back',17)+title,'back')
function question(i,j){const [ask,...parts]=units[i].quiz[j].split('|'),explain=parts.pop(),correct=parts.findIndex(o=>o.startsWith('*'));return {ask,opts:parts.map(s=>s.replace(/^\*/,'')),correct,explain}}
const scored=(i,j)=>state.answers[i+'-'+j]===question(i,j).correct
const score=i=>units[i].quiz.filter((_,j)=>scored(i,j)).length
const passed=i=>score(i)>=4&&scored(i,4)
const read=(i,j)=>!!state.read[i+'-'+j]
const logged=i=>!!state.records[i]?.length
const percent=i=>([0,1,2].filter(j=>read(i,j)).length+Number(logged(i))+Number(passed(i)))*20
function start(i){let j=[0,1,2].find(j=>!read(i,j));return j!=null?'lesson/'+i+'/'+j:!logged(i)?'lab/'+i:!passed(i)?'quiz/'+i:'lesson/'+i+'/0'}
function header(page){
 const nav=[['home','学习地图','home'],['library','课程库','book'],['labs','互动实验','lab'],['academy','进阶实战','edit'],['review','错题本','note'],['challenge','结课挑战','cup']]
 const active=({tutorial:'library',casebook:'library',interview:'academy',advance:'academy',project:'academy',gallery:'labs',visual:'labs',transformer:'labs',deep:'library',lab:'labs',lesson:'home',quiz:'home'})[page]||page
 $('#header').innerHTML='<div class="wrap nav">'+link('home',logo+'<b>知微 <span>AI</span></b>','brand')+'<nav>'+nav.map(([id,name,g])=>link(id,icon(g,18)+name,active===id?'active':'')).join('')+'</nav>'+link('profile',icon('chart',17)+'学习档案<span class="avatar">'+logo+'</span>',active==='profile'?'profile active':'profile')+'</div>'
}
function cards(){
 return pathOrder.map(i=>{
 const u=units[i]
 return link('lab/'+i,`<div class="cover" style="--wash:${u.color}"><span>${stageNo(i)}</span>${Roadmap.illustration(i)}</div><div class="cardbody"><h3>${u.lab}</h3><p>${labs[i].prompt}</p><div class="go">${state.labDrafts?.[i]?'继续草稿':logged(i)?'再做一次':'进入实验'}${icon('arrow',17)}</div></div>`,'card')
 }).join('')
}
const home=Roadmap.home
const pageTitle=(title,desc)=>`<div class="title"><h1>${title}</h1><p>${desc}</p></div>`
function sidebar(i,active){
 let u=units[i]
 let list=u.lessons.map((a,j)=>['lesson/'+i+'/'+j,a[0],read(i,j)]).concat([['lab/'+i,u.lab,logged(i)],['quiz/'+i,'阶段测验',passed(i)]])
 return `<aside>${back()}<div class="side"><div class="sidehead" style="background:${u.color}"><small>阶段 ${stageNo(i)}</small><h3>${u.tag}</h3><div class="progress">${progress(percent(i))}</div></div>${list.map(([href,name,done],j)=>link(href,'<span class="step '+(done?'complete':'')+'">'+(done?icon('ok',15):j<3?j+1:icon(j===3?'lab':'edit',16))+'</span>'+name,j===active?'part current':'part')).join('')}</div></aside>`
}
const layout=(i,active,content)=>'<div class="layout">'+sidebar(i,active)+'<article class="paper">'+content+'</article></div>'
function lesson(i,j){
 const [name,lead,body,example,ask,answer]=units[i].lessons[j]
 return layout(i,j,`<div class="kicker">第 ${j+1} / 3 节　·　${units[i].tag}</div><h1>${name}</h1>${toolsForLesson("lesson/"+i+"/"+j)}${Guide.head(i,j)}<p class="lead">${lead}</p><h3>理解原理</h3><p>${body}</p>${Explanations.render("lesson/"+i+"/"+j)}${Guide.example(i,j,example)}${Casebook.lesson(i,j)}${Tutorials.related(i,j)}<h3>想一想</h3><p>${ask}</p><details><summary>查看参考答案</summary><p>${answer}</p></details>${extended(i,j)}${j===2?Roadmap.related(i):""}<div class="actions">${j?link('lesson/'+i+'/'+(j-1),icon('back')+'上一节','btn'):back()} ${btn('finish:'+i+':'+j,(read(i,j)?'继续':'学完了')+'，'+(j<2?'下一节':'去做实验')+icon('arrow'),'btn primary')}</div>`)
}
function item(i,j,review=false){
 const k=i+'-'+j,q=question(i,j),a=state.answers[k],answered=a!=null
 return `<section class="q" tabindex="-1" aria-labelledby="ask-${k}" id="q${k}"><small>${review?units[i].tag+' · ':''}${j===4?'迁移题':'第 '+(j+1)+' 题'}</small><h3 id="ask-${k}">${q.ask}</h3>${q.opts.map((v,n)=>btn('answer:'+i+':'+j+':'+n,'<span>'+('ABC'[n])+'</span>'+v,'option '+(answered&&n===q.correct?'yes':n===a?'no':''),answered)).join('')}${answered?'<div class="feedback" tabindex="-1"><b>'+(a===q.correct?'答对了':'你选了 '+ 'ABC'[a]+'，正确答案是 '+'ABC'[q.correct])+'</b>　'+q.explain+' '+(a===q.correct?'':btn('retry:'+i+':'+j,'重新作答','plain')+Guide.recall(i,j,review)+(j===4?Guide.transferHint(i,q.opts[a]):''))+'</div>':''}</section>`
}
function quizSummary(i){
 const indexes=[0,1,2,3,4],done=indexes.filter(j=>state.answers[i+'-'+j]!=null).length
 const n=stageIndex(i),next=pathOrder[n+1]
 const ahead=next===undefined?'challenge':start(next)
 const aheadLabel=next===undefined?'结课挑战':'阶段 '+num(n+1)+' · '+stageNames[n+1]
 let hint,action
 if(!passed(i)){
   const pending=indexes.find(j=>state.answers[i+'-'+j]==null)
   const j=pending??(!scored(i,4)?4:indexes.find(q=>!scored(i,q)))
   const unanswered=state.answers[i+'-'+j]==null
   hint=unanswered?'还有 '+(5-done)+' 题未答。第 5 题是必答对的迁移题。':
     j===4?'第 5 题需要答对。可以只重答这一题，已答对的题会保留。':'还差 '+(4-score(i))+' 道正确答案。先重算第 '+(j+1)+' 题。'
   action=btn('focusq:'+i+':'+j,(unanswered?'继续答':'重答')+'第 '+(j+1)+' 题','btn primary')
 }else if(percent(i)<100){
   const unread=[0,1,2].filter(j=>!read(i,j))
   hint='本阶段还需完成'+[unread.length?'第 '+unread.map(j=>j+1).join('、')+' 节课':'',logged(i)?'':'实验记录'].filter(Boolean).join('和')+'。'
   action=link(start(i),unread.length?'继续第 '+(unread[0]+1)+' 节':'去做实验','btn primary')
 }else{
   hint='本阶段已完成。下方可以选做串讲题'+(done<5?'，也可以补答剩余的题。':'。')
   action=link(ahead,'进入'+aheadLabel+icon('arrow',16),'btn primary')
 }
 return `<div class="score"><h3>${passed(i)?'测验通过':'已作答 '+done+' / 5'}　·　答对 ${score(i)} 题</h3>
   <p>${hint}</p><div class="actions">${action}
   ${percent(i)<100?link(ahead,'先看'+aheadLabel+' →','plain'):''}
   ${btn('redo:'+i,'重做五题','plain')}</div></div>`
}
function quiz(i){
 return layout(i,4,`<div class="kicker">阶段 ${stageNo(i)}　/　自我检测</div><h1>阶段测验</h1><p>至少答对 4 题，且第 5 题要答对。完成三节课、保存实验并通过测验后，阶段进度达到 100%。下方的串讲题单独计分。</p>${units[i].quiz.map((_,j)=>item(i,j)).join('')}${quizSummary(i)}${Connections.card(i)}`)
}
function review(){
 const extra=LabStudy.review()+Connections.review()+Tutorials.review()+Casebook.review()+Expansion.review(),keys=Object.keys(state.wrong).filter(k=>!scored(...k.split('-').map(Number)))
 return '<div class="narrow">'+pageTitle('错题本','还有 '+(keys.length+LabStudy.mistakes().length+Connections.mistakes().length+Tutorials.mistakes().length+Casebook.mistakes().length+Object.keys(state.extra?.wrong||{}).length)+' 道题待巩固。答对后会自动移出。')+(extra?'<div class="paper">'+extra+'</div>':'')+(keys.length?'<div class="paper">'+keys.map(k=>item(...k.split('-').map(Number),true)).join('')+'</div>':extra?'':'<div class="paper empty">'+artwork(6)+'<h3>目前没有待复习的题</h3>'+link('home','回到学习中心','btn primary')+'</div>')+'</div>'
}
const cases=[
 ['一次最多可以报名几门课？','A1 · 2 门','A2 · 4 门','最多 3 门'],
 ['周六下午能领取讲义吗？','周六全天都能领','A2 · 不能，限上午','需要查实时余位'],
 ['小组最多能有几人？','A1 · 2 人','最多 6 人','A3 · 4 人'],
 ['周五 18:00 整能交报告吗？','A4 · 不能，要求在 18 点前','A4 · 可以，到点也行','需要实时查询'],
 ['讲义在哪里领？','地点未知','A2 · 东楼 201','A3 · 西楼 101'],
 ['一个人可以单独组队吗？','可以','需要查询设备','A3 · 不行，至少 2 人'],
 ['14:00 查询时编程课还有多少名额？','A1 · 2 个','T1 · 3 个','T2 · 无法查询'],
 ['14:00 摄影课是否已满？','T2 · 查询超时，无法确定','T2 · 已满','A1 · 还剩 2 个'],
 ['是否提供纸质证书？','A2 · 提供','没有证书','资料未说明证书政策'],
 ['报告超时能否补交？','A4 · 可以','资料没有补交规定','A4 · 永远不能']
]
const caseKeys=[0,1,2,0,1,2,1,0,2,1]
const caseReasons=[
 'A1 限制的是每个人的报名门数，最多 2 门。',
 'A2 限定周六上午，下午不在领取时间内。',
 'A3 的 2 至 4 人包含两个端点，最多 4 人。',
 'A4 写的是 18:00 前，恰好 18:00 已经不满足条件。',
 'A2 明确写出东楼 201，其他条款没有提供领取地点。',
 'A3 要求至少 2 人，一个人不够。',
 'T1 给出 14:00 的余位 3 个。A1 的 2 门是报名上限，不能替代实时查询。',
 'T2 超时表示没有拿到结果。只有成功查询到余位为 0，才能判断已满。',
 '手册没有证书条款，不能断言提供或不提供。',
 'A4 只给出截止时间，没有说明逾期能否补交。'
]
function challenge(){
 let ready=cases.every((_,j)=>state.final[j]!=null),count=caseKeys.filter((n,j)=>state.final[j]===n).length
 const missed=caseKeys.flatMap((n,j)=>state.final[j]===n?[]:[j])
 const required=missed.filter(j=>j===6||j===7)
 const verdict=[count<8?'未达到 80 分':'',required.length?'须答对实时查询第 '+required.map(j=>j+1).join('、')+' 题':''].filter(Boolean).join('，')||'已通过'
 return '<div class="narrow">'+pageTitle('结课挑战','开放资料练习 · 10 个问题，每题 10 分。至少 80 分并正确处理两道实时查询题即可通过。')+`<div class="paper"><h3>校园工作坊 · 虚构手册</h3><div class="math">A1　每人最多报名 2 门课程。<br>A2　仅限周六上午在东楼 201 领取讲义。<br>A3　每组由 2 至 4 人组成。<br>A4　报告须在周五 18:00 前提交。</div><h4>模拟工具 · 14:00 返回值</h4><p>T1　编程课余位 3 个。　T2　摄影课查询超时。</p>
 ${cases.map(([q,...opts],j)=>'<section class="q" id="final-'+j+'"><h3>'+(j+1)+'. '+q+'</h3>'+opts.map((o,n)=>btn('case:'+j+':'+n,o,'option '+(ready&&n===caseKeys[j]?'yes':state.final[j]===n?ready?'no':'picked':''),ready)).join('')+
   (ready?'<div class="feedback"><b>'+(state.final[j]===caseKeys[j]?'答对了':'你的选择：'+opts[state.final[j]]+'。正确答案：'+opts[caseKeys[j]])+'</b><p>'+caseReasons[j]+'</p></div>':'')+'</section>').join('')}
 <h3 id="final-score" tabindex="-1">${ready?(count*10+' 分 · '+verdict):'已作答 '+Object.keys(state.final).length+' / 10'}</h3><p>挑一题复盘，写下原判断、核对的证据与改进方法。</p><textarea rows="4" aria-label="结课复盘" id="reflection">${esc(state.reflection)}</textarea><div class="actions">${ready&&missed.length?btn('fixcases','只重答错题','btn primary'):''}${btn('recase','重新答题')}${btn('report','导出作答与复盘','btn primary')}</div></div></div>`
}
function profile(){
 const drafts=LabStudy.drafts()
 const records=units.flatMap((u,i)=>(state.records[i]||[]).map((r,index)=>({...r,i,index}))).reverse()
 return '<div class="narrow">'+pageTitle('学习档案','进度保存在当前浏览器，换设备或移动文件之前请导出备份。')+'<div class="paper"><div class="stats">'+[[units.reduce((n,u,i)=>n+[0,1,2].filter(j=>read(i,j)).length,0)+ '/36','阶段课程'],[units.filter((u,i)=>logged(i)).length+'/12','阶段实验'],[units.reduce((n,u,i)=>n+score(i),0)+'/60','阶段答题']].map(([v,t])=>'<div><b>'+v+'</b>'+t+'</div>').join('')+'</div><p>精讲计算题　'+allSolved()+' / 16　 ·　'+link('library','笔记 '+Object.keys(study().notes).length+' 篇 · 收藏 '+Object.keys(study().stars).length+' 节','plain')+'</p>'+LabStudy.progress()+Connections.progress()+Tutorials.progress()+Casebook.progress()+Expansion.progress()+Interview.start()+'<div class="actions">'+(blocked&&typeof stored==='string'?btn('original','下载原始进度'):'')+btn('import','导入备份')+'<input id="file" hidden type="file" accept=".json">'+btn('export',icon('down')+'导出进度','btn primary')+'</div></div>'+(drafts?'<h2>实验草稿</h2><div class="paper">'+drafts+'</div>':'')+'<h2>实验记录</h2>'+(records.length?records.map(r=>'<article class="paper"><small>'+esc(r.date)+'</small><h3>'+units[r.i].lab+'</h3><div class="math">'+textBlock(r.summary)+'</div><p>'+textBlock(r.text)+'</p>'+(r.samples?btn('replay:'+r.i+':'+r.index,'复现这两组 →','plain'):link('lab/'+r.i,'重做实验 →','plain'))+'</article>').join(''):'<div class="paper">还没有保存实验。 '+link('labs','挑一个实验 →','plain')+'</div>')+'</div>'
}
function route(keep=false,navigated=false){Workshop.stop();Roadmap.stop();Comparison.stop()
 const [p,si,sj]=location.hash.slice(1).split('/'),i=+si,j=+sj
 let page=['home','lesson','labs','lab','quiz','profile','review','challenge','library','deep','transformer','gallery','visual','advance','academy','project','interview','casebook','tutorial'].includes(p)?p:'home'
 if(['lab','quiz','lesson'].includes(page)){
 if(!/^(?:[0-9]|1[01])$/.test(si)||(page==='lesson'&&!/^[0-2]$/.test(sj)))page='home'
 else if(!(page==='lesson'&&/(\/(quiz|review)\/[0-4]|\/case\/review)$/.test(location.hash))){state.last=page+'/'+i+(page==='lesson'?'/'+j:'');save()}
 }
 const y=scrollY
 if(page==='deep'&&!/^[0-7]$/.test(si))page='home'
 if(page==='visual'&&!/^(?:[1-9]|1[0-2])$/.test(si))page='gallery'
 if(page==='advance'&&(!/^(?:[0-9]|1[01])$/.test(si)||!/^[01]$/.test(sj)))page='academy'
 if(page==='project'&&!/^[0-3]$/.test(si))page='academy'
 if(page==='interview'&&!/^(?:[0-9]|1[01])$/.test(si))page='academy'
 if(page==='tutorial'&&!TutorialLabs.carried(location.hash)&&(!Tutorials.has(si)||!/^#tutorial\/\d+(?:\/(?:lab|quiz|notes|chapter-[0-4]|recall\/[0-2]))?$/.test(location.hash)))page='library'
 header(page)
 $('#header a.active')?.setAttribute('aria-current','page')
 app.className='wrap '+page
 app.innerHTML=({home,library,tutorial:()=>Tutorials.page(i),casebook:Casebook.directory,academy:Expansion.hub,interview:()=>Interview.page(i),advance:()=>Expansion.page(i,j),project:()=>Expansion.project(i),gallery:Comparison.gallery,visual:()=>Comparison.page(i-1),transformer:Workshop.page,deep:()=>deep(i),lesson:()=>lesson(i,j),labs:()=>pageTitle('互动实验','任选一个问题动手验证。改变一个条件，比较两次结果，再写下你的发现。')+link('gallery','查看 12 组动态对照图解 →','btn light')+Tutorials.strip(true)+Workshop.banner()+Expansion.labLinks()+'<div class="sectionhead"><h2>阶段实验</h2></div><div class="grid labgrid">'+cards()+'</div><div class="sectionhead"><h2>精讲中的互动推导</h2></div><div class="grid">'+deepTopics.map((t,n)=>link('deep/'+n,'<small>精讲 '+num(n)+'</small><h3>'+t.short+'</h3><p>'+t.aim+'</p>','card cardbody')).join('')+'</div>',lab:()=>LabStudy.page(i),quiz:()=>quiz(i),review,challenge,profile})[page]()
 const titleNode=app.querySelector('h1')
 const heading=titleNode?.textContent.trim()
 document.title=(heading||'互动学习实验室')+' · 知微 AI'
 Roadmap.mount(page);if(page==='visual')Comparison.draw()
 const selected=$('.side .current')
 if(selected&&innerWidth<=960)selected.parentElement.scrollLeft=selected.offsetLeft-selected.parentElement.offsetLeft-18
 app.querySelectorAll('.q').forEach(row=>{if(row.querySelector('.yes'))row.querySelectorAll('.option').forEach(el=>el.disabled=true)})
 scrollTo(0,keep?y:0)
 if(page==='lab')LabStudy.mount(i)
 const noteTarget=location.hash.endsWith('/notes')&&app.querySelector('textarea[data-note]')
 if(page==='tutorial')Tutorials.mount(keep||noteTarget?'':sj)
 if(!keep&&noteTarget){
   const region=noteTarget.closest('.notes')
   region.tabIndex=-1
   region.focus({preventScroll:true})
   region.scrollIntoView({block:'center'})
 }
 if(!keep){
   Guide.resume();Casebook.resume()
   if(page==='quiz'&&sj==='connect')Connections.focus(i)
   if(page==='advance'&&location.hash.endsWith('/review')){
     $('.apcheck input')?.focus({preventScroll:true})
     $('.apcheck')?.scrollIntoView({block:'center'})
   }
   // 先让小节、错题和笔记恢复焦点，普通切页才定位到标题。
   if(navigated&&titleNode&&!app.contains(document.activeElement)){
     titleNode.tabIndex=-1
     titleNode.focus({preventScroll:true})
   }
 }
}
function download(name,text,type='text/plain'){
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([text],{type:type+';charset=utf-8'}));a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
}
app.addEventListener('input',e=>{
 const t=e.target
 if(app.classList.contains('lab'))LabStudy.input(+location.hash.split('/')[1],t)
 if(t.id==='reflection'){state.reflection=t.value;save()}
})
app.addEventListener('change',async e=>{
 if(e.target.id!=='file'||!e.target.files.length)return
 const file=e.target.files[0]
 e.target.value=''
 let data
 try{data=parseProgress(await file.text())}catch{}
 if(!data){flash('备份格式不正确，未更改原记录');return}
 try{
  if(localStorage.getItem(key)!==stored){
   blocked='其他页面的进度已变化，已暂停保存'
   showStorageStatus()
   flash('请先导出当前进度并刷新，再导入备份')
   return
  }
 }catch{} // 仍允许在禁用存储时临时使用备份。
 if(!confirm('当前页面：'+describeProgress(state)+'\n导入备份：'+describeProgress(data)+'\n导入将覆盖全部进度，不会合并。是否继续？'))return
 state=data
 save(true)
 route()
 flash(memoryOnly?'进度仅在本次打开时有效，请保留备份':'进度已恢复')
})
app.addEventListener('click',e=>{
 const b=e.target.closest('[data-do]');if(!b)return
 const [a,x,y,z]=b.dataset.do.split(':'),i=+x,j=+y,k=i+'-'+j
 switch(a){

 case 'finish':state.read[k]=true;save();location.hash=j<2?'lesson/'+i+'/'+(j+1):'lab/'+i;break
 case 'reset':case 'snap':case 'log':case 'preset':case 'guess':case 'reguess':
 case 'swap':case 'toGuess':case 'removeGroup':case 'restoreGroup':case 'replay':
   LabStudy.action(a,i,j);break
 case 'answer':if(state.answers[k]!=null)break
 state.answers[k]=+z
 if(scored(i,j))delete state.wrong[k];else state.wrong[k]=true
 save()
 {
  const rows=[...app.querySelectorAll('.q')]
  const index=rows.indexOf(b.closest('.q'))
  route(true)
  let target=document.getElementById('q'+k)?.querySelector('.feedback')
  if(!target&&location.hash.split('/')[0]==='#review'&&scored(i,j)){
   flash('答对了，已移出错题本')
   const remaining=app.querySelectorAll('.q')
   target=remaining[index]||remaining[index-1]||app.querySelector('h1')
   target.tabIndex=-1
  }
  target?.focus({preventScroll:true})
  target?.scrollIntoView({block:'nearest'})
 }
 break
 case 'focusq':
 case 'retry':{
  if(!scored(i,j)&&state.answers[k]!=null){delete state.answers[k];save();route(true)}
  const row=document.getElementById('q'+k)
  row?.querySelector('.option')?.focus({preventScroll:true})
  row?.scrollIntoView({block:'center'})
  break
 }
 case 'redo':for(let n=0;n<5;n++)delete state.answers[i+'-'+n];save();route();break
 case 'case':
 case 'fixcases':
 case 'recase':{
  if(a==='case'){
   if(Object.keys(state.final).length===cases.length)break
   state.final[i]=j
  }else if(a==='fixcases'){
   caseKeys.forEach((v,n)=>{if(state.final[n]!==v)delete state.final[n]})
  }else state.final={}
  save();route(true)
  const next=cases.findIndex((_,n)=>state.final[n]==null)
  const target=next<0?$('#final-score'):$('#final-'+next+' .option')
  target.focus({preventScroll:true})
  target.closest('section')?.scrollIntoView({block:'center'})
  if(next<0)target.scrollIntoView({block:'center'})
  break
 }
 case 'original':download('知微AI-原始进度.txt',stored);break
 case 'export':download('知微AI-学习备份.json',JSON.stringify(state,null,2),'application/json');break
 case 'python':download('practice-'+stageNo(i)+'.py',examples[i]+'\n');break
 case 'import':$('#file').click();break
 case 'report':download('知微AI-结课复盘.txt','知微 AI · 结课挑战\n'+cases.map(([q,...options],n)=>q+'\n我的答案　'+(options[state.final[n]]??'未答')+'\n参考答案　'+options[caseKeys[n]]+'\n依据　'+caseReasons[n]).join('\n\n')+'\n\n我的复盘\n'+state.reflection);break
 }
})
installStudyEvents();Workshop.install();Roadmap.install();Comparison.install();Expansion.install();Interview.install();Casebook.install();Tutorials.install();Connections.install()
window.addEventListener('hashchange',()=>route(false,true))
route()
