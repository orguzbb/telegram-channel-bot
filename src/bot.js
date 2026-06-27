const { Telegraf, session } = require("telegraf");
const { setupStartHandlers } = require("./handlers/start");
const { setupChannelHandlers } = require("./handlers/channel");
const { setupAdminHandlers } = require("./handlers/admin");
const { setupAddBotsHandlers } = require("./handlers/addBots");
const { addUser } = require("./database");

const bot = new Telegraf(process.env.BOT_TOKEN);

// Session
bot.use(session());

// Middleware - user saqlash va session init
bot.use(async (ctx, next) => {
  if (ctx.from) {
    addUser(ctx.from.id, ctx.from.username, ctx.from.first_name);
  }
  if (!ctx.session) ctx.session = {};
  return next();
});

// Xatolik handler
bot.catch((err, ctx) => {
  console.error(`❌ Xatolik [${ctx.updateType}]:`, err.message);
  try {
    ctx.reply("❌ Xatolik yuz berdi. Qayta urinib ko'ring.").catch(() => {});
  } catch (e) {}
});

// Handlerlar
setupStartHandlers(bot);
setupAdminHandlers(bot);
setupAddBotsHandlers(bot);
setupChannelHandlers(bot);

module.exports = { bot };
