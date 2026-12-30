// 灯光节的夜景是示意插画，独立于查账数据。静态景物只在画布尺寸改变时绘制。
;(()=>{
  const canvas=$('festival-sky'),ctx=canvas.getContext('2d')
  const base=document.createElement('canvas'),sky=base.getContext('2d')
  const reflection=document.createElement('canvas'),river=reflection.getContext('2d')
  const still=matchMedia('(prefers-reduced-motion: reduce)')
  const tau=Math.PI*2
  let w,h,s,line,seed,frame=0,clock=0,last=0,visible=false,glimmers=[]
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const dot=(c,x,y,r,color)=>{
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill()
  }
  function glow(c,x,y,rx,ry,color){
    c.save();c.translate(x,y);c.scale(rx,ry)
    const g=c.createRadialGradient(0,0,0,0,0,1)
    g.addColorStop(0,color);g.addColorStop(1,'transparent')
    dot(c,0,0,1,g);c.restore()
  }
  function path(c,xy,color,thick){
    c.beginPath()
    for(let i=0;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1])
    if(thick){c.strokeStyle=color;c.lineWidth=thick;c.stroke()}
    else{c.fillStyle=color;c.fill()}
  }
  const ray=(c,x,y,x1,y1,ink,width=.8)=>path(c,[x,y,x1,y1],ink,width)
  function vertical(y,y1,colors){
    const g=sky.createLinearGradient(0,y,0,y1)
    colors.forEach(([n,v])=>g.addColorStop(n,v))
    return g
  }
  function lights(x,y,color,r=.9){
    glow(sky,x,y,r*5,r*5,color+'66');dot(sky,x,y,r,color)
  }
  function skyline(){
    seed=315;glimmers=[]
    sky.fillStyle=vertical(0,line,[[0,'#061a44'],[.41,'#092c70'],[.68,'#135ccb'],[.9,'#36acf6'],[1,'#94dcff']])
    sky.fillRect(0,0,w,line+1)
    glow(sky,w*.76,line*.5,w*.58,line,'#246cffd9')
    glow(sky,35,line-31,330,78,'#53edfd66')
    glow(sky,444,line-56,260,120,'#8befee5e')
    // 暮色中的薄云和群星
    for(let i=0;i<24;i++){
      const x=random()*w,y=line-28-random()*111
      glow(sky,x,y,37+random()*100,1+random()*4,'#aeddff15')
    }
    for(let i=0;i<355;i++){
      const x=random()*w,y=random()*(line-95)
      if(x<506&&y<line-184&&random()<.92)continue
      const r=.25+random()*.78
      dot(sky,x,y,r,'#c2ecff86')
      if(r>.93&&(x>506||y>line-170))glimmers.push([x,y,random()*7])
    }
    for(let i=0;i<2;i++){
      const p=[0,line]
      for(let x=0;x<=w+10;x+=9)p.push(x,line-22-21*(1-i)-Math.sin(.019*x+i)*15-Math.sin(.036*x-i)*13-random()*9)
      path(sky,p.concat([w,line]),i?'#2872c0':'#4094d5')
    }
    for(let layer=0;layer<2;layer++){
      for(let x=-5;x<w;){
        const a=6+random()*(layer?19:11)
        const scale=.56+.64*Math.pow(Math.cos(x/75-.41),2)
        const top=line-(layer?14:21)-scale*random()*(layer?49:70)
        sky.fillStyle=layer?'#0b3b80':'#1553a0'
        sky.fillRect(x,top,a,line-top)
        sky.fillStyle='#0c327d77';sky.fillRect(x+a*.72,top,a*.3,line-top)
        if(random()<.55)ray(sky,x,top,x+a,top,'#82d5ff8a')
        if(random()<.2)ray(sky,x+a/2,top,x+a/2,top-8,'#265588',1.2)
        for(let j=x+2;j<x+a-1;j+=4){
          for(let k=top+4;k<line-4;k+=4)if(random()>.55){
            sky.fillStyle=random()<.27?'#ffe3a692':'#69c8ff80'
            sky.fillRect(j,k,1+random()*1.6,1.3)
          }
        }
        x+=a+random()*3
      }
    }
    // 滨水建筑的玻璃幕墙
    for(const [x,ht,width,tilt] of [[18,122,19,8],[41,105,13,0],[73,85,15,4],[285,82,19,6],[309,109,13,9],[489,89,19,8],[515,134,22,14],[547,91,17,4],[710,113,42,2],[1080,130,21,12]]){
      const y=line-ht
      path(sky,[x,line,x,y+tilt,x+width,y,x+width,line],vertical(y,line,[[0,'#247ce1'],[1,'#08356c']]))
      path(sky,[x,line,x,y+tilt,x+width,y,x+width,line],'#62dfff',1)
      for(let j=3;j<width;j+=3)ray(sky,x+j,y+tilt+2,x+j,line-18,'#84e9ff6e')
      for(let j=y+tilt+5;j<line-10;j+=6)ray(sky,x+2,j,x+width-1,j,'#13478bbd',2)
      lights(x+width,y,'#e4ffff')
    }
    // 斜拉桥与灯带
    const deck=line-19
    for(const x of [80,206]){
      path(sky,[x-10,deck,x-2,deck-69,x+1,deck-73,x+9,deck,x+6,deck,x,deck-54,x-6,deck],'#072b65')
      path(sky,[x-10,deck,x,deck-73,x+9,deck],'#80dfff',1.1)
      for(let j=-10;j<=10;j++)if(j)ray(sky,x,deck-66+Math.abs(j)*1.4,x+6.1*j,deck,'#abf4ffc7',.68)
      lights(x,deck-73,'#fffbe0',1.7)
    }
    sky.fillStyle='#134073'
    for(let x=-10;x<297;x+=30)sky.fillRect(x,deck,4,20)
    ray(sky,0,deck,300,deck,'#062252',5)
    ray(sky,0,deck-2,300,deck-2,'#7bd9ff',1.1)
    for(let x=1;x<298;x+=6)lights(x,deck-3,'#ffdf95',1.15)
    sky.fillStyle='#071d50';sky.fillRect(258,line-17,w-258,19)
    for(let x=249;x<w;x+=27){
      const top=line-24-random()*11
      path(sky,[x,line-14,x+13,top,x+27,line-14],'#0c4097')
      path(sky,[x,line-14,x+13,top,x+27,line-14],'#85dfff',1.3)
      for(let j=2;j<26;j+=5)lights(x+j,line-12,'#ffdf8e',1.5)
    }
    for(let j=0;j<210;j++)lights(random()*w,line-5-random()*4,random()>.5?'#ffc782':'#87dcff',.3+random()*1.2)
    ray(sky,0,line-1,w,line-1,'#061b4d',4)
    // 文字区留出深蓝底色
    sky.fillStyle=vertical(0,line,[[0,'#03123376'],[.55,'#03194561'],[.81,'#03174400'],[1,'#03174400']])
    sky.fillRect(0,0,w,line)
    sky.fillStyle=vertical(line,h,[[0,'#15509f'],[.6,'#052d6c'],[1,'#021435']])
    sky.fillRect(0,line,w,h-line)
    for(let i=0;i<1500;i++){
      const x=random()*w,y=line+random()*(h-line),warm=Math.abs(Math.sin(x/21))<.26
      ray(sky,x,y,x+1+random()*14,y,warm?'#ffa76860':'#5dd8ff4f',random()*1.1)
    }
  }
  function wheel(t){
    const x=415,y=line-96,r=80
    glow(ctx,x,y,r*1.28,r*1.28,'#52dcff7e')
    for(const dx of [-33,-23,23,33]){
      ray(ctx,x+dx,line-8,x,y,'#071f54',4)
      ray(ctx,x+dx,line-8,x,y,'#d7f8ff',1.3)
    }
    ctx.save();ctx.translate(x,y)
    for(const radius of [12,19,60,74,80,83]){
      ctx.beginPath();ctx.arc(0,0,radius,0,tau)
      ctx.strokeStyle=radius===83?'#dfffff':'#92e9ffdc';ctx.lineWidth=radius===83?1.7:.8;ctx.stroke()
    }
    for(let i=0;i<32;i++){
      const a=t*.052+tau*i/32,px=Math.cos(a)*r,py=Math.sin(a)*r
      const tone=i%4===0?'#ffe3a6':'#cefdff'
      for(const direction of [-1,1]){
        ray(ctx,px,py,Math.cos(a+.62*direction)*19,Math.sin(a+.62*direction)*19,'#dcfaff98',.76)
        ray(ctx,px,py,Math.cos(a+.1*direction)*74,Math.sin(a+.1*direction)*74,'#98eaffbf',.9)
      }
      ray(ctx,0,0,px,py,'#99edffcc',.9)
      glow(ctx,px,py,10,10,tone+'96')
      ctx.fillStyle='#0c4c9b';ctx.fillRect(px-3.8,py,7.6,5.5)
      ctx.fillStyle=tone;ctx.fillRect(px-2.7,py,5.4,3.7)
      dot(ctx,.72*px,.72*py,1.4,tone)
    }
    glow(ctx,0,0,23,23,'#ccffff')
    dot(ctx,0,0,6.5,'#f6fffb')
    ctx.restore()
  }
  function sparks(x,y,r,t,color,shift){
    const u=(t*.115+shift)%1,open=1-(1-u)**3
    ctx.save();ctx.globalAlpha=Math.min(1,8*u,3.4*(1-u))
    glow(ctx,x,y,r,r,color+'39')
    for(let i=0;i<54;i++){
      const a=tau*(i/54+.004*Math.sin(9*i)),v=r*(.76+.22*Math.sin(11*i))
      const end=v*open,tail=v*Math.max(0,open-.16*(1-u))
      const dx=Math.cos(a),dy=Math.sin(a)
      const px=x+dx*end,py=y+dy*end+r*u*u*.4
      ray(ctx,x+dx*tail,y+dy*tail+r*u*u*.31,px,py,color+'99',.85)
      dot(ctx,px,py,i%3?.8:1.3,color)
      if(i%5===0)dot(ctx,x+dx*tail*.67,y+dy*tail*.67+4,1,'#e3ffff')
    }
    ctx.restore()
  }
  function draw(){
    if(!w)return
    const t=clock
    ctx.drawImage(base,0,0,w,h)
    for(const [x,y,ph] of glimmers){
      const k=1+.7*Math.cos(ph+t*1.6)
      glow(ctx,x,y,5*k,5*k,'#6de2ff80')
      dot(ctx,x,y,k*.78,'#dbfaff')
    }
    sparks(254,line-140,38,t,'#ffdfa6',.36)
    sparks(525,line-188,29,t,'#8aeaff',.63)
    sparks(148,line-126,23,t,'#d3f9ff',.23)
    wheel(t)
    // 水面逐行取样，倒影随波纹轻微起伏
    river.drawImage(canvas,0,(line-85)*s,canvas.width,85*s,0,0,reflection.width,reflection.height)
    for(let y=0;y<h-line;y+=1.7){
      const dx=Math.sin(y*2+t*1.5)*4+Math.cos(y*6.4-t*2.3)*(2+y/6)
      ctx.globalAlpha=.47*(1-y/(h-line))
      ctx.drawImage(reflection,0,(82-y*1.22)*s,reflection.width,1.7*s,dx,line+y,w,1.65)
    }
    ctx.globalAlpha=1
    ctx.save()
    const x=145+Math.sin(t*.088)*68
    ctx.translate(x,line+22+Math.sin(t*1.5)*1.3)
    ray(ctx,-57,3,29,3,'#81c8fe99',1)
    path(ctx,[-37,-7,39,-7,30,2,-30,2],'#051633')
    path(ctx,[-26,-7,-24,-17,18,-17,27,-7],'#124887')
    for(let a=-21;a<20;a+=6){ctx.fillStyle='#ffe2a1';ctx.fillRect(a,-14,4,5)}
    ray(ctx,-27,-17,21,-17,'#e2fdff',1.7);ray(ctx,-12,-17,-12,-24,'#aee4ff',1)
    dot(ctx,-12,-24,1.4,'#ffe588')
    ctx.restore()
  }
  function resize(){
    const {clientWidth:width,clientHeight:height}=canvas
    if(!width||!height)return
    const scale=Math.min(devicePixelRatio||1,2)
    w=width/(matchMedia('(max-width:780px)').matches?Math.min(width/588,height/453):Math.min(width/1160,height/507))
    h=height*w/width;line=h-62
    base.width=canvas.width=Math.ceil(width*scale)
    base.height=canvas.height=Math.ceil(height*scale)
    s=canvas.width/w
    reflection.width=canvas.width;reflection.height=Math.ceil(85*s)
    for(const c of [sky,ctx])c.setTransform(s,0,0,s,0,0)
    skyline();draw()
  }
  function tick(time){
    if(time-last>46){clock+=Math.min(time-last,90)/1000;last=time;draw()}
    frame=requestAnimationFrame(tick)
  }
  function sync(){
    cancelAnimationFrame(frame)
    if(visible&&!still.matches&&!document.hidden){last=performance.now();frame=requestAnimationFrame(tick)}
  }
  new ResizeObserver(resize).observe(canvas)
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()}).observe(canvas)
  document.addEventListener('visibilitychange',sync)
  still.addEventListener('change',sync)
})()
