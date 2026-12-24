// 左右两种条件始终使用同一时间轴；提前结束的一侧停留在终态。
const Comparison=(()=>{
 const guides=[
 ['提高门槛会移除哪些提醒？','把进度拖到最后。提高门槛后 C、D、E 不再被提醒；D 是真正的求助。少了两条误报，但多了一条漏报。'],
 ['为什么两个点都向右出发，最后却越走越远？','两侧从 w = 1 出发。每轮误差乘以 1 − 5η，左边乘 0.5，右边乘 −1.25。右边符号交替且绝对值变大。'],
 ['权重只增加 1，哪条样本变化最大？','预测改变的量等于字数特征乘以权重差。第 3 篇是 3 千字，增加了 3 分钟，偏置和图片项都保持不变。'],
 ['多看两个邻居能让分类翻转吗？','前 3 票中紫色占 2 票，接下来的两票都是橙色。多数类从紫色变成橙色，K 决定了局部范围。'],
 ['同一条竖向边缘，哪个卷积核能找到它？','左减右的窗口跨过边缘时得到 −2。上减下始终为 0，因为两行完全相同。这里按神经网络中常见的不翻转核的计算方式演示。'],
 ['换一份训练语料，第一对合并的符号会变吗？','左边“机器”出现 3 次，右边“学习”出现 5 次。合并规则来自语料计数。这里仅演示句内合并，遇到并列取先出现者。'],
 ['取消因果掩码，哪些位置会改变？','第二行可以读取后面的 AI。最后一行原本就可看见所有位置，因此同一层、同一输入下，最后一行的权重不变。'],
 ['同样的抽样点会选到相同的词吗？','拖到抽样点 0.70。低温下第一项占据大部分概率带，高温下抽样点落入第二项。改变的是分布，候选分数保持不变。'],
 ['等待第一段增加 400 ms，完成时间会增加多少？','后面仍有 5 个 120 ms 的间隔。末段到达时间分别为 1000 和 1400 ms，整体后移 400 ms。'],
 ['只拿相似度最高的片段，能完整回答吗？','时间证据在 R1，地点证据在 R4。右边的前三条包含两份证据，多出的 R8 仍与问题无关。'],
 ['第一次超时后，什么条件允许第二次调用？','本例是允许重试的只读查询。左边预算用完，状态未知；右边第二次成功，才有依据报告剩余 2 个。'],
 ['两个工作槽是否令所有请求的响应时间都减半？','第一条没有等待，两侧都用 200 ms。第六条到达于 250 ms，分别在 1200 和 650 ms 完成，响应时长分别为 950 和 400 ms。']
 ]
 let n=0,f=0,clockId=null
 function stop(){clearInterval(clockId);clockId=null}
 function gallery(){
   return '<div class="galleryhead">'+back()+'<h1>图解总览</h1><p>选择一组图解，沿同一条时间轴对比两种条件。</p></div><div class="filmgrid">'+Scenes.data.map(([title,,length],i)=>{
     const image=Scenes.frame(i,Math.floor(length*.6),0).image
     return link('visual/'+(i+1),'<small>'+num(i)+'　'+stageNames[i]+'</small><h3>'+title+'</h3><div class="movpic">'+image+'</div><span class="plain">并排对照 '+icon('arrow',16)+'</span>','filmcard')
   }).join('')+'</div>'
 }
 function page(index){
   n=index;f=0
   const [title,labels]=Scenes.data[n],id=pathOrder[n]
   return '<div class="galleryhead">'+back('gallery','图解总览')+'<div class="kicker">阶段 '+num(n)+'　/　'+stageNames[n]+'</div><h1>'+title+'</h1><p>'+guides[n][0]+'</p></div>'+
     '<div class="twins">'+labels.map((t,i)=>'<div class="moviepair"><div class="movhead"><b>'+(i?'B':'A')+'　'+t+'</b><small></small></div><div class="movpic"></div><div class="movcaption"></div></div>').join('')+'</div>'+
     '<div class="sync movbar"><button data-pair="play" class="movplay">播放</button><button data-pair="prev" aria-label="上一步">'+icon('back')+'</button><input type="range" id="timeline" aria-label="同步进度" min="0" max="'+(Scenes.data[n][2]-1)+'" value="0"><button data-pair="next" aria-label="下一步">'+icon('arrow')+'</button><output id="framepos"></output></div>'+
     '<details><summary>查看对照结论</summary><p>'+guides[n][1]+'</p></details>'+
     '<div class="actions">'+link('lesson/'+id+'/0','进入阶段课程','btn')+link('lab/'+id,'动手实验','btn')+link(n<11?'visual/'+(n+2):'challenge',(n<11?'下一组图解':'结课挑战')+icon('arrow'),'btn primary')+'</div>'
 }
 function draw(){
   const bar=$('#timeline')
   if(!bar)return stop()
   const last=+bar.max
   f=Math.max(0,Math.min(last,f));bar.value=f
   if(f===last)stop()
   $('#framepos').textContent=(f+1)+' / '+(last+1)
   document.querySelectorAll('.moviepair').forEach((item,b)=>{
     const r=Scenes.frame(n,f,b)
     item.querySelector('.movpic').innerHTML=r.image
     item.querySelector('.movcaption').textContent=r.msg
     item.querySelector('small').textContent=r.f===r.max-1?'完成':'步骤 '+(r.f+1)
   })
   $('[data-pair="prev"]').disabled=f===0
   $('[data-pair="next"]').disabled=f===last
   $('[data-pair="play"]').textContent=clockId?'暂停':f===last?'重播':'播放'
 }
 function install(){
   app.addEventListener('click',e=>{
     const b=e.target.closest('[data-pair]')
     if(!b)return
     const running=clockId
     stop()
     if(b.dataset.pair==='play'){
       if(!running){
         if(f===+$('#timeline').max)f=0
         clockId=setInterval(()=>{f++;draw()},1750)
       }
     }else f+=b.dataset.pair==='next'?1:-1
     draw()
   })
   app.addEventListener('input',e=>{if(e.target.id==='timeline'){stop();f=+e.target.value;draw()}})
   window.addEventListener('pagehide',stop)
 }
 return {gallery,page,stop,install,draw}
})()
