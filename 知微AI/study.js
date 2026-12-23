// 专题进度与入门课分开保存。旧版备份没有 study 字段。
function studyData(){
 return {notes:{},stars:{},solved:{},recent:''}
}
function safeStudy(d){
 if(d===undefined)return true
 if(!d||typeof d.recent!=='string'||(d.recent&&!/^deep\/[0-7]$/.test(d.recent)))return false
 const isMap=(obj,re,test)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.entries(obj).every(([k,v])=>re.test(k)&&test(v))
 const lessonKey=/^(deep\/[0-7]|lesson\/[0-7]\/[0-2])$/
 return isMap(d.notes,lessonKey,x=>typeof x==='string')&&isMap(d.stars,lessonKey,x=>x===true)&&isMap(d.solved,/^[0-7]-[01]$/,x=>x===true)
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
 return '<section class="transfer"><div class="kicker">换个场景</div><h3>'+ask+'</h3><p>'+story+'</p><blockquote><b>容易混淆的地方</b><br>'+trap+'</blockquote><h4>'+prompt+'</h4><details><summary>对照你的思路</summary><p>'+answer+'</p></details>'+link('deep/'+d,'关联精讲　'+deepTopics[d].title+icon('arrow',17),'plain')+'</section>'+notes('lesson/'+i+'/'+j)
}
const solvedCount=i=>Number(!!study().solved[i+'-0'])+Number(!!study().solved[i+'-1'])
const allSolved=()=>Object.keys(study().solved).length
function studyStrip(){
 return '<section class="strip">'+link(study().recent||'deep/0','<span class="stripicon">'+icon('book',23)+'</span><span><b>从向量到生成</b><small>8 节精讲 · 互动推导 · 已解 '+allSolved()+'/16 题</small></span><strong>'+(study().recent?'继续精讲':'进入精讲')+icon('arrow',17)+'</strong>','deepstart')+link('library','搜索课程与笔记','findlink')+'</section>'
}
let libraryFilter=0,libraryQuery=''
function contents(){
 const courses=units.flatMap((u,i)=>u.lessons.map((l,j)=>({key:'lesson/'+i+'/'+j,label:'单元 '+num(i)+' · '+u.tag,title:l[0],search:l.join(' ')+transfer[i*3+j].join(' ')})))
 const topics=deepTopics.map((t,i)=>({key:'deep/'+i,label:'精讲 '+num(i)+' · '+t.short,title:t.title,search:[t.tags,t.aim,t.intro,t.steps.flat().join(' '),t.trap].join(' ')}))
 return [...topics,...courses]
}
function libraryList(){
 let q=libraryQuery.trim().toLowerCase(),rows=contents().filter(e=>{
 const note=study().notes[e.key]||''
 const mode=[true,e.key.startsWith('deep/'),!!study().stars[e.key],!!note.trim()][libraryFilter]
 return mode&&[e.title,e.label,e.search,note].join(' ').toLowerCase().includes(q)
 })
 return '<p class="hint">找到 '+rows.length+' 节课</p>'+rows.map(e=>link(e.key,'<span><small>'+e.label+(study().stars[e.key]?'　★ 已收藏':'')+'</small><b>'+e.title+'</b>'+(study().notes[e.key]?'<span class="preview">'+esc(study().notes[e.key])+'</span>':'')+'</span>'+icon('arrow'),'librow')).join('')+(rows.length?'':'<p>没有匹配的课程。可以更换关键词或切换分类。</p>')
}
function library(){
 return '<div class="narrow">'+pageTitle('课程与笔记','搜索课程正文、精讲和自己的笔记。精讲从向量出发，逐步算出下一个词。')+'<div class="paper library"><input type="search" id="search" aria-label="搜索课程和笔记" placeholder="试试 Attention、梯度或矩阵" value="'+esc(libraryQuery)+'"><div class="filters">'+['全部','精讲','收藏','笔记'].map((t,i)=>btn('view:'+i,t,i===libraryFilter?'chosen':'')).join('')+'</div><div id="found">'+libraryList()+'</div></div></div>'
}
let deepParams=[]
function deepControls(i){
 return deepLabs[i][0].map(([label,def,opts,max,step,scale],j)=>'<label>'+label+(Array.isArray(opts)?'<select data-param="'+j+'">'+opts.map((v,k)=>'<option value="'+k+'" '+(k===def?'selected':'')+'>'+v+'</option>').join('')+'</select>':'<output id="display'+j+'">'+def/(scale||1)+'</output><input type="range" data-param="'+j+'" value="'+def+'" min="'+opts+'" max="'+max+'" step="'+step+'">')+'</label>').join('')
}
function draw(i){
 const target=$('#deepvisual')
 target.innerHTML=deepLabs[i][1](deepParams)
 document.querySelectorAll('[data-param]').forEach(el=>{
 const j=Number(el.dataset.param)
 el.value=deepParams[j]
 if($('#display'+j))$('#display'+j).textContent=deepParams[j]/(deepLabs[i][0][j][5]||1)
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
 <p class="lead">${t.intro}</p>
 ${t.steps.map(([name,body,f],idx)=>'<h3><span class="badge">'+(idx+1)+'</span>'+name+'</h3><p>'+body+'</p><div class="formula">'+textBlock(f)+'</div>'+(idx===0?'<div class="workbench"><div class="actions"><h4>动手验证</h4>'+btn('default:'+i,icon('refresh',16)+' 恢复默认','plain')+'</div><p>'+t.try+'</p><div class="controls">'+deepControls(i)+'</div><div id="deepvisual" aria-live="polite">'+deepLabs[i][1](deepParams)+'</div></div>':'')).join('')}
 <blockquote><b>容易混淆的地方</b><br>${t.trap}</blockquote>
 <details><summary>Python 练习 · ${t.short}</summary><p>${t.code}</p><pre><code>${esc(deepExamples[i])}</code></pre>${btn('practice:'+i,icon('down')+' 下载 Python 练习','btn')}</details>
 <h3>换一组数字再算一次</h3><p class="hint">按题目给出的条件计算，和上面的可调参数相互独立。答对后自动记录。</p>${numeric(i,0)+numeric(i,1)}
 ${notes(key)}<div class="actions">${i?link('deep/'+(i-1),'上一节','btn'):back()}${i<7?link('deep/'+(i+1),'下一节 · '+deepTopics[i+1].short+icon('arrow',17),'btn primary'):link('library','查看课程与笔记','btn primary')}</div></article></div>`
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
 if(action==='view'){libraryFilter=i;route(true)}
 if(action==='practice')download('deep-'+num(i)+'.py',deepExamples[i]+'\n')
 })
}
