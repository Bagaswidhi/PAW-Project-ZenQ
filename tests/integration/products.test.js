// Integration test: HTTP request -> route -> logger middleware -> controller -> model -> (database di-mock) -> response.
// Hanya pool.query yang di-mock, sehingga route, controller, validasi, dan query di model benar-benar dijalankan
// tanpa menyentuh database asli.
const request = require('supertest');
const pool = require('../../config/db');
const app = require('../../app');
const { products, newProduct } = require('../fixtures/products');

describe('Integration: API Produk (/api/produk)', () => {
  let querySpy;

  beforeEach(() => {
    querySpy = vi.spyOn(pool, 'query');
    vi.spyOn(console, 'log').mockImplementation(() => {}); // senyapkan logger
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('GET /api/status -> 200 JSON status success', async () => {
    const res = await request(app).get('/api/status');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/json/);
    expect(res.body.status).toBe('success');
  });

  it('GET /api/produk -> 200 dan daftar produk dari database', async () => {
    querySpy.mockResolvedValue({ rows: products });

    const res = await request(app).get('/api/produk');

    expect(res.status).toBe(200);
    expect(res.body.total).toBe(3);
    expect(res.body.data[0].nama).toBe('Lenovo IdeaPad Slim 3');
  });

  it('GET /api/produk?kategori=&search= -> filter diteruskan sampai ke query SQL', async () => {
    querySpy.mockResolvedValue({ rows: [products[1]] });

    const res = await request(app).get('/api/produk').query({ kategori: 'Laptop Kuliah', search: 'asus' });

    expect(res.status).toBe(200);
    expect(querySpy.mock.calls[0][1]).toEqual(['Laptop Kuliah', '%asus%']);
  });

  it('GET /api/produk -> memperlakukan payload SQL injection sebagai nilai pencarian', async () => {
    const payload = "' OR '1'='1";
    querySpy.mockResolvedValue({ rows: [] });

    const res = await request(app).get('/api/produk').query({ search: payload });

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
    expect(querySpy.mock.calls[0][0]).not.toContain(payload);
    expect(querySpy.mock.calls[0][1]).toEqual([`%${payload}%`]);
  });

  it('GET /api/produk -> 500 jika database error', async () => {
    querySpy.mockRejectedValue(new Error('connection refused'));

    const res = await request(app).get('/api/produk');

    expect(res.status).toBe(500);
    expect(res.body.status).toBe('error');
  });

  it('GET /api/produk/:id -> 200 jika ditemukan', async () => {
    querySpy.mockResolvedValue({ rows: [products[0]] });

    const res = await request(app).get('/api/produk/1');

    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(1);
    expect(querySpy.mock.calls[0][1]).toEqual(['1']);
  });

  it('GET /api/produk/:id -> 404 jika tidak ditemukan', async () => {
    querySpy.mockResolvedValue({ rows: [] });

    const res = await request(app).get('/api/produk/999');

    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Produk dengan ID 999 tidak ditemukan');
  });

  it('POST /api/produk -> 201 dan data tersimpan', async () => {
    querySpy.mockResolvedValue({ rows: [{ id: 5, ...newProduct }] });

    const res = await request(app).post('/api/produk').send(newProduct);

    expect(res.status).toBe(201);
    expect(res.body.data.id).toBe(5);
    expect(querySpy.mock.calls[0][0]).toContain('INSERT INTO products');
  });

  it('POST /api/produk -> 400 jika field wajib kosong, database tidak dipanggil', async () => {
    const res = await request(app).post('/api/produk').send({ nama: 'Laptop tanpa harga' });

    expect(res.status).toBe(400);
    expect(res.body.status).toBe('fail');
    expect(querySpy).not.toHaveBeenCalled();
  });

  it('POST /api/produk -> 400 untuk angka terlalu besar atau tipe data salah', async () => {
    const tooExpensive = await request(app)
      .post('/api/produk')
      .send({ ...newProduct, harga: 1e15 });
    const invalidStock = await request(app)
      .post('/api/produk')
      .send({ ...newProduct, stok: 'bukan angka' });

    expect(tooExpensive.status).toBe(400);
    expect(tooExpensive.body.message).toContain('Harga wajib berupa angka');
    expect(invalidStock.status).toBe(400);
    expect(invalidStock.body.message).toContain('Stok wajib berupa bilangan bulat');
    expect(querySpy).not.toHaveBeenCalled();
  });

  it('POST /api/produk -> trim spasi tanpa menghapus markup sebagai data', async () => {
    querySpy.mockResolvedValue({ rows: [{ id: 5, ...newProduct }] });
    const submitted = {
      ...newProduct,
      nama: '  Acer Nitro V15  ',
      kategori: ' Laptop Gaming ',
      deskripsi: ' <b>tes</b> '
    };

    const res = await request(app).post('/api/produk').send(submitted);

    expect(res.status).toBe(201);
    expect(querySpy.mock.calls[0][1]).toEqual([
      'Acer Nitro V15',
      'Laptop Gaming',
      'Intel Core i5',
      '16GB',
      '512GB SSD',
      12999000,
      4.5,
      0,
      7,
      '<b>tes</b>'
    ]);
  });

  it('PUT /api/produk/:id -> 200 jika data valid', async () => {
    querySpy
      .mockResolvedValueOnce({ rows: [products[0]] }) // SELECT (cek produk ada)
      .mockResolvedValueOnce({ rows: [{ ...products[0], stok: 20 }] }); // UPDATE

    const res = await request(app).put('/api/produk/1').send({ stok: 20 });

    expect(res.status).toBe(200);
    expect(res.body.data.stok).toBe(20);
    expect(querySpy.mock.calls[1][0]).toContain('UPDATE products');
  });

  it('PUT /api/produk/:id -> 400 jika rating tidak valid', async () => {
    querySpy.mockResolvedValueOnce({ rows: [products[0]] });

    const res = await request(app).put('/api/produk/1').send({ rating: 9 });

    expect(res.status).toBe(400);
    expect(res.body.message).toContain('Rating harus antara 0 sampai 5');
    expect(querySpy).toHaveBeenCalledTimes(1); // UPDATE tidak dijalankan
  });

  it('PUT /api/produk/:id -> 404 jika produk tidak ada', async () => {
    querySpy.mockResolvedValueOnce({ rows: [] });

    const res = await request(app).put('/api/produk/999').send({ stok: 1 });

    expect(res.status).toBe(404);
  });

  it('DELETE /api/produk/:id -> 200 jika berhasil dihapus', async () => {
    querySpy.mockResolvedValue({ rows: [products[2]] });

    const res = await request(app).delete('/api/produk/4');

    expect(res.status).toBe(200);
    expect(res.body.data.nama).toBe('HP Laptop 14');
  });

  it('DELETE /api/produk/:id -> 404 jika produk tidak ada', async () => {
    querySpy.mockResolvedValue({ rows: [] });

    const res = await request(app).delete('/api/produk/999');

    expect(res.status).toBe(404);
  });

  it('logger middleware mencatat setiap request dalam format JSON dan header X-Request-Id', async () => {
    const res = await request(app).get('/api/status');

    expect(res.status).toBe(200);
    expect(res.headers['x-request-id']).toMatch(/^req-[a-f0-9]{12}$/);
    const parsed = JSON.parse(console.log.mock.calls[0][0]);
    expect(parsed.request_id).toBe(res.headers['x-request-id']);
    expect(parsed.method).toBe('GET');
    expect(parsed.path).toBe('/api/status');
    expect(parsed.status).toBe(200);
    expect(typeof parsed.response_time_ms).toBe('number');
  });
});
