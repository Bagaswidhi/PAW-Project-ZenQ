// Unit test webController untuk kondisi error (database gagal). Model di-mock.
const ProductModel = require('../../../models/productModel');
const webController = require('../../../controllers/webController');
const { createReq, createRes } = require('../../fixtures/httpMocks');
const { products, newProduct } = require('../../fixtures/products');

describe('controllers/webController', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renderHomePage merender index dengan default searchQuery "" dan kategori "Semua"', async () => {
    vi.spyOn(ProductModel, 'getAll').mockResolvedValue(products);
    const res = createRes();

    await webController.renderHomePage(createReq(), res);

    expect(res.render).toHaveBeenCalledWith('index', expect.objectContaining({
      products,
      searchQuery: '',
      currentKategori: 'Semua'
    }));
  });

  it('renderHomePage -> 500 jika database error', async () => {
    vi.spyOn(ProductModel, 'getAll').mockRejectedValue(new Error('DB down'));
    const res = createRes();

    await webController.renderHomePage(createReq(), res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.send).toHaveBeenCalledWith('Gagal memuat halaman: DB down');
  });

  it('renderDetailPage -> 500 jika database error', async () => {
    vi.spyOn(ProductModel, 'getById').mockRejectedValue(new Error('DB down'));
    const res = createRes();

    await webController.renderDetailPage(createReq({ params: { id: '1' } }), res);

    expect(res.status).toHaveBeenCalledWith(500);
  });

  it('handleCreateProduct -> 500 jika gagal menyimpan', async () => {
    vi.spyOn(ProductModel, 'create').mockRejectedValue(new Error('DB down'));
    const res = createRes();

    await webController.handleCreateProduct(createReq({ body: newProduct }), res);

    expect(res.status).toHaveBeenCalledWith(500);
  });

  it('handleUpdateProduct -> 400 jika data tidak valid', async () => {
    vi.spyOn(ProductModel, 'getById').mockResolvedValue(products[0]);
    const updateSpy = vi.spyOn(ProductModel, 'update');
    const res = createRes();

    await webController.handleUpdateProduct(createReq({ params: { id: '1' }, body: { stok: '-1' } }), res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(updateSpy).not.toHaveBeenCalled();
  });

  it('handleUpdateProduct -> 500 jika database error', async () => {
    vi.spyOn(ProductModel, 'getById').mockRejectedValue(new Error('DB down'));
    const res = createRes();

    await webController.handleUpdateProduct(createReq({ params: { id: '1' }, body: {} }), res);

    expect(res.status).toHaveBeenCalledWith(500);
  });

  it('handleDeleteProduct -> 500 jika database error', async () => {
    vi.spyOn(ProductModel, 'delete').mockRejectedValue(new Error('DB down'));
    const res = createRes();

    await webController.handleDeleteProduct(createReq({ params: { id: '1' } }), res);

    expect(res.status).toHaveBeenCalledWith(500);
  });
});
