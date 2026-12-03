/**
 * Cloudflare D1 database connection & idempotent schema bootstrap helper.
 */

let schemaBootstrapped = false;

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS inquiries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    inquiry_type TEXT NOT NULL DEFAULT 'General',
    message TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'new',
    admin_notes TEXT DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    slot TEXT NOT NULL,
    agenda TEXT NOT NULL DEFAULT 'Executive Discovery',
    status TEXT NOT NULL DEFAULT 'confirmed',
    admin_notes TEXT DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS site_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    tag TEXT NOT NULL,
    description TEXT NOT NULL,
    image_url TEXT NOT NULL DEFAULT 'assets/proj_portfolio.png',
    live_url TEXT DEFAULT '',
    cta_text TEXT NOT NULL DEFAULT 'View Details',
    secondary_url TEXT DEFAULT 'contact.html',
    secondary_text TEXT DEFAULT 'Inquire Solutions',
    active INTEGER NOT NULL DEFAULT 1,
    sort_order INTEGER NOT NULL DEFAULT 10,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS ai_knowledge (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    keywords TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'Custom',
    answer_en TEXT NOT NULL,
    answer_hi TEXT NOT NULL,
    hits INTEGER NOT NULL DEFAULT 0,
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS ai_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    query TEXT NOT NULL,
    matched_topic TEXT DEFAULT 'general',
    page_path TEXT DEFAULT '/',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS analytics_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_type TEXT NOT NULL,
    page_path TEXT DEFAULT '/',
    meta TEXT DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS auth_rate_limits (
    ip_hash TEXT PRIMARY KEY,
    failures INTEGER NOT NULL DEFAULT 0,
    locked_until INTEGER NOT NULL DEFAULT 0,
    updated_at INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS visitor_ips (
    ip_hash TEXT PRIMARY KEY,
    ip_address TEXT NOT NULL,
    country TEXT DEFAULT '',
    city TEXT DEFAULT '',
    open_count INTEGER NOT NULL DEFAULT 1,
    last_page TEXT DEFAULT '/',
    first_seen TEXT NOT NULL DEFAULT (datetime('now')),
    last_seen TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `INSERT OR IGNORE INTO site_settings (key, value) VALUES
    ('announcement_enabled', '0'),
    ('announcement_text', 'Now accepting Q1 2027 Enterprise Cloud & AI Automation consultations at ABSS Nexus Technologies.'),
    ('announcement_link', 'https://abssnexus.in'),
    ('hero_badge', 'Tech Entrepreneur & Founder'),
    ('metrics_json', '{"students":"500","projects":"15","retention":"99","leadership":"1"}')`
];

export async function getDb(env) {
  if (!env || !env.DB) return null;
  if (!schemaBootstrapped) {
    await env.DB.batch(SCHEMA_STATEMENTS.map(sql => env.DB.prepare(sql)));
    schemaBootstrapped = true;
  }
  return env.DB;
}
