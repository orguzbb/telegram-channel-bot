const { Markup, Telegraf } = require('telegraf');
const {
    addWorkerBot, removeWorkerBot, getWorkerBot, getWorkerBotByToken,
    getAllWorkerBots, getWorkerBotCount, getUserCount, getAllUsers,
    getChannelCount, getAssignmentCount
} = require('../database');
const { isAdmin, formatDate, getMaxLimit, ADMIN_ID } = require('../utils/helpers');

function setupAdminHandlers(bot) {

    // ===== ADMIN PANEL =====
    bot.command('admin', async (ctx) => {
        if (!isAdmin(ctx.from.id)) return;
        await showAdminPanel(ctx, false);
    });

    async function showAdminPanel(ctx, edit) {
        const msg =
            `🔐 **Admin Panel**\n\n` +
            `👥 Foydalanuvchilar: **${getUserCount()}**\n` +
            `🤖 Ishchi botlar: **${getWorkerBotCount()}**\n` +
            `📊 Maksimum limit: **${getMaxLimit()}**\n\n` +
            `Tanlang:`;

        const kb = Markup.inlineKeyboard([
            [Markup.button.callback('➕ Bot qo\'shish', 'adm_add')],
            [Markup.button.callback('➖ Bot o\'chirish', 'adm_remove')],
            [Markup.button.callback('📋 Botlar ro\'yxati', 'adm_list')],
            [Markup.button.callback('👥 Foydalanuvchilar', 'adm_users')],
            [Markup.button.callback('📢 Broadcast', 'adm_broadcast')],
            [Markup.button.callback('📊 Statistika', 'adm_stats')],
            [Markup.button.callback('⚙️ Limit o\'zgartirish', 'adm_limit')]
        ]);

        if (edit) {
            await ctx.editMessageText(msg, { parse_mode: 'Markdown', ...kb });
        } else {
            await ctx.reply(msg, { parse_mode: 'Markdown', ...kb });
        }
    }

    // ===== ORQAGA =====
    bot.action('adm_back', async (ctx) => {
        if (!isAdmin(ctx.from.id)) return ctx.answerCbQuery('❌');
        await ctx.answerCbQuery();
        ctx.session.step = null;
        await showAdminPanel(ctx, true);
    });

    // ===== BOT QO'SHISH =====
    bot.action('adm_add', async (ctx) => {
        if (!isAdmin(ctx.from.id)) return ctx.answerCbQuery('❌');
        await ctx.answerCbQuery();
        ctx.session.step = 'waiting_worker_bot_token';

        await ctx.editMessageText(
            `➕ **Ishchi bot qo'shish**\n\n` +
            `Bot tokenini yuboring.\n\n` +
            `Misol: \`1234567890:ABCdefGHIjklMNO\``,
            {
                parse_mode: 'Markdown',
                ...Markup.inlineKeyboard([[Markup.button.callback('⬅️ Orqaga', 'adm_back')]])
            }
        );
    });

    // ===== BOT O'CHIRISH =====
    bot.action('adm_remove', async (ctx) => {
        if (!isAdmin(ctx.from.id)) return ctx.answerCbQuery('❌');
        await ctx.answerCbQuery();

        const bots = getAllWorkerBots();
        if (bots.length === 0) {
            return ctx.editMessageText('❌ Ishchi botlar yo\'q.', {
                ...Markup.inlineKeyboard([[Markup.button.callback('⬅️ Orqaga', 'adm_back')]])
            });
        }

        const buttons = bots.map(b => [
            Markup.button.callback(`🗑 @${b.username || 'nomsiz'} (ID:${b.id})`, `adm_del_${b.id}`)
        ]);
        buttons.push([Markup.button.callback('⬅️ Orqaga', 'adm_back')]);

        await ctx.editMessageText('➖ O\'chirish uchun botni tanlang:', {
            ...Markup.inlineKeyboard(buttons)
        });
    });

    bot.action(/adm_del_(\d+)/, async (ctx) => {
        if (!isAdmin(ctx.from.id)) return ctx.answerCbQuery('❌');
        await ctx.answerCbQuery();

        const botId = parseInt(ctx.match[1]);
        const wb = getWorkerBot(botId);
        if (!wb) {
            return ctx.editMessageText('❌ Bot topilmadi.', {
                ...Markup.inlineKeyboard([[Markup.button.callback('⬅️ Orqaga', 'adm_back')]])
            });
        }

        await ctx.editMessageText(
            `⚠️ O'chirilsinmi?\n\n🤖 @${wb.username || 'nomsiz'}\n🆔 ID: ${wb.id}`,
            {
                ...Markup.inlineKeyboard([
                    [
                        Markup.button.callback('✅ Ha', `adm_cdel_${botId}`),
                        Markup.button.callback('❌ Yo\'q', 'adm_back')
                    ]
                ])
            }
        );
    });

    bot.action(/adm_cdel_(\d+)/, async (ctx) => {
        if (!isAdmin(ctx.from.id)) return ctx.answerCbQuery('❌');
        await ctx.answerCbQuery();

        try {
            removeWorkerBot(parseInt(ctx.match[1]));
            await ctx.editMessageText('✅ Bot o\'chirildi!', {
                ...Markup.inlineKeyboard([[Markup.button.callback('⬅️ Orqaga', 'adm_back')]])
            });
        } catch (e) {
            await ctx.editMessageText(`❌ Xatolik: ${e.message}`, {
                ...Markup.inlineKeyboard([[Markup.button.callback('⬅️ Orqaga', 'adm_back')]])
            });
        }
    });

    // ===== BOTLAR RO'YXATI =====
    bot.action('adm_list', async (ctx) => {
        if (!isAdmin(ctx.from.id)) return ctx.answerCbQuery('❌');
        await ctx.answerCbQuery();

        const bots = getAllWorkerBots();
        if (bots.length === 0) {
            return ctx.editMessageText('📋 Ishchi botlar yo\'q.', {
                ...Markup.inlineKeyboard([[Markup.button.callback('⬅️ Orqaga', 'adm_back')]])
            });
        }

        let msg = `📋 **Ishchi botlar** (${bots.length} ta)\n\n`;
        bots.forEach((b, i) => {
            msg += `${i + 1}. 🤖 @${b.username || 'nomsiz'}\n`;
            msg += `   🆔 ID: ${b.id} | Bot ID: ${b.bot_id}\n`;
            msg += `   📅 ${formatDate(b.added_at)}\n\n`;
        });

        await ctx.editMessageText(msg, {
            parse_mode: 'Markdown',
            ...Markup.inlineKeyboard([[Markup.button.callback('⬅️ Orqaga', 'adm_back')]])
        });
    });

    // ===== FOYDALANUVCHILAR =====
    bot.action('adm_users', async (ctx) => {
        if (!isAdmin(ctx.from.id)) return ctx.answerCbQuery('❌');
        await ctx.answerCbQuery();

        const users = getAllUsers();
        let msg = `👥 **Foydalanuvchilar** (${users.length} ta)\n\n`;

        users.slice(0, 20).forEach((u, i) => {
            msg += `${i + 1}. ${u.first_name || 'Nomsiz'}`;
            if (u.username) msg += ` (@${u.username})`;
            msg += `\n   📅 ${formatDate(u.created_at)}\n`;
        });

        if (users.length > 20) msg += `\n... va yana ${users.length - 20} ta`;

        await ctx.editMessageText(msg, {
            parse_mode: 'Markdown',
            ...Markup.inlineKeyboard([[Markup.button.callback('⬅️ Orqaga', 'adm_back')]])
        });
    });

    // ===== BROADCAST =====
    bot.action('adm_broadcast', async (ctx) => {
        if (!isAdmin(ctx.from.id)) return ctx.answerCbQuery('❌');
        await ctx.answerCbQuery();
        ctx.session.step = 'waiting_broadcast_message';

        await ctx.editMessageText(
            `📢 **Broadcast**\n\nBarcha ${getUserCount()} foydalanuvchiga yuboriladigan xabarni yozing:`,
            {
                parse_mode: 'Markdown',
                ...Markup.inlineKeyboard([[Markup.button.callback('❌ Bekor', 'adm_back')]])
            }
        );
    });

    // ===== STATISTIKA =====
    bot.action('adm_stats', async (ctx) => {
        if (!isAdmin(ctx.from.id)) return ctx.answerCbQuery('❌');
        await ctx.answerCbQuery();

        const msg =
            `📊 **Statistika**\n\n` +
            `👥 Foydalanuvchilar: **${getUserCount()}**\n` +
            `🤖 Ishchi botlar: **${getWorkerBotCount()}**\n` +
            `📢 Kanallar: **${getChannelCount()}**\n` +
            `🔗 Qo'shilgan botlar: **${getAssignmentCount()}**\n` +
            `📊 Limit: **${getMaxLimit()}**\n\n` +
            `📅 ${new Date().toLocaleString('uz-UZ')}`;

        await ctx.editMessageText(msg, {
            parse_mode: 'Markdown',
            ...Markup.inlineKeyboard([
                [Markup.button.callback('🔄 Yangilash', 'adm_stats')],
                [Markup.button.callback('⬅️ Orqaga', 'adm_back')]
            ])
        });
    });

    // ===== LIMIT O'ZGARTIRISH =====
    bot.action('adm_limit', async (ctx) => {
        if (!isAdmin(ctx.from.id)) return ctx.answerCbQuery('❌');
        await ctx.answerCbQuery();
        ctx.session.step = 'waiting_max_limit';

        await ctx.editMessageText(
            `⚙️ **Limit o'zgartirish**\n\nHozirgi: **${getMaxLimit()}**\n\nYangi limitni kiriting (1-100):`,
            {
                parse_mode: 'Markdown',
                ...Markup.inlineKeyboard([[Markup.button.callback('⬅️ Orqaga', 'adm_back')]])
            }
        );
    });

    // ===== ADMIN TEXT HANDLER =====
    bot.on('text', async (ctx, next) => {
        if (!isAdmin(ctx.from.id)) return next();
        if (!ctx.session) return next();
        if (ctx.message.text.startsWith('/')) return next();

        const step = ctx.session.step;

        // --- TOKEN ---
        if (step === 'waiting_worker_bot_token') {
            const token = ctx.message.text.trim();

            if (!/^\d+:[A-Za-z0-9_-]+$/.test(token)) {
                return ctx.reply(
                    '❌ Noto\'g\'ri format.\n\nMisol: `1234567890:ABCdef`',
                    {
                        parse_mode: 'Markdown',
                        ...Markup.inlineKeyboard([[Markup.button.callback('⬅️ Orqaga', 'adm_back')]])
                    }
                );
            }

            if (getWorkerBotByToken(token)) {
                return ctx.reply('❌ Bu token allaqachon mavjud.', {
                    ...Markup.inlineKeyboard([[Markup.button.callback('⬅️ Orqaga', 'adm_back')]])
                });
            }

            try {
                const loadMsg = await ctx.reply('⏳ Tekshirilmoqda...');
                const testBot = new Telegraf(token);
                const info = await testBot.telegram.getMe();

                addWorkerBot(token, info.username, info.id);
                ctx.session.step = null;

                await ctx.telegram.editMessageText(
                    ctx.chat.id, loadMsg.message_id, null,
                    `✅ Bot qo'shildi!\n\n🤖 @${info.username}\n🆔 ${info.id}\n👤 ${info.first_name}`,
                    {
                        ...Markup.inlineKeyboard([
                            [Markup.button.callback('➕ Yana qo\'shish', 'adm_add')],
                            [Markup.button.callback('⬅️ Admin panel', 'adm_back')]
                        ])
                    }
                );
            } catch (e) {
                return ctx.reply(`❌ Token ishlamayapti.\n\n${e.message}`, {
                    ...Markup.inlineKeyboard([
                        [Markup.button.callback('🔄 Qayta', 'adm_add')],
                        [Markup.button.callback('⬅️ Orqaga', 'adm_back')]
                    ])
                });
            }
            return;
        }

        // --- BROADCAST ---
        if (step === 'waiting_broadcast_message') {
            const text = ctx.message.text;
            const users = getAllUsers();
            ctx.session.step = null;

            const statusMsg = await ctx.reply(`📢 Yuborilmoqda... (0/${users.length})`);

            let ok = 0, fail = 0;

            for (const user of users) {
                try {
                    await ctx.telegram.sendMessage(user.telegram_id, text, {
                        parse_mode: 'Markdown'
                    });
                    ok++;
                } catch (e) {
                    fail++;
                }

                if ((ok + fail) % 25 === 0) {
                    await new Promise(r => setTimeout(r, 1000));
                    try {
                        await ctx.telegram.editMessageText(
                            ctx.chat.id, statusMsg.message_id, null,
                            `📢 Yuborilmoqda... (${ok + fail}/${users.length})`
                        );
                    } catch (e) {}
                }
            }

            await ctx.telegram.editMessageText(
                ctx.chat.id, statusMsg.message_id, null,
                `📢 **Broadcast yakunlandi!**\n\n✅ ${ok}\n❌ ${fail}\n👥 Jami: ${users.length}`,
                {
                    parse_mode: 'Markdown',
                    ...Markup.inlineKeyboard([[Markup.button.callback('⬅️ Admin panel', 'adm_back')]])
                }
            );
            return;
        }

        // --- LIMIT ---
        if (step === 'waiting_max_limit') {
            const num = parseInt(ctx.message.text);

            if (isNaN(num) || num < 1 || num > 100) {
                return ctx.reply('❌ 1-100 orasida son kiriting.', {
                    ...Markup.inlineKeyboard([[Markup.button.callback('⬅️ Orqaga', 'adm_back')]])
                });
            }

            process.env.MAX_BOTS_LIMIT = num.toString();
            ctx.session.step = null;

            await ctx.reply(
                `✅ Limit o'zgartirildi!\n\n📊 Yangi limit: **${num} ta**`,
                {
                    parse_mode: 'Markdown',
                    ...Markup.inlineKeyboard([[Markup.button.callback('⬅️ Admin panel', 'adm_back')]])
                }
            );
            return;
        }

        return next();
    });
}

module.exports = { setupAdminHandlers };