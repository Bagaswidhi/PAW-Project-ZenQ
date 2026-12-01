// Unit test Model: koneksi database (pool.query) di-mock, jadi tidak butuh PostgreSQL.
const pool = require('../../../config/db');
const ProductModel = require('../../../models/productModel');
const { products, newProduct } = require('../../fixtures/products');

describe('models/productModel', () => {
  let querySpy;

  beforeEach(() => {
    querySpy = vi.spyOn(pool, 'query');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('getAll() tanpa filter memakai query dasar tanpa parameter', async () => {
    querySpy.mockResolvedValue({ rows: products });

    const result = await ProductModel.getAll();

    expect(result).toEqual(products);
    const [sql, values] = querySpy.mock.calls[0];
    expect(sql).toBe('SELECT * FROM products WHERE 1=1 ORDER BY id ASC');
    expect(values).toEqual([]);
  });

  it('getAll() dengan kategori & search memakai parameterized query ($1, $2)', async () => {
    querySpy.mockResolvedValue({ rows: [products[0]] });

    await ProductModel.getAll({ kategori: 'Laptop Kuliah', search: 'lenovo' });

    const [sql, values] = querySpy.mock.calls[0];
    expect(sql).toContain('LOWER(kategori) = LOWER($1)');
    expect(sql).toContain('LOWER(nama) LIKE LOWER($2)');
    expect(values).toEqual(['Laptop Kuliah', '%lenovo%']);
  });

  it('getAll() mengabaikan kategori "Semua"', async () => {
    querySpy.mockResolvedValue({ rows: products });

    await ProductModel.getAll({ kategori: 'Semua' });

    expect(querySpy.mock.calls[0][1]).toEqual([]);
  });

  it('getById() mengembalikan satu produk / undefined jika tidak ada', async () => {
    querySpy.mockResolvedValueOnce({ rows: [products[0]] }).mockResolvedValueOnce({ rows: [] });

    expect(await ProductModel.getById(1)).toEqual(products[0]);
    expect(await ProductModel.getById(999)).toBeUndefined();
    expect(querySpy.mock.calls[0][1]).toEqual([1]);
  });

  it('create() memberi nilai default rating 4.5, terjual 0, deskripsi kosong', async () => {
    querySpy.mockResolvedValue({ rows: [{ id: 5, ...newProduct }] });

    await ProductModel.create(newProduct);

    const values = querySpy.mock.calls[0][1];
    expect(values).toEqual([
      'Acer Nitro V15', 'Laptop Gaming', 'Intel Core i5', '16GB', '512GB SSD',
      12999000, 4.5, 0, 7, ''
    ]);
  });

  it('update() mengirim 11 parameter dengan id di posisi terakhir', async () => {
    querySpy.mockResolvedValue({ rows: [products[0]] });

    await ProductModel.update(1, { ...products[0], harga: '7000000' });

    const values = querySpy.mock.calls[0][1];
    expect(values).toHaveLength(11);
    expect(values[5]).toBe(7000000);
    expect(values[10]).toBe(1);
  });

  it('delete() mengembalikan produk yang dihapus', async () => {
    querySpy.mockResolvedValue({ rows: [products[1]] });

    expect(await ProductModel.delete(2)).toEqual(products[1]);
    expect(querySpy.mock.calls[0][0]).toContain('DELETE FROM products WHERE id = $1');
  });

  it('melempar error jika database gagal', async () => {
    querySpy.mockRejectedValue(new Error('connection refused'));

    await expect(ProductModel.getAll()).rejects.toThrow('connection refused');
  });
});
