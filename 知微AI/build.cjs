const fs = require('node:fs')
const path = require('node:path')
const read = file => fs.readFileSync(path.join(__dirname,file),'utf8')
const generated=path.join(__dirname,'project-files.js')
const previous=fs.existsSync(generated)?JSON.parse(read('project-files.js').replace(/^const projectFiles = /,'')):[]
const normalize=s=>s.replace(/\r\n/g,'\n')
const projectFiles=['baseline.py','classifier.py','retrieval.py','AnswerCheck.java'].map(file=>{
  const solution=read('projects/'+file)
  const starter=solution.replace(/^([ \t]*)(?:#|\/\/) BEGIN TODO[^\n]*\n[\s\S]*?^\1(?:#|\/\/) END TODO[^\n]*/gm,
    (_,indent)=>indent+(file.endsWith('.py')?'raise NotImplementedError("TODO 请补全此函数")':'throw new UnsupportedOperationException("TODO 请补全校验逻辑");'))
  if(starter===solution || starter.includes('BEGIN TODO'))throw Error('起步代码缺少替换标记 '+file)
  const folder=path.join(__dirname,'projects','starter')
  fs.mkdirSync(folder,{recursive:true})
  const target=path.join(folder,file)
  if(fs.existsSync(target)){
    const current=normalize(fs.readFileSync(target,'utf8'))
    if(current!==normalize(starter)&&current!==normalize(previous.find(p=>p.file===file)?.starter||'')){
      throw Error('起步文件有本地改动，请先另存自己的解法，再恢复模板 '+target)
    }
  }
  return {file,starter,solution}
})
for(const {file,starter} of projectFiles)fs.writeFileSync(path.join(__dirname,'projects','starter',file),starter)
fs.writeFileSync(generated,'const projectFiles = '+JSON.stringify(projectFiles,null,2)+'\n')
const tutorials=['tree.py','convolution.py','rope.py','rerank.py','mini_bpe.py','next_token.py','answer_mask.py','card_model.py']
const tutorialCode=Object.fromEntries(tutorials.map(f=>[f,read('tutorials/'+f)]))
fs.writeFileSync(path.join(__dirname,'tutorial-code.js'),'const tutorialCode = '+JSON.stringify(tutorialCode,null,2)+'\n')
const examples = read('practice.py').split(/(?=^# 单元 \d+)/m).slice(1).map(s=>s.trim())
if(examples.length!==8)throw Error('需要 8 个练习')
const engineering=read('engineering.py').split(/(?=^# 阶段 \d+)/m).slice(1).map(s=>s.trim())
if(engineering.length!==4)throw Error('需要 4 个工程练习')
const ids=[1,2,4,5,6,7,8,10]
examples.forEach((s,i)=>{ const stage=String(ids[i]).padStart(2,'0')
  examples[i]=s.replace(/^# 单元 \d+/, '# 阶段 '+stage).replace(/^print\("\d{2} /m,'print("'+stage+' ') })
examples.push(...engineering)
const deep = read('deep_practice.py').split(/(?=^# 专题 \d+)/m).slice(1).map(s=>s.trim())
if(deep.length!==8)throw Error('需要 8 个专题练习')
fs.writeFileSync(path.join(__dirname,'examples.js'),'const examples = '+JSON.stringify(examples,null,2)+'\nconst deepExamples = '+JSON.stringify(deep,null,2)+'\nconst replaySource = '+JSON.stringify(read('replay_transformer.py'))+'\n')
const html = read('index.html')
 .replace(/<link rel="stylesheet" href="([^"]+)">/g,(_,file)=>'<style>\n'+read(file)+'\n</style>')
 .replace(/<script src="([^"]+)"><\/script>/g,(_,file)=>'<script>\n'+read(file)+'\n</script>')
fs.writeFileSync(path.join(__dirname,'../开始学习.html'),html)
console.log('已构建单文件课程，字符数',html.length)
