// 顺序与学习地图一致。每题含主问题、两级提示、三项可核对的评分依据和追问。
const Interview=(()=>{
 const cases=[
  ['两种提醒策略怎么选','甲漏报 4 条、误报 6 条，乙漏报 1 条、误报 20 条。一次漏报相当于 6 次误报，选哪个？上线前还缺什么信息？',
   '把误报的代价当作 1。','把漏报代价换成未知数，比较两条成本直线。',
   ['甲的成本为 4×6+6=30，乙为 1×6+20=26。按给定代价选乙。','两组样本必须来自相同的评估范围。若样本数不同，应按单位请求比较。','乙每天会多触发误报，部署前还应确认处理容量、真实类别比例和业务代价。'],
   '漏报代价降到 4 呢？','甲为 22，乙为 24，选甲。两者持平的漏报代价为 14/3。'],
  ['准确率相同，概率也一样好吗','两封邮件的真实标签为 1、0。甲分别给出正类概率 0.6、0.4，乙给出 0.9、0.1。以 0.5 为阈值，用准确率和交叉熵分别判断。',
   '先把每个概率改写成真实类别得到的概率。','取负对数后求平均。这里以 2 为底。',
   ['两者都预测为 1、0，准确率都是 100%。','甲给真实类别的概率均为 0.6，平均损失约 0.737 bit。乙均为 0.9，平均损失约 0.152 bit。','乙在这两封邮件上的损失更低。两个样本不足以判断整体校准程度。'],
   '第二封标签若实际为 1，谁的损失更低？','甲约 1.029 bit，乙约 1.737 bit。高置信度的错误会受到更大惩罚。'],
  ['训练集为什么总少两条','有 22 条有序记录，每批 5 条。日志每轮只有 4 次参数更新，且最后两条从未出现。给出一种解释和验证方法。',
   '假设每批都更新一次。','同时检查尾批策略和样本顺序。',
   ['丢弃不满一批的样本会只留下 20 条，即每轮更新 4 次。','顺序固定时，总会丢掉第 21、22 条。若样本按类别排序，某类可能被系统性低估。','记录每轮实际使用的样本 ID。关闭丢弃后应有 5 次更新，最后一批含 2 条。'],
   '每轮用同一个种子重新初始化洗牌器够吗？','若原始顺序相同，重置为相同种子会产生相同排列。可让随机数生成器跨轮推进，并记录初始种子。'],
  ['聚类收敛就能交付吗','相同数据、相同 K，三次运行的最终 SSE 分别是 42.67、17.77、28.27。怎样选结果？能据此证明找到了最优分类吗？',
   '先检查距离、特征缩放和样本是否相同。','区分本次候选中的最小值、全局最小值和业务适用性。',
   ['同尺度相同目标下，第二次运行的簇内平方和最小。','初始中心不同会导致不同的稳定分组。三次运行无法证明全局最优，也没有真实类别来验证分类正确率。','多次初始化并记录种子，检查各簇大小、代表样本和划分稳定性，再与实际需求核对。'],
   '把 K 增大能否只看 SSE？','增大 K 可以把原有的簇再拆开，最优 SSE 不会上升。还要考虑复杂度和划分是否有用。'],
  ['梯度在哪一步变小','简化网络的连续 4 层都使用 Sigmoid，每层输入为 0，权重为 1。输出端梯度为 8，传回输入端还剩多少？实际训练如何排查？',
   'Sigmoid 在 0 处输出 0.5。','导数是输出值乘以 1 减输出值。反向传播沿链相乘。',
   ['每层局部导数为 0.5×0.5=0.25。','输入端梯度为 8×0.25⁴=0.03125，不能把四层的导数相加。','实际模型还涉及权重和其他路径。逐层记录激活与梯度范数，观察是否饱和，再单独调整初始化或连接方式。'],
   '换成 ReLU 就一定解决吗？','不能保证。负输入区域的梯度为零，且权重、数据分布和网络深度仍会影响传播。'],
  ['为什么检索喜欢常见词','4 份文档都含“课程”，只有 1 份含“录播”。用 1+ln((N+1)/(df+1)) 计算两个词的 IDF。搜索“录像”时还有什么问题？',
   'df 统计含该词的文档数。','文档中重复出现不会重复增加 df。',
   ['“课程”的 IDF 是 1，“录播”的 IDF 为 1+ln(5/2)，约 1.916。','同词频下，“录播”的权重较大。最终余弦排序还受到其他词及向量长度影响。','“录像”和“录播”若对应不同维度，可能没有重叠。可加查询改写，并用未参与改写设计的问题验证。'],
   '为什么要加入无答案问题？','过宽的改写可能召回无关条款，需要单独观察误召回与正确拒答。'],
  ['KV Cache 能省掉全部计算吗','模型有 8 层，每层 4 个 KV 头，每头 64 维，缓存 1024 个位置。每元素 2 字节，批量为 1。估算缓存并说明新增一个词还要做什么。',
   '每层同时存 K、V。','1 MiB 等于 1,048,576 字节。',
   ['有效数据为 2×8×4×64×1024×2=8,388,608 字节，即 8 MiB。','追加一个位置需新增 8192 字节。内存还可能包含分配和对齐开销。','因果推理可复用旧位置的 K、V。新位置仍要计算投影并对可见位置做注意力计算。'],
   '中间一个词被编辑后怎么办？','通常只能复用未变化的共同前缀。从改动位置开始，后续的上下文已经不同，必须重新计算。'],
  ['如何选择 LoRA 的秩','权重形状为 128×64，考虑秩 8 和 48。比较可训练参数，并说明如何选择。忽略偏置。',
   '完整微调有 8192 个可训练元素。','分解后为 r×(128+64)。',
   ['秩 8 需要 1536 个参数，为完整矩阵的 18.75%。','秩 48 需要 9216 个参数，超过 8192。临界秩约 42.67。','以节省参数为目标先试 8，固定数据、训练预算和评估方法比较验证结果。参数量不能直接代表总显存。'],
   '推理时一定要多做两次矩阵乘法吗？','对于固定适配器的普通线性层，可在部署前把缩放后的更新矩阵合并进原权重。频繁切换适配器时需要另行权衡。'],
  ['余位为零能通过校验吗','课程 B 的快照 R2 显示余位 0。候选回答的余位依次为数字 0、文本“0”、数字 3，来源均为 R2。要求严格整数 0 到 30，分别怎么处理？',
   '区分数值、文本和缺失值。','按语法、结构、证据顺序检查。',
   ['数字 0 在范围内且符合快照，应接受。只判断真假会误伤零值。','文本“0”类型不符。严格契约下应拒绝或走明示的转换流程再校验。','数字 3 结构合法但与事实冲突，应拦截。真实业务还要核对课程归属和证据时效。'],
   '来源查询超时能返回 0 吗？','超时表示当前状态未知。应显示无法核实并提供重试方式，避免把未知写成已满。'],
  ['两路都排第二为何能第一','目标 R3 在两路都排第 2，R2 分别排第 4 和第 1。用 RRF 比较 k=2 与 k=3，平分时编号靠前者胜。只保留一条，谁排在前面？',
   '每路的贡献为 1/(k+排名)。','分别相加，最后再考虑平分规则。',
   ['k=2 时 R3 为 1/4+1/4，R2 为 1/6+1/3，都是 0.5。平分时 R2 靠前。','k=3 时 R3 为 0.4，R2 为 1/7+1/4，约 0.393。R3 反超。','对这两个候选，R3 的 Hit@1 从 0 变成 1，Hit@2 不变。调参还需要在其他查询上验证。'],
   '多个问题如何比较首条证据的位置？','对各题取第一条正确证据排名的倒数，缺席记 0，再对所有问题取平均得到 MRR。'],
  ['并行为什么没有快一倍','解析 40 ms，检索 120 ms，工具查询 200 ms，最后汇总 60 ms。中间两项互相独立。估算串行、并行延迟，并解释为什么加快检索可能没有帮助。',
   '先画出依赖关系。','并行时汇总必须等两条支路都结束。',
   ['串行用时 40+120+200+60=420 ms。','理想并行用时 40+max(120,200)+60=300 ms，节省 120 ms。','检索有 80 ms 余量，继续缩短它不会改变当前关键路径。实际延迟还包括排队和调度开销。'],
   '工具必须用检索得到的编号才能运行呢？','这会引入先后依赖，不能照搬并行估算。需要按新的依赖关系重新计算。'],
  ['错误预算还剩多少','一个窗口内 200 次请求，要求至少 95% 成功且及时。8 次超时、5 次失败，其中 3 次既失败又超时。当前达标吗？',
   '一个请求最多计作一次不合格。','先计算并集，再与允许不合格的数量比较。',
   ['不合格请求为 8+5−3=10 次，不能直接相加。','允许不合格 200×5%=10 次。190 次达标，比例为 95%，刚好达标。','剩余预算为 0。应检查慢请求和错误分布，并说明统计窗口和延迟门槛。'],
   '同一窗口里再来一次失败请求呢？','若旧请求都未移出窗口，达标比例变成 190/201，约 94.53%，低于目标。']
 ]
 function valid(a){
   return a===undefined||!!a&&typeof a==='object'&&!Array.isArray(a)&&Object.entries(a).every(([k,v])=>
     /^(?:[0-9]|1[01])$/.test(k)&&v&&typeof v.answer==='string'&&typeof v.follow==='string'&&
     Array.isArray(v.checks)&&v.checks.length===3&&v.checks.every(b=>typeof b==='boolean'))
 }
 const entry=n=>state.interview?.[n]||{answer:'',follow:'',checks:[false,false,false]}
 const done=n=>entry(n).answer.trim()&&entry(n).checks.every(Boolean)
 const score=()=>cases.filter((_,n)=>done(n)).length
 function start(){
   const n=cases.findIndex((_,i)=>!done(i))
   return link('interview/'+Math.max(0,n),'模拟面试 '+score()+' / 12 '+icon('arrow',16),'ivstart')
 }
 function menu(){
   return cases.map(([title],i)=>link('interview/'+i,'<span>'+(done(i)?num(i)+' ✓':num(i))+'</span>'+title,i===+location.hash.split('/')[1]?'here':'')).join('')
 }
 function page(n){
   const [title,question,h1,h2,points,follow,answer]=cases[n],v=entry(n)
   return `${back('academy','进阶实战')}<div class="ivlayout"><div class="ivmenu"><h3>模拟面试 <small id="ivcount">${score()} / 12</small></h3>
    <div id="ivcases">${menu()}</div><button class="plain" id="ivexport">${icon('down',16)}导出全部面试复盘</button></div>
    <article class="paper" data-iv="${n}"><div class="kicker">情境题 ${num(n)}　·　${advancedContent[n].name}</div><h1>${title}</h1>
    <p class="lead">${question}</p>
    <label>我的回答<textarea rows="4" data-ivtext="answer" placeholder="先写结论，再列出计算依据和适用条件。">${esc(v.answer)}</textarea></label>
    <div class="ivhints"><details><summary>提示一</summary>${h1}</details><details><summary>提示二</summary>${h2}</details></div>
    <details class="ivkey" ${v.checks.some(Boolean)?'open':''}><summary>查看参考回答，逐项自评</summary>
    <p>勾选自己答到的要点。填写主回答并勾全三项计为完成。</p>
    ${points.map((s,i)=>`<label><input type="checkbox" data-ivpoint="${i}" ${v.checks[i]?'checked':''}>${s}</label>`).join('')}</details>
    <div id="ivstatus" role="status">${status(n)}</div>
    <h3>面试追问</h3><p>${follow}</p><textarea aria-label="追问回答" data-ivtext="follow" rows="2" placeholder="条件改变后，你会怎么调整回答？">${esc(v.follow)}</textarea>
    <details><summary>核对追问</summary><p>${answer}</p></details>
    <small>回答和自评保存在当前浏览器，随学习进度一起备份。此处不调用模型评分。</small>
    <div class="actions">${link('advance/'+n+'/0','回到实验','btn')}${link(n===11?'academy':'interview/'+(n+1),(n===11?'完成复盘':'下一题')+icon('arrow'),'btn primary')}</div>
    </article></div>`
 }
 function status(n){
   return done(n)?'✓ 已完成自评':!entry(n).answer.trim()?'请先写下主回答':'已核对 '+entry(n).checks.filter(Boolean).length+' / 3 个要点'
 }
 function report(){
   return '知微 AI · 模拟面试复盘　自评完成 '+score()+' / 12\n\n'+cases.map(([title,q,,,points,follow,a],i)=>{
     const v=entry(i)
     return [num(i)+' '+title,q,'我的回答　'+(v.answer||'未填写'),...points.map((s,j)=>(v.checks[j]?'[✓] ':'[ ] ')+s),'追问　'+follow,'我的回答　'+(v.follow||'未填写'),'参考　'+a].join('\n')
   }).join('\n\n')
 }
 function install(){
   app.addEventListener('input',e=>{
     const el=e.target
     if(!el.matches('[data-ivtext],[data-ivpoint]'))return
     const n=+el.closest('[data-iv]').dataset.iv,v=entry(n)
     if(el.dataset.ivtext)v[el.dataset.ivtext]=el.value
     else v.checks[el.dataset.ivpoint]=el.checked
     state.interview??={};state.interview[n]=v
     save()
     $('#ivstatus').textContent=status(n)
     $('#ivcount').textContent=score()+' / 12'
     const item=$('#ivcases').children[n]
     item.firstElementChild.textContent=done(n)?num(n)+' ✓':num(n)
   })
   app.addEventListener('click',e=>{
     if(e.target.closest('#ivexport'))download('知微AI-模拟面试复盘.txt',report())
   })
 }
 return {cases,valid,page,start,install}
})()
