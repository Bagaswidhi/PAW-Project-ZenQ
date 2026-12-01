require('dotenv').config();
const express = require('express');
const path = require('path');
const config = require('./config/appConfig');
const loggerMiddleware = require('./middlewares/loggerMiddleware');
const apiRoutes = require('./routes/apiRoutes');
const webRoutes = require('./routes/webRoutes');
const chatRoutes = require('./routes/chat.routes');

const app = express();

// Konfigurasi View Engine EJS
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// File statis
app.use(express.static(path.join(__dirname, 'public')));

// Middleware Parser
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Middleware Logger
app.use(loggerMiddleware);

// Registrasi Routes
app.use('/api/chat', chatRoutes);
app.use('/api', apiRoutes);
app.use('/', webRoutes);

// Jalankan Server hanya jika file ini dijalankan langsung (node app.js / nodemon app.js).
// Saat di-require oleh test (Supertest), server tidak di-listen agar port tidak bentrok.
if (require.main === module) {
  app.listen(config.PORT, () => {
    console.log(`===============================================`);
    console.log(`🚀 ${config.APP_NAME} Berhasil Dijalankan!`);
    console.log(`🌐 Frontend  : http://localhost:${config.PORT}`);
    console.log(`🔌 API Status: http://localhost:${config.PORT}/api/status`);
    console.log(`🔌 API Produk: http://localhost:${config.PORT}/api/produk`);
    console.log(`===============================================`);
  });
}

module.exports = app;