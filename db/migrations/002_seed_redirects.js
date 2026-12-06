export const id = '002_seed_redirects'

const INITIAL_REDIRECTS = [
  ['/all-lands', '/lands/'],
  ['/all-lands/', '/lands/'],
  ['/properties', '/lands/'],
  ['/properties/', '/lands/'],
  ['/privacy-policy', '/privacy/'],
  ['/privacy-policy/', '/privacy/'],
  ['/terms-of-service', '/terms/'],
  ['/terms-of-service/', '/terms/'],
]

export function up(db) {
  const now = new Date().toISOString()
  const stmt = db.prepare(`
    INSERT OR IGNORE INTO redirects (source_path, target_path, status_code, hits, created_at, updated_at)
    VALUES (?, ?, 301, 0, ?, ?)
  `)
  for (const [sourcePath, targetPath] of INITIAL_REDIRECTS) {
    stmt.run(sourcePath, targetPath, now, now)
  }
}

export function down(db) {
  const stmt = db.prepare('DELETE FROM redirects WHERE source_path = ?')
  for (const [sourcePath] of INITIAL_REDIRECTS) {
    stmt.run(sourcePath)
  }
}
