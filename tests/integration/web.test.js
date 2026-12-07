// Integration test halaman web (EJS): request -> webRoutes -> webController -> model -> (database di-mock) -> render view.
const request = require('supertest');
const pool = require('../../config/db');
const app = require('../../app');
const { products, newProduct } = require('../fixtures/products');

describe('Integration: Halaman Web', () => {
  let querySpy;

  beforeEach(() => {
    querySpy = vi.spyOn(pool, 'query');
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('GET / -> 200 dan menampilkan produk dari database', async () => {
    querySpy.mockResolvedValue({ rows: products });

    const res = await request(app).get('/');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/html/);
    expect(res.text).toContain('Lenovo IdeaPad Slim 3');
    expect(res.text).toContain('HP Laptop 14');
  });

  it('GET / -> meng-escape markup produk dan tidak menyisipkannya ke handler JavaScript', async () => {
    const product = {
      ...products[0],
      nama: "Laptop');alert(1);//",
      deskripsi: '<img src=x onerror=alert(1)>'
    };
    querySpy.mockResolvedValue({ rows: [product] });

    const res = await request(app).get('/');

    expect(res.status).toBe(200);
    expect(res.text).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(res.text).toContain('data-product-name="Laptop&#39;);alert(1);//"');
    expect(res.text).not.toContain('<img src=x onerror=alert(1)>');
    expect(res.text).not.toContain('onclick="openEditModal(');
  });

  it('GET /?search= -> kata kunci tetap tampil di input pencarian', async () => {
    querySpy.mockResolvedValue({ rows: [] });

    const res = await request(app).get('/').query({ search: 'macbook' });

    expect(res.status).toBe(200);
    expect(res.text).toContain('value="macbook"');
  });

  it('GET /?search= -> meng-escape markup yang dicerminkan ke input pencarian', async () => {
    querySpy.mockResolvedValue({ rows: [] });
    const payload = '<img src=x onerror=alert(1)>';

    const res = await request(app).get('/').query({ search: payload });

    expect(res.status).toBe(200);
    expect(res.text).toContain('value="&lt;img src=x onerror=alert(1)&gt;"');
    expect(res.text).not.toContain(`value="${payload}"`);
  });

  it('GET /produk/:id -> 200 halaman detail', async () => {
    querySpy.mockResolvedValue({ rows: [products[0]] });

    const res = await request(app).get('/produk/1');

    expect(res.status).toBe(200);
    expect(res.text).toContain('Lenovo IdeaPad Slim 3');
  });

  it('GET /produk/:id -> meng-escape input produk pada teks dan atribut', async () => {
    const product = {
      ...products[0],
      nama: "Laptop');alert(1);//",
      deskripsi: '<img src=x onerror=alert(1)>'
    };
    querySpy.mockResolvedValue({ rows: [product] });

    const res = await request(app).get('/produk/1');

    expect(res.status).toBe(200);
    expect(res.text).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(res.text).toContain('data-product-name="Laptop&#39;);alert(1);//"');
    expect(res.text).not.toContain('<img src=x onerror=alert(1)>');
    expect(res.text).not.toContain('onclick="askAboutThisProduct(');
  });

  it('GET /produk/:id -> 404 halaman tidak ditemukan', async () => {
    querySpy.mockResolvedValue({ rows: [] });

    const res = await request(app).get('/produk/999');

    expect(res.status).toBe(404);
    expect(res.text).toContain('Produk dengan ID #999 tidak ditemukan.');
  });

  it('POST /produk/add -> redirect ke / jika data valid', async () => {
    querySpy.mockResolvedValue({ rows: [{ id: 5, ...newProduct }] });

    const res = await request(app).post('/produk/add').type('form').send(newProduct);

    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/');
  });

  it('POST /produk/add -> 400 jika data tidak valid', async () => {
    const res = await request(app).post('/produk/add').type('form').send({ nama: 'X' });

    expect(res.status).toBe(400);
    expect(res.text).toContain('Data tidak valid');
    expect(querySpy).not.toHaveBeenCalled();
  });

  it('POST /produk/add -> memangkas spasi sebelum menyimpan, tetapi mempertahankan teks markup', async () => {
    const submitted = {
      ...newProduct,
      nama: '  Acer Nitro V15  ',
      kategori: ' Laptop Gaming ',
      deskripsi: ' <b>tes</b> '
    };
    querySpy.mockResolvedValue({ rows: [{ id: 5, ...submitted }] });

    const res = await request(app).post('/produk/add').type('form').send(submitted);

    expect(res.status).toBe(302);
    expect(querySpy.mock.calls[0][1][0]).toBe('Acer Nitro V15');
    expect(querySpy.mock.calls[0][1][1]).toBe('Laptop Gaming');
    expect(querySpy.mock.calls[0][1][9]).toBe('<b>tes</b>');
  });

  it('POST /produk/edit/:id -> redirect jika valid', async () => {
    querySpy.mockResolvedValueOnce({ rows: [products[0]] }).mockResolvedValueOnce({ rows: [products[0]] });

    const res = await request(app).post('/produk/edit/1').type('form').send({ stok: '9' });

    expect(res.status).toBe(302);
  });

  it('POST /produk/edit/:id -> 404 jika produk tidak ada', async () => {
    querySpy.mockResolvedValueOnce({ rows: [] });

    const res = await request(app).post('/produk/edit/999').type('form').send({ stok: '9' });

    expect(res.status).toBe(404);
  });

  it('POST /produk/delete/:id -> redirect ke /', async () => {
    querySpy.mockResolvedValue({ rows: [products[0]] });

    const res = await request(app).post('/produk/delete/1');

    expect(res.status).toBe(302);
    expect(querySpy.mock.calls[0][0]).toContain('DELETE FROM products');
  });
});
