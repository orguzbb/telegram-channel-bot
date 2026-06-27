const { Telegraf, session } = require('telegraf');
const { setupStartHandlers } = require('./handlers/start');
const { setupChannelHandlers } = require('./handlers/channel');
const { setupAdminHandlers } = require('./handlers/admin');
const { setupAddBotsHandlers } = require('./handlers/addBots');
const { addUser } = require('./database');

const bot = new Telegraf(process.env.BOT_TOKEN);

// Session middleware
bot.use(session());

// Har bir xabarni qayta ishlashda userni saqlash
bot.use(async (ctx, next) => {
    if (ctx.from) {
        addUser(ctx.from.id, ctx.from.username, ctx.from.first_name);
    }

    // Session ni initialize qilish
    if (!ctx.session) {
        ctx.session = {};
    }

    return next();
});

// Error handling
bot.catch((err, ctx) => {
    console.error(`❌ Error for ${ctx.updateType}:`, err.message);
    try {
        ctx.reply('❌ Xatolik yuz berdi. Iltimos, qayta urinib ko\'ring.').catch(() => {});
    } catch (e) {
        // ignore
    }
});

// Handlerlarni ulash
setupStartHandlers(bot);
setupChannelHandlers(bot);
setupAdminHandlers(bot);
setupAddBotsHandlers(bot);

module.exports = { bot };