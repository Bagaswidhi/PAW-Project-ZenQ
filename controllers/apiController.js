const ProductModel = require('../models/productModel');
const { cleanBody, validateProduct } = require('../utils/validateUtils');
const {
  notifyProductCreated,
  notifyProductUpdated,
  notifyProductDeleted
} = require('../services/telegramService');

/**
 * Menjalankan fungsi notifikasi Telegram secara aman tanpa menggagalkan respons HTTP CRUD.
 * @param {() => Promise<any>} notifyFn - Fungsi async pengirim notifikasi.
 * @returns {Promise<void>} Promise yang selalu selesai tanpa melempar error ke caller.
 */
const safeNotify = async (notifyFn) => {
  try {
    await notifyFn();
  } catch (err) {
    console.error('[TELEGRAM] Notifikasi API gagal:', err.message);
  }
};

/**
 * Mengembalikan status kesehatan dasar server API.
 * @param {import('express').Request} req - Objek HTTP request.
 * @param {import('express').Response} res - Objek HTTP response.
 * @returns {void}
 */
const getStatus = (req, res) => {
  res.status(200).json({
    status: "success",
    message: "Server ZenQ API berjalan dengan baik",
    timestamp: new Date().toISOString()
  });
};

/**
 * Mengambil seluruh daftar produk dengan dukungan filter query `kategori` dan `search`.
 * @param {import('express').Request} req - Objek HTTP request.
 * @param {import('express').Response} res - Objek HTTP response.
 * @returns {Promise<void>}
 */
const getProducts = async (req, res) => {
  try {
    const { kategori, search } = req.query;
    const products = await ProductModel.getAll({ kategori, search });

    res.status(200).json({
      status: "success",
      total: products.length,
      data: products
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: "Gagal mengambil data produk",
      error: error.message
    });
  }
};

/**
 * Mengambil detail satu produk berdasarkan ID.
 * @param {import('express').Request} req - Objek HTTP request dengan `params.id`.
 * @param {import('express').Response} res - Objek HTTP response.
 * @returns {Promise<void>}
 */
const getProductById = async (req, res) => {
  try {
    const { id } = req.params;
    const product = await ProductModel.getById(id);

    if (!product) {
      return res.status(404).json({
        status: "fail",
        message: `Produk dengan ID ${id} tidak ditemukan`
      });
    }

    res.status(200).json({
      status: "success",
      data: product
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: "Gagal mengambil detail produk",
      error: error.message
    });
  }
};

/**
 * Memvalidasi dan menyimpan produk baru ke database lalu mengirim notifikasi Telegram secara aman.
 * @param {import('express').Request} req - Objek HTTP request berisi payload produk.
 * @param {import('express').Response} res - Objek HTTP response.
 * @returns {Promise<void>}
 */
const createProduct = async (req, res) => {
  try {
    const data = cleanBody(req.body);
    const errors = validateProduct(data);
    if (errors.length > 0) {
      return res.status(400).json({
        status: "fail",
        message: errors.join(', ')
      });
    }

    const newProduct = await ProductModel.create(data);
    await safeNotify(() => notifyProductCreated(newProduct, 'REST API'));
    res.status(201).json({
      status: "success",
      message: "Produk berhasil ditambahkan ke database",
      data: newProduct
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: "Gagal menambah produk",
      error: error.message
    });
  }
};

/**
 * Memperbarui data produk berdasarkan ID setelah validasi input lalu mengirim notifikasi Telegram.
 * @param {import('express').Request} req - Objek HTTP request dengan `params.id` dan payload perubahan.
 * @param {import('express').Response} res - Objek HTTP response.
 * @returns {Promise<void>}
 */
const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const existing = await ProductModel.getById(id);

    if (!existing) {
      return res.status(404).json({
        status: "fail",
        message: `Produk dengan ID ${id} tidak ditemukan`
      });
    }

    const merged = { ...existing, ...cleanBody(req.body) };
    const errors = validateProduct(merged);

    if (errors.length > 0) {
      return res.status(400).json({
        status: "fail",
        message: errors.join(', ')
      });
    }

    const updatedProduct = await ProductModel.update(id, merged);
    await safeNotify(() => notifyProductUpdated(updatedProduct, existing, 'REST API'));

    res.status(200).json({
      status: "success",
      message: "Data produk berhasil diperbarui",
      data: updatedProduct
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: "Gagal memperbarui produk",
      error: error.message
    });
  }
};

/**
 * Menghapus produk berdasarkan ID dari database lalu mengirim notifikasi Telegram.
 * @param {import('express').Request} req - Objek HTTP request dengan `params.id`.
 * @param {import('express').Response} res - Objek HTTP response.
 * @returns {Promise<void>}
 */
const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const deletedProduct = await ProductModel.delete(id);

    if (!deletedProduct) {
      return res.status(404).json({
        status: "fail",
        message: `Produk dengan ID ${id} tidak ditemukan`
      });
    }
    await safeNotify(() => notifyProductDeleted(deletedProduct, 'REST API'));
    res.status(200).json({
      status: "success",
      message: "Produk berhasil dihapus dari database",
      data: deletedProduct
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: "Gagal menghapus produk",
      error: error.message
    });
  }
};

module.exports = {
  getStatus,
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct
};
