// 进阶实验按地图顺序索引。计算与绘图分离，同一结果也用于离线检查。
const Applied=(()=>{
 const round=(n,d=3)=>Number(n.toFixed(d))
 const sum=a=>a.reduce((x,y)=>x+y,0)
 const scores=[90,82,73,64,56,43,32,15],truth=[1,1,0,1,0,1,0,0]
 function costs([fp,fn]){
   const candidates=[0,16,33,44,57,65,74,83,91].map(t=>{
     const falsePos=scores.filter((s,i)=>s>=t&&!truth[i]).length
     const falseNeg=scores.filter((s,i)=>s<t&&truth[i]).length
     return {t,falsePos,falseNeg,c:fp*falsePos+fn*falseNeg}
   })
   return {candidates,best:candidates.reduce((a,b)=>a.c<=b.c?a:b)}
 }
 function entropy([p,q]){
   p/=100;q/=100
   const cross=(a,b)=>-a*Math.log2(b)-(1-a)*Math.log2(1-b)
   const h=cross(p,p),ce=cross(p,q)
   return {h,ce,kl:Math.max(0,ce-h),p,q,curve:Array.from({length:99},(_,i)=>cross(p,(i+1)/100))}
 }
 function batches([size,shuffle,drop]){
   const ids=Array.from({length:12},(_,j)=>j)
   if(shuffle){
     let seed=shuffle===1?42:7
     for(let j=11;j>0;j--){
       seed=(Math.imul(seed,1664525)+1013904223)>>>0
       const i=Math.floor(seed/4294967296*(j+1))
       ;[ids[j],ids[i]]=[ids[i],ids[j]]
     }
   }
   const chunks=[]
   for(let j=0;j<ids.length;j+=size)chunks.push(ids.slice(j,j+size))
   const unused=drop&&chunks.at(-1).length<size?chunks.pop():[]
   return {chunks,unused,mixed:chunks.filter(a=>a.some(x=>x<6)&&a.some(x=>x>=6)).length}
 }
 const pts=[[1,1],[2,2],[1,3],[3,1],[4,4],[5,5],[6,4],[8,2],[9,1],[8,3],[9,4],[7,1]]
 function means([init,iter]){
   let centers=[[0,1,2],[0,5,8],[3,7,9]][init].map(j=>pts[j])
   const dist=(a,b)=>(a[0]-b[0])**2+(a[1]-b[1])**2
   const history=[]
   for(let step=0;step<=iter;step++){
     const distances=pts.map(p=>centers.map(c=>dist(p,c)))
     const ids=distances.map(r=>r.indexOf(Math.min(...r)))
     const sse=sum(distances.map(r=>Math.min(...r)))
     history.push({centers,ids,sse})
     centers=centers.map((c,k)=>{
       const group=pts.filter((_,j)=>ids[j]===k)
       return group.length?[0,1].map(dim=>sum(group.map(p=>p[dim]))/group.length):c
     })
   }
   return {...history.at(-1),history}
 }
 function activation([type,z,n]){
   const f=x=>[1/(1+Math.exp(-x)),Math.tanh(x),Math.max(0,x)][type]
   const g=x=>[f(x)*(1-f(x)),1-f(x)**2,Number(x>0)][type]
   z/=10
   return {type,z,y:f(z),gradient:g(z),passed:g(z)**n,curve:Array.from({length:121},(_,i)=>f((i-60)/10))}
 }
 const docs=['课程 课表 时间','课程 录播 发布','课程 作业 提交','课程 课程 答疑 时间']
 const queries=['课程','课程 录播','答疑 时间','作业 提交']
 function tfidf([query,useIDF]){
   const tokens=docs.map(s=>s.split(' ')),vocab=[...new Set(tokens.flat())]
   const inverse=vocab.map(word=>useIDF?1+Math.log(5/(1+tokens.filter(a=>a.includes(word)).length)):1)
   const vector=t=>vocab.map((w,j)=>t.filter(x=>x===w).length*inverse[j])
   const q=vector(queries[query].split(' '))
   const scores=tokens.map(t=>{const d=vector(t);return sum(d.map((x,i)=>x*q[i]))/(Math.hypot(...q)*Math.hypot(...d))})
   return {scores,inverse,vocab}
 }
 function cache([prefix,steps,heads,precision]){
   const total=steps*prefix+steps*(steps+1)/2
   const bytes=2*12*(prefix+steps)*heads*64*[2,4][precision]
   return {total,bytes,steps}
 }
 function lora([d,m,r]){
   const full=d*m,adapt=r*(d+m)
   return {full,adapt,ratio:adapt/full,boundary:full/(d+m),d,m,r}
 }
 const responses=['{"seats":3,"ref":"R2"}','{"seats":"3","ref":"R2"}','{"seats":4,"ref":"R2"}','{"seats":3,"ref":"R9"}','{"seats":3,','{"seats":-1,"ref":"R2"}']
 function schema([candidate,level]){
   let obj
   try{obj=JSON.parse(responses[candidate])}catch{obj=null}
   const tests=[!!obj,!!obj&&Number.isInteger(obj.seats)&&obj.seats>=0&&obj.seats<=30&&typeof obj.ref==='string',obj?.ref==='R2'&&obj?.seats===3]
   const stop=tests.slice(0,level+1).indexOf(false)
   return {tests,stop,level,candidate}
 }
 const ranks=[['R1','R3','R4','R2'],['R2','R3','R5','R4','R1']]
 function fusion([mode,k,limit]){
   const lists=mode===2?ranks:[ranks[mode]]
   const rows=Array.from({length:5},(_,j)=>{
     const id='R'+(j+1),pos=lists.map(r=>r.indexOf(id)+1)
     return {id,pos,score:sum(pos.map(p=>p?1/(k+p):0))}
   }).filter(r=>r.score>0).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id))
   const rank=rows.findIndex(r=>r.id==='R3')+1
   return {rows,rank,hit:rank>0&&rank<=limit,rr:rank?1/rank:0,limit}
 }
 function plan([a,b,parallel]){
   const start=40,lookup=parallel?start:start+a,end=Math.max(start+a,lookup+b)
   return {total:end+60,slack:parallel?Math.abs(a-b):0,saved:a+b+100-end-60,
    tasks:[['解析',0,40],['检索',start,a],['查询',lookup,b],['汇总',end,60]]}
 }
 const latencies=[90,100,170,200,130,420,300,110,80,220,240,125,195,400,290,105,130,320,180,145]
 function budget([goal,threshold]){
   const rows=latencies.map((ms,i)=>({ms,failed:[5,8].includes(i),slow:ms>threshold}))
   const used=rows.filter(x=>x.failed||x.slow).length,allowed=Math.floor((100-goal)*rows.length/100)
   return {rows,used,allowed,left:allowed-used,pass:(20-used)/20}
 }
 const calculators=[costs,entropy,batches,means,activation,tfidf,cache,lora,schema,fusion,plan,budget]
 // 控件格式为标签、初值、备选列表或最小值、最大值、步长、显示除数。
 const controls=[
   [['误报代价',1,1,10,1],['漏报代价',3,1,10,1]],
   [['真实 p',50,1,99,1,100],['预测 q',80,1,99,1,100]],
   [['批量大小',5,2,8,1],['顺序',0,['原始顺序','种子 42','种子 7']],['尾批',0,['保留','丢弃']]],
   [['初始中心',0,['左侧集中','三处分散','偏向右侧']],['更新轮数',0,0,8,1]],
   [['函数',0,['Sigmoid','Tanh','ReLU']],['输入 z',0,-60,60,1,10],['层数',3,1,8,1]],
   [['查询',1,queries],['表示方法',1,['词频 TF','TF-IDF']]],
   [['前缀长度',512,64,4096,64],['追加位置',32,1,128,1],['KV 头数',8,1,16,1],['精度',0,['16 位','32 位']]],
   [['输入宽度',64,16,256,16],['输出宽度',64,16,256,16],['秩 r',8,1,64,1]],
   [['返回样例',2,['正确','数字为文本','数量不符','来源不符','内容截断','数量越界']],['校验深度',0,['仅语法','语法与结构','再核对证据']]],
   [['排序',2,['关键词','语义','双路 RRF']],['平滑 k',2,0,60,1],['保留条数',2,1,5,1]],
   [['检索 ms',120,20,400,20],['工具 ms',200,20,400,20],['方式',1,['串行','并行']]],
   [['目标 %',90,70,100,5],['时限 ms',250,100,450,25]]
 ]
 const colors=['#6845d9','#0a8975','#c67717']
 const txt=(x,y,s,c='#4a4169',size=14)=>'<text x="'+x+'" y="'+y+'" fill="'+c+'" font-size="'+size+'" text-anchor="middle">'+s+'</text>'
 const stroke=(a,b,c,d,col='#b7b0cc',width=1)=>'<line x1="'+a+'" y1="'+b+'" x2="'+c+'" y2="'+d+'" stroke="'+col+'" stroke-width="'+width+'"/>'
 const plot=(body,label)=>'<svg class="applot" role="img" aria-label="'+label+'" viewBox="0 0 520 244">'+body+'</svg>'
 const numeric=n=>Math.abs(n)<.0001&&n!==0?n.toExponential(3):round(n,5)
 function trace(values,idx,min,max,left,right){
   const x=i=>44+444*i/(values.length-1),y=v=>205-(v-min)*175/(max-min)
   let pic=[min,(min+max)/2,max].map(t=>stroke(44,y(t),488,y(t),'#e4ddf2')+txt(21,y(t)+5,round(t,1))).join('')
   if(min<0)pic+=stroke(44,y(0),488,y(0))
   pic+='<polyline points="'+values.map((v,i)=>x(i)+','+y(v)).join(' ')+'" stroke="'+colors[0]+'" fill="none" stroke-width="3.5"/>'
   pic+=stroke(x(idx),y(values[idx]),x(idx),205,colors[1],1.6)+circle(x(idx),y(values[idx]),6,colors[1])+txt(42,231,left)+txt(484,231,right)+txt(Math.max(80,Math.min(447,x(idx))),Math.max(18,y(values[idx])-12),round(values[idx]),colors[1])
   return plot(pic,'曲线与当前选中位置')
 }
 function scale(labels,vals){
   const m=Math.max(...vals,1)
   return vals.map((v,i)=>'<div class="scale"><span>'+labels[i]+'</span><div><i style="background:'+colors[i%3]+';width:'+Math.min(100,v/m*100)+'%"></i></div><b>'+round(v,4)+'</b></div>').join('')
 }
 function render(i,params){
   const r=calculators[i](params)
   let html='',summary='',detail=''
   switch(i){
    case 0:{
     const max=Math.max(...r.candidates.map(v=>v.c))
     html=plot(r.candidates.map(({t,c},n)=>{
       const h=145*c/max,x=23+n*54,col=c===r.best.c?colors[1]:colors[0]
       return rect(x,179-h,34,h,col,4)+txt(x+17,167-h,c,col)+txt(x+17,202,(t/100).toFixed(2))
     }).join('')+txt(260,232,'横轴为提醒阈值，条高为总成本'),'九个阈值下的分类成本')
     summary='阈值 '+r.best.t/100+' · 最低成本 '+r.best.c+' · 误报 '+r.best.falsePos+' · 漏报 '+r.best.falseNeg
     detail='沿用求助帖 8 个样本。绿色标记最低值，并列时显示最小候选阈值的错例数。候选点覆盖所有不同提醒集合。'
     break}
    case 1:
     html=trace(r.curve,params[1]-1,0,Math.ceil(Math.max(...r.curve)),'.01','.99')
     summary='交叉熵 '+round(r.ce)+' bit · KL '+round(r.kl)+' bit'
     detail='横轴是预测概率 q。真实比例 p = '+r.p+'，对应熵为 '+round(r.h)+' bit。绿色点表示当前预测。'
     break
    case 2:
     html='<div class="splits">'+[...r.chunks,r.unused].map((row,j)=>row.length?'<div><b>'+(j===r.chunks.length?'丢弃':'批 '+(j+1))+'</b>'+row.map(x=>'<span class="'+(x<6?'aa':'bb')+'">'+(x<6?'A':'B')+(x%6+1)+'</span>').join('')+'</div>':'').join('')+'</div>'
     summary=r.chunks.length+' 次更新 · '+r.mixed+' 批含两类样本 · 丢弃 '+r.unused.length+' 条'
     detail='A 和 B 各有 6 条。编号跟随样本移动，最后一行如果标记为丢弃，则不会用于训练。'
     break
    case 3:{
     const x=v=>30+46*v,y=v=>231-40*v
     let body=''
     for(let j=0;j<=5;j++)body+=stroke(30,y(j),490,y(j),'#e3dff2')
     pts.forEach(([a,b],j)=>{
       const id=r.ids[j],c=r.centers[id]
       body+=stroke(x(a),y(b),x(c[0]),y(c[1]),colors[id],1.25)+circle(x(a),y(b),6,colors[id])
     })
     r.centers.forEach(([a,b],j)=>{
       const u=x(a),v=y(b),h=r.history.map(t=>t.centers[j])
       body+='<polyline fill="none" stroke="#24243a" stroke-width="2" stroke-dasharray="4 3" points="'+h.map(([a,b])=>x(a)+','+y(b)).join(' ')+'"/>'
       body+=rect(u-9,v-9,18,18,colors[j],3)+txt(u,v+5,j+1,'white',13)
     })
     html=plot(body,'12 个点及三个簇的中心，颜色表示当前分组')
     summary='簇内平方和 '+round(r.sse)+' · 各簇样本数 '+r.centers.map((_,k)=>r.ids.filter(v=>v===k).length).join(' / ')
     detail='方块是中心，虚线是移动路径。等距时选较小编号。每轮先更新中心再重新分组。历次 SSE 为 '+r.history.map(h=>round(h.sse,2)).join(' → ')+'。'
     break}
    case 4:
     html=trace(r.curve,params[1]+60,r.type===1?-1:0,r.type===2?6:1,'−6','6')
     summary='激活 '+numeric(r.y)+' · 局部导数 '+numeric(r.gradient)+' · 反传乘数 '+numeric(r.passed)
     detail='曲线展示单层激活值。为单独观察导数连乘，假设各层权重都是 1，且各层输入都固定为当前的 z。'
     break
    case 5:
     html=bars(['D1','D2','D3','D4'],r.scores)+compactTable(['编号','分词后的资料'],docs.map((v,j)=>['D'+(j+1),v]))
     summary='最相似的片段为 D'+(r.scores.indexOf(Math.max(...r.scores))+1)
     detail='按空格切词，横条为余弦相似度。当前查询词的权重为 '+queries[params[0]].split(' ').map(t=>t+' '+round(r.inverse[r.vocab.indexOf(t)])).join('、')+'。并列取第一条。'
     break
    case 6:
     html=scale(['全部重算','使用缓存'],[r.total,r.steps])
     summary='减少投影位置 '+(r.total-r.steps)+' 个 · 缓存 '+round(r.bytes/1048576)+' MiB'
     detail='设 12 层、每头 64 维、批量 1。仅比较追加步骤中每层需要做新 K/V 投影的位置数，不是整机加速倍数。'
     break
    case 7:
     html=scale(['完整矩阵','低秩 A','低秩 B','A 与 B'],[r.full,r.d*r.r,r.m*r.r,r.adapt])
     summary='更新矩阵的参数量为原矩阵的 '+pct(r.ratio)
     detail='临界秩约 '+round(r.boundary,2)+'。'+(r.r>=Math.min(r.d,r.m)?'当前 r 不再低于矩阵较短的维度。':'')+'只比较一层的可训练参数，不含冻结的原权重。'
     break
    case 8:
     html='<div class="formula">可信快照　R2 · 余位 3<br>模拟输出　'+responses[r.candidate]+'</div>'+compactTable(['检查','执行结果'],['JSON 解析','字段与范围','来源与数量'].map((s,j)=>[s,j>r.level?'未开启':r.stop>=0&&j>r.stop?'已中止':r.tests[j]?'通过':'不通过']))
     summary=r.stop===-1?'通过当前 '+(r.level+1)+' 层检查':'第 '+(r.stop+1)+' 层拦截'
     detail='余位应为 0 到 30 的整数，来源为字符串。启用证据检查后还要与快照逐项匹配。'
     break
    case 9:
     html='<div class="math">关键词　R1 → R3 → R4 → R2<br>模拟语义　R2 → R3 → R5 → R4 → R1</div>'+scale(r.rows.map(o=>o.id),r.rows.map(o=>o.score*100))
     summary='R3 排名 '+r.rank+' · Hit@'+r.limit+' = '+Number(r.hit)+' · RR = '+round(r.rr)
     detail='条长表示倒数排名贡献总和，显示数值为原分数 × 100。目标证据为 R3，排名并列按编号排列。'
     break
    case 10:
     html=plot(r.tasks.map(([name,start,ms],j)=>txt(40,39+47*j,name)+rect(86,14+j*47,402,34,'#ebe8f7')+rect(86+402*start/r.total,14+47*j,402*ms/r.total,34,colors[j%3])+txt(85+402*(start+ms/2)/r.total,62+47*j,ms)).join('')+txt(260,236,'时间从左到右 · 单位 ms'),'任务起止时间')
     summary='总耗时 '+r.total+' ms · 节省 '+r.saved+' ms · 支路时差 '+r.slack+' ms'
     detail='固定解析 40 ms，汇总 60 ms。两条中间任务互不依赖，假设没有额外的并发开销。'
     break
    case 11:
     html='<div class="events">'+r.rows.map(r=>'<div class="'+(r.failed||r.slow?'bad':'good')+'">'+r.ms+'<small>'+(r.slow&&r.failed?'慢＋失败':r.slow?'慢':r.failed?'失败':'通过')+'</small></div>').join('')+'</div>'
     summary='实际达标 '+pct(r.pass)+' · 预算 '+r.allowed+' 次 · '+(r.left<0?'超支 '+(-r.left):'剩余 '+r.left)+' 次'
     detail='每格表示一次请求及其毫秒数。只有成功并且耗时不超过门槛才算通过。共 '+r.used+' 次不合格，重叠原因只计一次。'
   }
   return {html,summary,detail}
 }
 function rect(x,y,w,h,fill,r=5){return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'"/>'}
 return {controls,calculators,render}
})()
