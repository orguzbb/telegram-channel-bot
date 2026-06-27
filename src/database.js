const initSqlJs = require("sql.js");
const path = require("path");
const fs = require("fs");

// Database fayl joyi
const DB_DIR = process.env.RENDER ? "/tmp" : path.join(__dirname, "..");
const DB_PATH = path.join(DB_DIR, "database.sqlite");

let db = null;
let SQL = null;

// Databaseni diskka saqlash
function saveDatabase() {
  try {
    const data = db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(DB_PATH, buffer);
  } catch (error) {
    console.error("DB saqlash xatolik:", error.message);
  }
}

// Databaseni diskdan yuklash
async function initDatabase() {
  try {
    SQL = await initSqlJs();

    if (fs.existsSync(DB_PATH)) {
      // Mavjud databaseni yuklash
      const fileBuffer = fs.readFileSync(DB_PATH);
      db = new SQL.Database(fileBuffer);
      console.log("📦 Mavjud database yuklandi");
    } else {
      // Yangi database yaratish
      db = new SQL.Database();
      console.log("📦 Yangi database yaratildi");
    }

    createTables();

    // Har 30 soniyada avtomatik saqlash
    setInterval(saveDatabase, 30000);

    console.log("✅ Database tayyor");
  } catch (error) {
    console.error("❌ Database xatolik:", error.message);
    throw error;
  }
}

function createTables() {
  db.run(`
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            telegram_id INTEGER UNIQUE NOT NULL,
            username TEXT,
            first_name TEXT,
            created_at DATETIME DEFAULT (datetime('now'))
        )
    `);

  db.run(`
        CREATE TABLE IF NOT EXISTS worker_bots (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            token TEXT UNIQUE NOT NULL,
            username TEXT,
            bot_id INTEGER,
            status TEXT DEFAULT 'active',
            added_at DATETIME DEFAULT (datetime('now'))
        )
    `);

  db.run(`
        CREATE TABLE IF NOT EXISTS channels (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            telegram_id INTEGER,
            channel_username TEXT,
            owner_id INTEGER NOT NULL,
            created_at DATETIME DEFAULT (datetime('now'))
        )
    `);

  db.run(`
        CREATE TABLE IF NOT EXISTS bot_assignments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            worker_bot_id INTEGER NOT NULL,
            channel_id INTEGER NOT NULL,
            assigned_at DATETIME DEFAULT (datetime('now'))
        )
    `);

  saveDatabase();
  console.log("📋 Jadvallar tayyor");
}

// ===== HELPER FUNCTIONS =====

// SELECT - ko'p qator qaytaradi
function queryAll(sql, params = []) {
  try {
    const stmt = db.prepare(sql);
    stmt.bind(params);
    const rows = [];
    while (stmt.step()) {
      rows.push(stmt.getAsObject());
    }
    stmt.free();
    return rows;
  } catch (error) {
    console.error("queryAll xatolik:", error.message, sql);
    return [];
  }
}

// SELECT - bitta qator qaytaradi
function queryOne(sql, params = []) {
  const rows = queryAll(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

// INSERT, UPDATE, DELETE
function run(sql, params = []) {
  try {
    db.run(sql, params);
    // Oxirgi insert id va o'zgargan qatorlar soni
    const lastId = db.exec("SELECT last_insert_rowid() as id")[0];
    const changes = db.exec("SELECT changes() as c")[0];

    saveDatabase();

    return {
      lastInsertRowid: lastId ? lastId.values[0][0] : null,
      changes: changes ? changes.values[0][0] : 0,
    };
  } catch (error) {
    console.error("run xatolik:", error.message, sql);
    throw error;
  }
}

// ===== USERS =====

function addUser(telegramId, username, firstName) {
  return run(
    "INSERT OR IGNORE INTO users (telegram_id, username, first_name) VALUES (?, ?, ?)",
    [telegramId, username || null, firstName || null],
  );
}

function getUser(telegramId) {
  return queryOne("SELECT * FROM users WHERE telegram_id = ?", [telegramId]);
}

function getAllUsers() {
  return queryAll("SELECT * FROM users ORDER BY created_at DESC");
}

function getUserCount() {
  const row = queryOne("SELECT COUNT(*) as count FROM users");
  return row ? row.count : 0;
}

// ===== WORKER BOTS =====

function addWorkerBot(token, username, botId) {
  return run(
    "INSERT INTO worker_bots (token, username, bot_id) VALUES (?, ?, ?)",
    [token, username || null, botId || null],
  );
}

function removeWorkerBot(id) {
  run("DELETE FROM bot_assignments WHERE worker_bot_id = ?", [id]);
  return run("DELETE FROM worker_bots WHERE id = ?", [id]);
}

function getWorkerBot(id) {
  return queryOne("SELECT * FROM worker_bots WHERE id = ?", [id]);
}

function getWorkerBotByToken(token) {
  return queryOne("SELECT * FROM worker_bots WHERE token = ?", [token]);
}

function getAllWorkerBots() {
  return queryAll(
    "SELECT * FROM worker_bots WHERE status = 'active' ORDER BY added_at DESC",
  );
}

function getWorkerBotCount() {
  const row = queryOne(
    "SELECT COUNT(*) as count FROM worker_bots WHERE status = 'active'",
  );
  return row ? row.count : 0;
}

function getAvailableWorkerBots(limit) {
  return queryAll(
    "SELECT * FROM worker_bots WHERE status = 'active' ORDER BY added_at ASC LIMIT ?",
    [limit],
  );
}

// ===== CHANNELS =====

function addChannel(telegramId, channelUsername, ownerId) {
  return run(
    "INSERT INTO channels (telegram_id, channel_username, owner_id) VALUES (?, ?, ?)",
    [telegramId || null, channelUsername || null, ownerId],
  );
}

function getChannelsByOwner(ownerId) {
  return queryAll("SELECT * FROM channels WHERE owner_id = ?", [ownerId]);
}

function getChannelCount() {
  const row = queryOne("SELECT COUNT(*) as count FROM channels");
  return row ? row.count : 0;
}

// ===== ASSIGNMENTS =====

function addBotAssignment(workerBotId, channelId) {
  return run(
    "INSERT INTO bot_assignments (worker_bot_id, channel_id) VALUES (?, ?)",
    [workerBotId, channelId],
  );
}

function getAssignmentCount() {
  const row = queryOne("SELECT COUNT(*) as count FROM bot_assignments");
  return row ? row.count : 0;
}

module.exports = {
  initDatabase,
  saveDatabase,
  // Users
  addUser,
  getUser,
  getAllUsers,
  getUserCount,
  // Worker bots
  addWorkerBot,
  removeWorkerBot,
  getWorkerBot,
  getWorkerBotByToken,
  getAllWorkerBots,
  getWorkerBotCount,
  getAvailableWorkerBots,
  // Channels
  addChannel,
  getChannelsByOwner,
  getChannelCount,
  // Assignments
  addBotAssignment,
  getAssignmentCount,
};
