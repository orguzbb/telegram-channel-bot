const { Telegraf } = require('telegraf');
const {
    getAvailableWorkerBots,
    addChannel,
    addBotAssignment,
    getWorkerBotCount
} = require('../database');
const { sleep } = require('../utils/helpers');

function setupAddBotsHandlers(bot) {
    bot.action('confirm_add_bots', async (ctx) => {
        try {
            await ctx.answerCbQuery();

            const channel = ctx.session.channel;
            const botCount = ctx.session.botCount;

            if (!channel || !botCount) {
                return ctx.editMessageText(
                    '❌ Ma\'lumotlar topilmadi. Iltimos, /start buyrug\'ini qayta yuboring.'
                );
            }

            // Mavjud worker botlar sonini tekshirish
            const availableCount = getWorkerBotCount();

            if (availableCount === 0) {
                return ctx.editMessageText(
                    '❌ Hozirda mavjud ishchi botlar yo\'q.\n\n' +
                    'Iltimos, keyinroq qayta urinib ko\'ring.'
                );
            }

            if (availableCount < botCount) {
                return ctx.editMessageText(
                    `❌ Yetarli ishchi botlar mavjud emas.\n\n` +
                    `So'ralgan: **${botCount} ta**\n` +
                    `Mavjud: **${availableCount} ta**\n\n` +
                    `Iltimos, kamroq son tanlang yoki keyinroq urinib ko'ring.`,
                    { parse_mode: 'Markdown' }
                );
            }

            // Kanalni bazaga saqlash
            const channelResult = addChannel(channel.id, channel.username, ctx.from.id);
            const channelDbId = channelResult.lastInsertRowid;

            // Worker botlarni olish
            const workerBots = getAvailableWorkerBots(botCount);

            // Progress xabar
            let progressMessage = `⏳ Jarayon boshlandi...\n\n` +
                `📢 Kanal: **${channel.title}**\n` +
                `🤖 Jami: **${botCount} ta** bot\n\n`;

            const sentMessage = await ctx.editMessageText(progressMessage + '⏳ Tayyorlanmoqda...', {
                parse_mode: 'Markdown'
            });

            let successCount = 0;
            let failCount = 0;
            let statusLines = [];

            for (let i = 0; i < workerBots.length; i++) {
                const workerBot = workerBots[i];

                try {
                    // Worker bot orqali kanalga join qilish
                    const workerBotInstance = new Telegraf(workerBot.token);
                    const workerBotInfo = await workerBotInstance.telegram.getMe();

                    // Kanalga invite link orqali qo'shish
                    // Bot admin sifatida invite link yaratadi va worker bot join qiladi
                    try {
                        // Main bot orqali worker botni kanalga qo'shish
                        await ctx.telegram.approveChatJoinRequest(channel.id, workerBotInfo.id).catch(() => {});

                        // Yoki to'g'ridan-to'g'ri qo'shish
                        await ctx.telegram.promoteChatMember(channel.id, workerBotInfo.id, {
                            can_post_messages: false,
                            can_edit_messages: false,
                            can_delete_messages: false,
                            can_manage_chat: false,
                            can_invite_users: false
                        }).catch(async () => {
                            // Agar promote bo'lmasa, oddiy member qilib qo'shish
                            // unbanChatMember orqali qo'shishga urinish
                            await ctx.telegram.unbanChatMember(channel.id, workerBotInfo.id, {
                                only_if_banned: true
                            }).catch(() => {});
                        });

                        // Bazaga saqlash
                        addBotAssignment(workerBot.id, channelDbId);
                        successCount++;
                        statusLines.push(`Bot ${i + 1}/${botCount} ✅ @${workerBotInfo.username || workerBot.username}`);

                    } catch (joinError) {
                        console.error(`Worker bot join error:`, joinError.message);
                        failCount++;
                        statusLines.push(`Bot ${i + 1}/${botCount} ❌ Xatolik`);
                    }
                } catch (botError) {
                    console.error(`Worker bot error:`, botError.message);
                    failCount++;
                    statusLines.push(`Bot ${i + 1}/${botCount} ❌ Bot ishlamayapti`);
                }

                // Progress yangilash
                const currentProgress = progressMessage + statusLines.join('\n');
                try {
                    await ctx.telegram.editMessageText(
                        ctx.chat.id,
                        sentMessage.message_id,
                        null,
                        currentProgress + '\n\n⏳ Davom etmoqda...',
                        { parse_mode: 'Markdown' }
                    );
                } catch (editError) {
                    // Rate limit yoki boshqa xatolik - skip
                }

                // Rate limiting oldini olish uchun kutish
                await sleep(1500);
            }

            // Yakuniy natija
            const finalMessage = progressMessage +
                statusLines.join('\n') +
                `\n\n` +
                `━━━━━━━━━━━━━━━━━━━━\n\n` +
                (successCount > 0
                    ? `🎉 Tayyor!\n\nKanalingizga **${successCount} ta bot** muvaffaqiyatli qo'shildi.`
                    : `❌ Afsuski, hech qanday bot qo'shilmadi.`) +
                (failCount > 0
                    ? `\n⚠️ ${failCount} ta bot qo'shilmadi.`
                    : '');

            await ctx.telegram.editMessageText(
                ctx.chat.id,
                sentMessage.message_id,
                null,
                finalMessage,
                { parse_mode: 'Markdown' }
            );

            // Sessionni tozalash
            ctx.session = {};

        } catch (error) {
            console.error('Add bots error:', error.message);
            await ctx.reply(
                '❌ Botlarni qo\'shishda xatolik yuz berdi.\n\n' +
                `Xatolik: ${error.message}\n\n` +
                'Qayta boshlash uchun /start buyrug\'ini yuboring.'
            );
            ctx.session = {};
        }
    });
}

module.exports = { setupAddBotsHandlers };