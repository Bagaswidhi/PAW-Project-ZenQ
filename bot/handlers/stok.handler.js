const ProductModel = require('../../models/productModel');
const { isAdminChat } = require('../../config/telegram');
const formatRupiah = require('../../utils/formatRupiah');
const {
  sendMessage,
  escapeHtml,
  getStockBadge,
  formatProductSummary
} = require('../../services/telegram.service');

// Helper untuk memecah pesan panjang agar tidak melebihi batas 4096 karakter Telegram
const sendChunkedLines = async (chatId, header, lines) => {
  let buffer = header;
  for (const line of lines) {
    if ((buffer + '\n' + line).length > 3800) {
      await sendMessage(chatId, buffer);
      buffer = line;
    } else {
      buffer += '\n' + line;
    }
  }
  if (buffer.trim().length > 0) {
    await sendMessage(chatId, buffer);
  }
};

// Command administratif: /stok (khusus Admin)
const handleStok = async (msg) => {
  const chatId = msg.chat.id;

  if (!isAdminChat(chatId)) {
    await sendMessage(
      chatId,
      '⛔ <b>Akses ditolak.</b>\nPerintah /stok hanya dapat digunakan oleh Admin ZenQ Store.'
    );
    return;
  }

  try {
    const products = await ProductModel.getAll();
    if (products.length === 0) {
      await sendMessage(chatId, '📦 Belum ada data produk di database ZenQ Store.');
      return;
    }

    const totalUnit = products.reduce((sum, p) => sum + Number(p.stok || 0), 0);
    const outOfStock = products.filter((p) => Number(p.stok) <= 0).length;
    const lowStock = products.filter((p) => Number(p.stok) > 0 && Number(p.stok) <= 2).length;

    const header = [
      '<b>LAPORAN STOK ZENQ STORE</b>',
      `Total Model: <b>${products.length}</b> | Total Unit: <b>${totalUnit}</b>`,
      `Habis: <b>${outOfStock}</b> | Menipis (&le;2): <b>${lowStock}</b>`,
      '─────────────────────'
    ].join('\n');

    const lines = products.map((p) =>
      `#${p.id} <b>${escapeHtml(p.nama)}</b>\n   ${formatRupiah(p.harga)} • ${getStockBadge(p.stok)}`
    );

    await sendChunkedLines(chatId, header, lines);
  } catch (error) {
    console.error('[TELEGRAM] Error /stok:', error.message);
    await sendMessage(chatId, '⚠️ Gagal mengambil data stok dari database.');
  }
};

// Command katalog: /cari <kata kunci>
const handleCari = async (msg, match) => {
  const chatId = msg.chat.id;
  const keyword = (match && match[1] ? match[1] : '').trim();

  if (!keyword) {
    await sendMessage(chatId, 'ℹ️ Format: <code>/cari &lt;nama/kategori/prosesor&gt;</code>\nContoh: <code>/cari lenovo</code>');
    return;
  }

  try {
    const products = await ProductModel.getAll({ search: keyword });
    if (products.length === 0) {
      await sendMessage(chatId, `🔍 Produk dengan kata kunci "<b>${escapeHtml(keyword)}</b>" tidak ditemukan.`);
      return;
    }

    const header = `<b>HASIL PENCARIAN: "${escapeHtml(keyword)}"</b> (${products.length} produk)\n─────────────────────`;
    const lines = products.slice(0, 10).map((p) => formatProductSummary(p) + '\n');
    await sendChunkedLines(chatId, header, lines);
  } catch (error) {
    console.error('[TELEGRAM] Error /cari:', error.message);
    await sendMessage(chatId, '⚠️ Gagal mencari produk di database.');
  }
};

// Command detail: /produk <id>
const handleProdukDetail = async (msg, match) => {
  const chatId = msg.chat.id;
  const rawId = (match && match[1] ? match[1] : '').trim();
  const id = Number(rawId);

  if (!rawId || !Number.isInteger(id) || id <= 0) {
    await sendMessage(chatId, 'ℹ️ Format: <code>/produk &lt;id&gt;</code>\nContoh: <code>/produk 1</code>');
    return;
  }

  try {
    const product = await ProductModel.getById(id);
    if (!product) {
      await sendMessage(chatId, `❌ Produk dengan ID <b>#${id}</b> tidak ditemukan.`);
      return;
    }

    const detail = [
      '<b>DETAIL PRODUK ZENQ STORE</b>',
      '',
      formatProductSummary(product),
      `Rating: ${escapeHtml(product.rating ?? '-')} | Terjual: ${escapeHtml(product.terjual ?? 0)}`,
      '',
      `Deskripsi:\n${escapeHtml(product.deskripsi || '-')}`
    ].join('\n');

    await sendMessage(chatId, detail);
  } catch (error) {
    console.error('[TELEGRAM] Error /produk:', error.message);
    await sendMessage(chatId, '⚠️ Gagal mengambil detail produk dari database.');
  }
};

module.exports = { handleStok, handleCari, handleProdukDetail };