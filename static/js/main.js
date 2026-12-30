const reportLocale=(()=>{
let lang='zh-CN'
const tr=value=>lang==='en' && Object.hasOwn(messages,value)?messages[value]:value
const bindings=[]
const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT)
while(walker.nextNode()){
 const node=walker.currentNode, raw=node.data, key=raw.trim()
 if(node.parentElement.closest('script,style,.language')||!Object.hasOwn(messages,key))continue
 const text=raw.replace(key,()=>messages[key])
 bindings.push(()=>{node.data=lang==='en'?text:raw})
}
for(const el of document.querySelectorAll('[aria-label],[data-label],[alt]')){
 for(const attr of ['aria-label','data-label','alt']){
 const val=el.getAttribute(attr)
 if(val && Object.hasOwn(messages,val))bindings.push(()=>el.setAttribute(attr,tr(val)))
 }
}
const title=document.title,buttons=document.querySelectorAll('.language button')
function apply(next){
 lang=next==='en'?'en':'zh-CN'
 document.documentElement.lang=lang
 document.title=tr(title)
 bindings.forEach(update=>update())
 buttons.forEach(b=>b.setAttribute('aria-pressed',b.dataset.lang===lang))
 document.dispatchEvent(new Event('reportlanguage'))
}
buttons.forEach(b=>b.addEventListener('click',()=>{
 if(lang===b.dataset.lang)return
 const section=[...document.querySelectorAll('main>section')].reverse().find(el=>el.getBoundingClientRect().top<=110)
 const anchor=[...document.querySelectorAll('figure,.study,.demo-scene:not([hidden]),#round,#capabilities,#res-production,#sample-speed,#accept-length,#benchmark-details,#speed-table')].find(el=>{const r=el.getBoundingClientRect();return r.top<=125&&r.bottom>125})||section
 const top=anchor?.getBoundingClientRect().top
 apply(b.dataset.lang)
 const url=new URL(location.href)
 if(url.searchParams.has('lang')){
  url.searchParams.set('lang',lang)
  history.replaceState(history.state,'',url)
 }
 if(anchor)window.scrollBy({top:anchor.getBoundingClientRect().top-top,behavior:'instant'})
 try{localStorage.setItem('llada-hybrid.language',lang)}catch{}
}))
let initialLanguage='zh-CN'
try{if(localStorage.getItem('llada-hybrid.language')==='en')initialLanguage='en'}catch{}
const linkedLanguage=new URLSearchParams(location.search).get('lang')
apply(['zh-CN','en'].includes(linkedLanguage)?linkedLanguage:initialLanguage)
return tr
})()

const $=id=>document.getElementById(id),all=s=>Array.from(document.querySelectorAll(s));
function press(selector,n){all(selector).forEach((b,i)=>b.setAttribute('aria-pressed',i===n))}
document.querySelectorAll('#task-filter button').forEach((btn,index)=>btn.onclick=()=>{
 document.querySelectorAll('#task-filter button').forEach((b,i)=>b.setAttribute('aria-pressed',i===index))
 document.querySelectorAll('#benchmark-details tbody').forEach(body=>body.hidden=index!==0&&Number(body.dataset.group)!==index)
})


;(()=>{
const aliases={'#part0':'why','#part1':'results','#part2':'method','#part3':'demo'}
const followAlias=()=>{if(aliases[location.hash])$(aliases[location.hash]).scrollIntoView({behavior:'instant'})}
window.addEventListener('hashchange',followAlias)
followAlias()
const theme=$('theme')
function setTheme(dark){
 document.documentElement.dataset.theme=dark?'dark':'light'
 theme.setAttribute('aria-pressed',dark)
 theme.innerHTML=dark?'☀':moon
}
const moon=theme.innerHTML
window.addEventListener('scroll',()=>document.querySelector('header').classList.toggle('scrolled',scrollY>6),{passive:true})
try{setTheme(localStorage.getItem('llada-theme')==='dark')}catch{}
theme.onclick=()=>{setTheme(document.documentElement.dataset.theme!=='dark');try{localStorage.setItem('llada-theme',document.documentElement.dataset.theme)}catch{}}
const links=all('header .nav a')
const rail=document.createElement('nav')
rail.className='scroll-sections'
const sections=links.flatMap(link=>{
 const entries=[{link,hash:link.hash}]
 if(link.hash==='#demo')entries.push(
  {link,hash:'#inference',title:'生成演示'},
  {link,hash:'#workflows',title:'工作流案例'}
 )
 return entries
}).map(({link,hash,title})=>{
 const item=document.createElement('a')
 item.href=hash
 const label=document.createElement("span")
 item.append(label)
 rail.append(item)
 return {link,item,label,title,hash,section:document.querySelector(hash)}
})
document.body.append(rail)
function syncSections(){
 rail.setAttribute('aria-label',document.documentElement.lang==='en'?'Sections':'章节目录')
 sections.forEach(({link,label,title})=>{label.textContent=title?reportLocale(title):link.textContent})
}
syncSections()
document.addEventListener('reportlanguage',syncSections)
function update(){
 const threshold=document.querySelector('header').getBoundingClientRect().bottom+80
 const atEnd=scrollY+innerHeight>=document.documentElement.scrollHeight-2
 const linked=atEnd&&sections.find(({hash,section})=>hash===location.hash&&section.getClientRects().length&&section.getBoundingClientRect().top>=0)
 const current=linked||sections.filter(({section,hash})=>{
  if(!section.getClientRects().length)return false
  const anchor=hash==='#inference'?document.querySelector('.demo-tabs'):section
  return anchor.getBoundingClientRect().top<=threshold
 }).pop()
 links.forEach(link=>link.classList.toggle('active',link===current?.link))
 sections.forEach(entry=>{
  if(entry===current)entry.item.setAttribute('aria-current','location')
  else entry.item.removeAttribute('aria-current')
 })
}
let hideSections
window.addEventListener('scroll',()=>{
 update()
 rail.classList.add('visible')
 clearTimeout(hideSections)
 hideSections=setTimeout(()=>rail.classList.remove('visible'),1100)
},{passive:true})
window.addEventListener('resize',update)
window.addEventListener('hashchange',()=>requestAnimationFrame(update))
$('archive').addEventListener('toggle',update)
document.querySelector('.demo-tabs').addEventListener('click',update)
update()
})()

for(const button of document.querySelectorAll('#quickstart .copy, #citation .copy')){
 const entry=button.closest('.code').querySelector('pre')
 let reset
 function restore(){
   button.textContent=reportLocale('复制')
   button.classList.remove('ok')
 }
 document.addEventListener('reportlanguage',restore)
 button.addEventListener('click',async()=>{
   clearTimeout(reset)
   try{
     await navigator.clipboard.writeText(entry.textContent)
     button.textContent=reportLocale('已复制')
     button.classList.add('ok')
   }catch{
     const selection=window.getSelection()
     selection.selectAllChildren(entry)
     button.textContent=reportLocale('请手动复制')
   }
   reset=setTimeout(restore,2200)
 })
}

for (const group of all('.demo-select')) {
 const buttons = [...group.querySelectorAll('button')]
 buttons.forEach((button, index) => {
  button.addEventListener('click', () => {
   for (const item of buttons) {
    const panel = $(item.getAttribute('aria-controls'))
    const selected = item === button
    if (!selected) panel.querySelector('video')?.pause()
    panel.hidden = !selected
    item.setAttribute('aria-pressed', String(selected))
   }
   const id = button.getAttribute('aria-controls').slice(5)
   const hash = {text:'demo-text',vision:'orbit',agent:'rover'}[id] || id
   history.replaceState(history.state, '', '#' + hash)
  })
  button.addEventListener('keydown', event => {
   const count = buttons.length
   const target = {ArrowLeft:(index+count-1)%count, ArrowRight:(index+1)%count, Home:0, End:count-1}[event.key]
   if(target === undefined)return
   event.preventDefault()
   buttons[target].focus()
   buttons[target].click()
  })
 })
}

;(()=>{
 const shell=document.querySelector('.desk-shell')
 const frames=[...shell.querySelectorAll('iframe')]
 const buttons=shell.querySelectorAll('[data-desktop]')
 const expand=document.querySelector('#desk-expand')
 const tab=document.querySelector('[aria-controls="demo-genui"]')
 const view=shell.querySelector('.desk-view')
 function load(frame){
  const bytes=Uint8Array.from(atob(desktopFiles[frame.dataset.app]),ch=>ch.charCodeAt(0))
  const policy=`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'">`
  frame.srcdoc='<!doctype html>'+policy+new TextDecoder().decode(bytes).replace(/<!doctype html>/i,'')
 }
 function fit(){
  const scale=Math.min(view.clientWidth/1100,view.clientHeight/600)
  if(!scale)return
  for(const f of frames)f.style.transform='translate('+((view.clientWidth-1100*scale)/2)+'px,'+((view.clientHeight-600*scale)/2)+'px) scale('+scale+')'
 }
 new ResizeObserver(fit).observe(view)
 function show(id){
  buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.desktop===id)))
  frames.forEach(f=>{
   f.hidden=f.dataset.app!==id
   if(!f.hidden&&!f.hasAttribute('srcdoc'))load(f)
  })
  fit()
 }
 buttons.forEach(b=>b.onclick=()=>show(b.dataset.desktop))
 tab.addEventListener('click',()=>show(frames.find(f=>!f.hidden).dataset.app))
 document.querySelector('#desk-reset').onclick=()=>load(frames.find(f=>!f.hidden))
 function sync(){
  const on=shell.classList.contains('expanded')
  expand.setAttribute('aria-pressed',String(on))
  expand.textContent=reportLocale(on?'收起桌面':'放大')
 }
 expand.onclick=()=>{shell.classList.toggle('expanded');sync()}
 document.addEventListener('reportlanguage',sync)
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&shell.classList.contains('expanded'))expand.click()})
 const basics = $('basics')
 const archive = $('archive')
 for (const fold of [archive, basics]) fold.addEventListener('toggle', () => {
  if (!fold.open) fold.querySelectorAll('video').forEach(video => video.pause())
 })
 function openLink(event){
  const hash = location.hash.slice(1)
  const id = {orbit:'vision',rover:'agent','demo-text':'vision'}[hash] || hash.replace(/^demo-/,'')
  const target = all('.demo-select button').find(item => item.getAttribute('aria-controls') === 'demo-'+id)
  if (hash !== 'basics' && !target) return
  target?.click()
  // On load, point the browser at the summary so fragment navigation doesn't expand the archive.
  if (!event) {
   history.replaceState(history.state, '', '#workflows')
   $('workflows').scrollIntoView({behavior:'instant'})
   return
  }
  archive.open = true
  const section = hash === 'basics' || basics.contains(target) ? basics : $('workflows')
  if (section === basics) basics.open = true
  section.scrollIntoView({behavior:'instant'})
 }
 window.addEventListener('hashchange',openLink)
 openLink()
})()

for(const trigger of document.querySelectorAll('#poster-open,#orbit-zoom,#trip-poster')){
 trigger.onclick=()=>{
  const modal=document.getElementById('poster-view')
  const source=trigger.querySelector('img')
  const image=modal.querySelector('img')
  modal.classList.toggle("chart-view",trigger.id==="orbit-zoom")
  image.src=source.src
  image.alt=source.alt
  modal.showModal()
  modal.scrollTo(0,0)
 }
}

;(()=>{
 const byId=id=>document.getElementById(id)
 const local=(en,zh)=>document.documentElement.lang==='en'?en:zh
 const group=(id,update)=>{
  const buttons=[...byId(id).querySelectorAll('button')]
  buttons.forEach((button,i)=>button.onclick=()=>{
   buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)))
   update(i)
  })
 }
 const report=(id,headline,body)=>{
  const b=document.createElement('b')
  b.textContent=headline
  byId(id).replaceChildren(b,body)
 }
 let start=0,budget=12
 const clock=i=>String(18+Math.floor(i/6))+':'+(i%6)+'0'
 function downlink(){
  const sum=values=>values.slice(start,start+3).reduce((a,b)=>a+b,0)
  const energy=sum([3,4,4,6,5,3,5,3])
  const gb=(sum([6,9,7,13,12,8,10,7])*0.6).toFixed(1)
  const offline=start>=1&&start<=3
  byId('orbit-report').dataset.invalid=String(offline||energy>budget)
  const status=offline?local('Blackout in D','D 时段信号中断'):energy>budget?local('Over budget by ','超出预算 ')+(energy-budget)+' Wh':gb+' GB'
  report('orbit-report',status,clock(start)+'–'+clock(start+3)+' UTC · '+energy+' Wh')
 }
 group('orbit-budget',i=>{budget=12+i;downlink()})
 group('orbit-windows',i=>{start=i;downlink()})
 document.addEventListener('reportlanguage',downlink)
 downlink()
})()

;(()=>{
 const steps=document.getElementById('rover-steps')
 const calls=JSON.parse(steps.dataset.calls)
 const output=document.getElementById('rover-event')
 const scan=calls[0][1]
 const routes={}
 let selected=0
 calls.forEach(([call,result],i)=>{
  if(call.tool==='route')routes[call.site]=result
  const button=document.createElement('button')
  button.textContent=call.tool+'('+(call.site||'')+')'
  button.onclick=()=>{selected=i;show()}
  steps.append(button)
 })
 document.getElementById('rover-raw').textContent=calls.map(([c,r])=>JSON.stringify(c)+'\n→ '+JSON.stringify(r)).join('\n\n')
 function show(){
  const [call,result]=calls[selected],site=call.site
  const text=(en,zh)=>document.documentElement.lang==='en'?en:zh
  Array.from(steps.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===selected)))
  document.querySelectorAll('.rover-console [data-site]').forEach(g=>g.classList.toggle('active',g.dataset.site===site))
  const title=document.createElement('b')
  let desc
  if(call.tool==='scan'){
   title.textContent=text('Battery ','电量 ')+scan.battery_Wh+' Wh · '+text('Drill ','钻取 ')+scan.drill_Wh+' Wh'
   desc=Object.entries(scan.purity_pct).map(([k,v])=>k+' '+v+'%').join(' · ')
  }else{
   const route=routes[site]
   const left=scan.battery_Wh-route.outbound_Wh-route.return_Wh-scan.drill_Wh
   title.textContent=site+' · '+scan.purity_pct[site]+'% · '+(result.reservation|| (left<15?text('Too little reserve','余电不足'):text('In range','可往返')))
   desc=scan.battery_Wh+' − '+route.outbound_Wh+' − '+route.return_Wh+' − '+scan.drill_Wh+' = '+left+text(' Wh left',' Wh 剩余电量')
  }
  output.replaceChildren(title,desc)
 }
 document.addEventListener('reportlanguage',show)
 show()
})()
