// 专题 5～8 共用一组投影。所有中间值都保留原精度，只在显示时舍入。
const vectors=[[1,0],[0,1],[1,1]]
const projections=[[[1,0],[0,1]],[[1,0],[1,1]],[[2,0],[0,4]]]
const words=['我','学','AI']
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0)
const transpose=a=>a[0].map((_,j)=>a.map(row=>row[j]))
const mm=(a,b)=>{const cols=transpose(b);return a.map(row=>cols.map(col=>dot(row,col)))}
const plus=(a,b)=>a.map((v,i)=>v+b[i])
const pretty=x=>x===-Infinity?'−∞':String(fixed(x,3))
const vector=r=>'['+r.map(pretty).join(', ')+']'
function attention(mask=true,first=2){
 const [q,k,v]=projections.map(w=>mm(vectors,w))
 v[0][0]=first
 const scores=mm(q,transpose(k))
 const scaled=scores.map(row=>row.map(n=>n/Math.SQRT2))
 const masked=scaled.map((row,i)=>row.map((n,j)=>mask&&j>i?-Infinity:n))
 const weights=masked.map(softmax),h=mm(weights,v),y=h.map((r,i)=>plus(r,vectors[i]))
 return {q,k,v,scores,scaled,masked,weights,h,y}
}
function distribution(temp,k){
 const [a,b]=attention().y[2],logits=[a,.6*b,.5*a+.2*b]
 const min=[...logits].sort((x,y)=>y-x)[k-1]
 return {logits,probs:softmax(logits.map(x=>x>=min?x/temp:-Infinity))}
}
const mat=(m,r=-1,c=-1,pick=false)=>'<div class="matrix" style="--cols:'+m[0].length+'">'+m.map((row,i)=>row.map((val,j)=>{
 const cls=(r===-1||i===r)&&(c===-1||j===c)?'hot':''
 return pick?'<button aria-label="第 '+(i+1)+' 行第 '+(j+1)+' 列" class="'+cls+'" data-cell="'+(2*i+j)+'">'+val+'</button>':'<span class="'+cls+'">'+pretty(val)+'</span>'
}).join('')).join('')+'</div>'
const graphLabel=(x,y,label,fill=ink)=>'<text x="'+x+'" y="'+y+'" fill="'+fill+'" stroke="none" font-size="14">'+label+'</text>'
function vectorPlot([x,y]){
 let grid=''
 for(let k=0;k<=10;k++)grid+=path('M'+(100+30*k)+' 10v300M100 '+(10+k*30)+'h300')
 grid='<g stroke="#ded9ef" stroke-width="1">'+grid+'</g>'+path('M95 160H406M250 5V315')
 const arrow=(a,b,color)=>group('translate(250 160) rotate('+(-Math.atan2(b,a)*180/Math.PI)+')','<path stroke="'+color+'" stroke-width="4" d="M0 0h'+30*Math.hypot(a,b)+'l-9 -5m9 5-9 5"/>')
 const d=2*x+y, length=Math.hypot(x,y),cos=length?d/(Math.sqrt(5)*length):null
 return svg(grid+graphLabel(410,165,'x')+graphLabel(260,13,'y')+graphLabel(281,177,'1')+graphLabel(235,133,'1')+arrow(2,1,'#7045d9')+(length?arrow(x,y,'#098675'):'')+circle(250,160,3,ink),'0 0 500 322',1.5)+
 '<div class="calc">a · b = 2 × ('+x+') + 1 × ('+y+') = '+d+'<br>‖b‖ = '+pretty(length)+'　'+(length?'余弦 ≈ '+pretty(cos)+'　夹角 ≈ '+fixed(Math.acos(Math.max(-1,Math.min(1,cos)))*180/Math.PI,1)+'°':'零向量没有方向，余弦未定义')+'</div>'
}
function matrixPlot([entry,index]){
 const i=Math.floor(index/2),j=index%2,w=[[1,0],[entry,1]],y=mm(vectors,w)
 return '<div class="matrow">'+mat(vectors,i)+' × '+mat(w,-1,j)+' = '+mat(y,i,j,true)+'</div><div class="calc">Y 的第 '+(i+1)+' 行第 '+(j+1)+' 列<br>'+vectors[i][0]+' × '+w[0][j]+' + '+vectors[i][1]+' × ('+w[1][j]+') = '+y[i][j]+'</div>'
}
function gradientPlot([w0,rate]){
 const w=w0/10,lr=rate/1000,g=4*(2*w-6),next=w-lr*g,L=t=>(2*t-6)**2
 const range=Math.max(3.4,Math.abs(next-3)*1.1),px=t=>240+195*(t-3)/range,py=t=>196-160*((t-3)/range)**2
 const plot=path('M30 196H453M240 196V20')+path('M45 36Q240 356 435 36')+'<path stroke="#8556de" stroke-dasharray="5 3" d="M'+px(w)+' '+py(w)+'L'+px(next)+' '+py(next)+'"/>'+circle(px(w),py(w),9,yellow)+circle(px(next),py(next),6,vio)+graphLabel(250,25,'L')+graphLabel(455,200,'w')+graphLabel(216,218,'w = 3')
 return svg(plot,'0 0 480 230',1.7)+'<div class="calc">误差 '+pretty(2*w-6)+'　梯度 '+pretty(g)+'　新 w = '+pretty(next)+'<br>损失 '+fixed(L(w),6)+' → '+fixed(L(next),6)+'　'+(Math.abs(L(w)-L(next))<1e-8?'不变':L(w)>L(next)?'下降':'上升')+'</div>'
}
function probPlot([z,t]){
 const logits=[z/10,1,0],p=softmax(logits)
 return bars(['第一项','第二项','第三项'],p)+'<div class="calc">分数 '+vector(logits)+'<br>目标概率 '+pretty(p[t])+'　交叉熵 '+pretty(-Math.log(p[t]))+'</div>'
}
function qkvPlot([i,kind]){
 const w=projections[kind],out=mm(vectors,w)
 return '<div class="matrow">'+mat(vectors,i)+' × '+mat(w)+' = '+mat(out,i)+'</div><div class="calc">'+words[i]+' 的 '+['Q','K','V'][kind]+' = '+vector(out[i])+'<br>'+transpose(w).map((col,j)=>'分量 '+(j+1)+'　'+vectors[i][0]+' × '+col[0]+' + '+vectors[i][1]+' × '+col[1]+' = '+out[i][j]).join('<br>')+'</div>'
}
function attentionPlot([i,mask,stage]){
 const model=attention(mask),m=[model.scores,model.scaled,model.masked,model.weights][stage]
 return '<div class="heat"><b>Q ＼ K</b>'+words.map(s=>'<b>'+s+'</b>').join('')+m.map((row,r)=>'<b class="'+(r===i?'hot':'')+'">'+words[r]+'</b>'+row.map(x=>{
 const alpha=Math.max(.04,Math.min(1,x/[3,2.13,2.13,1][stage]))
 return '<span style="background:rgba(96,57,204,'+alpha+');color:'+(alpha>.58?'white':'#302540')+'">'+pretty(x)+'</span>'
 }).join('')).join('')+'</div><div class="calc">“'+words[i]+'”　'+['点积','缩放','掩码后分数','注意力权重'][stage]+' '+vector(m[i])+'<br>最终权重和 = '+pretty(model.weights[i].reduce((a,b)=>a+b))+'　'+(mask?'仅可见当前位置和前文':'所有位置可见')+'</div>'
}
function valuePlot([i,res,first]){
 const {weights,v,h,y}=attention(true,first)
 return '<div class="matrow">'+mat([weights[i]])+' × '+mat(v)+' = '+mat([h[i]])+'</div><div class="calc">'+weights[i].map((p,j)=>pretty(p)+' × '+vector(v[j])).join(' + ')+'<br>汇总 '+vector(h[i])+(res?' + 原输入 '+vector(vectors[i])+' = '+vector(y[i]):'　关闭残差')+'</div>'
}
function samplePlot([t,k,point]){
 const {logits,probs}=distribution(t/10,k),names=['基础','原理','应用']
 let sum=0,chosen=probs.findIndex(p=>(sum+=p)>point/100)
 const band='<div class="band">'+probs.map((p,i)=>'<span style="background:'+['#6b45dd','#158479','#cb6b2d'][i]+';width:'+(p*100)+'%"></span>').join('')+'<b style="left:'+point+'%"></b></div>'
 return bars(names,probs)+band+'<div class="calc">分数 '+vector(logits)+'　抽样点 '+point/100+'<br>我 学 AI　→　<strong>'+names[chosen]+'</strong></div>'
}
const deepLabs=[
 [[['b 的横坐标',1,-5,5,1],['b 的纵坐标',3,-5,5,1]],vectorPlot],
 [[['W 左下角',1,-3,4,1],['输出位置',4,['一行一列','一行二列','二行一列','二行二列','三行一列','三行二列']]],matrixPlot],
 [[['起点 w',10,0,60,1,10],['学习率',100,0,400,5,1000]],gradientPlot],
 [[['第一项分数',20,-40,60,1,10],['正确目标',1,['第一项','第二项','第三项']]],probPlot],
 [[['输入位置',1,words],['投影矩阵',1,['查询 Q','键 K','值 V']]],qkvPlot],
 [[['查询行',1,words],['因果掩码',1,['关闭','开启']],['计算步骤',3,['1 · 点积','2 · 缩放','3 · 掩码','4 · 权重']]],attentionPlot],
 [[['查询行',1,words],['残差',1,['关闭','开启']],['首个值的第一维',2,0,8,1]],valuePlot],
 [[['温度',10,1,30,1,10],['Top-K',3,1,3,1],['抽样点',35,0,99,1,100]],samplePlot]
]
