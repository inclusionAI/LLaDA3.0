// 票务工单的九轮工具调用来自同一次实录。画面中的文字是编辑说明，原始请求和返回值可逐轮查看。
;(()=>{
  const {agent,regression}=experiments
  const {steps,sql,retest,files}=agent
  const t=(cn,en)=>document.documentElement.lang==='en'?en:cn
  const pad=n=>String(n).padStart(2,'0')
  const money=n=>'$'+n
  const lines=file=>files[file].trim().split('\n').slice(1).map(s=>s.split(','))
  const sum=rows=>rows.reduce((a,r)=>a+Number(r[2]),0)
  const daily=lines('daily.csv'),book=lines('settlement.csv')
  const before=sum(daily),due=sum(book),fixed=sum(retest[0].rows)
  const [sale,duplicate,refund]=steps[5].result[1]
  const dupUSD=+duplicate[6]*duplicate[8],refundUSD=+refund[6]*refund[8]
  const paper=$('agent-call'),nav=$('agent-nav'),track=$('night-play')
  const modal=$('trace-view'),stage=$('agent-lab')
  const icons={
    play:'M7 5v14l12-7Z',pause:'M6 5h4v14H6zM14 5h4v14h-4z',
    restart:'M3 10a9 9 0 1 1 1.9 8M3 4v6h6',
    ticket:'M3 5h18v4a3 3 0 0 0 0 6v4H3v-4a3 3 0 0 0 0-6ZM15 5v2m0 4v2m0 4v2',
    open:'M6 18 18 6M7 6h11v11',
    data:'M4 4h16v16H4zM4 10h16M4 15h16M10 10v10',
    note:'M5 3h10l4 4v14H5zM14 3v6h5M8 12h8M8 16h6',
    brush:'M9 14 19 3a1.65 1.65 0 0 1 2.3 2.3L11 16M3 21c4-1.8 1-6 5.4-6a3.1 3.1 0 0 1 2.4 5C9.5 22 5 21 3 21Z',
    music:'M9 17V5l12-2v12M9 9l12-2M9 17a3.3 2.7 0 1 1-6.6 1.2A3.4 2.7 0 0 1 9 17ZM21 15a3.3 2.7 0 1 1-6.6 1.2A3.4 2.7 0 0 1 21 15Z',
    boat:'M12 3v12M12 3l7 9h-7M9 7l-5 6h5ZM3 16h18l-3 4H6z',
    tick:'m5 12 4.5 4.5L19 7',test:'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M8 12l3 3 5-6',
    download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
    adjust:'M3 7h4m4 0h10M3 17h10m4 0h4M7 4h4v6H7zM13 14h4v6h-4z'
  }
  const icon=id=>'<svg class="night-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[id]+'"'+(['play','pause'].includes(id)?' fill="currentColor"':'')+'/></svg>'
  const titles=()=>[
    [t('多出的 54 美元从哪来？','Why an extra $54?'),t('灯光节闭幕，票务日报和结算单却对不上。Air Preview 要找出原因，修正日报，再验证退款和重复流水能否算对。','The festival is over, but the totals disagree. Follow Air Preview as it tracks down the discrepancy and tests a fix.')],
    [t('查看日报的计算规则','Read the report'),t('Air 先读取生成日报的查询。它把每场活动的票数乘以单价，再按类别汇总，只统计已结算的售票记录。','Air reads the report query. It multiplies ticket counts by prices and sums settled sales by category.')],
    [t('核对流水表字段','A missing field'),t('Air 按事件编号和创建时间查询流水，数据库返回的信息表明，流水表没有记录创建时间。','Air asks for events sorted by ID and creation time. SQLite reports that the timestamp column does not exist.')],
    [t('回到原始流水','Check the ledger'),t('Air 去掉排序条件，读到 15 条流水。每笔交易都有事件编号和导出行号，可以用来识别重复导出。','Air drops the sort and reads all 15 rows. Event IDs identify transactions and export numbers distinguish repeated rows.')],
    [t('核对各场次票价','Look up prices'),t('流水只记录票数。Air 接着查询票价表，拿到三个类别、九项活动的单价。','The ledger lists quantities. A separate price lookup returns nine activities across three categories.')],
    [t('复现 54 美元的差额','Verify the $54 gap'),t('Air 用原查询算出 664 美元，与日报一致。对照结算单，工坊多了 36 美元，演出多了 18 美元，游船的账是平的。','The original query reproduces the $664 report. Workshops are $36 high and performances $18 high. Boat tours balance.')],
    [t('一笔重复，一笔漏扣','Two clues add up'),t('陶艺课的 4 张票重复入账。爵士乐演出有 2 张退票，原查询只统计售票，漏掉了这笔退款。','The clay workshop sale was exported twice. The sales-only query also missed a two-ticket refund for Harbor Jazz.')],
    [t('定位 SQLite 语法问题','Find the SQLite syntax issue'),t('Air 试图为同一事件的流水编号，只保留第一行。但 SQLite 不支持这里的 QUALIFY 写法。','Air numbers rows within each event to keep only the first. SQLite rejects the QUALIFY clause, so the first test stops early.')],
    [t('改写查询，通过 4 组测试','Four tests pass'),t('Air 改用两步查询，先编号，再筛出第一行，并按实际票数扣除退款。四组测试都与预期一致。','Air ranks duplicate rows in a separate query, keeps the first copy and deducts refunds. All four tests pass.')],
    [t('两份账单对上了','The totals match'),t('Air 提交了通过测试的查询。去掉重复收入，再扣除退款，日报从 664 美元回到 610 美元。','Air submits the tested query. Removing the duplicate and deducting the refund brings the report from $664 to $610.')],
    [t('再退几张票，会怎样？','Try a refund'),t('改一改退票张数或重复导出的次数，比较修复前后的金额。结果来自本地 SQLite 测试。','Change refunds or duplicate exports. Compare results precomputed locally with SQLite.')]
  ]
  const categories=()=>t(['早场工坊','现场演出','观光游船'],['Workshops','Live shows','Boat tours'])
  const category=i=>'<span class="stub-category">'+icon(['brush','music','boat'][i])+categories()[i]+'</span>'
  const row=(a,b,c='')=>'<div class="stub-line"><span>'+a+'</span><b>'+b+'</b>'+(c!==''?'<b>'+c+'</b>':'')+'</div>'
  const item=(a,b)=>'<div class="stub-item"><small>'+a+'</small><strong>'+b+'</strong></div>'
  const footer=(a,b,kind='')=>'<div class="stub-foot '+kind+'"><span>'+a+'</span><strong>'+b+'</strong></div>'
  const metrics=(a,x,b,y)=>'<div class="stub-metrics">'+item(a,x)+item(b,y)+'</div>'
  const code=(label,content)=>'<div class="stub-code"><small>'+label+'</small><pre>'+content+'</pre></div>'
  function ticket(head,content,foot,badge='ticket'){
    return '<div class="stub-top">'+icon(badge)+'<span>'+head+'</span><i class="stub-barcode" aria-hidden="true"></i></div><div class="stub-body">'+content+'</div>'+foot
  }
  const evidence=()=>t('查看本轮调用','View call')
  const staff=()=>t('灯光节票务中心','Festival box office')
  const checkList=()=>t(['原始流水','重复导入','新增退款','混合场景'],['Base ledger','Duplicate','New refund','Mixed case'])
  function receipt(index){
    switch(index){
      case 0:
        return ticket(staff(),
          metrics(t('票务日报','Daily report'),money(before),t('实际结算','Settlement'),money(due))+
          '<div class="stub-list">'+row(t('收入明细','Category'),t('日报','Report'),t('结算','Settlement'))+daily.map(([name,,usd],i)=>row(category(i),money(usd),money(book.find(r=>r[0]===name)[2]))).join('')+'</div>',
          footer(t('待核对差额','Unexplained gap'),'+'+money(before-due)))
      case 1:
        return ticket('original.sql',
          code(t('原查询节选','Original query excerpt'),"SUM(e.qty * p.unit_usd)\n…\nWHERE e.status = 'settled'\n  AND e.event_type = 'sale'")+
          row(t('计入收入','Included'),t('已结算售票','Settled sales'))+row(t('按类别汇总','Group by'),'category'),
          footer(t('工具返回','Tool result'),t('已读取','File read'),'plain'),'note')
      case 2:
        return ticket(t('流水查询','Event lookup'),
          code(t('排序条件','Sort order'),'ORDER BY event_id, <mark>created_at</mark>')+
          '<div class="stub-error"><small>SQLite</small><code>'+steps[1].result+'</code></div>',
          footer(t('工具返回','Tool result'),t('找不到字段','Missing field'),'warning'),'data')
      case 3:{
        const [cols,rows]=steps[2].result
        return ticket(t('原始流水','Event ledger'),
          metrics(t('记录','Rows'),rows.length,t('字段','Columns'),cols.length)+
          '<div class="stub-events">'+row('export_row','event_id','qty')+rows.slice(0,3).map(r=>row(r[0],r[1],r[6])).join('')+'</div>',
          footer(t('查询结果','Query result'),t('前 3 行','First 3 rows'),'plain'),'data')
      }
      case 4:{
        const [,prices]=steps[3].result
        return ticket(t('活动票价表','Ticket price list'),
          '<div class="stub-prices">'+daily.map(([name],i)=>'<div>'+category(i)+prices.filter(r=>r[1]===name).map((r,j)=>row(t(['折纸','潮汐拓印','陶艺','弦乐四重奏','港湾爵士乐','海之歌','灯塔巡游','环岛游船','河口游船'][i*3+j],r[0]),money(r[2]))).join('')+'</div>').join('')+'</div>',
          footer(t('关联字段','Join key'),'activity','plain'),'ticket')
      }
      case 5:{
        const result=steps[4].result[1]
        const diff=daily.map(([name])=>result.find(r=>r[0]===name)[2]-book.find(r=>r[0]===name)[2])
        return ticket(t('分项差额','Difference by category'),
          metrics(t('原查询结果','Reproduced'),money(sum(result)),t('实际结算','Settlement'),money(due))+
          '<div class="stub-bars">'+diff.map((d,i)=>'<div>'+category(i)+'<span><i style="--to:'+100*d/Math.max(...diff)+'%"></i></span><b>'+(d?'+':'')+money(d)+'</b></div>').join('')+'</div>',
          footer(t('合计多计','Overstatement'),'+'+money(sum(result)-due)),'data')
      }
      case 6:
        return ticket(t('异常交易明细','Transaction evidence'),
          '<div class="stub-evidence"><div>'+row(t('重复计入的票款','Duplicated revenue'),'+'+money(dupUSD))+
          '<small>'+sale[1]+' &nbsp; · &nbsp; '+sale[0]+' → '+duplicate[0]+'</small><span>'+duplicate[6]+' × '+money(duplicate[8])+'</span></div>'+
          '<div>'+row(t('漏扣的退款','Omitted refund'),'+'+money(refundUSD))+
          '<small>'+refund[1]+' &nbsp; · &nbsp; '+refund[0]+'</small><span>'+refund[6]+' × '+money(refund[8])+'</span></div></div>',
          footer(t('已定位差额','Gap explained'),money(dupUSD+refundUSD)),'data')
      case 7:
        return ticket(t('首次运行修复查询','First repair attempt'),
          code(t('去重语句节选','Deduplication excerpt'),'<mark>QUALIFY</mark> ROW_NUMBER() OVER (\n  PARTITION BY event_id\n  ORDER BY export_row\n) = 1')+
          '<div class="stub-error"><small>SQLite</small><code>'+steps[6].result+'</code></div>',
          footer(t('测试结果','Test result'),t('语法错误','Syntax error'),'warning'),'note')
      case 8:
        return ticket(t('回归测试','Regression tests'),
          '<div id="agent-tests">'+retest.map((r,i)=>row(checkList()[i],'<span>'+money(sum(r.rows))+'</span>',r.ok?icon('tick')+t('通过','Pass'):t('失败','Failed'))).join('')+'</div>',
          footer(t('测试通过','Cases passed'),retest.filter(r=>r.ok).length+' / '+retest.length,'ok'),'test')
      case 9:
        return ticket(staff(),
          '<div class="stub-closed"><small>'+t('修复后日报','Repaired total')+'</small><strong>'+money(fixed)+'</strong><span>'+icon('test')+t('已对平','Balanced')+'</span></div>'+
          '<div class="stub-final">'+row(t('原日报','Original report'),money(before))+row(t('去除重复收入','Duplicate removed'),'−'+money(dupUSD))+row(t('扣除退款','Refund deducted'),'−'+money(refundUSD))+'</div>',
          footer(t('与结算单的差额','Settlement gap'),money(fixed-due),'ok'),'ticket')
      case 10:
        return ticket(t('模拟复测','Interactive check'),
          '<div class="stub-scenarios">'+control('refund',t('环岛游船退票','Tickets refunded'),'−$11 '+t('/ 张','each'),refunds)+
          control('repeat',t('重复导出订单','Duplicate exports'),'7 × $9 '+t('/ 次','each'),repeats)+'</div>'+
          '<div class="stub-pair">'+item(t('原查询','Old query'),'<output id="sim-old"></output>')+item(t('修复后','Repaired'),'<output id="sim-new"></output>')+'</div>',
          footer(t('多计金额','Overstatement'),'<output id="sim-gap"></output>'),'adjust')
    }
  }

  // 本地复测。对同一组 events/prices 逐个运行修复前、后 SQL。
  // 行号 = ORD08 退票数，列号 = ORD09 额外导出次数。没有新模型调用。
  const scenarios=[
    [[664, 610], [727, 610], [790, 610], [853, 610]],
    [[664, 599], [727, 599], [790, 599], [853, 599]],
    [[664, 588], [727, 588], [790, 588], [853, 588]],
    [[664, 577], [727, 577], [790, 577], [853, 577]],
    [[664, 566], [727, 566], [790, 566], [853, 566]],
    [[664, 555], [727, 555], [790, 555], [853, 555]],
    [[664, 544], [727, 544], [790, 544], [853, 544]],
    [[664, 533], [727, 533], [790, 533], [853, 533]],
    [[664, 522], [727, 522], [790, 522], [853, 522]],
    [[664, 511], [727, 511], [790, 511], [853, 511]],
    [[664, 500], [727, 500], [790, 500], [853, 500]]
  ]
  let refunds=1,repeats=0
  function control(id,title,unit,value){
    return '<div><div class="sim-label"><b>'+title+'</b><small>'+unit+'</small></div>'+
      '<div class="sim-stepper" data-field="'+id+'"><button data-step="-1" aria-label="'+t('减少','Decrease ')+title+'">−</button>'+
      '<output>'+value+'</output><button data-step="1" aria-label="'+t('增加','Increase ')+title+'">+</button></div></div>'
  }
  function refreshCheck(){
    for(const box of all('.sim-stepper')){
      const value=box.dataset.field==='refund'?refunds:repeats
      box.querySelector('output').textContent=value
      box.firstElementChild.disabled=value===0
      box.lastElementChild.disabled=value===(box.dataset.field==='refund'?10:3)
    }
    const [old,newTotal]=scenarios[refunds][repeats]
    $('sim-old').textContent=money(old)
    $('sim-new').textContent=money(newTotal)
    $('sim-gap').textContent=money(old-newTotal)
  }
  paper.addEventListener('click',e=>{
    const button=e.target.closest('[data-step]')
    if(!button)return
    if(button.parentNode.dataset.field==='refund')refunds+=Number(button.dataset.step)
    else repeats+=Number(button.dataset.step)
    refreshCheck()
  })
  function localSQL(){
    const stem=regression.slice(0,regression.indexOf('-- base'))
    const inserts=Array.from({length:repeats},(_,i)=>"INSERT INTO events VALUES ('X"+(16+i)+"','E309','ORD09','sale','settled','Estuary Ride',7);")
    if(refunds)inserts.push("INSERT INTO events VALUES ('X19','E316','ORD08','refund','settled','Island Loop',"+refunds+");")
    return [stem,'-- Additional local check, independent of the original recording.',...inserts,
      "SELECT 'original', SUM(reported_usd) FROM before_repair;",
      "SELECT 'repaired', SUM(reported_usd) FROM after_repair;",
      'ROLLBACK TO air_ticket_tests;','RELEASE air_ticket_tests;',''].join('\n')
  }
  function save(name,content){
    const link=document.createElement('a')
    link.href=URL.createObjectURL(new Blob([content],{type:'text/plain;charset=UTF-8'}))
    link.download=name;link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),1500)
  }
  const plain=value=>typeof value==='string'?value:JSON.stringify(value,null,2)
  $('agent-raw').textContent=[agent.task,...steps.map((s,i)=>pad(i+1)+'  '+s.action.tool+'\n'+s.answer+'\n\nSQLite / runner\n'+plain(s.result)),sql,plain(retest)].join('\n\n')
  $('agent-save').onclick=()=>save('report.sql',sql)
  $('save-trace').onclick=()=>save('ticket-trace.json',JSON.stringify(agent,null,2))
  $('save-repro').onclick=()=>save('ticket-tests.sql',regression)

  let current=0,playing=false,timer=0,started=0,elapsed=0
  const stops=[0,2,5,6,8,10]
  const times=[0,3850,3300,3800,3200,4650,5600,4400,4600,0]
  let progress
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const chapter=()=>stops.filter(start=>start<=current).length-1
  const topic=()=>current===0?t('灯光节票务工单','Festival ticket audit'):
    current===10?t('本地模拟 · SQLite','Local check · SQLite'):
    pad(current)+' / 09  ·  '+steps[current-1].action.tool
  const details=$('night-detail')
  function showDetails(){
    stop()
    if(current===10){save('ticket-scenario.sql',localSQL());return}
    $('trace-title').textContent=topic()
    const text=$('trace-text')
    text.replaceChildren()
    const add=(label,value)=>{
      const title=document.createElement('h3'),data=document.createElement('pre')
      title.textContent=label;data.textContent=plain(value)
      text.append(title,data)
    }
    if(!current){
      add(t('原始工单','Original task'),agent.task)
      add('daily.csv',files['daily.csv'])
      add('settlement.csv',files['settlement.csv'])
    }else{
      const step=steps[current-1]
      add(t('模型动作','Model action'),step.action)
      add(t('工具返回','Tool response'),step.result)
      if(current===9){
        add(t('核对说明','Review note'),document.querySelector('.trace-check').textContent)
        add('report.sql',sql)
      }
    }
    if(current>=8){
      const download=document.createElement('button')
      download.className='trace-file'
      download.textContent=t('下载修复后的 SQL','Download repaired SQL')
      download.onclick=()=>save('report.sql',sql)
      text.append(download)
    }
    modal.showModal();text.scrollTop=0
  }
  modal.onclick=e=>{if(e.target===modal)modal.close()}
  const captions=()=>t(['接收工单','查阅流水','复现差额','定位问题','验证修复','再试一组数据'],
    ['Task','Inspect','Compare','Diagnose','Validate','Try it'])
  const compact=()=>t(['工单','流水','对账','定位','验收','试一试'],['Task','Data','Gap','Fix','Tests','Try it'])
  const buttons=stops.map((start,i)=>{
    const b=document.createElement('button')
    b.type='button'
    b.innerHTML='<span class="night-segment"><i></i></span><b></b><small></small>'
    b.onclick=()=>seek(start)
    nav.append(b)
    return b
  })
  function controls(){
    const group=chapter()
    progress?.cancel()
    buttons.forEach((b,i)=>{
      b.setAttribute('aria-pressed',group===i)
      b.classList.toggle('passed',group>i)
      b.querySelector('b').textContent=captions()[i]
      b.querySelector('small').textContent=compact()[i]
      const fill=b.querySelector('i'),size=(stops[i+1]||11)-stops[i]
      const fraction=(current-stops[i]+1)/size
      fill.style.width=(i<group?100:i>group?0:fraction*100)+'%'
      if(i===group&&playing&&current<9&&!reduced.matches){
        const from=(current-stops[i]+elapsed/times[current])/size
        progress=fill.animate([{width:from*100+'%'},{width:fraction*100+'%'}],{duration:Math.max(1,times[current]-elapsed),fill:'both'})
      }
    })
    $('night-prev').disabled=current===0
    $('night-next').disabled=current===10
    let type='play',text=t('回放查账过程','Play walkthrough')
    if(playing){type='pause';text=t('暂停回放','Pause')}
    else if(current===9){type='adjust';text=t('试一笔退款','Try a refund')}
    else if(current===10){type='restart';text=t('重新回放','Replay')}
    else if(current>0)text=t('继续回放','Resume')
    track.innerHTML=icon(type)+'<span>'+text+'</span>'
    const label=current===0?t('查看工单','View task'):current===10?t('下载本组 SQL','Save test SQL'):evidence()
    details.innerHTML='<span>'+label+'</span>'+icon(current===10?'download':'open')
    details.setAttribute('aria-haspopup',current===10?'false':'dialog')
  }
  function render(){
    $('night-kind').textContent=topic()
    const [title,body]=titles()[current]
    const head=$('night-head')
    head.textContent=title
    if(current===0){
      const accent=t('54 美元','$54'),parts=title.split(accent)
      const strong=document.createElement('em');strong.textContent=accent
      head.replaceChildren(parts[0],strong,parts[1])
    }
    $('night-copy').textContent=body
    const fresh=document.createElement('div')
    fresh.className='stub-page'
    fresh.innerHTML=receipt(current)
    paper.replaceChildren(fresh)
    stage.dataset.scene=String(current)
    if(!reduced.matches)$('night-caption').animate([{opacity:.4,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:340,easing:'ease-out'})
    if(current===10)refreshCheck()
    controls()
  }
  function stop(){
    if(!playing)return
    elapsed+=performance.now()-started
    playing=false;clearTimeout(timer);controls()
  }
  function seek(n){
    stop();current=n;elapsed=0;render()
  }
  function advance(){
    if(current>=9){playing=false;elapsed=0;controls();return}
    started=performance.now()
    timer=setTimeout(()=>{
      current++;elapsed=0;render();advance()
    },Math.max(0,times[current]-elapsed))
  }
  track.onclick=()=>{
    if(playing){stop();return}
    if(current===9){seek(10);return}
    if(current===0||current===10){current=1;elapsed=0;render()}
    playing=true;controls();advance()
  }
  details.onclick=showDetails
  $('night-next').onclick=()=>seek(Math.min(current+1,10))
  $('night-prev').onclick=()=>seek(Math.max(current-1,0))
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
  new MutationObserver(()=>{if(stage.hidden)stop()}).observe(stage,{attributes:true,attributeFilter:['hidden']})
  new IntersectionObserver(([entry])=>{if(!entry.isIntersecting)stop()}).observe(stage.querySelector('.agent-workspace'))
  document.addEventListener('reportlanguage',render)
  render()
})()
