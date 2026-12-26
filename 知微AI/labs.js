// 每个实验提供初始值、控制项、预测问题与纯计算函数。绘图来自当前参数。
const fixed=(x,n=2)=>Number(x.toFixed(n))
function pct(x){
 if(!Number.isFinite(x))return '无定义'
 const rounded=fixed(x*100,1)
 if(x>0&&rounded===0)return '＜0.05%'
 if(x<1&&rounded===100)return '＞99.95%'
 return rounded+'%'
}
const bars=(labels,values,c='#8160ed')=>values.map((x,i)=>`<div class="bar"><b>${labels[i]}</b><div><span style="width:${Number.isFinite(x)?Math.min(100,Math.max(0,x*100)):0}%;background:${c}"></span></div><strong>${pct(x)}</strong></div>`).join('')
const softmax=arr=>{const m=Math.max(...arr),ex=arr.map(x=>Math.exp(x-m)),sum=ex.reduce((a,b)=>a+b);return ex.map(e=>e/sum)}
// 对照图与原实验共用一次计算。每项依次是名称、数值或文字、可选单位。
const result=(visual,summary,why,metrics,detail='')=>({visual,summary,why,metrics,detail})
function rankText(question,docs){
 const grams=str=>new Set(Array.from({length:str.length-1},(_,i)=>str.slice(i,i+2)))
 const a=grams(question)
 return docs.map((doc,i)=>{const b=grams(doc),hit=[...a].filter(x=>b.has(x));return {doc,id:i+1,hit,querySize:a.size,docSize:b.size,score:a.size&&b.size?hit.length/Math.sqrt(a.size*b.size):0}}).sort((x,y)=>y.score-x.score)
}
const docs=['课程答疑时间为每周三下午三点。','作业提交截止时间为周五十八点前。','课程录像在课后两天内发布。','答疑地点在教学楼二楼。','周五开放实验室，需提前一天预约。','课程作业每人可以提交两次。','实验报告需要包含一张图。','报名截止时间为九月一日。']
const queries=['课程答疑时间和答疑地点是什么？','作业提交截止时间是什么时候？','课程作业能交几次？','课程现在还有几个名额？','课程教材多少钱？','答疑地点','在哪里提问']
const labs=[
{
 prompt:'把提醒阈值从 0.50 提高到 0.75，哪几条提醒会消失？还会漏掉谁？',
 task:'选一个误报不超过 1 条、同时尽量少漏报的阈值。记录你做出的取舍。',
 controls:[['提醒阈值',50,0,100,1,100]],
 run([t]){
 let tp=0,fp=0,fn=0,tn=0
 let visual=[90,82,73,64,56,43,32,15].map((s,i)=>{
 let real=[0,1,3,5].includes(i),send=s>=t
 let label=send?(real?(tp++,'命中'):(fp++,'误报')):(real?(fn++,'漏报'):(tn++,'正确忽略'))
 return `<div class="sample ${real===send?'good':'bad'}"><strong>${'ABCDEFGH'[i]} · ${(s/100).toFixed(2)}</strong><small>实际${real?'求助':'无需求'}</small><b>${label}</b></div>`
 }).join('')
 return result('<div class="samples">'+visual+'</div>'+bars(['精确率','召回率'],[tp/(tp+fp),tp/(tp+fn)]),'阈值 '+(t/100).toFixed(2)+'　命中 '+tp+' · 误报 '+fp+' · 漏报 '+fn+' · 正确忽略 '+tn,'分数达到阈值就提醒。'+(tp+fp?'共提醒 '+(tp+fp)+' 条，其中 '+tp+' 条真求助。4 条真求助中找到了 '+tp+' 条。':'没有发出提醒，精确率的分母为 0。'),
   [['命中',tp,'条'],['误报',fp,'条'],['漏报',fn,'条'],['精确率',tp+fp?fixed(100*tp/(tp+fp),1):'无定义','%'],['召回率',100*tp/(tp+fn),'%']])
 }},
{
 prompt:'固定起点 w = 1。学习率 0.10 和 0.45，哪个会更快接近最低点？',
 task:'比较两种学习率下的损失轨迹。试着找到一步就到达最低点的学习率。',
 controls:[['学习率 η',10,1,50,1,100],['更新次数',1,0,8,1]],
 run([rate,steps]){
 let w=1,arr=[w]
 for(let i=0;i<steps;i++){w-=rate/100*5*(w-3);arr.push(w)}
 // 避免把接近最低点的结果误写为精确到达。
 const showW=v=>v!==3&&fixed(v,5)===3?'3 '+(v<3?'−':'+')+' '+Math.abs(v-3).toExponential(3):fixed(v,5)
 const magnitude=v=>v>0&&v<.0001?Number(v.toPrecision(5)):fixed(v,6)
 const why=!steps?'还没有更新。把更新次数调到 1，比较第一步前后的损失。':
   rate===20?'第一步恰好到达最低点，此后梯度为 0。':
   rate===40?'权重在 1 和 5 之间往返，损失始终为 10。':
   rate>40?'每一步都越过最低点，距离越来越远，损失增大。':
   rate>20?'每一步都越过最低点，但距离逐步缩小，损失下降。':'从左侧逐步靠近最低点，损失下降。'
 const loss=w=>2.5*(w-3)**2,span=Math.max(2.5,...arr.map(t=>Math.abs(t-3)*1.1)),x=w=>245+(w-3)/span*210,y=w=>191-160*((w-3)/span)**2
 const plot=path('M35 191H455M245 191V22')+path('M35 31Q245 351 455 31')+arr.map((a,i)=>(i?'<path stroke="#9374ed" stroke-dasharray="4 3" d="M'+x(arr[i-1])+' '+y(arr[i-1])+'L'+x(a)+' '+y(a)+'"/>':'')+circle(x(a),y(a),i===steps?7:4,i===steps?yellow:vio)).join('')+'<g stroke="none" fill="#332854" font-size="14"><text x="254" y="23">损失 L</text><text x="215" y="215">w = 3</text><text x="430" y="215">w →</text></g>'
 return result('<div class="plot">'+svg(plot,'0 0 490 225',1.6)+'</div><div class="math">'+arr.map(showW).join(' → ')+'</div>','w = '+showW(w)+'　损失 = '+magnitude(loss(w)),'黄色为当前点。L = 2.5(w − 3)²，每一步将误差乘以 '+fixed(1-rate/100*5)+'。'+why,
   [['距最低点的横向距离',magnitude(Math.abs(w-3))],['平方损失',magnitude(loss(w))]])
 }},
{
 prompt:'K = 1 会记住每个训练点。把 K 提高到 5，新的样本会更容易分对吗？',
 task:'实心点用于训练，空心点用于验证，颜色为真实类别。找出验证集准确率较高的 K，观察两个孤立点附近的变化。',
 controls:[['邻居数 K',1,1,15,2]],
 run([k]){
 const train=[[2,2,0],[3,5,0],[4,8,0],[5,3,0],[6,6,0],[7,1,0],[8,8,0],[4,4,1],[12,2,1],[13,6,1],[15,3,1],[16,8,1],[17,4,1],[18,7,1],[19,2,1],[16,4,0]]
 const valid=[[4,4.5,0],[3.8,3.8,0],[6,2,0],[8,6,0],[16,4.5,1],[15.7,4,1],[12,4,1],[17,6,1]]
 const nearest=([x,y])=>train.map(([a,b,c],j)=>[(a-x)**2+(b-y)**2,c,j]).sort((a,b)=>a[0]-b[0]).slice(0,k)
 const oranges=group=>group.filter(e=>e[1]).length
 const predict=point=>oranges(nearest(point))>k/2?1:0
 const names=['紫','橙']
 const detail=valid.map((point,j)=>{
   const group=nearest(point),votes=oranges(group),choice=Number(votes>k/2)
   const rows=group.map(([d,c,n])=>[n+1,train[n].slice(0,2).join(', '),names[c],fixed(Math.sqrt(d),3)])
   return '<details class="knn-votes"><summary>验证点 '+(j+1)+' ('+point.slice(0,2).join(', ')+') · '+(choice===point[2]?'正确':'错误')+'</summary>'+
     '<p>紫 '+(k-votes)+' 票，橙 '+votes+' 票。预测为'+names[choice]+'，真实为'+names[point[2]]+'。</p>'+
     compactTable(['训练点','坐标','类别','距离'],rows)+'</details>'
 }).join('')
 let field=''
 for(let x=0;x<40;x++)for(let y=0;y<20;y++)field+=box(x*12,y*12,12.4,12.4,predict([x/2+.25,y/2+.25])?'#ffe3cb':'#e1dbfc',0)
 const dots=(arr,hollow)=>arr.map(([x,y,c])=>'<circle cx="'+x*24+'" cy="'+y*24+'" r="'+(hollow?5:7)+'" fill="'+(hollow?'white':c?'#f79342':vio)+'" stroke="'+(c?'#b54b0e':'#4b31b5')+'" stroke-width="2.7"/>').join('')
 const acc=a=>a.filter(pt=>predict(pt)===pt[2]).length/a.length
 const trainAcc=acc(train),validAcc=acc(valid)
 return result('<div class="plot">'+svg('<g stroke="none">'+field+'</g>'+dots(train,false)+dots(valid,true),'0 0 480 240')+'</div>','K = '+k+'　训练 '+pct(trainAcc)+' · 验证 '+pct(validAcc),'底色是模型预测的区域。紫色与橙色表示两类。训练评分包含样本自身，验证点不参与投票。距离相同按数据顺序取邻居。',
   [['训练准确率',trainAcc*100,'%'],['验证准确率',validAcc*100,'%']],
   '<h4>逐点核对投票</h4><p class="hint">先看验证点 1。它和训练点 (4, 4) 横坐标相同，纵坐标相差 0.5。试试把 K 从 1 调到 5，再看哪一类占多数。按原始距离排序，显示至多三位小数。</p>'+detail)
 }},
{
 prompt:'两个开关都关闭时，移除 ReLU 为什么会让模型判错？',
 task:'观察学习系数 a 的变化。切换激活方式，看看哪一行的分类发生改变。',
 controls:[['激活方式',0,['ReLU','无激活']],['训练步数',3,0,10,1],['观察输入',3,['00','01','10','11']]],
 run([linear,steps,input]){
 const f=z=>linear?z:Math.max(0,z)
 let a=-1
 for(let i=0;i<steps;i++)a-=.25*2*(2+a)
 let correct=0
 const rows=['00','01','10','11'].map((s,i)=>{let sum=+s[0]+ +s[1],h1=f(sum),h2=f(sum-1),out=h1+a*h2,prediction=Number(out>=.5),target=Number(sum===1),ok=prediction===target;if(ok)correct++
 return '<tr class="'+(input===i?'select':'')+'"><td>'+s+'</td><td>'+h1+'</td><td>'+h2+'</td><td>'+fixed(out,4)+'</td><td>'+prediction+' / '+target+' '+(ok?'正确':'错误')+'</td></tr>'}).join('')
 return result('<div class="math">s = x₁ + x₂　→　h₁ = f(s)，h₂ = f(s − 1)　→　y = h₁ + a × h₂</div><table><tr><th>输入</th><th>h₁</th><th>h₂</th><th>输出</th><th>预测 / 目标</th></tr>'+rows+'</table>','系数 a = '+fixed(a,5)+'　正确 '+correct+' / 4','仅用样本 11 的平方损失更新 a，步长 0.25。输出 ≥ 0.5 判为 1。'+(steps===1?'此时 11 的损失从 1 降到 0.25，但输出刚好为 0.5，仍分错。再更新一次试试。':'')+(linear?'去掉激活后，00 的第二个隐藏值变成 −1。':'ReLU 让负值变为 0。'),
   [['四种输入中分对',correct,'种'],['输入 00 的输出',fixed(f(0)+a*f(-1),4)],['输入 11 的输出',fixed(f(2)+a*f(1),4)]])
 }},
{
 prompt:'“学习”后最常出现“数学”。把温度调高，它被抽中的比例会怎样变化？',
 task:'保持随机种子相同，比较 T = 0.5 和 T = 2 的分布。留意理论值与有限次抽样的差别。',
 controls:[['温度 T',10,1,25,1,10],['随机种子',42,1,99,1],['抽样次数',2,['10','50','100','500']]],
 run([temp,seed,which]){
 const count=[10,50,100,500][which],words=['数学','编程','英语'],probs=softmax([6,3,1].map(c=>Math.log(c)/(temp/10)))
 let state=seed,ns=[0,0,0],out=[]
 for(let i=0;i<count;i++){state=(Math.imul(1664525,state)+1013904223)>>>0;let u=state/4294967296;let id=u<probs[0]?0:u<probs[0]+probs[1]?1:2;ns[id]++;if(i<10)out.push(words[id])}
 return result('<h4>理论概率 · 相邻词计数 6 / 3 / 1</h4>'+bars(words,probs)+'<h4>抽样频率</h4>'+bars(words,ns.map(n=>n/count),'#2ba88e')+'<div class="math">'+out.join(' · ')+'</div>','T = '+temp/10+'　'+count+' 次中“数学”出现 '+ns[0]+' 次','每次从同一个前缀“学习”独立抽取一个后继词。上方列出前十次结果。这里只使用相邻词统计。'+(ns.includes(0)?'某个词这次没有被抽到，它的理论概率仍大于零。':''),
   [['“数学”理论概率',fixed(100*probs[0],1),'%'],['“数学”抽样频率',fixed(100*ns[0]/count,1),'%']])
 }},
{
 prompt:'在第二个位置读“学”时，能看到第三个位置的“AI”吗？',
 task:'选中“学”，开关因果掩码，比较未来位置的权重与最终输出。',
 controls:[['查询位置',1,['我','学','AI']],['因果掩码',1,['关闭','开启']]],
 run([q,mask]){
 const vec=[[1,0],[0,1],[1,2]],values=[2,4,8],names=['我','学','AI']
 const scores=vec.map(([x,y],j)=>mask&&j>q?-Infinity:(x*vec[q][0]+y*vec[q][1])/Math.sqrt(2))
 const p=softmax(scores),output=fixed(p.reduce((s,x,i)=>s+x*values[i],0),4)
 return result('<div class="math">Q = ['+vec[q]+']　　K = [1,0]、[0,1]、[1,2]<br>点积 ÷ √2 后应用掩码　→　'+scores.map(x=>isFinite(x)?fixed(x,3):'−∞').join('　')+'</div><h4>Softmax 后的权重</h4>'+bars(names,p)+'<div class="math">'+p.map((a,i)=>fixed(a,3)+' × '+values[i]).join(' + ')+'</div>','“'+names[q]+'” 的加权输出 ≈ '+output,'这里 Q 与 K 共用三组教学向量，V 简化为标量 2、4、8。'+(q===2?'当前已是最后一个位置，没有未来词可排除。开关掩码不会改变这行的权重。':mask?'未来位置被排除，剩下的权重之和仍为 1。':'允许访问所有位置，观察未来信息如何改变结果。'),
   [['“AI”的权重',fixed(p[2]*100,1),'%'],['加权输出',output]])
 }},
{
 prompt:'同一份材料，只要求“给出编号”就能保证回答正确吗？',
 task:'先对照资料评判回答，再展开分析。切换不同提示，比较时间边界和引用。',
 controls:[['提示方式',0,['直接提问','要求引用','限定证据']],['问题',0,['提交时间','是否可补交']]],
 run([mode,id]){
 const asks=['周五晚上七点还能提交吗？','错过截止时间能补交吗？'],instructions=['直接回答。','给出依据编号。','只用材料，保留时间边界并标注来源。材料未说明时写未知。']
 const answers=[['周五当天可以提交。','可以，周五全天都能交。[R1]','不能。周五 18 点前须提交，19 点已经超时。[R1]'],['可以找老师补交。','可以再交一次。[R2]','未知。材料没有说明逾期补交政策。']]
 const why=[['没有核对 18 点的时间条件。','编号存在，但原文没有说全天可交。','时间和结论一致，保留了“前”这一边界。'],['材料没有提供老师可以补收的依据。','提交次数不能证明逾期可以补交。','明确指出了证据缺口。']]
 return result('<div class="math">R1　提交截止时间为周五 18 点前。<br>R2　每人最多提交两次。</div><h4>提示</h4>'+asks[id]+instructions[mode]+'<h4>预写的教学回答</h4><blockquote>'+answers[id][mode]+'</blockquote><details><summary>核对事实与证据</summary>'+why[id][mode]+'</details>',asks[id]+' · '+['直接提问','要求引用','限定证据'][mode],'这是固定案例对照，没有调用在线模型。它用来练习审核回答，不能据此估计不同提示的实际成功率。',
   [['教学回答',answers[id][mode]],['核对结果',why[id][mode]]])
 }},
{
 prompt:'只保留一个检索片段，能同时找到答疑的时间和地点吗？',
 task:'先比较 Top-1 和 Top-3，再改问余位。检索到的文字能否支持最终结论？',
 controls:[['问题',0,queries],['Top-K',1,1,8,1]],
 run([id,k]){
 const matches=rankText(queries[id],docs).slice(0,k).filter(x=>x.score>0)
 const gold=[[1,4],[2],[6],[],[],[4],[4]][id],missing=gold.filter(n=>!matches.some(e=>e.id===n))
 const answer=id===3?'需要查询实时余位，当前无工具连接。':id===4?'教材价格未知，手册中没有依据。':id>=5&&!missing.length?'教学楼二楼 [R4]。':missing.length?'证据不足，缺少 R'+missing.join('、R')+'。':['每周三下午三点 [R1]，教学楼二楼 [R4]。','周五十八点前 [R2]。','每人可以提交两次 [R6]。'][id]
 const hint=id>=5?'假设两种问法都在问答疑地点。R4 写了地点，但“在哪里提问”与 R4 没有共同双字。试着切换两种问法，看看增加 K 能否补救。':''
 const empty='<p class="hint">没有正分候选。检索没有命中，不代表手册没有答案。展开资料核对 R4。</p>'
 return result((matches.length?matches.map(e=>'<div class="match"><b>R'+e.id+' · '+fixed(e.score,3)+'</b> '+e.doc+'<small>双字重合　'+e.hit.join(' / ')+'<br>相似度 = '+e.hit.length+' ÷ √('+e.querySize+' × '+e.docSize+')</small></div>').join(''):empty)+'<details><summary>查阅全部 8 条虚构资料</summary>'+docs.map((d,j)=>'<p>R'+(j+1)+'　'+d+'</p>').join('')+'</details>','示例回答　'+answer,hint+'每次取相邻两个字符，标点也算，重复的只算一次。重合数除以两个集合大小乘积的平方根，得到余弦相似度。只取正分候选，回答由预设证据规则选择。',
   [['正分候选',matches.length,'段'],['命中所需证据',gold.length?(gold.length-missing.length)+' / '+gold.length:'手册无答案'],['示例回答',answer]])
 }}
]
