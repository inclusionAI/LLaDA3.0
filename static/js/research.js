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
  let enabled=true
  function drawHead(){
    const n=Number($('head-count').value)
    const base=[[42,33,25],[27,45,28],[44,21,35],[29,33,38]][n-1]
    const adjusted=[[65,15,20],[28,18,54],[31,47,22],[55,14,31]][n-1]
    const values=enabled?adjusted:base
    let body='<defs>'+arrow('head-arrow','blue')+'</defs>'
    body+=box(17,14,556,45,'history',8)+text(295,43,t('BD 主干 · 一次并行计算','BD backbone · one parallel pass'),'bright')
    const snippets=['SUM','(','qty',')','FROM']
    snippets.forEach((v,i)=>{
      const x=68+i*113
      body+=path('M'+x+' 60v26','wire muted-line')
      body+=box(x-46,85,92,42,i<n?'active-token':i===n?'focus-token':'mask')
      body+=text(x,112,i<n?v:i===n?'?':'·',i<n?'strong':'caption')
    })
    const target=68+n*113
    if(enabled){
      for(let i=0;i<n;i++)body+=path('M'+(68+i*113)+' 127v31','wire fwd')
      body+=path('M68 158H'+target+'v-28','wire fwd','head-arrow')
      body+=box(target-91,142,68,32,'blue',7)+text(target-57,164,'GRU','bright')
    }
    body+=text(295,204,enabled?t('修正头逐位读入草稿','Head reads selected draft tokens'):t('直接使用 BD 分布','Use the BD distribution directly'),enabled?'strong':'caption')
    const candidates=[['(','.','AS'],['id','*','qty'],['+',')',','],['FROM','AS',',']][n-1]
    const bars=candidates.map((s,i)=>{
      return '<div class="dist"><code>'+s+'</code><div><i style="width:'+values[i]+'%"></i><em style="left:'+base[i]+'%"></em></div><b>'+values[i]+'%</b></div>'
    })
    svg($('head-chart'),590,218,t('按已选草稿更新候选分布','Conditioning on selected draft tokens'),body)
    $('head-chart').insertAdjacentHTML('beforeend','<div class="distribution">'+bars.join('')+'</div>')
    $('head-note').textContent=t('竖线为 BD 初始概率。条形显示第 '+(n+1)+' 个位置的候选分布。数值仅用于说明机制。','The ticks mark initial BD probabilities. The bars illustrate proposals at position '+(n+1)+'. Values are synthetic.')
  }
  choose('head-modes',i=>{enabled=i===1;drawHead()})
  $('head-count').oninput=drawHead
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
  pickPosition('head-chart','head-count',p=>(p.x-68)/113)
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
  choose('speed-tabs',i=>{metric=i;drawSpeed()})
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
  const el=(tag,value,cls)=>{
    const node=document.createElement(tag)
    node.className=cls||''
    node.textContent=value
    return node
  }
  function updateScoreNotes(){
    const showLing=deltaPane.hidden||against.value==='2'
    $('ling-source').hidden=!showLing
    $('ling-caveat').hidden=!showLing||scope==='ref-vl'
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
    drawSpeed()
    if(!deltaPane.hidden)abilities()
  }
  document.addEventListener('reportlanguage',render)
  render()
})()
