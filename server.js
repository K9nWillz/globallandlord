import crypto from 'node:crypto'
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { getDb } from './db/sqlite.js'
import { runMigrations } from './db/migrate.js'
import {
  getAuthStatus,
  claimFirstRunPassword,
  verifyAdminPassword,
  signAdminToken,
  verifyAdminToken,
} from './db/auth.js'
import { properties } from './src/data/listings.js'
import {
  PUBLIC_ROUTES,
  SITE_URL,
  getPropertyFromUrl,
  getViewFromLocation,
} from './src/utils/seo.js'
import { injectSeoIntoHtml } from './src/utils/htmlSeo.js'
import {
  classifyReferrer,
  computeP75,
  detectDeviceType,
  gradeWebVital,
  hashDailySession,
  isBotUserAgent,
  normalizeSafeRoute,
} from './src/utils/analytics.js'
import { writeSitemapFiles } from './scripts/generate-sitemap.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const rootDir = __dirname
const distDir = path.join(rootDir, 'dist')
const publicDir = path.join(rootDir, 'public')
const PORT = Number(process.env.PORT || 3000)
const IS_PROD = process.env.NODE_ENV === 'production'
const SESSION_SALT = process.env.ADMIN_SESSION_SECRET || crypto.randomBytes(16).toString('hex')

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
}

const VALID_PUBLIC_EXACT = new Set(PUBLIC_ROUTES)

const loginFailures = new Map()

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload)
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store, no-cache, must-revalidate',
    'X-Robots-Tag': 'noindex, nofollow',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    ...extraHeaders,
  })
  res.end(body)
}

function readJsonBody(req, maxBytes = 16384) {
  return new Promise((resolve, reject) => {
    let total = 0
    const chunks = []
    req.on('data', (chunk) => {
      total += chunk.length
      if (total > maxBytes) {
        reject(new Error('PAYLOAD_TOO_LARGE'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      if (chunks.length === 0) return resolve({})
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')))
      } catch {
        reject(new Error('INVALID_JSON'))
      }
    })
    req.on('error', reject)
  })
}

function getClientIp(req) {
  const fwd = req.headers['x-forwarded-for']
  if (typeof fwd === 'string' && fwd.length > 0) {
    return fwd.split(',')[0].trim()
  }
  return req.socket?.remoteAddress || '127.0.0.1'
}

function requireAdmin(req, res) {
  const auth = req.headers.authorization || ''
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : ''
  const session = verifyAdminToken(token)
  if (!session) {
    sendJson(res, 401, { error: 'Unauthorized' })
    return null
  }
  return session
}

function sanitizeInternalPath(rawPath = '') {
  if (typeof rawPath !== 'string') return null
  const trimmed = rawPath.trim()
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return null
  if (trimmed.includes('\\') || /^\/[a-z]+:/i.test(trimmed)) return null
  return trimmed.slice(0, 200)
}

function resolveStaticFile(baseDir, urlPath) {
  const cleanUrl = urlPath.split('?')[0]
  const safeRel = decodeURIComponent(cleanUrl).replace(/^\/+/, '')
  const candidate = path.resolve(baseDir, safeRel)
  if (!candidate.startsWith(baseDir + path.sep) && candidate !== baseDir) {
    return null
  }
  if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    return candidate
  }
  return null
}

function sendStaticFile(res, filePath, extraHeaders = {}) {
  const ext = path.extname(filePath).toLowerCase()
  const mime = MIME_TYPES[ext] || 'application/octet-stream'
  const cacheControl =
    filePath.includes(`${path.sep}assets${path.sep}`)
      ? 'public, max-age=31536000, immutable'
      : ext === '.html'
        ? 'no-cache'
        : 'public, max-age=3600'

  res.writeHead(200, {
    'Content-Type': mime,
    'Cache-Control': cacheControl,
    ...extraHeaders,
  })
  fs.createReadStream(filePath).pipe(res)
}

function resolvePrerenderedDistHtml(pathname) {
  const clean = pathname.replace(/\/+$/, '') || '/'
  if (clean === '/') return path.join(distDir, 'index.html')
  if (clean === '/lands') return path.join(distDir, 'lands', 'index.html')
  if (clean === '/terms') return path.join(distDir, 'terms', 'index.html')
  if (clean === '/privacy') return path.join(distDir, 'privacy', 'index.html')
  if (clean.startsWith('/lands/')) {
    const slug = clean.slice('/lands/'.length)
    const prop = properties.find((p) => p.slug === slug)
    if (prop) {
      return path.join(distDir, 'lands', prop.slug, 'index.html')
    }
  }
  return null
}

function getTrailingSlashRedirect(pathname, search = '') {
  if (pathname === '/' || pathname.endsWith('/')) return null
  if (/\.[a-z0-9]{1,8}$/i.test(pathname)) return null

  const withSlash = `${pathname}/`
  if (VALID_PUBLIC_EXACT.has(withSlash) || withSlash === '/admin/') {
    return `${withSlash}${search}`
  }
  return null
}

function logNotFound(db, reqPath, referrer = '') {
  try {
    const clean = normalizeSafeRoute(reqPath)
    if (
      /\.(ico|png|jpg|jpeg|webp|svg|css|js|map|json|xml|txt|woff2)$/i.test(clean) ||
      clean.startsWith('/.well-known/') ||
      clean.startsWith('/api/')
    ) {
      return
    }
    db.prepare(
      `INSERT INTO not_found_logs (path, referrer, hits, last_seen_at)
       VALUES (?, ?, 1, ?)
       ON CONFLICT(path) DO UPDATE SET
         hits = hits + 1,
         referrer = COALESCE(NULLIF(excluded.referrer, ''), not_found_logs.referrer),
         last_seen_at = excluded.last_seen_at`
    ).run(clean, String(referrer || '').slice(0, 240), new Date().toISOString())
  } catch {
    // Non-fatal logging failure
  }
}

function decodeHtmlEntities(str = '') {
  return String(str)
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
}

function parseAuditMetrics(html, expectedCanonical, statusCode) {
  const titleMatch = html.match(/<title>([\s\S]*?)<\/title>/i)
  const title = decodeHtmlEntities(titleMatch ? titleMatch[1].replace(/\s+/g, ' ').trim() : '')

  const descMatch =
    html.match(/<meta\s+[^>]*name=["']description["'][^>]*content=["']([^"']*)["'][^>]*>/i) ||
    html.match(/<meta\s+[^>]*content=["']([^"']*)["'][^>]*name=["']description["'][^>]*>/i)
  const description = decodeHtmlEntities(descMatch ? descMatch[1].trim() : '')

  const canonicalMatch =
    html.match(/<link\s+[^>]*rel=["']canonical["'][^>]*href=["']([^"']*)["'][^>]*>/i) ||
    html.match(/<link\s+[^>]*href=["']([^"']*)["'][^>]*rel=["']canonical["'][^>]*>/i)
  const canonical = canonicalMatch ? canonicalMatch[1].trim() : ''

  const robotsMatch =
    html.match(/<meta\s+[^>]*name=["']robots["'][^>]*content=["']([^"']*)["'][^>]*>/i) ||
    html.match(/<meta\s+[^>]*content=["']([^"']*)["'][^>]*name=["']robots["'][^>]*>/i)
  const robotsContent = robotsMatch ? robotsMatch[1].toLowerCase() : ''

  const jsonLdCount = (html.match(/<script[^>]*type=["']application\/ld\+json["'][^>]*>/gi) || []).length

  const imgTags = html.match(/<img\b[^>]*>/gi) || []
  let missingAltCount = 0
  for (const tag of imgTags) {
    if (/aria-hidden=["']true["']/i.test(tag)) continue
    const altMatch = tag.match(/\balt=["']([^"']*)["']/i)
    if (!altMatch || altMatch[1].trim().length === 0) {
      missingAltCount++
    }
  }

  return {
    status: statusCode,
    titleLength: title.length,
    descriptionLength: description.length,
    canonicalOk: canonical === expectedCanonical,
    canonical,
    jsonLdCount,
    noindex: robotsContent.includes('noindex'),
    missingAltCount,
  }
}

async function handleApi(req, res, urlObj, db) {
  const pathname = urlObj.pathname

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
      'Access-Control-Max-Age': '86400',
    })
    res.end()
    return true
  }

  // 1. Lightweight First-Party Tracking Beacon (POST /api/track)
  if (pathname === '/api/track' && req.method === 'POST') {
    const ua = req.headers['user-agent'] || ''
    if (isBotUserAgent(ua)) {
      res.writeHead(204)
      res.end()
      return true
    }

    let body
    try {
      body = await readJsonBody(req)
    } catch {
      res.writeHead(400)
      res.end()
      return true
    }

    const eventType = String(body.event_type || '')
    const route = normalizeSafeRoute(body.route || '/')
    if (route.startsWith('/admin')) {
      res.writeHead(204)
      res.end()
      return true
    }

    const now = new Date().toISOString()
    const deviceType = detectDeviceType(ua)
    const ip = getClientIp(req)
    const sessionHash = hashDailySession(ip, ua, SESSION_SALT)
    const refInfo = classifyReferrer(body.referrer || req.headers.referer || '')

    if (eventType === 'web_vitals' && Array.isArray(body.metrics)) {
      const insertVital = db.prepare(
        `INSERT INTO web_vitals (created_at, route, metric_name, metric_value, device_type)
         VALUES (?, ?, ?, ?, ?)`
      )
      for (const m of body.metrics.slice(0, 5)) {
        const name = String(m?.name || '')
        const val = Number(m?.value)
        if (!['LCP', 'INP', 'CLS'].includes(name) || !Number.isFinite(val) || val < 0) continue
        insertVital.run(now, route, name, val, deviceType)
      }
      res.writeHead(204)
      res.end()
      return true
    }

    if (['pageview', 'property_inspect', 'lead_action'].includes(eventType)) {
      const propertySlug =
        typeof body.property_slug === 'string' ? body.property_slug.slice(0, 80) : null
      const actionLabel =
        typeof body.action_label === 'string' ? body.action_label.slice(0, 80) : null

      db.prepare(
        `INSERT INTO events (
          created_at, session_hash, event_type, route, property_slug, action_label,
          referrer_domain, referrer_channel, device_type
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        now,
        sessionHash,
        eventType,
        route,
        propertySlug,
        actionLabel,
        refInfo.domain,
        refInfo.channel,
        deviceType
      )
    }

    res.writeHead(204)
    res.end()
    return true
  }

  // 2. Auth Status & Setup/Login
  if (pathname === '/api/admin/auth-status' && req.method === 'GET') {
    try {
      const status = getAuthStatus(db)
      console.log(`[auth-status] mode=${status.mode} source=${status.source} configured=${status.configured}`)
      sendJson(res, 200, status)
    } catch (err) {
      console.error('[auth-status error]', err)
      sendJson(res, 500, { error: 'Failed to read admin auth status', details: err.message })
    }
    return true
  }

  if (pathname === '/api/admin/setup' && req.method === 'POST') {
    const ip = getClientIp(req)
    try {
      const body = await readJsonBody(req)
      console.log(`[admin setup attempt] ip=${ip}`)
      const result = claimFirstRunPassword(db, body?.password)
      if (!result.ok) {
        console.warn(`[admin setup rejected] ip=${ip} status=${result.status} error=${result.error}`)
        sendJson(res, result.status, { error: result.error })
        return true
      }
      console.log(`[admin setup success] ip=${ip}`)
      sendJson(res, 200, { token: result.token })
    } catch (err) {
      console.error('[admin setup error]', err)
      sendJson(res, 400, { error: err.message === 'PAYLOAD_TOO_LARGE' ? 'Payload too large' : 'Invalid request body' })
    }
    return true
  }

  if (pathname === '/api/admin/login' && req.method === 'POST') {
    const ip = getClientIp(req)
    const failState = loginFailures.get(ip)
    if (failState && failState.count >= 8 && Date.now() - failState.lastAt < 60_000) {
      console.warn(`[admin login rate-limited] ip=${ip} attempts=${failState.count}`)
      sendJson(res, 429, { error: 'Too many attempts. Please wait a minute and try again.' })
      return true
    }

    let body
    try {
      body = await readJsonBody(req)
    } catch (bodyErr) {
      console.error(`[admin login error] ip=${ip} invalid JSON payload:`, bodyErr.message)
      sendJson(res, 400, { error: bodyErr.message === 'PAYLOAD_TOO_LARGE' ? 'Payload too large' : 'Invalid request body. Expected JSON.' })
      return true
    }

    const currentStatus = getAuthStatus(db)
    console.log(`[admin login attempt] ip=${ip} mode=${currentStatus.mode} source=${currentStatus.source}`)

    if (!body || typeof body.password !== 'string' || body.password.length === 0) {
      console.warn(`[admin login rejected] ip=${ip} empty password submitted`)
      sendJson(res, 400, { error: 'Admin password is required.' })
      return true
    }

    try {
      const ok = verifyAdminPassword(db, body.password)
      if (!ok) {
        loginFailures.set(ip, { count: (failState?.count || 0) + 1, lastAt: Date.now() })
        console.warn(`[admin login failed] ip=${ip} password verification failed (attempt ${(failState?.count || 0) + 1} of 8)`)
        sendJson(res, 401, { error: 'Invalid admin password.' })
        return true
      }

      loginFailures.delete(ip)
      console.log(`[admin login success] ip=${ip} authenticated via ${currentStatus.source}`)
      sendJson(res, 200, { token: signAdminToken() })
    } catch (verifyErr) {
      console.error(`[admin login exception] ip=${ip}:`, verifyErr)
      sendJson(res, 500, { error: 'Internal error verifying credentials.', details: verifyErr.message })
    }
    return true
  }

  // 3. Protected Admin Endpoints
  if (!pathname.startsWith('/api/admin/')) {
    return false
  }

  const session = requireAdmin(req, res)
  if (!session) return true

  if (pathname === '/api/admin/overview' && req.method === 'GET') {
    const days = urlObj.searchParams.get('days') === '30' ? 30 : 7
    const cutoff = new Date(Date.now() - days * 86400_000).toISOString()

    const totals = db
      .prepare(
        `SELECT
           SUM(CASE WHEN event_type = 'pageview' THEN 1 ELSE 0 END) AS totalViews,
           COUNT(DISTINCT session_hash) AS uniqueSessions,
           SUM(CASE WHEN event_type = 'property_inspect' THEN 1 ELSE 0 END) AS totalInspections,
           SUM(CASE WHEN event_type = 'lead_action' THEN 1 ELSE 0 END) AS totalLeadActions,
           SUM(CASE WHEN event_type = 'pageview' AND referrer_channel = 'AI Search' THEN 1 ELSE 0 END) AS aiReferrals
         FROM events
         WHERE created_at >= ?`
      )
      .get(cutoff)

    const topPages = db
      .prepare(
        `SELECT route, COUNT(*) AS views, COUNT(DISTINCT session_hash) AS sessions
         FROM events
         WHERE event_type = 'pageview' AND created_at >= ?
         GROUP BY route
         ORDER BY views DESC
         LIMIT 10`
      )
      .all(cutoff)

    const referrers = db
      .prepare(
        `SELECT referrer_channel AS channel, referrer_domain AS domain, COUNT(*) AS visits
         FROM events
         WHERE event_type = 'pageview' AND created_at >= ?
         GROUP BY referrer_channel, referrer_domain
         ORDER BY visits DESC
         LIMIT 12`
      )
      .all(cutoff)

    const aiBreakdown = db
      .prepare(
        `SELECT referrer_domain AS engine, COUNT(*) AS visits
         FROM events
         WHERE event_type = 'pageview' AND referrer_channel = 'AI Search' AND created_at >= ?
         GROUP BY referrer_domain
         ORDER BY visits DESC`
      )
      .all(cutoff)

    const devices = db
      .prepare(
        `SELECT device_type AS device, COUNT(*) AS count
         FROM events
         WHERE event_type = 'pageview' AND created_at >= ?
         GROUP BY device_type`
      )
      .all(cutoff)

    const inspectedStats = db
      .prepare(
        `SELECT
           property_slug AS slug,
           SUM(CASE WHEN event_type = 'property_inspect' THEN 1 ELSE 0 END) AS inspections,
           SUM(CASE WHEN event_type = 'lead_action' AND action_label IN ('whatsapp_click', 'call_click', 'book_walk_click', 'advisor_modal_open') THEN 1 ELSE 0 END) AS inquiries,
           SUM(CASE WHEN event_type = 'lead_action' AND action_label IN ('favorite_save', 'share_plot') THEN 1 ELSE 0 END) AS savesShares
         FROM events
         WHERE created_at >= ? AND property_slug IS NOT NULL AND property_slug != ''
         GROUP BY property_slug
         ORDER BY inspections DESC, inquiries DESC`
      )
      .all(cutoff)

    const propertyMap = new Map(properties.map((p) => [p.slug, p]))
    const inspectedLands = inspectedStats.map((row) => {
      const prop = propertyMap.get(row.slug)
      return {
        slug: row.slug,
        title: prop?.title || row.slug,
        price: prop?.price || '',
        inspections: Number(row.inspections || 0),
        inquiries: Number(row.inquiries || 0),
        savesShares: Number(row.savesShares || 0),
      }
    })

    const recentLeadActions = db
      .prepare(
        `SELECT id, created_at, event_type, route, property_slug, action_label, referrer_channel, device_type
         FROM events
         WHERE event_type IN ('property_inspect', 'lead_action') AND created_at >= ?
         ORDER BY id DESC
         LIMIT 25`
      )
      .all(cutoff)

    sendJson(res, 200, {
      days,
      totals: {
        totalViews: Number(totals?.totalViews || 0),
        uniqueSessions: Number(totals?.uniqueSessions || 0),
        totalInspections: Number(totals?.totalInspections || 0),
        totalLeadActions: Number(totals?.totalLeadActions || 0),
        aiReferrals: Number(totals?.aiReferrals || 0),
      },
      topPages,
      referrers,
      aiBreakdown,
      devices,
      inspectedLands,
      recentLeadActions,
    })
    return true
  }

  if (pathname === '/api/admin/seo-audit' && req.method === 'GET') {
    const results = []
    for (const route of PUBLIC_ROUTES) {
      const localUrl = `http://127.0.0.1:${PORT}${route}`
      const expectedCanonical = `${SITE_URL}${route}`
      try {
        const resp = await fetch(localUrl, {
          headers: { 'User-Agent': 'GlobalLandlord-Internal-SEO-Audit' },
          redirect: 'manual',
        })
        const html = await resp.text()
        results.push({
          route,
          ...parseAuditMetrics(html, expectedCanonical, resp.status),
        })
      } catch (err) {
        results.push({
          route,
          status: 500,
          error: err.message,
        })
      }
    }
    sendJson(res, 200, { auditedAt: new Date().toISOString(), routes: results })
    return true
  }

  if (pathname === '/api/admin/vitals' && req.method === 'GET') {
    const days = urlObj.searchParams.get('days') === '30' ? 30 : 7
    const cutoff = new Date(Date.now() - days * 86400_000).toISOString()

    const rows = db
      .prepare(
        `SELECT route, metric_name, metric_value
         FROM web_vitals
         WHERE created_at >= ?`
      )
      .all(cutoff)

    const grouped = new Map()
    for (const row of rows) {
      if (!grouped.has(row.route)) {
        grouped.set(row.route, { LCP: [], INP: [], CLS: [] })
      }
      const bucket = grouped.get(row.route)
      if (bucket[row.metric_name]) {
        bucket[row.metric_name].push(Number(row.metric_value))
      }
    }

    const allRoutes = Array.from(new Set([...PUBLIC_ROUTES, ...grouped.keys()]))
    const summary = allRoutes.map((route) => {
      const g = grouped.get(route) || { LCP: [], INP: [], CLS: [] }
      const lcp = computeP75(g.LCP)
      const inp = computeP75(g.INP)
      const cls = computeP75(g.CLS)
      return {
        route,
        samples: Math.max(g.LCP.length, g.INP.length, g.CLS.length),
        lcp: { value: lcp, status: gradeWebVital('LCP', lcp) },
        inp: { value: inp, status: gradeWebVital('INP', inp) },
        cls: { value: cls, status: gradeWebVital('CLS', cls) },
      }
    })

    sendJson(res, 200, { days, routes: summary })
    return true
  }

  if (pathname === '/api/admin/redirects' && req.method === 'GET') {
    const redirects = db
      .prepare('SELECT * FROM redirects ORDER BY id DESC')
      .all()
    const notFoundLogs = db
      .prepare(
        `SELECT * FROM not_found_logs
         WHERE resolved_redirect_id IS NULL
         ORDER BY hits DESC, last_seen_at DESC
         LIMIT 50`
      )
      .all()
    sendJson(res, 200, { redirects, notFoundLogs })
    return true
  }

  if (pathname === '/api/admin/redirects' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req)
      const sourcePath = sanitizeInternalPath(body.source_path)
      const targetPath = sanitizeInternalPath(body.target_path)

      if (!sourcePath || !targetPath || sourcePath === targetPath) {
        sendJson(res, 400, { error: 'Valid distinct internal source and target paths starting with / are required.' })
        return true
      }

      const now = new Date().toISOString()
      db.prepare(
        `INSERT INTO redirects (source_path, target_path, status_code, hits, created_at, updated_at)
         VALUES (?, ?, 301, 0, ?, ?)
         ON CONFLICT(source_path) DO UPDATE SET
           target_path = excluded.target_path,
           updated_at = excluded.updated_at`
      ).run(sourcePath, targetPath, now, now)

      const saved = db
        .prepare('SELECT * FROM redirects WHERE source_path = ?')
        .get(sourcePath)

      if (saved?.id) {
        db.prepare('UPDATE not_found_logs SET resolved_redirect_id = ? WHERE path = ?').run(
          saved.id,
          sourcePath
        )
      }

      sendJson(res, 200, { redirect: saved })
    } catch {
      sendJson(res, 400, { error: 'Invalid redirect payload.' })
    }
    return true
  }

  if (pathname === '/api/admin/redirects' && req.method === 'DELETE') {
    const id = Number(urlObj.searchParams.get('id'))
    if (!Number.isInteger(id) || id <= 0) {
      sendJson(res, 400, { error: 'Valid redirect id required.' })
      return true
    }
    db.prepare('DELETE FROM redirects WHERE id = ?').run(id)
    sendJson(res, 200, { deleted: true })
    return true
  }

  if (pathname === '/api/admin/sitemap-ping' && req.method === 'POST') {
    const generated = writeSitemapFiles()
    const now = new Date().toISOString()
    db.prepare(
      `INSERT INTO admin_config (key, value, updated_at)
       VALUES ('last_sitemap_ping', ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
    ).run(now, now)

    const indexNowKey = process.env.INDEXNOW_KEY?.trim()
    let indexNowStatus = 'skipped (INDEXNOW_KEY not configured)'
    if (indexNowKey) {
      try {
        const resp = await fetch('https://api.indexnow.org/indexnow', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            host: 'thegloballandlord.com',
            key: indexNowKey,
            urlList: PUBLIC_ROUTES.map((r) => `${SITE_URL}${r}`),
          }),
        })
        indexNowStatus = `submitted (HTTP ${resp.status})`
      } catch (err) {
        indexNowStatus = `failed (${err.message})`
      }
    }

    sendJson(res, 200, {
      regeneratedAt: now,
      urlCount: generated.count,
      sitemapUrl: `${SITE_URL}/sitemap.xml`,
      indexNowStatus,
    })
    return true
  }

  sendJson(res, 404, { error: 'API route not found' })
  return true
}

async function startServer() {
  const db = getDb()
  runMigrations(db)

  const envPass = process.env.ADMIN_PASSWORD?.trim()
  if (envPass) {
    console.log('[server config] ADMIN_PASSWORD: Configured via environment variable.')
  } else {
    console.log('[server config] ADMIN_PASSWORD: Not set in environment (database first-run claim mode active).')
  }

  if (process.env.ADMIN_SESSION_SECRET?.trim()) {
    console.log('[server config] ADMIN_SESSION_SECRET: Configured via environment variable.')
  } else {
    console.log('[server config] ADMIN_SESSION_SECRET: Ephemeral key generated for this process (admin sessions expire on restart).')
  }

  let vite = null
  if (!IS_PROD) {
    const { createServer } = await import('vite')
    vite = await createServer({
      root: rootDir,
      server: { middlewareMode: true, hmr: false },
      appType: 'custom',
    })
  }

  const server = http.createServer(async (req, res) => {
    try {
      const host = req.headers.host || `127.0.0.1:${PORT}`
      const urlObj = new URL(req.url || '/', `http://${host}`)
      const pathname = urlObj.pathname

      if (pathname.startsWith('/api/')) {
        const handled = await handleApi(req, res, urlObj, db)
        if (handled) return
      }

      // Apply DB 301 redirects for GET/HEAD before asset/SPA routing
      if (req.method === 'GET' || req.method === 'HEAD') {
        const legacyPropSlug = urlObj.searchParams.get('property')
        if (pathname === '/' && legacyPropSlug) {
          const matchedProp = getPropertyFromUrl('/', `?property=${encodeURIComponent(legacyPropSlug)}`, '')
          if (matchedProp) {
            res.writeHead(301, { Location: `/lands/${matchedProp.slug}/` })
            res.end()
            return
          }
        }

        const redirectRule = db
          .prepare('SELECT id, target_path, status_code FROM redirects WHERE source_path = ?')
          .get(pathname)
        if (redirectRule) {
          db.prepare('UPDATE redirects SET hits = hits + 1 WHERE id = ?').run(redirectRule.id)
          res.writeHead(redirectRule.status_code || 301, {
            Location: `${redirectRule.target_path}${urlObj.search}`,
          })
          res.end()
          return
        }

        const slashRedirect = getTrailingSlashRedirect(pathname, urlObj.search)
        if (slashRedirect) {
          res.writeHead(301, { Location: slashRedirect })
          res.end()
          return
        }
      }

      const isAdminPath = pathname === '/admin' || pathname === '/admin/'
      const securityHeaders = isAdminPath ? { 'X-Robots-Tag': 'noindex, nofollow' } : {}

      if (IS_PROD) {
        const staticDistFile = resolveStaticFile(distDir, pathname)
        if (staticDistFile && path.basename(staticDistFile) !== 'index.html') {
          sendStaticFile(res, staticDistFile, securityHeaders)
          return
        }

        if (!isAdminPath) {
          const prerenderedHtml = resolvePrerenderedDistHtml(pathname)
          if (prerenderedHtml && fs.existsSync(prerenderedHtml)) {
            sendStaticFile(res, prerenderedHtml)
            return
          }
        }

        // Fallback to SPA dist/index.html for /admin/ or 404
        const spaShellPath = path.join(distDir, 'index.html')
        const view = getViewFromLocation(pathname, urlObj.search, '')
        const statusCode = view === 'not-found' ? 404 : 200
        if (statusCode === 404) {
          logNotFound(db, pathname, req.headers.referer || '')
        }

        const rawHtml = fs.readFileSync(spaShellPath, 'utf8')
        const html = injectSeoIntoHtml(rawHtml, view, null)
        res.writeHead(statusCode, {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-cache',
          ...(statusCode === 404 || isAdminPath ? { 'X-Robots-Tag': 'noindex, nofollow' } : {}),
        })
        res.end(html)
        return
      }

      // DEV MODE: serve public/ static files, Vite assets, or SSR-prerendered HTML
      const publicFile = resolveStaticFile(publicDir, pathname)
      if (publicFile) {
        sendStaticFile(res, publicFile, securityHeaders)
        return
      }

      const isHtmlNav =
        req.method === 'GET' &&
        !pathname.startsWith('/@') &&
        !pathname.startsWith('/src/') &&
        !pathname.startsWith('/node_modules/') &&
        !/\.[a-z0-9]{1,8}$/i.test(pathname)

      if (!isHtmlNav) {
        vite.middlewares(req, res, () => {
          res.writeHead(404)
          res.end('Not Found')
        })
        return
      }

      const template = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8')
      let html = await vite.transformIndexHtml(req.url || '/', template)
      const view = getViewFromLocation(pathname, urlObj.search, '')
      const matchedProperty = getPropertyFromUrl(pathname, urlObj.search, '')

      if (view !== 'admin' && view !== 'not-found') {
        try {
          const { prerender } = await vite.ssrLoadModule('/src/prerender.jsx')
          const rendered = prerender({ url: pathname })
          if (rendered?.html) {
            html = html.replace('<div id="root"></div>', `<div id="root">${rendered.html}</div>`)
          }
        } catch (ssrErr) {
          console.warn('[dev-ssr fallback]', ssrErr.message)
        }
      }

      const statusCode = view === 'not-found' ? 404 : 200
      if (statusCode === 404) {
        logNotFound(db, pathname, req.headers.referer || '')
      }

      html = injectSeoIntoHtml(html, view, matchedProperty)
      res.writeHead(statusCode, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-cache',
        ...(statusCode === 404 || isAdminPath ? { 'X-Robots-Tag': 'noindex, nofollow' } : {}),
      })
      res.end(html)
    } catch (err) {
      console.error('[server error]', err)
      if (!res.headersSent) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
      }
      res.end('Internal Server Error')
    }
  })

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`[server] GlobalLandlord running at http://0.0.0.0:${PORT} (${IS_PROD ? 'production' : 'development'})`)
  })
}

startServer()
