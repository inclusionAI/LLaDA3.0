function updateRange(input) {
  const ratio=(input.value-input.min)/(input.max-input.min)
  input.style.setProperty('--fill',ratio*100+'%')
}
for(const input of all('.control-line input, #heat-time')){
  updateRange(input)
  input.addEventListener('input',()=>updateRange(input))
}

// Resolve deep links through the scene that owns their content.
;(() => {
  const tabs=all('.demo-tabs button')
  const demos=tabs.map(button=>$(button.getAttribute('aria-controls')))
  const experiment=$('heat-experiment'),replay=$('play-thermal')
  const video=replay.querySelector('video')
  function activate(scene,showFilm=false) {
    demos.forEach((panel,i)=>{
      const active=panel===scene
      if(!active)panel.querySelectorAll('video').forEach(player=>player.pause())
      panel.hidden=!active
      tabs[i].setAttribute('aria-pressed',String(active))
    })
    if(!showFilm)video.pause()
    experiment.hidden=showFilm
    replay.hidden=!showFilm
  }
  function showTabs(){
    const bar=document.querySelector('.topbar')
    const top=tabs[0].parentElement.getBoundingClientRect().top
    window.scrollBy({top:top-bar.offsetHeight-12,behavior:'instant'})
  }
  tabs.forEach((button,i)=>{
    button.addEventListener('click',()=>{
      activate(demos[i])
      history.replaceState(history.state,'','#'+demos[i].id)
    })
    button.addEventListener('keydown',event=>{
      const next={ArrowLeft:(i+tabs.length-1)%tabs.length,ArrowRight:(i+1)%tabs.length,Home:0,End:tabs.length-1}[event.key]
      if(next===undefined)return
      event.preventDefault()
      tabs[next].focus()
      tabs[next].click()
    })
  })
  const filmAliases=new Map([
    ['play-tank','play-four'],['play-league','play-four'],['tab-tank','play-four'],['tab-league','play-four'],
    ['four','play-four'],['tank','play-four'],['reel','play-reel'],['road','play-road'],['thermal','play-thermal']
  ])
  // The archive already uses #orbit for the lunar mission.
  document.querySelectorAll('.films [role=tab]').forEach(tab=>filmAliases.set(tab.id,tab.getAttribute('aria-controls')))
  filmAliases.set('tab-thermal','play-thermal')
  function follow(){
    const hash=location.hash.slice(1)
    const name=filmAliases.get(hash)||hash
    if(name!==hash)history.replaceState(history.state,'','#'+name)
    const target=name?$(name):null
    const take=all('.take-tabs button').find(button=>button.dataset.take===name)
    const scene=name==='demo'||name==='part3'?$('science'):(target||take)?.closest('.demo-scene')
    if(scene){
      activate(scene,target===replay)
      if(scene===target||target===replay||name==='creation'||scene.id==='arena'||name==='part3')showTabs()
    }else if(!name&&!replay.hidden)activate($('science'))
    if(name==='sample-speed'||name==='sampling'||name==='order-learning'||name==='mirror-training')target.open=true
    if(name==='benchmark-details'||name==='task-filter')$('speed-table').open=true
    if(name==='agent-logs')target.open=true
  }
  window.addEventListener('hashchange',follow)
  follow()

  // Open the recording in the science tab without discarding the selected simulation step.
  const watch=$('heat-replay'),back=$('heat-back')
  function intercept(event){
    if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.button!==0)return false
    event.preventDefault()
    return true
  }
  watch.addEventListener('click',event=>{
    if(!intercept(event))return
    history.pushState(history.state,'',watch.hash)
    activate($('science'),true)
    video.playbackRate=1
    replay.querySelector('.film-cover').click()
    showTabs()
  })
  function returnToMap(){
    history.replaceState(history.state,'',back.hash)
    activate($('science'))
    showTabs()
    watch.focus({preventScroll:true})
  }
  back.addEventListener('click',event=>{if(intercept(event))returnToMap()})
  replay.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&!document.fullscreenElement)returnToMap()
  })
})()

;(() => {
  const {heat}=experiments
  const {w,h,candidates,sensors,hot,horizon}=heat
  const canvas=$('heat-sim')
  const ctx=canvas.getContext('2d')
  const field=new Float64Array(w*h)
  const sources=hot.map(i=>candidates[i])
  sources.forEach(([x,y])=>{field[y*w+x]=1})
  $('heat-sources').textContent=sources.map(([x,y])=>'('+x+', '+y+')').join('  ')
  const frames=[field]
  for(let step=1;step<=horizon;step++){
    const prev=frames.at(-1)
    frames.push(prev.map((v,i)=>{
      const x=i%w
      const left=x===0?v:prev[i-1],right=x===w-1?v:prev[i+1]
      return (4*v+left+right+(prev[i-w]??v)+(prev[i+w]??v))/8
    }))
  }
  $('heat-final').textContent=Math.max(...frames[horizon]).toFixed(7)
  const ramp=[[15,52,123],[15,108,255],[5,207,255],[88,246,255],[255,234,150],[255,92,53]]
  function tone(f,shade=1){
    const amount=Math.max(0,Math.min(f,.99999))*(ramp.length-1)
    const low=Math.floor(amount),t=amount-low
    return 'rgb('+ramp[low].map((a,k)=>Math.round(shade*(a*(1-t)+ramp[low+1][k]*t))).join(',')+')'
  }
  const play=$('heat-play'), time=$('heat-time')
  let playing=!matchMedia('(prefers-reduced-motion: reduce)').matches,visible=false,interval
  const t=(zh,en)=>document.documentElement.lang==='en'?en:zh
  function draw(){
    updateRange(time)
    const step=Number(time.value)
    const values=frames[step]
    const peak=Math.max(...values)
    $('heat-clock').textContent=step+' / '+horizon
    $('heat-peak').textContent=t('当前最高温升 ','Peak rise now ')+peak.toFixed(7)
    const ratio=Math.min(devicePixelRatio+0.5,3)
    const size=Math.round(canvas.clientWidth*ratio)
    if(!size)return
    if(canvas.width!==size){
      canvas.width=size
      canvas.height=Math.round(size/1.83)
    }
    ctx.setTransform(size/660,0,0,size/660,0,0)
    ctx.clearRect(0,0,660,365)
    const point=(x,y,z=0)=>[130+x*21.9-y*7.3,52+x*2.4+y*16.3-z]
    function shape(points,fill,stroke){
      ctx.beginPath()
      points.forEach(([x,y])=>ctx.lineTo(x,y))
      ctx.closePath()
      ctx.fillStyle=fill
      ctx.fill()
      if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=.8;ctx.stroke()}
    }
    for(let z=-17;z<=0;z+=5){
      shape([point(-.42,-.42,z),point(w+.42,-.42,z),point(w+.42,h+.42,z),point(-.42,h+.42,z)],'#071d4e','#438de7')
    }
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const v=Math.sqrt(values[y*w+x]/peak)
      const z=3+v*34
      const corners=[point(x,y,z),point(x+.94,y,z),point(x+.94,y+.92,z),point(x,y+.92,z)]
      shape([corners[3],corners[2],point(x+.94,y+.92),point(x,y+.92)],tone(v,.52))
      shape([corners[1],corners[2],point(x+.94,y+.92),point(x+.94,y)],tone(v,.72))
      shape(corners,tone(v),'#74c2ff54')
    }
    function marker([x,y],source){
      const [a,b]=point(x+.47,y+.46,3+34*Math.sqrt(values[y*w+x]/peak))
      ctx.beginPath()
      ctx.strokeStyle='white'
      ctx.lineWidth=1.5
      if(source){
        ctx.arc(a,b,6,0,2*Math.PI)
        ctx.fillStyle='#ff633e'
        ctx.fill()
        ctx.stroke()
        ctx.beginPath()
        ctx.arc(a,b,10,0,2*Math.PI)
        ctx.strokeStyle='#ffffff92'
        ctx.stroke()
      }else shape([[a-5,b],[a,b-5],[a+5,b],[a,b+5]],'white','#1f59ba')
    }
    sensors.forEach(p=>marker(p,false))
    sources.forEach(p=>marker(p,true))
    canvas.title=t('热源编号 ','Source IDs ')+hot.join(' · ')
  }
  const board=$('heat-data')
  const modes=all('#heat-views button')
  let reading=false
  function renderSensors(){
    const {readings,times}=heat
    const largest=Math.max(...readings.flat())
    const cell=(tag,value)=>{
      const el=document.createElement(tag)
      el.textContent=value
      return el
    }
    const heading=cell('tr','')
    heading.append(cell('th',t('坐标','(x, y)')))
    for(const at of times){
      const th=cell('th','')
      const jump=cell('button',t('第 '+at+' 步','Step '+at))
      jump.onclick=()=>{
        time.value=at
        playing=false
        setHeatView(false)
      }
      th.append(jump)
      heading.append(th)
    }
    const table=cell('table','')
    const body=cell('tbody','')
    sensors.forEach(([x,y],i)=>{
      const row=cell('tr','')
      row.append(cell('th',x+', '+y))
      readings.forEach(series=>{
        const v=series[i],td=cell('td',v.toFixed(7))
        td.title=String(v)
        td.style.setProperty('--intensity',.07+.5*Math.sqrt(v/largest))
        row.append(td)
      })
      body.append(row)
    })
    table.createTHead().append(heading)
    table.append(body)
    board.replaceChildren(table,cell('p',t('每行对应一个传感器，数值表示温度升高了多少。点击表头的步数，查看当时的热图。数据取自第 12 组测试，保留 7 位小数。','Rows show how much the temperature rose at each sensor. Select a step to view the heat map. Values from test case 12 are rounded to seven decimal places.')))
  }
  function setHeatView(table){
    reading=table
    press('#heat-views button',table?1:0)
    board.hidden=!table
    $('heat-map').hidden=table
    $('heat-peak').hidden=table
    $('heat-input-label').hidden=!table
    sync()
  }
  modes.forEach((btn,i)=>btn.onclick=()=>setHeatView(i===1))
  renderSensors()
  document.addEventListener('reportlanguage',renderSensors)

  function sync(){
    clearInterval(interval)
    play.textContent=playing?'Ⅱ':'▶'
    play.setAttribute('aria-label',playing?t('暂停模拟','Pause simulation'):t('播放模拟','Play simulation'))
    if(visible&&playing&&!reading&&!document.hidden){
      interval=setInterval(()=>{
        if(+time.value>=horizon)playing=false
        if(!playing){sync();return}
        time.value=+time.value+1
        draw()
      },200)
    }
    draw()
  }
  time.oninput=()=>{playing=false;sync()}
  play.onclick=()=>{
    if(+time.value===horizon)time.value=0
    playing=!playing
    sync()
  }
  document.addEventListener('reportlanguage',sync)
  document.addEventListener('visibilitychange',sync)
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()},{threshold:.15}).observe(canvas)
  new ResizeObserver(draw).observe(canvas)
  $('heat-code').onclick=()=>{
    const dialog=$('program-view')
    dialog.querySelector('pre').textContent=heat.code
    dialog.showModal()
  }
})()
