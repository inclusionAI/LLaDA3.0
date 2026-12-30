// 仅在离线单文件中使用。每条视频只解码一次，切换语言时复用短的 Blob URL。
;(() => {
  function mediaUrl(encoded, type = 'video/mp4') {
    const chunks = []
    const step = 262144 // 每段在完整的 Base64 四字符组之后截断
    for (let i = 0; i < encoded.length; i += step) {
      const decoded = atob(encoded.slice(i, i + step))
      const bytes = new Uint8Array(decoded.length)
      for (let j = 0; j < decoded.length; j++) bytes[j] = decoded.charCodeAt(j)
      chunks.push(bytes)
    }
    return URL.createObjectURL(new Blob(chunks, {type}))
  }
  for (const link of document.querySelectorAll('.film-prompt')) {
    for (const attr of ['href', 'data-en-href']) {
      const key = 'data-inline-' + attr
      if (!link.hasAttribute(key)) continue
      link.setAttribute(attr, mediaUrl(link.getAttribute(key), 'text/plain;charset=utf-8'))
      link.removeAttribute(key)
    }
  }
  for (const video of document.querySelectorAll('video')) {
    for (const attr of ['src', 'data-en-src']) {
      const key = 'data-inline-' + attr
      if (!video.hasAttribute(key)) continue
      const source = mediaUrl(video.getAttribute(key))
      video.removeAttribute(key)
      video.setAttribute(attr, source)
    }
  }
})()
