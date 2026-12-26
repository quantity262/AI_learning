// 从课内算例抽出四个可测试的纯函数。请求、时钟和工具均为离线模拟。
function batchPrediction(weight,bias){
 const X=[[2,3],[1,4],[3,2]],truth=[10.5,7,14]
 const rows=X.map(([a,b],i)=>{
   const y=a*weight+b*.5+bias
   return {a,b,y,target:truth[i],err:y-truth[i]}
 })
 return {rows,mse:rows.reduce((s,r)=>s+r.err*r.err,0)/rows.length}
}
function requestTrace(windowSize,turns,first,interval){
 const available=windowSize-224-300-200
 const retained=Math.min(turns,Math.max(0,Math.floor(available/160)))
 const timings=available<0?[]:Array.from({length:6},(_,i)=>first+i*interval)
 return {available,retained,timings}
}
function toolTrace(course,scenario,budget){
 const log=[['发现','tools/list → lookupSeats'],['校验','courseId = '+course]]
 if(!['A','B'].includes(course))return {log:[...log,['终止','课程编号无效']],calls:0,status:'参数错误'}
 const outcomes=[['3'],['0'],['超时','2'],['超时','超时','超时'],['超时','0']][scenario]
 for(let i=0;i<budget;i++){
   const v=outcomes[i]
   log.push(['调用 '+(i+1),'tools/call → '+(v==='超时'?v:v+' 个余位')])
   if(v!=='超时')return {log:[...log,['完成','查询成功']],calls:i+1,status:'剩余 '+v+' 个'}
 }
 return {log:[...log,['终止','已达到调用上限']],calls:budget,status:'暂时无法确认'}
}
function queueTrace(slots,interval,cache){
 const end=Array(slots).fill(0)
 const rows=Array.from({length:6},(_,i)=>{
   const arrival=i*interval
   const hit=cache&&(i===1||i===4)
   const slot=hit?-1:end.indexOf(Math.min(...end))
   const start=hit?arrival:Math.max(arrival,end[slot])
   const finish=start+(hit?20:200)
   if(!hit)end[slot]=finish
   return {arrival,start,finish,wait:start-arrival,slot,latency:finish-arrival}
 })
 const sorted=rows.map(r=>r.latency).sort((a,b)=>a-b)
 return {rows,p95:sorted[Math.ceil(.95*rows.length)-1],end:Math.max(...rows.map(r=>r.finish)),wait:rows.reduce((a,r)=>a+r.wait,0)/6}
}
const compactTable=(columns,rows)=>'<div class="wtable"><table><thead><tr>'+columns.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
labs.push(
 {
  prompt:'权重改变 1，哪一行样本的预测变化最大？',
  task:'保持图片权重 0.5，改变每千字耗时和偏置。找到让三行预测都等于实际值的一组参数，检查均方误差能否降到零。',
  controls:[['每千字耗时',3,1,7,1],['准备时间',1,0,3,1]],
  run([w,b]){
    const {rows,mse}=batchPrediction(w,b)
    return result('<div class="formula">预测 = 千字数 × '+w+' + 图片数 × 0.5 + '+b+'</div>'+compactTable(['输入','预测','实际','误差'],rows.map(r=>['['+r.a+', '+r.b+']',r.y,r.target,r.err])),
      '均方误差 '+fixed(mse,3),'权重的变化会被输入特征放大，偏置则统一加到每个预测上。第 3 行的字数最多，对字数权重最敏感。',
      [...rows.map((r,i)=>['第 '+(i+1)+' 行预测',r.y,'分钟']),['均方误差',fixed(mse,3)]])
  }
 },
 {
  prompt:'为什么历史还有空间，应用却放不下完整的一轮对话？',
  task:'固定每轮历史 160 Token。先压缩窗口，观察能保留的轮数，再固定窗口，单独改变首段与段间延迟。',
  controls:[['总窗口',1024,640,2048,64],['历史轮数',4,0,8,1],['首段 ms',400,100,900,100],['间隔 ms',120,40,240,20]],
  run([size,n,first,gap]){
    const {retained,timings,available}=requestTrace(size,n,first,gap)
    const sizes=[224,300,200,160*retained]
    const visual='<div class="math">规则与问题 224 · 证据 300 · 预留输出 200</div>'+bars(['问题','证据','输出','历史'],sizes.map(x=>x/size))
    const metrics=[['保留历史',retained,'轮'],['末段到达',timings.length?timings.at(-1):'未发送','ms']]
    if(!timings.length)return result(visual,'超出窗口 '+(-available)+' Token，停止发送','仅三项固定内容就需要 724 Token，删除历史也不够。',metrics)
    return result(visual+compactTable(['片段','到达时间'],timings.map((t,i)=>[i+1,t+' ms'])),'保留 '+retained+' / '+n+' 轮 · 末段 '+timings.at(-1)+' ms','还剩 '+(available-retained*160)+' Token。这里模拟 6 段，分段计数与 Token 数分开。',metrics)
  }
 },
 {
  prompt:'当只读查询返回 0 和超时两种结果，程序应该分别做什么？',
  task:'选择“先超时后成功”，比较不同调用上限。再固定上限为 2，对比“先超时后返回 0”和“持续超时”。哪一种能确认已满？最后用无效编号检查调用次数。',
  controls:[['课程',0,['A','B','无效编号']],['模拟响应',2,['剩余 3 个','已满','先超时后成功','持续超时','先超时后返回 0']],['调用上限',1,1,3,1]],
  run([course,scenario,budget]){
    const {log,calls,status}=toolTrace(['A','B','X'][course],scenario,budget)
    return result(compactTable(['步骤','模拟事件'],log),status+' · 实际调用 '+calls+' 次',(calls===0?'编号无效，在本地就停止了。':status==='剩余 0 个'?'查询成功，0 是有效数量，可以判断已满。':status==='暂时无法确认'?'没有收到有效数量，不能把未知当成已满。':'成功拿到数量后立即停止，即使还有调用额度。')+'仅查询动作计入上限。这是离线模拟。',
      [['实际调用',calls,'次'],['查询结果',status]])
  }
 },
 {
  prompt:'同样是 6 个请求，多开一个工作槽能节省多少排队时间？',
  task:'先比较一个和两个工作槽，再打开缓存。观察平均排队和最慢请求的响应时长。所有时间单位均为毫秒。',
  controls:[['工作槽',1,1,4,1],['到达间隔',50,0,250,25],['缓存',0,['全部未命中','第 2、5 条命中']]],
  run([slots,interval,cache]){
    const {rows,p95,end,wait}=queueTrace(slots,interval,cache)
    const chart=rows.map((r,j)=>'<div class="qline"><b>R'+(j+1)+'</b><div><i style="left:'+100*r.arrival/end+'%;width:'+100*r.wait/end+'%"></i><span style="left:'+100*r.start/end+'%;width:'+100*(r.finish-r.start)/end+'%"></span></div><small>'+r.finish+'</small></div>').join('')
    return result('<p class="hint">浅橙表示等待，紫色表示执行。右侧是完成时刻。</p>'+chart+compactTable(['请求','工作槽','等待','响应时长'],rows.map((r,i)=>[i+1,r.slot<0?'缓存':r.slot+1,r.wait,r.latency])),
      '平均等待 '+fixed(wait,1)+' ms · P95 '+p95+' ms','每次生成固定 200 ms。命中缓存只需 20 ms，不占用工作槽。6 条样本用最近秩计算的 P95 等于最大响应时长。',
      [['平均等待',fixed(wait,1),'ms'],['P95 响应时长',p95,'ms']])
  }
 })
