require("dotenv").config();

const { initDatabase } = require("./src/database");
const { bot } = require("./src/bot");
const { startServer } = require("./src/server");

async function main() {
  try {
    // 1. Database (async)
    await initDatabase();

    // 2. Server va Webhook
    const PORT = process.env.PORT || 3000;
    const DOMAIN = process.env.WEBHOOK_DOMAIN;

    if (DOMAIN) {
      // Render.com - Webhook rejim
      const webhookPath = `/bot${process.env.BOT_TOKEN}`;
      const webhookUrl = `${DOMAIN}${webhookPath}`;

      startServer(bot, PORT, webhookPath);

      // Eski webhook ni o'chirish kerak bo'lishi mumkin
      await bot.telegram.deleteWebhook();
      await new Promise((r) => setTimeout(r, 1000));
      await bot.telegram.setWebhook(webhookUrl);

      console.log(`✅ Webhook: ${webhookUrl}`);
    } else {
      // Lokal - Polling rejim
      await bot.telegram.deleteWebhook();
      startServer(bot, PORT, null);
      await bot.launch();
      console.log("✅ Bot polling rejimda ishga tushdi");
    }

    process.once("SIGINT", () => bot.stop("SIGINT"));
    process.once("SIGTERM", () => bot.stop("SIGTERM"));
  } catch (error) {
    console.error("❌ Ishga tushishda xatolik:", error.message);
    process.exit(1);
  }
}

main();
