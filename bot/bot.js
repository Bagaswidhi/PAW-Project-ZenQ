const { getTelegramBot, getTelegramToken } = require('../config/telegram');
const { handleStart } = require('./handlers/start.handler');
const { handleStok, handleCari, handleProdukDetail } = require('./handlers/stok.handler');

let pollingStarted = false;

const initTelegramBot = () => {
  if (pollingStarted) return;

  const token = getTelegramToken();
  const bot = getTelegramBot();

  if (!token || !bot) {
    console.warn('[TELEGRAM] TELEGRAM_BOT_TOKEN belum diisi — bot Telegram nonaktif.');
    return;
  }

  // Registrasi command handlers
  bot.onText(/^\/(?:start|help)(?:@\w+)?$/, handleStart);
  bot.onText(/^\/stok(?:@\w+)?$/, handleStok);
  bot.onText(/^\/cari(?:@\w+)?(?:\s+(.*))?$/, handleCari);
  bot.onText(/^\/produk(?:@\w+)?(?:\s+(.*))?$/, handleProdukDetail);

  bot.on('polling_error', (err) => {
    const msg = err && err.message ? err.message : String(err);
    if (msg.includes('409 Conflict')) {
      console.error('[TELEGRAM] 409 Conflict: Ada lebih dari satu proses polling aktif untuk token ini!');
    } else {
      console.error('[TELEGRAM] Polling error:', msg);
    }
  });

  bot.startPolling();
  pollingStarted = true;
  console.log('🤖 Telegram Bot aktif (Long Polling)');
};

const stopTelegramBot = async () => {
  const bot = getTelegramBot();
  if (bot && pollingStarted) {
    await bot.stopPolling();
    pollingStarted = false;
  }
};

module.exports = { initTelegramBot, stopTelegramBot };