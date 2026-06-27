const { Markup } = require('telegraf');

function setupStartHandlers(bot) {
    // /start komandasi
    bot.command('start', async (ctx) => {
        try {
            // Sessionni tozalash
            ctx.session = {};

            const welcomeMessage =
                `👋 Assalomu alaykum, ${ctx.from.first_name}!\n\n` +
                `Ushbu bot kanalingizga bot akkauntlarini qo'shish xizmatini taqdim etadi.\n\n` +
                `Davom etish uchun **🚀 Boshlash** tugmasini bosing.`;

            await ctx.reply(welcomeMessage, {
                parse_mode: 'Markdown',
                ...Markup.inlineKeyboard([
                    [Markup.button.callback('🚀 Boshlash', 'action_start')]
                ])
            });
        } catch (error) {
            console.error('Start error:', error.message);
            await ctx.reply('❌ Xatolik yuz berdi. /start ni qayta bosing.');
        }
    });

    // Boshlash tugmasi bosilganda
    bot.action('action_start', async (ctx) => {
        try {
            await ctx.answerCbQuery();

            // Session boshlash
            ctx.session = {
                step: 'waiting_channel'
            };

            const message =
                `⚠️ Davom etishdan oldin ushbu botni kanalingizga **Administrator** qilib qo'shing.\n\n` +
                `📌 Botga barcha kerakli ruxsatlarni bering.\n\n` +
                `Administrator qilganingizdan so'ng kanalingiz username yoki havolasini yuboring.\n\n` +
                `📝 Misollar:\n` +
                `• \`@channel_username\`\n` +
                `• \`https://t.me/channel_username\``;

            await ctx.editMessageText(message, {
                parse_mode: 'Markdown'
            });
        } catch (error) {
            console.error('Action start error:', error.message);
            await ctx.reply('❌ Xatolik yuz berdi. /start ni qayta bosing.');
        }
    });
}

module.exports = { setupStartHandlers };