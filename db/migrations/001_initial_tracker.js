export const id = '001_initial_tracker'

export function up(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      created_at TEXT NOT NULL,
      session_hash TEXT NOT NULL,
      event_type TEXT NOT NULL,
      route TEXT NOT NULL,
      property_slug TEXT,
      action_label TEXT,
      referrer_domain TEXT,
      referrer_channel TEXT NOT NULL DEFAULT 'Direct',
      device_type TEXT NOT NULL DEFAULT 'Desktop'
    );

    CREATE INDEX IF NOT EXISTS idx_events_created_at ON events(created_at);
    CREATE INDEX IF NOT EXISTS idx_events_type_created ON events(event_type, created_at);
    CREATE INDEX IF NOT EXISTS idx_events_property_slug ON events(property_slug);

    CREATE TABLE IF NOT EXISTS web_vitals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      created_at TEXT NOT NULL,
      route TEXT NOT NULL,
      metric_name TEXT NOT NULL,
      metric_value REAL NOT NULL,
      device_type TEXT NOT NULL DEFAULT 'Desktop'
    );

    CREATE INDEX IF NOT EXISTS idx_vitals_route_metric ON web_vitals(route, metric_name, created_at);

    CREATE TABLE IF NOT EXISTS redirects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      source_path TEXT NOT NULL UNIQUE,
      target_path TEXT NOT NULL,
      status_code INTEGER NOT NULL DEFAULT 301,
      hits INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS not_found_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      path TEXT NOT NULL UNIQUE,
      referrer TEXT,
      hits INTEGER NOT NULL DEFAULT 1,
      last_seen_at TEXT NOT NULL,
      resolved_redirect_id INTEGER REFERENCES redirects(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS admin_config (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `)
}

export function down(db) {
  db.exec(`
    DROP TABLE IF EXISTS not_found_logs;
    DROP TABLE IF EXISTS redirects;
    DROP TABLE IF EXISTS web_vitals;
    DROP TABLE IF EXISTS events;
    DROP TABLE IF EXISTS admin_config;
  `)
}
