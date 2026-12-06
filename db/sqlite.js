import fs from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'

let cachedDb = null

export function getDbPath() {
  const configured = process.env.DB_PATH?.trim().replace(/^["']|["']$/g, '').trim()
  if (configured) {
    return configured === ':memory:' ? ':memory:' : path.resolve(process.cwd(), configured)
  }
  return path.resolve(process.cwd(), 'data', 'analytics.db')
}

export function openDatabase(customPath) {
  const targetPath = customPath || getDbPath()
  try {
    if (targetPath !== ':memory:') {
      const dir = path.dirname(targetPath)
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true })
      }
    }
    const db = new DatabaseSync(targetPath)
    try {
      db.exec('PRAGMA journal_mode = WAL;')
    } catch (walErr) {
      console.warn(`[sqlite] WAL mode unavailable for ${targetPath} (${walErr.message}), falling back to DELETE mode.`)
      try {
        db.exec('PRAGMA journal_mode = DELETE;')
      } catch {
        // Non-fatal pragma fallback
      }
    }
    db.exec('PRAGMA foreign_keys = ON;')
    db.exec('PRAGMA busy_timeout = 5000;')
    console.log(`[sqlite] Connected to SQLite database at: ${targetPath}`)
    return db
  } catch (err) {
    console.error(`[sqlite error] Failed to open SQLite database at "${targetPath}": ${err.message}. Falling back to in-memory database (:memory:).`)
    try {
      const fallbackDb = new DatabaseSync(':memory:')
      fallbackDb.exec('PRAGMA foreign_keys = ON;')
      console.log('[sqlite] In-memory SQLite fallback database initialized successfully.')
      return fallbackDb
    } catch (memErr) {
      console.error(`[sqlite fatal] Unable to initialize in-memory fallback database: ${memErr.message}`)
      throw memErr
    }
  }
}

export function getDb() {
  if (!cachedDb) {
    cachedDb = openDatabase()
  }
  return cachedDb
}
