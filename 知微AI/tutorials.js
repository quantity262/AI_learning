const Tutorials=(()=>{
  const list=tutorialContent
  const key=i=>'tutorial/'+i
  const has=id=>/^(0|[1-9]\d*)$/.test(id)&&Number(id)<list.length
  const count=list.reduce((n,t)=>n+t.quiz.length,0)
  const valid=data=>data===undefined||!!data&&typeof data==='object'&&!Array.isArray(data)&&
    Object.entries(data).every(([k,v])=>{
      const [id,j]=k.split('-')
      return /^\d+-[0-2]$/.test(k)&&has(id)&&Number.isInteger(v)&&v>=0&&v<list[id].quiz[j][1].length
    })
  const answer=(i,j)=>state.tutorialAnswers?.[i+'-'+j]
  const score=i=>list[i].quiz.filter((q,j)=>answer(i,j)===q[2]).length
  const mistakes=()=>list.flatMap((t,i)=>t.quiz.flatMap((q,j)=>
    answer(i,j)!==undefined&&answer(i,j)!==q[2]?[[i,j]]:[]))
  function listing(){
    return list.map((t,i)=>({key:key(i),label:'专题长课 '+num(i)+' · '+t.short,title:t.title,
      search:[trackOf(i)?.name,t.tag,t.aim,t.intro,...t.chapters.flat(),t.task,...t.quiz.flat(2)].join(' ')}))
  }
  const tracks=[
    {ids:[4,5,6],name:'从分词到微调',title:'一句话怎样变成训练样本？'},
    {ids:[7,8,9],name:'从训练到检验',title:'模型认出了动物，还是记住了贴纸？'}
  ]
  const trackOf=i=>tracks.find(t=>t.ids.includes(i))
  function sequence(i){
    const track=trackOf(i)
    if(!track)return ''
    return `<div class="tt-series" aria-label="${track.name}">${track.ids.map((n,j)=>
      n===i?`<b aria-current="step">${j+1}　${list[n].short}</b>`:link(key(n),(j+1)+'　'+list[n].short)).join('')}</div>`
  }
  function strip(labs=false){
    const card=(t,i)=>
      link(key(i)+(labs?'/lab':''),`<small>${trackOf(i)?'第 '+(trackOf(i).ids.indexOf(i)+1)+' 课':'阶段 '+num(t.stage)} · ${t.short}</small>
        <b>${t.title}</b><span>${labs?'动手验证':'已答对 '+score(i)+' / 3'} ${icon('arrow',16)}</span>`)
    return `<section class="tt-strip"><h2>${labs?'专题实验':'专题长课'}</h2>
      ${tracks.map(t=>`<div class="tt-track ${t.ids[0]===7?'cm-track':''}"><div><small>系列课 · ${t.name}</small><b>${t.title}</b></div>
        ${t.ids.map(i=>card(list[i],i)).join('')}</div>`).join('')}
      <div>${list.map((t,i)=>trackOf(i)?'':card(t,i)).join('')}</div></section>`
  }
  function related(id,j){
    const i=list.findIndex(t=>pathOrder[t.stage]===id&&t.base===j)
    // 整批训练还需要第 5 阶段的梯度知识，由“一次参数更新”引入。
    return i<0||i===8?'':link(key(i),'专题长课 · '+list[i].title+icon('arrow',16),'tt-more')
  }
  function progress(){
    const solved=list.reduce((sum,_,i)=>sum+score(i),0)
    const next=list.findIndex((t,i)=>score(i)<t.quiz.length)
    return `<p>专题长课　已答对 ${solved} / ${count}　${link(key(Math.max(next,0)),next<0?'回看课程 →':'继续学习 · '+list[next].short+' →','plain')}</p>`
  }
  // 每题回看所需的推导小节。索引与对应专题的章节顺序一致，从 0 开始。
  const reviewSections=[
    [1,2,3], [2,3,4], [1,2,4], [1,2,0], [1,3,3],
    [0,2,4], [1,2,3], [2,4,4], [0,3,2], [3,2,4]
  ]
  function recall(i,j){
    const n=reviewSections[i][j],label='回看第 '+(n+1)+' 节 · '+list[i].chapters[n][0]+' →'
    return app.classList.contains('review')?link(key(i)+'/recall/'+j,label,'plain tt-recall'):
      `<button class="plain tt-recall" data-tt-recall="${i}-${j}">${label}</button>`
  }
  function revisit(i,j){
    const part='chapter-'+reviewSections[i][j],section=$('#tt-'+part)
    app.querySelectorAll('.tt-return').forEach(b=>b.remove())
    const back=`<button class="plain tt-return" data-tt-go="question-${i}-${j}">回到随堂练习第 ${j+1} 题 →</button>`
    section.querySelector('h2').insertAdjacentHTML('afterend',back)
    section.insertAdjacentHTML('beforeend',back)
    jump(part)
  }
  function question(i,j){
    const [ask,options,correct,why]=list[i].quiz[j]
    const choice=answer(i,j),ok=choice===correct
    return `<div class="tt-question" id="tt-question-${i}-${j}">
      <b>${j+1}. ${ask}</b>${options.map((option,n)=>`<button data-tt-answer="${i}-${j}-${n}"
       aria-pressed="${choice===n}" ${ok?'disabled':''}>${String.fromCharCode(65+n)}　${option}</button>`).join('')}
      <div role="status" class="${ok?'tt-right':'tt-wrong'}">${choice===undefined?'':(ok?'答对了。':'再试一次。')+why}</div>
      ${choice!==undefined&&!ok?recall(i,j):''}</div>`
  }
  function review(){
    return mistakes().map(([i,j])=>link(key(i)+'/quiz','专题长课 · '+list[i].short+' →','plain')+question(i,j)).join('')
  }
  function lab(t,i){
    return `<section class="tt-lab" id="tt-experiment"><div class="actions"><h3>动手验证</h3>
      <button class="btn" id="tt-reset">复位</button></div><p>${t.task}</p>
      <div id="tt-lab" data-lesson="${i}">${TutorialLabs.draw(i)}</div></section>`
  }
  function prerequisites(i,base,series){
    const t=list[i],prior=series?.[series.indexOf(i)-1]
    const previous=prior===undefined?'':link(key(prior),'建议先学 · '+list[prior].short+' →','plain')+'　'
    const stage=link('lesson/'+base+'/'+t.base,(previous?'回顾':'先修课')+' · 阶段 '+num(t.stage)+' · '+units[base].lessons[t.base][0]+' →','plain')
    return previous+stage
  }
  function page(i){
    const t=list[i],base=pathOrder[t.stage],series=trackOf(i)?.ids
    const parts=t.chapters.map(([title],j)=>[num(j)+'　'+title,'chapter-'+j])
    parts.splice(t.labAt+1,0,['动手验证','experiment'])
    parts.push(['Python 复现','code'],['随堂练习','quiz'],['随课笔记','notes'])
    return `${back('library','课程与笔记')}<div class="tt-layout">
      <aside class="tt-toc"><b>${t.short}</b>${parts.map(([label,id])=>`<button data-tt-go="${id}">${label}</button>`).join('')}
      <select aria-label="跳到本课小节" id="tt-jump"><option value="">本课目录 · 跳到小节</option>${parts.map(([label,id])=>`<option value="${id}">${label}</option>`).join('')}</select></aside>
      <article class="paper tt-article"><div class="kicker">专题长课 ${num(i)}　·　${trackOf(i)?.name||("阶段 "+num(t.stage)+" 选学")}</div>
      <h1>${t.title}</h1>${toolsForLesson(key(i))}${sequence(i)}<p class="lead">${t.intro}</p>
      <div class="readgoal"><b>学习目标</b>${t.aim}</div>
      <p>${prerequisites(i,base,series)}</p>
      ${t.chapters.map(([title,a,b,c,example],j)=>`<section id="tt-chapter-${j}">
        <h2><span>${num(j)}</span>${title}</h2><p>${a}</p><p>${b}</p><p>${c}</p>
        <div class="tt-math">${esc(example)}</div></section>${j===t.labAt?lab(t,i):''}`).join('')}
      ${i===6?link(key(7),'接着学 · 亲手更新两个权重，看看概率从哪里来 →','tt-more'):''}
      ${i===6||i===9?link('transformer','想看参数怎样更新？去 Transformer 实验室训练一个小模型 →','tt-more'):''}
      <section id="tt-code"><h2>用 Python 复现</h2>
        ${i>=7?'<p>三节课共用一个文件。本节对应 <code>'+['one_step','train','audit'][i-7]+'()</code>。展开实验下方的「用当前参数复算」，就能取到这次的调用代码。</p>':''}
        <p>下载后，在文件所在目录运行 <code>python ${t.file}</code>。只需 Python 3 标准库。看到 PASS 表示示例通过自检。</p>
        <details><summary>展开完整代码</summary><pre><code>${esc(tutorialCode[t.file])}</code></pre></details>
        <button class="btn" data-tt-download="${i}">${icon('down',16)}下载 ${t.file}</button></section>
      <section id="tt-quiz"><h2>随堂练习</h2><p><span id="tt-score">已答对 ${score(i)} / 3</span>　答错的题会进入错题本，可随时重答。</p>
        ${t.quiz.map((_,j)=>question(i,j)).join('')}
        <button data-tt-redo="${i}" class="plain">再练本节已答对的题</button></section>
      <section id="tt-notes">${notes(key(i))}</section>
      <div class="actions">${series&&i!==series.at(-1)?link(key(i+1),'接着学 · '+list[i+1].short+' →','btn primary'):link('library','返回课程库','btn')}${link('lesson/'+base+'/'+t.base,'回到阶段 '+num(t.stage),'btn')}</div>
      </article></div>`
  }
  function jump(id){
    const section=document.getElementById('tt-'+id)
    if(section){section.tabIndex=-1;section.focus({preventScroll:true});section.scrollIntoView()}
  }
  function mount(part){
    TutorialLabs.install()
    $('#tt-jump').onchange=e=>{jump(e.target.value);e.target.value=''}
    if(part==='recall')revisit(+$('#tt-lab').dataset.lesson,Number(location.hash.split('/').at(-1)))
    else if(part?.startsWith('chapter-'))jump(part)
    else if(part)jump(part==='lab'?'experiment':'quiz')
  }
  function install(){
    app.addEventListener('click',event=>{
      const b=event.target.closest('button')
      if(!b)return
      const {ttGo,ttDownload,ttAnswer,ttRedo}=b.dataset
      if(ttGo)jump(ttGo)
      if(b.dataset.ttRecall)revisit(...b.dataset.ttRecall.split('-').map(Number))
      if(ttDownload!==undefined){
        const {file}=list[ttDownload]
        download(file,tutorialCode[file])
      }
      if(ttRedo!==undefined){
        const i=Number(ttRedo)
        list[i].quiz.forEach((q,j)=>{
          if(answer(i,j)===q[2]){
            delete state.tutorialAnswers[i+'-'+j]
            $('#tt-question-'+i+'-'+j).outerHTML=question(i,j)
          }
        })
        save()
        $('#tt-score').textContent='已答对 0 / 3'
        jump('quiz')
      }
      if(!ttAnswer)return
      const [i,j,n]=ttAnswer.split('-').map(Number)
      state.tutorialAnswers??={}
      state.tutorialAnswers[i+'-'+j]=n
      save()
      const ok=n===list[i].quiz[j][2]
      if(app.classList.contains('review')&&ok){
        route(true)
        flash('答对了，已移出错题本')
        return
      }
      const id='#tt-question-'+i+'-'+j
      $(id).outerHTML=question(i,j)
      if($('#tt-score'))$('#tt-score').textContent='已答对 '+score(i)+' / 3'
      const focus=$(id).querySelector(ok?'[role=status]':'[aria-pressed=true]')
      if(ok)focus.tabIndex=-1
      focus.focus({preventScroll:true})
    })
  }
  return {has,valid,reviewSections,listing,strip,related,page,progress,review,mistakes,install,mount}
})()
