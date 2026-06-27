const { Markup, Telegraf } = require('telegraf');
const {
    addWorkerBot,
    removeWorkerBot,
    getWorkerBot,
    getWorkerBotByToken,
    getAllWorkerBots,
    getWorkerBotCount,
    getUserCount,
    getAllUsers,
    getChannelCount,
    getAssignmentCount
} = require('../database');
const { isAdmin, formatDate, MAX_BOTS_LIMIT } = require('../utils/helpers');

function setupAdminHandlers(bot) {

    // ======== ADMIN PANEL ========
    bot.command('admin', async (ctx) => {
        if (!isAdmin(ctx.from.id)) {
            return ctx.reply('❌ Sizda admin panelga kirish huquqi yo\'q.');
        }

        await showAdminPanel(ctx);
    });

    async function showAdminPanel(ctx, edit = false) {
        const workerCount = getWorkerBotCount();
        const userCount = getUserCount();

        const message =
            `🔐 **Admin Panel**\n\n` +
            `👥 Foydalanuvchilar: **${userCount}**\n` +
            `🤖 Ishchi botlar: **${workerCount}**\n` +
            `📊 Maksimum limit: **${MAX_BOTS_LIMIT}**\n\n` +
            `Quyidagi tugmalardan birini tanlang:`;

        const keyboard = Markup.inlineKeyboard([
            [Markup.button.callback('➕ Ishchi bot qo\'shish', 'admin_add_bot')],
            [Markup.button.callback('➖ Ishchi botni o\'chirish', 'admin_remove_bot')],
            [Markup.button.callback('📋 Ishchi botlar ro\'yxati', 'admin_list_bots')],
            [Markup.button.callback('👥 Foydalanuvchilar soni', 'admin_user_count')],
            [Markup.button.callback('📢 Broadcast xabar', 'admin_broadcast')],
            [Markup.button.callback('📊 Statistika', 'admin_stats')],
            [Markup.button.callback('⚙️ Limitni o\'zgartirish', 'admin_change_limit')]
        ]);

        if (edit) {
            await ctx.editMessageText(message, {
                parse_mode: 'Markdown',
                ...keyboard
            });
        } else {
            await ctx.reply(message, {
                parse_mode: 'Markdown',
                ...keyboard
            });
        }
    }

    // ======== ORQAGA TUGMA ========
    bot.action('admin_back', async (ctx) => {
        if (!isAdmin(ctx.from.id)) return ctx.answerCbQuery('❌ Ruxsat yo\'q');
        await ctx.answerCbQuery();
        ctx.session.step = null;
        await showAdminPanel(ctx, true);
    });

    // ======== ISHCHI BOT QO'SHISH ========
    bot.action('admin_add_bot', async (ctx) => {
        if (!isAdmin(ctx.from.id)) return ctx.answerCbQuery('❌ Ruxsat yo\'q');
        await ctx.answerCbQuery();

        ctx.session.step = 'waiting_worker_bot_token';

        await ctx.editMessageText(
            `➕ **Ishchi bot qo'shish**\n\n` +
            `Yangi ishchi bot tokenini yuboring.\n\n` +
            `📌 Token @BotFather dan olingan bo'lishi kerak.\n\n` +
            `Misol: \`1234567890:ABCdefGHIjklMNOpqrSTUvwxYZ\``,
            {
                parse_mode: 'Markdown',
                ...Markup.inlineKeyboard([
                    [Markup.button.callback('⬅️ Orqaga', 'admin_back')]
                ])
            }
        );
    });

    // ======== ISHCHI BOTNI O'CHIRISH ========
    bot.action('admin_remove_bot', async (ctx) => {
        if (!isAdmin(ctx.from.id)) return ctx.answerCbQuery('❌ Ruxsat yo\'q');
        await ctx.answerCbQuery();

        const bots = getAllWorkerBots();

        if (bots.length === 0) {
            return ctx.editMessageText(
                '❌ Hozirda ishchi botlar mavjud emas.',
                Markup.inlineKeyboard([
                    [Markup.button.callback('⬅️ Orqaga', 'admin_back')]
                ])
            );
        }

        const buttons = bots.map(b => [
            Markup.button.callback(
                `🗑 ${b.username || 'Nomsiz'} (ID: ${b.id})`,
                `admin_delete_bot_${b.id}`
            )
        ]);

        buttons.push([Markup.button.callback('⬅️ Orqaga', 'admin_back')]);

        await ctx.editMessageText(
            `➖ **Ishchi botni o'chirish**\n\nO'chirmoqchi bo'lgan botni tanlang:`,
            {
                parse_mode: 'Markdown',
                ...Markup.inlineKeyboard(buttons)
            }
        );
    });

    // Botni o'chirish tasdiqlash
    bot.action(/admin_delete_bot_(\d+)/, async (ctx) => {
        if (!isAdmin(ctx.from.id)) return ctx.answerCbQuery('❌ Ruxsat yo\'q');
        await ctx.answerCbQuery();

        const botId = parseInt(ctx.match[1]);
        const workerBot = getWorkerBot(botId);

        if (!workerBot) {
            return ctx.editMessageText(
                '❌ Bot topilmadi.',
                Markup.inlineKeyboard([
                    [Markup.button.callback('⬅️ Orqaga', 'admin_back')]
                ])
            );
        }

        await ctx.editMessageText(
            `⚠️ **Tasdiqlash**\n\n` +
            `🤖 Bot: @${workerBot.username || 'Nomsiz'}\n` +
            `🆔 ID: ${workerBot.id}\n\n` +
            `Haqiqatan ham o'chirmoqchimisiz?`,
            {
                parse_mode: 'Markdown',
                ...Markup.inlineKeyboard([
                    [
                        Markup.button.callback('✅ Ha, o\'chirish', `admin_confirm_delete_${botId}`),
                        Markup.button.callback('❌ Yo\'q', 'admin_back')
                    ]
                ])
            }
        );
    });

    bot.action(/admin_confirm_delete_(\d+)/, async (ctx) => {
        if (!isAdmin(ctx.from.id)) return ctx.answerCbQuery('❌ Ruxsat yo\'q');
        await ctx.answerCbQuery();

        const botId = parseInt(ctx.match[1]);

        try {
            removeWorkerBot(botId);
            await ctx.editMessageText(
                `✅ Bot muvaffaqiyatli o'chirildi!`,
                Markup.inlineKeyboard([
                    [Markup.button.callback('⬅️ Orqaga', 'admin_back')]
                ])
            );
        } catch (error) {
            await ctx.editMessageText(
                `❌ Xatolik: ${error.message}`,
                Markup.inlineKeyboard([
                    [Markup.button.callback('⬅️ Orqaga', 'admin_back')]
                ])
            );
        }
    });

    // ======== ISHCHI BOTLAR RO'YXATI ========
    bot.action('admin_list_bots', async (ctx) => {
        if (!isAdmin(ctx.from.id)) return ctx.answerCbQuery('❌ Ruxsat yo\'q');
        await ctx.answerCbQuery();

        const bots = getAllWorkerBots();

        if (bots.length === 0) {
            return ctx.editMessageText(
                '📋 **Ishchi botlar ro\'yxati**\n\n❌ Hozirda ishchi botlar mavjud emas.',
                {
                    parse_mode: 'Markdown',
                    ...Markup.inlineKeyboard([
                        [Markup.button.callback('⬅️ Orqaga', 'admin_back')]
                    ])
                }
            );
        }

        let message = `📋 **Ishchi botlar ro'yxati** (${bots.length} ta)\n\n`;

        bots.forEach((b, index) => {
            message += `${index + 1}. 🤖 @${b.username || 'Nomsiz'}\n`;
            message += `   🆔 ID: ${b.id}\n`;
            message += `   📅 Qo'shilgan: ${formatDate(b.added_at)}\n\n`;
        });

        await ctx.editMessageText(message, {
            parse_mode: 'Markdown',
            ...Markup.inlineKeyboard([
                [Markup.button.callback('⬅️ Orqaga', 'admin_back')]
            ])
        });
    });

    // ======== FOYDALANUVCHILAR SONI ========
    bot.action('admin_user_count', async (ctx) => {
        if (!isAdmin(ctx.from.id)) return ctx.answerCbQuery('❌ Ruxsat yo\'q');
        await ctx.answerCbQuery();

        const count = getUserCount();
        const users = getAllUsers();

        let message = `👥 **Foydalanuvchilar** (${count} ta)\n\n`;

        // Oxirgi 20 foydalanuvchini ko'rsatish
        const recentUsers = users.slice(0, 20);
        recentUsers.forEach((u, index) => {
            message += `${index + 1}. ${u.first_name || 'Nomsiz'}`;
            if (u.username) message += ` (@${u.username})`;
            message += `\n   📅 ${formatDate(u.created_at)}\n`;
        });

        if (users.length > 20) {
            message += `\n... va yana ${users.length - 20} ta foydalanuvchi`;
        }

        await ctx.editMessageText(message, {
            parse_mode: 'Markdown',
            ...Markup.inlineKeyboard([
                [Markup.button.callback('⬅️ Orqaga', 'admin_back')]
            ])
        });
    });

    // ======== BROADCAST ========
    bot.action('admin_broadcast', async (ctx) => {
        if (!isAdmin(ctx.from.id)) return ctx.answerCbQuery('❌ Ruxsat yo\'q');
        await ctx.answerCbQuery();

        ctx.session.step = 'waiting_broadcast_message';

        await ctx.editMessageText(
            `📢 **Broadcast xabar yuborish**\n\n` +
            `Barcha foydalanuvchilarga yuboriladigan xabarni yozing.\n\n` +
            `⚠️ Xabar barcha ${getUserCount()} ta foydalanuvchiga yuboriladi.`,
            {
                parse_mode: 'Markdown',
                ...Markup.inlineKeyboard([
                    [Markup.button.callback('❌ Bekor qilish', 'admin_back')]
                ])
            }
        );
    });

    // ======== STATISTIKA ========
    bot.action('admin_stats', async (ctx) => {
        if (!isAdmin(ctx.from.id)) return ctx.answerCbQuery('❌ Ruxsat yo\'q');
        await ctx.answerCbQuery();

        const userCount = getUserCount();
        const botCount = getWorkerBotCount();
        const channelCount = getChannelCount();
        const assignmentCount = getAssignmentCount();

        const message =
            `📊 **Statistika**\n\n` +
            `👥 Foydalanuvchilar: **${userCount}**\n` +
            `🤖 Ishchi botlar: **${botCount}**\n` +
            `📢 Kanallar: **${channelCount}**\n` +
            `🔗 Qo'shilgan botlar: **${assignmentCount}**\n` +
            `📊 Maksimum limit: **${MAX_BOTS_LIMIT}**\n\n` +
            `📅 Server vaqti: ${new Date().toLocaleString('uz-UZ')}`;

        await ctx.editMessageText(message, {
            parse_mode: 'Markdown',
            ...Markup.inlineKeyboard([
                [Markup.button.callback('🔄 Yangilash', 'admin_stats')],
                [Markup.button.callback('⬅️ Orqaga', 'admin_back')]
            ])
        });
    });

    // ======== LIMITNI O'ZGARTIRISH ========
    bot.action('admin_change_limit', async (ctx) => {
        if (!isAdmin(ctx.from.id)) return ctx.answerCbQuery('❌ Ruxsat yo\'q');
        await ctx.answerCbQuery();

        ctx.session.step = 'waiting_max_limit';

        await ctx.editMessageText(
            `⚙️ **Limitni o'zgartirish**\n\n` +
            `Hozirgi limit: **${MAX_BOTS_LIMIT}**\n\n` +
            `Yangi limitni kiriting (1-100):`,
            {
                parse_mode: 'Markdown',
                ...Markup.inlineKeyboard([
                    [Markup.button.callback('⬅️ Orqaga', 'admin_back')]
                ])
            }
        );
    });

    // ======== TEXT HANDLER FOR ADMIN INPUTS ========
    bot.on('text', async (ctx, next) => {
        if (!isAdmin(ctx.from.id)) return next();
        if (!ctx.session) return next();

        const step = ctx.session.step;

        // Worker bot token qabul qilish
        if (step === 'waiting_worker_bot_token') {
            const token = ctx.message.text.trim();

            // Token formatini tekshirish
            if (!/^\d+:[A-Za-z0-9_-]+$/.test(token)) {
                return ctx.reply(
                    '❌ Noto\'g\'ri token formati.\n\n' +
                    'Token quyidagi formatda bo\'lishi kerak:\n' +
                    '`1234567890:ABCdefGHIjklMNOpqrSTUvwxYZ`',
                    {
                        parse_mode: 'Markdown',
                        ...Markup.inlineKeyboard([
                            [Markup.button.callback('⬅️ Orqaga', 'admin_back')]
                        ])
                    }
                );
            }

            // Token allaqachon mavjudligini tekshirish
            const existing = getWorkerBotByToken(token);
            if (existing) {
                return ctx.reply(
                    '❌ Bu token allaqachon bazada mavjud.',
                    Markup.inlineKeyboard([
                        [Markup.button.callback('⬅️ Orqaga', 'admin_back')]
                    ])
                );
            }

            // Tokenni tekshirish - bot mavjudligini aniqlash
            try {
                const loadingMsg = await ctx.reply('⏳ Bot tekshirilmoqda...');

                const testBot = new Telegraf(token);
                const botInfo = await testBot.telegram.getMe();

                // Bazaga saqlash
                addWorkerBot(token, botInfo.username, botInfo.id);

                ctx.session.step = null;

                await ctx.telegram.editMessageText(
                    ctx.chat.id,
                    loadingMsg.message_id,
                    null,
                    `✅ Ishchi bot muvaffaqiyatli qo'shildi!\n\n` +
                    `🤖 Bot: @${botInfo.username}\n` +
                    `🆔 Bot ID: ${botInfo.id}\n` +
                    `👤 Ismi: ${botInfo.first_name}`,
                    {
                        parse_mode: 'Markdown',
                        ...Markup.inlineKeyboard([
                            [Markup.button.callback('➕ Yana qo\'shish', 'admin_add_bot')],
                            [Markup.button.callback('⬅️ Admin panel', 'admin_back')]
                        ])
                    }
                );
            } catch (error) {
                console.error('Bot token check error:', error.message);
                return ctx.reply(
                    `❌ Token noto'g'ri yoki bot ishlamayapti.\n\n` +
                    `Xatolik: ${error.message}`,
                    Markup.inlineKeyboard([
                        [Markup.button.callback('🔄 Qayta urinish', 'admin_add_bot')],
                        [Markup.button.callback('⬅️ Orqaga', 'admin_back')]
                    ])
                );
            }

            return;
        }

        // Broadcast xabar
        if (step === 'waiting_broadcast_message') {
            const broadcastText = ctx.message.text;
            const users = getAllUsers();

            ctx.session.step = null;

            const statusMsg = await ctx.reply(
                `📢 Broadcast boshlandi...\n\n` +
                `👥 Jami: ${users.length} ta foydalanuvchi`
            );

            let success = 0;
            let failed = 0;

            for (const user of users) {
                try {
                    await ctx.telegram.sendMessage(user.telegram_id, broadcastText, {
                        parse_mode: 'Markdown'
                    });
                    success++;
                } catch (error) {
                    failed++;
                }

                // Rate limiting
                if ((success + failed) % 30 === 0) {
                    await new Promise(resolve => setTimeout(resolve, 1000));
                }
            }

            await ctx.telegram.editMessageText(
                ctx.chat.id,
                statusMsg.message_id,
                null,
                `📢 **Broadcast yakunlandi!**\n\n` +
                `✅ Muvaffaqiyatli: **${success}**\n` +
                `❌ Xatolik: **${failed}**\n` +
                `👥 Jami: **${users.length}**`,
                {
                    parse_mode: 'Markdown',
                    ...Markup.inlineKeyboard([
                        [Markup.button.callback('⬅️ Admin panel', 'admin_back')]
                    ])
                }
            );

            return;
        }

        // Max limit o'zgartirish
        if (step === 'waiting_max_limit') {
            const newLimit = parseInt(ctx.message.text);

            if (isNaN(newLimit) || newLimit < 1 || newLimit > 100) {
                return ctx.reply(
                    '❌ Iltimos, 1 dan 100 gacha son kiriting.',
                    Markup.inlineKeyboard([
                        [Markup.button.callback('⬅️ Orqaga', 'admin_back')]
                    ])
                );
            }

            // Environment variable ni o'zgartirish (runtime uchun)
            process.env.MAX_BOTS_LIMIT = newLimit.toString();

            ctx.session.step = null;

            await ctx.reply(
                `✅ Limit muvaffaqiyatli o'zgartirildi!\n\n` +
                `📊 Yangi limit: **${newLimit} ta**\n\n` +
                `⚠️ Bu o'zgarish faqat bot qayta ishga tushguncha amal qiladi.\n` +
                `Doimiy qilish uchun .env faylini yangilang.`,
                {
                    parse_mode: 'Markdown',
                    ...Markup.inlineKeyboard([
                        [Markup.button.callback('⬅️ Admin panel', 'admin_back')]
                    ])
                }
            );

            return;
        }

        return next();
    });
}

module.exports = { setupAdminHandlers };