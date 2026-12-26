// 展示顺序跟随地图，记录键沿用阶段的稳定 ID，兼容旧版备份。
const Casebook=(()=>{
 const get=(id,j)=>lessonCases[stageIndex(id)][j]
 const code=(id,j)=>id+'-'+j
 const read=(id,j)=>state.caseAnswers?.[code(id,j)]
 const solved=(id,j)=>read(id,j)===get(id,j)[8]
 const routeTo=(id,j)=>'lesson/'+id+'/'+j+'/case'
 const rows=()=>pathOrder.flatMap(id=>[0,1,2].map(j=>({id,j,done:solved(id,j),attempted:read(id,j)!==undefined})))
 const mistakes=()=>rows().filter(r=>r.attempted&&!r.done)
 function valid(a){
   return a===undefined||!!a&&typeof a==='object'&&!Array.isArray(a)&&
     Object.entries(a).every(([k,v])=>/^(?:[0-9]|1[01])-[0-2]$/.test(k)&&Number.isInteger(v)&&v>=0&&v<3)
 }
 function progress(){
   return link('casebook',icon('book',16)+' 案例精读　'+rows().filter(r=>r.done).length+' / 36 题已答对 →','plain cbentry')
 }
 function item({id,j,done,attempted},review=false){
   return link(routeTo(id,j)+(review?'/review':''),'<span><small>阶段 '+stageNo(id)+' · '+units[id].lessons[j][0]+'　'+(done?'✓ 已答对':attempted?'待复习':'未作答')+'</small><b>'+esc(get(id,j)[0])+'</b></span>'+icon('arrow',16),'librow')
 }
 function directory(){
   const all=rows(),next=mistakes()[0]||all.find(r=>!r.done)
   return '<div class="narrow">'+back('library','课程库')+pageTitle('案例精读','每节阶段课一个问题。先读表里的数据，自己推一遍，再看分析、做判断。')+
    '<section class="paper"><div class="cbtop"><b>已答对 '+all.filter(r=>r.done).length+' / 36</b>'+
    (next?link(routeTo(next.id,next.j),next.attempted?'复习错题 →':'继续练习 →','plain'):'全部完成')+'</div>'+all.map(r=>item(r)).join('')+'</section></div>'
 }
 function question(id,j){
   const values=get(id,j),picked=read(id,j),ok=solved(id,j)
   const options=values.slice(5,8).map(([name],i)=>'<button type="button" class="cbchoice'+(picked===i?(ok?' cbyes':' cbno'):'')+'" data-choice="'+i+'" aria-pressed="'+(picked===i)+'" '+(ok?'disabled':'')+'><b>'+('ABC'[i])+'</b>'+esc(name)+'</button>').join('')
   return '<fieldset><legend>'+esc(values[4])+'</legend>'+options+'</fieldset>'+
     (picked===undefined?'':'<div class="cbwhy '+(ok?'cbyes':'cbno')+'"><b>'+(ok?'答对了。':'再试一次。')+'</b>'+esc(values[5+picked][1])+'</div>')+
     (ok?'<details><summary>另外两个选项错在哪里？</summary>'+values.slice(5,8).map((a,i)=>picked===i?'':'<p><b>'+('ABC'[i])+'</b>　'+esc(a[1])+'</p>').join('')+'</details>':'')+
     '<div class="cbtop">'+(location.hash.endsWith('/case/review')?link('review','返回错题本','plain'):link('casebook','全部案例','plain'))+
     (!ok?'<small>'+(picked===undefined?'选一项，查看解释':'可直接改选其他答案')+'</small>':'<button type="button" data-case-retry class="plain">重新作答</button>')+'</div>'
 }
 function lesson(id,j){
   const [title,story,table,reason]=get(id,j)
   const tr=(cells,tag)=>'<tr>'+cells.map(s=>'<'+tag+(tag==='th'?' scope="col"':'')+'>'+esc(s)+'</'+tag+'>').join('')+'</tr>'
   return '<section id="worked" class="cbcase" data-case="'+code(id,j)+'"><div class="cbtop"><b>案例精读　'+stageNo(id)+' · '+(j+1)+'</b>'+link('casebook','案例目录 →','plain')+'</div>'+
     '<h3 id="cbtitle">'+esc(title)+'</h3><p>'+esc(story)+'</p>'+
     '<table aria-labelledby="cbtitle"><thead>'+tr(table[0],'th')+'</thead><tbody>'+table.slice(1).map(row=>tr(row,'td')).join('')+'</tbody></table>'+
     '<p>'+esc(reason)+'</p><div id="cbtask">'+question(id,j)+'</div><span class="cbannounce" role="status"></span></section>'
 }
 function install(){
   app.addEventListener('click',e=>{
     const control=e.target.closest('[data-choice],[data-case-retry]')
     if(!control)return
     const panel=control.closest('[data-case]'),key=panel.dataset.case,[id,j]=key.split('-').map(Number)
     const retry=control.hasAttribute('data-case-retry'),i=Number(control.dataset.choice)
     if(retry)delete state.caseAnswers[key]
     else (state.caseAnswers??={})[key]=i
     save()
     panel.querySelector('#cbtask').innerHTML=question(id,j)
     const why=panel.querySelector('.cbwhy')
     panel.querySelector('.cbannounce').textContent=why?.textContent||'可以重新作答'
     const focus=retry?panel.querySelector('.cbchoice'):solved(id,j)?panel.querySelector('summary'):panel.querySelector('[data-choice="'+i+'"]')
     focus.focus({preventScroll:true})
     if(why&&why.getBoundingClientRect().bottom>innerHeight)why.scrollIntoView({block:'nearest'})
   })
 }
 function resume(){
   const section=document.getElementById('worked')
   if(section&&/\/case(?:\/review)?$/.test(location.hash)){
     section.tabIndex=-1
     section.focus({preventScroll:true})
     section.scrollIntoView({block:'start'})
   }
 }
 return {get,valid,progress,directory,lesson,mistakes,install,resume,review:()=>mistakes().map(row=>item(row,true)).join('')}
})()
