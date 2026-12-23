// Integration test halaman web (EJS): request -> webRoutes -> webController -> model -> (database di-mock) -> render view.
const request = require('supertest');
const pool = require('../../config/db');
const UserModel = require('../../models/userModel');
const app = require('../../app');
const { products, newProduct } = require('../fixtures/products');

const ADMIN_USER = {
  id: 1,
  username: 'admin-test',
  password: 'secret-test-password',
  nama: 'Admin Test',
  role: 'admin'
};

const loginAsAdmin = async () => {
  const agent = request.agent(app);
  vi.spyOn(UserModel, 'findByUsername').mockResolvedValue(ADMIN_USER);
  const res = await agent
    .post('/login')
    .type('form')
    .send({ username: ADMIN_USER.username, password: ADMIN_USER.password });
  expect(res.status).toBe(302);
  expect(res.headers.location).toBe('/');
  return agent;
};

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

  it('GET / -> meng-escape markup produk saat guest (tombol edit disembunyikan)', async () => {
    const product = {
      ...products[0],
      nama: "Laptop');alert(1);//",
      deskripsi: '<img src=x onerror=alert(1)>'
    };
    querySpy.mockResolvedValue({ rows: [product] });

    const res = await request(app).get('/');

    expect(res.status).toBe(200);
    expect(res.text).toContain('Laptop&#39;);alert(1);//');
    expect(res.text).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(res.text).not.toContain('data-product-name=');
    expect(res.text).not.toContain('<img src=x onerror=alert(1)>');
    expect(res.text).not.toContain('onclick="openEditModal(');
  });

  it('GET / -> meng-escape markup produk dan atribut data-product-name saat login admin', async () => {
    const agent = await loginAsAdmin();
    const product = {
      ...products[0],
      nama: "Laptop');alert(1);//",
      deskripsi: '<img src=x onerror=alert(1)>'
    };
    querySpy.mockResolvedValue({ rows: [product] });

    const res = await agent.get('/');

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

  it('POST /produk/add, edit, delete -> redirect ke /login jika belum login (guest)', async () => {
    const addRes = await request(app).post('/produk/add').type('form').send(newProduct);
    expect(addRes.status).toBe(302);
    expect(addRes.headers.location).toContain('/login');

    const editRes = await request(app).post('/produk/edit/1').type('form').send({ stok: '9' });
    expect(editRes.status).toBe(302);
    expect(editRes.headers.location).toContain('/login');

    const delRes = await request(app).post('/produk/delete/1');
    expect(delRes.status).toBe(302);
    expect(delRes.headers.location).toContain('/login');
    expect(querySpy).not.toHaveBeenCalled();
  });

  it('POST /produk/add -> redirect ke / jika data valid (admin)', async () => {
    const agent = await loginAsAdmin();
    querySpy.mockResolvedValue({ rows: [{ id: 5, ...newProduct }] });

    const res = await agent.post('/produk/add').type('form').send(newProduct);

    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/');
  });

  it('POST /produk/add -> 400 jika data tidak valid (admin)', async () => {
    const agent = await loginAsAdmin();
    const res = await agent.post('/produk/add').type('form').send({ nama: 'X' });

    expect(res.status).toBe(400);
    expect(res.text).toContain('Data tidak valid');
    expect(querySpy).not.toHaveBeenCalled();
  });

  it('POST /produk/add -> memangkas spasi sebelum menyimpan, tetapi mempertahankan teks markup (admin)', async () => {
    const agent = await loginAsAdmin();
    const submitted = {
      ...newProduct,
      nama: '  Acer Nitro V15  ',
      kategori: ' Laptop Gaming ',
      deskripsi: ' <b>tes</b> '
    };
    querySpy.mockResolvedValue({ rows: [{ id: 5, ...submitted }] });

    const res = await agent.post('/produk/add').type('form').send(submitted);

    expect(res.status).toBe(302);
    expect(querySpy.mock.calls[0][1][0]).toBe('Acer Nitro V15');
    expect(querySpy.mock.calls[0][1][1]).toBe('Laptop Gaming');
    expect(querySpy.mock.calls[0][1][9]).toBe('<b>tes</b>');
  });

  it('POST /produk/edit/:id -> redirect jika valid (admin)', async () => {
    const agent = await loginAsAdmin();
    querySpy.mockResolvedValueOnce({ rows: [products[0]] }).mockResolvedValueOnce({ rows: [products[0]] });

    const res = await agent.post('/produk/edit/1').type('form').send({ stok: '9' });

    expect(res.status).toBe(302);
  });

  it('POST /produk/edit/:id -> 404 jika produk tidak ada (admin)', async () => {
    const agent = await loginAsAdmin();
    querySpy.mockResolvedValueOnce({ rows: [] });

    const res = await agent.post('/produk/edit/999').type('form').send({ stok: '9' });

    expect(res.status).toBe(404);
  });

  it('POST /produk/delete/:id -> redirect ke / (admin)', async () => {
    const agent = await loginAsAdmin();
    querySpy.mockResolvedValue({ rows: [products[0]] });

    const res = await agent.post('/produk/delete/1');

    expect(res.status).toBe(302);
    expect(querySpy.mock.calls[0][0]).toContain('DELETE FROM products');
  });
});
