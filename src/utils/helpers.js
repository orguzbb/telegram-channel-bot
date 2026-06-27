const ADMIN_ID = parseInt(process.env.ADMIN_ID) || 1323217434;
const MAX_BOTS_LIMIT = parseInt(process.env.MAX_BOTS_LIMIT) || 10;

function isAdmin(userId) {
    return userId === ADMIN_ID;
}

function extractChannelUsername(input) {
    if (!input) return null;

    input = input.trim();

    // @channel formatda
    if (input.startsWith('@')) {
        return input;
    }

    // https://t.me/channel formatda
    const tmeMatch = input.match(/(?:https?:\/\/)?t\.me\/([a-zA-Z0-9_]+)/);
    if (tmeMatch) {
        return '@' + tmeMatch[1];
    }

    // Oddiy username
    if (/^[a-zA-Z0-9_]{5,}$/.test(input)) {
        return '@' + input;
    }

    return null;
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function formatDate(dateStr) {
    const date = new Date(dateStr);
    return date.toLocaleDateString('uz-UZ', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
    });
}

module.exports = {
    ADMIN_ID,
    MAX_BOTS_LIMIT,
    isAdmin,
    extractChannelUsername,
    sleep,
    formatDate
};