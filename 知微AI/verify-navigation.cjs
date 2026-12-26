// 可选浏览器回归检查。使用独立的临时浏览器上下文，不读写日常学习档案。
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const assert=require('node:assert/strict')

async function labChecks(page,go){
  const click=action=>page.locator('[data-do="'+action+'"]').click()
  const note=page.locator('#note')
  const trials=await page.evaluate(()=>{
    state=fresh()
    save()
    return pathOrder.map((id,n)=>[id,labGuides[n].correct])
  })
  for(const [id,answer] of trials){
    await go('lab/'+id)
    await click('guess:'+id+':'+((answer+1)%3))
    await click('preset:'+id+':0')
    await click('snap:'+id)
    await click('swap:'+id+':1')
    await click('snap:'+id)
    assert.ok(await page.locator('#compare .lg-metric').count()>=2)
    await note.fill('第 '+id+' 组 <测试>')
    assert.equal(await page.evaluate(i=>percent(i),id),0)
  }
  await page.reload()
  await go('review')
  assert.equal(await page.locator('[href$="/predict"]').count(),12)
  for(const [id,answer] of trials){
    await page.locator('[href="#lab/'+id+'/predict"]').click()
    await click('guess:'+id+':'+answer)
    assert.equal(await note.inputValue(),'第 '+id+' 组 <测试>')
    assert.equal(await page.locator('#compare .lg-row').count(),2)
    await go('review')
  }
  assert.equal(await page.locator('[href$="/predict"]').count(),0)
  await go('profile')
  assert.equal(await page.locator('.librow[href^="#lab/"]').count(),12)
  await go('lab/0')
  await click('snap:0')
  assert.equal(await page.locator('#compare .lg-row').count(),2)
  await click('log:0')
  await page.waitForURL(/#quiz\/0$/)
  assert.equal(await page.evaluate(()=>percent(0)),20)
  assert.equal(await page.evaluate(()=>state.labDrafts[0]),undefined)
  await go('lab/0')
  await note.fill('保留我')
  await go('profile')
  page.once('dialog',d=>d.dismiss())
  await click('replay:0:0')
  assert.equal(await page.evaluate(()=>state.labDrafts[0].note),'保留我')
  page.once('dialog',d=>d.accept())
  await click('replay:0:0')
  await page.waitForURL(/#lab\/0\/replay$/)
  await page.waitForFunction(()=>document.activeElement.id==='compare')
  assert.equal(await note.inputValue(),'第 0 组 <测试>')
  await click('restoreGroup:0:0')
  assert.equal(await page.locator('input[data-j="0"]').inputValue(),'50')
  await click('removeGroup:0:1')
  assert.deepEqual(await page.evaluate(()=>state.records[0][0].samples),[[50],[75]])
  assert.deepEqual(await page.evaluate(()=>state.labDrafts[0].samples),[[50]])
  await go('lab/1')
  await click('removeGroup:1:1')
  await click('reset:1')
  const change=async(j,v)=>page.locator('input[data-j="'+j+'"]').evaluate((el,value)=>{
    el.value=value
    el.dispatchEvent(new Event('input',{bubbles:true}))
  },v)
  await change(0,19)
  await change(1,8)
  const near=await page.locator('#out .result').innerText()
  assert.match(near,/3 − /)
  assert.ok(Math.abs(Number(near.split('损失 = ')[1])/(10*.05**16)-1)<.0001)
  await change(0,20)
  await change(1,2)
  await click('snap:1')
  const trialsUI=page.locator('#compare .lg-trial')
  assert.equal(await trialsUI.count(),2)
  const before=await page.evaluate(()=>JSON.stringify(state.labDrafts[1]))
  await trialsUI.first().locator('summary').click()
  assert.match(await trialsUI.first().innerText(),/学习率 η.*0\.20/)
  assert.deepEqual(await trialsUI.first().locator('.lg-line:nth-child(3) span').allTextContents(),['0','0'])
  assert.equal(await page.evaluate(()=>JSON.stringify(state.labDrafts[1])),before)
  const footer=await page.locator('footer').innerText()
  await page.evaluate(()=>{window.originalSetItem=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw new Error('模拟空间不足')}})
  await note.fill('临时观察')
  assert.match(await page.locator('#lg-save').innerText(),/仅本次/)
  assert.match(await page.locator('footer').innerText(),/导出备份/)
  await page.evaluate(()=>{Storage.prototype.setItem=window.originalSetItem;delete window.originalSetItem})
  await note.fill('恢复写入后的观察')
  assert.equal(await page.locator('#lg-save').innerText(),'草稿已保存')
  assert.equal(await page.locator('footer').innerText(),footer)
  await page.reload()
  assert.equal(await note.inputValue(),'恢复写入后的观察')
  await go('profile')
  const expected=await page.evaluate(()=>JSON.stringify(state))
  const pending=page.waitForEvent('download')
  await click('export')
  const download=await pending
  const chunks=[]
  for await(const chunk of await download.createReadStream())chunks.push(chunk)
  const buffer=Buffer.concat(chunks)
  assert.equal(JSON.stringify(JSON.parse(buffer)),expected)
  await page.evaluate(()=>{state=fresh();save();route()})
  const chooser=page.waitForEvent('filechooser')
  await click('import')
  page.once('dialog',d=>d.accept())
  await (await chooser).setFiles({name:download.suggestedFilename(),mimeType:'application/json',buffer})
  await page.waitForFunction(saved=>JSON.stringify(state)===saved,expected)
  await page.reload()
  assert.equal(await page.evaluate(()=>JSON.stringify(state)),expected)
  await go('lab/1')
  await go('home')
  const resume=page.locator('.pathbuttons a[href="#lab/1"]')
  assert.equal(await resume.count(),1)
  assert.equal((await resume.innerText()).trim(),'继续草稿')
  assert.match(await page.locator('.pathnode[aria-pressed="true"]').innerText(),/有草稿/)
  await page.setViewportSize({width:375,height:812})
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
  await resume.click()
  await page.waitForURL(/#lab\/1$/)
  assert.equal(await note.inputValue(),'恢复写入后的观察')
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
  console.log('学习地图草稿续做和 375px 窄屏检查通过')
  console.log('模拟写入失败、恢复保存、导出备份和重新导入通过')
  console.log('12 个阶段实验预测、错题回看、草稿恢复和已保存对照复现通过')
}

async function checkDownloads(page,go){
  async function checkFile(selector,name,expected){
    const button=page.locator(selector)
    const folded=button.locator('xpath=ancestor::details[not(@open)]')
    while(await folded.count())await folded.first().locator(':scope > summary').click()
    const pending=page.waitForEvent('download')
    await button.click()
    const file=await pending
    assert.equal(file.suggestedFilename(),name)
    const parts=[]
    for await(const part of await file.createReadStream())parts.push(part)
    assert.ok(expected&&expected.length>20)
    assert.equal(Buffer.concat(parts).toString(),expected)
  }
  const bundles=await page.evaluate(()=>({pathOrder,examples,deepExamples,projectFiles,tutorialCode,replaySource}))
  for(const [n,id] of bundles.pathOrder.entries()){
    await go('lab/'+id)
    const stage=String(n+1).padStart(2,'0')
    assert.ok(bundles.examples[id].startsWith('# 阶段 '+stage))
    await checkFile('[data-do="python:'+id+'"]','practice-'+stage+'.py',bundles.examples[id]+'\n')
  }
  for(const [n,source] of bundles.deepExamples.entries()){
    await go('deep/'+n)
    await checkFile('[data-do="practice:'+n+'"]','deep-0'+(n+1)+'.py',source+'\n')
  }
  for(let n=0;n<10;n++){
    await go('tutorial/'+n)
    const selector='.btn[data-tt-download="'+n+'"]'
    const name=(await page.locator(selector).innerText()).trim().split(/\s+/).at(-1)
    await checkFile(selector,name,bundles.tutorialCode[name])
    const shortcut=selector.replace('.btn','.plain')
    if(await page.locator(shortcut).count())await checkFile(shortcut,name,bundles.tutorialCode[name])
  }
  for(const [n,bundle] of bundles.projectFiles.entries()){
    await go('project/'+n)
    for(const kind of ['starter','solution'])await checkFile('[data-action="'+kind+'"]',bundle.file,bundle[kind])
  }
  await go('transformer')
  await checkFile('[data-work="replay"]','replay_transformer.py',bundles.replaySource)
  console.log('39 个主要下载入口及实验快捷下载的文件名与内容通过')
}

async function check(page){
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(5000)
  await page.goto(pathToFileURL(path.resolve(__dirname,'../开始学习.html')).href)
  const go=hash=>page.evaluate(hash=>{history.replaceState({},'','#'+hash);route()},hash)
  const count=await page.evaluate(()=>{
    const template=document.createElement('template')
    let total=0
    for(const [n,id] of pathOrder.entries()){
      // 三进制每一位依次表示一道题未答、答错、答对。
      for(let mask=0;mask<3**5;mask++){
        const marks=Array.from({length:5},(_,j)=>Math.floor(mask/3**j)%3)
        state=fresh()
        state.connectionAnswers={[id]:Connections.get(id).answer}
        marks.forEach((v,j)=>{
          if(v)state.answers[id+'-'+j]=(question(id,j).correct+(v===1?1:0))%3
        })
        const pass=marks[4]===2&&marks.filter(v=>v===2).length>=4
        if(passed(id)!==pass||percent(id)!==(pass?20:0))throw Error('判分错误 '+id+' '+marks)
        const expect=target=>{
          template.innerHTML=quizSummary(id)
          const b=template.content.querySelector('.primary')
          if((b.dataset.do||b.getAttribute('href'))!==target)throw Error('应前往 '+target+'，作答 '+marks)
        }
        if(!pass){
          const j=marks.includes(0)?marks.indexOf(0):marks[4]===1?4:marks.indexOf(1)
          expect('focusq:'+id+':'+j)
        }else{
          for(let j=0;j<3;j++){
            expect('#lesson/'+id+'/'+j)
            state.read[id+'-'+j]=true
          }
          expect('#lab/'+id)
          state.records[id]=[{text:'ok',summary:'ok',date:'today'}]
          if(percent(id)!==100)throw Error('完成度错误 '+id+' '+marks)
          expect(n===11?'#challenge':'#lesson/'+pathOrder[n+1]+'/0')
        }
        total++
      }
    }
    state=fresh()
    save()
    return total
  })
  assert.equal(count,2916)

  // 通过实际按钮触发事件，确认串讲题与案例题各自记录答案。
  await go('lesson/0/0')
  await page.locator('[data-case] [data-choice]').first().click()
  const initial=await page.evaluate(()=>state.caseAnswers)
  assert.equal(Object.keys(initial).length,1)
  const stages=await page.evaluate(()=>pathOrder.map(id=>[id,Connections.get(id).answer]))
  const choose=(id,n)=>page.locator('[data-connect="'+id+'"][data-cn-choice="'+n+'"]').click()
  for(const [id,a] of stages){
    await go('quiz/'+id+'/connect')
    assert.equal(await page.evaluate(()=>document.activeElement.id),'connect-'+id)
    await choose(id,(a+1)%3)
    assert.equal(await page.evaluate(id=>percent(id),id),0)
  }
  await page.reload()
  await go('review')
  assert.equal(await page.locator('.cn-card').count(),12)
  for(const [id,a] of stages)await choose(id,a)
  assert.equal(await page.locator('.cn-card').count(),0)
  assert.deepEqual(await page.evaluate(()=>state.caseAnswers),initial)

  const recalls=await page.evaluate(()=>{
    for(const [i,t] of tutorialContent.entries()){
      history.replaceState({},'','#tutorial/'+i+'/quiz')
      route()
      for(const [j,q] of t.quiz.entries()){
        const id='tt-question-'+i+'-'+j,lab=document.querySelector('#tt-lab')
        document.querySelector('[data-tt-answer="'+i+'-'+j+'-'+((q[2]+1)%3)+'"]').click()
        document.querySelector('#'+id+' .tt-recall').click()
        const chapter='tt-chapter-'+Tutorials.reviewSections[i][j]
        if(document.activeElement.id!==chapter)throw Error('错位 '+id)
        document.querySelector('#'+chapter+' .tt-return').click()
        if(document.activeElement.id!==id||document.querySelector('#tt-lab')!==lab)throw Error('回看后状态丢失 '+id)
      }
    }
    return Tutorials.mistakes().length
  })
  assert.equal(recalls,30)
  await go('review')
  await page.locator('[href="#tutorial/8/recall/1"]').click()
  await page.waitForFunction(()=>document.activeElement.id==='tt-chapter-3')
  await page.locator('.tt-return').first().click()
  assert.equal(await page.evaluate(()=>document.activeElement.id),'tt-question-8-1')
  await go('advance/0/0')
  const answer=await page.evaluate(()=>advancedContent[0].lessons[0][6])
  for(const value of [answer,answer+1]){
    await page.locator('.apcheck input').fill(String(value))
    await page.locator('.apcheck button').click()
  }
  await page.reload()
  assert.match(await page.locator('.apcheck small').innerText(),/曾答对 · 待复习/)
  await go('academy')
  await page.locator('.apintro a[href="#advance/0/0/review"]').click()
  await page.waitForFunction(()=>document.activeElement.matches('.apcheck input'))
  await page.locator('.apcheck input').fill(String(answer))
  await page.locator('.apcheck button').click()
  assert.equal(await page.locator('.apcheck small').innerText(),'已答对')
  await page.evaluate(()=>{state=fresh();save()})
  await go('quiz/0')
  const wrong=await page.evaluate(()=>(question(0,0).correct+1)%3)
  const row=page.locator('#q0-0')
  await row.locator('.option').nth(wrong).press('Enter')
  assert.equal(await page.evaluate(()=>document.activeElement.className),'feedback')
  assert.equal(await row.locator('.option:disabled').count(),3)
  assert.match(await row.locator('.feedback').innerText(),/正确答案/)
  await page.keyboard.press('Tab')
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.do),'retry:0:0')
  await go('review')
  await row.locator('.readrecall').press('Enter')
  await page.locator('.readback').press('Enter')
  await page.waitForURL(/#review\/0\/0$/)
  assert.equal(await page.evaluate(()=>document.activeElement.id),'q0-0')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.do),'answer:0:0:0')
  await row.locator('.option').nth(await page.evaluate(()=>question(0,0).correct)).press('Enter')
  assert.equal(await row.count(),0)
  assert.match(await page.locator('#toast').innerText(),/已移出错题本/)
  assert.equal(await page.evaluate(()=>document.activeElement.tagName),'H1')
  console.log('键盘作答、错题回看、返回原题与清空错题本通过')
  await go('challenge')
  await page.locator('#reflection').fill('超时和已满不同')
  for(const [n,v] of [0,1,2,0,1,2,1,1,2,1].entries()){
    await page.locator('[data-do="case:'+n+':'+v+'"]').press('Enter')
    if(n<9)assert.equal(await page.evaluate(()=>document.activeElement.dataset.do),'case:'+(n+1)+':0')
  }
  assert.match(await page.locator('#final-score').innerText(),/90 分.*第 8 题/)
  assert.equal(await page.locator('.q .feedback').count(),10)
  assert.match(await page.locator('#final-7 .feedback').innerText(),/超时表示没有/)
  await page.locator('[data-do=fixcases]').press('Enter')
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.do),'case:7:0')
  await page.keyboard.press('Enter')
  assert.match(await page.locator('#final-score').innerText(),/100 分.*已通过/)
  await page.reload()
  assert.equal(await page.locator('#reflection').inputValue(),'超时和已满不同')
  console.log('结课挑战必答条件、逐题依据、错题重答与复盘保留通过')
  await go('lab/0')
  await page.locator('input[data-j="0"]').press('End')
  await page.locator('[data-do="snap:0"]').click()
  await page.locator('input[data-j="0"]').press('Home')
  await page.locator('[data-do="snap:0"]').click()
  const comparison=await page.locator('#compare').innerText()
  assert.match(comparison,/精确率[\s\S]*无定义[\s\S]*50%/)
  assert.match(comparison,/召回率[\s\S]*0%[\s\S]*100%/)
  await go('lab/4')
  await page.locator('input[data-j="0"]').press('Home')
  assert.match(await page.locator('#out').innerText(),/＜0.05%/)
  await go('lesson/5/1')
  assert.match(await page.locator('#app').innerText(),/3\.34.*3\.3395/)
  await go('lab/5')
  await page.locator('[data-do="preset:5:0"]').click()
  assert.match(await page.locator('#out .result').innerText(),/3\.3395/)
  await go('lab/10')
  await page.locator('input[data-j="2"]').press('ArrowRight')
  await page.locator('select[data-j="1"]').selectOption('4')
  assert.match(await page.locator('#out').innerText(),/剩余 0 个.*实际调用 2 次/)
  await page.locator('select[data-j="1"]').selectOption('3')
  assert.match(await page.locator('#out').innerText(),/暂时无法确认.*实际调用 2 次/)
  const diagnostics=await page.evaluate(()=>{
    const original=state
    state=fresh()
    const result=[]
    try{
      for(const id of pathOrder){
        const key=id+'-4',q=question(id,4)
        state.wrong[key]=true
        for(let n=0;n<3;n++){
          state.answers[key]=n
          const panel=document.createElement('div')
          panel.innerHTML=item(id,4)
          if(n===q.correct){
            if(panel.querySelector('.transfer-hint'))throw Error('正确答案误显示诊断')
          }else{
            const text=panel.querySelector('.transfer-hint').textContent
            if(!review().includes(text))throw Error('错题回看缺少提示')
            result.push(text)
          }
        }
      }
    }finally{state=original}
    return result
  })
  assert.equal(new Set(diagnostics).size,24)
  await go('quiz/0')
  await page.locator('[data-do="answer:0:4:0"]').click()
  const follow=page.locator('#q0-4 .feedback')
  await follow.locator('summary').first().click()
  await follow.locator('summary').last().click()
  assert.match(await follow.innerText(),/误报 0\.51/)
  await go('lab/2')
  const points=page.locator('.knn-votes')
  for(const k of [1,3,5,7,9,11,13,15]){
    await page.locator('input[data-j="0"]').evaluate((el,k)=>{
      el.value=k
      el.dispatchEvent(new Event('input',{bubbles:true}))
    },k)
    assert.equal(await points.count(),8)
    assert.equal(await points.locator('tbody tr').count(),8*k)
    const right=await points.locator('summary').filter({hasText:'正确'}).count()
    assert.ok((await page.locator('#out .result').innerText()).includes('验证 '+right*12.5+'%'))
    if(k===1||k===5){
      if(k===1)await points.first().locator('summary').click()
      assert.ok(await points.first().locator('table').isVisible())
      assert.ok((await points.first().innerText()).includes(k===1?'紫 0 票，橙 1 票':'紫 4 票，橙 1 票'))
      assert.match(await points.first().locator('tbody tr').first().innerText(),/4, 4.*0\.5/)
    }
  }
  await go('lab/7')
  await page.locator('select[data-j="0"]').selectOption('5')
  assert.match(await page.locator('#out .match').first().innerText(),/R4.*0\.548/)
  await page.locator('select[data-j="0"]').selectOption('6')
  await page.locator('input[data-j="1"]').press('End')
  assert.equal(await page.locator('#out .match').count(),0)
  assert.match(await page.locator('#out').innerText(),/没有正分候选/)
  await page.locator('#out summary').click()
  assert.match(await page.locator('#out').innerText(),/R4.*教学楼二楼/)
  await go('lab/3')
  const steps=page.locator('input[data-j="1"]')
  await steps.press('Home')
  await steps.press('ArrowRight')
  const lastRow=page.locator('#out tr').last()
  assert.match(await lastRow.innerText(),/0\.5\s+1 \/ 0 错误/)
  await steps.press('ArrowRight')
  assert.match(await lastRow.innerText(),/0\.25\s+0 \/ 0 正确/)
  await go('library')
  await page.locator('#search').fill('短回答最怕')
  await page.locator('[data-do="view:6"]').press('Enter')
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.do),'view:6')
  const chapterLink=page.locator('#found a[href="#tutorial/6/chapter-3"]')
  assert.equal(await chapterLink.locator('mark').innerText(),'短回答最怕')
  await chapterLink.click()
  await page.waitForURL(/#tutorial\/6\/chapter-3$/)
  assert.equal(await page.evaluate(()=>document.activeElement.id),'tt-chapter-3')
  await page.reload()
  assert.equal(await page.evaluate(()=>document.activeElement.id),'tt-chapter-3')
  await go('tutorial/6/chapter-5')
  assert.ok(await page.locator('#search').isVisible())
  for(const key of ['lesson/0/0','advance/0/0','deep/0','tutorial/6']){
    await go(key)
    const memo='记录 <例题> & '+key+' 末尾关键词'
    await page.locator('textarea[data-note]').fill(memo)
    await go('library')
    await page.locator('[data-do="view:4"]').click()
    await page.locator('#search').fill('末尾关键词')
    const hit=page.locator('#found a[href="#'+key+'/notes"]')
    assert.equal(await hit.locator('mark').innerText(),'末尾关键词')
    await hit.click()
    await page.waitForFunction(()=>document.activeElement.classList.contains('notes'))
    await page.keyboard.press('Tab')
    assert.equal(await page.evaluate(()=>document.activeElement.value),memo)
    const heading=await page.locator('#app h1').first().textContent()
    assert.ok((await page.title()).includes(heading.trim()))
  }
  await page.reload()
  assert.equal(await page.evaluate(()=>document.activeElement.className),'notes')
  await go('lesson/0/0')
  await page.locator('[data-do="finish:0:0"]').press('Enter')
  await page.waitForFunction(()=>document.activeElement.matches('#app h1'))
  assert.equal(await page.locator('#header [aria-current=page]').getAttribute('href'),'#home')
  await page.keyboard.press('Tab')
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.do),'star:lesson/0/1')
  await go('lesson/0/1/case/review')
  assert.equal(await page.evaluate(()=>document.activeElement.id),'worked')
  await go('deep/2')
  for(const [j,v] of [29,120].entries()){
    await page.locator('[data-param="'+j+'"]').evaluate((el,v)=>{
      el.value=v
      el.dispatchEvent(new Event('input',{bubbles:true}))
    },v)
  }
  const loss=page.locator('#deepvisual .calc')
  assert.match(await loss.innerText(),/损失 0\.04 → 0\.000064/)
  await page.locator('[data-param="1"]').press('ArrowRight')
  assert.match(await loss.innerText(),/损失 0\.04 → 0\s/)
  await checkDownloads(page,go)
  await page.setViewportSize({width:320,height:740})
  await go('home')
  await page.locator('[data-map="stage:2"]').press('Enter')
  assert.ok(await page.evaluate(()=>document.activeElement===document.querySelector('#routeview h2')))
  await page.keyboard.press('Tab')
  assert.ok(await page.evaluate(()=>!!document.activeElement.closest('#routeview')))
  await go('transformer')
  await page.locator('[data-work="tab:0"]').click()
  await page.locator('[data-work="auto"]').press('Enter')
  await page.waitForFunction(()=>state.workshop.rates.length>=2)
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.work),'auto')
  await page.keyboard.press('Enter')
  assert.equal(await page.locator('[data-work="auto"]').innerText(),'连续训练')
  await page.locator('[data-work="tab:1"]').click()
  await page.locator('[data-work="step:0"]').press('Enter')
  await page.locator('[data-work="next"]').press('Enter')
  await page.keyboard.press('Enter')
  assert.equal(await page.evaluate(()=>state.workshop.step),2)
  await page.locator('[data-work="step:8"]').click()
  await page.locator('[data-point]').press('End')
  assert.equal(await page.locator('[data-point]').getAttribute('aria-valuetext'),'0.99')
  await go('advance/1/0')
  await page.locator('[data-ap="0"]').press('Home')
  assert.equal(await page.locator('[data-ap="0"]').getAttribute('aria-valuetext'),'0.01')
  const audit=await page.evaluate(()=>{
    const links=new Set(['home']),issues=[]
    let sliders=0
    for(const h of links){
      history.replaceState({},'','#'+h)
      route()
      if(!app.classList.contains(h.split('/')[0]))issues.push('意外跳转 '+h)
      if(document.documentElement.scrollWidth>innerWidth)issues.push('页面溢出 '+h)
      for(const el of app.querySelectorAll('input[type=range][data-j],input[type=range][data-param]')){
        sliders++
        if(!el.labels.length||!el.getAttribute('aria-label')||
           el.getAttribute('aria-valuetext')!==el.closest('label').querySelector('output').textContent)issues.push('滑块 '+h)
      }
      for(const link of document.querySelectorAll('a[href^="#"]'))if(link.hash)links.add(link.hash.slice(1))
    }
    return {pages:links.size,sliders,issues}
  })
  assert.deepEqual(audit.issues,[])
  assert.ok(audit.pages>=190&&audit.sliders>=28)
  await go('lab/0')
  const threshold=page.getByRole('slider',{name:'提醒阈值'})
  await threshold.press('Home')
  await threshold.press('ArrowRight')
  assert.equal(await threshold.getAttribute('aria-valuetext'),'0.01')
  console.log(audit.pages+' 条窄屏路由及 '+audit.sliders+' 个滑块检查通过')
  await page.setViewportSize({width:1280,height:720})
  await labChecks(page,go)
  const validSave=await page.evaluate(()=>JSON.stringify(state))
  assert.equal(await page.evaluate(()=>valid({...fresh(),final:{10:1}})),false)
  await page.evaluate(()=>localStorage.setItem(key,'{broken'))
  await page.reload()
  await go('lesson/0/0')
  assert.equal(await page.evaluate(()=>localStorage.getItem(key)),'{broken')
  assert.match(await page.locator('[role=alert]').first().innerText(),/无法解析/)
  await go('profile')
  const original=page.waitForEvent('download')
  await page.locator('[data-do=original]').click()
  const parts=[]
  for await(const part of await (await original).createReadStream())parts.push(part)
  assert.equal(Buffer.concat(parts).toString(),'{broken')
  page.once('dialog',dialog=>dialog.accept())
  await page.locator('#file').setInputFiles({name:'progress.json',mimeType:'application/json',buffer:Buffer.from(validSave)})
  await page.waitForFunction(v=>localStorage.getItem(key)===v,validSave)
  const other=await page.context().newPage()
  await other.goto(page.url())
  await go('lesson/1/2')
  await other.evaluate(()=>{state.reflection='旧页面';save()})
  assert.equal(await other.evaluate(()=>memoryOnly),true)
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem(key)).last),'lesson/1/2')
  await other.locator('#file').setInputFiles({name:'stale.json',mimeType:'application/json',buffer:Buffer.from(validSave)})
  await other.waitForFunction(()=>document.querySelector('#toast').textContent.includes('刷新'))
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem(key)).last),'lesson/1/2')
  await other.close()
  await go('profile')
  const old=await page.evaluate(()=>{
    const {wrong,...data}=fresh()
    data.read['0-0']=true
    data.answers['0-0']=(question(0,0).correct+1)%3
    data.records[0]=[{text:'旧实验',summary:'旧版',date:'昨天'}]
    return data
  })
  const restore=data=>page.locator('#file').setInputFiles({name:'old.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))})
  const before=await page.evaluate(()=>localStorage.getItem(key))
  await restore({...old,read:{'0-0':'false'}})
  await page.waitForFunction(()=>document.querySelector('#toast').textContent.includes('备份格式不正确'))
  assert.equal(await page.evaluate(()=>localStorage.getItem(key)),before)
  const cancelled=page.waitForEvent('dialog').then(async d=>{await d.dismiss();return d.message()})
  await restore(old)
  assert.match(await cancelled,/导入备份：已读 1 节阶段课，实验记录 1 条/)
  assert.equal(await page.evaluate(()=>localStorage.getItem(key)),before)
  page.once('dialog',d=>d.accept())
  await restore(old)
  await page.waitForFunction(()=>state.records[0]?.[0]?.text==='旧实验')
  await go('review')
  await page.locator('[data-do="retry:0:0"]').click()
  await page.reload()
  assert.equal(await page.locator('#q0-0 .option:enabled').count(),3)
  console.log('异常标记拒绝、旧档预览取消、错题重建与重答恢复通过')
  console.log('异常缓存保留、原文下载、备份恢复及跨页写入保护通过')
  assert.deepEqual(errors,[])
  console.log(count+' 种测验状态、12 道串讲题、30 道专题题回看和进阶复习通过')
}

async function release(browser,root){
  const errors=[]
  async function open(entry){
    const context=await browser.newContext({offline:true})
    const p=await context.newPage()
    p.on('pageerror',error=>errors.push(error.message))
    p.on('request',request=>{if(/^https?:/.test(request.url()))errors.push(request.url())})
    p.on('requestfailed',request=>errors.push(request.url()))
    await p.goto(pathToFileURL(entry).href)
    await p.locator('.pathboard').waitFor({timeout:5000})
    return p
  }
  async function inspect(page){
    return page.evaluate(()=>{
      const results={}
      for(const lesson of contents()){
        history.replaceState({},'','#'+lesson.key)
        route()
        results[lesson.key]=document.querySelector('#app').innerText
      }
      return results
    })
  }
  const fs=require('node:fs')
  const single=await open(path.join(root,'开始学习.html'))
  const source=await open(path.join(root,'知微AI/index.html'))
  const lessons=await inspect(single)
  assert.equal(Object.keys(lessons).length,78)
  assert.deepEqual(await inspect(source),lessons)
  const go=(p,h)=>p.evaluate(h=>{history.replaceState({},'','#'+h);route()},h)
  async function download(p,selector){
    const pending=p.waitForEvent('download')
    await p.locator(selector).click()
    const file=await pending
    return fs.readFileSync(await file.path())
  }
  await go(single,'lab/0')
  await single.locator('[data-do="snap:0"]').click()
  await single.locator('#note').fill('离线迁移 <对照> & 复现')
  await go(single,'transformer')
  await single.locator('[data-work="one"]').click()
  const report=await download(single,'[data-work="export"]')
  const reportPath=path.join(root,'报告.json')
  fs.writeFileSync(reportPath,report,{flag:'wx'})
  await single.locator('.wfoot summary').click()
  const replay=await download(single,'[data-work="replay"]')
  assert.deepEqual(replay,fs.readFileSync(path.join(root,'知微AI/replay_transformer.py')))
  const output=require('node:child_process').execFileSync(process.env.PYTHON||'python',
    ['-I','-B','-X','utf8',path.join(root,'知微AI/replay_transformer.py'),reportPath],{encoding:'utf8',timeout:15000})
  assert.match(output,/全部 9 条样本与网页一致/)
  await go(single,'profile')
  const buffer=await download(single,'[data-do="export"]')
  await go(source,'profile')
  source.once('dialog',d=>d.accept())
  await source.locator('#file').setInputFiles({name:'进度.json',mimeType:'application/json',buffer})
  await source.waitForFunction(v=>JSON.stringify(state)===v,JSON.stringify(JSON.parse(buffer)))
  await source.reload()
  await go(source,'lab/0')
  assert.equal(await source.locator('#note').inputValue(),'离线迁移 <对照> & 复现')
  assert.equal(await source.locator('.lg-row').count(),1)
  assert.equal(await source.evaluate(()=>state.workshop.rates.length),1)
  assert.deepEqual(errors,[])
  console.log('离线双入口 78 节正文、跨入口进度迁移与 9 条模型预测复算通过')
}

async function main(){
  const browser=await chromium.launch({channel:process.env.PLAYWRIGHT_CHANNEL||undefined,headless:true})
  try{
    if(process.argv[2]==='--release')await release(browser,process.argv[3])
    else await check(await (await browser.newContext()).newPage())
  }
  finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
