// Unit test controller API produk. Model di-mock (stub) agar controller diuji terpisah dari database.
const ProductModel = require('../../../models/productModel');
const apiController = require('../../../controllers/apiController');
const { createReq, createRes } = require('../../fixtures/httpMocks');
const { products, newProduct } = require('../../fixtures/products');

describe('controllers/apiController', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('getStatus', () => {
    it('mengirim status 200 dan status "success"', () => {
      const res = createRes();
      apiController.getStatus(createReq(), res);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json.mock.calls[0][0]).toMatchObject({ status: 'success' });
    });
  });

  describe('getProducts', () => {
    it('mengembalikan daftar produk + total, dan meneruskan filter query ke model', async () => {
      const spy = vi.spyOn(ProductModel, 'getAll').mockResolvedValue(products);
      const res = createRes();

      await apiController.getProducts(createReq({ query: { kategori: 'Laptop Kuliah', search: 'asus' } }), res);

      expect(spy).toHaveBeenCalledWith({ kategori: 'Laptop Kuliah', search: 'asus' });
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({ status: 'success', total: 3, data: products });
    });

    it('mengirim 500 jika model error', async () => {
      vi.spyOn(ProductModel, 'getAll').mockRejectedValue(new Error('DB down'));
      const res = createRes();

      await apiController.getProducts(createReq(), res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json.mock.calls[0][0]).toMatchObject({ status: 'error', error: 'DB down' });
    });
  });

  describe('getProductById', () => {
    it('200 jika produk ditemukan', async () => {
      vi.spyOn(ProductModel, 'getById').mockResolvedValue(products[0]);
      const res = createRes();

      await apiController.getProductById(createReq({ params: { id: '1' } }), res);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({ status: 'success', data: products[0] });
    });

    it('404 jika produk tidak ditemukan', async () => {
      vi.spyOn(ProductModel, 'getById').mockResolvedValue(undefined);
      const res = createRes();

      await apiController.getProductById(createReq({ params: { id: '99' } }), res);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json.mock.calls[0][0].message).toBe('Produk dengan ID 99 tidak ditemukan');
    });

    it('500 jika model error', async () => {
      vi.spyOn(ProductModel, 'getById').mockRejectedValue(new Error('x'));
      const res = createRes();
      await apiController.getProductById(createReq({ params: { id: '1' } }), res);
      expect(res.status).toHaveBeenCalledWith(500);
    });
  });

  describe('createProduct', () => {
    it('201 jika data lengkap', async () => {
      const spy = vi.spyOn(ProductModel, 'create').mockResolvedValue({ id: 5, ...newProduct });
      const res = createRes();

      await apiController.createProduct(createReq({ body: newProduct }), res);

      expect(spy).toHaveBeenCalledWith(newProduct);
      expect(res.status).toHaveBeenCalledWith(201);
    });

    it('400 dan tidak menyimpan jika field wajib kosong', async () => {
      const spy = vi.spyOn(ProductModel, 'create');
      const res = createRes();

      await apiController.createProduct(createReq({ body: { nama: 'Tanpa harga' } }), res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(spy).not.toHaveBeenCalled();
    });

    it('500 jika model error', async () => {
      vi.spyOn(ProductModel, 'create').mockRejectedValue(new Error('x'));
      const res = createRes();
      await apiController.createProduct(createReq({ body: newProduct }), res);
      expect(res.status).toHaveBeenCalledWith(500);
    });
  });

  describe('updateProduct', () => {
    it('200 dan menggabungkan data lama dengan data baru', async () => {
      vi.spyOn(ProductModel, 'getById').mockResolvedValue(products[0]);
      const updateSpy = vi.spyOn(ProductModel, 'update').mockResolvedValue({ ...products[0], stok: 3 });
      const res = createRes();

      await apiController.updateProduct(createReq({ params: { id: '1' }, body: { stok: '3' } }), res);

      expect(updateSpy).toHaveBeenCalledWith('1', { ...products[0], stok: '3' });
      expect(res.status).toHaveBeenCalledWith(200);
    });

    it('404 jika produk tidak ada', async () => {
      vi.spyOn(ProductModel, 'getById').mockResolvedValue(undefined);
      const res = createRes();
      await apiController.updateProduct(createReq({ params: { id: '99' }, body: {} }), res);
      expect(res.status).toHaveBeenCalledWith(404);
    });

    it('400 jika data baru tidak valid (harga negatif)', async () => {
      vi.spyOn(ProductModel, 'getById').mockResolvedValue(products[0]);
      const updateSpy = vi.spyOn(ProductModel, 'update');
      const res = createRes();

      await apiController.updateProduct(createReq({ params: { id: '1' }, body: { harga: '-5' } }), res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(updateSpy).not.toHaveBeenCalled();
    });

    it('500 jika model error', async () => {
      vi.spyOn(ProductModel, 'getById').mockRejectedValue(new Error('x'));
      const res = createRes();
      await apiController.updateProduct(createReq({ params: { id: '1' }, body: {} }), res);
      expect(res.status).toHaveBeenCalledWith(500);
    });
  });

  describe('deleteProduct', () => {
    it('200 jika berhasil dihapus', async () => {
      vi.spyOn(ProductModel, 'delete').mockResolvedValue(products[1]);
      const res = createRes();
      await apiController.deleteProduct(createReq({ params: { id: '2' } }), res);
      expect(res.status).toHaveBeenCalledWith(200);
    });

    it('404 jika produk tidak ada', async () => {
      vi.spyOn(ProductModel, 'delete').mockResolvedValue(undefined);
      const res = createRes();
      await apiController.deleteProduct(createReq({ params: { id: '99' } }), res);
      expect(res.status).toHaveBeenCalledWith(404);
    });

    it('500 jika model error', async () => {
      vi.spyOn(ProductModel, 'delete').mockRejectedValue(new Error('x'));
      const res = createRes();
      await apiController.deleteProduct(createReq({ params: { id: '2' } }), res);
      expect(res.status).toHaveBeenCalledWith(500);
    });
  });
});
