const express = require('express');

function startServer(bot, port, webhookPath) {
    const app = express();

    // Health check - Render buni tekshiradi
    app.get('/', (req, res) => {
        res.json({
            status: 'running',
            bot: 'Telegram Channel Bot',
            time: new Date().toISOString()
        });
    });

    app.get('/health', (req, res) => {
        res.json({ status: 'ok' });
    });

    // Webhook endpoint
    if (webhookPath) {
        app.use(express.json());
        app.post(webhookPath, (req, res) => {
            bot.handleUpdate(req.body, res);
        });
    }

    app.listen(port, () => {
        console.log(`✅ Server ${port}-portda ishga tushdi`);
    });

    return app;
}

module.exports = { startServer };