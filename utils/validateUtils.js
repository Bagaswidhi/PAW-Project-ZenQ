/**
 * Membersihkan objek body request dengan memangkas spasi pada string
 * serta menghapus field bernilai string kosong, `null`, atau `undefined`.
 * @param {Object<string, any>} [body={}] - Data body mentah dari request HTTP.
 * @returns {Object<string, any>} Objek data yang telah dibersihkan.
 */
const cleanBody = (body = {}) => {
  const out = {};
  for (const [key, value] of Object.entries(body)) {
    if (typeof value === 'string') {
      const trimmed = value.trim();
      if (trimmed !== '') out[key] = trimmed;
    } else if (value !== undefined && value !== null) {
      out[key] = value;
    }
  }
  return out;
};

const isBlank = (v) => v === undefined || v === null || String(v).trim() === '';
const isNumericInput = (value) =>
  typeof value === 'number' || (typeof value === 'string' && value.trim() !== '');

const TEXT_LIMITS = {
  nama: 150,
  kategori: 50,
  prosesor: 100,
  ram: 20,
  storage: 50
};

const MAX_PRICE = 9999999999.99;
const MAX_INTEGER = 2147483647;

/**
 * Memvalidasi data produk terhadap aturan field wajib, batas panjang teks, dan rentang numerik.
 * @param {Object<string, any>} data - Data produk yang sudah dibersihkan.
 * @returns {string[]} Daftar pesan error validasi (array kosong jika data valid).
 */
const validateProduct = (data) => {
  const errors = [];

  ['nama', 'kategori', 'prosesor', 'ram', 'storage'].forEach((f) => {
    const value = data[f];
    if (typeof value !== 'string' || isBlank(value)) {
      errors.push(`Field ${f} wajib diisi sebagai teks`);
    } else if (value.length > TEXT_LIMITS[f]) {
      errors.push(`Field ${f} maksimal ${TEXT_LIMITS[f]} karakter`);
    }
  });

  const price = isNumericInput(data.harga) ? Number(data.harga) : NaN;
  if (!Number.isFinite(price) || price < 0 || price > MAX_PRICE) {
    errors.push(`Harga wajib berupa angka antara 0 sampai ${MAX_PRICE}`);
  }

  // stok = 0 adalah nilai valid (stok habis)
  const stock = isNumericInput(data.stok) ? Number(data.stok) : NaN;
  if (!Number.isInteger(stock) || stock < 0 || stock > MAX_INTEGER) {
    errors.push(`Stok wajib berupa bilangan bulat antara 0 sampai ${MAX_INTEGER}`);
  }

  const rating = isNumericInput(data.rating) ? Number(data.rating) : NaN;
  if (!isBlank(data.rating) && (!Number.isFinite(rating) || rating < 0 || rating > 5)) {
    errors.push('Rating harus antara 0 sampai 5');
  }

  const sold = isNumericInput(data.terjual) ? Number(data.terjual) : NaN;
  if (!isBlank(data.terjual) && (!Number.isInteger(sold) || sold < 0 || sold > MAX_INTEGER)) {
    errors.push(`Terjual harus bilangan bulat antara 0 sampai ${MAX_INTEGER}`);
  }

  if (!isBlank(data.deskripsi) && typeof data.deskripsi !== 'string') {
    errors.push('Deskripsi harus berupa teks');
  }

  return errors;
};

module.exports = { cleanBody, validateProduct };
