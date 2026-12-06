import { pathToFileURL } from 'node:url'
import { getDb } from './sqlite.js'
import * as m001 from './migrations/001_initial_tracker.js'
import * as m002 from './migrations/002_seed_redirects.js'

export const migrations = [m001, m002]

function ensureMigrationsTable(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL
    );
  `)
}

export function runMigrations(db = getDb()) {
  ensureMigrationsTable(db)
  const applied = new Set(
    db.prepare('SELECT id FROM schema_migrations').all().map((row) => row.id)
  )
  const appliedNow = []

  for (const migration of migrations) {
    if (applied.has(migration.id)) continue
    db.exec('BEGIN IMMEDIATE;')
    try {
      migration.up(db)
      db.prepare('INSERT INTO schema_migrations (id, applied_at) VALUES (?, ?)').run(
        migration.id,
        new Date().toISOString()
      )
      db.exec('COMMIT;')
      appliedNow.push(migration.id)
    } catch (err) {
      db.exec('ROLLBACK;')
      throw err
    }
  }

  return appliedNow
}

export function rollbackLastMigration(db = getDb()) {
  ensureMigrationsTable(db)
  const latest = db
    .prepare('SELECT id FROM schema_migrations ORDER BY applied_at DESC, id DESC LIMIT 1')
    .get()
  if (!latest) return null

  const migration = migrations.find((m) => m.id === latest.id)
  if (!migration) {
    throw new Error(`Migration definition not found for ${latest.id}`)
  }

  db.exec('BEGIN IMMEDIATE;')
  try {
    migration.down(db)
    db.prepare('DELETE FROM schema_migrations WHERE id = ?').run(migration.id)
    db.exec('COMMIT;')
    return migration.id
  } catch (err) {
    db.exec('ROLLBACK;')
    throw err
  }
}

export function listAppliedMigrations(db = getDb()) {
  ensureMigrationsTable(db)
  return db.prepare('SELECT id, applied_at FROM schema_migrations ORDER BY id ASC').all()
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const cmd = process.argv[2] || 'up'
  const db = getDb()
  if (cmd === 'down') {
    const rolledBack = rollbackLastMigration(db)
    console.log(rolledBack ? `[migrate] Rolled back ${rolledBack}` : '[migrate] Nothing to roll back')
  } else {
    const applied = runMigrations(db)
    console.log(
      applied.length > 0
        ? `[migrate] Applied migrations: ${applied.join(', ')}`
        : '[migrate] Database schema is up to date'
    )
  }
}
