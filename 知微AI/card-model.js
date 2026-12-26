// 两个输入的逻辑回归。三节课都从同一对零权重开始，不需要联网或随机数。
const CardModel=(()=>{
  const rates=[0.1,0.4,1,2],scales=[0,1,2]
  const defaults=[[0.4,2],[0.4,2,0,8],[0.4,2,0,8,5]]
  const seq=n=>Array.from({length:n+1},(_,i)=>i)
  const fmt=n=>String(+n.toFixed(4))
  const pct=n=>(100*n).toFixed(1)+'%'
  const prob=z=>1/(1+Math.exp(-z))
  function sample(w,v,x,c){
    const z=w*x+v*c,p=prob(z),error=p-(x===1?1:0)
    return {z,p,gw:error*x,gv:error*c,loss:Math.log1p(Math.exp(-x*z))}
  }
  function step(rate,scale){
    const {gw,gv}=sample(0,0,1,scale)
    const w=-rate*gw,v=-rate*gv
    const eps=1e-4
    const checks=[[eps,0],[0,eps]].map(([a,b])=>
      (sample(a,b,1,scale).loss-sample(-a,-b,1,scale).loss)/(2*eps))
    const {z,p,loss}=sample(w,v,1,scale)
    return {w,v,gw,gv,checks,z,p,loss}
  }
  function train(rate,scale,swapped,steps){
    const cards=Array.from({length:8},(_,j)=>{
      const x=j%2? -1:1
      return [x,x*scale*(j<2*swapped?-1:1)]
    })
    let w=0,v=0
    const history=[]
    for(let n=0;n<=steps;n++){
      const batch=cards.map(([x,c])=>sample(w,v,x,c))
      const mean=k=>batch.reduce((sum,row)=>sum+row[k],0)/batch.length
      const gw=mean('gw'),gv=mean('gv')
      history.push({w,v,loss:mean('loss'),gw,gv})
      if(n===steps)break
      w-=rate*gw
      v-=rate*gv
    }
    return history
  }
  function evaluate({w,v},scale,changed){
    const rows=[1,-1].map(x=>{
      const predictions=[1,-1].map(sign=>{
        const {p}=sample(w,v,x,x*sign*scale)
        const meow=p>=0.5
        return {p,meow,correct:meow===(x===1)}
      })
      return {x,predictions,flips:predictions[0].meow!==predictions[1].meow}
    })
    const [original,reverse]=[0,1].map(k=>rows.filter(r=>r.predictions[k].correct).length)
    const flips=rows.filter(r=>r.flips).length
    return {rows,original,reverse,flips,correct:original*(10-changed)+reverse*changed}
  }
  function audit(rate,scale,swapped,steps,changed){
    const weights=train(rate,scale,swapped,steps).at(-1)
    return {...weights,...evaluate(weights,scale,changed)}
  }
  function carried(hash){
    const match=/^#tutorial\/([89])\/lab\/(0\.1|0\.4|1|2)-([012])-([0-4])-([0-9]|1[0-9]|20)$/.exec(hash)
    if(!match)return null
    const values=match.slice(2).map(Number)
    if(match[1]==='9')values.push(5)
    return values
  }
  const replay=(id,values)=>{
    const name=['one_step','train','audit'][id-7]
    return `from card_model import ${name}\nprint(${name}(${values.join(', ')})${id===8?'[-1]':''})`
  }
  const hints=[
    '两个参数为学习率和颜色倍数。输出依次为梯度、差分核对值、新权重、喵的概率和新损失。',
    '依次传入学习率、颜色倍数、训练换色对数和轮数。最后一行是动物权重、颜色权重和平均损失。',
    '最后一个参数是测验换色对数。依次返回原配色答对数、换色答对数、翻转的动物数、二十张测验卡的答对数。'
  ]
  const setup=([rate,k],options)=>options('学习率',0,rates,rate)+
    options('颜色倍数',1,[[0,'0 · 忽略'],[1,'1 · 同尺度'],[2,'2 · 放大']],k)
  const groups=(r,options)=>options('训练换色',2,seq(4).map(x=>[x,x+' / 4 对']),r)
  const badge=(blue,animal)=>`<span class="cm-badge ${blue?'blue':'amber'}">${blue?'蓝':'橙'} · ${animal}</span>`
  const metric=(name,value)=>`<div><small>${name}</small><strong>${value}</strong></div>`
  const equation=text=>`<div class="tt-math">${text}</div>`
  function first(values,options){
    const [rate,k]=values
    const {w,v,gw,gv,p,z,loss,checks}=step(rate,k)
    const row=(name,input,g,next)=>`<div><b>${name}</b><span>${input}</span><span>${fmt(g)}</span><strong>${fmt(next)}</strong><span>${fmt(input*next)}</span></div>`
    return `<div class="tt-fields">${setup(values,options)}</div>
      <div class="cm-ribbon">${badge(true,'猫')}<span>目标 · 喵</span><b>从零更新一次</b></div>
      <div class="cm-grid">
        <div><b>线索</b><b>输入</b><b>梯度</b><b>新权重</b><b>贡献</b></div>
        ${row('动物',1,gw,w)}${row('颜色',k,gv,v)}
      </div>
      <div class="cm-meter"><span>更新前</span><i><em style="width:50%"></em></i><b>50.0%</b></div>
      <div class="cm-meter after"><span>更新后</span><i><em style="width:${pct(p)}"></em></i><b>${pct(p)}</b></div>
      ${equation(`“喵”的新分数 = ${fmt(w)} × 1 + ${fmt(v)} × ${k} = ${fmt(z)}\n“喵”的概率 = 1 ÷ (1 + exp(−${fmt(z)})) ≈ ${fmt(p)}\n自然对数损失　0.6931 → ${fmt(loss)}`)}
      <details><summary>用两次试算核对每个梯度</summary>
        <p>从零出发，只把一个权重分别调到 +0.0001 和 −0.0001。用两次损失的差除以 0.0002，检查方向和大小。</p>
        ${['动物','颜色'].map((label,i)=>{
          const a=i?0:0.0001,b=i?0.0001:0
          return `<p>${label}　(${sample(a,b,1,k).loss.toFixed(8)} − ${sample(-a,-b,1,k).loss.toFixed(8)}) ÷ 0.0002 ≈ ${fmt(checks[i])}</p>`
        }).join('')}</details>
      <a class="tt-more" href="#tutorial/8/lab/${rate}-${k}-0-1">保留学习率和颜色倍数，换八张卡训练 →</a>`
  }
  function chart(history){
    const end=history.length-1
    const top=Math.max(0.8,...history.map(s=>s.loss))*1.05
    const x=i=>42+408*i/Math.max(1,end),y=v=>144-124*v/top
    return `<svg class="cm-curve" viewBox="0 0 480 176" role="img" aria-label="平均训练损失从 ${fmt(history[0].loss)} 变为 ${fmt(history[end].loss)}，共 ${end} 轮">
      ${[0,top/2,top].map(t=>`<path d="M42 ${y(t)}H450" stroke="#d9e5e4" stroke-dasharray="4 4"/><text x="34" text-anchor="end" y="${y(t)+5}">${t.toFixed(2)}</text>`).join('')}
      <polyline points="${history.map((s,i)=>x(i)+','+y(s.loss)).join(' ')}" fill="none" stroke="#12695e" stroke-width="3" stroke-linejoin="round"/>
      ${history.map((s,i)=>`<circle cx="${x(i)}" cy="${y(s.loss)}" r="${i===end?5:3.2}" fill="${i===end?'#bb501f':'#12695e'}"><title>第 ${i} 轮 · ${fmt(s.loss)}</title></circle>`).join('')}
      ${[...new Set([0,Math.floor(end/2),end])].map(i=>`<text text-anchor="middle" x="${x(i)}" y="166">${i} 轮</text>`).join('')}
    </svg>`
  }
  function ledger(history){
    const rows=history.map(({w,v,loss},i)=>{
      const delta=i?v-history[i-1].v:0
      const change=i?(delta>0?'+':'')+delta.toFixed(5):'—'
      return `<tr><th scope="row">${i}</th><td>${fmt(w)}</td><td>${fmt(v)}</td>
        <td class="${delta<0?'down':''}">${change}</td><td>${fmt(loss)}</td></tr>`
    })
    return `<details class="cm-record"><summary>逐轮明细 · 权重和平均损失</summary>
      <small>变化量 = 本轮 v − 上轮 v。负值用棕色标出。各列分别舍入。</small>
      <table><thead><tr><th scope="col">轮</th><th scope="col">动物 w</th><th scope="col">颜色 v</th><th scope="col">v 变化量</th><th scope="col">损失</th></tr></thead>
      <tbody>${rows.join('')}</tbody></table></details>`
  }
  function second(values,options){
    const [rate,k,r,n]=values
    const history=train(...values),now=history.at(-1)
    const {w,v,loss}=now
    const last=history.at(-2)
    const progress=(name,weight,g)=>`${name}　${fmt(weight)} − ${rate} × (${fmt(g)}) ≈ ${fmt(weight-rate*g)}`
    return `<div class="tt-fields">${setup(values,options)}${groups(r,options)}</div>
      <div class="cm-cards">${[0,1,2,3].map(i=>`<div>${badge(i>=r,'猫')}${badge(i<r,'狗')}</div>`).join('')}</div>
      <div class="cm-controls">${options('已训练',3,seq(20).map(x=>[x,x+' 轮']),n)}
        ${[[-1,'退一轮'],[1,'训练一轮'],[5,'加 5 轮']].map(([d,title])=>`<button class="btn" data-cm-add="${d}" ${n+d<0||n+d>20?'disabled':''}>${title}</button>`).join('')}</div>
      <div class="cm-metrics">${metric('动物权重 w',fmt(w))}${metric('颜色权重 v',fmt(v))}${metric('平均损失',fmt(loss))}</div>
      <div class="tt-caption">平均训练损失 · 第 0 至第 ${n} 轮</div>${chart(history)}${ledger(history)}
      ${equation(last?`第 ${n} 轮 · 先平均八个梯度，再更新\n${progress('w',last.w,last.gw)}\n${progress('v',last.v,last.gv)}`:'尚未更新。每张卡的两种答案各有 50% 的概率。')}
      <small>每次更改设置都会从零按新条件重算到选定轮数。数值显示到小数点后四位，计算使用未舍入的值。</small>
      <a class="tt-more" href="#tutorial/9/lab/${values.join('-')}">带着本轮模型做换色测试 →</a>`
  }
  function third(values,options){
    const [rate,k,r,n,changed]=values
    const {rows,w,v,original,reverse,flips,correct}=audit(...values)
    const control=audit(rate,k,2,n,changed)
    const tile=(x,{p,meow,correct},j)=>`<div class="cm-answer ${correct?'hit':'miss'}">
      ${badge((x===1)===(j===0),x===1?'猫':'狗')}
      <strong>${meow?'喵':'汪'} · ${correct?'对':'错'}</strong>
      <small>喵 ${pct(p)}</small></div>`
    const interpret=n===0?'权重全为零，遇到平局统一猜“喵”。翻转少也可能只是一直答同一个字。':
      flips===2?'两种动物都随贴纸改变答案。分开看两组成绩，能找到哪种配色更容易答错。':
      flips===1?'有一种动物换色后改了答案。留意分数为零时，模型按约定猜“喵”。':
      k*v===0?'颜色项对分数没有贡献。检查上面的四张卡，确认两种动物都能答对。':
      '答案没有翻转，但“喵”的概率仍可能改变。还要比较换色前后的分数。'
    return `<div class="tt-fields">${setup(values,options)}${groups(r,options)}${options('训练轮数',3,seq(20),n)}</div>
      <div class="cm-ribbon"><span>固定权重　w = ${fmt(w)}，v = ${fmt(v)}</span></div>
      <div class="cm-tests"><b>原配色</b><b>交换贴纸</b>
      ${rows.map(({x,predictions})=>predictions.map((a,j)=>tile(x,a,j)).join('')).join('')}</div>
      <div class="cm-metrics">${metric('原配色答对',original+' / 2')}${metric('换色答对',reverse+' / 2')}${metric('答案翻转',flips+' / 2')}</div>
      <p>${interpret}</p>
      <div class="tt-fields">${options('只改测验组成 · 每对一猫一狗',4,seq(10).map(i=>[i,'原配色 '+(10-i)+' 对　换色 '+i+' 对']),changed)}</div>
      ${equation(`答对 ${10-changed} × ${original} + ${changed} × ${reverse} = ${correct} 张\n本轮模型　${correct}/20（${5*correct}%）\n对照模型　${control.correct}/20（${5*control.correct}%）`)}
      <small>对照模型固定用两对原配色和两对换色卡重新训练。学习率、颜色倍数、轮数和测验组成相同。十对卡只用于模拟配色比例。</small>
      <a class="tt-more" href="#tutorial/8/lab/${values.slice(0,4).join('-')}">用当前训练设置回看损失曲线 →</a>`
  }
  function draw(id,values,options){
    return `<div class="cm-board">${[first,second,third][id-7](values,options)}</div>`
  }
  return {defaults,hints,step,train,audit,carried,replay,draw}
})()
