// 计算与渲染分开。相同输入的输出与 tutorials/ 中的 Python 示例交叉核对。
const TutorialLabs=(()=>{
  const labels=[0,0,0,1,0,1,1,1]
  function group(items){
    const p=items.reduce((a,b)=>a+b,0)/items.length
    return {items,gini:2*p*(1-p),vote:Number(p>0.5)}
  }
  function tree(split,minLeaf){
    const parent=group(labels).gini
    const divide=i=>[group(labels.slice(0,i)),group(labels.slice(i))]
    const gains=labels.slice(1).map((_,j)=>{
      const pair=divide(j+1)
      if(pair.some(g=>g.items.length<minLeaf))return null
      return parent-pair.reduce((sum,g)=>sum+g.items.length*g.gini,0)/labels.length
    })
    const groups=divide(split),mistakes=[]
    labels.forEach((y,j)=>{if(groups[Number(j>=split)].vote!==y)mistakes.push(j+1)})
    return {parent,gains,groups,mistakes}
  }
  const grid=(n,fn)=>Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>fn(i,j)))
  function convolution(horizontal,reverse,stride,pad){
    const size=5+2*pad
    const image=grid(size,(i,j)=>{
      if(Math.min(i,j)<pad||Math.max(i,j)>=size-pad)return 0
      return Number(((horizontal?i:j)>=2+pad)!==!!reverse)
    })
    const sample=(y,x)=>grid(3,(i,j)=>image[y*stride+i][x*stride+j])
    const output=grid(Math.floor((size-3)/stride)+1,(y,x)=>
      sample(y,x).reduce((sum,row)=>sum+row[2]-row[0],0))
    return {image,output,sample}
  }
  const keys=[[1,0],[0,1],[2,0]]
  function rope(m,n,step,key){
    function rotate([x,y],degrees){
      const a=degrees*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
      return [x*c-y*s,x*s+y*c]
    }
    const q=rotate([1,0],m*step),k=rotate(keys[key],n*step)
    return {q,k,dot:q[0]*k[0]+q[1]*k[1]}
  }
  const docs=[
    ['R1','摄影 周六 集合 说明 另行通知',{}],
    ['R2','摄影 周六 09:00',{时间:'09:00'}],
    ['R3','摄影 周六 九点',{时间:'09:00'}],
    ['R4','摄影 集合 东楼',{地点:'东楼'}],
    ['R5','绘画 周六 集合 西楼',{地点:'西楼'}]
  ].map(([id,body,facts])=>{
    const words=body.split(' ')
    const hit=['摄影','周六','集合'].filter(word=>words.includes(word)).length
    return {id,body,facts,hit,match:words.includes('摄影')}
  }).sort((a,b)=>b.hit-a.hit||a.id.localeCompare(b.id))
  function rerank(depth,limit,mode){
    const pool=docs.slice(0,depth),selected=[],evidence={}
    const priority=d=>{
      if(mode===0)return d.hit
      if(!d.match)return -1
      return Object.keys(d.facts).filter(field=>mode===1||!evidence[field]).length
    }
    while(pool.length&&selected.length<limit){
      const best=pool.reduce((a,b)=>priority(b)>priority(a)?b:a)
      if(mode&&priority(best)<=0)break
      selected.push(best.id)
      pool.splice(pool.indexOf(best),1)
      if(best.match)for(const [field,value] of Object.entries(best.facts)){
        evidence[field]??=[value,best.id]
      }
    }
    return {selected,evidence}
  }

  const fmt=n=>String(+n.toFixed(4))
  const options=(name,id,values,current)=>`<label>${name}
    <select data-tt-field="${id}">${values.map(x=>{
      const [value,label]=Array.isArray(x)?x:[x,x]
      return `<option value="${value}" ${value===current?'selected':''}>${label}</option>`
    }).join('')}</select></label>`
  const range=(start,end)=>Array.from({length:end-start+1},(_,i)=>start+i)
  const math=s=>`<div class="tt-math">${s}</div>`
  function plotTree([split,minLeaf]){
    const {parent,gains,groups,mistakes}=tree(split,minLeaf)
    const best=Math.max(...gains),chosen=gains[split-1]
    const chart=gains.map((v,j)=>`<button data-tt-split="${j+1}" aria-pressed="${split===j+1}" aria-label="分界线 ${j+1.5}，${v===null?'样本不足':'下降 '+fmt(v)}">
      <span>${v===null?'—':fmt(v)}</span><i style="height:${v===null?1:Math.round(v*270)}px"></i><b>${j+1.5}</b></button>`).join('')
    return `<div class="tt-fields">${options('每叶最少样本数',1,range(1,4),minLeaf)}
      <span>可用的最佳切分　${gains.flatMap((v,j)=>v!==null&&Math.abs(v-best)<1e-8?[j+1.5]:[]).join('、')}</span></div>
      <div class="tt-caption">点选分界线 · 柱高表示基尼不纯度下降量</div>
      <div class="tt-bars">${chart}</div>
      <div class="tt-pair">${groups.map(({items,gini,vote},i)=>`<div><b>${i?'右组 ＞':'左组 ≤'} ${split+.5}</b>
        <div>${items.join('　')}</div>${items.length} 篇 · G = ${fmt(gini)} · 预测 ${vote}</div>`).join('')}</div>
      ${chosen===null?math('这条分界线不能用。至少一组不足 '+minLeaf+' 篇，以上显示试分结果。'):
      math(`下降量 = ${parent} − (${groups.map(g=>g.items.length+'/8 × '+fmt(g.gini)).join(' + ')}) ≈ ${fmt(chosen)}\n按多数投票，错在第 ${mistakes.join('、')} 篇。`)}`
  }
  function plotCNN([horizontal,reverse,stride,pad,y,x]){
    const {image,output,sample}=convolution(horizontal,reverse,stride,pad)
    const side=output.length
    const matrix=(m,render)=>`<div class="tt-matrix" style="--cols:${m.length}">${m.map((r,i)=>r.map((v,j)=>render(v,i,j)).join('')).join('')}</div>`
    const input=matrix(image,(v,i,j)=>{
      const active=[i-y*stride,j-x*stride].every(d=>d>=0&&d<=2)
      const border=pad&&(Math.min(i,j)===0||Math.max(i,j)===6)
      return `<span class="pixel-${v} ${active?'in-window':''} ${border?'padded':''}">${v}</span>`
    })
    const result=matrix(output,(v,i,j)=>`<button data-tt-cell="${i},${j}" aria-pressed="${i===y&&j===x}" aria-label="第 ${i+1} 行第 ${j+1} 列，值 ${v}">${v}</button>`)
    return `<div class="tt-fields">${options('边缘',0,[[0,'竖向'],[1,'横向']],horizontal)}
      ${options('亮度',1,[[0,'原图'],[1,'交换黑白']],reverse)}${options('步幅',2,[1,2],stride)}${options('每边补零',3,[0,1],pad)}</div>
      <div class="tt-grids"><div>输入 · 绿色框内参与计算${input}</div><div>点选输出 · ${side} × ${side}${result}</div></div>
      ${math(`输出第 ${y+1} 行第 ${x+1} 列　·　逐行乘以 [−1, 0, 1]\n`+sample(y,x).map(([a,b,c])=>`${a} × (−1) + ${b} × 0 + ${c} × 1 = ${c-a}`).join('\n')+`\n三行相加 = ${output[y][x]}`)}`
  }
  function plotRope([m,n,step,key]){
    const {q,k,dot}=rope(m,n,step,key)
    const vec=v=>'('+v.map(fmt).join(', ')+')'
    const arrow=([x,y],color,width)=>`<g transform="rotate(${-Math.atan2(y,x)*180/Math.PI})" fill="${color}">
      <path stroke="${color}" stroke-width="${width}" d="M0 0 H${Math.hypot(x,y)*50-4}"/>
      <path transform="translate(${Math.hypot(x,y)*50})" d="M0 0L-9 -5V5Z"/></g>`
    return `<div class="tt-fields">${options('查询位置 m',0,range(0,12),m)}${options('候选位置 n',1,range(0,12),n)}
      ${options('每步转角',2,[15,30,45,90].map(a=>[a,a+'°']),step)}
      ${options('初始 K',3,keys.map((v,i)=>[i,vec(v)]),key)}
      <button class="btn" data-tt-shift ${Math.max(m,n)===12?'disabled':''}>同时后移一格</button></div>
      <div class="tt-vector"><svg viewBox="-115 -115 230 230" role="img" aria-label="旋转后 Q 和 K 的方向与长度">
        <g fill="none" stroke="#c6cbd4"><circle r="100" stroke-dasharray="3 3"/><circle r="50"/><path d="M-110 0H110M0 -110V110"/></g>
        ${arrow(k,'#168171',6)}${arrow(q,'#6345c7',3)}<circle r="3" fill="#363154"/></svg>
        <div><b style="color:#6345c7">Q 转 ${m*step}°</b>　${vec(q)}<br><b style="color:#126d60">K 转 ${n*step}°</b>　${vec(k)}
        <br>位置差 n − m = ${n-m}<br>相对转角 ${(n-m)*step}°<br><strong>点积 ≈ ${fmt(dot)}</strong></div></div>
      ${math(`${vec(q)} · ${vec(k)} ≈ ${fmt(dot)}\n内圈半径 1，外圈半径 2。两支箭头同向时会重叠。`)}`
  }
  function plotRank([depth,limit,mode]){
    const {selected,evidence}=rerank(depth,limit,mode)
    const source=field=>evidence[field]?evidence[field][0]+'〔'+evidence[field][1]+'〕':'未确认'
    return `<div class="tt-fields">${options('取回条数',0,range(1,5),depth)}${options('保留上限',1,range(1,5),limit)}
      ${options('选择方法',2,[[0,'照检索顺序'],[1,'逐条数有效字段'],[2,'每轮只数新增字段']],mode)}</div>
      <div class="tt-caption">摄影课周六几点、在哪里集合？</div>
      ${docs.map(({id,body,hit,match},i)=>{
        const order=selected.indexOf(id)
        const flag=i>=depth?'未取回':order>=0?'第 '+(order+1)+' 张':!match?'其他课程':'未选中'
        return `<div class="tt-doc ${order>=0?'tt-picked':''}"><b>${id}</b><span>${body}</span>${hit} 分<small>${flag}</small></div>`
      }).join('')}
      ${math(`已选 ${selected.join('、')||'无'}　·　字段覆盖 ${Object.keys(evidence).length}/2\n时间　${source('时间')}\n地点　${source('地点')}`)}
      <small>分数表示检索词命中数。依据人工标注填表，第三种方法在没有新增字段时停止选择。</small>`
  }
  // 每条纸带各自统计，按 Map 的插入顺序处理并列。
  const corpus=['小猫怎么叫','小猫怎么睡','小猫吃什么','小狗怎么叫','喵','汪']
  const samples=[corpus[0],'小狗怎么睡','小猫小猫','怎么叫喵']
  function merge(row,[left,right]){
    const out=[]
    for(let i=0;i<row.length;i++){
      if(row[i]===left&&row[i+1]===right){
        out.push(left+right)
        i++
      }else out.push(row[i])
    }
    return out
  }
  function bpe(rounds,sample){
    let rows=corpus.map(s=>[...s]),tokens=[...samples[sample]]
    const history=[]
    for(let step=0;step<=rounds;step++){
      const counts=new Map()
      for(const row of rows)for(let i=1;i<row.length;i++){
        const pair=row[i-1]+'|'+row[i]
        counts.set(pair,(counts.get(pair)||0)+1)
      }
      const ranked=[...counts].sort((a,b)=>b[1]-a[1])
      if(step===rounds||!ranked.length)return {history,tokens,rows,ranked}
      const [winner,hits]=ranked[0],pair=winner.split('|')
      history.push([...pair,hits])
      tokens=merge(tokens,pair)
      rows=rows.map(row=>merge(row,pair))
    }
  }
  const chips=row=>`<div class="tt-chips">${row.map(t=>`<span>${t}</span>`).join('')}</div>`
  function plotBpe([rounds,sample]){
    const {history,tokens,rows,ranked}=bpe(rounds,sample)
    const leaders=ranked.filter(pair=>pair[1]===ranked[0][1])
    const saved=samples[sample].length-tokens.length
    const pairName=key=>key.replace('|','＋')
    return `<div class="tt-fields">
      ${options('已完成合并',0,range(0,4).map(n=>[n,n+' 轮']),rounds)}
      ${options('待切文本',1,samples.map((s,i)=>[i,s]),sample)}
      <button class="btn" data-tt-step="-1" ${rounds===0?'disabled':''}>上一步</button>
      <button class="btn" data-tt-step="1" ${rounds===4?'disabled':''}>下一步</button></div>
      <div class="tt-caption">对新文本应用前 ${rounds} 条规则 · ${tokens.length} 张卡，省下 ${saved} 张</div>
      <div class="tt-output">${chips(tokens)}</div>
      <div class="tt-caption">训练纸带 · 每行单独统计</div>
      <div class="tt-tapes">${rows.map((row,i)=>`<div><small>${i+1}</small>${chips(row)}</div>`).join('')}</div>
      ${math('已合并　'+(history.map(([a,b,n])=>a+'＋'+b+'（'+n+' 次）').join(' → ')||'暂无')+'\n'+
        (rounds===4?'本次练习到此为止，保留四条规则。':
        '下轮最高频　'+leaders.map(([k])=>pairName(k)).join('、')+'　各 '+ranked[0][1]+' 次\n'+
        (leaders.length>1?'并列时取先出现的组合，':'')+'下轮合并 '+pairName(ranked[0][0])+'。'))}
      <details><summary>查看当前所有相邻对和次数</summary><div class="tt-chips">${ranked.map(([k,n])=>`<span>${pairName(k)} × ${n}</span>`).join('')}</div></details>`
  }

  const tape=['小猫','怎么','叫','喵','结束']
  const targets=tape.slice(1)
  const fractions=[1,2,4,8,16].map(d=>[d,d===1?'1':'1/'+d])
  function predict(ds){
    const losses=ds.map(d=>Math.log2(d))
    const denom=ds.reduce((a,d)=>a*d,1)
    const mean=losses.reduce((a,b)=>a+b,0)/losses.length
    return {losses,denom,mean,ppl:2**mean}
  }
  function supervise(answerOnly,length,includeEnd,d,others=[2,4,2]){
    const ds=[others[0],others[1],d,others[2]]
    const active=targets.map((_,i)=>i+1<length&&(!answerOnly||i>=2)&&(includeEnd||i!==3))
    const kept=targets.filter((_,i)=>active[i])
    const scored=predict(ds).losses.filter((_,i)=>active[i])
    return {ds,active,kept,scored,mean:kept.length?scored.reduce((a,b)=>a+b,0)/kept.length:null}
  }
  function scoreTable(ds,active,length){
    const {losses}=predict(ds)
    return `<div class="tt-scores">
      <div><b>已读前缀</b><b>目标</b><b>概率</b><b>损失 · 比特</b></div>
      ${targets.map((word,i)=>{
        const missing=i+1>=length
        const prefix=tape.slice(0,Math.min(i+1,length)).join(' ')
        const bar=`<span class="tt-cost"><i style="width:${losses[i]*25}%"></i></span>${losses[i]}`
        return `<div class="${active[i]?'':'tt-muted'}">
          <span>${i>=length?'—':prefix}</span><strong>${missing?'—':word}</strong>
          <span>${missing?'—':ds[i]===1?'1':'1/'+ds[i]}</span>
          <span>${missing?'已截断':active[i]?bar:'不计分'}</span></div>`
      }).join('')}</div>`
  }
  function plotPredict(ds){
    const {losses,denom,mean,ppl}=predict(ds)
    return `<div class="tt-caption">分给正确目标的概率 · 每列可单独调整</div>
      <div class="tt-fields">${targets.map((w,i)=>options(w,i,fractions,ds[i])).join('')}</div>
      ${scoreTable(ds,[true,true,true,true],5)}
      ${math(`指定续写概率 = ${denom===1?'1':'1/'+denom}\n平均损失 = (${losses.join(' + ')}) ÷ 4 = ${mean} 比特\n困惑度 = 2^${mean} ≈ ${fmt(ppl)}`)}
      <small>每行只展示真实目标的概率。柱长表示该题的损失，越长表示模型越意外。</small>
      <a href="#tutorial/6/lab/${ds.join('-')}" class="tt-more">带着这四个概率去做微调实验 →</a>`
  }
  function plotMask([only,length,eos,d,others]){
    const {ds,active,kept,scored,mean}=supervise(only,length,eos,d,others)
    return `${others?'<div class="tt-caption">已带入预测实验的概率。可以单独调整“喵”，点复位恢复课文示例。</div>':''}<div class="tt-fields">
      ${options('计分范围',0,[[0,'全部目标'],[1,'只评回答']],only)}
      ${options('保留卡片',1,[5,4,3],length)}
      ${options('结束标记',2,[[1,'计分'],[0,'忽略']],eos)}
      ${options('“喵”的概率',3,fractions,d)}</div>
      <div class="tt-caption">保留的输入 · 绿色为提问，紫色为回答</div>
      <div class="tt-chips tt-mask">${tape.map((w,i)=>`<span class="${i>=length?'gone':i<3?'':'reply'}">${i>=length?'空':w}</span>`).join('')}</div>
      ${scoreTable(ds,active,length)}
      ${math(kept.length?`有效目标　${kept.join('、')}（${kept.length} 个）\n平均损失 = (${scored.join(' + ')}) ÷ ${kept.length} = ${fmt(mean)} 比特`:
        '没有可计分的回答。分母为 0，应跳过该样本或保留更多卡片。')}
      <small>保留数含第一张“小猫”。只评回答时，问题仍在前缀中。忽略结束标记只改变计分范围。</small>`
  }

  const defaults=[[3,1],[0,0,1,0,0,0],[3,1,30,0],[4,2,2],[2,0],[2,4,8,2],[1,5,1,8],...CardModel.defaults]
  const plots=[plotTree,plotCNN,plotRope,plotRank,plotBpe,plotPredict,plotMask]
  // 用可直接粘贴到 Python 交互环境的调用重现实验。网页本身不执行 Python。
  function replay(i,v){
    if(i>=7)return CardModel.replay(i,v)
    switch(i){
      case 0:return `from tree import gains\nprint(gains(${v[1]})[${v[0]-1}])`
      case 1:return `from convolution import feature_map\noutput = feature_map(${v.slice(0,4).join(', ')})\nprint(output[${v[4]}][${v[5]}])`
      case 2:return `from rope import score\nprint(round(score(${v.join(', ')}), 4))`
      case 4:return `from mini_bpe import trace\nprint(trace(${v.join(', ')}))`
      case 5:return `from next_token import evaluate\nprint(evaluate([${v.join(', ')}]))`
      case 6:return `from answer_mask import supervise\nprint(supervise(${v.slice(0,4).join(', ')}${v[4]?', ['+v[4].join(', ')+']':''}))`
      case 3:return `from rerank import select\nprint(select(${v.join(', ')}))`
    }
  }
  function draw(i,v=defaults[i]){
    const diagram=i>=7?CardModel.draw(i,v,options):plots[i](v)
    return diagram+`<details class="tt-replay"><summary>用当前参数复算</summary>
      <p>下载本课的 Python 文件，在同一目录打开 Python 交互环境，粘贴以下代码。列表下标从 0 开始。${[
        '返回所选分界线的下降量。None 表示该分法不可用。',
        '前两个参数控制横向边缘和交换黑白，1 表示开启，0 表示关闭。最后一行取出选中格的值。',
        '最后一个参数从 0 到 2，依次代表三种初始 K。结果保留四位小数。',
        '最后一个参数从 0 到 2，依次代表三种选法。输出包含入选编号和有证据的字段。',
        '参数依次为合并轮数和待切文本的下标。输出包含合并记录和切分结果。',
        '依次填入四个目标概率的分母。输出为各项损失、续写概率、平均损失和困惑度。',
        '前四个参数为只评回答、保留卡片数、结束标记计分和“喵”的概率分母。开关用 1 表示开启。可选列表依次给出“怎么”“叫”和结束标记的概率分母。',
        ...CardModel.hints
      ][i]}</p><pre><code>${replay(i,v)}</code></pre>
      <button class="plain" data-tt-download="${i}">下载本课 Python 文件</button></details>`
  }
  function carried(hash){
    const match=/^#tutorial\/6\/lab\/(\d+-\d+-\d+-\d+)$/.exec(hash)
    if(!match)return CardModel.carried(hash)
    const ds=match[1].split('-').map(Number)
    return ds.every(d=>fractions.some(([v])=>v===d))?ds:null
  }
  function install(){
    const lab=document.querySelector('#tt-lab')
    if(!lab)return
    const i=Number(lab.dataset.lesson)
    let values=defaults[i].slice()
    function redraw(selector){
      const expanded=[...lab.querySelectorAll('details')].map(d=>d.open)
      lab.innerHTML=draw(i,values)
      lab.querySelectorAll('details').forEach((d,n)=>{d.open=!!expanded[n]})
      lab.querySelector(selector)?.focus({preventScroll:true})
    }
    const incoming=carried(location.hash)
    if(incoming){
      const [a,b,d,c]=incoming
      values=i===6?[1,5,1,d,[a,b,c]]:incoming
      lab.innerHTML=draw(i,values)
    }
    lab.onchange=e=>{
      const id=e.target.dataset.ttField
      if(id===undefined)return
      values[id]=Number(e.target.value)
      if(i===1&&Number(id)>=2)values[4]=values[5]=0
      redraw(`[data-tt-field="${id}"]`)
    }
    lab.onclick=e=>{
      const target=e.target.closest('button')
      if(!target||target.hasAttribute('data-tt-download'))return
      const {ttSplit,ttCell,ttShift}=target.dataset
      if(target.dataset.cmAdd){
        values[3]+=Number(target.dataset.cmAdd)
        redraw('[data-cm-add="'+target.dataset.cmAdd+'"]:enabled')
        if(!lab.contains(document.activeElement))lab.querySelector('[data-tt-field="3"]').focus({preventScroll:true})
        return
      }
      if(target.dataset.ttStep){
        values[0]+=Number(target.dataset.ttStep)
        redraw('[data-tt-step="'+target.dataset.ttStep+'"]:enabled')
        if(!lab.contains(document.activeElement))lab.querySelector('[data-tt-step]:enabled').focus({preventScroll:true})
        return
      }
      if(ttSplit)values[0]=Number(ttSplit)
      if(ttCell)[values[4],values[5]]=ttCell.split(',').map(Number)
      if(ttShift!==undefined){values[0]++;values[1]++}
      redraw(ttShift!==undefined?'[data-tt-shift]':'[aria-pressed=true]')
    }
    document.querySelector('#tt-reset').onclick=()=>{
      if(carried(location.hash))history.replaceState(null,'','#tutorial/'+i+'/lab')
      values=defaults[i].slice()
      redraw('select')
    }
  }
  return {tree,convolution,rope,rerank,bpe,predict,supervise,carried,install,draw,replay,defaults}
})()
