;(() => {
  const gallery = document.querySelector('.films')
  const tabs = [...gallery.querySelectorAll('[role="tab"]')]
  const panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')))
  const players = [...panels, document.getElementById('play-thermal')]
  const videos = players.map(panel => panel.querySelector('video'))

  // 两个语言版本逐帧对齐。芯片回放独立于游戏标签，切换语言时保留播放位置和速度。
  const editions = players.map((panel, i) => {
    const video = videos[i]
    const file = panel.querySelector('.film-file')
    const prompt = panel.querySelector('.film-prompt')
    const zhPrompt = prompt?.getAttribute('href')
    const zh = video.getAttribute('src')
    const images = [...panel.querySelectorAll('[data-en-poster]')].map(element => {
      const attr = element === video ? 'poster' : 'src'
      return { element, attr, original: element.getAttribute(attr) }
    })
    return lang => {
      const en = lang === 'en'
      const src = en ? video.dataset.enSrc : zh
      file.href = src
      file.download = 'Air-Preview-' + panel.id.slice(5) + '-' + lang + '.mp4'
      if (prompt) prompt.href = en ? prompt.dataset.enHref : zhPrompt
      for (const {element, attr, original} of images) {
        const next = en ? element.dataset.enPoster : original
        if (next !== element.getAttribute(attr)) element.setAttribute(attr, next)
      }
      return src
    }
  })
  // Some static hosts ignore Range and return the entire film even for a
  // one-byte request. Reuse that response as a seekable source. Offline
  // reports already have Blob URLs and never need this request.
  const preparing = new WeakMap()
  const localURLs = new WeakMap()
  const hasRanges = new Set()
  function setPlayback(video, position, run = true) {
    const src = video.getAttribute('src')
    const finish = () => {
      if (position !== undefined) video.currentTime = position
      if (run && !video.closest('[hidden]')) video.play().catch(() => { video.controls = true })
    }
    const url = new URL(src, document.baseURI)
    if (!/^https?:$/.test(url.protocol) || url.origin !== location.origin || hasRanges.has(src)) {
      finish()
      return
    }
    let pending = preparing.get(video)
    if (pending?.src === src) {
      pending.position = position
      pending.run = run
      return
    }
    pending = {src, position, run}
    preparing.set(video, pending)
    video.setAttribute('aria-busy', 'true')
    fetch(src, {headers: {Range: 'bytes=0-0'}}).then(response => {
      if (response.status === 206) hasRanges.add(src)
      else if (response.status === 200) return response.blob()
    }).catch(() => null).then(blob => {
      if (preparing.get(video) !== pending) return
      preparing.delete(video)
      video.removeAttribute('aria-busy')
      if (video.getAttribute('src') !== src) return
      if (blob) {
        const objectURL = URL.createObjectURL(blob)
        localURLs.set(video, objectURL)
        video.src = objectURL
      }
      position = pending.position
      run = pending.run
      finish()
    })
  }

  function syncLanguage(index) {
    const video = videos[index]
    const lang = document.documentElement.lang
    const src = editions[index](lang)
    if (video.lang === lang) return
    const pending = preparing.get(video)
    const resume = pending ? pending.run : !video.paused && !video.ended
    const position = pending?.position ?? (video.ended ? 0 : video.currentTime)
    preparing.delete(video)
    video.removeAttribute('aria-busy')
    if (localURLs.has(video)) {
      URL.revokeObjectURL(localURLs.get(video))
      localURLs.delete(video)
    }
    const speed = video.playbackRate
    video.pause()
    video.lang = lang
    video.preload = 'none'
    video.src = src
    video.defaultPlaybackRate = speed
    video.playbackRate = speed
    if (position > 0 || resume) setPlayback(video, position, resume)
  }
  document.addEventListener('reportlanguage', () => {
    players.forEach((_, i) => syncLanguage(i))
  })

  function select(index) {
    tabs.forEach((tab, i) => {
      const active = i === index
      tab.setAttribute('aria-selected', String(active))
      tab.tabIndex = active ? 0 : -1
      if (!active) videos[i].pause()
      panels[i].hidden = !active
    })
    syncLanguage(index)
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => {
      select(index)
      history.replaceState(history.state, '', '#' + panels[index].id)
    })
    tab.addEventListener('keydown', event => {
      const next = {
        ArrowLeft: (index + tabs.length - 1) % tabs.length,
        ArrowRight: (index + 1) % tabs.length,
        Home: 0, End: tabs.length - 1
      }[event.key]
      if (next === undefined) return
      event.preventDefault()
      tabs[next].focus()
      tabs[next].click()
    })
  })

  players.forEach((panel, index) => {
    const video = videos[index]
    const cover = panel.querySelector('.film-cover')
    cover.hidden = false
    video.controls = false
    function play(start) {
      cover.hidden = true
      video.controls = true
      const bounds = video.getBoundingClientRect()
      if (bounds.top < document.querySelector('.topbar').offsetHeight || bounds.bottom > innerHeight - 8) {
        video.scrollIntoView({block:'center', behavior:'instant'})
      }
      setPlayback(video, start)
    }
    cover.addEventListener('click', () => {
      play()
      video.focus({preventScroll:true})
    })

    // Source frames in the final 30 fps edit, independent of the rounded time labels.
    const buttons = [...panel.querySelectorAll('[data-frame]')]
    const times = buttons.map(button => Number(button.dataset.frame) / 30)
    let current = -1
    function highlight(time) {
      const next = times.findLastIndex(t => time + .001 >= t)
      if (current === next) return
      current = next
      buttons.forEach((button, i) => button.setAttribute('aria-current', String(i === current)))
    }
    buttons.forEach((button, i) => {
      button.addEventListener('click', () => {
        highlight(times[i])
        play(times[i])
      })
    })
    for (const event of ['timeupdate', 'loadedmetadata', 'seeked']) {
      video.addEventListener(event, () => highlight(video.currentTime))
    }
    highlight(0)
  })

  const demos = document.querySelectorAll('#demo video')
  for (const video of demos) {
    video.addEventListener('play', () => {
      for (const other of demos) if (other !== video && !other.paused) other.pause()
    })
  }
  function openLink() {
    const hash = location.hash.slice(1)
    if (hash === 'demo') select(0)
    const target = panels.findIndex(panel => panel.id === hash)
    if (target < 0) return
    select(target)
  }
  window.addEventListener('hashchange', openLink)
  players.forEach((_, i) => syncLanguage(i))
  openLink()
})()
