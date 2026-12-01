const { cleanBody, validateProduct } = require('../../../utils/validateProducts');
const { newProduct } = require('../../fixtures/products');

describe('utils/validateProducts - cleanBody', () => {
  it('menghapus spasi di awal/akhir string', () => {
    expect(cleanBody({ nama: '  Asus  ' })).toEqual({ nama: 'Asus' });
  });

  it('membuang field string kosong, null, dan undefined', () => {
    const result = cleanBody({ nama: '   ', ram: null, stok: undefined, harga: 5000 });
    expect(result).toEqual({ harga: 5000 });
  });

  it('mengembalikan objek kosong jika body tidak dikirim', () => {
    expect(cleanBody()).toEqual({});
  });
});

describe('utils/validateProducts - validateProduct', () => {
  it('data lengkap & benar dianggap valid (tidak ada error)', () => {
    expect(validateProduct(newProduct)).toEqual([]);
  });

  it('stok 0 tetap valid (stok habis)', () => {
    expect(validateProduct({ ...newProduct, stok: 0 })).toEqual([]);
  });

  it('melaporkan semua field wajib yang kosong', () => {
    const errors = validateProduct({});
    expect(errors).toContain('Field nama wajib diisi');
    expect(errors).toContain('Field kategori wajib diisi');
    expect(errors).toContain('Field prosesor wajib diisi');
    expect(errors).toContain('Field ram wajib diisi');
    expect(errors).toContain('Field storage wajib diisi');
    expect(errors).toContain('Harga wajib berupa angka >= 0');
    expect(errors).toContain('Stok wajib berupa bilangan bulat >= 0');
  });

  it('menolak harga negatif atau bukan angka', () => {
    expect(validateProduct({ ...newProduct, harga: -1 })).toContain('Harga wajib berupa angka >= 0');
    expect(validateProduct({ ...newProduct, harga: 'abc' })).toContain('Harga wajib berupa angka >= 0');
  });

  it('menolak stok desimal', () => {
    expect(validateProduct({ ...newProduct, stok: 2.5 })).toContain('Stok wajib berupa bilangan bulat >= 0');
  });

  it('menolak rating di luar 0-5', () => {
    expect(validateProduct({ ...newProduct, rating: 6 })).toContain('Rating harus antara 0 sampai 5');
  });

  it('menolak terjual negatif', () => {
    expect(validateProduct({ ...newProduct, terjual: -3 })).toContain('Terjual harus bilangan bulat >= 0');
  });
});
