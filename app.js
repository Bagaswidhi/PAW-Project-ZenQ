require('dotenv').config();
const express = require('express');
const path = require('path');
const session = require('express-session');
const config = require('./config/appConfig');
const pool = require('./config/db');
const loggerMiddleware = require('./middlewares/loggerMiddleware');
const { getMetricsSummary } = loggerMiddleware;
const { attachUserToViews } = require('./middlewares/authMiddleware');
const UserModel = require('./models/userModel');
const apiRoutes = require('./routes/apiRoutes');
const webRoutes = require('./routes/webRoutes');
const chatRoutes = require('./routes/chatRoutes');
const { initTelegramBot, stopTelegramBot } = require('./bot/bot');

const app = express();

// Konfigurasi View Engine EJS
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// File statis
app.use(express.static(path.join(__dirname, 'public')));

// Middleware Parser
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Middleware Session & Teruskan Data User ke Seluruh View EJS
app.use(session({
  secret: process.env.SESSION_SECRET || 'zenq-store-secret-key-2026',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 1000 * 60 * 60 * 3 } // Sesi aktif 3 jam
}));
app.use(attachUserToViews);

// Middleware Logger
app.use(loggerMiddleware);

// Endpoint Monitoring (Week 15)
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    uptime_s: Number(process.uptime().toFixed(2))
  });
});

app.get('/ready', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.status(200).json({
      status: 'ready',
      database: 'connected'
    });
  } catch (err) {
    res.status(503).json({
      status: 'not_ready',
      database: 'disconnected'
    });
  }
});

app.get('/api/metrics', (req, res) => {
  res.status(200).json(getMetricsSummary());
});

// Registrasi Routes
app.use('/api/chat', chatRoutes);
app.use('/api', apiRoutes);
app.use('/', webRoutes);

// Jalankan Server hanya jika file ini dijalankan langsung (node app.js / nodemon app.js).
// Saat di-require oleh test (Supertest), server tidak di-listen agar port tidak bentrok.
if (require.main === module) {
  UserModel.initTable()
    .then(() => console.log('✅ Tabel users siap digunakan'))
    .catch((err) => console.error('⚠️ Gagal inisialisasi tabel users:', err.message));

  initTelegramBot();

  const server = app.listen(config.PORT, () => {
    console.log(`========================================`);
    console.log(`🚀 ${config.APP_NAME} Berhasil Dijalankan!`);
    console.log(`🌐 Frontend  : http://localhost:${config.PORT}`);
    console.log(`🔐 Login     : http://localhost:${config.PORT}/login`);
    console.log(`🔌 API Status: http://localhost:${config.PORT}/api/status`);
    console.log(`🔌 API Produk: http://localhost:${config.PORT}/api/produk`);
    console.log(`========================================`);
  });

  const shutdown = async () => {
    await stopTelegramBot();
    server.close(() => process.exit(0));
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

module.exports = app;