// 教学用单层自回归 Transformer。每个矩阵是一组行，按位置存储。
// 所有训练数据和参数均留在本地。反向传播沿本次前向计算记录的操作逆序进行。
const TinyTransformer = (() => {
  const vocabulary = ['小林','小周','小陈','上午','下午','晚上','学','音乐','美术','编程']
  const samples = []
  for (let person=0;person<3;person++) {
    for (let time=0;time<3;time++) {
      samples.push({ids:[person,3+time,6],target:7+person,held:person===time})
    }
  }
  const dims = {E:[10,6],Q1:[6,3],K1:[6,3],V1:[6,3],Q2:[6,3],K2:[6,3],V2:[6,3],
    O:[6,6],up:[6,12],down:[12,6],vocab:[6,10]}
  const map=(m,fn)=>m.map((row,i)=>row.map((x,j)=>fn(x,i,j)))
  const zeros=m=>m.map(row=>Array(row.length).fill(0))
  const sum=row=>row.reduce((a,b)=>a+b,0)
  const make=(r,c,f)=>Array.from({length:r},(_,i)=>Array.from({length:c},(_,j)=>f(i,j)))
  const argmax=row=>row.indexOf(Math.max(...row))
  function random(seed){
    let n=seed>>>0
    return ()=>((n=(Math.imul(1664525,n)+1013904223)>>>0)/4294967296)
  }
  function initialize(seed=42){
    const rand=random(seed),w={}
    for(const [key,[r,c]] of Object.entries(dims)){
      const scale=Math.sqrt(6/(r+c))
      w[key]=make(r,c,()=>scale*(2*rand()-1))
    }
    return w
  }
  const emptyParams=weights=>Object.fromEntries(Object.entries(weights).map(([k,m])=>[k,zeros(m)]))
  function normalized(row){
    const max=Math.max(...row),e=row.map(x=>Math.exp(x-max)),total=sum(e)
    return e.map(v=>v/total)
  }
  function position(i,j){
    const angle=i/(10000**(2*Math.floor(j/2)/6))
    return (j%2?Math.cos(angle):Math.sin(angle))*.35
  }
  // 一次前向计算。如传入 gradient，将最后位置的交叉熵梯度累加至该对象。
  function forward(weights,ids,target,gradient,settings={}){
    const tape=[]
    function node(data,backward){
      const output={v:data}
      if(gradient){
        output.d=zeros(data)
        if(backward)tape.push(()=>backward(output.d))
      }
      return output
    }
    const param=name=>({v:weights[name],d:gradient?.[name]})
    function multiply(a,b){
      const inner=a.v[0].length
      const m=make(a.v.length,b.v[0].length,(i,j)=>{
        let z=0
        for(let k=0;k<inner;k++)z+=a.v[i][k]*b.v[k][j]
        return z
      })
      return node(m,g=>{
        for(let i=0;i<g.length;i++)for(let j=0;j<g[i].length;j++)for(let k=0;k<inner;k++){
          a.d[i][k]+=g[i][j]*b.v[k][j]
          b.d[k][j]+=g[i][j]*a.v[i][k]
        }
      })
    }
    function add(a,b){
      return node(map(a.v,(x,i,j)=>x+b.v[i][j]),g=>g.forEach((r,i)=>r.forEach((v,j)=>{
        a.d[i][j]+=v;b.d[i][j]+=v
      })))
    }
    function norm(a){
      const inv=[]
      const y=a.v.map((r,i)=>{
        const mean=sum(r)/r.length
        inv[i]=1/Math.sqrt(sum(r.map(x=>(x-mean)**2))/r.length+1e-5)
        return r.map(x=>(x-mean)*inv[i])
      })
      return node(y,g=>g.forEach((r,i)=>{
        const mean=sum(r)/r.length,proj=sum(r.map((v,j)=>v*y[i][j]))/r.length
        r.forEach((v,j)=>{a.d[i][j]+=inv[i]*(v-mean-y[i][j]*proj)})
      }))
    }
    function head(h,n){
      const q=multiply(h,param('Q'+n)),k=multiply(h,param('K'+n)),v=multiply(h,param('V'+n))
      const scores=make(ids.length,ids.length,(i,j)=>sum(q.v[i].map((x,t)=>x*k.v[j][t]))/Math.sqrt(3))
      const masked=map(scores,(x,i,j)=>settings.mask!==false&&j>i?-Infinity:x)
      const att=masked.map(normalized)
      const a=node(att,g=>g.forEach((r,i)=>{
        const avg=sum(r.map((v,j)=>v*att[i][j]))
        r.forEach((v0,j)=>{
          const delta=att[i][j]*(v0-avg)/Math.sqrt(3)
          for(let t=0;t<3;t++){
            q.d[i][t]+=delta*k.v[j][t]
            k.d[j][t]+=delta*q.v[i][t]
          }
        })
      }))
      const value=multiply(a,v)
      const out=settings.mute===n?node(zeros(value.v)):value
      return {out,view:{q:q.v,k:k.v,v:v.v,scores,masked,att,result:out.v}}
    }
    const embed=node(ids.map(id=>weights.E[id]),g=>g.forEach((r,i)=>r.forEach((x,j)=>{gradient.E[ids[i]][j]+=x})))
    const pos=node(make(ids.length,6,(i,j)=>settings.position===false?0:position(i,j)))
    const x=add(embed,pos),input=norm(x)
    const heads=[head(input,1),head(input,2)]
    const concat=node(input.v.map((_,i)=>heads.flatMap(h=>h.out.v[i])),g=>g.forEach((r,i)=>r.forEach((v,j)=>{
      heads[Math.floor(j/3)].out.d[i][j%3]+=v
    })))
    const mix=multiply(concat,param('O')),res=add(x,mix),pre=norm(res)
    const expand=multiply(pre,param('up'))
    const activated=node(map(expand.v,x=>Math.max(0,x)),g=>g.forEach((r,i)=>r.forEach((v,j)=>{
      if(expand.v[i][j]>0)expand.d[i][j]+=v
    })))
    const ff=multiply(activated,param('down'))
    const after=settings.skipFF?res:add(res,ff)
    const final=norm(after),all=multiply(final,param('vocab')),last=ids.length-1
    const logits=all.v[last],probs=normalized(logits)
    const peak=Math.max(...logits)
    const loss=target==null?null:peak-logits[target]+Math.log(sum(logits.map(s=>Math.exp(s-peak))))
    if(gradient){
      all.d[last]=probs.map((p,j)=>p-Number(j===target))
      for(let t=tape.length-1;t>=0;t--)tape[t]()
    }
    return {embed:embed.v,pos:pos.v,x:x.v,input:input.v,heads:heads.map(h=>h.view),concat:concat.v,
      mix:mix.v,res:res.v,pre:pre.v,expand:expand.v,activated:activated.v,ff:ff.v,after:after.v,
      final:final.v,all:all.v,logits,probs,loss}
  }
  function evaluate(weights,options={}){
    const rows=samples.map(s=>{
      const {probs,loss}=forward(weights,s.ids,s.target,null,options)
      const predicted=argmax(probs)
      return {...s,loss,predicted,correct:predicted===s.target,confidence:probs[s.target]}
    })
    const stats=part=>({loss:sum(part.map(r=>r.loss))/part.length,hits:part.filter(r=>r.correct).length,total:part.length})
    return {rows,train:stats(rows.filter(r=>!r.held)),test:stats(rows.filter(r=>r.held))}
  }
  function create(seed=42){
    const weights=initialize(seed)
    const {train,test}=evaluate(weights)
    return {seed,weights,m:emptyParams(weights),v:emptyParams(weights),epoch:0,history:[{train,test}]}
  }
  function train(model,rate=.025){
    const {weights,m,v}=model
    const grad=emptyParams(weights),data=samples.filter(s=>!s.held)
    for(const s of data)forward(weights,s.ids,s.target,grad)
    const t=++model.epoch
    for(const key of Object.keys(weights)){
      const w=weights[key]
      for(let i=0;i<w.length;i++)for(let j=0;j<w[i].length;j++){
        const g=grad[key][i][j]/data.length
        m[key][i][j]=.9*m[key][i][j]+.1*g
        v[key][i][j]=.999*v[key][i][j]+.001*g*g
        const first=m[key][i][j]/(1-.9**t),second=v[key][i][j]/(1-.999**t)
        w[i][j]-=rate*first/(Math.sqrt(second)+1e-8)
      }
    }
    const {train,test}=evaluate(weights)
    model.history.push({train,test,rate})
  }
  function sample(logits,temp,k,u){
    const order=logits.map((_,i)=>i).sort((a,b)=>logits[b]-logits[a]||a-b)
    const kept=order.slice(0,k)
    const probs=normalized(logits.map((x,j)=>kept.includes(j)?x/temp:-Infinity))
    let left=0,choice=kept[0]
    for(let j=0;j<probs.length;j++){
      if(u<left+probs[j]){choice=j;break}
      left+=probs[j]
    }
    return {probs,order,choice}
  }
  return {vocabulary,samples,dims,initialize,emptyParams,forward,evaluate,create,train,normalized,sample,argmax}
})()
if(typeof module!=='undefined'&&module.exports)module.exports=TinyTransformer
