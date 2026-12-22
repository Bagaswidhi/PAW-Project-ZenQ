const { isAdminChat } = require('../../config/telegram');
const { sendMessage, escapeHtml } = require('../../services/telegram.service');

const handleStart = async (msg) => {
  const chatId = msg.chat.id;
  const firstName = escapeHtml(msg.from?.first_name || 'Pengguna');
  const adminStatus = isAdminChat(chatId) ? '✅ Admin Terverifikasi' : '👤 Pengunjung';

  const text = [
    `Halo, <b>${firstName}</b>!`,
    'Selamat datang di <b>ZenQ Store Bot</b>.',
    '',
    `Status Akses: <b>${adminStatus}</b>`,
    `Chat ID Anda: <code>${chatId}</code>`,
    '',
    '<b>Perintah yang tersedia:</b>',
    '• /start — Menampilkan pesan awal & panduan bot',
    '• /cari &lt;kata kunci&gt; — Mencari laptop &amp; harga dari katalog',
    '• /produk &lt;id&gt; — Melihat detail spesifikasi laptop berdasarkan ID',
    '• /stok — Laporan stok lengkap &amp; peringatan habis <i>(khusus Admin)</i>'
  ].join('\n');

  await sendMessage(chatId, text);
};

module.exports = { handleStart };