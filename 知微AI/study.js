// 专题进度与入门课分开保存。旧版备份没有 study 字段。
function studyData(){
 return {notes:{},stars:{},solved:{},recent:''}
}
function safeStudy(d){
 if(d===undefined)return true
 if(!d||typeof d.recent!=='string'||(d.recent&&!/^deep\/[0-7]$/.test(d.recent)))return false
 const isMap=(obj,re,test)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.entries(obj).every(([k,v])=>re.test(k)&&test(v))
 const lessonKey=/^(tutorial\/\d+|advance\/(?:[0-9]|1[01])\/[01]|deep\/[0-7]|lesson\/(?:[0-9]|1[01])\/[0-2])$/
 const validKey=k=>!k.startsWith("tutorial/")||Tutorials.has(k.slice(9))
 return isMap(d.notes,lessonKey,x=>typeof x==='string')&&isMap(d.stars,lessonKey,x=>x===true)&&Object.keys(d.notes).every(validKey)&&Object.keys(d.stars).every(validKey)&&isMap(d.solved,/^[0-7]-[01]$/,x=>x===true)
}
function study(){
 return state.study??=studyData()
}
function toolsForLesson(key){
 return '<div class="studytools">'+btn('star:'+key,icon('star',17)+(study().stars[key]?'已收藏':'收藏本课'),'plain')+link('library',icon('book',16)+' 搜索与笔记','plain')+'</div>'
}
function notes(key){
 return '<div class="notes"><h4>'+icon('edit',17)+' 随课笔记</h4><textarea data-note="'+key+'" aria-label="随课笔记" placeholder="试着用自己的话解释一个概念，或写下还没想通的问题。" rows="3">'+esc(study().notes[key])+'</textarea><small>随输入记录在当前浏览器，可在学习档案导出备份。</small></div>'
}
function extended(i,j){
 const [ask,story,trap,prompt,answer,d]=transfer[3*i+j]
 return '<details class="transfer"><summary>选学 · 换个场景　'+ask+'</summary><p>'+story+'</p><blockquote><b>容易混淆的地方</b><br>'+trap+'</blockquote><h4>'+prompt+'</h4><details><summary>对照你的思路</summary><p>'+answer+'</p></details>'+(d===null?'':link('deep/'+d,'关联精讲　'+deepTopics[d].title+icon('arrow',17),'plain'))+'</details>'+notes('lesson/'+i+'/'+j)
}
const solvedCount=i=>Number(!!study().solved[i+'-0'])+Number(!!study().solved[i+'-1'])
const allSolved=()=>Object.keys(study().solved).length
function studyStrip(){
 return '<section class="strip">'+link(study().recent||'deep/0','<span class="stripicon">'+icon('book',23)+'</span><span><b>从向量到生成</b><small>8 节精讲 · 互动推导 · 已解 '+allSolved()+'/16 题</small></span><strong>'+(study().recent?'继续精讲':'进入精讲')+icon('arrow',17)+'</strong>','deepstart')+link('library','搜索课程与笔记','findlink')+'</section>'
}
let libraryFilter=0,libraryQuery=''
function contents(){
 const courses=pathOrder.flatMap(i=>units[i].lessons.map((l,j)=>({key:'lesson/'+i+'/'+j,label:'阶段 '+stageNo(i)+' · '+units[i].tag,title:l[0],search:l.join(' ')+Explanations.search("lesson/"+i+"/"+j)+Casebook.get(i,j).flat(2).join(' ')+transfer[i*3+j].join(' ')+Guide.stages[stageIndex(i)].goals[j]+Guide.outline(stageIndex(i),l.join(" "))})))
 const topics=deepTopics.map((t,i)=>({key:'deep/'+i,label:'精讲 '+num(i)+' · '+t.short,title:t.title,search:[t.tags,t.aim,Explanations.search("deep/"+i),Guide.deepNotes[i],t.intro,t.steps.flat().join(' '),t.trap].join(' ')}))
 return [...courses,...topics,...Expansion.listing(),...Tutorials.listing()]
}
function searchRow(e,q){
 const note=study().notes[e.key]||''
 let href=e.key,label=e.label,text=note
 const inNote=q&&note.toLowerCase().includes(q)
 if(note&&(libraryFilter===4||inNote)){
   href+='/notes'
   label+=' · 随课笔记'
 }else if(q&&e.key.startsWith('tutorial/')&&!e.title.toLowerCase().includes(q)){
   const chapters=tutorialContent[Number(e.key.slice(9))].chapters
   const j=chapters.findIndex(parts=>parts.some(s=>s.toLowerCase().includes(q)))
   if(j>=0){
     href+='/chapter-'+j
     label+=' · 第 '+(j+1)+' 节'
     text=chapters[j].find(s=>s.toLowerCase().includes(q))
   }
 }
 const at=q?text.toLowerCase().indexOf(q):-1
 const start=Math.max(0,at-20),end=Math.max(85,at+q.length+40)
 const snippet=at<0?esc(text.slice(0,100)):esc(text.slice(start,at))+'<mark>'+esc(text.slice(at,at+q.length))+'</mark>'+esc(text.slice(at+q.length,end))
 const preview=text?'<span class="preview">'+(start?'…':'')+snippet+(text.length>(at<0?100:end)?'…':'')+'</span>':''
 return link(href,'<span><small>'+label+(study().stars[e.key]?'　★ 已收藏':'')+'</small><b>'+e.title+'</b>'+preview+'</span>'+icon('arrow'),'librow')
}
function libraryList(){
 let q=libraryQuery.trim().toLowerCase(),rows=contents().filter(e=>{
 const note=study().notes[e.key]||''
 const mode=[true,e.key.startsWith('lesson/'),e.key.startsWith('deep/'),!!study().stars[e.key],!!note.trim(),e.key.startsWith('advance/'),e.key.startsWith('tutorial/')][libraryFilter]
 return mode&&[e.title,e.label,e.search,note].join(' ').toLowerCase().includes(q)
 })
 return '<p class="hint" role="status">找到 '+rows.length+' 节课</p>'+rows.map(e=>searchRow(e,q)).join('')+(rows.length?'':'<p>没有匹配的课程。可以更换关键词或切换分类。</p>')
}
function library(){
 return '<div class="narrow">'+pageTitle('课程与笔记','搜索 36 节阶段课、8 节精讲、24 节进阶课、'+tutorialContent.length+' 节专题长课和自己的笔记。')+'<div class="paper library"><input type="search" id="search" aria-label="搜索课程和笔记" placeholder="试试 Attention、梯度或矩阵" value="'+esc(libraryQuery)+'"><div class="filters">'+['全部','阶段课','精讲','收藏','笔记','进阶','专题长课'].map((t,i)=>'<button type="button" data-do="view:'+i+'" aria-pressed="'+(i===libraryFilter)+'" class="'+(i===libraryFilter?'chosen':'')+'">'+t+'</button>').join('')+ '</div>'+Casebook.progress()+'<div id="found">'+libraryList()+'</div></div></div>'
}
let deepParams=[]
function deepControls(i){
 return deepLabs[i][0].map(([label,def,opts,max,step,scale],j)=>'<label for="deep-control-'+j+'">'+label+(Array.isArray(opts)?'<select id="deep-control-'+j+'" data-param="'+j+'">'+opts.map((v,k)=>'<option value="'+k+'" '+(k===def?'selected':'')+'>'+v+'</option>').join('')+'</select>':'<output id="display'+j+'">'+def/(scale||1)+'</output><input id="deep-control-'+j+'" aria-label="'+label+'" aria-valuetext="'+def/(scale||1)+'" type="range" data-param="'+j+'" value="'+def+'" min="'+opts+'" max="'+max+'" step="'+step+'">')+'</label>').join('')
}
function draw(i){
 const target=$('#deepvisual')
 target.innerHTML=deepLabs[i][1](deepParams)
 document.querySelectorAll('[data-param]').forEach(el=>{
 const j=Number(el.dataset.param)
 el.value=deepParams[j]
 const display=$('#display'+j)
 if(display){
   display.textContent=deepParams[j]/(deepLabs[i][0][j][5]||1)
   el.setAttribute('aria-valuetext',display.textContent)
 }
 })
}
function numeric(i,j){
 const [question,ans,ex]=deepTopics[i].tasks[j],done=study().solved[i+'-'+j]
 return '<form class="mini" data-topic="'+i+'" data-problem="'+j+'"><label for="num'+j+'">'+(j+1)+'．'+question+'</label><div><input type="number" step="any" id="num'+j+'" required placeholder="输入数字"><button class="btn light">核对</button></div><div class="response" role="status">'+(done?'已通过 · '+ex:'')+'</div></form>'
}
function deep(i){
 const t=deepTopics[i],key='deep/'+i,[u,l]=t.base
 study().recent=key;save()
 deepParams=deepLabs[i][0].map(c=>c[1])
 const menu=deepTopics.map((s,j)=>link('deep/'+j,'<span class="step '+(solvedCount(j)===2?'complete':'')+'">'+(solvedCount(j)===2?icon('ok',15):num(j))+'</span>'+s.short,j===i?'part current':'part')).join('')
 return `<div class="layout"><aside>${back()}<div class="side"><div class="sidehead" style="background:#e9e4ff"><small>精讲专题 · 8 节</small><h3>从向量到生成</h3><small id="deepcount">已解 ${allSolved()} / 16 题</small></div>${menu}</div></aside>
 <article class="paper deeparticle"><div class="kicker">精讲 ${num(i)} / 08　·　${i<4?'数学基础':'单头注意力与生成'}</div>
 <h1>${t.title}</h1>${toolsForLesson(key)}
 <div class="goal"><strong>本节目标</strong>　${t.aim}<br>${link('lesson/'+u+'/'+l,'回顾基础课 · '+units[u].lessons[l][0]+' →','plain')}</div>
 ${Guide.deep(i)}<p class="lead">${t.intro}</p>
 ${t.steps.map(([name,body,f],idx)=>'<h3><span class="badge">'+(idx+1)+'</span>'+name+'</h3><p>'+body+'</p><div class="formula">'+textBlock(f)+'</div>'+(idx===t.steps.length-1?Explanations.render(key)+'<div class="workbench"><div class="actions"><h4>动手验证</h4>'+btn('default:'+i,icon('refresh',16)+' 恢复默认','plain')+'</div><p>'+t.try+'</p><div class="controls">'+deepControls(i)+'</div><div id="deepvisual" aria-live="polite">'+deepLabs[i][1](deepParams)+'</div></div>':'')).join('')}
 <blockquote><b>容易混淆的地方</b><br>${t.trap}</blockquote>
 <details><summary>Python 练习 · ${t.short}</summary><p>${t.code}</p><pre><code>${esc(deepExamples[i])}</code></pre>${btn('practice:'+i,icon('down')+' 下载 Python 练习','btn')}</details>
 <h3>换一组数字再算一次</h3><p class="hint">按题目给出的条件计算，和上面的可调参数相互独立。答对后自动记录。</p>${numeric(i,0)+numeric(i,1)}
 ${i>=4?Workshop.banner():''}${notes(key)}<div class="actions">${i?link('deep/'+(i-1),'上一节','btn'):back()}${i<7?link('deep/'+(i+1),'下一节 · '+deepTopics[i+1].short+icon('arrow',17),'btn primary'):link('library','查看课程与笔记','btn primary')}</div></article></div>`
}
function installStudyEvents(){
 app.addEventListener('input',e=>{
 const el=e.target
 if(el.dataset.param!==undefined){deepParams[+el.dataset.param]=+el.value;draw(+location.hash.split('/')[1])}
 if(el.dataset.note){if(el.value.trim())study().notes[el.dataset.note]=el.value;else delete study().notes[el.dataset.note];save()}
 if(el.id==='search'){libraryQuery=el.value;$('#found').innerHTML=libraryList()}
 })
 app.addEventListener('submit',e=>{
 const form=e.target
 if(!form.matches('.mini'))return
 e.preventDefault()
 const i=+form.dataset.topic,j=+form.dataset.problem,task=deepTopics[i].tasks[j]
 const ok=Math.abs(form.querySelector('input').valueAsNumber-task[1])<.00051
 const answer=form.querySelector('.response')
 answer.className='response '+(ok?'yes':'no')
 answer.textContent=(ok?'答对了。':'再算一次。')+task[2]
 if(ok){
 study().solved[i+'-'+j]=true;save()
 $('#deepcount').textContent='已解 '+allSolved()+' / 16 题'
 if(solvedCount(i)===2){$('.part.current .step').innerHTML=icon('ok',15);$('.part.current .step').classList.add('complete')}
 }
 })
 app.addEventListener('click',e=>{
 const cell=e.target.closest('[data-cell]')
 if(cell){deepParams[1]=Number(cell.dataset.cell);draw(1);document.querySelector('[data-cell="'+deepParams[1]+'"]').focus({preventScroll:true});return}
 const b=e.target.closest('[data-do]')
 if(!b)return
 const [action,key]=b.dataset.do.split(':'),i=+key
 if(action==='default'){deepParams=deepLabs[i][0].map(c=>c[1]);draw(i)}
 if(action==='star'){
 const stars=study().stars
 if(stars[key])delete stars[key];else stars[key]=true
 save();b.innerHTML=icon('star',17)+(stars[key]?'已收藏':'收藏本课')
 }
 if(action==='view'){
   libraryFilter=i
   app.querySelectorAll('.filters button').forEach((el,j)=>{
     el.classList.toggle('chosen',j===i)
     el.setAttribute('aria-pressed',String(j===i))
   })
   $('#found').innerHTML=libraryList()
 }
 if(action==='practice')download('deep-'+num(i)+'.py',deepExamples[i]+'\n')
 })
}
