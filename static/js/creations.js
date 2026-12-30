// The prompts are abridged for playback. The four image-conditioned
// requests, including the reference PNGs, live in prompts/creation/.
// Ratio of median AR and Self-Spec request times for identical output budgets.
const pairedRequests = {
  harbor: {ar:[12.6878477986902, 12.684593779966235, 12.704522226005793], ss:[3.7283609099686146, 3.730328604578972, 3.770549140870571]},
  cafe: {ar:[12.699144311249256, 12.760750219225883, 12.703101720660925], ss:[3.7360542062669992, 3.7343134731054306, 3.7297024726867676]},
  guide: {ar:[12.725545734167099, 12.725074091926217, 12.715169982984662], ss:[3.784885747358203, 3.767259379848838, 3.760483806952834]},
  ledger: {ar:[12.74644185602665, 12.738957731053233, 13.05512017942965], ss:[3.3230281434953213, 3.3141674045473337, 3.3143070060759783]},
  desk: {ar:[12.573795147240162, 12.572787765413523, 13.673322588205338], ss:[4.205039763823152, 3.8004503156989813, 3.8063626997172832]},
  pelican: pelicanFilms.coast.times
}
function compareMedianTimes(values) {
  const median=rows=>[...rows].sort((a,b)=>a-b)[1]
  const ar=median(values.ar),ss=median(values.ss)
  return {ar,ss,ratio:ar/ss}
}
const airComparison = {
  outputTokens:3072,
  runs: Object.fromEntries(Object.entries(pairedRequests).map(([name,values])=>[name,compareMedianTimes(values)]))
}

const creationExamples = {
  harbor: t => ({
    title:t('港湾灯光节','Harbor Light'), filename:'harbor-light.svg',
    file:t('海报参考图','Poster reference'),
    prompt:t('参照这张图，用 SVG 画一张「港湾灯光节」复古海报。保留落日、帆船和海浪，标出日期和三场活动的时间。',
      'Draw a retro SVG poster for Harbor Light using the reference. Keep the sunset, sailboat and waves. Include the date and three event times.')
  }),
  cafe: t => ({
    title:t('云上咖啡','Cloud Nine'), filename:'cloud-nine.html',
    demo:[[1700,201,347,'tea'],[3100,150,616,'plus'],[4660,93,330,'latte']],
    file:t('点单页设计稿','Menu mockup'),
    prompt:t('把云上咖啡的设计稿做成点单网页。用 SVG 画出拿铁拉花。切换抹茶、增减杯数时，饮品和总价要同步更新。',
      'Turn this café mockup into a working menu. Draw the latte art in SVG. Update the drink and total as I switch to matcha and add a cup.')
  }),
  guide: t => ({
    title:t('周六出游手册','A day by the bay'), filename:'day-trip.html',
    demo:[[2300,759,200,'late']],
    file:t('路线参考图 · 到达名单 · 变更表','Map mockup + 2 CSVs'),
    prompt:t('按参考图把两套行程做成六人出游手册。全员到齐时间从 09:20 改成 09:21 时，地图路线、活动和总票价一起更新。',
      'Build a trip planner for six using this mockup. Switch arrival from 09:20 to 09:21 and update the map, events and fares together.')
  }),
  ledger: t => ({
    title:t('灯光节票务日报','Ticket reconciliation'), filename:'ticket-report.html',
    demo:[[1750,348,131,'dedup'],[3560,565,131,'refund']],
    file:t('日报设计稿 · 流水 · 日报 · 结算单','Report mockup + 3 CSVs'),
    prompt:t('参照设计稿，把 15 条票务流水的核对结果做成交互日报。点击去重和退款，展示 54 美元的差额如何归零。',
      'Visualize the reconciliation of 15 ticket entries. Use the mockup to show how removing a duplicate and applying a refund close the $54 gap.')
  }),
  desk: t => ({
    title:t('交互式桌面','Interactive desktop'), filename:'air-desktop.html',
    width:1100, height:600,
    prompt:t('做一个单文件 HTML 桌面。画一张山间落日壁纸，加上菜单栏和五个应用。启动时并排打开记事本和时钟。',
      'Build a standalone HTML desktop with a mountain sunset wallpaper, a menu bar and five apps. Open Notepad and Clock side by side.')
  }),
  pelican: (t,variant) => variant==='classic' ? {
    title:t('鹈鹕骑车 · 一句话版','Pelican ride · One line'), filename:'pelican.html',
    prompt:t(pelicanFilms.classic.prompt,'Create an HTML file with a 2D SVG animation of a pelican riding a bicycle.')
  } : {
    title:t('鹈鹕骑车 · 海滨版','Pelican ride · Seaside'), filename:'pelican-seaside.html',
    prompt:t('用 HTML 和 SVG 画一只沿海骑车的鹈鹕。让它的双脚跟着踏板交替转动，红围巾随风飘起。画面像一张复古旅行海报。',
      'Animate a pelican cycling by the sea in HTML and SVG. Keep its feet on the pedals and let its red scarf flutter. Use a vintage travel poster style.')
  }
}
