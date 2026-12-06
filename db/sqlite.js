import fs from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'

let cachedDb = null

export function getDbPath() {
  const configured = process.env.DB_PATH?.trim()
  if (configured) {
    return configured === ':memory:' ? ':memory:' : path.resolve(process.cwd(), configured)
  }
  return path.resolve(process.cwd(), 'data', 'analytics.db')
}

export function openDatabase(customPath) {
  const targetPath = customPath || getDbPath()
  if (targetPath !== ':memory:') {
    fs.mkdirSync(path.dirname(targetPath), { recursive: true })
  }
  const db = new DatabaseSync(targetPath)
  db.exec('PRAGMA journal_mode = WAL;')
  db.exec('PRAGMA foreign_keys = ON;')
  db.exec('PRAGMA busy_timeout = 3000;')
  return db
}

export function getDb() {
  if (!cachedDb) {
    cachedDb = openDatabase()
  }
  return cachedDb
}
