const TelegramBot = require('node-telegram-bot-api');

const getTelegramToken = () => (process.env.TELEGRAM_BOT_TOKEN || '').trim();
const getAdminChatId = () => (process.env.TELEGRAM_CHAT_ID || '').trim();

const isTelegramConfigured = () => Boolean(getTelegramToken() && getAdminChatId());

const isAdminChat = (chatId) => {
  const adminId = getAdminChatId();
  return Boolean(adminId) && String(chatId) === String(adminId);
};

let botInstance = null;

// Polling selalu dimatikan di sini; hanya bot/bot.js yang memanggil startPolling()
const getTelegramBot = () => {
  const token = getTelegramToken();
  if (!token) return null;

  if (!botInstance) {
    botInstance = new TelegramBot(token, { polling: false });
  }
  return botInstance;
};

module.exports = {
  getTelegramToken,
  getAdminChatId,
  isTelegramConfigured,
  isAdminChat,
  getTelegramBot
};