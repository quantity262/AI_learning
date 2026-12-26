// 进阶课的下标固定为地图序号，独立于原有阶段的存储 ID。
const Expansion=(()=>{
 const projects=[
  {title:'预测阅读时间',goal:'按用户切分数据，比较均值与线性回归。',stage:2,
   steps:['在 split 里将 C、D 的所有记录留出，其余用于训练。函数应适用于任意留出名单并保留顺序。','在 fit 里只用训练集计算斜率。把 x 与 y 各自减去均值，乘积之和除以 x 离均差的平方和，再由均值反推截距。','所有 x 相同时令斜率为 0。比较两种模型在同一留出集上的平均绝对误差（MAE）。'],
   result:'斜率 3，截距 1。留出集 MAE 从 6.750 降到 0.500 分钟。',reflect:'如果同一读者同时出现在两边，评估结果还能代表对新读者的预测吗？换一组留出名单，在单独的副本上比较误差。'},
  {title:'手写二分类器',goal:'从零实现梯度更新，用数值差分查错。',stage:4,
   steps:['观察 OR 真值表。每条记录有两个特征，求梯度时再补一个常数 1，对应偏置项。用已有的打分和概率函数计算每个预测。','在 gradient 中累加 (预测概率 − 真实标签) × 各维输入，最后除以样本数。','在 update 中返回新权重 w − 学习率 × 梯度。先通过中心差分校验，再运行 200 轮更新。'],
   result:'学习率 0.5，平均损失从约 0.69315 降至 0.08976，四条训练样本都分对。',reflect:'把学习率降至原来的十分之一，记录同样轮数的损失。为什么四个训练样本全部正确，仍不足以证明模型能泛化？'},
  {title:'评测资料检索',goal:'对照查询改写前后的命中率与拒答。',stage:9,
   steps:['在 similarity 中把文本拆成相邻双字的集合。交集大小除以两个集合大小乘积的平方根。任何集合为空就返回 0。','在 retrieve 中根据开关查别名，计算相似度，丢弃零分结果，按得分降序、编号升序返回前 k 个编号。','分别检查 5 个有答案的问题和 1 个无答案的问题。对照“录像”和“录播”的结果。'],
   result:'Hit@2 从 60% 升到 100%，两次都正确拒答 1 条。',reflect:'别名表已经覆盖了测试中的两种说法。再加一条没见过的同义问法和一条包含关键词的无关问题，看看还会不会全部通过。'},
  {title:'校验模型回答',goal:'用 Java 核对课程、引用与剩余名额。',stage:8,
   steps:['在 check 里检查返回对象和字段。空值、空白文本、余位超出 0 到 30 时返回 INVALID。','核对请求课程、回复课程和引用对应的课程。来源缺失或课程不符时返回 UNSUPPORTED。','最后核对余位。数字不同返回 CONFLICT，一致返回 ACCEPT。余位 0 也可能是正确答案。'],
   result:'11 个样例全部通过，覆盖空值、边界、缺失来源、错误课程和数量冲突。',reflect:'如果快照已经过期，仅靠这些字段能发现吗？给证据加上采集时间，设计一条能暴露过期问题的测试。'}
 ]
 const stage=/^(?:[0-9]|1[01])$/,problem=/^(?:[0-9]|1[01])-[01]$/
 function valid(x){
   if(x===undefined)return true
   const check=(o,re,test)=>!!o&&typeof o==='object'&&!Array.isArray(o)&&Object.entries(o).every(([k,v])=>re.test(k)&&test(v,k))
   return !!x&&check(x.solved,problem,v=>v===true)&&check(x.wrong,problem,v=>v===true)&&
     check(x.projects,/^[0-3]$/,v=>v===true)&&check(x.pins,stage,(a,n)=>{
       const cs=Applied.controls[n]
       return Array.isArray(a)&&a.length===cs.length&&cs.every(([,init,min,max,step],i)=>{
         const v=a[i]
         return Number.isInteger(v)&&(Array.isArray(min)?v>=0&&v<min.length:v>=min&&v<=max&&(v-min)%step===0)
       })
     })
 }
 const data=()=>state.extra??={solved:{},wrong:{},projects:{},pins:{}}
 const count=o=>Object.keys(o).length
 const key=(i,j)=>'advance/'+i+'/'+j
 const solved=(n,j)=>!!data().solved[n+'-'+j]
 const pending=(n,j)=>!!data().wrong[n+'-'+j]
 const status=(n,j)=>pending(n,j)?(solved(n,j)?'曾答对 · 待复习':'待复习'):solved(n,j)?'已答对':'按题面数值计算'
 function listing(){
   return advancedContent.flatMap((t,n)=>t.lessons.map((l,j)=>({
     key:key(n,j),label:'进阶 '+num(n)+' · '+t.name,title:l[0],search:[t.lab,t.challenge,Explanations.search(key(n,j)),Guide.outline(n,t.lab+l.join(" ")),...l].join(' ')
   })))
 }
 const progress=()=>link('academy','进阶计算题曾答对 '+count(data().solved)+' / 24　·　待复习 '+count(data().wrong)+'　·　实验对照 '+count(data().pins)+' / 12　·　项目自评 '+count(data().projects)+' / 4 →','plain')
 function review(){
   return Object.keys(data().wrong).map(k=>{
     const [n,j]=k.split('-').map(Number)
     return link(key(n,j)+'/review','<span><small>进阶 '+num(n)+' · '+advancedContent[n].name+'</small><b>'+advancedContent[n].lessons[j][5]+'</b></span>'+icon('arrow'),'librow')
   }).join('')
 }
 const labLinks=()=>'<div class="sectionhead"><h2>进阶实验</h2>'+link('academy','全部进阶课 →','plain')+'</div><div class="aplinks">'+advancedContent.map((a,n)=>link(key(n,0),num(n)+'　'+a.lab+icon('arrow',15))).join('')+'</div>'
 function hub(){
   const first=Object.keys(data().wrong)[0]
   const todo=first?key(...first.split('-'))+'/review':advancedContent.flatMap((a,n)=>a.lessons.map((_,j)=>solved(n,j)?null:key(n,j))).find(Boolean)
   return `<section class="apintro"><div><h1>进阶实战</h1><p>每个阶段有两节进阶课，共用一个实验。改变一个条件，再用计算题验证你的判断。</p>
   ${link(todo||key(0,0),(first?'复习错题':todo?count(data().solved)?'继续学习':'开始进阶':'回顾课程')+icon('arrow'),'btn')}${Interview.start()}</div>
   <div class="apdial" style="--p:${count(data().solved)/24*100}%"><b>${count(data().solved)} / 24<small>曾答对</small></b></div></section>
   <div class="sectionhead"><h2>编程项目</h2><small>本地运行 · 已自评通过 ${count(data().projects)} / 4</small></div>
   <div class="apcards">${projects.map((o,i)=>link('project/'+i,`<small>${data().projects[i]?'✓ 已通过':num(i)}　${i===3?'Java':'Python'}${icon('arrow',17)}</small><h3>${o.title}</h3><p>${o.goal}</p>`)).join('')}</div>
   <div class="sectionhead"><h2>进阶课程</h2><small>已保存 ${count(data().pins)} / 12 组实验对照</small></div>
   <div class="aplist">${advancedContent.map((a,n)=>`<section><div><small>阶段 ${num(n)}　·　${a.name}</small><h3>${a.lab}</h3></div>
   ${a.lessons.map(([t],j)=>link(key(n,j),'<span>'+(pending(n,j)?'↺':solved(n,j)?'✓':num(j))+'</span>'+(pending(n,j)?'待复习 · ':'')+t+icon('arrow',15),!pending(n,j)&&solved(n,j)?'done':'')).join('')}</section>`).join('')}</div>`
 }
 const defaults=n=>Applied.controls[n].map(c=>c[1])
 const label=([name,init,min,max,step,scale],v)=>Array.isArray(min)?min[v]:v/(scale||1)
 const describe=(n,values)=>Applied.controls[n].map((c,i)=>c[0]+' '+label(c,values[i])).join(' · ')
 function fields(n,values){
   return Applied.controls[n].map((c,i)=>{
     const [name,init,min,max,step]=c,v=values[i]
     return '<label>'+name+(Array.isArray(min)?
       `<select data-ap="${i}">${min.map((s,k)=>'<option value="'+k+'" '+(v===k?'selected':'')+'>'+s+'</option>').join('')}</select>`:
       `<output>${label(c,v)}</output><input aria-label="${name}" aria-valuetext="${label(c,v)}" data-ap="${i}" type="range" value="${v}" min="${min}" max="${max}" step="${step}">`)+'</label>'
   }).join('')
 }
 function graph(n,values){
   const r=Applied.render(n,values)
   return r.html+'<strong>'+r.summary+'</strong><small>'+r.detail+'</small>'
 }
 function pin(n){
   const v=data().pins[n]
   return v?'<div class="appin"><b>已保存的对照组</b><button type="button" class="plain" data-action="clear">移除</button><small>'+describe(n,v)+'</small>'+Applied.render(n,v).summary+'<details><summary>展开对照图</summary><div class="apresult">'+graph(n,v)+'</div></details></div>':''
 }
 function page(n,j){
   const t=advancedContent[n],l=t.lessons[j],id=key(n,j),v=data().pins[n]||defaults(n)
   const next=j===0?key(n,1):n<11?key(n+1,0):'academy'
   const pr=projects.findIndex(p=>p.stage===n)
   return `<div class="apread">${back('academy','进阶实战')}<article class="paper">
    <div class="kicker">进阶 ${num(n)} · ${t.name}　/　第 ${j+1} 节</div><h1>${l[0]}</h1>${toolsForLesson(id)}
    ${Guide.advance(n,j)}<p class="lead">${l[1]}</p><p>${l[2]}</p><p>${l[3]}</p><div class="math">${textBlock(l[4])}</div>${Explanations.render(id)}
    <section class="aplab" data-stage="${n}"><div class="kicker">动手实验 · ${num(n)}</div><h3>${t.lab}</h3><p>${t.challenge}</p>
    ${data().pins[n]?'<small id="aprestore">本次进入时已载入保存的参数。点击「恢复默认」可回到初始设置。</small>':''}
    <div class="apbody"><div><div class="apfields">${fields(n,v)}</div><div class="apbuttons"><button class="btn" data-action="pin">保存对照</button><button class="plain" data-action="reset">恢复默认</button></div></div>
    <div class="apresult" aria-live="polite">${graph(n,v)}</div></div><div id="apbase">${pin(n)}</div></section>
    <form class="apcheck" data-index="${j}"><h3>随堂计算 <small>${status(n,j)}</small></h3><p>${l[5]}</p>
    <input aria-label="计算结果" type="number" step="any" inputmode="decimal" placeholder="填入数字" required><button class="btn primary">核对答案</button>
    <div role="status"></div></form>
    ${pr<0?'':link('project/'+pr,'关联项目　'+projects[pr].title+' →','plain')}
    ${link('interview/'+n,'模拟面试　'+Interview.cases[n][0]+' →','plain')}
    ${notes(id)}<div class="actions">${link(j?key(n,0):'lesson/'+pathOrder[n]+'/0',j?'上一节':'回到阶段课','btn')}
    ${link(next,(j===0?'下一节':n===11?'返回进阶实战':'下一阶段')+icon('arrow'),'btn primary')}</div></article></div>`
 }
 function project(i){
   const t=projects[i],{file,starter,solution}=projectFiles[i],java=i===3
   const cmd=(java?'java "-Dfile.encoding=UTF-8" ':'python -X utf8 ')+file
   return `<div class="narrow">${back('academy','进阶实战')}<article class="paper">
   <div class="kicker">编程项目 ${num(i)}　·　${java?'JDK 17+':'Python 3.9+'}</div><h1>${t.title}</h1>
   <p class="lead">${t.goal}</p>${link(key(t.stage,0),'先做实验　'+advancedContent[t.stage].lab+' →','plain')}
   <h3>实现任务</h3><ol>${t.steps.map(s=>'<li>'+s+'</li>').join('')}</ol>
   <button class="btn primary" data-action="starter">${icon('down')}下载起步代码</button>
   <details><summary>查看 ${file} 的任务与测试</summary><pre>${esc(starter)}</pre></details>
   <h3>在本机验证</h3><p>保留文件名 ${file}，补全 TODO 后在文件所在目录打开终端，运行下面的命令。只使用标准库，数据和测试都在文件内。</p>
   <pre>${cmd}</pre><p>${t.result}最后一行应显示 <b>PASS ${file.split('.')[0]}</b>。</p>
   <details><summary>对照参考实现</summary><p>建议另存到新目录，保留自己的解法。</p><button class="btn" data-action="solution">下载参考实现</button><pre>${esc(solution)}</pre></details>
   <h3>再试一步</h3><p>${t.reflect}</p>
   <label class="apmark"><input type="checkbox" data-project="${i}" ${data().projects[i]?'checked':''}>我在本机运行了自己的代码，测试全部通过</label><small>进度由你自行标记，网页无法读取终端结果。</small>
   <div class="actions">${back('academy','所有项目')}${i<3?link('project/'+(i+1),'下个项目 →','btn'):link('profile','学习档案 →','btn')}</div>
   </article></div>`
 }
 function install(){
   const current=()=>+$('.aplab').dataset.stage
   const values=()=>Array.from(app.querySelectorAll('[data-ap]'),el=>+el.value)
   app.addEventListener('input',e=>{
     const el=e.target
     if(el.matches('[data-project]')){
       if(el.checked)data().projects[el.dataset.project]=true
       else delete data().projects[el.dataset.project]
       save()
     }
     if(!el.matches('[data-ap]'))return
     const n=current()
     if(el.type==='range'){
       const value=label(Applied.controls[n][el.dataset.ap],+el.value)
       el.previousElementSibling.textContent=value
       el.setAttribute('aria-valuetext',value)
     }
     $('.apresult').innerHTML=graph(n,values())
   })
   app.addEventListener('click',e=>{
     const action=e.target.closest('[data-action]')?.dataset.action
     if(action==='starter'||action==='solution'){
       const bundle=projectFiles[$('[data-project]').dataset.project]
       download(bundle.file,bundle[action]);return
     }
     if(!['reset','pin','clear'].includes(action)||!$('.aplab'))return
     $('#aprestore')?.remove()
     const n=current()
     if(action==='reset'){
       $('.apfields').innerHTML=fields(n,defaults(n))
       $('.apresult').innerHTML=graph(n,defaults(n));return
     }
     if(action==='pin')data().pins[n]=values()
     else delete data().pins[n]
     save();$('#apbase').innerHTML=pin(n)
     flash(action==='pin'?'已保存。再改变一个参数，比较两次结果。':'已移除对照组')
   })
   app.addEventListener('submit',e=>{
     const f=e.target
     if(!f.matches('.apcheck'))return
     e.preventDefault()
     const n=current(),j=f.dataset.index,l=advancedContent[n].lessons[j],k=n+'-'+j
     const ok=Math.abs(f.querySelector('input').valueAsNumber-l[6])<1e-8
     if(ok){data().solved[k]=true;delete data().wrong[k]}
     else data().wrong[k]=true
     save()
     f.querySelector('small').textContent=status(n,j)
     const r=f.querySelector('[role=status]')
     r.className=ok?'right':'retry'
     r.textContent=(ok?'答对了。':'已加入错题本，请再算一次。')+l[7]
   })
 }
 return {valid,listing,progress,review,labLinks,hub,page,project,install}
})()
