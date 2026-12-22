const { getTelegramBot, getAdminChatId, isTelegramConfigured } = require('../config/telegram');
const formatRupiah = require('../utils/formatRupiah');

const escapeHtml = (value) => {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
};

const getTimestampWIB = () => {
  return new Date().toLocaleString('id-ID', {
    timeZone: 'Asia/Jakarta',
    dateStyle: 'medium',
    timeStyle: 'short'
  }) + ' WIB';
};

const getStockBadge = (stok) => {
  const qty = Number(stok);
  if (qty <= 0) return '🔴 HABIS (0)';
  if (qty <= 2) return `🟡 Menipis (${qty})`;
  return `🟢 Tersedia (${qty})`;
};

// Formatter DRY yang digunakan ulang oleh notifikasi & command bot
const formatProductSummary = (p) => {
  return [
    `<b>${escapeHtml(p.nama)}</b> (ID: #${escapeHtml(p.id)})`,
    `Kategori: ${escapeHtml(p.kategori)}`,
    `Spek: ${escapeHtml(p.prosesor)} | RAM ${escapeHtml(p.ram)} | ${escapeHtml(p.storage)}`,
    `Harga: <b>${formatRupiah(p.harga)}</b>`,
    `Stok: ${getStockBadge(p.stok)}`
  ].join('\n');
};

const sendMessage = async (chatId, text, options = {}) => {
  const bot = getTelegramBot();
  if (!bot || !chatId) return false;

  try {
    await bot.sendMessage(chatId, text, {
      parse_mode: 'HTML',
      disable_web_page_preview: true,
      ...options
    });
    return true;
  } catch (error) {
    console.error('[TELEGRAM] Gagal mengirim pesan:', error.message);
    return false;
  }
};

const sendAdminNotification = async (text) => {
  if (!isTelegramConfigured()) {
    return false;
  }
  return sendMessage(getAdminChatId(), text);
};

const notifyProductCreated = async (product, source = 'Web Admin') => {
  if (!product) return false;
  const message = [
    '<b>PRODUK BARU DITAMBAHKAN</b>',
    '',
    formatProductSummary(product),
    '',
    `Sumber: ${escapeHtml(source)}`,
    `Waktu: ${getTimestampWIB()}`,
    'Status: Berhasil disimpan ke database'
  ].join('\n');

  return sendAdminNotification(message);
};

const notifyProductUpdated = async (product, previousProduct = null, source = 'Web Admin') => {
  if (!product) return false;

  const changes = [];
  if (previousProduct) {
    if (Number(previousProduct.harga) !== Number(product.harga)) {
      changes.push(`Harga: ${formatRupiah(previousProduct.harga)} → <b>${formatRupiah(product.harga)}</b>`);
    }
    if (Number(previousProduct.stok) !== Number(product.stok)) {
      changes.push(`Stok: ${previousProduct.stok} → <b>${product.stok}</b>`);
    }
    if (previousProduct.nama !== product.nama) {
      changes.push(`Nama: ${escapeHtml(previousProduct.nama)} → <b>${escapeHtml(product.nama)}</b>`);
    }
  }

  const lines = [
    '<b>DATA PRODUK DIPERBARUI</b>',
    '',
    formatProductSummary(product)
  ];

  if (changes.length > 0) {
    lines.push('', '<b>Perubahan Utama:</b>', ...changes.map((c) => `• ${c}`));
  }

  if (Number(product.stok) === 0) {
    lines.push('', '⚠️ <b>Peringatan:</b> Stok produk ini habis.');
  } else if (Number(product.stok) <= 2) {
    lines.push('', '⚠️ <b>Peringatan:</b> Stok produk menipis, segera lakukan restock.');
  }

  lines.push('', `Sumber: ${escapeHtml(source)}`, `Waktu: ${getTimestampWIB()}`, 'Status: Berhasil diperbarui');
  return sendAdminNotification(lines.join('\n'));
};

const notifyProductDeleted = async (product, source = 'Web Admin') => {
  if (!product) return false;
  const message = [
    '<b>PRODUK DIHAPUS</b>',
    '',
    `Nama: <b>${escapeHtml(product.nama)}</b> (ID: #${escapeHtml(product.id)})`,
    `Kategori: ${escapeHtml(product.kategori)}`,
    `Harga terakhir: ${formatRupiah(product.harga)}`,
    `Stok terakhir: ${escapeHtml(product.stok)}`,
    '',
    `Sumber: ${escapeHtml(source)}`,
    `Waktu: ${getTimestampWIB()}`,
    'Status: Berhasil dihapus dari database'
  ].join('\n');

  return sendAdminNotification(message);
};

module.exports = {
  escapeHtml,
  getStockBadge,
  formatProductSummary,
  sendMessage,
  sendAdminNotification,
  notifyProductCreated,
  notifyProductUpdated,
  notifyProductDeleted
};