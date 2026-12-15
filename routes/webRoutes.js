const express = require('express');
const router = express.Router();
const webController = require('../controllers/webController');
const authController = require('../controllers/authController');
const { requireAdmin } = require('../middlewares/authMiddleware');

// Rute Autentikasi
router.get('/login', authController.renderLoginPage);
router.post('/login', authController.handleLogin);
router.post('/logout', authController.handleLogout);
router.get('/logout', authController.handleLogout);

// Rute Publik & Pengguna
router.get('/', webController.renderHomePage);
router.get('/produk/:id', webController.renderDetailPage);

// Rute Khusus Admin (Wajib Login Role Admin)
router.post('/produk/add', requireAdmin, webController.handleCreateProduct);
router.post('/produk/edit/:id', requireAdmin, webController.handleUpdateProduct);
router.post('/produk/delete/:id', requireAdmin, webController.handleDeleteProduct);

module.exports = router;