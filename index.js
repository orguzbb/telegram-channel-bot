require('dotenv').config();

const { bot } = require('./src/bot');
const { initDatabase } = require('./src/database');

async function main() {
    try {
        // Ma'lumotlar bazasini ishga tushirish
        initDatabase();
        console.log('✅ Database initialized successfully');

        // Botni ishga tushirish
        await bot.launch();
        console.log('✅ Bot started successfully');

        // Graceful stop
        process.once('SIGINT', () => {
            console.log('🛑 SIGINT received, stopping bot...');
            bot.stop('SIGINT');
        });
        process.once('SIGTERM', () => {
            console.log('🛑 SIGTERM received, stopping bot...');
            bot.stop('SIGTERM');
        });
    } catch (error) {
        console.error('❌ Failed to start bot:', error.message);
        process.exit(1);
    }
}

main();