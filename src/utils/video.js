const YOUTUBE_ID_PATTERN = /^[A-Za-z0-9_-]{6,}$/

function isAllowedProtocol(protocol) {
  return protocol === 'http:' || protocol === 'https:'
}

export function getVideoEmbed(videoUrl) {
  if (!videoUrl || typeof videoUrl !== 'string') return null

  let url
  try {
    url = new URL(videoUrl, window.location.origin)
  } catch {
    return null
  }

  if (!isAllowedProtocol(url.protocol)) return null

  const hostname = url.hostname.toLowerCase().replace(/^www\./, '')

  if (hostname === 'youtu.be') {
    const id = url.pathname.split('/').filter(Boolean)[0]
    if (id && YOUTUBE_ID_PATTERN.test(id)) {
      return { type: 'youtube', src: `https://www.youtube.com/embed/${id}?rel=0` }
    }
    return null
  }

  if (hostname === 'youtube.com' || hostname.endsWith('.youtube.com')) {
    let id = null
    const parts = url.pathname.split('/').filter(Boolean)

    if (url.pathname === '/watch') {
      id = url.searchParams.get('v')
    } else if (['embed', 'shorts', 'live', 'v'].includes(parts[0])) {
      id = parts[1]
    }

    if (id && YOUTUBE_ID_PATTERN.test(id)) {
      return { type: 'youtube', src: `https://www.youtube.com/embed/${id}?rel=0` }
    }
    return null
  }

  if (/\.(mp4|webm|ogg|mov)$/i.test(url.pathname)) {
    return { type: 'video', src: url.toString() }
  }

  return { type: 'link', href: url.toString() }
}
