// 同一演示可以从首页、正文或实验目录进入。页面切换时停止计时。
const Roadmap=(()=>{
 let selected=null,slide=0,variant=0,timer=null
 const titles=['建立基础','理解模型','开发应用']
 const captions=['数据、数学与编程','从神经网络到大模型','从请求到服务交付']
 function stop(){clearInterval(timer);timer=null}
 function illustration(id){
   if(id<8)return artwork(id)
   const background='<ellipse cx="100" cy="114" rx="58" ry="6" fill="#292441" stroke="none" opacity=".08"/>'
   const shapes=[
     group('rotate(-7 100 60)',box(43,26,116,80,mint,10)+box(39,19,116,80,'white',10)+path('M40 40h114')+circle(53,30,3,pink)+circle(65,30,3,yellow)+path('M77 53 62 69 77 83M119 53 135 69 119 83M105 50 93 87')),
     box(47,22,105,61,yellow,13)+box(39,36,105,60,'white',13)+path('M63 95l-5 14 30-14','white')+path('M63 67h12l8-16 13 31 11-19h14'),
     path('M60 38L95 65 145 27M100 65l45 34')+box(39,20,35,34,mint,9)+box(125,9,38,36,yellow,9)+box(127,82,37,34,pink,10)+circle(97,65,24,vio)+path('M84 66l9 9 16-20'),
     [21,50,79].map((y,i)=>box(42,y,116,29,[vio,blue,mint][i],7)+circle(57,y+14,4,'white')+path('M78 '+(y+14)+'h52')).join('')+circle(143,89,20,yellow)+path('M134 89l6 6 11-13')
   ]
   return svg(background+shapes[id-8]+spark(25,69,.78,'white')+spark(174,35,.85))
 }
 function button(key,caption,cls='',extra=''){return '<button type="button" data-map="'+key+'" class="'+cls+'" '+extra+'>'+caption+'</button>'}
 function recommended(){
   if(units.every((_,id)=>percent(id)===100))return 0
   const last=state.last?Number(state.last.split('/')[1]):0
   if(percent(last)<100)return stageIndex(last)
   return pathOrder.findIndex(id=>percent(id)<100)
 }
 function movie(stage){
   const s=Scenes.data[stage]
   return '<section class="movie" data-visual="'+stage+'"><div class="movhead"><b>'+s[0]+'</b><small class="movnum"></small></div><div class="movpic"></div><div class="movbar">'+button('play',icon('play',16)+'播放','movplay')+button('prev',icon('back',16),'','aria-label="上一步"')+'<input type="range" min="0" max="'+(s[2]-1)+'" step="1" value="0" aria-label="演示进度">'+button('next',icon('arrow',16),'','aria-label="下一步"')+'</div><div class="signs">'+s[1].map((t,i)=>button('variant:'+i,t)).join('')+'</div><div class="movcaption" aria-live="polite"></div><div class="movfoot">'+link('visual/'+(stage+1),'并排对照 '+icon('arrow',15),'plain')+'</div></section>'
 }
 function draw(){
   const root=$('.movie')
   if(!root)return stop()
   const s=Scenes.frame(+root.dataset.visual,slide,variant)
   slide=s.f
   root.querySelector('.movpic').innerHTML=s.image
   root.querySelector('.movcaption').textContent=s.msg
   root.querySelector('.movnum').textContent=(slide+1)+' / '+s.max
   const lever=root.querySelector('input')
   lever.max=s.max-1;lever.value=slide
   if(slide===s.max-1)stop()
   root.querySelector('[data-map="prev"]').disabled=slide===0
   root.querySelector('[data-map="next"]').disabled=slide===s.max-1
   root.querySelector('.movplay').innerHTML=timer?'Ⅱ 暂停':slide===s.max-1?icon('refresh',15)+'重播':icon('play',15)+'播放'
   root.querySelectorAll('.signs button').forEach((btn,j)=>btn.setAttribute('aria-pressed',j===variant))
 }
 function pane(n){
   const id=pathOrder[n],u=units[id],p=percent(id)
   const current=state.last&&Number(state.last.split('/')[1])===id&&p<100
   const resume=current&&!(state.last.startsWith('quiz/')&&passed(id))&&!(state.last.startsWith('lab/')&&logged(id))
   const dest=resume?state.last:start(id)
   const lab='lab/'+id
   const labLabel=state.labDrafts?.[id]?'继续草稿':logged(id)?'重做实验':'动手实验'
   const primary=dest===lab?labLabel:p===100?'重新学习':current||p?'继续学习':'开始学习'
   return '<div class="pathhead"><span>阶段 '+num(n)+'</span><h2>'+stageNames[n]+'</h2><b>'+p+'%</b></div>'+
     movie(n)+'<div class="pathbuttons">'+link(dest,primary+icon('arrow',17),'btn primary')+(dest===lab?'':link(lab,icon('lab',17)+labLabel,'btn'))+'</div>'+
     '<div class="pathparts">'+u.lessons.map(([name],j)=>link('lesson/'+id+'/'+j,'<span>'+(read(id,j)?'✓':num(j))+'</span>'+name+icon('arrow',15))).join('')+
     link('quiz/'+id,'<span>'+(passed(id)?'✓':icon('edit',14))+'</span>阶段测验 · 5 题'+icon('arrow',15))+link('advance/'+n+'/0','<span>＋</span>进阶 · '+advancedContent[n].lab+icon('arrow',15),'apmore')+'</div>'
 }
 function home(){
   const n=selected??recommended(),done=units.filter((_,id)=>percent(id)===100).length
   const board=titles.map((title,g)=>{
     const ids=pathOrder.slice(g*4,g*4+4)
     return '<section class="pathgroup"><div class="gtitle"><b>'+title+'</b><small>'+captions[g]+'</small><em>'+ids.filter(id=>percent(id)===100).length+' / 4</em></div><div class="pathgrid">'+ids.map(id=>{
       const j=stageIndex(id),p=percent(id)
       return button('stage:'+j,'<span class="pathcover" style="--wash:'+units[id].color+'"><em>'+num(j)+'</em>'+illustration(id)+'</span><b>'+stageNames[j]+'</b><span class="pathstate"><i style="width:'+p+'%"></i></span><span class="pathpct">'+(p===100?'✓ 完成':p?p+'%':state.labDrafts?.[id]?'有草稿':'未学习')+'</span>','pathnode','aria-pressed="'+(n===j)+'" aria-controls="routeview"')
     }).join('')+'</div></section>'
   }).join('')
   return '<div class="mapintro"><div><h1>AI 学习地图</h1><p>选择一个阶段，播放图解，再动手验证。</p></div><div class="maptools">'+link('gallery',icon('play',16)+'图解总览','btn light')+'<div class="mapcount"><b>'+done+' <small>/ 12 阶段</small></b>'+progress(Math.round(done/12*100))+'</div></div></div>'+
     '<div class="pathlayout"><div class="pathboard">'+board+'</div><div id="routeview" class="pathpanel">'+pane(n)+'</div></div>'+
     Tutorials.strip()+(done===12?link('challenge','完成全部阶段，去结课挑战 →','btn primary'):'')+'<div class="wentry">'+studyStrip()+Workshop.banner()+'</div>'
 }
 function related(id){
   const n=stageIndex(id)
   return '<div class="routeextra"><h4>阶段 '+num(n)+' · 进阶练习</h4>'+
     link('advance/'+n+'/0',advancedContent[n].lab+' →','plain')+(n===6||n===7?link('transformer','训练并拆解 Transformer →','plain'):'')+
     stageLinks[n].map(k=>link('deep/'+k,deepTopics[k].short+' →','plain')).join('')+
     link('lab/'+id,units[id].lab+' →','plain')+'</div>'
 }
 function mount(page){
   slide=0;variant=0
   if(page!=='home')selected=null
   if($('.movie'))draw()
 }
 function install(){
   app.addEventListener('input',e=>{
     if(!e.target.closest('.movie'))return
     stop();slide=+e.target.value;draw()
   })
   app.addEventListener('click',e=>{
     const b=e.target.closest('button[data-map]')
     if(!b)return
     const [cmd,raw]=b.dataset.map.split(':'),running=!!timer
     stop()
     if(cmd==='stage'){
       selected=+raw;slide=0;variant=0
       document.querySelectorAll('.pathnode').forEach((el,i)=>el.setAttribute('aria-pressed',selected===i))
       $('#routeview').innerHTML=pane(selected)
       if(innerWidth<=930||e.detail===0){
         const heading=$('#routeview h2')
         heading.tabIndex=-1
         heading.focus({preventScroll:true})
         $('#routeview').scrollIntoView({block:'start'})
       }
     }
     if(cmd==='prev')slide--
     if(cmd==='next')slide++
     if(cmd==='variant')variant=+raw
     if(cmd==='play'&&!running){
       if(slide>=+$('.movie input').max)slide=0
       timer=setInterval(()=>{slide++;draw()},1750)
     }
     draw()
   })
   window.addEventListener('pagehide',stop)
 }
 return {home,illustration,movie,mount,install,stop,related}
})()
