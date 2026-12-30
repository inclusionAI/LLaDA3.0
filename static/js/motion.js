/* Separate prompt, source playback and rendering. All rates come from
   request records. The animation clock is only used for playback. */
;(() => {
  const root = document.getElementById('creation')
  const player = root.querySelector('.take-player')
  const tabs = [...root.querySelectorAll('[data-take]')]
  const get = id => root.querySelector('#take-'+id)
  const art = get('art'), prompt = get('prompt'), code = get('code')
  const progress = get('progress'), toggle = get('toggle'), skip = get('skip')
  const pointer = get('pointer')
  const frame = player.querySelector('.take-frame')
  const compare=get('compare'), compareButton=$('compare-toggle'), split=$('compare-split')
  const request=$('source-prompt')
  const versions=$('pelican-versions')
  const prompts=[...versions.querySelectorAll('[data-pelican]')]
  let variant=location.hash==='#pelican-short'?'classic':'coast'
  function compareMode(open){
    compare.hidden=!open
    compareButton.setAttribute('aria-pressed',open)
    compareButton.textContent=open?t('退出对比','Close comparison'):t('对比参考图','Compare to input')
    if(open){
      split.value=50
      split.oninput()
    }
  }
  compareButton.onclick=()=>compareMode(compare.hidden)
  split.oninput=()=>compare.style.setProperty('--split',split.value+'%')
  function setReference(){
    const template=$('source-'+key)?.content
    get('input').hidden=!template
    request.hidden=!template && !run.prompt
    request.open=false
    compareButton.hidden=true
    compareMode(false)
    if(template)get('input').src=$('reference').src=template.querySelector('img').getAttribute('src')
    if(!request.hidden){
      request.querySelector('summary').textContent=t('查看完整提示词','Show original prompt in Chinese')
      request.querySelector('pre').textContent=run.prompt || template.querySelector('pre').textContent
    }
  }
  const introMs=3400,holdMs=420
  let writeMs,seconds,run,characters
  const t = (zh,en) => document.documentElement.lang === 'en' ? en : zh
  const clamp = n => Math.max(0,Math.min(1,n))
  const ease = n => 1 - (1-clamp(n))**3
  const smooth = v => {const n=clamp(v);return n*n*(3-2*n)}
  const icon = path => `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8">${path}</svg>`
  const paths = {
    play:'<path fill="currentColor" d="M7 4l12 8-12 8Z"/>',
    pause:'<path d="M8 5v14m8-14v14" stroke-width="3.4"/>',
    repeat:'<path d="M3 11a9 9 0 1 1 3 8M3 4v7h7"/>',
    expand:'<path d="M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"/>',
    shrink:'<path d="M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6"/>',
    file:'<path d="M5 2h9l5 5v15H5zM13 2v6h6M9 13h6m-6 4h5"/>',
    save:'<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>'
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let key,scene,source,preview,layers,stepIndex,showingRate,measurement
  let animationPaused=reduced.matches
  let playing=false, visible=false, wantsPlay=!reduced.matches
  let position=0, startTime=0, timer=0, lastCode='', lastControl='', lastStep=''

  function saveFile() {
    const type=scene.filename.endsWith('.svg')?'image/svg+xml':'text/html'
    const url = URL.createObjectURL(new Blob([source], {type:type+';charset=utf-8'}))
    const link = document.createElement('a')
    link.href=url
    link.download=scene.filename
    document.body.append(link)
    link.click()
    link.remove()
    setTimeout(()=>URL.revokeObjectURL(url),20000)
  }

  // The frame counter in the desktop recording counts Unicode code points,
  // not bytes, UTF-16 code units or generated tokens.
  function visibleLength(ms) {
    const rows=run.trace
    if(ms>=run.elapsedMs)return characters.length
    let lo=0, hi=rows.length-1
    while(lo<hi-1) {
      const mid=(lo+hi)>>1
      if(rows[mid][0]<=ms)lo=mid
      else hi=mid
    }
    const [start,a]=rows[lo], [end,b]=rows[hi]
    return run.fromVideo ? Math.floor(a+(b-a)*clamp((ms-start)/(end-start))) : a
  }

  function paintCode(count) {
    if(count===lastCode) return
    lastCode=count
    get('code-count').textContent=count.toLocaleString('en-US')+t(' 字符',' characters')
    // Bound DOM work to the tail of the stream, including very long SVG paths.
    const tail=characters.slice(Math.max(0,count-1650),count).join('')
    const lines=tail.split('\n').slice(-20)
    const nodes=lines.map(line=>{
      const row=document.createElement('span')
      row.className='take-line'
      const tokens=line.split(/("[^"]*"|'[^']*'|<\/?[\w-]+|\b(?:return|function|let|if|const|var|new|class|for)\b|#[\da-fA-F]{3,8}\b)/g)
      row.append(...tokens.map((token,i) => {
        if(i%2===0)return token
        const node=document.createElement(/^["'#]/.test(token)?'i':'b')
        node.textContent=token
        return node
      }))
      return row
    })
    code.replaceChildren(...nodes)
    code.scrollTop=code.scrollHeight
  }

  function clearPreview() {
    art.replaceChildren()
    art.inert=true
    preview=null
    layers=[]
    stepIndex=0
    pointer.style.opacity=0
  }

  function fitPage() {
    if(preview)preview.style.transform='scale('+art.clientWidth/(scene.width||960)+')'
  }
  new ResizeObserver(fitPage).observe(art)

  // These are editorial timings for the poster reveal, after the last token.
  function renderPoster() {
    const host=document.createElement('div')
    host.style.height='100%'
    const shadow=host.attachShadow({mode:'closed'})
    const svg=new DOMParser().parseFromString(source,'image/svg+xml').documentElement
    svg.style.cssText='display:block;width:100%;height:100%'
    shadow.append(svg)
    art.append(host)
    layers=[
      ['sun',0,0,125], ['distant-mountains',150,0,48],
      ['water',220,0,80], ['birds',460,50,10], ['sailboat',570,-114,14],
      ['header',660,0,-15], ['title',800,-26,0], ['footer',1080,0,60]
    ].map(([id,at,x,y])=>({node:shadow.getElementById(id),at,x,y}))
  }

  // The two HTML animations use CSS or a single requestAnimationFrame loop.
  // Run this inside the sandbox only. Resume its clock without skipping frames.
  function installAnimationControls() {
    const frame=window.requestAnimationFrame.bind(window)
    let pausedAt=null,offset=0,pending=null,initialized=false
    window.requestAnimationFrame=fn=>frame(time=>{
      // The first callback places the feet on the pedals, even in reduced motion.
      if(initialized&&pausedAt!==null){pending=fn;return}
      initialized=true
      fn((pausedAt??time)-offset)
    })
    addEventListener('message',event=>{
      if(event.source!==parent || event.data?.type!=='air-animation')return
      const pause=event.data.paused
      if(pause===(pausedAt!==null))return
      document.getAnimations().forEach(a=>pause?a.pause():a.play())
      if(pause)pausedAt=performance.now()
      else {
        offset+=performance.now()-pausedAt
        pausedAt=null
        if(pending)requestAnimationFrame(pending)
        pending=null
      }
    })
  }
  function syncAnimation(){
    if(key!=='pelican'||!preview)return
    const paused=!visible||document.hidden||(position>=1?animationPaused:!playing)
    preview.contentWindow?.postMessage({type:'air-animation',paused},'*')
  }

  // A tiny player-only adapter can click a fixed sequence of known controls.
  // The downloaded file and the source printed in the editor are untouched.
  function renderPage() {
    const page=document.createElement('iframe')
    preview=page
    page.title=scene.title
    page.sandbox='allow-scripts'
    page.referrerPolicy='no-referrer'
    page.style.width=(scene.width||960)+'px'
    page.style.height=(scene.height||660)+'px'
    const policy=`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'">`
    const adapter=scene.demo?`<script>
      (()=>{
        const steps=${JSON.stringify(scene.demo.map(d=>d[3]))}
        let done=0
        addEventListener('message',event=>{
          if(event.source!==parent || event.data?.type!=='air-demo')return
          const count=event.data.count
          if(!Number.isInteger(count)||count>steps.length)return
          while(done<count)document.getElementById(steps[done++])?.click()
        })
      })()
    <\/script>`:''
    const animation=key==='pelican'?'<script>('+installAnimationControls+')()<\/script>':''
    page.srcdoc='<!doctype html>'+policy+animation+source.replace(/<!doctype html>/i,'')+adapter
    if(scene.demo)page.onload=()=>{if(preview===page)sendSteps()}
    if(animation)page.onload=()=>{if(preview===page)syncAnimation()}
    art.replaceChildren(page)
    fitPage()
  }

  function sendSteps() {
    preview.contentWindow.postMessage({type:'air-demo',count:stepIndex},'*')
  }

  function paintInteraction(ms) {
    const demo=scene.demo
    if(!demo) {
      art.inert=false
      return
    }
    const next=demo.filter(([at])=>ms>=at).length
    if(next!==stepIndex) {
      const rewinding=next<stepIndex
      stepIndex=next
      if(rewinding)renderPage()
      else sendSteps()
    }
    const end=demo[demo.length-1][0]+340
    art.inert=ms<end && playing
    const i=Math.min(next,demo.length-1)
    const [at,x,y]=demo[i]
    const [,px,py]=demo[i-1]||[0,x+70,y-50]
    const f=smooth((ms-at+620)/580)
    const zoom=1-.35*clamp(1-Math.abs(ms-at)/175)
    pointer.style.opacity=clamp((ms-demo[0][0]+750)/200)*clamp((end-ms)/240)
    pointer.style.left=(art.offsetLeft+(px+(x-px)*f)*art.clientWidth/960)+'px'
    pointer.style.top=(art.offsetTop+(py+(y-py)*f)*art.clientHeight/660)+'px'
    pointer.style.transform='scale('+zoom+')'
  }

  function summary(state) {
    if(showingRate===state)return
    showingRate=state
    const facts=get('facts'), stat=get('stats'), note=get('note')
    const measured=state==='ready' && Number.isFinite(measurement?.ratio)
    player.classList.toggle('has-speedup',measured)
    if(state==='ready' && !measured) {
      stat.textContent=t('成品已就绪','Ready to use')
      facts.textContent=scene.filename
      note.textContent=''
    } else if(measured) {
      // Separate fixed-length paired measurements, independent of playback.
      const {outputTokens}=airComparison
      const factor=document.createElement('span')
      const label=document.createElement('small')
      factor.textContent=measurement.ratio.toFixed(2)+'×'
      label.textContent=t('相对 AR 加速','vs. AR')
      stat.replaceChildren(factor,label)
      const size=outputTokens.toLocaleString('en-US')
      facts.textContent=t(`同一输入 · 各生成 ${size} tokens`,`Matched test · ${size} tokens`)
      note.textContent=t('4 张 GPU · 三次请求耗时中位数之比','4 GPUs · Median of 3 runs per mode')
    } else {
      stat.textContent=state==='render'?t('正在渲染','Rendering'):
        state==='done'?t('代码已生成','Code complete'):t('正在生成代码','Writing code')
      facts.textContent=scene.filename
      note.textContent=run.fromVideo?t('原始录像 · 代码回放','Source replay · From video'):
        t('4 张 GPU · 流式输出回放','4 GPUs · Recorded stream')
    }
  }

  function paintSequence() {
    const ms=position*seconds*1000
    const written=ms-introMs
    const after=written-writeMs-holdMs
    const phase=written<0?'prompt':after<0?'code':'result'
    if(frame.dataset.phase!==phase)frame.dataset.phase=phase
    const canCompare=!get('input').hidden && position>=1
    if(compareButton.hidden===canCompare)compareButton.hidden=!canCompare
    if(!canCompare&&!compare.hidden)compareMode(false)
    if(phase!=='result' && art.childNodes.length)clearPreview()
    let line
    if(phase==='prompt') {
      summary('code')
      const n=Math.floor(scene.prompt.length*clamp(.025+ms/(introMs*.8)))
      get('typing').textContent=scene.prompt.slice(0,n)
      frame.style.setProperty('--send',String(smooth((ms-introMs*.8)/220)))
      line=t('输入提示词','Prompt')
    } else if(phase==='code') {
      const complete=written>=writeMs
      summary(complete?'done':'code')
      code.classList.toggle('typing',!complete)
      paintCode(visibleLength(written))
      get('encoding').textContent=complete?t('代码完成','Complete'):(written/1000).toFixed(2)+' s'
      line=complete?t('代码完成','Code complete'):t('生成代码','Writing code')
    } else {
      if(!art.childNodes.length) {
        if(key==='harbor')renderPoster()
        else renderPage()
      }
      const reveal=ease(after/540)
      art.parentElement.style.opacity=String(reveal)
      art.style.transform=`translateY(${(1-reveal)*17}px) scale(${.97+.03*reveal})`
      for(const {node,at,x,y} of layers) {
        const f=ease((after-at)/650)
        node.style.opacity=String(f)
        node.style.transform=`translate(${x*(1-f)}px,${y*(1-f)}px)`
      }
      paintInteraction(after)
      const ready=after>=(layers.length?1730:580)
      summary(ready?'ready':'render')
      const autoDemo=scene.demo && after<scene.demo.at(-1)[0]+340
      line=!ready?t('渲染成品','Rendering'):autoDemo?t('演示交互','Demo playback'):t('成品已就绪','Ready to use')
    }
    if(line!==lastStep){get('step').textContent=line;lastStep=line}
  }

  function button(element, symbol, text) {
    element.innerHTML=icon(paths[symbol])
    element.title=text
    element.setAttribute('aria-label',text)
  }
  function controls() {
    const ended=position>=1
    const animation=ended&&key==='pelican'
    const state=animation?(animationPaused?'still':'loop'):ended?'repeat':playing?'pause':'play'
    if(state===lastControl)return
    lastControl=state
    if(animation){
      button(toggle,animationPaused?'play':'pause',animationPaused?t('播放动画','Play animation'):t('暂停动画','Pause animation'))
      get('step').textContent=animationPaused?t('动画已暂停','Animation paused'):t('循环播放','Looping')
    } else button(toggle,state,ended?t('重播','Replay'):playing?t('暂停','Pause'):t('播放','Play'))
    get('replay').hidden=ended&&!animation
    skip.textContent=ended?t('下一段 →','Next →'):t('看成品','Show result')
    syncAnimation()
  }
  const clock=s=>'0:'+String(Math.floor(s)).padStart(2,'0')
  function draw(p) {
    position=clamp(p)
    paintSequence()
    progress.value=String(Math.round(1000*position))
    progress.style.setProperty('--p',position*100+'%')
    get('time').textContent=clock(position*seconds)+' / '+clock(seconds)
    controls()
  }
  function stop() {
    cancelAnimationFrame(timer)
    playing=false
    art.inert=false
    controls()
  }
  function tick(now) {
    if(!playing)return
    draw((now-startTime)/(seconds*1000))
    if(position<1)timer=requestAnimationFrame(tick)
    else {wantsPlay=false;stop()}
  }
  function resume() {
    if(!wantsPlay||!visible||document.hidden||playing||position>=1) return
    playing=true
    startTime=performance.now()-position*seconds*1000
    controls()
    timer=requestAnimationFrame(tick)
  }
  function seek(value) {
    wantsPlay=false
    stop()
    draw(value)
  }
  function replay() {
    animationPaused=false
    draw(0)
    wantsPlay=true
    stop()
    resume()
  }
  function select(id,keep=false) {
    const spot=keep ? position : reduced.matches ? 1 : 0
    if(!keep)wantsPlay=!reduced.matches
    stop()
    key=id
    const pelican=key==='pelican'
    if(!keep)animationPaused=reduced.matches
    versions.hidden=!pelican
    prompts.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.pelican===variant)))
    scene=creationExamples[id](t,variant)
    run=pelican?pelicanFilms[variant]:airReplays[id]
    measurement=run.times?compareMedianTimes(run.times):airComparison.runs[key]
    setReference()
    source=run.source
    characters=Array.from(source)
    writeMs=run.elapsedMs
    seconds=Math.ceil((introMs+writeMs+holdMs)/1000)+(scene.demo?6:5)
    showingRate=null
    player.dataset.seconds=seconds
    clearPreview()
    lastControl=lastCode=lastStep=''
    code.replaceChildren()
    prompt.textContent=scene.prompt
    get('typing').textContent=''
    get('writer').textContent=get('model').textContent='LLaDA3.0-Air-Preview'
    get('intro-file').textContent=scene.file||scene.filename
    get('request').textContent=pelican&&variant==='classic'?t('原始提示词','Translated prompt'):t('精简提示词','Abridged prompt')
    get('code-kind').textContent=scene.filename.endsWith('.svg')?'SVG':'HTML'
    tabs.forEach(tab=>tab.setAttribute('aria-pressed',String(tab.dataset.take===id)))
    player.classList.toggle('take-desk',id==='desk')
    player.style.setProperty('--matte',key==='desk'?'#a1bde3':'#caddf6')
    get('name').textContent=scene.filename
    get('count').textContent=[tabs.findIndex(tab=>tab.dataset.take===id)+1,tabs.length].map(n=>String(n).padStart(2,'0')).join(' / ')
    get('files').innerHTML=scene.file?icon(paths.file)+scene.file:''
    get('download').innerHTML=icon(paths.save)+t('下载','Save')+' '+scene.filename.split('.').pop().toUpperCase()
    button(get('replay'),'repeat',t('从头播放','Restart'))
    updateExpand()
    draw(spot)
    resume()
  }
  function updateExpand() {
    const large=player.classList.contains('enlarged')||document.fullscreenElement===player
    button(get('expand'),large?'shrink':'expand',large?t('退出全屏','Exit full screen'):t('全屏','Full screen'))
  }
  get('expand').onclick=async()=>{
    if(document.fullscreenElement===player)await document.exitFullscreen()
    else if(player.classList.contains('enlarged'))player.classList.remove('enlarged')
    else {
      try { await player.requestFullscreen() }
      catch { player.classList.add('enlarged') }
    }
    updateExpand()
  }
  document.addEventListener('fullscreenchange',updateExpand)
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&player.classList.contains('enlarged'))get('expand').click()
  })
  toggle.onclick=()=>{
    if(position>=1&&key==='pelican'){
      animationPaused=!animationPaused
      controls()
    }
    else if(position>=1)replay()
    else if(playing)seek(position)
    else {wantsPlay=true;resume()}
  }
  get('replay').onclick=replay
  get('download').onclick=saveFile
  progress.oninput=()=>seek(+progress.value/1000)
  skip.onclick=()=>{
    if(position<1)seek(1)
    else tabs[(tabs.findIndex(b=>b.dataset.take===key)+1)%tabs.length].click()
  }
  function selectedHash(){
    return key==='pelican'&&variant==='classic'?'#pelican-short':'#'+key
  }
  prompts.forEach(b=>b.onclick=()=>{
    if(b.dataset.pelican===variant)return
    variant=b.dataset.pelican
    select('pelican')
    history.replaceState(history.state,'',selectedHash())
  })
  tabs.forEach((tab,i)=>{
    tab.onclick=()=>{
      if(tab.dataset.take===key)replay()
      else select(tab.dataset.take)
      history.replaceState(history.state,'',selectedHash())
    }
    tab.onkeydown=event=>{
      const j={ArrowLeft:(i+tabs.length-1)%tabs.length,ArrowRight:(i+1)%tabs.length,Home:0,End:tabs.length-1}[event.key]
      if(j===undefined)return
      event.preventDefault()
      tabs[j].focus()
      tabs[j].click()
    }
  })
  function link() {
    const id=location.hash==='#pelican-short'?'pelican':location.hash.slice(1)
    if(!Object.hasOwn(creationExamples,id))return
    if(id==='pelican')variant=location.hash==='#pelican-short'?'classic':'coast'
    if(id!==key||id==='pelican'&&run!==pelicanFilms[variant])select(id)
    document.getElementById('demo').scrollIntoView({behavior:'instant'})
  }
  const hash=location.hash==='#pelican-short'?'pelican':location.hash.slice(1)
  select(Object.hasOwn(creationExamples,hash)?hash:tabs[0].dataset.take)
  window.addEventListener('hashchange',link)
  window.addEventListener('load',link,{once:true})
  link()
  document.addEventListener('reportlanguage',()=>select(key,true))
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting && entry.intersectionRatio>=.24
    if(visible)resume()
    else stop()
    syncAnimation()
  },{threshold:[0,.24,.6]}).observe(player)
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)stop()
    else resume()
    syncAnimation()
  })
})()
