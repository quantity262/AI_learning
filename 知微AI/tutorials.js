const Tutorials=(()=>{
  const list=tutorialContent
  const key=i=>'tutorial/'+i
  const valid=data=>data===undefined||!!data&&typeof data==='object'&&!Array.isArray(data)&&
    Object.entries(data).every(([k,v])=>/^[0-3]-[0-2]$/.test(k)&&Number.isInteger(v)&&v>=0&&v<3)
  const answer=(i,j)=>state.tutorialAnswers?.[i+'-'+j]
  const score=i=>list[i].quiz.filter((q,j)=>answer(i,j)===q[2]).length
  const mistakes=()=>list.flatMap((t,i)=>t.quiz.flatMap((q,j)=>
    answer(i,j)!==undefined&&answer(i,j)!==q[2]?[[i,j]]:[]))
  function listing(){
    return list.map((t,i)=>({key:key(i),label:'专题长课 '+num(i)+' · '+t.short,title:t.title,
      search:[t.tag,t.aim,t.intro,...t.chapters.flat(),t.task,...t.quiz.flat(2)].join(' ')}))
  }
  function strip(labs=false){
    return `<section class="tt-strip"><h2>${labs?'专题实验':'专题长课'}</h2><div>${list.map((t,i)=>
      link(key(i)+(labs?'/lab':''),`<small>阶段 ${num(t.stage)} · ${t.short}</small>
        <b>${t.title}</b><span>${labs?'动手验证':'已答对 '+score(i)+' / 3'} ${icon('arrow',16)}</span>`)).join('')}</div></section>`
  }
  function related(id,j){
    const i=list.findIndex(t=>pathOrder[t.stage]===id&&t.base===j)
    return i<0?'':link(key(i),'专题长课 · '+list[i].title+icon('arrow',16),'tt-more')
  }
  function progress(){
    const solved=list.reduce((sum,_,i)=>sum+score(i),0)
    const next=list.findIndex((t,i)=>score(i)<t.quiz.length)
    return `<p>专题长课　已答对 ${solved} / 12　${link(key(Math.max(next,0)),next<0?'回看课程 →':'继续学习 · '+list[next].short+' →','plain')}</p>`
  }
  function question(i,j){
    const [ask,options,correct,why]=list[i].quiz[j]
    const choice=answer(i,j),ok=choice===correct
    return `<div class="tt-question" id="tt-question-${i}-${j}">
      <b>${j+1}. ${ask}</b>${options.map((option,n)=>`<button data-tt-answer="${i}-${j}-${n}"
       aria-pressed="${choice===n}" ${ok?'disabled':''}>${String.fromCharCode(65+n)}　${option}</button>`).join('')}
      <div role="status" class="${ok?'tt-right':'tt-wrong'}">${choice===undefined?'':(ok?'答对了。':'再试一次。')+why}</div></div>`
  }
  function review(){
    return mistakes().map(([i,j])=>link(key(i)+'/quiz','专题长课 · '+list[i].short+' →','plain')+question(i,j)).join('')
  }
  function lab(t,i){
    return `<section class="tt-lab" id="tt-experiment"><div class="actions"><h3>动手验证</h3>
      <button class="btn" id="tt-reset">复位</button></div><p>${t.task}</p>
      <div id="tt-lab" data-lesson="${i}">${TutorialLabs.draw(i)}</div></section>`
  }
  function page(i){
    const t=list[i],base=pathOrder[t.stage]
    const parts=t.chapters.map(([title],j)=>[num(j)+'　'+title,'chapter-'+j])
    parts.splice(t.labAt+1,0,['动手验证','experiment'])
    parts.push(['Python 复现','code'],['随堂练习','quiz'],['随课笔记','notes'])
    return `${back('library','课程与笔记')}<div class="tt-layout">
      <aside class="tt-toc"><b>${t.short}</b>${parts.map(([label,id])=>`<button data-tt-go="${id}">${label}</button>`).join('')}
      <select aria-label="跳到本课小节" id="tt-jump"><option value="">本课目录 · 跳到小节</option>${parts.map(([label,id])=>`<option value="${id}">${label}</option>`).join('')}</select></aside>
      <article class="paper tt-article"><div class="kicker">专题长课 ${num(i)}　·　阶段 ${num(t.stage)} 选学</div>
      <h1>${t.title}</h1>${toolsForLesson(key(i))}<p class="lead">${t.intro}</p>
      <div class="readgoal"><b>学习目标</b>${t.aim}</div>
      <p>${link('lesson/'+base+'/'+t.base,'先修课 · '+units[base].lessons[t.base][0]+' →','plain')}</p>
      ${t.chapters.map(([title,a,b,c,example],j)=>`<section id="tt-chapter-${j}">
        <h2><span>${num(j)}</span>${title}</h2><p>${a}</p><p>${b}</p><p>${c}</p>
        <div class="tt-math">${esc(example)}</div></section>${j===t.labAt?lab(t,i):''}`).join('')}
      <section id="tt-code"><h2>用 Python 复现</h2>
        <p>下载后，在文件所在目录运行 <code>python ${t.file}</code>。只需 Python 3 标准库。看到 PASS 表示示例通过自检。</p>
        <details><summary>展开完整代码</summary><pre><code>${esc(tutorialCode[t.file])}</code></pre></details>
        <button class="btn" data-tt-download="${i}">${icon('down',16)}下载 ${t.file}</button></section>
      <section id="tt-quiz"><h2>随堂练习</h2><p><span id="tt-score">已答对 ${score(i)} / 3</span>　答错的题会进入错题本，可随时重答。</p>
        ${t.quiz.map((_,j)=>question(i,j)).join('')}
        <button data-tt-redo="${i}" class="plain">再练本节已答对的题</button></section>
      <section id="tt-notes">${notes(key(i))}</section>
      <div class="actions">${link('library','返回课程库','btn')}${link('lesson/'+base+'/'+t.base,'回到阶段 '+num(t.stage),'btn primary')}</div>
      </article></div>`
  }
  function jump(id){
    const section=document.getElementById('tt-'+id)
    if(section){section.tabIndex=-1;section.focus({preventScroll:true});section.scrollIntoView()}
  }
  function mount(part){
    TutorialLabs.install()
    $('#tt-jump').onchange=e=>{jump(e.target.value);e.target.value=''}
    if(part)jump(part==='lab'?'experiment':'quiz')
  }
  function install(){
    app.addEventListener('click',event=>{
      const b=event.target.closest('button')
      if(!b)return
      const {ttGo,ttDownload,ttAnswer,ttRedo}=b.dataset
      if(ttGo)jump(ttGo)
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
  return {valid,listing,strip,related,page,progress,review,mistakes,install,mount}
})()
