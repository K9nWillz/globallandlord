import crypto from 'node:crypto'

const AI_DOMAINS = [
  'chatgpt.com',
  'chat.openai.com',
  'perplexity.ai',
  'claude.ai',
  'gemini.google.com',
  'copilot.microsoft.com',
  'you.com',
  'phind.com',
  'kagi.com',
]

const SEARCH_DOMAINS = [
  'google.',
  'bing.com',
  'duckduckgo.com',
  'search.yahoo.',
  'ecosia.org',
  'yandex.',
  'baidu.com',
]

const SOCIAL_DOMAINS = [
  'facebook.com',
  'fb.com',
  'l.facebook.com',
  'm.facebook.com',
  'instagram.com',
  'l.instagram.com',
  'tiktok.com',
  't.co',
  'x.com',
  'twitter.com',
  'linkedin.com',
  'lnkd.in',
  'youtube.com',
  'youtu.be',
  'whatsapp.com',
  'wa.me',
]

const BOT_UA_REGEX =
  /(bot|crawler|spider|slurp|lighthouse|headlesschrome|playwright|puppeteer|curl\/|wget\/|python-requests|go-http-client|bytespider|ahrefs|semrush|mj12bot|dotbot|petalbot|yandexbot|bingpreview|facebookexternalhit|oai-searchbot|claude-searchbot|perplexitybot|gptbot|claudebot)/i

export function isBotUserAgent(userAgent = '') {
  if (!userAgent) return false
  return BOT_UA_REGEX.test(userAgent)
}

export function detectDeviceType(userAgent = '') {
  return /(mobile|iphone|ipod|android.*mobile|windows phone|blackberry)/i.test(userAgent)
    ? 'Mobile'
    : 'Desktop'
}

export function extractReferrerHost(referrer = '', ownHostname = 'thegloballandlord.com') {
  if (!referrer || typeof referrer !== 'string') return ''
  try {
    const parsed = new URL(referrer)
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '')
    if (!host || host === ownHostname.toLowerCase().replace(/^www\./, '')) {
      return ''
    }
    return host
  } catch {
    return ''
  }
}

export function classifyReferrer(referrer = '', ownHostname = 'thegloballandlord.com') {
  const host = extractReferrerHost(referrer, ownHostname)
  if (!host) {
    return { domain: 'direct', channel: 'Direct' }
  }

  if (AI_DOMAINS.some((d) => host === d || host.endsWith(`.${d}`))) {
    return { domain: host, channel: 'AI Search' }
  }
  if (SEARCH_DOMAINS.some((d) => host.includes(d))) {
    return { domain: host, channel: 'Search' }
  }
  if (SOCIAL_DOMAINS.some((d) => host === d || host.endsWith(`.${d}`))) {
    return { domain: host, channel: 'Social' }
  }
  return { domain: host, channel: 'Referral' }
}

export function hashDailySession(ip = '', userAgent = '', salt = 'gl-session', now = new Date()) {
  const day = now.toISOString().slice(0, 10)
  return crypto
    .createHash('sha256')
    .update(`${day}|${salt}|${ip}|${userAgent}`)
    .digest('hex')
    .slice(0, 24)
}

export function computeP75(values = []) {
  const nums = values.filter((v) => typeof v === 'number' && Number.isFinite(v) && v >= 0)
  if (nums.length === 0) return null
  const sorted = [...nums].sort((a, b) => a - b)
  const idx = Math.max(0, Math.ceil(0.75 * sorted.length) - 1)
  return Number(sorted[idx].toFixed(3))
}

export function gradeWebVital(metricName, value) {
  if (value === null || value === undefined || !Number.isFinite(value)) return 'none'
  if (metricName === 'LCP') {
    if (value <= 2500) return 'good'
    if (value <= 4000) return 'needs-improvement'
    return 'poor'
  }
  if (metricName === 'INP') {
    if (value <= 200) return 'good'
    if (value <= 500) return 'needs-improvement'
    return 'poor'
  }
  if (metricName === 'CLS') {
    if (value <= 0.1) return 'good'
    if (value <= 0.25) return 'needs-improvement'
    return 'poor'
  }
  return 'none'
}

export function normalizeSafeRoute(rawPath = '/') {
  if (typeof rawPath !== 'string') return '/'
  const clean = rawPath.split('?')[0].split('#')[0].trim()
  if (!clean.startsWith('/')) return '/'
  return clean.slice(0, 200)
}
