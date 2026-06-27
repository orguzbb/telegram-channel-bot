require("dotenv").config();

const { initDatabase } = require("./src/database");
const { bot } = require("./src/bot");
const { startServer } = require("./src/server");

async function main() {
  try {
    // 1. Database
    initDatabase();
    console.log("✅ Database tayyor");

    // 2. Server + Webhook
    const PORT = process.env.PORT || 3000;
    const DOMAIN = process.env.WEBHOOK_DOMAIN;

    if (DOMAIN) {
      // Render.com da webhook rejim
      const webhookPath = `/bot${process.env.BOT_TOKEN}`;
      const webhookUrl = `${DOMAIN}${webhookPath}`;

      startServer(bot, PORT, webhookPath);

      await bot.telegram.setWebhook(webhookUrl);
      console.log(`✅ Webhook o'rnatildi: ${webhookUrl}`);
    } else {
      // Lokal - polling rejim
      startServer(bot, PORT, null);
      await bot.launch();
      console.log("✅ Bot polling rejimda ishga tushdi");
    }

    process.once("SIGINT", () => bot.stop("SIGINT"));
    process.once("SIGTERM", () => bot.stop("SIGTERM"));
  } catch (error) {
    console.error("❌ Xatolik:", error.message);
    process.exit(1);
  }
}

main();
