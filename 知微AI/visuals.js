// 每个场景都由当前帧和对照条件重新计算。所有文字同步提供给读屏器。
const Scenes=(()=>{
 const purple='#6743da',teal='#097962',dark='#292449',warm='#b44a27',lilac='#e6dfff',green='#d3f3e8',peach='#ffe4ca',gray='#e9e8f0'
 const label=(x,y,t,c=dark,s=16,weight=600,align='middle')=>`<text x="${x}" y="${y}" text-anchor="${align}" font-size="${s}" fill="${c}" font-weight="${weight}">${t}</text>`
 const rect=(x,y,w,h,c,r=9)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`
 const line=(x,y,u,v,c=dark,w=2,dash='')=>`<path d="M${x} ${y}L${u} ${v}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${dash}"/>`
 const dot=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
 const tag=(x,y,w,t,on=false,c=purple)=>rect(x,y,w,36,on?c:'#fff')+label(x+w/2,y+24,t,on?'white':dark)
 const step=(body,msg)=>({body,msg})
 const data=[
 ['分数越高，越值得提醒？',['阈值 0.50','阈值 0.75'],8,(f,b)=>{
  const scores=[90,82,73,64,56,43,32,15],truth=[1,1,0,1,0,1,0,0],t=b?75:50
  let body='',tp=0,fp=0,fn=0
  scores.forEach((s,i)=>{
    const x=30+54*i,y=178-s*1.47,send=s>=t,ok=send===!!truth[i]
    if(i<=f){if(send)truth[i]?tp++:fp++;else if(truth[i])fn++}
    const inside=s<t&&t-s<15
    body+=rect(x,y,36,178-y,i>f?gray:ok?send?purple:'#7cacac':'#f19a60',5)+label(x+18,inside?y+18:y-6,s/100,inside?dark:i===f?purple:dark,14)+label(x+18,201,'ABCDEFGH'[i],i===f?purple:dark)
    if(i===f)body+=dot(x+18,215,4,purple)
  })
  const y=178-t*1.47
  body+=line(16,y,461,y,warm,2,'5 5')+label(450,18,'已检查 '+(f+1)+' / 8',purple,14,600,'end')
  return step(body,'帖子 '+ 'ABCDEFGH'[f]+(truth[f]?' 需要帮助':' 无需帮助')+'，'+(scores[f]>=t?'触发提醒':'被忽略')+'。目前命中 '+tp+'、误报 '+fp+'、漏报 '+fn+'。')
 }],
 ['沿斜率走向最低点',['η = 0.1','η = 0.45'],7,(f,b)=>{
   const lr=b?.45:.1,weights=[1]
   for(let k=1;k<7;k++)weights.push(weights.at(-1)-lr*5*(weights.at(-1)-3))
   const w=weights[f],span=b?8:2.5,x=t=>240+(t-3)*205/span,y=t=>184-143*((t-3)/span)**2
  let body=line(25,184,460,184)+line(240,184,240,20,'#b8b4c9',1,'4 3')+'<path d="M35 41Q240 327 445 41" fill="none" stroke="#7964c2" stroke-width="4"/>'+label(240,209,'w = 3')+label(240,18,'L(w) = 2.5(w − 3)²',purple,15)
   for(let j=0;j<f;j++)body+=line(x(weights[j]),y(weights[j]),x(weights[j+1]),y(weights[j+1]),'#a99bda',2,'5 4')+dot(x(weights[j]),y(weights[j]),5,'#ab9ee2')
   return step(body+dot(x(w),y(w),12,dark)+dot(x(w),y(w),9,'#ffcd53'),'第 '+f+' 次更新后，w = '+fixed(w,4)+'，损失 '+fixed(2.5*(w-3)**2,5)+'。'+(b?'越过谷底的距离越来越大。':'下一步会把与最优点的距离减半。'))
 }],
 ['一批文章如何同时预测？',['字数权重 3','字数权重 4'],6,(f,b)=>{
  const w=b?4:3,rows=batchPrediction(w,1).rows,index=Math.floor(f/2),r=rows[index]
  let body=label(100,28,'输入 X · 3×2')+label(254,28,'权重')+label(394,28,'预测')
  rows.forEach((r,i)=>{
    body+=tag(36,45+49*i,60,r.a,i===index)+tag(101,45+49*i,60,r.b,i===index)+tag(350,45+49*i,86,i<=index?r.y:'…',i===index,teal)
  })
  body+=label(186,115,'×')+tag(218,64,65,w,true)+tag(218,112,65,'0.5',true)+label(316,115,'+ 1')+label(240,213,'千字数 × w + 图片数 × 0.5 + 1',purple)
  return step(body,'第 '+(index+1)+' 行。'+(f%2?'加入准备时间 1，预测 '+r.y+' 分钟，误差为 '+r.err+'。':'先算点积，'+r.a+' × '+w+' + '+r.b+' × 0.5 = '+(r.y-1)+'。'))
 }],
 ['K 个邻居如何投票？',['K = 3','K = 5'],5,(f,b)=>{
  const k=b?5:3,pts=[[210,108,0],[278,96,1],[251,167,0],[165,113,1],[320,146,1],[90,49,0],[401,172,1],[385,61,0],[93,175,1]]
  const n=Math.min(f+1,k),votes=pts.slice(0,n).reduce((a,p)=>a+p[2],0)
  let body=dot(240,110,Math.hypot(pts[n-1][0]-240,pts[n-1][1]-110)+3,lilac)
  pts.forEach(([x,y,c],i)=>{if(i<n)body+=line(240,110,x,y,purple,2,'4 3');body+=dot(x,y,i<n?12:8,c?'#e48641':purple)+(i<n?label(x,y+5,i+1,'white',14):'')})
  body+=dot(240,110,11,dark)+label(240,115,'?','white',14)+label(90,214,'紫 '+(n-votes),purple)+label(390,214,'橙 '+votes,warm)
  return step(body,'按距离从近到远取 '+n+' 个邻居。'+(n===k?'最终预测为'+(votes>k/2?'橙色':'紫色')+'类。':'还需 '+(k-n)+' 票。先猜猜多数类会不会变。'))
 }],
 ['卷积核怎样检测边缘？',['左减右','上减下'],9,(f,b)=>{
  const img=[[0,0,1,1],[0,0,1,1],[0,0,1,1],[0,0,1,1]],kernel=b?[[1,1],[-1,-1]]:[[1,-1],[1,-1]],y=Math.floor(f/3),x=f%3
  const total=(r,c)=>kernel.flatMap((line,i)=>line.map((v,j)=>img[r+i][c+j]*v)).reduce((a,z)=>a+z,0)
  let body=label(88,26,'输入 · 4×4')+label(237,26,'卷积核')+label(393,26,'输出 · 3×3')
  img.forEach((row,i)=>row.forEach((v,j)=>{body+=rect(17+j*36,43+i*36,33,33,v?purple:lilac,4)+label(33+j*36,65+i*36,v,v?'white':dark)}))
  body+='<rect x="'+(14+x*36)+'" y="'+(40+y*36)+'" width="75" height="75" fill="none" stroke="#f7952e" stroke-width="4" rx="6"/>'
  kernel.forEach((r,i)=>r.forEach((v,j)=>{body+=rect(193+j*45,74+i*43,41,39,peach,5)+label(213+j*45,99+i*43,v)}))
  for(let i=0;i<9;i++){const a=337+38*(i%3),d=58+38*Math.floor(i/3);body+=rect(a,d,35,35,i===f?teal:green,4)+label(a+17,d+24,i>f?'·':total(Math.floor(i/3),i%3),i===f?'white':dark)}
  return step(body+label(240,212,'步幅 1　·　无填充　·　逐元素乘后求和',purple,14),'窗口在第 '+(y+1)+' 行第 '+(x+1)+' 列，输出 '+total(y,x)+'。竖直边缘产生左右差异，上下两行却完全相同。')
 }],
 ['BPE 怎样合并相邻符号？',['低频新词','重复新词'],4,(f,b)=>{
  const corpus=(b?['学习学习','机器学习','学习学习']:['机器学习','机器视觉','机器学习']).map(s=>[...s])
  let pair,count
  for(let j=0;j<=f;j++){
    const pairs=new Map()
    corpus.forEach(r=>r.slice(1).forEach((t,k)=>{const p=r[k]+' '+t;pairs.set(p,(pairs.get(p)||0)+1)}))
    if(!pairs.size){pair=null;break}
    ;[pair,count]=[...pairs].sort((a,z)=>z[1]-a[1])[0]
    if(j===f)break
    corpus.forEach(row=>{for(let k=0;k<row.length-1;k++)if(row[k]+' '+row[k+1]===pair)row.splice(k,2,row[k]+row[k+1])})
  }
  let body=label(240,25,'当前语料 · '+corpus.flat().length+' 个符号',purple)
  corpus.forEach((r,i)=>{let x=45;for(const t of r){const w=t.length*37+37;body+=tag(x,41+i*50,w,t,!!pair&&pair.split(' ').includes(t));x+=w+9}})
  return step(body+label(240,212,pair?'下一对　'+pair+'　× '+count:'句内已无相邻符号',teal),pair?'合并频率最高的「'+pair+'」。并列时先取最先出现的一对，每轮只合并不重叠的位置。':'停止合并。本例只演示训练规则，实际分词需要复用训练好的词表和合并次序。')
 }],
 ['注意力怎样屏蔽未来？',['开启掩码','关闭掩码'],4,(f,b)=>{
  const a=attention(!b),m=[a.scores,a.scaled,a.masked,a.weights][f]
  let body=''
  words.forEach((v,i)=>{body+=label(154+i*100,27,v)+label(60,68+i*51,v)})
  m.forEach((row,i)=>row.forEach((x,j)=>{
    const a=x===-Infinity?0:Math.max(.06,x/[3,2.13,2.13,1][f])
    body+=rect(107+100*j,37+51*i,94,45,x===-Infinity?gray:'rgba(100,66,211,'+a+')')+label(154+100*j,66+51*i,pretty(x),a>.58?'white':dark)
  }))
  return step(body+label(244,212,['QKᵀ','除以 √2','加入掩码','逐行 Softmax'][f],purple),['每行是查询位置，每列是候选键。第二行的“学”正在查询三个词。','向量宽度为 2，所有点积除以 √2，控制分数尺度。',b?'关闭掩码，“学”可以读取后面的 AI。':'把未来分数设为负无穷，指数会变为 0。','“学”分给 AI 的权重为 '+pretty(a.weights[1][2])+'。每行权重和为 1。'][f])
 }],
 ['低概率候选为何也能被选中？',['温度 0.5','温度 1.5'],6,(f,b)=>{
  const p=softmax([2,1,0].map(x=>x/(b?1.5:.5))),u=[.05,.35,.55,.7,.86,.98][f],names=['基础','原理','应用']
  let x=35,body='',winner=0
  p.forEach((v,i)=>{const w=v*410;body+=rect(x,142,w,30,[purple,teal,'#e98d39'][i],0)+label(94+146*i,42,names[i])+label(94+146*i,79,pct(v),[purple,teal,warm][i],23);x+=w;if(35+u*410>=x)winner++})
  const at=35+410*u
  return step(body+line(at,124,at,181,dark,3)+dot(at,122,6,dark)+label(240,209,'抽样点 '+u+'　→　'+names[winner],purple),'固定分数 [2, 1, 0]，沿概率带移动抽样点。切换温度，观察同一个点是否落在另一个词的区间。')
 }],
 ['流式输出先到哪一段？',['首段 400 ms','首段 800 ms'],6,(f,b)=>{
  const times=requestTrace(1024,2,b?800:400,120).timings,segments=['这','门','课','周','五','交']
  let body=label(240,30,'用户已看到的内容')
  segments.forEach((t,i)=>{body+=tag(46+i*66,51,57,i<=f?t:'·',i<=f)})
  body+=line(35,150,445,150,'#bdb6da',4)+line(35,150,35+times[f]*410/1400,150,purple,4)
  times.forEach((t,i)=>{body+=dot(35+t*410/1400,150,i===f?9:5,i<=f?purple:'#bdb6da')})
  return step(body+label(35,181,'0 ms')+label(425,181,'1400 ms')+label(240,213,'已收到 '+(f+1)+' / 6 段',teal),'第 '+(f+1)+' 段在 '+times[f]+' ms 到达。相邻两段间隔 120 ms。这里模拟网络分段，片段数不等于 Token 数。')
 }],
 ['检索到了完整证据吗？',['取 1 条','取 3 条'],4,(f,b)=>{
  const rows=rankText(queries[0],docs).slice(0,3),n=b?3:1
  let body=label(240,26,'问题　课程答疑时间和答疑地点是什么？',purple,15)
  rows.forEach((r,i)=>{const hit=i<n&&f>=2;body+=rect(18,40+i*49,444,43,hit?green:'#fff')+label(46,67+i*49,'R'+r.id,hit?teal:dark)+label(80,67+i*49,r.doc,dark,14,500,'start')+label(425,67+i*49,f?pretty(r.score):'—',purple,14)})
  const enough=[1,4].every(id=>rows.slice(0,n).some(r=>r.id===id))
  return step(body+label(240,213,['候选资料','双字余弦相似度','选择前 '+n+' 条',enough?'时间 ✓　地点 ✓':'时间 ✓　地点缺失'][f],teal),['问题需要两个事实。把问题和资料都拆为相邻双字。','按相似度排序，高分只说明字面上接近。','绿色是送到回答环节的片段。试试不同的条数。',enough?'周三下午三点 [R1]，教学楼二楼 [R4]。':'只找到时间 [R1]，不能编造地点。'][f])
 }],
 ['一次超时之后做什么？',['最多 1 次','最多 2 次'],5,(f,b)=>{
  const log=toolTrace('A',2,b?2:1).log
  const idx=Math.min(f,log.length-1)
  let body=''
  log.forEach(([key,v],i)=>{const y=8+i*43;if(i)body+=line(64,y-10,64,y+6,teal);body+=tag(20,y,90,key,i<=idx,i===idx?purple:teal)+label(128,y+23,i<=idx?v:'等待前一步',i<=idx?dark:'#888499',15,500,'start')})
  return step(body,['列出可用的只读工具，找到余位查询。','应用核对参数与可见范围。','第一次查询超时。不能把未知当成没有余位。',b?'剩余一次预算，可以再次查询。':'预算耗尽，结束并说明暂时无法确认。',b?'第二次查询成功，返回 2 个余位。':'已经停止，不再调用。'][f])
 }],
 ['请求排队要等多久？',['1 个工作槽','2 个工作槽'],6,(f,b)=>{
  const data=queueTrace(b?2:1,50,0)
  let body=label(240,22,'橙色等待　·　紫色执行　·　每 50 ms 到达一条',dark,14)
  data.rows.forEach((r,i)=>{const y=34+26*i;body+=label(30,y+15,'R'+(i+1),dark,13)+rect(56,y,369,18,gray,4)
    if(i<=f)body+=rect(56+r.arrival*.30,y,r.wait*.30,18,'#ffc689',3)+rect(56+r.start*.30,y,60,18,purple,3)+label(450,y+15,r.finish,teal,13)})
  const r=data.rows[f]
  return step(body+label(240,212,'时间轴　0 → 1200 ms',purple,14),'R'+(f+1)+' 在 '+r.arrival+' ms 到达，等待 '+r.wait+' ms，使用工作槽 '+(r.slot+1)+'，在 '+r.finish+' ms 完成。')
 }]
 ]
 function frame(i,f,b){
   const scene=data[i],max=i===3&&!b?3:i===10&&!b?4:scene[2]
   f=Math.min(f,max-1)
   const {body,msg}=scene[3](f,b)
   return {image:'<svg viewBox="0 0 480 225" role="img" aria-label="'+scene[0]+'">'+body+'</svg>',msg,max,f}
 }
 return {data,frame}
})()
