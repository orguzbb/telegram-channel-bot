const { Markup } = require("telegraf");
const { extractChannelUsername, MAX_BOTS_LIMIT } = require("../utils/helpers");

function setupChannelHandlers(bot) {
  // Kanal username ni qabul qilish
  bot.on("text", async (ctx, next) => {
    // Admin komandalarini o'tkazib yuborish
    if (ctx.message.text.startsWith("/")) {
      return next();
    }

    if (!ctx.session) {
      ctx.session = {};
    }

    const step = ctx.session.step;

    // ======= STEP: Kanal yuborish =======
    if (step === "waiting_channel") {
      const input = ctx.message.text;
      const channelUsername = extractChannelUsername(input);

      if (!channelUsername) {
        return ctx.reply(
          "❌ Noto'g'ri format. Iltimos, kanal username yoki havolasini to'g'ri yuboring.\n\n" +
            "📝 Misollar:\n" +
            "• `@channel_username`\n" +
            "• `https://t.me/channel_username`",
          { parse_mode: "Markdown" },
        );
      }

      // Kanalda bot admin ekanligini tekshirish
      try {
        const chat = await ctx.telegram.getChat(channelUsername);

        if (chat.type !== "channel") {
          return ctx.reply(
            "❌ Bu kanal emas. Iltimos, kanal username kiriting.",
          );
        }

        // Bot admin ekanligini tekshirish
        const botInfo = await ctx.telegram.getMe();
        const botMember = await ctx.telegram.getChatMember(
          channelUsername,
          botInfo.id,
        );

        if (
          botMember.status !== "administrator" &&
          botMember.status !== "creator"
        ) {
          return ctx.reply(
            "❌ Bot kanalingizda administrator emas.\n\n" +
              "Iltimos, avval botni kanalga administrator qilib qo'shing va qayta urinib ko'ring.",
            Markup.inlineKeyboard([
              [Markup.button.callback("🔄 Qayta tekshirish", "action_start")],
            ]),
          );
        }

        // Muvaffaqiyatli
        ctx.session.channel = {
          id: chat.id,
          username: channelUsername,
          title: chat.title,
        };
        ctx.session.step = "waiting_bot_count";

        await ctx.reply(
          `✅ Kanal topildi: **${chat.title}** (${channelUsername})\n\n` +
            `Bot administrator sifatida tasdiqlandi! ✅\n\n` +
            `Nechta bot qo'shmoqchisiz?\n\n` +
            `📌 Minimum: **1 ta**\n` +
            `📌 Maksimum: **${MAX_BOTS_LIMIT} ta**\n\n` +
            `Son kiriting (1-${MAX_BOTS_LIMIT}):`,
          { parse_mode: "Markdown" },
        );
      } catch (error) {
        console.error("Channel check error:", error.message);

        if (error.message.includes("chat not found")) {
          return ctx.reply(
            "❌ Kanal topilmadi. Username to'g'ri ekanligini tekshiring.",
          );
        }

        if (
          error.message.includes("bot is not a member") ||
          error.message.includes("member list is inaccessible") ||
          error.message.includes("bot was kicked")
        ) {
          return ctx.reply(
            "❌ Bot bu kanalning a'zosi emas.\n\n" +
              "Iltimos, avval botni kanalga administrator qilib qo'shing.",
            Markup.inlineKeyboard([
              [Markup.button.callback("🔄 Qayta tekshirish", "action_start")],
            ]),
          );
        }

        return ctx.reply(
          "❌ Kanalni tekshirishda xatolik yuz berdi. Qayta urinib ko'ring.\n\n" +
            `Xatolik: ${error.message}`,
        );
      }

      return;
    }

    // ======= STEP: Bot soni kiritish =======
    if (step === "waiting_bot_count") {
      const count = parseInt(ctx.message.text);

      if (isNaN(count) || count < 1 || count > MAX_BOTS_LIMIT) {
        return ctx.reply(
          `❌ Iltimos, 1 dan ${MAX_BOTS_LIMIT} gacha bo'lgan son kiriting.`,
        );
      }

      ctx.session.botCount = count;
      ctx.session.step = "confirm_add";

      const channel = ctx.session.channel;

      await ctx.reply(
        `📋 **Buyurtma ma'lumotlari:**\n\n` +
          `📢 Kanal: **${channel.title}** (${channel.username})\n` +
          `🤖 Botlar soni: **${count} ta**\n\n` +
          `Tasdiqlaysizmi?`,
        {
          parse_mode: "Markdown",
          ...Markup.inlineKeyboard([
            [
              Markup.button.callback("✅ Tasdiqlash", "confirm_add_bots"),
              Markup.button.callback("❌ Bekor qilish", "cancel_add_bots"),
            ],
          ]),
        },
      );

      return;
    }

    // ======= ADMIN BOT TOKEN QABUL QILISH =======
    if (step === "waiting_worker_bot_token") {
      return next();
    }

    // ======= ADMIN BROADCAST =======
    if (step === "waiting_broadcast_message") {
      return next();
    }

    // ======= ADMIN MAX LIMIT =======
    if (step === "waiting_max_limit") {
      return next();
    }

    return next();
  });

  // Bekor qilish
  bot.action("cancel_add_bots", async (ctx) => {
    try {
      await ctx.answerCbQuery();
      ctx.session = {};
      await ctx.editMessageText(
        "❌ Buyurtma bekor qilindi.\n\n" +
          "Qayta boshlash uchun /start buyrug'ini yuboring.",
      );
    } catch (error) {
      console.error("Cancel error:", error.message);
    }
  });
}

module.exports = { setupChannelHandlers };
