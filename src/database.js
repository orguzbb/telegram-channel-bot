const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

// Render.com da /tmp papkaga yozish mumkin
const DATA_DIR = process.env.RENDER
    ? '/tmp'
    : path.join(__dirname, '..');

const DB_PATH = path.join(DATA_DIR, 'database.sqlite');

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

    database.exec(`
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            telegram_id INTEGER UNIQUE NOT NULL,
            username TEXT,
            first_name TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);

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

    database.exec(`
        CREATE TABLE IF NOT EXISTS channels (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            telegram_id INTEGER,
            channel_username TEXT,
            owner_id INTEGER NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);

    database.exec(`
        CREATE TABLE IF NOT EXISTS bot_assignments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            worker_bot_id INTEGER NOT NULL,
            channel_id INTEGER NOT NULL,
            assigned_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);

    console.log('📦 Jadvallar tayyor');
}

// ===== USERS =====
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
    return database.prepare('SELECT * FROM users WHERE telegram_id = ?').get(telegramId);
}

function getAllUsers() {
    const database = getDb();
    return database.prepare('SELECT * FROM users ORDER BY created_at DESC').all();
}

function getUserCount() {
    const database = getDb();
    return database.prepare('SELECT COUNT(*) as count FROM users').get().count;
}

// ===== WORKER BOTS =====
function addWorkerBot(token, username, botId) {
    const database = getDb();
    return database.prepare(`
        INSERT INTO worker_bots (token, username, bot_id) VALUES (?, ?, ?)
    `).run(token, username, botId);
}

function removeWorkerBot(id) {
    const database = getDb();
    database.prepare('DELETE FROM bot_assignments WHERE worker_bot_id = ?').run(id);
    return database.prepare('DELETE FROM worker_bots WHERE id = ?').run(id);
}

function getWorkerBot(id) {
    const database = getDb();
    return database.prepare('SELECT * FROM worker_bots WHERE id = ?').get(id);
}

function getWorkerBotByToken(token) {
    const database = getDb();
    return database.prepare('SELECT * FROM worker_bots WHERE token = ?').get(token);
}

function getAllWorkerBots() {
    const database = getDb();
    return database.prepare(
        'SELECT * FROM worker_bots WHERE status = ? ORDER BY added_at DESC'
    ).all('active');
}

function getWorkerBotCount() {
    const database = getDb();
    return database.prepare(
        'SELECT COUNT(*) as count FROM worker_bots WHERE status = ?'
    ).get('active').count;
}

function getAvailableWorkerBots(limit) {
    const database = getDb();
    return database.prepare(`
        SELECT * FROM worker_bots WHERE status = 'active' ORDER BY added_at ASC LIMIT ?
    `).all(limit);
}

// ===== CHANNELS =====
function addChannel(telegramId, channelUsername, ownerId) {
    const database = getDb();
    return database.prepare(`
        INSERT INTO channels (telegram_id, channel_username, owner_id) VALUES (?, ?, ?)
    `).run(telegramId, channelUsername, ownerId);
}

function getChannelsByOwner(ownerId) {
    const database = getDb();
    return database.prepare('SELECT * FROM channels WHERE owner_id = ?').all(ownerId);
}

function getChannelCount() {
    const database = getDb();
    return database.prepare('SELECT COUNT(*) as count FROM channels').get().count;
}

// ===== ASSIGNMENTS =====
function addBotAssignment(workerBotId, channelId) {
    const database = getDb();
    return database.prepare(`
        INSERT INTO bot_assignments (worker_bot_id, channel_id) VALUES (?, ?)
    `).run(workerBotId, channelId);
}

function getAssignmentCount() {
    const database = getDb();
    return database.prepare('SELECT COUNT(*) as count FROM bot_assignments').get().count;
}

module.exports = {
    initDatabase,
    getDb,
    addUser, getUser, getAllUsers, getUserCount,
    addWorkerBot, removeWorkerBot, getWorkerBot, getWorkerBotByToken,
    getAllWorkerBots, getWorkerBotCount, getAvailableWorkerBots,
    addChannel, getChannelsByOwner, getChannelCount,
    addBotAssignment, getAssignmentCount
};