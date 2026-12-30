// All diagrams are explanatory. Measured comparisons use the paired records below.
;(() => {
  const t=(zh,en)=>document.documentElement.lang==='en'?en:zh
  const text=(x,y,string,css='',anchor='middle')=>
    '<text x="'+x+'" y="'+y+'" class="'+css+'" text-anchor="'+anchor+'">'+string+'</text>'
  const box=(x,y,w,h,css,r=8)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" class="'+css+'"/>'
  const path=(d,css='',end='')=>'<path class="'+css+'" d="'+d+'" '+(end?'marker-end="url(#'+end+')"':'')+'/>'
  function svg(node,w,h,title,body){
    node.innerHTML='<svg viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+title+'">'+body+'</svg>'
  }
  function choose(group,fn){
    const buttons=all('#'+group+' button')
    buttons.forEach((btn,i)=>btn.onclick=()=>{
      buttons.forEach(b=>b.setAttribute('aria-pressed',b===btn))
      fn(i)
    })
  }
  function labels(items,index){
    return items.map((s,i)=>'<button aria-pressed="'+(i===index)+'">'+s+'</button>').join('')
  }
  const pairs=Object.keys(airComparison.runs)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const play=$('round-play'),round=$('round')
  const durations=[3900,4800]
  let mode=0,step=0,sample=0,roundTimer=null,started=0,elapsed=0,autoPending=!reduced.matches
  const playLabel=()=>{
    play.textContent=roundTimer!==null?t('Ⅱ 暂停','Ⅱ Pause'):step===2?t('↻ 重播','↻ Replay'):
      step===0&&!elapsed?t('▶ 播放','▶ Play'):t('▶ 继续','▶ Resume')
  }
  function stopRound(){
    autoPending=false
    if(roundTimer===null)return
    clearTimeout(roundTimer)
    roundTimer=null
    elapsed+=performance.now()-started
    playLabel()
  }
  function runRound(){
    autoPending=false
    if(step===2){step=0;elapsed=0}
    const revealDraft=step===0&&!elapsed
    started=performance.now()
    roundTimer=setTimeout(()=>{
      roundTimer=null;elapsed=0;step++
      if(step<2)runRound()
      else decode()
    },Math.max(0,durations[step]-elapsed))
    decode(revealDraft)
  }
  function decode(revealDraft=false){
    const area=$('decode-view'),note=$('round-note'),tabs=$('round-steps')
    const focus=tabs.contains(document.activeElement)
    $('round-title').textContent=mode===1?t('相同输出长度下的生成耗时','Matched generation time'):t('一轮自投机解码','One self-speculative round')
    play.hidden=mode===1
    $('round-caption').hidden=mode===1
    if(mode===1){
      const {ar,ss,ratio}=airComparison.runs[pairs[sample]]
      const {ar:base,ss:spec}=pairedRequests[pairs[sample]]
      area.innerHTML='<div class="measured"><div><strong>'+ratio.toFixed(2)+'×</strong><small>'+t('相对 AR 加速','Speedup vs. AR')+'</small></div><div>'+
        [ar,ss].map((s,i)=>'<div><b>'+['AR','Self-Spec'][i]+'</b><span><i style="--width:'+s/ar*100+'%"></i></span><em>'+s.toFixed(3)+' s</em></div>').join('')+'</div></div>'+
        '<div class="trials">'+['AR','Self-Spec'].map((label,i)=>'<div><b>'+label+'</b>'+
          [base,spec][i].map(v=>'<span class="'+([ar,ss][i]===v?'median':'')+'">'+v.toFixed(4)+'</span>').join('')+'</div>').join('')+
        '<p>'+t('三次请求耗时（秒），蓝色为中位数。','Three request times in seconds. Medians in blue.')+'</p></div>'
      tabs.innerHTML=labels(pairs.map(id=>id==='pelican'?t('鹈鹕 · 海滨版','Seaside ride'):document.querySelector('[data-take='+id+']').textContent),sample)
      choose('round-steps',i=>{sample=i;decode()})
      if(focus)tabs.children[sample].focus({preventScroll:true})
      note.textContent=t('4 张 GPU，同一 Air Preview VL 权重和输入。贪心生成 3,072 个 token，各测 3 次，取请求耗时中位数之比。Self-Spec 启用修正头。此测试与完整作品回放分别采集。','4 GPUs, identical Air Preview VL weights and input. Speedup compares median request times over three greedy runs of 3,072 tokens each. Self-Spec used the correction head. Full creations were recorded separately.')
      return
    }
    const prefix=t('今晚我们','At dusk')
    const draft=t(['一起','去','看','电影','吧'],['we','can','see','birds','.'])
    const baseline=t(['一起','去'],['we','can'])
    const retry=t('烟花','stars')
    const accepted=3
    // The two decoders are separate examples. Align backbone passes, not elapsed time.
    // Committing the prefix and the resampled token costs no third backbone pass.
    const passes=step===0?1:2,verified=step>=1,committed=step===2
    const output=committed?[...draft.slice(0,accepted),retry]:[]
    const names=[t('并行起草','Draft'),t('并行验证','Verify'),t('补采与写入','Commit')]
    const notes=[
      t('BD 一次并行预测 5 个位置，得到的都是草稿。已确认的文本仍是「今晚我们」。同样一次前向，标准 AR 只写入了「一起」。','BD proposes five tokens in one pass. None has been committed yet. In its first pass, standard AR writes just one token, “we”.'),
      t('AR 一次并行评估 5 个位置，再从左到右判断是否接受。前 3 个通过，第 4 个「电影」被拒绝。「吧」的验证依赖「电影」，因此也要重新起草。','One causal AR pass scores all five positions, each given only its left context. The first three are accepted. Rejecting “birds” invalidates the period that followed it.'),
      t('利用已有的概率分布补采「烟花」，与前 3 个候选一起写入。同样经过两次主干前向，标准 AR 写入 2 个 token，本轮自投机写入 4 个。','Resampling gives “stars” without another backbone pass. It is committed with the three accepted tokens. In this example, two passes yield four tokens with self-speculation and two with standard AR.')
    ]
    let board=area.querySelector('.decode-board')
    if(!board||board.lang!==document.documentElement.lang){
      // Keep the rows mounted. Advancing a stage never replays an earlier token.
      const row=(label,sub,cls)=>'<div class="decode-line '+cls+'"><div class="lane"><b>'+label+'</b><small>'+sub+'</small></div>'+
        draft.map(()=>'<span class="unit"></span>').join('')+'</div>'
      area.innerHTML='<div class="decode-board" lang="'+document.documentElement.lang+'">'+
        '<div class="decode-prefix"><div><small>'+t('已确认文本','Confirmed text')+'</small><strong>'+prefix+'<em></em></strong></div>'+
        '<span>'+t('本轮写入','Committed')+' <b></b> '+t('个 token','tokens')+'</span></div>'+
        '<div class="decode-flow">'+
        row(t('BD 起草','BD draft'),t('第 1 次前向','Pass 1'),'parallel-row')+
        row(t('AR 验证','AR check'),t('第 2 次前向','Pass 2'),'verify')+
        row(t('写入结果','Output'),'','written')+'</div>'+
        '<div class="decode-reference"><div class="compare-key"><b>'+t('独立对照','Baseline')+'</b><span>'+
        t('按主干前向次数对齐','Aligned by backbone passes')+'</span></div>'+
        row(t('标准 AR','AR only'),'','single')+'</div></div>'
      board=area.firstElementChild
      tabs.innerHTML=labels(names,step)
      choose('round-steps',i=>{stopRound();elapsed=0;step=i;decode()})
      if(focus)tabs.children[step].focus({preventScroll:true})
    }
    const at=sel=>board.querySelector(sel)
    const changed=board.dataset.step!==String(step)||revealDraft
    board.dataset.step=String(step)
    const show=(el,content)=>{if(el.textContent!==content)el.textContent=content}
    show(at('.decode-prefix b'),String(output.length))
    show(at('.decode-prefix em'),committed?t(output.join(''),' '+output.join(' ')):'')
    show(at('.single small'),t(passes+' 次前向',passes===1?'1 pass':'2 passes'))
    show(at('.written small'),committed?'3 + 1':
      verified?t('等待补采','Pending'):t('等待验证','Not verified'))
    const fill=(row,i,cls,value)=>{
      const token=at(row).children[i+1]
      if(token.dataset.state===cls)return
      token.dataset.state=cls
      token.className='unit '+cls
      token.innerHTML=value
      token.setAttribute('aria-hidden',String(cls==='pending'))
    }
    draft.forEach((word,i)=>{
      const ok=i<accepted,failed=i===accepted
      fill('.parallel-row',i,!verified?'parallel':ok?'matched':failed?'reject':'expired',word)
      const status=ok?t('接受','Accept'):failed?t('拒绝','Reject'):t('作废','Drop')
      fill('.verify',i,!verified?'pending':ok?'valid':failed?'invalid':'dropped',
        verified?'<i aria-hidden="true">'+(ok?'✓':failed?'×':'–')+'</i><small>'+status+'</small>':'')
      fill('.written',i,!committed?'pending':ok?'keep':failed?'replace':'later',
        output[i]||(committed?t('下轮','Next'):''))
      fill('.single',i,i<passes?'sequential':'pending',i<passes?baseline[i]:'')
    })
    tabs.querySelectorAll('button').forEach((btn,i)=>btn.setAttribute('aria-pressed',i===step))
    playLabel()
    show(note,notes[step])
    if(changed&&!reduced.matches){
      const reveal=(el,dy=6)=>el.animate([{opacity:0,transform:'translateY('+dy+'px)'},{opacity:1,transform:'translateY(0)'}],
        {duration:380,easing:'cubic-bezier(.18,.7,.25,1)'})
      // All candidates, all verification outcomes, or the entire commit enter together.
      const active=at(['.parallel-row','.verify','.written'][step])
      active.querySelectorAll('.unit:not(.later)').forEach(cell=>reveal(cell))
      if(!committed)reveal(at('.single').children[passes])
      else reveal(at('.decode-prefix em'),3)
    }
  }
  play.onclick=()=>{
    if(roundTimer!==null)stopRound()
    else runRound()
  }
  choose('round-mode',i=>{
    if(mode===i)return
    stopRound();mode=i;step=0;elapsed=0;decode()
  })
  const observer=new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting){stopIfPlaying();return}
    if(autoPending&&entry.intersectionRatio>=.6&&!document.hidden&&!reduced.matches)runRound()
  },{threshold:[0,.6]})
  function stopIfPlaying(){if(roundTimer!==null)stopRound()}
  observer.observe(round)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopIfPlaying()})
  reduced.addEventListener('change',()=>{if(reduced.matches)stopRound()})

  function arrow(id,cls){
    return '<marker id="'+id+'" markerUnits="userSpaceOnUse" markerWidth="12" markerHeight="11" refX="6" refY="3" orient="auto" viewBox="0 0 7 6"><path d="M0 0 7 3 0 6Z" class="'+cls+'"/></marker>'
  }
  const positionX=i=>107+61*(i-1)
  function drawKDA(){
    const at=Number($('bi-cursor').value),center=positionX(at)
    const sub='₀₁₂₃₄₅₆₇₈₉'
    const left=at===1?'1':'1–'+at
    const right=at===8?t('零状态','Zero state'):at===7?'8':(at+1)+'–8'
    $('bi-pos').textContent='i = '+at+'  /  B = 8'
    const subtitle=t('块内双向状态读出','Bidirectional readout within one block')
    let body='<defs>'+arrow('forward','blue')+arrow('backward','cyan')+arrow('merge','ink')+'</defs>'
    // Keep both states at the boundary outside the block. The readout stays inside,
    // including at the first and last selectable positions.
    body+=box(73,5,495,315,'block',19)
    body+=text(320,37,t('当前块','Current block'),'bi-title')
    body+=box(center-23,53,46,182,'focus',12)
    body+=box(2,107,53,36,'history',9)+text(28,94,t('历史','Past'),'caption')+text(28,131,'S₀','bright')
    body+=box(585,166,53,36,'zero',9)+text(611,152,t('块尾','End'),'caption')+text(611,190,'0','teal')
    body+=path('M55 125H96','wire fwd','forward')
    body+=path('M585 184H'+(at===8?552:545),'wire bwd','backward')
    const dot=(x,y,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+(c==='faint'?3.5:8.4)+'" class="'+c+'"/>'
    for(let i=1;i<=8;i++){
      const cx=positionX(i)
      if(i===at)body+=box(cx-18,59,36,32,'blue',8)
      body+=text(cx,82,i,i===at?'bright':'caption')
      body+=dot(cx,125,i<=at?'blue':'faint')+dot(cx,184,i>at?'cyan':'faint')
      if(i<at)body+=path('M'+(cx+8)+' 125h42','wire fwd','forward')
      if(i>at)body+=path('M'+(cx-8)+' 184h-'+(i===at+1?35:42),'wire bwd','backward')
    }
    body+=path('M'+center+' 134v14 q0 9 -9 9h-2q-7 0 -7 7v62q0 10 10 10','wire fwd')
    body+=path('M'+(center+18)+' 184v42q0 10 -10 10','wire bwd')
    body+='<circle cx="'+center+'" cy="236" r="15" class="history"/>'
    body+=text(center,242,'+','bright')
    body+=path('M'+center+' 251v30','wire combine','merge')
    body+=text(center+(at>4?-14:14),271,'(·)ᵀ q̃'+sub[at],'caption',at>4?'end':'start')
    body+=text(center,303,'o'+sub[at],'strong')
    svg($('bi-chart'),640,327,subtitle,body)
    const state=(idx,dir)=>'<math><msubsup><mi>S</mi><mn>'+idx+'</mn><mo>'+dir+'</mo></msubsup></math>'
    $('bi-forward').innerHTML=state(at,'→')+'<span>'+t('历史 + ','Past + ')+left+'</span>'
    $('bi-reverse').innerHTML=state(at+1,'←')+'<span>'+right+'</span>'
    $('bi-note').textContent=at===8?
      t('位置 8 在块尾，右边没有其他位置，所以此时读到的反向状态为零。','Position 8 ends the block. The reverse scan has made no writes yet, so its state is zero.'):
      t('正向已处理到位置 '+at+'，反向从块尾处理到位置 '+(at+1)+'。两路状态相加后，用位置 '+at+' 的查询向量读出结果。','At '+at+', the forward scan has written '+at+' and the reverse scan has reached '+(at+1)+'. The query at '+at+' reads from the sum of these states.')
  }
  $('bi-cursor').oninput=drawKDA

  // The illustrated ranks are fixed so changing the clue count preserves each order.
  // All three rows share the same sentence and keep its original word positions.
  const examples=[
    ['mask-left',   [0,1,2,3,4,5]],
    ['mask-random', [1,4,2,0,3,5]],
    ['mask-input',  [5,2,0,3,4,1]]
  ]
  let showTargets=false,showRanks=false
  function drawMasks(){
    const words=t(['出门','记得','带','伞，','外面','下雨了。'],['Don’t','forget','your','umbrella.','It’s','raining.'])
    const n=Number($('mask-step').value)
    $('mask-amount').textContent=n+' / '+words.length
    $('mask-answer').textContent=showTargets?t('重新遮住','Hide answer'):t('查看原句','Show answer')
    $('mask-answer').setAttribute('aria-pressed',showTargets)
    $('mask-ranks').textContent=showRanks?t('隐藏顺序','Hide ranks'):t('显示顺序','Show ranks')
    $('mask-ranks').setAttribute('aria-pressed',showRanks)
    for(const [id,positions] of examples){
      // Both languages hide the item at position four and reveal the weather at the end.
      const order=id==='mask-input'?t(positions,[5,2,1,3,4,0]):positions
      const pieces=words.map((word,i)=>{
        const rank=order.indexOf(i)+1
        const given=rank<=n
        const box=document.createElement('span')
        box.className=given?'given':showTargets?'target':'concealed'
        box.textContent=given||showTargets?word:''
        const description=given?word:showTargets?t('原文 ','Target ')+word:t('空缺','Blank')
        box.setAttribute('aria-label',description+(showRanks?t('，揭示序号 ',', rank ')+rank:''))
        if(showRanks)box.dataset.rank=rank
        return box
      })
      $(id).replaceChildren(...pieces)
    }
    const hints=[
      t('整句话都被遮住了。模型只能根据这句话之前的内容来预测。','With every word masked, the model can only use the preceding context.'),
      t('第一行先给出「出门」，SOLDIFF 这一行先给出句末的「下雨了」。','The first clue from the left is “Don’t”. The SOLDIFF example starts with the last word, “raining”.'),
      t('有了「带」和「下雨了」，即使还看不到句首，也能猜一猜要带什么。','Even without the beginning of the sentence, “your” and “raining” give a clue to the missing item.'),
      t('留意第 4 格。三行都要补这个词，只有最后一行能看到句末的「下雨了」。','The fourth word is hidden in all three rows. Only the last row gives you the clue “raining”.'),
      t('最后一行已经给出了「伞」。模型还要同时补出两处空缺。','The last row now reveals “umbrella”. The model still has two gaps to fill in parallel.'),
      t('最后一行只剩一处空缺。试着读完整句话，再对照原句。','One gap remains in the last row. Read the sentence aloud, then check the original.')
    ]
    const key=t('数字越小，越早给出。词在原句中的位置不变。','Lower numbers are revealed earlier. Words stay in their original positions.')
    const answer=t('「出门记得带伞，外面下雨了。」虚线框里的内容就是训练时要预测的答案。','“Don’t forget your umbrella. It’s raining.” The model predicts all dashed boxes in parallel.')
    $('mask-note').textContent=showRanks?key:showTargets?answer:hints[n]
  }
  $('mask-step').oninput=drawMasks
  $('mask-answer').onclick=()=>{showTargets=!showTargets;drawMasks()}
  $('mask-ranks').onclick=()=>{showRanks=!showRanks;drawMasks()}

  // Both SQL paths reuse the same synthetic BD preview. Toggling the head
  // compares the two distributions at an identical draft prefix.
  const headPaths=[
    ['SUM','(','qty',')','FROM'],
    ['COUNT','(','*',')','FROM']
  ]
  const headSteps=[
    {words:['(','.','AS'],    base:[42,33,25], adjusted:[[65,15,20],[76,10,14]]},
    {words:['id','*','qty'],  base:[27,45,28], adjusted:[[28,18,54],[17,72,11]]},
    {words:['+',')',','],     base:[44,21,35], adjusted:[[31,47,22],[ 4,89, 7]]},
    {words:['FROM','AS',','], base:[29,33,38], adjusted:[[55,14,31],[62,18,20]]}
  ]
  const headRange=$('head-count')
  const headTokens=all('#head-tokens button')
  const histogram=all('#head-rescore g')
  const memory=all('#head-encode rect'),gateKnobs=all('#head-readout circle')
  const headStops=all('#head-figure .ch-stops i')
  const headBars=headSteps[0].words.map(()=>{
    const row=document.createElement('div')
    row.className='dist'
    row.innerHTML='<span class="ch-word"><code></code><span></span></span><div><i></i><em></em></div>'+
      '<span class="ch-values"><small></small><svg viewBox="0 0 18 14" aria-hidden="true"><path d="M2 7h13m-5-5 5 5-5 5"/></svg><b></b></span>'
    $('head-probs').append(row)
    return row
  })
  // Keep the history bus above the current position's line. Each enters
  // the corresponding part of the head, even when the prefix is four tokens.
  function wireHead(n){
    // Centers in the 500 × 38 connector SVG. Only the next position feeds the gate.
    const end=50+100*(n-1),target=end+100,encoder=89,gate=250
    const corner=(x,y,port)=>{
      if(x===port)return `M${x} 0V38`
      const dx=6*Math.sign(port-x)
      return `M${x} 0V${y-6}q0 6 ${dx} 6H${port-dx}q${dx} 0 ${dx} 6V38`
    }
    let history=corner(50,13,encoder)
    if(n>1)history+=corner(end,13,encoder)
    for(let x=150;x<end;x+=100)history+='M'+x+' 0V13'
    $('head-history-path').setAttribute('d',history)
    $('head-preview-path').setAttribute('d',corner(target,22,gate))
    memory.forEach((rect,j)=>rect.classList.toggle('is-set',j<n))
    // Only the target position controls this schematic of the readout gate.
    const knobs=[[41,20,34],[26,43,20],[19,32,46],[34,18,39]][n-1]
    gateKnobs.forEach((dot,j)=>dot.setAttribute('cx',knobs[j]))
    headStops.forEach((dot,j)=>dot.className=j===n-1?'ch-at':j<n?'ch-filled':'')
  }
  let headEnabled=true
  function drawHead(){
    const n=Number(headRange.value),branch=$('head-prefix').selectedIndex
    const tokens=headPaths[branch],{words,base,adjusted}=headSteps[n-1]
    const values=headEnabled?adjusted[branch]:base
    const position=t('第 '+(n+1)+' 位','Position '+(n+1))
    const prefix=tokens.slice(0,n).join(''),word=tokens[n],index=words.indexOf(word)
    $('head-chart').dataset.enabled=String(headEnabled)
    headTokens.forEach((cell,j)=>{
      const i=j+1
      cell.textContent=i<n?tokens[i]:i===n?'?':'···'
      cell.className=i<n?'ch-known':i===n?'ch-target':'ch-later'
      cell.setAttribute('aria-pressed',String(i===n))
      const label=t('起草第 '+(i+1)+' 位','Draft position '+(i+1))
      cell.setAttribute('aria-label',i<n?label+' · '+tokens[i]:label)
    })
    wireHead(n)
    $('head-encode').title=t('编码已选草稿 '+prefix,'Encode the selected prefix '+prefix)
    $('head-readout').title=t('由第 '+(n+1)+' 位的 BD 表征控制读出','Read out history using the BD state at position '+(n+1))
    $('head-rescore').title=word+'   '+base[index]+'% → '+adjusted[branch][index]+'%'
    $('head-unchanged').textContent=t(position+'的候选概率不受本轮已选草稿的影响。','Earlier choices in this draft do not change the probabilities at position '+(n+1)+'.')
    $('head-length').value=n
    $('head-series').textContent=headEnabled?reportLocale('修正后'):t('BD 原始分布','Original BD')
    $('head-position').textContent=t(position+' · 概率示意',position+' · Example')
    headBars.forEach((row,i)=>{
      const sampled=headEnabled&&i===index
      row.querySelector('code').textContent=words[i]
      row.querySelector('.ch-word span').textContent=sampled?t('采样','Sample'):''
      row.querySelector('i').style.width=values[i]+'%'
      row.querySelector('em').style.left=base[i]+'%'
      row.querySelector('small').textContent=base[i]+'%'
      row.querySelector('b').textContent=values[i]+'%'
      row.classList.toggle('is-pick',sampled)
      row.title=sampled?t('示例采样结果，将用于下一步历史更新','Sampled in this example and used in the next history update'):''
      histogram.forEach((group,j)=>{
        const rect=group.children[i]
        // Keep the original mini bars fixed when the selected history changes.
        const height=Math.max(2,Math.round((j?values[i]:base[i])*0.31))
        rect.setAttribute('height',height)
        rect.setAttribute('y',31-height)
      })
    })
    headRange.setAttribute('aria-valuetext',t('已选 '+n+' 个 token',n+' draft '+(n===1?'token':'tokens')))
    const summary=words.map((w,i)=>w+' '+(headEnabled?base[i]+'% → ':'')+values[i]+'%').join(', ')
    $('head-status').textContent=t('已选 ','Draft ')+prefix+' · '+position+' · '+summary+(headEnabled?t(' · 采样示例 ',' · Example sample ')+word:'')
  }
  function updateHead(){
    drawHead()
    if(!headEnabled||reduced.matches||!Element.prototype.animate)return
    all('#head-figure .ch-link').forEach((line,i)=>{
      line.getAnimations().forEach(a=>a.cancel())
      line.animate([{opacity:.4,transform:'scaleX(.3)'},{opacity:1,transform:'scaleX(1)'}],
        {duration:220,delay:80*i,easing:'ease-out',fill:'backwards'})
    })
  }
  choose('head-modes',i=>{headEnabled=i===1;updateHead()})
  headTokens.forEach((cell,i)=>cell.onclick=()=>{
    headRange.value=i+1
    headRange.dispatchEvent(new Event('input'))
  })
  $('head-prefix').onchange=updateHead
  headRange.oninput=updateHead

  // Clicking a figure moves the same native control used by the keyboard.
  function pickPosition(chart,control,resolve){
    $(chart).addEventListener('click',event=>{
      const svg=event.target.closest('svg')
      if(!svg)return
      const point=new DOMPoint(event.clientX,event.clientY).matrixTransform(svg.getScreenCTM().inverse())
      const input=$(control)
      input.value=Math.round(resolve(point))
      input.dispatchEvent(new Event('input'))
    })
  }
  pickPosition('bi-chart','bi-cursor',p=>(p.x-107)/61+1)
  const el=(tag,value,cls)=>{
    const node=document.createElement(tag)
    node.className=cls||''
    node.textContent=value
    return node
  }

  // The sampled speed and length views share the detailed tables, including
  // their reported aggregates. A mean of task means can give a different result.
  const speedTables=all('#sample-speed .sample-ratios')
  const family=table=>table.tHead.rows[0].cells[0].textContent
  let speedMetric=0,lengthGroup=0
  function drawSampleSpeed(){
    const summary=speedTables.map(table=>{
      const count=table.tBodies[0].rows.length
      const group=el('div','','speed-set')
      const title=el('div','','speed-set-title')
      title.append(el('h4',family(table)),el('span',t(count+' 项任务',count+' tasks')))
      group.append(title)
      const scores=table.tFoot.rows[0].cells
      for(const [i,label] of ['Self-Spec','MTP'].entries()){
        const value=scores[1+i*2+speedMetric].textContent
        const line=el('div','','rate-line')
        const track=el('div','','rate-track'),fill=el('i','')
        fill.style.width=parseFloat(value)/4*100+'%'
        track.setAttribute('aria-hidden','true')
        track.append(fill)
        line.append(el('span',label),track,el('strong',value))
        group.append(line)
      }
      return group
    })
    $('speed-summary').replaceChildren(...summary)
  }
  choose('speed-tabs',i=>{speedMetric=i;drawSampleSpeed()})

  // Only Self-Spec is reported per forward pass. A draft and a verification
  // make one round, including its bonus token. MTP is already per round.
  function selfSpecLength(cell){
    const tpf=cell.dataset.tpf
    return (Number(tpf)*2).toFixed((tpf.split('.')[1]||'').length)
  }
  for(const cell of all('#benchmark-details td[data-tpf]'))cell.textContent=selfSpecLength(cell)
  const lengths=row=>[selfSpecLength(row),row.dataset.mtpLength]
  const lengthData=speedTables.map(table=>({
    overall:lengths(table.tFoot.rows[0]),
    tasks:Array.from(table.tBodies[0].rows,row=>({
      name:row.cells[0].textContent,
      values:lengths(row)
    }))
  }))
  const lengthButtons=speedTables.map((table,i)=>{
    const button=el('button',family(table))
    button.type='button'
    button.setAttribute('aria-pressed',String(i===lengthGroup))
    button.setAttribute('aria-controls','accept-chart accept-mean accept-mtp')
    $('accept-groups').append(button)
    return button
  })
  // One tile per token, on a shared scale across both models and all categories.
  const lengthScale=Math.ceil(Math.max(...lengthData.flatMap(group=>
    group.tasks.flatMap(task=>task.values.map(Number)))))
  function lengthCell(value){
    const cell=el('td','')
    const tokens=el('div','','token-strip')
    tokens.setAttribute('aria-hidden','true')
    for(let i=0;i<lengthScale;i++){
      const tile=el('i','')
      tile.style.setProperty('--portion',Math.max(0,Math.min(1,value-i))*100+'%')
      tokens.append(tile)
    }
    cell.append(tokens,el('strong',value))
    return cell
  }
  function drawAcceptLength(){
    lengthButtons.forEach((button,i)=>button.textContent=family(speedTables[i]))
    const {overall,tasks}=lengthData[lengthGroup]
    $('accept-mean').value=overall[0]
    $('accept-mtp').value=overall[1]
    const rows=tasks.map(({name,values})=>{
      const line=el('tr','','accept-row')
      const label=el('th',name)
      label.scope='row'
      line.append(label,...values.map(lengthCell))
      return line
    })
    $('accept-tasks').replaceChildren(...rows)
  }
  choose('accept-groups',i=>{lengthGroup=i;drawAcceptLength()})

  // The six math and code benchmarks were timed separately.
  let metric=0
  function drawSpeed(){
    const rows=all('#benchmark-details tbody tr').map(row=>{
      const [name,,end,dec]=row.cells
      const value=[end,dec][metric].textContent
      return {label:name.firstChild.textContent.trim(),value,ratio:parseFloat(value.replace('≈',''))}
    })
    const sorted=[...rows].sort((a,b)=>a.ratio-b.ratio)
    $('perf-stat').textContent=sorted[0].value.replace('×','')+'–'+sorted.at(-1).value
    $('perf-note').textContent=metric?t('LiveCodeBench v6 的解码加速比为近似值。','The LiveCodeBench v6 decode speedup is approximate.'):t('6 项数学与代码任务','Six math and coding tasks')
    $('perf-chart').innerHTML=rows.map(({label,value,ratio})=>
      '<div><span>'+label+'</span><div><i style="width:'+ratio/4.5*100+'%"></i></div><strong>'+value+'</strong></div>').join('')+
      '<div class="speed-axis"><span></span><div><b>AR 1×</b><b>2×</b><b>3×</b><b>4×</b></div></div>'
  }
  choose('math-speed-tabs',i=>{metric=i;drawSpeed()})
  // One table supplies both the release overview and every pairwise chart.
  const bar=document.querySelector('.topbar')
  new ResizeObserver(()=> $('results').style.setProperty('--sticky-head',Math.ceil(bar.getBoundingClientRect().height)+'px')).observe(bar)
  const scopeButtons=all('#capabilities [data-scope]')
  const bands=all('.score-sheet tbody')
  const stats=$('score-matrix')
  const deltaPane=$('score-diffs')
  const against=$('compare-model')
  const groupLabels=()=>[t('通用','General'),t('智能体','Agentic'),t('多模态','Vision-language')]
  let scope='preview-air'
  const cellValue=cell=>{
    const raw=cell.firstChild.textContent.trim()
    return raw==='–'?null:Math.round(Number(raw)*100)
  }
  const signed=diff=>diff===null?'–':(diff>0?'+':diff<0?'−':'')+(Math.abs(diff)/100).toFixed(2)
  function updateScoreNotes(){
    const showLing=deltaPane.hidden||against.value==='2'
    $('ling-source').hidden=!showLing
    for(const note of all('.score-notes [data-band]')){
      note.hidden=scope!=='preview-air'&&scope!==note.dataset.band
    }
  }
  function abilities(){
    updateScoreNotes()
    const selected=Number(against.value)
    const baseline=['Air Preview','Clover 35B','Ling Air','2.2 Flash','2.1 Flash'][selected]
    const groups=bands.flatMap((band,i)=>{
      if(scope!=='preview-air'&&scope!==band.id)return []
      const records=Array.from(band.rows,row=>{
        const cells=row.querySelectorAll('td')
        const base=cells[selected],air=cells[0]
        const first=cellValue(air),second=cellValue(base)
        const diff=first===null||second===null?null:first-second
        return {task:row.querySelector('[scope="row"]'),air,base,diff,independent:row.hasAttribute('data-independent')}
      })
      return [{name:groupLabels()[i],records}]
    })
    const comparable=groups.flatMap(group=>group.records).filter(r=>r.diff!==null)
    // GDPval-AA has its own unit. Show its difference without rescaling the other rows.
    const halfRange=Math.max(5,...comparable.filter(r=>!r.independent).map(r=>5*Math.ceil(Math.abs(r.diff)/500)))
    $('pair-count').textContent=t('可对比 '+comparable.length+' 项',comparable.length+' paired '+(comparable.length===1?'result':'results'))
    const axis=el('div','','delta-row delta-axis')
    const scale=el('div','','delta-scale')
    scale.append(el('span','−'+halfRange),el('span','0'),el('span','+'+halfRange))
    axis.append(el('span','Benchmark'),scale,el('b','Preview'),el('span',baseline),el('span',t('分差','Δ')))
    const chart=$('ability-chart')
    chart.replaceChildren(axis)
    const score=cell=>{
      const node=el('span',cell.firstChild.textContent)
      if(cell.querySelector('sup'))node.append(el('sup','*'))
      const note=cell.getAttribute('aria-describedby')
      if(note)node.setAttribute('aria-describedby',note)
      return node
    }
    for(const {name,records} of groups){
      chart.append(el('div',name,'delta-group'))
      for(const record of records){
        const {task,air,base,diff}=record
        const row=el('div','','delta-row')
        const bar=el('div','','delta-bar')
        bar.setAttribute('aria-hidden','true')
        if(diff===null)row.classList.add('no-pair')
        else if(record.independent){
          bar.className='delta-independent'
          bar.textContent=t('独立量表','Separate scale')
        }else{
          const mark=el('i','','')
          row.classList.add(diff>0?'ahead':diff<0?'behind':'tied')
          mark.style.width=(Math.abs(diff)/(2*halfRange))+'%'
          bar.append(mark)
        }
        const label=el('span',task.textContent)
        const note=task.getAttribute('aria-describedby')
        if(note)label.setAttribute('aria-describedby',note)
        row.append(label,bar,score(air),score(base),el('strong',signed(diff)))
        chart.append(row)
      }
    }
    if(!comparable.length){
      scale.replaceChildren()
      chart.prepend(el('p',t('当前任务中没有可计算分差的成对成绩。可切换对比模型或查看总览。','No paired scores for this selection. Choose another model or switch to Overview.'),'no-pairs'))
    }
  }
  function filterScores(next){
    scope=next
    scopeButtons.forEach(button=>button.setAttribute('aria-pressed',button.dataset.scope===scope))
    for(const band of bands){
      band.classList.toggle('last-visible',scope===band.id)
      band.hidden=scope!=='preview-air'&&scope!==band.id
    }
    if(deltaPane.hidden)updateScoreNotes()
    else abilities()
  }
  scopeButtons.forEach(button=>button.onclick=()=>{
    filterScores(button.dataset.scope)
    history.replaceState(history.state,'','#'+scope)
  })
  choose('bench-view',i=>{
    stats.hidden=i===1
    deltaPane.hidden=i!==1
    if(i===1)abilities()
    else updateScoreNotes()
  })
  against.onchange=abilities
  function jumpToScores(){
    const target=location.hash.slice(1)
    if(!scopeButtons.some(btn=>btn.dataset.scope===target))return
    filterScores(target)
    $('res-academic').scrollIntoView({behavior:'instant'})
  }
  filterScores(scope)
  window.addEventListener('hashchange',jumpToScores)
  window.addEventListener('load',()=>{
    if(location.hash)requestAnimationFrame(jumpToScores)
  },{once:true})
  jumpToScores()
  function render(){
    decode()
    drawKDA()
    drawMasks()
    drawHead()
    drawSampleSpeed()
    drawAcceptLength()
    drawSpeed()
    if(!deltaPane.hidden)abilities()
  }
  document.addEventListener('reportlanguage',render)
  render()
})()
