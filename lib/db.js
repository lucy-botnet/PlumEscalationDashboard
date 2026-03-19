const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const DB_PATH = path.join(process.cwd(), 'data', 'escalations.db');

// Ensure data directory exists
const dataDir = path.join(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

let _db = null;

function getDb() {
  if (_db) return _db;
  _db = new Database(DB_PATH);
  _db.pragma('journal_mode = WAL');
  initSchema(_db);
  return _db;
}

function initSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS escalations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      channel TEXT NOT NULL,
      account_name TEXT NOT NULL,
      account_tier TEXT NOT NULL,
      sender TEXT NOT NULL,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      sla_hours REAL NOT NULL DEFAULT 24,
      status TEXT NOT NULL DEFAULT 'Open',
      assigned_to TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),

      -- Scoring dimensions
      score_business_value INTEGER DEFAULT 0,
      score_time_age INTEGER DEFAULT 0,
      score_comm_signals INTEGER DEFAULT 0,
      score_complexity INTEGER DEFAULT 0,
      score_risk INTEGER DEFAULT 0,
      score_ownership INTEGER DEFAULT 0,
      score_historical INTEGER DEFAULT 0,
      total_score INTEGER DEFAULT 0,
      priority_bucket TEXT DEFAULT 'Low',

      -- AI fields
      ai_summary TEXT,
      ai_action TEXT,
      ai_risk_flags TEXT,
      ai_processed INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS seed_done (
      id INTEGER PRIMARY KEY,
      done INTEGER DEFAULT 0
    );
  `);
}

module.exports = { getDb };
