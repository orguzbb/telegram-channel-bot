const { Telegraf } = require('telegraf');
const { Markup } = require('telegraf');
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
                return ctx.editMessageText('❌ Ma\'lumotlar topilmadi. /start buyrug\'ini yuboring.');
            }

            // Mavjud botlar sonini tekshirish
            const availableCount = getWorkerBotCount();

            if (availableCount === 0) {
                return ctx.editMessageText(
                    '❌ Hozirda ishchi botlar mavjud emas.\nKeyinroq qayta urinib ko\'ring.'
                );
            }

            if (availableCount < botCount) {
                return ctx.editMessageText(
                    `❌ Yetarli botlar yo'q.\n\n` +
                    `So'ralgan: **${botCount} ta**\n` +
                    `Mavjud: **${availableCount} ta**\n\n` +
                    `Kamroq son tanlang yoki keyinroq urinib ko'ring.`,
                    { parse_mode: 'Markdown' }
                );
            }

            // Kanalni saqlash
            const channelResult = addChannel(channel.id, channel.username, ctx.from.id);
            const channelDbId = channelResult.lastInsertRowid;

            // Worker botlarni olish
            const workerBots = getAvailableWorkerBots(botCount);

            // Progress xabar
            let progressText = `⏳ Jarayon boshlandi...\n\n` +
                `📢 Kanal: **${channel.title}**\n` +
                `🤖 Jami: **${botCount} ta**\n\n`;

            const sentMsg = await ctx.editMessageText(
                progressText + '⏳ Tayyorlanmoqda...',
                { parse_mode: 'Markdown' }
            );

            let successCount = 0;
            let failCount = 0;
            let lines = [];

            for (let i = 0; i < workerBots.length; i++) {
                const wb = workerBots[i];

                try {
                    // Worker bot tokenini tekshirish
                    const wbInstance = new Telegraf(wb.token);
                    const wbInfo = await wbInstance.telegram.getMe();

                    // Main bot orqali worker botni kanalga member qilish
                    // invite_users ruxsati bilan ishlaydi
                    try {
                        // Avval unban qilish (agar oldin ban qilingan bo'lsa)
                        await ctx.telegram.unbanChatMember(channel.id, wbInfo.id, {
                            only_if_banned: true
                        }).catch(() => {});

                        await sleep(500);

                        // Kanalga qo'shish uchun invite link yaratish
                        const inviteLink = await ctx.telegram.createChatInviteLink(channel.id, {
                            member_limit: 1,
                            name: `Bot ${i + 1}`
                        });

                        // Worker bot invite link orqali join qiladi
                        // Botlar invite link bilan join qila olmaydi
                        // Shuning uchun main bot admin sifatida to'g'ridan-to'g'ri qo'shadi

                        // promoteChatMember orqali qo'shish
                        await ctx.telegram.promoteChatMember(channel.id, wbInfo.id, {
                            can_post_messages: false,
                            can_edit_messages: false,
                            can_delete_messages: false,
                            can_manage_chat: false,
                            can_invite_users: false,
                            can_restrict_members: false,
                            can_promote_members: false,
                            can_change_info: false,
                            can_pin_messages: false
                        });

                        addBotAssignment(wb.id, channelDbId);
                        successCount++;
                        lines.push(`Bot ${i + 1}/${botCount} ✅ @${wbInfo.username}`);

                    } catch (joinErr) {
                        console.error(`Bot qo'shish xatolik:`, joinErr.message);
                        failCount++;
                        lines.push(`Bot ${i + 1}/${botCount} ❌`);
                    }

                } catch (botErr) {
                    console.error(`Worker bot xatolik:`, botErr.message);
                    failCount++;
                    lines.push(`Bot ${i + 1}/${botCount} ❌ Bot ishlamayapti`);
                }

                // Progress yangilash
                try {
                    await ctx.telegram.editMessageText(
                        ctx.chat.id,
                        sentMsg.message_id,
                        null,
                        progressText + lines.join('\n') + '\n\n⏳ Davom etmoqda...',
                        { parse_mode: 'Markdown' }
                    );
                } catch (e) {}

                await sleep(1500);
            }

            // Yakuniy natija
            const finalText = progressText +
                lines.join('\n') +
                `\n\n━━━━━━━━━━━━━━━━━━\n\n` +
                (successCount > 0
                    ? `🎉 Tayyor!\n\nKanalingizga **${successCount} ta bot** muvaffaqiyatli qo'shildi.`
                    : `❌ Hech qanday bot qo'shilmadi.`) +
                (failCount > 0 ? `\n⚠️ ${failCount} ta bot qo'shilmadi.` : '');

            await ctx.telegram.editMessageText(
                ctx.chat.id,
                sentMsg.message_id,
                null,
                finalText,
                { parse_mode: 'Markdown' }
            );

            ctx.session = {};

        } catch (error) {
            console.error('AddBots xatolik:', error.message);
            await ctx.reply(`❌ Xatolik: ${error.message}\n\nQayta boshlash: /start`);
            ctx.session = {};
        }
    });
}

module.exports = { setupAddBotsHandlers };