// 训练、逐层推理与对照共用同一组权重。只存随机种子和学习率序列，以便恢复训练和导出复盘。
const Workshop=(()=>{
  const T=TinyTransformer,words=T.vocabulary,limit=120
  const steps=['分词与编号','嵌入和位置','层归一化','查询、键和值','双头注意力','拼接与残差','前馈网络','输出投影','抽样与续写']
  const tabs=['训练模型','逐层拆解','对照实验']
  const seeds=[42,23,7],rates=[.005,.025,.08]
  const start=()=>({seed:42,rates:[],note:'',sample:0,step:0})
  function valid(v){
    return v===undefined||!!(v&&seeds.includes(v.seed)&&Array.isArray(v.rates)&&v.rates.length<=limit&&v.rates.every(r=>rates.includes(r))&&typeof v.note==='string'&&Number.isInteger(v.sample)&&T.samples[v.sample]&&Number.isInteger(v.step)&&steps[v.step])
  }
  let record,model,tab=0,row=2,rate=.025,extra=[],timer=null,mode='',temp=1,k=10,u=.35,experiment=0
  const activeSample=()=>T.samples[record.sample]
  const ids=()=>activeSample().ids.concat(extra)
  const names=values=>values.map(i=>words[i])
  const sentence=values=>names(values).join(' ')
  const fmt=x=>x===-Infinity?'−∞':Number(x.toFixed(3)).toString()
  const mean=a=>a.reduce((s,x)=>s+x,0)/a.length
  const val=r=>'['+r.map(fmt).join(', ')+']'
  const action=(a,text,cls='btn',disabled=false)=>'<button type="button" class="'+cls+'" data-work="'+a+'"'+(disabled?' disabled':'')+'>'+text+'</button>'
  const select=(key,label,options,index)=>'<label>'+label+'<select data-work-choice="'+key+'">'+options.map((v,j)=>'<option value="'+j+'" '+(index===j?'selected':'')+'>'+v+'</option>').join('')+'</select></label>'
  const text=(name,body)=>'<div class="wtip"><b>'+name+'</b> '+body+'</div>'
  function banner(){
    return link('transformer','<div class="wmark">'+icon('lab',22)+'</div><span><b>Transformer 实验室</b><small>训练一个双头小模型，逐层追踪下一个词的预测</small></span><strong>进入实验室 '+icon('arrow',17)+'</strong>','worklink')
  }
  function ensure(){
    if(!state.workshop)state.workshop=start()
    if(record===state.workshop)return
    record=state.workshop
    model=T.create(record.seed)
    for(const lr of record.rates)T.train(model,lr)
    rate=record.rates.at(-1)||.025
    extra=[];row=2;tab=0;experiment=0
  }
  function stop(){
    clearInterval(timer);timer=null;mode=''
  }
  function run(which){
    stop();mode=which
    timer=setInterval(()=>{
      if(!app.classList.contains('transformer'))return stop()
      if(mode==='train'){
        train(1)
        if(model.epoch>=limit)stop()
      }else{
        record.step++
        if(record.step>=steps.length-1)stop()
        save()
      }
      repaint()
    },which==='train'?260:4200)
  }
  function train(n){
    for(let i=0;i<n&&model.epoch<limit;i++){
      T.train(model,rate)
      record.rates.push(rate)
    }
    save()
  }
  function page(){
    ensure()
    return '<div class="whead"><div><div class="kicker">互动实验　/　Transformer</div><h1>下一门课，模型猜得准吗？</h1></div><div class="winfo">1 层　·　2 个头　·　408 个可训练参数</div></div>'+
      '<div class="wbar">'+tabs.map((t,i)=>action('tab:'+i,'0'+(i+1)+'　'+t,tab===i?'won':'')).join('')+'</div>'+
      '<div id="wboard">'+board()+'</div><div class="wfoot"><h3>实验复盘</h3><p>换掉时间和人名分别测试一次。模型依赖哪一个词？你的证据是什么？</p><textarea rows="3" id="wnote" aria-label="实验复盘" placeholder="我的预测、观察和解释……">'+esc(record.note)+'</textarea><div class="wrow">'+action('export',icon('down')+'导出模型与报告','btn light')+link('deep/5','复习注意力原理 →','plain')+'</div><small>训练进度和复盘随学习档案备份。留出集只做课堂对照，9 条虚构样本无法代表真实语言能力。</small><details><summary>用 Python 重算本次预测</summary><p>先导出模型与报告，再下载验证脚本。把两份文件放在同一目录，打开终端运行下方命令，将“报告.json”换成导出的文件名。需 Python 3.10 或更高版本。脚本根据权重独立重算 9 条样本，检查预测、概率与损失。</p><pre>python -X utf8 replay_transformer.py 报告.json</pre>'+action('replay','下载验证脚本','btn')+'</details></div>'
  }
  function repaint(){
    const panel=$('#wboard'),focused=document.activeElement
    const attr=panel.contains(focused)&&['data-work','data-work-choice','data-point'].find(a=>focused.hasAttribute(a))
    const value=attr&&focused.getAttribute(attr)
    panel.innerHTML=board()
    if(attr){
      const same=Array.from(panel.querySelectorAll('['+attr+']')).find(el=>el.getAttribute(attr)===value&&!el.disabled)
      const target=same||panel.querySelector('.wsteps .won,[data-work="reset"]')
      target?.focus({preventScroll:true})
      if(!same)target?.scrollIntoView({block:'nearest'})
    }
    document.querySelectorAll('.wbar button').forEach((b,j)=>b.classList.toggle('won',tab===j))
    const active=$('.wsteps .won')
    if(active&&innerWidth<=940)active.parentElement.scrollLeft=active.offsetLeft-active.parentElement.offsetLeft-8
  }
  function board(){return tab===0?training():tab===1?layers():compare()}
  function curve(){
    const history=model.history,top=Math.max(1,...history.flatMap(h=>[h.train.loss,h.test.loss]))
    const w=540,h=198,right=Math.max(model.epoch,20)
    const pos=(i,v)=>[46+i/right*w,18+h-v/top*h]
    const labels=[0,.25,.5,.75,1].map(v=>{
      const y=18+h*(1-v)
      return '<path d="M46 '+y+'h540" stroke="#e3dfed"/><text x="1" y="'+(y+4)+'">'+(top*v).toFixed(2)+'</text><text x="'+(46+v*w)+'" y="239" text-anchor="middle">'+Math.round(right*v)+'</text>'
    }).join('')
    const line=(key,color)=>{
      const pts=history.map((r,i)=>pos(i,r[key].loss))
      return '<polyline points="'+pts.map(p=>p.join(',')).join(' ')+'" fill="none" stroke="'+color+'" stroke-width="3.4" stroke-linejoin="round" '+(key==='test'?'stroke-dasharray="8 6"':'')+'/><circle cx="'+pts.at(-1)[0]+'" cy="'+pts.at(-1)[1]+'" r="5" fill="'+color+'"/>'
    }
    return '<svg role="img" aria-label="横轴为训练轮数，纵轴为平均交叉熵损失" viewBox="0 0 607 250" fill="#6d6b82" font-size="13">'+labels+line('train','#6a45db')+line('test','#088976')+'</svg>'
  }
  function training(){
    const metrics=model.history.at(-1),s=activeSample(),full=model.epoch>=limit
    const {probs}=T.forward(model.weights,s.ids)
    const top=T.argmax(probs)
    const rows=T.evaluate(model.weights).rows
    const card=(key,title)=>'<div class="wm '+key+'"><small>'+title+' · 答对 '+metrics[key].hits+' / '+metrics[key].total+'</small><strong>'+metrics[key].loss.toFixed(4)+'</strong><small>初始 '+model.history[0][key].loss.toFixed(4)+'</small></div>'
    return `<div class="wgrid"><section class="wbox"><div class="wrow"><h2>损失曲线</h2><b>第 ${model.epoch} / ${limit} 轮</b></div>
      <p>模型只看到人名、时间和“学”，要预测第四个词。每轮先对 6 条训练样本求平均梯度，再用 Adam 更新全部参数。绿色虚线的 3 条留出样本不参与更新。</p>
      <div class="wmetrics">${card('train','训练损失')+card('test','留出损失')}</div>
      <div class="wchart">${curve()}</div>
      <div class="wrow buttons">${action('auto',mode==='train'?'暂停训练':full?'本次训练完成':'连续训练','btn primary',full)}${action('one','单步 +1','btn',full)}${action('twenty','训练 20 轮','btn',full)}${action('reset','重新开始','plain')}</div>
      <div class="wrow setup">${select('rate','学习率',rates,rates.indexOf(rate))}${select('seed','初始种子',seeds,seeds.indexOf(record.seed))}</div>
      </section><section class="wbox wlive"><div class="wrow"><h2>实时预测</h2><small>${s.held?'留出样本':'训练样本'}</small></div>
      <div class="tokens">${names(s.ids).map(v=>'<b>'+v+'</b>').join('')}<b class="blank">？</b></div>
      <p>正确答案是「${words[s.target]}」。${model.epoch? (top===s.target?'这次预测正确。换个时段，检查模型能否保持同样的判断。':'这次没有猜对。比较训练样本和留出样本，看看错误集中在哪些组合。'):'先试 20 轮，看看预测有没有改变。'}</p>
      <div class="wguess"><small>当前最高分</small><strong>${words[top]}</strong><span>${pct(probs[top])}</span></div>
      ${shortProb(probs,s.target)}
      ${action('inspect:'+record.sample,'查看这次计算 '+icon('arrow',18),'btn light')}
      </section></div>
      <section class="wbox wdata"><h2>9 条教学数据</h2><p>点选任一行查看预测。虚构规则为小林学音乐、小周学美术、小陈学编程，时间不改变选课。每人两条训练记录，另外留出一个时段。目标概率显示模型分给正确答案的概率。</p>
      <div class="wtable"><table><thead><tr><th>数据</th><th>输入</th><th>目标</th><th>预测</th><th>目标概率</th></tr></thead><tbody>${rows.map((r,i)=>'<tr class="'+(record.sample===i?'select':'')+'" data-work="sample:'+i+'"><td>'+(r.held?'留出':'训练')+'</td><td>'+action('sample:'+i,sentence(r.ids),'plain')+'</td><td>'+words[r.target]+'</td><td class="'+(r.correct?'hit':'miss')+'">'+words[r.predicted]+'</td><td>'+pct(r.confidence)+'</td></tr>').join('')}</tbody></table></div>
      ${text('试试这个反例','种子 23、学习率 0.025，训练 20 轮。训练集全对时，检查还有谁的留出样本猜错了。改变种子会重新初始化模型。')}
      <details><summary>408 个参数是怎样算出来的？</summary>嵌入表 10 × 6 = 60。两个头各有 Q、K、V 三组 6 × 3 投影，共 108。拼接后的输出投影有 36，前馈网络有 6 × 12 + 12 × 6 = 144，词表投影有 60。合计 408。本例使用固定正弦位置编码，省略偏置，层归一化没有可学习增益和偏置。只对最后一个位置的下一词损失求导。</details></section>`
  }
  function shortProb(probs,target){
    const sorted=probs.map((_,i)=>i).sort((a,b)=>probs[b]-probs[a]).slice(0,4)
    if(!sorted.includes(target))sorted.push(target)
    return '<div class="wprob">'+bars(sorted.map(i=>words[i]),sorted.map(i=>probs[i]))+'</div>'
  }
  function matrix(name,m,labels=names(ids()),highlight=row,heat=false){
    const max=Math.max(...m.flat().filter(Number.isFinite).map(Math.abs),.00001)
    return '<div class="wmatrix"><div class="wrow"><b>'+name+'</b><small>'+m.length+' × '+m[0].length+'</small></div><div class="wtable"><table>'+
      (heat?'<thead><tr><th>查询 ＼ 键</th>'+labels.map(l=>'<th>'+l+'</th>').join('')+'</tr></thead>':'')+
      '<tbody>'+m.map((r,i)=>'<tr><th class="'+(i===highlight?'hot':'')+'">'+(labels[i]||i+1)+'</th>'+r.map(x=>{
        const level=Math.abs(x)/max
        const bg=x===-Infinity?'#eeedf3':'rgba('+(x>=0?'104,68,218,':'14,126,113,')+(.04+.94*level)+')'
        return '<td style="background:'+bg+';color:'+(level>.67&&Number.isFinite(x)?'#fff':'#2e2844')+'">'+fmt(x)+'</td>'
      }).join('')+'</tr>').join('')+'</tbody></table></div></div>'
  }
  function layerBody(f){
    const i=row,last=ids().length-1,s=record.step,token=words[ids()[i]]
    const formula=a=>'<div class="formula">'+a+'</div>'
    const weight=(key,label)=>'<details><summary>'+label+'</summary>'+matrix(key,model.weights[key],[],-1)+'</details>'
    const both=fn=>'<div class="wpair">'+f.heads.map((h,j)=>'<section><h4>头 '+(j+1)+'</h4>'+fn(h,j)+'</section>').join('')+'</div>'
    if(s===0)return '<p>这次使用人工划分的 10 词词表。“小林”算一个 Token，编号从 0 开始。点击不同位置，检查同一编号能否找到同一行嵌入。</p><div class="wtokens">'+words.map((w,j)=>'<span class="'+(ids()[i]===j?'hot':'')+'">'+j+'　'+w+'</span>').join('')+'</div>'+formula(sentence(ids())+' → '+val(ids()))+text('先猜一猜','每个 Token 用 6 个数字表示，当前 '+ids().length+' 个位置会组成多少行？进入下一步核对。')
    if(s===1)return '<p>按编号从可训练嵌入表 E 取行，再加上固定的位置向量 P。这里用缩小到 0.35 倍的正弦和余弦表示位置，便于观察词和位置两种信号。</p>'+matrix('词嵌入 E[ID]',f.embed)+matrix('位置 P',f.pos)+matrix('输入 X = E[ID] + P',f.x)+formula(token+' 第一维　'+fmt(f.embed[i][0])+' + '+fmt(f.pos[i][0])+' ≈ '+fmt(f.x[i][0]))+weight('E','完整的词嵌入表')
    if(s===2){
      const avg=mean(f.x[i]),variance=mean(f.x[i].map(v=>(v-avg)**2))
      return '<p>对每个位置的 6 个特征分别求均值和方差。先减均值，再除以标准差。分母中的小量可以避免全行相同时除以零。此处采用 Pre-LN，在注意力和前馈网络之前分别做归一化。</p>'+matrix('输入 X',f.x)+formula(token+'　均值 '+fmt(avg)+'，方差 '+fmt(variance)+'<br>第一维 = ('+fmt(f.x[i][0])+' − '+fmt(avg)+') / √('+fmt(variance)+' + 0.00001) ≈ '+fmt(f.input[i][0]))+matrix('归一化后的输入',f.input)+text('检查维度','不同词之间不共享本次统计量。每一行各自归一化，形状保持不变。')
    }
    if(s===3)return '<p>两个头读取同一份输入，分别乘各自的三组权重。每次都把特征宽度从 6 投影到 3。Q 提出查询，K 参与匹配，V 携带要汇总的信息。</p>'+both((h,j)=>matrix('Q · 查询',h.q)+matrix('K · 键',h.k)+matrix('V · 值',h.v)+['Q','K','V'].map(k=>weight(k+(j+1),k+' 投影权重')).join(''))+formula('头 1 · '+token+' 的 q 第一维<br>'+f.input[i].map((v,k)=>'('+fmt(v)+' × '+fmt(model.weights.Q1[k][0])+')').join(' + ')+' ≈ '+fmt(f.heads[0].q[i][0]))
    if(s===4)return '<p>每行对应一个查询。先算 QKᵀ / √3，把未来位置屏蔽为 −∞，按行做 Softmax，再乘 V。第一行只能看见自己，最后一行能看到所有输入。</p>'+both(h=>matrix('缩放并屏蔽',h.masked,names(ids()),i,true)+matrix('注意力权重',h.att,names(ids()),i,true)+matrix('汇总结果 A × V',h.result))+
      formula('头 1 · '+token+' 的第一个输出分量<br>'+f.heads[0].att[i].map((p,j)=>fmt(p)+' × ('+fmt(f.heads[0].v[j][0])+')').join(' + ')+' ≈ '+fmt(f.heads[0].result[i][0]))+text('想一想','这两个头看重的位置一样吗？较大的注意力只表示混合系数较大，不能直接代表预测正确的概率。')
    if(s===5)return '<p>横向拼接两个 3 维向量，再通过 6 × 6 的输出投影混合信息。残差连接保留了未经过注意力的输入路径。维度一致才能逐项相加。</p>'+matrix('两头拼接 H₁ ∥ H₂',f.concat)+weight('O','查看输出投影')+matrix('投影后的信息',f.mix)+matrix('第一次残差 R = X + Mix',f.res)+formula(token+' 第一维　'+fmt(f.x[i][0])+' + ('+fmt(f.mix[i][0])+') ≈ '+fmt(f.res[i][0]))
    if(s===6)return '<p>对 R 再做一次层归一化。前馈网络逐个位置把 6 维扩展到 12 维，经 ReLU 截断负数，再投影回 6 维。它在特征之间计算，本身不读取其他位置。</p>'+matrix('归一化 R',f.pre)+matrix('升维',f.expand)+matrix('ReLU 后',f.activated)+matrix('投影回 6 维',f.ff)+matrix('第二次残差 Y = R + FFN',f.after)+weight('up','升维权重')+weight('down','降维权重')+formula(token+' 的 12 个激活中，有 '+f.activated[i].filter(x=>x===0).length+' 个为 0。')
    if(s===7)return '<p>最后一次归一化后，用 6 × 10 的词表矩阵为每个位置计算十个分数。预测接下来的词只读取最后一行。训练时也只对这一行与正确目标之间的交叉熵求梯度。</p>'+matrix('最终归一化',f.final,names(ids()),last)+weight('vocab','词表投影矩阵')+formula('最后位置的分数 '+val(f.logits))+'<h4>温度为 1 的原始分布</h4>'+bars(words,f.probs)+(extra.length?'':text('本条损失','−ln P('+words[activeSample().target]+') = '+fmt(f.loss)+'。提高目标概率会让损失下降。'))
    const sampled=T.sample(f.logits,temp,k,u)
    return '<p>保留分数最高的 K 个候选，除以温度后做 Softmax。按词表顺序累计概率，用抽样点选择区间。你可以追加预测词，再从头检查这一轮的输入。模型只训练过第四个词，后续续写仅用于观察机制。</p>'+
      '<div class="wrow setup">'+select('temp','温度',[.5,1,1.5,2],[.5,1,1.5,2].indexOf(temp))+select('k','Top-K',[1,3,5,10],[1,3,5,10].indexOf(k))+'<label for="sample-point">抽样点 <output id="wu">'+u+'</output><input type="range" id="sample-point" aria-label="抽样点" aria-valuetext="'+u+'" data-point min="0" max="99" value="'+Math.round(u*100)+'"></label></div><div id="wdistribution">'+samplePanel(sampled)+'</div>'
  }
  function samplePanel(sampled){
    return bars(words,sampled.probs)+'<div class="wrow">'+formulaResult(sampled.choice)+action('append','追加到输入','btn primary',extra.length>=3)+'</div>'+(extra.length?'<div class="wrow">'+action('clear','恢复三个初始词','plain')+'<small>已续写 '+extra.length+' / 3 个词</small></div>':'')
  }
  function formulaResult(id){return '<b>抽中「'+words[id]+'」</b>'}
  function layers(){
    const f=T.forward(model.weights,ids(),extra.length?null:activeSample().target)
    const step=record.step
    return '<div class="wlayer"><div class="wsteps">'+steps.map((s,j)=>action('step:'+j,num(j)+'　'+s,j===step?'won':'')).join('')+'</div><section class="wbox">'+
     '<div class="wrow">'+select('sample','输入',T.samples.map(s=>sentence(s.ids)),record.sample)+'<small>已训练 '+model.epoch+' 轮 · 数值取三位小数</small></div>'+
     '<div class="tokens">'+names(ids()).map((v,j)=>action('row:'+j,v,(step>=7?j===ids().length-1:j===row)?'won':'',step>=7)).join('')+(extra.length?action('clear','撤回续写','plain'):'')+'</div>'+
     '<div class="wrow arrows">'+action('prev','上一步','plain',step===0)+action('play',mode==='play'?'暂停演示':step===8?'从头播放':'自动播放','btn light')+action('next','下一步','plain',step===8)+'</div>'+
     '<h2>'+num(step)+'　'+steps[step]+'</h2>'+layerBody(f)+'</section></div>'
  }
  function compare(){
    const options=[{}, {mute:1},{mute:2},{skipFF:true},{position:false},{mask:false}][experiment]
    const w=experiment===0?T.initialize(model.seed):model.weights
    const s=activeSample(),base=T.forward(model.weights,s.ids,s.target),change=T.forward(w,s.ids,s.target,null,options)
    const data=T.evaluate(w,options)
    const explain=['同一种子、同一批输入。观察训练更新是否让正确答案概率提高。','将第一个头的结果置零，另一个头和输出矩阵保持原样。','将第二个头的结果置零。也可以切换到关闭头 1 比较不同位置的影响。','保留注意力残差，但跳过整个前馈子层。','令位置向量全为零。因果掩码和词嵌入仍在，所以模型并没有失去所有顺序线索。','当前只有一层，且只读取最后位置。最后一行本来就能看见全部输入，所以关掉掩码不会改变这里的预测。请对照第一行，它现在可以读取未来词。']
    const card=(name,f)=>'<section><h3>'+name+'</h3><p>预测「'+words[T.argmax(f.probs)]+'」　损失 '+fmt(f.loss)+'</p>'+matrix('头 1 · 注意力',f.heads[0].att,names(s.ids),0,true)+bars(words,f.probs)+'</section>'
    const delta=change.probs[s.target]-base.probs[s.target]
    return '<section class="wbox"><h2>一次只改一个条件</h2><p>两边都使用原来的三个输入词和默认温度。只在右侧模拟改动，保留你训练的权重。</p><div class="wrow setup">'+select('sample','输入',T.samples.map(a=>sentence(a.ids)),record.sample)+select('experiment','对照条件',['回到初始化','关闭头 1','关闭头 2','跳过前馈层','关闭位置编码','关闭因果掩码'],experiment)+'</div>'+text('观察任务',explain[experiment])+
      '<div class="wrow"><b>目标「'+words[s.target]+'」的概率变化　'+(delta>0?'+':'')+fixed(delta*100,2)+' 个百分点</b><small>对照组留出集答对 '+data.test.hits+' / 3</small></div><div class="wpair">'+card('当前模型 · 第 '+model.epoch+' 轮',base)+card('对照模型',change)+'</div></section>'
  }
  function reset(seed){
    if(model.epoch&&!confirm('重新初始化将清除本次训练曲线和权重，复盘文字会保留。是否继续？'))return
    record.seed=seed;record.rates=[];extra=[];row=2
    model=T.create(seed);save()
  }
  function install(){
    app.addEventListener('input',e=>{
      const el=e.target
      if(el.id==='wnote'){record.note=el.value;save()}
      if(el.hasAttribute('data-point')){
        stop();u=el.value/100
        $('#wu').textContent=u
        el.setAttribute('aria-valuetext',u)
        $('#wdistribution').innerHTML=samplePanel(T.sample(T.forward(model.weights,ids()).logits,temp,k,u))
      }
    })
    app.addEventListener('change',e=>{
      const key=e.target.dataset.workChoice
      if(!key)return
      stop()
      const n=+e.target.value
      if(key==='rate')rate=rates[n]
      if(key==='seed')reset(seeds[n])
      if(key==='sample'){record.sample=n;row=2;extra=[]}
      if(key==='experiment')experiment=n
      if(key==='temp')temp=[.5,1,1.5,2][n]
      if(key==='k')k=[1,3,5,10][n]
      save();repaint()
    })
    app.addEventListener('click',e=>{
      const el=e.target.closest('[data-work]')
      if(!el)return
      const [cmd,arg]=el.dataset.work.split(':'),n=+arg,prev=mode
      stop()
      switch(cmd){
        case 'tab':tab=n;break
        case 'sample':case 'inspect':
          record.sample=n;extra=[];row=2
          if(cmd==='inspect'){tab=1;record.step=0}
          break
        case 'auto':if(prev!=='train')run('train');break
        case 'one':train(1);break
        case 'twenty':train(20);break
        case 'reset':reset(record.seed);break
        case 'play':if(prev!=='play'){if(record.step===8)record.step=0;run('play')}break
        case 'step':record.step=n;break
        case 'row':row=n;break
        case 'prev':record.step--;break
        case 'next':record.step++;break
        case 'append':{
          const f=T.forward(model.weights,ids())
          extra.push(T.sample(f.logits,temp,k,u).choice)
          row=ids().length-1;record.step=0;break
        }
        case 'clear':extra=[];row=2;break
        case 'replay':download('replay_transformer.py',replaySource);break
        case 'export':
          download('知微AI-Transformer-'+model.epoch+'.json',JSON.stringify({vocabulary:words,model:'single-block-v1',...record,history:model.history,weights:model.weights,results:T.evaluate(model.weights)},null,2),'application/json')
          break
      }
      save();repaint()
      if(['sample','inspect','append'].includes(cmd))$('.wbar').scrollIntoView({block:'start'})
    })
    window.addEventListener('pagehide',stop)
  }
  return {page,banner,install,stop,valid}
})()
