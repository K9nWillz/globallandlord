import crypto from 'node:crypto'

const EPHEMERAL_SECRET = crypto.randomBytes(32)
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000

function getCleanEnvPassword() {
  const envPass = process.env.ADMIN_PASSWORD
  if (typeof envPass !== 'string') return ''
  return envPass.trim().replace(/^["']|["']$/g, '').trim()
}

function getSessionSecret() {
  const configured = process.env.ADMIN_SESSION_SECRET?.trim().replace(/^["']|["']$/g, '').trim()
  if (configured) {
    return Buffer.from(configured, 'utf8')
  }
  return EPHEMERAL_SECRET
}

function sha256Buffer(str) {
  return crypto.createHash('sha256').update(String(str), 'utf8').digest()
}

export function getAuthStatus(db) {
  const envPass = getCleanEnvPassword()
  if (envPass) {
    return { configured: true, mode: 'login', source: 'env' }
  }
  if (!db) {
    return { configured: false, mode: 'setup', source: 'none' }
  }
  try {
    const row = db
      .prepare("SELECT value FROM admin_config WHERE key = 'admin_password_hash'")
      .get()
    if (row?.value) {
      return { configured: true, mode: 'login', source: 'db' }
    }
  } catch (err) {
    console.error('[auth] Database check failed in getAuthStatus:', err.message)
  }
  return { configured: false, mode: 'setup', source: 'none' }
}

export function claimFirstRunPassword(db, password) {
  const envPass = getCleanEnvPassword()
  if (envPass) {
    return { ok: false, status: 409, error: 'Admin password is managed by environment configuration (ADMIN_PASSWORD).' }
  }

  if (typeof password !== 'string' || password.trim().length < 8) {
    return { ok: false, status: 400, error: 'Password must be at least 8 characters long.' }
  }

  if (!db) {
    return { ok: false, status: 500, error: 'Database is not initialized.' }
  }

  try {
    const existing = db
      .prepare("SELECT value FROM admin_config WHERE key = 'admin_password_hash'")
      .get()
    if (existing?.value) {
      return { ok: false, status: 409, error: 'Admin password has already been claimed.' }
    }

    const salt = crypto.randomBytes(16).toString('hex')
    const derived = crypto.scryptSync(password, salt, 64).toString('hex')
    const stored = `${salt}:${derived}`

    db.prepare(
      `INSERT INTO admin_config (key, value, updated_at)
       VALUES ('admin_password_hash', ?, ?)
       ON CONFLICT(key) DO NOTHING`
    ).run(stored, new Date().toISOString())

    return { ok: true, token: signAdminToken() }
  } catch (err) {
    console.error('[auth] claimFirstRunPassword database error:', err.message)
    return { ok: false, status: 500, error: `Failed to store admin password: ${err.message}` }
  }
}

export function verifyAdminPassword(db, password) {
  if (typeof password !== 'string' || password.length === 0) return false

  const envPass = getCleanEnvPassword()
  if (envPass) {
    return crypto.timingSafeEqual(sha256Buffer(password), sha256Buffer(envPass))
  }

  if (!db) {
    console.warn('[auth] verifyAdminPassword called without database instance and without ADMIN_PASSWORD env var.')
    return false
  }

  try {
    const row = db
      .prepare("SELECT value FROM admin_config WHERE key = 'admin_password_hash'")
      .get()
    if (!row?.value || !row.value.includes(':')) {
      console.warn('[auth] No admin password hash found in database admin_config table.')
      return false
    }

    const [salt, storedHex] = row.value.split(':')
    const candidateHex = crypto.scryptSync(password, salt, 64).toString('hex')
    const a = Buffer.from(candidateHex, 'hex')
    const b = Buffer.from(storedHex, 'hex')
    if (a.length !== b.length) return false
    return crypto.timingSafeEqual(a, b)
  } catch (err) {
    console.error('[auth] Database error in verifyAdminPassword:', err.message)
    return false
  }
}

export function signAdminToken() {
  const payload = {
    role: 'admin',
    iat: Date.now(),
    exp: Date.now() + TOKEN_TTL_MS,
  }
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url')
  const signature = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encodedPayload)
    .digest('base64url')
  return `${encodedPayload}.${signature}`
}

export function verifyAdminToken(token) {
  if (typeof token !== 'string' || !token.includes('.')) return null
  const parts = token.split('.')
  if (parts.length !== 2) return null
  const [encodedPayload, sig] = parts

  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encodedPayload)
    .digest('base64url')

  const sigBuf = Buffer.from(sig, 'utf8')
  const expectedBuf = Buffer.from(expectedSig, 'utf8')
  if (sigBuf.length !== expectedBuf.length) return null
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null

  try {
    const parsed = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'))
    if (!parsed || parsed.role !== 'admin' || typeof parsed.exp !== 'number') return null
    if (Date.now() > parsed.exp) return null
    return parsed
  } catch {
    return null
  }
}
