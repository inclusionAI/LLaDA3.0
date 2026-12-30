;(() => {
  const byId = id => document.getElementById(id)
  const t = (zh, en) => document.documentElement.lang === 'en' ? en : zh
  const number = n => n.toLocaleString('en-US')
  const csv = rows => rows.map(row => row.map(value => {
    const text = String(value)
    return /[",\r\n]/.test(text) ? '"' + text.replaceAll('"', '""') + '"' : text
  }).join(',')).join('\r\n') + '\r\n'

  function choices(id, update) {
    const buttons = [...byId(id).querySelectorAll('button')]
    let current = buttons.findIndex(button => button.getAttribute('aria-pressed') === 'true')
    buttons.forEach((button, i) => button.addEventListener('click', () => {
      current = i
      buttons.forEach((item, index) => item.setAttribute('aria-pressed', index === i))
      update(current)
    }))
    document.addEventListener('reportlanguage', () => update(current))
    update(current)
  }

  function save(name, content) {
    const ext = name.split('.').pop()
    const types = {html:'text/html', ics:'text/calendar', csv:'text/csv', sql:'application/sql'}
    const link = document.createElement('a')
    const blob = new Blob([content], {type: (types[ext] || 'text/plain') + ';charset=utf-8'})
    const url = URL.createObjectURL(blob)
    link.download = name
    link.href = url
    document.body.append(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 30000)
  }

  function onSave(id, handler) {
    document.querySelector(`[data-save="${id}"]`).addEventListener('click', handler)
  }

  // Build the task handout and the interactive example from the same inputs.
  function inputs(id, getSteps) {
    const details = document.createElement('details')
    details.className = 'work-input'
    const summary = document.createElement('summary')
    const body = document.createElement('div')
    details.append(summary, body)
    byId('demo-' + id).append(details)

    function render() {
      summary.textContent = t('查看提示词与输入文件', 'Prompts and input files')
      body.replaceChildren()
      const steps = getSteps()
      for (const [i, [prompt, files]] of steps.entries()) {
        const step = document.createElement('div')
        if (steps.length > 1) {
          const round = document.createElement('b')
          round.textContent = t(`第 ${i+1} 轮`, `Turn ${i+1}`)
          step.append(round)
        }
        const task = document.createElement('p')
        task.textContent = prompt
        const copy = document.createElement('button')
        copy.type = 'button'
        copy.className = 'copy-prompt'
        copy.textContent = t('复制提示词', 'Copy prompt')
        let reset
        copy.addEventListener('click', async () => {
          clearTimeout(reset)
          try {
            await navigator.clipboard.writeText(prompt)
            copy.textContent = reportLocale('已复制')
          } catch {
            window.getSelection().selectAllChildren(task)
            copy.textContent = reportLocale('请手动复制')
          }
          reset = setTimeout(() => { copy.textContent = t('复制提示词', 'Copy prompt') }, 2200)
        })
        step.append(task,copy)
        for (const [name, contents] of Object.entries(files)) {
          const asset = document.createElement(name === 'festival.png' ? 'a' : 'button')
          asset.textContent = name
          if (name === 'festival.png') {
            asset.href = byId('trip-poster').querySelector('img').src
            asset.download = name
          } else {
            asset.type = 'button'
            asset.addEventListener('click', () => save(name, contents))
          }
          step.append(asset)
        }
        body.append(step)
      }
    }
    document.addEventListener('reportlanguage', render)
    render()
  }

  function table(head, rows) {
    const cells = (row, tag) => row.map(value => `<${tag}>${value}</${tag}>`).join('')
    return `<table><thead><tr>${cells(head, 'th')}</tr></thead><tbody>${
      rows.map(row => `<tr>${cells(row, 'td')}</tr>`).join('')
    }</tbody></table>`
  }

  // Printable, self-contained downloads work in both the source and offline site.
  function reportFile(title, pages) {
    return `<!doctype html><html lang="${document.documentElement.lang}"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
<style>
*{box-sizing:border-box}body{background:#f5f2ea;color:#17251e;margin:0;font:17px/1.6 system-ui,sans-serif}
article{display:flex;flex-direction:column;gap:18px;max-width:940px;padding:5%;margin:24px auto;background:#fffef9}
header,footer{display:flex;justify-content:space-between;color:#14644f;font-size:14px}
h1,p{margin:0}h1{font-size:clamp(25px,4vw,38px);line-height:1.22}
strong{color:#116446}table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums}
td,th{text-align:right;border-bottom:1px solid #dcded8;padding:10px 5px}th{color:#0d674b}
td:first-child,th:first-child{text-align:left}footer{margin-top:auto;border-top:1px solid #9fb6a9;padding-top:12px}
.bar{display:block;background:#dcebe3;height:12px;border-radius:3px;overflow:hidden}
.bar i{display:block;background:#136b50;height:100%}
@media(max-width:600px){td,th{font-size:12px;padding:7px 2px}article{margin:0 0 16px}table{display:block;overflow-x:auto}td,th{padding-inline:5px;white-space:nowrap}}
@page{size:A4 landscape;margin:15mm}
@media print{body{background:white;print-color-adjust:exact}article{margin:0;padding:0;max-width:none;break-after:page}article:last-child{break-after:auto}}
</style><body>${pages.map(([heading, body], index) =>
      `<article><header><b>${title}</b><span>${index+1} / ${pages.length}</span></header><h1>${heading}</h1>${body}
      <footer>${t('工作流案例 · 模拟数据', 'Workflow example · Sample data')}</footer></article>`).join('')}</body></html>`
  }

  // Times are minutes since midnight in Shanghai. Prices are per person in USD.
  const programs = [
    ['Paper Folding',   'Glasshouse', 570, 615, 6],
    ['Tide Prints',     'Glasshouse', 600, 660, 8],
    ['Clay Tiles',      'Boathouse',  660, 720, 9],
    ['String Quartet',  'Pier',       660, 700, 7],
    ['Harbor Jazz',     'Boathouse',  690, 750, 9],
    ['Sea Songs',       'Glasshouse', 765, 825, 10],
    ['Beacon Cruise',   'Pier',       795, 855, 12],
    ['Island Loop',     'Pier',       825, 900, 11],
    ['Estuary Ride',    'Pier',       870, 945, 9]
  ]
  const categories = ['Morning workshops','Live performances','Guided boat tours']
  const festival = programs.map(([name, venue, start, end, price], i) =>
    ({name, venue, start, end, price, group: Math.floor(i/3)}))

  function initTrip() {
    const arrivals = [
      ['P01','清禾',543], ['P02','星野',549], ['P03','陆遥',554], ['P04','季青',560],
      ['P05','南乔',598], ['P06','许川',552], ['P07','若溪',559]
    ]
    const attending = arrivals.filter(([id]) => id !== 'P05')
    const size = attending.length
    const clock = time => `${String(Math.floor(time/60)).padStart(2,'0')}:${String(time%60).padStart(2,'0')}`
    const timeSlot = event => `${clock(event.start)}–${clock(event.end)}`
    const walking = {
      Glasshouse: {Glasshouse:0, Boathouse:15, Pier:25},
      Boathouse: {Glasshouse:15, Boathouse:0, Pier:20},
      Pier: {Glasshouse:25, Boathouse:20, Pier:0}
    }

    function plan(delay) {
      const meeting = Math.max(...attending.map(([id, , time]) => time + (id === 'P04' ? delay : 0)))
      const options = []
      function extend(items, time, place, cost) {
        if (items.length === 3) {
          options.push({items, cost, meeting, finish: time})
          return
        }
        for (const event of festival) {
          if (event.group !== items.length) continue
          const arrival = time + walking[place][event.venue]
          const due = event.start - 10
          const total = cost + event.price * size
          if (arrival > due || total > 170 || event.end > 930) continue
          const lunch = event.group === 1 ? 25 : 0
          extend([...items, {...event, arrival, due}], event.end + lunch, event.venue, total)
        }
      }
      extend([], meeting, 'Glasshouse', 0)
      return options.sort((a,b) => a.finish - b.finish || a.cost - b.cost)[0]
    }

    const plans = [plan(0), plan(1)]
    const reason = version => version === 0
      ? t('09:20 正好赶上折纸课的检票截止时间。演出和游船都在码头，午餐后可以原地登船。',
          'The group arrives exactly at the 09:20 cutoff for Paper Folding. The concert and cruise share the pier, so there’s no walk after lunch.')
      : t('错过折纸课后，只能改上版画课。下课时弦乐演出已经开始了。改听爵士乐、吃完午餐再走到码头，已是 13:15，比首班船检票截止晚 10 分钟。',
          'The group misses Paper Folding. Tide Prints ends as the quartet starts. After jazz, lunch and the walk, they reach the pier at 13:15, ten minutes after check-in closes for the first boat.')
    const meal = items => `${clock(items[1].end)}–${clock(items[1].end + 25)} · ${items[1].venue}`
    const costChange = plans[1].cost - plans[0].cost
    const delay = plans[1].finish - plans[0].finish
    const difference = () => t('多花 $'+costChange+'，晚结束 '+delay+' 分钟', '$'+costChange+' more, finishes '+delay+' min later')
    let version
    choices('trip-time', index => {
      version = index
      const {items, cost, finish} = plans[index]
      byId('trip-summary').innerHTML = `<strong>${clock(finish)} ${t('结束','finish')}</strong>
        <span>${size} ${t('人','people')} · $${cost}</span>
        <span>${t(`返程前剩 ${930-finish} 分钟`,`${930-finish} min to spare`)}</span>`
      byId('trip-list').innerHTML = items.map(event => `<li>
        <time>${timeSlot(event)}</time><div><b>${event.name}</b> · ${event.venue}
        <small>${t('到达','Arrive')} ${clock(event.arrival)}　${t('检票截止','Check-in by')} ${clock(event.due)}</small></div>
        <span>$${event.price * size}</span></li>`).join('')
      byId('trip-reason').innerHTML = `<b>${index ? difference() : t('提前 10 分钟检票','Check in 10 minutes early')}</b> ${reason(index)}`
    })
    onSave('calendar', () => {
      const stamp = minutes => '20270116T' + clock(minutes - 480).replace(':','') + '00Z'
      const lines = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//LLaDA//Festival Sample//EN']
      plans[version].items.forEach((event, i) => lines.push('BEGIN:VEVENT',
        `UID:harbor-20270116-${i}@llada.example`, `SEQUENCE:${version}`,
        `DTSTAMP:20270116T00000${version}Z`, `DTSTART:${stamp(event.start)}`, `DTEND:${stamp(event.end)}`,
        `SUMMARY:${event.name}`, `LOCATION:${event.venue}`, `DESCRIPTION:Check in by ${clock(event.due)} Shanghai time`,
        'END:VEVENT'))
      save('visit-v'+(version+1)+'.ics', [...lines,'END:VCALENDAR',''].join('\r\n'))
    })
    onSave('trip-html', () => {
      const {items,cost,finish,meeting} = plans[version]
      const rows = items.map(event => [event.name, event.venue, clock(event.arrival), clock(event.due), timeSlot(event)])
      const head = t(['活动','场地','到达','检票截止','时段'],['Event','Venue','Arrive','Check-in by','Time'])
      const delta = version ? `<p>${t('原行程','Original itinerary')}　${plans[0].items.map(event => event.name).join(' → ')}
        <br>${t('总价','Total')} $${plans[0].cost} → $${cost} · ${t('返程余量','Time to spare')} ${930-plans[0].finish} → ${930-finish} ${t('分钟','min')} · ${difference()}</p>` : ''
      const body = `<p>${t('六人在 Glasshouse 集合','Six people meet at Glasshouse')} · ${clock(meeting)} · ${t('上海时间','Shanghai time')}</p>
        ${table(head,rows)}<p>${t('午餐','Lunch')} ${meal(items)}</p>
        <p><strong>$${cost} · ${t(`距 15:30 还剩 ${930-finish} 分钟`,`${930-finish} minutes before 15:30`)}</strong></p>
        ${delta}<p>${reason(version)}</p>`
      save('itinerary-v'+(version+1)+'.html', reportFile('Harbor Light Festival', [['2027.01.16',body]]))
    })
    inputs('trip', () => [
      [t('根据海报和名单，给 2027 年 1 月 16 日到场的同事排一天行程。全员在 Glasshouse 到齐后一起行动。依次参加完整的工作坊、演出和游船各一场，演出后原地午餐 25 分钟。总票价不超过 170 美元，15:30 前回到 Pier。按海报小字核对往返步行和检票时间，恰好赶到有效。优先最早结束，其次最省钱。交付行程卡和三个事件的 ICS 日历，时区为上海。',
         'Use the poster and attendance list to plan January 16, 2027. Wait for all attendees at Glasshouse. Attend one full workshop, show and cruise, in order. Eat lunch for 25 minutes at the show venue immediately afterwards. Spend at most $170 on tickets and return to Pier by 15:30. Follow walking times and check-in rules. Arrival exactly at cutoff counts. Minimize finish time, then cost. Deliver an itinerary and a three-event ICS calendar in Shanghai time.'),
       {'festival.png':null, 'arrivals.csv':csv([['person_id','name','attendance','arrival_at_glasshouse'],
         ...arrivals.map(([id,name,at])=>[id,name,id==='P05'?t('缺席','absent'):t('参加','attending'),clock(at)])])}],
      [t('按接驳车通知更新安排。保留原版，逐项说明场次、费用和返程余量的变化。新版日历沿用对应事件的 UID，更新 SEQUENCE。',
         'Apply the shuttle update. Keep the original and explain changes to activities, cost and time left. Reuse event UIDs and increment each changed SEQUENCE.'),
       {'change.csv':csv([['person_id','new_arrival_at_glasshouse'],['P04','09:21']])}]
    ])
  }

  function initBrief() {
    // March and April. Merchant cost = face value less the platform contribution.
    const orders = [1200, 800, 1100, 1300]
    const price = 30, unitCost = 11, commission = 0.15
    const discounts = [8, 5, 2]
    const fmt = value => `¥${number(value)}`
    const signed = value => `${value < 0 ? '−' : '+'}${fmt(Math.abs(value))}`
    function month(shop, delivery, discount) {
      const volume = shop + delivery
      const revenue = volume * price
      const cost = volume * unitCost
      const fee = delivery * price * commission
      const coupons = delivery * discount
      return {volume, revenue, cost, fee, coupons, margin:revenue-cost-fee-coupons}
    }
    const march = month(orders[0],orders[1],2)
    const april = discounts.map(rate => month(orders[2],orders[3],rate))
    const delta = row => row.margin - march.margin
    const rows = row => [
      [t('标价收入','Gross sales'), march.revenue, row.revenue],
      [t('原料与包装','Supplies'), march.cost, row.cost],
      [t('平台佣金','Commission'), march.fee, row.fee],
      [t('商家补贴','Discounts'), march.coupons, row.coupons],
      [t('贡献毛利','Contribution'), march.margin, row.margin]
    ]
    const changes = row => rows(row).slice(0,4).map(([label,a,b],i)=>[label,i===0 ? b-a : a-b])
    const heading = () => t(['项目','三月','四月','变化'],['Metric','Mar','Apr','Change'])
    const label = i => t(i ? `假设每单补贴 ${discounts[i]} 元` : '实际每单补贴 8 元',
                         i ? `Scenario · ${fmt(discounts[i])} per order` : 'Actual · ¥8 per order')
    const explanation = () => t('4 月每张 10 元券，平台出 2 元，门店出 8 元。扣除原料、包装和佣金后，新增收入还剩 5,350 元。门店的补贴支出却比上月多了 8,800 元。',
      'The platform funds ¥2 of each ¥10 coupon, leaving ¥8 to the café. After supplies and fees, the extra sales add ¥5,350, short of the ¥8,800 increase in merchant discounts.')
    const assumption = () => t('仅调整四月门店承担的补贴。订单量、标价、原料与包装成本、佣金率保持不变。',
      'Only the April merchant discount changes. Order counts, prices, unit costs and commission rate stay fixed.')
    let selected
    choices('brief-cost', i => {
      selected = i
      const row = april[i]
      byId('brief-chart').innerHTML = `<span>${t('4 月与 3 月相比，贡献毛利的变化（元）','Impact on contribution, April vs March (CNY)')}</span>` +
        changes(row).map(([name,value]) => `<div class="bridge-row">
          <span>${name}</span><div class="bridge-axis"><i class="${value < 0 ? 'negative' : ''}" style="width:${Math.abs(value)/240}%"></i></div>
          <b>${signed(value)}</b></div>`).join('') +
        `<small>${t('贡献毛利 = 标价收入 − 原料与包装 − 平台佣金 − 商家补贴',
                  'Contribution = gross sales − supplies − commission − merchant discounts')}</small>`
      byId('brief-result').innerHTML = `<b>${t('贡献毛利环比变化','Change in contribution')} · ${label(i)}</b>
        <strong>${signed(delta(row))}</strong>
        <div>${fmt(march.margin)} → ${fmt(row.margin)}</div>
        <p>${i ? t(`相比四月实际值，门店少支出 ${fmt(row.margin - april[0].margin)}。`,'The café saves '+fmt(row.margin - april[0].margin)+' against April actuals. ')+assumption() : explanation()}</p>`
    })
    onSave('brief-table', () => {
      const data = rows(march).map(([name,base], idx) => [name,base,...april.map(row=>rows(row)[idx][2])])
      save('cafe.csv',csv([[t('项目（元）','Metric (CNY)'),t('三月','March'), ...discounts.map((_,i)=>label(i))],...data]))
    })
    onSave('deck', () => {
      const overview = rows(april[0]).map(([name,a,b]) => [name,fmt(a),fmt(b),signed(b-a)])
      const options = april.map((row,i) => [label(i),fmt(row.coupons),fmt(row.margin),signed(delta(row))])
      const bars = changes(april[0]).map(([name,value]) =>
        `<div>${name}　<strong>${signed(value)}</strong><span class="bar"><i style="width:${Math.abs(value)/120}%;background:${value<0?'#bd6e30':'#14644f'}"></i></span></div>`).join('')
      save('cafe-brief.html', reportFile(t('咖啡店贡献毛利分析','Café contribution margins'),[
        [t('订单增长 20%，贡献毛利减少 3,450 元','Orders rose 20% while contribution fell ¥3,450'),
          `<p>${t('堂食与外带订单从 1,200 单降到 1,100 单，外卖从 800 单涨到 1,300 单。','In-store orders fell from 1,200 to 1,100. Deliveries grew from 800 to 1,300.')}</p>
          ${table(heading(),overview)}<p>sales.csv · platform.csv · promo.txt</p>`],
        [t('增长的收入去了哪里？','Where did the extra revenue go?'),bars+`<p>${explanation()}</p>`],
        [t('如果改变外卖补贴','Changing the delivery discount'),
         table(t(['四月外卖','补贴','贡献毛利','比三月'],['April delivery','Discounts','Contribution','vs March']),options)
           +`<p><strong>${label(selected)} · ${signed(delta(april[selected]))}</strong></p><p>${assumption()}</p>`]
      ]))
    })
    inputs('brief', () => [[t('订单增长了，为什么门店贡献毛利反而下降？用流水、结算单和促销协议复算两个月的收入与变动成本，把差额拆开。假设外卖单量不变，分别测算四月商家每单补贴 5 元、2 元的结果，交付测算表和三页经营简报，区分实绩和假设。',
      'Reconcile sales, platform fees and promotion terms. Why did contribution fall as orders rose? Attribute the change and model ¥5 and ¥2 merchant discounts per April delivery, holding volume fixed. Deliver a table and three-page brief identifying actuals and scenarios.'),
      {'sales.csv':csv([['month','channel','completed_orders','price_cny','unit_cost_cny'],
        ...orders.map((n,i)=>[i<2?'March':'April',i%2?'delivery':'store',n,price,unitCost])]),
       'platform.csv':csv([['month','commission_rate','platform_share_cny_per_coupon'],['March',commission,2],['April',commission,2]]),
       'promo.txt':t('三月外卖券面值 4 元，四月为 10 元。每笔完成的外卖订单使用一张。平台分摊后，余款由门店承担。佣金按外卖标价收入计取。堂食与到店自取不参加。每单变动成本由原料和包装组成。金额单位为人民币。',
       'Each completed delivery uses one ¥4 coupon in March or ¥10 coupon in April. The café funds the balance after the platform share. Commission applies to delivery sales at list price. In-store orders have neither fee nor discount. Unit cost covers ingredients and packaging. All amounts in CNY.')} ]])
  }

  function initTickets() {
    const header = ['export_row','event_id','order_id','event_type','status','activity','qty']
    const raw = [
      ['X01','E301','ORD01','sale','settled','Paper Folding',8],
      ['X02','E302','ORD02','sale','settled','Tide Prints',4],
      ['X03','E303','ORD03','sale','settled','Clay Tiles',4],
      ['X04','E304','ORD04','sale','settled','String Quartet',5],
      ['X05','E305','ORD05','sale','settled','Harbor Jazz',12],
      ['X06','E306','ORD06','sale','settled','Sea Songs',6],
      ['X07','E307','ORD07','sale','settled','Beacon Cruise',8],
      ['X08','E308','ORD08','sale','settled','Island Loop',10],
      ['X09','E309','ORD09','sale','settled','Estuary Ride',7],
      ['X10','E310','ORD10','sale','settled','Tide Prints',4],
      ['X11','E311','ORD11','sale','settled','Tide Prints',1],
      ['X12','E303','ORD03','sale','settled','Clay Tiles',4],
      ['X13','E313','ORD13','sale','pending','Island Loop',3],
      ['X14','E314','ORD05','refund','settled','Harbor Jazz',2],
      ['X15','E315','ORD07','refund','failed','Beacon Cruise',1]
    ]
    const daily = [[25,192],[23,203],[25,269]]
    const settlement = [[21,156],[21,185],[25,269]]
    const total = data => data.reduce((sum, [,value]) => sum+value, 0)
    const events = csv([header,...raw])
    const statement = (records, field) => csv([['category',field+'_tickets',field+'_usd'],
      ...records.map(([count,dollars],i)=>[categories[i],count,dollars])])
    const files = {'festival.png':null, 'events.csv':events,
      'daily.csv':statement(daily,'reported'), 'settlement.csv':statement(settlement,'net')}

    const seen = new Set()
    const ledger = raw.map(row => {
      const [,id,,type,status,activity,qty] = row
      const {price,group} = festival.find(event=>event.name===activity)
      const reason = seen.has(id) ? 'duplicate' : status === 'settled' ? type : status
      seen.add(id)
      const net = reason === 'sale' ? qty : reason === 'refund' ? -qty : 0
      return {row,price,group,reason,net,amount:net*price}
    })
    const auditHead = () => t(['活动','日报','核对后','结算'],['Category','Daily','Audited','Settled'])
    const category = i => t(['工作坊','现场演出','游船'][i],categories[i])
    const audited = categories.map((_, i) => ledger.filter(e=>e.group===i)
      .reduce(([qty,usd],e) => [qty + e.net, usd + e.amount], [0,0]))
    const examples = [
      ['X03','X12'], ['X05','X14'], ['X02','X10']
    ]
    function finding(i) {
      return [
        t('同一笔 E303 重复导出。保留 X03，剔除 X12 中的 4 张陶艺课门票，每张 9 美元。',
          'E303 appears twice. Keep X03 and exclude the four $9 Clay Tiles tickets repeated in X12.'),
        t('订单 ORD05 售出 12 张爵士乐门票，随后退款 2 张。日报漏掉了 X14 的 18 美元退款。',
          'ORD05 sold 12 jazz tickets and refunded two. The report missed the $18 refund on X14.'),
        t('两笔都是 4 张版画课门票，但订单号和事件编号都不同。两笔都应计入。',
          'Both are for four printmaking tickets. Their order and event IDs differ, so both sales count.')
      ][i]
    }
    function renderAudit(i) {
      byId('audit-totals').innerHTML =
        `<div>${t('原日报','Daily report')}<b>$${total(daily)}</b></div><span>→</span>
        <div>${t('应结算','Net settlement')}<b>$${total(settlement)}</b></div>`
      const selected = ledger.filter(e=>examples[i].includes(e.row[0]))
      byId('audit-proof').innerHTML = '<p>'+finding(i)+'</p>' + table(
        t(['行号','事件','订单','票数','计入'],['Row','Event','Order','Qty','Net']),
        selected.map(({row,net,amount})=>[...row.slice(0,3),row[6],(net<0?'−':'')+'$'+Math.abs(amount)]))
      byId('audit-receipt').innerHTML =
        `<div class="receipt-stub">Harbor Light Festival</div>
        <strong>${t('票务结算单','Settlement')}</strong>` +
        settlement.map(([qty,value],j)=>`<div class="${j===(i===1?1:0)?'affected':''}">
          <span>${category(j)}<small>${qty} ${t('张','tickets')}</small></span><b>$${value}</b></div>`).join('') +
        `<div class="receipt-total">${t('净额','Net total')}<b>$${total(settlement)}</b></div>`
    }
    choices('audit-picks',renderAudit)
    onSave('ledger', () => save('ledger.csv',csv([
      [...header,'unit_usd','net_qty','net_usd','reason'],
      ...ledger.map(e=>[...e.row,e.price,e.net,e.amount,e.reason])
    ])))
    onSave('report', () => {
      const sales = ledger.reduce((sum,e)=>sum+Math.max(0,e.amount),0)
      const steps = [total(daily),sales,total(audited)].map((value,i)=>
        `<div>${t(['原日报','剔除重复入账','计入部分退款'][i],['Original','Deduplicated','After refund'][i])}
        <strong>$${value}</strong><span class="bar"><i style="width:${value/total(daily)*100}%"></i></span></div>`).join('')
      const counts = categories.map((_,i) => [category(i), ...[daily,audited,settlement].map(data =>
        `${data[i][0]} ${t('张','tickets')} · $${data[i][1]}`)])
      const evidence = examples.map((ids,i) => {
        const refs = ids.map(id=>id+' / '+raw.find(row=>row[0]===id)[1])
        return `<p>${refs.join(' + ')}　${finding(i)}</p>`
      }).join('')
      const body = steps + table(auditHead(),counts) + evidence
      save('report.html',reportFile('Harbor Light Festival', [[t('日报高估 54 美元，核对后与结算单一致','The report overstated sales by $54. The corrected totals reconcile.'),body]]))
    })
    inputs('audit', () => [[t('请对照票价海报、流水、日报和结算单逐笔核对。相同 event_id 只保留最早导出行，只有 settled 生效，退款按数量扣减。列出导致差额的行号，按项目类别复核，交付含全部导出行和排除原因的 ledger.csv 及一页图文报告。',
      'Reconcile the poster, event log, daily report and settlement. Keep the first export per event_id, count only settled events and subtract refunds by quantity. Identify the rows behind the discrepancy. Deliver ledger.csv with every row and exclusion reason, and a one-page illustrated report by category.'),files]])
    initSQL(raw, header, files)
  }

  function initSQL(raw, header, files) {
    const oldQuery = `SELECT p.category,
       SUM(e.qty) AS reported_tickets,
       SUM(e.qty * p.unit_usd) AS reported_usd
FROM events AS e
JOIN prices AS p ON p.activity = e.activity
WHERE e.status = 'settled' AND e.event_type = 'sale'
GROUP BY p.category
ORDER BY p.category;`
    const fixedQuery = `WITH ranked AS (
  SELECT *, ROW_NUMBER() OVER (
    PARTITION BY event_id ORDER BY export_row
  ) AS seq
  FROM events
), net AS (
  SELECT activity,
    CASE event_type WHEN 'refund' THEN -qty
                    WHEN 'sale' THEN qty END AS n
  FROM ranked
  WHERE seq = 1 AND status = 'settled'
)
SELECT category, SUM(n) AS reported_tickets,
       SUM(n * unit_usd) AS reported_usd
FROM net JOIN prices USING (activity)
GROUP BY category ORDER BY category;`
    const queries = [oldQuery,fixedQuery]
    const prices = festival.map(p => [p.name,categories[p.group],p.price])
    // SQLite snapshots for the supplied fixtures. Each extra row is tested in isolation.
    const tests = [
      {extra:[], before:[73,664], after:[67,610]},
      {extra:[['X16',...raw[8].slice(1)]], before:[80,727], after:[67,610]},
      {extra:[['X16','E316','ORD08','refund','settled','Island Loop',1]], before:[73,664], after:[66,599]}
    ]
    function insert(name, records) {
      const value = item => typeof item === 'number' ? item : "'" + item.replaceAll("'","''") + "'"
      return `INSERT INTO ${name} VALUES\n` + records.map(row=>'  ('+row.map(value).join(', ')+')').join(',\n')+';'
    }
    function testScript() {
      const lines = [
        '-- sqlite3 :memory: < regression.sql',
        '-- Test 1: source data. Test 2: duplicate E309. Test 3: one more refund for ORD08.',
        '-- Each case starts from the source data. Results are tickets and USD.',
        'SAVEPOINT ticket_demo;',
        `CREATE TEMP TABLE events (${header.map(name => name + (name === 'qty' ? ' INTEGER' : ' TEXT')).join(', ')});`,
        'CREATE TEMP TABLE prices (activity TEXT PRIMARY KEY, category TEXT, unit_usd INTEGER);',
        insert('events',raw),insert('prices',prices),
        'CREATE TEMP VIEW original_report AS\n'+oldQuery,
        'CREATE TEMP VIEW repaired_report AS\n'+fixedQuery
      ]
      tests.forEach(({extra,before,after},i) => {
        lines.push(`-- Case ${i+1}. Original: ${before.join(', ')}. Expected after repair: ${after.join(', ')}.`)
        lines.push('SAVEPOINT single_case;')
        if (extra.length) lines.push(insert('events',extra))
        for (const variant of ['original','repaired']) {
          lines.push(`SELECT ${i+1} AS test_case, '${variant}' AS version, SUM(reported_tickets) AS tickets, SUM(reported_usd) AS usd FROM ${variant}_report;`)
        }
        lines.push('ROLLBACK TO single_case;', 'RELEASE single_case;')
      })
      lines.push('ROLLBACK TO ticket_demo;', 'RELEASE ticket_demo;')
      return lines.join('\n')+'\n'
    }

    let scenario = 0, version = 1
    function render() {
      const test = tests[scenario]
      const [tickets,money] = version ? test.after : test.before
      const descriptions = [
        version ? t('按事件编号去重，再用负数记录退款。日报与结算单逐类相符。',
          'Count each event once and subtract refunds. All three categories now reconcile.')
          : t('原查询只算售票收入，漏扣了 18 美元的退款，还把一笔 36 美元的票款算了两次。',
            'Counting only sales misses an $18 refund. The duplicated sale adds another $36.'),
        t('再次导入 E309 这笔交易。7 张游船票共 63 美元，日报中只能算一次。',
          'E309 arrives again. The seven boat tickets worth $63 should only count once.'),
        t('订单 ORD08 又退了 1 张票。日报应少 1 张票，收入也应少 11 美元。',
          'One more $11 ticket on ORD08 is refunded. Both the count and amount should fall.')
      ]
      const code = byId('sql-code')
      const tokens = queries[version].split(/('[^']+'|\b(?:SELECT|AS|FROM|JOIN|WHERE|GROUP BY|ORDER BY|PARTITION BY|ON|WITH|USING|CASE|WHEN|THEN|END|AND|OVER)\b)/g)
      code.replaceChildren(...tokens.map((token,index) => {
        if (index % 2 === 0) return token
        const span = document.createElement(token.startsWith("'") ? 'span' : 'em')
        span.textContent = token
        return span
      }))
      code.scrollTop = 0
      const difference = money - test.after[1]
      byId('sql-result').innerHTML = `<p>${descriptions[scenario]}</p>
        <div class="sql-sum"><b>${tickets} ${t('张','tickets')}</b><strong>$${money}</strong></div>
        <div class="sql-verdict ${difference ? 'over' : ''}">
        <span>${t('预期净额','Expected')} $${test.after[1]}</span>
        <b>${difference ? t(`多计 $${difference}`,`$${difference} too high`) : t('✓ 核对一致','✓ Matches')}</b></div>`
    }
    choices('sql-version', i => {version=i; render()})
    choices('sql-tests', i => {scenario=i; render()})
    onSave('query', () => save(version?'fixed.sql':'original.sql',queries[version]+'\n'))
    onSave('tests', () => save('regression.sql',testScript()))
    inputs('sql', () => [[t('接手票务日报，保留原查询和输出列名。在本地 SQLite 里用 events.csv 和海报票价复现问题。每个 event_id 以首条为准，仅统计 settled 事件，部分退款计负。修复查询，核对结算记录，再分别重放 E309 和为 ORD08 新增一张已结算的退款。提交 SQL、测试数据和三组结果。',
      'Keep the original SQL and column names. Reproduce the error in SQLite using events.csv and poster prices. Keep the earliest row per event_id, count only settled events and subtract refunds. Fix the query and check the settlement. Separately replay E309 and refund one ticket on ORD08. Deliver SQL, fixtures and all three test results.'),
      {...files,'original.sql':oldQuery+'\n','prices.csv':csv([['activity','category','unit_usd'],...prices])}]])
  }

  initTrip()
  initBrief()
  initTickets()
})()
