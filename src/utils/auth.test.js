import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import {
  getAuthStatus,
  claimFirstRunPassword,
  verifyAdminPassword,
  signAdminToken,
  verifyAdminToken,
} from '../../db/auth.js'
import { getDbPath, openDatabase } from '../../db/sqlite.js'
import { handleCloudflareApiRequest } from '../server/cfApi.js'
import { runMigrations } from '../../db/migrate.js'

test('auth status and password verification with environment variable', () => {
  const origEnv = process.env.ADMIN_PASSWORD
  try {
    process.env.ADMIN_PASSWORD = '  "SuperSecure2026!"  '

    const memDb = new DatabaseSync(':memory:')
    runMigrations(memDb)

    const status = getAuthStatus(memDb)
    assert.equal(status.configured, true)
    assert.equal(status.mode, 'login')
    assert.equal(status.source, 'env')

    assert.equal(verifyAdminPassword(memDb, 'SuperSecure2026!'), true)
    assert.equal(verifyAdminPassword(memDb, 'WrongPassword'), false)
    assert.equal(verifyAdminPassword(memDb, ''), false)

    // Cannot claim password when ADMIN_PASSWORD is set in env
    const claimRes = claimFirstRunPassword(memDb, 'AnotherPass1234')
    assert.equal(claimRes.ok, false)
    assert.equal(claimRes.status, 409)
  } finally {
    if (origEnv !== undefined) {
      process.env.ADMIN_PASSWORD = origEnv
    } else {
      delete process.env.ADMIN_PASSWORD
    }
  }
})

test('auth status and first-run password claim with SQLite database', () => {
  const origEnv = process.env.ADMIN_PASSWORD
  delete process.env.ADMIN_PASSWORD

  try {
    const memDb = new DatabaseSync(':memory:')
    runMigrations(memDb)

    // Initially in setup mode
    const statusBefore = getAuthStatus(memDb)
    assert.equal(statusBefore.configured, false)
    assert.equal(statusBefore.mode, 'setup')
    assert.equal(statusBefore.source, 'none')

    // Claim password
    const claimRes = claimFirstRunPassword(memDb, 'DatabaseAdminPass2026')
    assert.equal(claimRes.ok, true)
    assert.ok(typeof claimRes.token === 'string')

    // Status is now login via db
    const statusAfter = getAuthStatus(memDb)
    assert.equal(statusAfter.configured, true)
    assert.equal(statusAfter.mode, 'login')
    assert.equal(statusAfter.source, 'db')

    // Password verification works
    assert.equal(verifyAdminPassword(memDb, 'DatabaseAdminPass2026'), true)
    assert.equal(verifyAdminPassword(memDb, 'WrongPassword'), false)

    // Re-claiming fails with 409
    const secondClaim = claimFirstRunPassword(memDb, 'AnotherPass1234')
    assert.equal(secondClaim.ok, false)
    assert.equal(secondClaim.status, 409)
  } finally {
    if (origEnv !== undefined) {
      process.env.ADMIN_PASSWORD = origEnv
    } else {
      delete process.env.ADMIN_PASSWORD
    }
  }
})

test('admin session token signing and verification', () => {
  const token = signAdminToken()
  assert.ok(typeof token === 'string')
  assert.ok(token.includes('.'))

  const verified = verifyAdminToken(token)
  assert.ok(verified)
  assert.equal(verified.role, 'admin')
  assert.ok(verified.exp > Date.now())

  // Tampered token fails
  assert.equal(verifyAdminToken(token + 'bad'), null)
  assert.equal(verifyAdminToken('invalid.token'), null)
  assert.equal(verifyAdminToken(''), null)
})

test('SQLite path resolution and database opening fallback', () => {
  const origDbPath = process.env.DB_PATH
  try {
    delete process.env.DB_PATH
    assert.ok(getDbPath().endsWith('data/analytics.db'))

    process.env.DB_PATH = ':memory:'
    assert.equal(getDbPath(), ':memory:')

    const memDb = openDatabase(':memory:')
    assert.ok(memDb)

    // Fallback on restricted directory creates in-memory fallback without throwing
    const fallbackDb = openDatabase('/dev/null/not_a_dir/analytics.db')
    assert.ok(fallbackDb)
  } finally {
    if (origDbPath !== undefined) {
      process.env.DB_PATH = origDbPath
    } else {
      delete process.env.DB_PATH
    }
  }
})

test('Cloudflare API edge handler (cfApi) processes auth and tracking endpoints', async () => {
  const env = {
    ADMIN_PASSWORD: 'CfSecretPassword123',
    ADMIN_SESSION_SECRET: 'cf-test-session-secret-key-1234567890',
  }

  // 1. GET /api/admin/auth-status
  const statusReq = new Request('https://thegloballandlord.com/api/admin/auth-status')
  const statusResp = await handleCloudflareApiRequest(statusReq, env)
  assert.equal(statusResp.status, 200)
  const statusData = await statusResp.json()
  assert.equal(statusData.configured, true)
  assert.equal(statusData.mode, 'login')

  // 2. POST /api/admin/login with incorrect password
  const badLoginReq = new Request('https://thegloballandlord.com/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: 'wrong' }),
  })
  const badLoginResp = await handleCloudflareApiRequest(badLoginReq, env)
  assert.equal(badLoginResp.status, 401)
  const badLoginData = await badLoginResp.json()
  assert.equal(badLoginData.error, 'Invalid admin password.')

  // 3. POST /api/admin/login with correct password
  const goodLoginReq = new Request('https://thegloballandlord.com/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: 'CfSecretPassword123' }),
  })
  const goodLoginResp = await handleCloudflareApiRequest(goodLoginReq, env)
  assert.equal(goodLoginResp.status, 200)
  const goodLoginData = await goodLoginResp.json()
  assert.ok(typeof goodLoginData.token === 'string')
  const token = goodLoginData.token

  // 4. Access protected /api/admin/overview with token
  const ovReq = new Request('https://thegloballandlord.com/api/admin/overview', {
    headers: { Authorization: `Bearer ${token}` },
  })
  const ovResp = await handleCloudflareApiRequest(ovReq, env)
  assert.equal(ovResp.status, 200)
  const ovData = await ovResp.json()
  assert.ok(ovData.totals)

  // 5. POST /api/track returns 204
  const trackReq = new Request('https://thegloballandlord.com/api/track', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ event_type: 'pageview', route: '/' }),
  })
  const trackResp = await handleCloudflareApiRequest(trackReq, env)
  assert.equal(trackResp.status, 204)
})
