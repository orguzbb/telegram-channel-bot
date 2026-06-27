const ADMIN_ID = parseInt(process.env.ADMIN_ID) || 1323217434;

function getMaxLimit() {
  return parseInt(process.env.MAX_BOTS_LIMIT) || 10;
}

function isAdmin(userId) {
  return userId === ADMIN_ID;
}

function extractChannelUsername(input) {
  if (!input) return null;
  input = input.trim();

  if (input.startsWith("@")) return input;

  const match = input.match(/(?:https?:\/\/)?t\.me\/([a-zA-Z0-9_]+)/);
  if (match) return "@" + match[1];

  if (/^[a-zA-Z0-9_]{5,}$/.test(input)) return "@" + input;

  return null;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function formatDate(dateStr) {
  const date = new Date(dateStr);
  return date.toLocaleDateString("uz-UZ", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

module.exports = {
  ADMIN_ID,
  getMaxLimit,
  isAdmin,
  extractChannelUsername,
  sleep,
  formatDate,
};
