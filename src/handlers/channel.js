const { Markup } = require('telegraf');
const { extractChannelUsername, getMaxLimit } = require('../utils/helpers');

function setupChannelHandlers(bot) {

    // Asosiy text handler - eng oxirida turadi
    bot.on('text', async (ctx, next) => {
        if (ctx.message.text.startsWith('/')) return next();
        if (!ctx.session) ctx.session = {};

        const step = ctx.session.step;

        // ======= Kanal username qabul qilish =======
        if (step === 'waiting_channel') {
            const channelUsername = extractChannelUsername(ctx.message.text);

            if (!channelUsername) {
                return ctx.reply(
                    '❌ Noto\'g\'ri format.\n\n' +
                    '📝 Misollar:\n' +
                    '• `@channel_username`\n' +
                    '• `https://t.me/channel_username`',
                    { parse_mode: 'Markdown' }
                );
            }

            try {
                const chat = await ctx.telegram.getChat(channelUsername);

                if (chat.type !== 'channel') {
                    return ctx.reply('❌ Bu kanal emas. Iltimos, kanal username kiriting.');
                }

                // Bot admin ekanligini tekshirish
                const botInfo = await ctx.telegram.getMe();
                const botMember = await ctx.telegram.getChatMember(channelUsername, botInfo.id);

                if (botMember.status !== 'administrator' && botMember.status !== 'creator') {
                    return ctx.reply(
                        '❌ Bot kanalingizda administrator emas.\n\n' +
                        'Iltimos, avval botni kanalga administrator qilib qo\'shing.',
                        Markup.inlineKeyboard([
                            [Markup.button.callback('🔄 Qayta boshlash', 'action_start')]
                        ])
                    );
                }

                // Muvaffaqiyat
                const maxLimit = getMaxLimit();
                ctx.session.channel = {
                    id: chat.id,
                    username: channelUsername,
                    title: chat.title
                };
                ctx.session.step = 'waiting_bot_count';

                await ctx.reply(
                    `✅ Kanal topildi: **${chat.title}** (${channelUsername})\n` +
                    `Bot administrator sifatida tasdiqlandi! ✅\n\n` +
                    `Nechta bot qo'shmoqchisiz?\n\n` +
                    `📌 Minimum: **1 ta**\n` +
                    `📌 Maksimum: **${maxLimit} ta**\n\n` +
                    `Son kiriting (1-${maxLimit}):`,
                    { parse_mode: 'Markdown' }
                );

            } catch (error) {
                console.error('Kanal tekshirish xatolik:', error.message);

                if (error.message.includes('chat not found')) {
                    return ctx.reply('❌ Kanal topilmadi. Username ni tekshiring.');
                }
                if (error.message.includes('bot is not a member') ||
                    error.message.includes('member list') ||
                    error.message.includes('bot was kicked')) {
                    return ctx.reply(
                        '❌ Bot bu kanalning a\'zosi emas.\n' +
                        'Avval botni kanalga administrator qilib qo\'shing.',
                        Markup.inlineKeyboard([
                            [Markup.button.callback('🔄 Qayta boshlash', 'action_start')]
                        ])
                    );
                }
                return ctx.reply(`❌ Xatolik: ${error.message}`);
            }
            return;
        }

        // ======= Bot soni kiritish =======
        if (step === 'waiting_bot_count') {
            const maxLimit = getMaxLimit();
            const count = parseInt(ctx.message.text);

            if (isNaN(count) || count < 1 || count > maxLimit) {
                return ctx.reply(`❌ 1 dan ${maxLimit} gacha son kiriting.`);
            }

            ctx.session.botCount = count;
            ctx.session.step = 'confirm_add';

            const channel = ctx.session.channel;
            await ctx.reply(
                `📋 **Buyurtma ma'lumotlari:**\n\n` +
                `📢 Kanal: **${channel.title}** (${channel.username})\n` +
                `🤖 Botlar soni: **${count} ta**\n\n` +
                `Tasdiqlaysizmi?`,
                {
                    parse_mode: 'Markdown',
                    ...Markup.inlineKeyboard([
                        [
                            Markup.button.callback('✅ Tasdiqlash', 'confirm_add_bots'),
                            Markup.button.callback('❌ Bekor qilish', 'cancel_add_bots')
                        ]
                    ])
                }
            );
            return;
        }

        return next();
    });

    // Bekor qilish
    bot.action('cancel_add_bots', async (ctx) => {
        try {
            await ctx.answerCbQuery();
            ctx.session = {};
            await ctx.editMessageText(
                '❌ Bekor qilindi.\n\nQayta boshlash: /start'
            );
        } catch (error) {
            console.error('Cancel xatolik:', error.message);
        }
    });
}

module.exports = { setupChannelHandlers };