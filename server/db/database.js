const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, 'snack.db');
const db = new Database(DB_PATH);

// WAL 모드 (동시 읽기 성능 향상)
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// 테이블 생성
db.exec(`
  CREATE TABLE IF NOT EXISTS settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    total_members INTEGER NOT NULL DEFAULT 10,
    budget_per_member INTEGER NOT NULL DEFAULT 25000,
    slack_channel_id TEXT,
    slack_bot_token TEXT
  );

  CREATE TABLE IF NOT EXISTS rounds (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    month TEXT NOT NULL UNIQUE,
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed', 'ordered')),
    created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
    deadline TEXT NOT NULL,
    total_budget INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS participations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    round_id INTEGER NOT NULL REFERENCES rounds(id) ON DELETE CASCADE,
    user_name TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('participate', 'pass', 'pending')),
    voted_at TEXT,
    UNIQUE(round_id, user_name)
  );

  CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    sort_order INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    round_id INTEGER NOT NULL REFERENCES rounds(id) ON DELETE CASCADE,
    coupang_url TEXT NOT NULL,
    name TEXT NOT NULL,
    price INTEGER NOT NULL,
    image_url TEXT,
    quantity_info TEXT,
    category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
    registered_by TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'confirmed' CHECK (type IN ('default', 'confirmed', 'extra')),
    order_count INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
  );

  CREATE TABLE IF NOT EXISTS default_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    coupang_url TEXT NOT NULL,
    name TEXT NOT NULL,
    price INTEGER NOT NULL,
    image_url TEXT,
    quantity_info TEXT,
    category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
    order_count INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS members (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
  );

  -- 인덱스
  CREATE INDEX IF NOT EXISTS idx_items_round ON items(round_id);
  CREATE INDEX IF NOT EXISTS idx_items_registered_by ON items(registered_by);
  CREATE INDEX IF NOT EXISTS idx_participations_round ON participations(round_id);
`);

// 초기 설정 삽입 (없을 때만)
const settingsExists = db.prepare('SELECT COUNT(*) as count FROM settings').get();
if (settingsExists.count === 0) {
  db.prepare('INSERT INTO settings (id, total_members, budget_per_member) VALUES (1, 10, 25000)').run();
}

// 기본 카테고리 삽입 (없을 때만)
const categoryCount = db.prepare('SELECT COUNT(*) as count FROM categories').get();
if (categoryCount.count === 0) {
  const insertCategory = db.prepare('INSERT INTO categories (name, sort_order) VALUES (?, ?)');
  const defaultCategories = [
    ['과자/스낵', 1],
    ['음료', 2],
    ['아이스크림', 3],
    ['즉석식품', 4],
    ['과일/건강', 5],
    ['기타', 99],
  ];
  for (const [name, order] of defaultCategories) {
    insertCategory.run(name, order);
  }
}

module.exports = db;
