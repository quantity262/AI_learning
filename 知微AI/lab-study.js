// 主线实验共用的预测、对照与草稿。进度只由明确保存的实验记录决定。
const LabStudy=(()=>{
  const guide=id=>labGuides[stageIndex(id)]
  const isId=id=>/^(?:[0-9]|1[01])$/.test(id)
  const same=(a,b)=>a.length===b.length&&a.every((v,j)=>v===b[j])
  const defaults=id=>labs[id].controls.map(c=>c[1])
  const label=([name,init,min,max,step,scale],v)=>Array.isArray(min)?min[v]:scale===100?(v/100).toFixed(2):String(v/(scale||1))
  const describe=(id,p)=>labs[id].controls.map((c,j)=>c[0]+' '+label(c,p[j])).join(' · ')
  const validParams=(id,p)=>isId(id)&&Array.isArray(p)&&p.length===labs[id].controls.length&&
    labs[id].controls.every(([,init,min,max,step],j)=>{
      const v=p[j]
      return Number.isInteger(v)&&(Array.isArray(min)?v>=0&&v<min.length:v>=min&&v<=max&&(v-min)%step===0)
    })
  const validSamples=(id,a)=>Array.isArray(a)&&a.length<=2&&a.every(p=>validParams(id,p))&&
    (a.length<2||!same(...a))
  const validMap=(o,check)=>o===undefined||!!o&&typeof o==='object'&&!Array.isArray(o)&&
    Object.entries(o).every(([id,v])=>isId(id)&&check(id,v))
  function valid(x){
    return validMap(x?.labGuesses,(id,v)=>Number.isInteger(v)&&v>=0&&v<3)&&
      validMap(x?.labDrafts,(id,d)=>d&&typeof d.note==='string'&&validParams(id,d.params)&&validSamples(id,d.samples))&&
      validMap(x?.records,(id,records)=>Array.isArray(records)&&records.every(r=>r&&typeof r.text==='string'&&
        typeof r.summary==='string'&&typeof r.date==='string'&&
        (r.samples===undefined||(validSamples(id,r.samples)&&r.samples.length===2))))
  }
  const picked=id=>state.labGuesses?.[id]
  const solved=id=>picked(id)===guide(id).correct
  const mistakes=()=>pathOrder.filter(id=>picked(id)!==undefined&&!solved(id))
  const predictLink=id=>'lab/'+id+'/predict'
  function progress(){
    const count=pathOrder.filter(solved).length
    const next=mistakes()[0]??pathOrder.find(id=>!solved(id))??pathOrder[0]
    return '<p>实验预测　已答对 '+count+' / 12　'+link(predictLink(next),(count===12?'回看':'继续')+'阶段 '+stageNo(next)+' →','plain')+'</p>'
  }
  const drafts=()=>pathOrder.filter(id=>state.labDrafts?.[id]).map(id=>
    link('lab/'+id,'<span><small>阶段 '+stageNo(id)+' · 已记录 '+state.labDrafts[id].samples.length+' / 2 组</small><b>'+units[id].lab+' · 继续实验</b></span>'+icon('arrow'),'librow')).join('')
  const review=()=>mistakes().map(id=>link(predictLink(id),
    '<span><small>实验预测 · 阶段 '+stageNo(id)+' · '+units[id].lab+'</small><b>'+guide(id).question+'</b></span>'+icon('arrow'),'librow')).join('')

  function prediction(id){
    const g=guide(id),a=picked(id),ok=solved(id)
    return `<div class="lg-head"><b>先猜结果</b><span>选做 · 单独计分</span>${a===undefined?'':btn('reguess:'+id,'重新预测','plain')}</div>
      <h3>${g.question}</h3><p class="lg-clue">${g.clue}</p>
      <div class="lg-options">${g.answers.map(([text],j)=>
        `<button data-do="guess:${id}:${j}" aria-pressed="${j===a}" ${ok?'disabled':''}>${text}</button>`).join('')}</div>
      ${a===undefined?'':`<div role="status" tabindex="-1" class="lg-feedback">${ok?'猜对了。':'再想想。'}${g.answers[a][1]}</div>
      <details><summary>逐步拆解这个对照</summary>${g.steps.map(p=>'<p>'+p+'</p>').join('')}
        <b>再试一步</b><p>${g.tryNext}</p><details><summary>核对推理</summary><p>${g.check}</p></details></details>`}`
  }
  function presets(id){
    const [a,b]=guide(id).pair,cs=labs[id].controls,j=a.findIndex((v,n)=>v!==b[n])
    const fixed=cs.flatMap((c,k)=>k===j?[]:[c[0]+' '+label(c,a[k])])
    return `<div class="lg-presets"><div class="lg-head"><b>推荐对照</b><span>只改${cs[j][0]}</span></div>
      <div class="lg-switch">${[a,b].map((p,k)=>btn('preset:'+id+':'+k,cs[j][0]+' '+label(cs[j],p[j]),'lg-preset')).join('')}</div>
      ${fixed.length?'<small>保持不变　'+fixed.join(' · ')+'</small>':''}</div>`
  }

  // 同一单位共用刻度，无单位的指标逐项比较。文字结果或未发送的请求直接展示，避免用 0 代替未知。
  function comparison(id,samples,second='B'){
    const [a,b]=samples,cs=labs[id].controls
    const changes=cs.flatMap((c,k)=>a[k]===b[k]?[]:[c[0]+' '+label(c,a[k])+' → '+label(c,b[k])])
    // 每个预览只替换一项，因此不会再产生嵌套预览。
    const previews=changes.length<2?'':cs.map(([name],j)=>{
      if(a[j]===b[j])return ''
      const trial=a.slice()
      trial[j]=b[j]
      return '<details class="lg-trial"><summary>只改'+name+'</summary>'+
        comparison(id,[a,trial],'试')+'</details>'
    }).join('')
    const [one,two]=samples.map(p=>labs[id].run(p).metrics)
    return `<div class="lg-diff"><b>${changes.join('　·　')}</b>
      ${changes.length>1?'<p>这两组同时改变了 '+changes.length+' 个条件。下方可从 A 出发，每次只换成 B 的一个条件，查看单项影响。</p>':''}</div>
      ${one.map(([title,x,unit=''],j)=>{
        const y=two[j][1],numeric=Number.isFinite(x)&&Number.isFinite(y)
        const max=unit==='%'?100:unit?Math.max(1,...one.concat(two).filter(([,v,u])=>u===unit&&Number.isFinite(v)).map(([,v])=>v)):Math.max(x,y)||1
        const format=v=>typeof v==='number'?v+(unit==='%'?'%':unit?' '+unit:''):v
        return `<div class="lg-metric"><div>${title}${numeric&&x===y?' · 不变':''}</div>
          ${[x,y].map((v,k)=>`<div class="lg-line"><b>${k?second:'A'}</b>
            ${numeric?`<div class="lg-track" aria-hidden="true"><i style="width:${v/max*100}%"></i></div>`:''}
            <span>${esc(format(v))}</span></div>`).join('')}</div>`
      }).join('')}
      ${previews?'<p class="hint">试算沿用 A 的其他条件，保留原记录。各项影响不一定能直接相加。</p>'+previews:''}`
  }
  let params=[],samples=[]
  function records(id){
    const preset=guide(id).pair.findIndex(p=>same(p,samples[0]||[]))
    const swap=samples.length===1&&preset>=0?btn('swap:'+id+':'+(1-preset),'切换到另一组推荐参数 ↑','plain'):''
    const actions=samples.map((p,k)=>`<div class="lg-row"><b>${'AB'[k]}</b><span>${describe(id,p)}</span>
      ${btn('restoreGroup:'+id+':'+k,'查看','plain')}${btn('removeGroup:'+id+':'+k,'移除','plain')}</div>`).join('')
    return `<div class="lg-head"><b>我的对照</b><span>已记录 ${samples.length} / 2 组</span></div>${actions}${samples.length===2?
      comparison(id,samples)+btn('toGuess:'+id,'回到预测题 ↑','plain'):'<p class="hint">'+(samples.length?'现在只改一个条件，记录第二组，看看结果怎样变化。':'先选择一组推荐参数或自由调节，再点「记录本次结果」。')+'</p>'+swap}`
  }
  function page(id){
    const l=labs[id],draft=state.labDrafts?.[id]
    params=draft?.params.slice()||defaults(id)
    samples=draft?.samples.slice()||[]
    return layout(id,3,`<div class="kicker">互动实验　/　${units[id].tag}</div><h1>${units[id].lab}</h1>
      <section id="lg-predict" tabindex="-1">${prediction(id)}</section>
      <div class="lg-head lg-lab"><h3>动手验证</h3><span id="lg-save">${draft?'已恢复草稿':''}</span></div>
      <p class="lg-intro">依次选用下面两组参数，每组点一次「记录本次结果」。也可以自己调节。</p>
      <div class="panel">${presets(id)}
        <div class="controls">${l.controls.map(([name,init,min,max,step,scale],j)=>
          '<label for="lab-control-'+j+'">'+name+(Array.isArray(min)?
            `<select id="lab-control-${j}" data-j="${j}">${min.map((v,k)=>`<option value="${k}" ${k===params[j]?'selected':''}>${v}</option>`).join('')}</select>`:
            `<output data-j="${j}">${params[j]/(scale||1)}</output><input id="lab-control-${j}" aria-label="${name}" data-j="${j}" type="range" min="${min}" max="${max}" step="${step}" value="${params[j]}">`)+'</label>').join('')}</div>
        <div id="out" aria-live="polite"></div>
        <div class="actions">${btn('reset:'+id,icon('refresh',16)+'重置参数','plain')}${btn('snap:'+id,'记录本次结果','btn light')}</div>
      </div>
      <section id="compare" aria-live="polite">${records(id)}</section>
      <details><summary>动手写代码 · Python 示例</summary><p class="hint">这段示例可独立运行，只用 Python 3 标准库。先预测输出，再试着修改参数。末尾的 assert 用来检查指定例子是否符合预期。</p><pre><code>${esc(examples[id])}</code></pre>${btn('python:'+id,icon('down')+'下载本节 .py 文件','btn')}</details>
      <h3>实验笔记</h3><p>${l.task}</p>
      <p class="hint">草稿会自动保留。记录两组参数并写下观察后，点「保存实验并测验」才会计入阶段进度。</p>
      <textarea id="note" rows="3" placeholder="我固定了……只改变……两组结果分别是……原因可能是……" aria-label="实验观察">${esc(draft?.note||'')}</textarea>
      <div class="actions">${link('quiz/'+id,'直接去测验','plain')}${btn('log:'+id,'保存实验并测验 '+icon('arrow'),'btn primary')}</div>`)
  }
  function draw(id){
    const res=labs[id].run(params)
    const expanded=Array.from($('#out').querySelectorAll('.knn-votes'),row=>row.open)
    $('#out').innerHTML=res.visual+'<h4 class="result">'+res.summary+'</h4><p class="hint">'+res.why+'</p>'+res.detail
    $('#out').querySelectorAll('.knn-votes').forEach((row,j)=>row.open=!!expanded[j])
    app.querySelectorAll('output[data-j]').forEach(o=>{
      const j=Number(o.dataset.j)
      o.textContent=label(labs[id].controls[j],params[j])
      $('#lab-control-'+j).setAttribute('aria-valuetext',o.textContent)
    })
    app.querySelectorAll('.lg-preset').forEach((el,k)=>el.setAttribute('aria-pressed',same(guide(id).pair[k],params)))
  }
  function mount(id){
    draw(id)
    if(location.hash.endsWith('/predict'))$('#lg-predict').focus()
    if(location.hash.endsWith('/replay')){
      const comparison=$('#compare')
      comparison.tabIndex=-1
      comparison.focus({preventScroll:true})
      comparison.scrollIntoView({block:'start'})
    }
  }
  function stash(id){
    const note=$('#note').value
    state.labDrafts??={}
    if(!samples.length&&!note&&same(params,defaults(id)))delete state.labDrafts[id]
    else state.labDrafts[id]={params:params.slice(),samples:samples.slice(),note}
    save()
    $('#lg-save').textContent=memoryOnly?'仅本次有效，请导出备份':state.labDrafts[id]?'草稿已保存':''
  }
  function apply(id,p){
    params=p.slice()
    app.querySelectorAll('input[data-j],select[data-j]').forEach(el=>el.value=params[Number(el.dataset.j)])
    draw(id)
    stash(id)
  }
  function refresh(id){
    $('#compare').innerHTML=records(id)
    stash(id)
  }
  function record(id){
    if(samples.some(p=>same(p,params))){flash('这组参数已记录，改变一个条件再试');return}
    if(samples.length===2){flash('已有两组，请先移除要替换的一组');$('#compare').scrollIntoView({block:'center'});return}
    samples.push(params.slice())
    refresh(id)
    if(samples.length===2)$('#compare').scrollIntoView({block:'start'})
    else $('#compare').scrollIntoView({block:'nearest'})
  }
  function submit(id){
    const text=$('#note').value.trim()
    if(samples.length!==2){flash('请先记录两组不同参数');$('#compare').scrollIntoView({block:'center'});return}
    if(!text){flash('写下你的观察再保存');$('#note').focus();return}
    const summary=samples.map(p=>describe(id,p)+'\n'+labs[id].run(p).summary).join('\n')
    ;(state.records[id]??=[]).push({text,summary,date:new Date().toLocaleString('zh-CN'),samples})
    if(state.labDrafts)delete state.labDrafts[id]
    save()
    location.hash='quiz/'+id
  }
  function replay(id,index){
    const r=state.records[id][index]
    if(state.labDrafts?.[id]&&!confirm('用这两组数据和笔记替换本阶段的草稿？已保存的实验记录会保留。'))return
    ;(state.labDrafts??={})[id]={params:r.samples[1].slice(),samples:r.samples.slice(),note:r.text}
    save()
    location.hash='lab/'+id+'/replay'
  }
  function action(name,id,k){
    switch(name){
      case 'guess':
      case 'reguess':{
        state.labGuesses??={}
        if(name==='guess')state.labGuesses[id]=k
        else delete state.labGuesses[id]
        save()
        $('#lg-predict').innerHTML=prediction(id)
        const next=$('.lg-feedback')||$('.lg-options button')
        next.focus({preventScroll:true})
        next.scrollIntoView({block:'nearest'})
        break
      }
      case 'toGuess':$('#lg-predict').focus();$('#lg-predict').scrollIntoView({block:'start'});break
      case 'swap':
        apply(id,guide(id).pair[k])
        $('.panel').scrollIntoView({block:'start'})
        break
      case 'preset':apply(id,guide(id).pair[k]);break
      case 'reset':apply(id,defaults(id));break
      case 'snap':record(id);break
      case 'restoreGroup':
        apply(id,samples[k])
        $('.panel').scrollIntoView({block:'start'})
        break
      case 'removeGroup':
        samples.splice(k,1)
        refresh(id)
        break
      case 'log':submit(id);break
      case 'replay':replay(id,k);break
    }
  }
  function input(id,t){
    if(t.matches('input[data-j],select[data-j]')){
      params[Number(t.dataset.j)]=Number(t.value)
      draw(id)
      stash(id)
    }else if(t.id==='note')stash(id)
  }
  return {page,mount,action,input,valid,validParams,comparison,progress,drafts,mistakes,review}
})()
