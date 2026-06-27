const { Markup } = require('telegraf');

function setupStartHandlers(bot) {

    bot.command('start', async (ctx) => {
        try {
            ctx.session = {};

            await ctx.reply(
                `👋 Assalomu alaykum, ${ctx.from.first_name}!\n\n` +
                `Ushbu bot kanalingizga bot akkauntlarini qo'shish xizmatini taqdim etadi.\n\n` +
                `Davom etish uchun **🚀 Boshlash** tugmasini bosing.`,
                {
                    parse_mode: 'Markdown',
                    ...Markup.inlineKeyboard([
                        [Markup.button.callback('🚀 Boshlash', 'action_start')]
                    ])
                }
            );
        } catch (error) {
            console.error('Start xatolik:', error.message);
            await ctx.reply('❌ Xatolik. /start ni qayta bosing.');
        }
    });

    bot.action('action_start', async (ctx) => {
        try {
            await ctx.answerCbQuery();
            ctx.session = { step: 'waiting_channel' };

            await ctx.editMessageText(
                `⚠️ Davom etishdan oldin ushbu botni kanalingizga **Administrator** qilib qo'shing.\n\n` +
                `📌 Botga barcha kerakli ruxsatlarni bering.\n\n` +
                `Administrator qilganingizdan so'ng kanalingiz username yoki havolasini yuboring.\n\n` +
                `📝 Misollar:\n` +
                `• \`@channel_username\`\n` +
                `• \`https://t.me/channel_username\``,
                { parse_mode: 'Markdown' }
            );
        } catch (error) {
            console.error('Action start xatolik:', error.message);
            await ctx.reply('❌ Xatolik. /start ni qayta bosing.');
        }
    });
}

module.exports = { setupStartHandlers };