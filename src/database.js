const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'database.sqlite');

let db;

function getDb() {
    if (!db) {
        db = new Database(DB_PATH);
        db.pragma('journal_mode = WAL');
        db.pragma('foreign_keys = ON');
    }
    return db;
}

function initDatabase() {
    const database = getDb();

    // Users jadvali
    database.exec(`
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            telegram_id INTEGER UNIQUE NOT NULL,
            username TEXT,
            first_name TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);

    // Worker bots jadvali
    database.exec(`
        CREATE TABLE IF NOT EXISTS worker_bots (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            token TEXT UNIQUE NOT NULL,
            username TEXT,
            bot_id INTEGER,
            status TEXT DEFAULT 'active',
            added_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);

    // Channels jadvali
    database.exec(`
        CREATE TABLE IF NOT EXISTS channels (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            telegram_id INTEGER,
            channel_username TEXT,
            owner_id INTEGER NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (owner_id) REFERENCES users(telegram_id)
        )
    `);

    // Bot assignments jadvali - qaysi bot qaysi kanalga qo'shilgan
    database.exec(`
        CREATE TABLE IF NOT EXISTS bot_assignments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            worker_bot_id INTEGER NOT NULL,
            channel_id INTEGER NOT NULL,
            assigned_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (worker_bot_id) REFERENCES worker_bots(id),
            FOREIGN KEY (channel_id) REFERENCES channels(id)
        )
    `);

    console.log('📦 All tables created/verified');
}

// ======== USER FUNCTIONS ========

function addUser(telegramId, username, firstName) {
    const database = getDb();
    const stmt = database.prepare(`
        INSERT OR IGNORE INTO users (telegram_id, username, first_name)
        VALUES (?, ?, ?)
    `);
    stmt.run(telegramId, username, firstName);
}

function getUser(telegramId) {
    const database = getDb();
    const stmt = database.prepare('SELECT * FROM users WHERE telegram_id = ?');
    return stmt.get(telegramId);
}

function getAllUsers() {
    const database = getDb();
    const stmt = database.prepare('SELECT * FROM users ORDER BY created_at DESC');
    return stmt.all();
}

function getUserCount() {
    const database = getDb();
    const stmt = database.prepare('SELECT COUNT(*) as count FROM users');
    return stmt.get().count;
}

// ======== WORKER BOT FUNCTIONS ========

function addWorkerBot(token, username, botId) {
    const database = getDb();
    const stmt = database.prepare(`
        INSERT INTO worker_bots (token, username, bot_id)
        VALUES (?, ?, ?)
    `);
    return stmt.run(token, username, botId);
}

function removeWorkerBot(id) {
    const database = getDb();
    // Avval assignmentlarni o'chirish
    const stmtAssign = database.prepare('DELETE FROM bot_assignments WHERE worker_bot_id = ?');
    stmtAssign.run(id);

    const stmt = database.prepare('DELETE FROM worker_bots WHERE id = ?');
    return stmt.run(id);
}

function getWorkerBot(id) {
    const database = getDb();
    const stmt = database.prepare('SELECT * FROM worker_bots WHERE id = ?');
    return stmt.get(id);
}

function getWorkerBotByToken(token) {
    const database = getDb();
    const stmt = database.prepare('SELECT * FROM worker_bots WHERE token = ?');
    return stmt.get(token);
}

function getAllWorkerBots() {
    const database = getDb();
    const stmt = database.prepare('SELECT * FROM worker_bots WHERE status = ? ORDER BY added_at DESC');
    return stmt.all('active');
}

function getWorkerBotCount() {
    const database = getDb();
    const stmt = database.prepare('SELECT COUNT(*) as count FROM worker_bots WHERE status = ?');
    return stmt.get('active').count;
}

function getAvailableWorkerBots(limit) {
    const database = getDb();
    const stmt = database.prepare(`
        SELECT * FROM worker_bots
        WHERE status = 'active'
        ORDER BY added_at ASC
        LIMIT ?
    `);
    return stmt.all(limit);
}

// ======== CHANNEL FUNCTIONS ========

function addChannel(telegramId, channelUsername, ownerId) {
    const database = getDb();
    const stmt = database.prepare(`
        INSERT INTO channels (telegram_id, channel_username, owner_id)
        VALUES (?, ?, ?)
    `);
    return stmt.run(telegramId, channelUsername, ownerId);
}

function getChannelsByOwner(ownerId) {
    const database = getDb();
    const stmt = database.prepare('SELECT * FROM channels WHERE owner_id = ?');
    return stmt.all(ownerId);
}

function getChannelCount() {
    const database = getDb();
    const stmt = database.prepare('SELECT COUNT(*) as count FROM channels');
    return stmt.get().count;
}

// ======== ASSIGNMENT FUNCTIONS ========

function addBotAssignment(workerBotId, channelId) {
    const database = getDb();
    const stmt = database.prepare(`
        INSERT INTO bot_assignments (worker_bot_id, channel_id)
        VALUES (?, ?)
    `);
    return stmt.run(workerBotId, channelId);
}

function getAssignmentCount() {
    const database = getDb();
    const stmt = database.prepare('SELECT COUNT(*) as count FROM bot_assignments');
    return stmt.get().count;
}

module.exports = {
    initDatabase,
    getDb,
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
    getAssignmentCount
};