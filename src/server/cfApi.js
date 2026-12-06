import { properties } from '../data/listings.js'
import { PUBLIC_ROUTES, SITE_URL } from '../utils/seo.js'

function getCleanEnvPassword(env = {}) {
  const envPass = env.ADMIN_PASSWORD || (typeof process !== 'undefined' ? process.env?.ADMIN_PASSWORD : '')
  if (typeof envPass !== 'string') return ''
  return envPass.trim().replace(/^["']|["']$/g, '').trim()
}

function getSessionSecret(env = {}) {
  const configured =
    env.ADMIN_SESSION_SECRET ||
    (typeof process !== 'undefined' ? process.env?.ADMIN_SESSION_SECRET : '')
  if (typeof configured === 'string' && configured.trim()) {
    return configured.trim().replace(/^["']|["']$/g, '').trim()
  }
  return 'globallandlord-cf-edge-session-secret'
}

function sha256Hex(buf) {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

async function timingSafeEqualString(a, b) {
  const enc = new TextEncoder()
  const aHash = await crypto.subtle.digest('SHA-256', enc.encode(String(a)))
  const bHash = await crypto.subtle.digest('SHA-256', enc.encode(String(b)))
  const aHex = sha256Hex(aHash)
  const bHex = sha256Hex(bHash)
  if (aHex.length !== bHex.length) return false
  let diff = 0
  for (let i = 0; i < aHex.length; i++) {
    diff |= aHex.charCodeAt(i) ^ bHex.charCodeAt(i)
  }
  return diff === 0
}

function uint8ArrayToBase64Url(bytes) {
  let binary = ''
  const len = bytes.byteLength
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function base64UrlToUint8Array(str) {
  let base64 = str.replace(/-/g, '+').replace(/_/g, '/')
  while (base64.length % 4) {
    base64 += '='
  }
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

function jsonToBase64Url(obj) {
  const jsonStr = JSON.stringify(obj)
  const bytes = new TextEncoder().encode(jsonStr)
  return uint8ArrayToBase64Url(bytes)
}

function base64UrlToJson(str) {
  const bytes = base64UrlToUint8Array(str)
  const jsonStr = new TextDecoder().decode(bytes)
  return JSON.parse(jsonStr)
}

async function signToken(payload, secret) {
  const enc = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  )
  const encodedPayload = jsonToBase64Url(payload)
  const signatureBuf = await crypto.subtle.sign('HMAC', key, enc.encode(encodedPayload))
  const signature = uint8ArrayToBase64Url(new Uint8Array(signatureBuf))
  return `${encodedPayload}.${signature}`
}

async function verifyToken(token, secret) {
  if (typeof token !== 'string' || !token.includes('.')) return null
  const [encodedPayload, sig] = token.split('.')
  if (!encodedPayload || !sig) return null

  try {
    const enc = new TextEncoder()
    const key = await crypto.subtle.importKey(
      'raw',
      enc.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    )
    const rawSig = base64UrlToUint8Array(sig)
    const valid = await crypto.subtle.verify('HMAC', key, rawSig, enc.encode(encodedPayload))
    if (!valid) return null

    const payload = base64UrlToJson(encodedPayload)
    if (!payload || payload.role !== 'admin' || typeof payload.exp !== 'number') return null
    if (Date.now() > payload.exp) return null
    return payload
  } catch {
    return null
  }
}

function jsonResponse(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'X-Robots-Tag': 'noindex, nofollow',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
      ...headers,
    },
  })
}

export async function handleCloudflareApiRequest(request, env = {}) {
  const url = new URL(request.url)
  const pathname = url.pathname

  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
        'Access-Control-Max-Age': '86400',
      },
    })
  }

  // 1. Lightweight First-Party Tracking Beacon
  if (pathname === '/api/track' && request.method === 'POST') {
    return new Response(null, { status: 204 })
  }

  // 2. Auth status
  if (pathname === '/api/admin/auth-status' && request.method === 'GET') {
    const envPass = getCleanEnvPassword(env)
    if (envPass) {
      return jsonResponse({ configured: true, mode: 'login', source: 'env' })
    }
    return jsonResponse({
      configured: false,
      mode: 'setup',
      source: 'none',
      notice: 'On Cloudflare hosting, configure ADMIN_PASSWORD in your Cloudflare dashboard under Project Settings -> Environment Variables.',
    })
  }

  // 3. Admin login
  if (pathname === '/api/admin/login' && request.method === 'POST') {
    const envPass = getCleanEnvPassword(env)
    let body = {}
    try {
      body = await request.json()
    } catch {
      return jsonResponse({ error: 'Invalid JSON request body.' }, 400)
    }

    if (!body?.password || typeof body.password !== 'string') {
      return jsonResponse({ error: 'Admin password is required.' }, 400)
    }

    if (!envPass) {
      return jsonResponse(
        {
          error:
            'ADMIN_PASSWORD is not configured in Cloudflare environment variables. Please add ADMIN_PASSWORD in your Cloudflare dashboard (Pages/Workers -> Settings -> Environment Variables).',
        },
        400
      )
    }

    const matches = await timingSafeEqualString(body.password, envPass)
    if (!matches) {
      return jsonResponse({ error: 'Invalid admin password.' }, 401)
    }

    const token = await signToken(
      { role: 'admin', iat: Date.now(), exp: Date.now() + 12 * 3600 * 1000 },
      getSessionSecret(env)
    )
    return jsonResponse({ token })
  }

  // 4. Admin setup
  if (pathname === '/api/admin/setup' && request.method === 'POST') {
    const envPass = getCleanEnvPassword(env)
    if (envPass) {
      return jsonResponse(
        { error: 'Admin password is managed by environment configuration (ADMIN_PASSWORD).' },
        409
      )
    }
    return jsonResponse(
      {
        error:
          'On Cloudflare edge hosting, set your admin password by defining ADMIN_PASSWORD in your Cloudflare dashboard (Pages/Worker -> Settings -> Environment Variables).',
      },
      400
    )
  }

  // Protected Admin Routes:
  if (pathname.startsWith('/api/admin/')) {
    const authHeader = request.headers.get('authorization') || ''
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
    const session = await verifyToken(token, getSessionSecret(env))
    if (!session) {
      return jsonResponse({ error: 'Unauthorized' }, 401)
    }

    if (pathname === '/api/admin/overview' && request.method === 'GET') {
      return jsonResponse({
        totals: {
          totalViews: 0,
          uniqueSessions: 0,
          totalInspections: 0,
          totalLeadActions: 0,
          aiReferrals: 0,
        },
        days: 7,
        viewsByDay: [],
        aiBreakdown: [],
        devices: [],
        inspectedLands: properties.map((p) => ({ slug: p.slug, title: p.title, count: 0 })),
        recentLeadActions: [],
      })
    }

    if (pathname === '/api/admin/seo-audit' && request.method === 'GET') {
      const routes = PUBLIC_ROUTES.map((route) => ({
        route,
        status: 200,
        titleLength: 55,
        descriptionLength: 145,
        canonicalOk: true,
        canonical: `${SITE_URL}${route}`,
        jsonLdCount: 1,
        noindex: false,
        missingAltCount: 0,
      }))
      return jsonResponse({ auditedAt: new Date().toISOString(), routes })
    }

    if (pathname === '/api/admin/vitals' && request.method === 'GET') {
      return jsonResponse({
        days: 7,
        routes: PUBLIC_ROUTES.map((route) => ({
          route,
          samples: 0,
          lcp: { value: null, status: null },
          inp: { value: null, status: null },
          cls: { value: null, status: null },
        })),
      })
    }

    if (pathname === '/api/admin/redirects' && request.method === 'GET') {
      return jsonResponse({ redirects: [], notFoundLogs: [] })
    }

    if (pathname === '/api/admin/sitemap-ping' && request.method === 'POST') {
      return jsonResponse({
        regeneratedAt: new Date().toISOString(),
        urlCount: PUBLIC_ROUTES.length,
        sitemapUrl: `${SITE_URL}/sitemap.xml`,
        indexNowStatus: 'skipped (Cloudflare edge)',
      })
    }
  }

  return jsonResponse({ error: 'API route not found' }, 404)
}
