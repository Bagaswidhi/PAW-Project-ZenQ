# PAW-Project-ZenQ (ZenQ Store)

> Aplikasi Web Katalog Laptop & Konsultasi Cerdas berbasis **Express.js 5**, **EJS**, **PostgreSQL**, **Google Gemini AI**, dan **Telegram Bot** (opsional).  
> Proyek Tugas Praktikum Mata Kuliah Pengembangan Aplikasi Web (PAW) — Kelompok ZenQ.

---

## Fitur Utama

1. **Katalog Produk Interaktif (EJS + Tailwind CSS)**:
   - Menampilkan katalog laptop lengkap dengan harga, rating, spesifikasi, jumlah terjual, dan stok.
   - Pencarian kata kunci (`?search=`) dan filter kategori (`?kategori=`: Laptop Kuliah, Laptop Editing, Laptop Gaming).
   - Halaman detail produk (`/produk/:id`) dan halaman `404`.
2. **Autentikasi & Proteksi Admin (Express Session)**:
   - Login/logout (`/login`, `/logout`) berbasis sesi menggunakan `express-session` dan tabel `users` PostgreSQL.
   - Rute CRUD web admin (`/produk/add`, `/produk/edit/:id`, `/produk/delete/:id`) diproteksi middleware `requireAdmin`.
3. **ZenQ AI Assistant Chatbot (Google Gemini + RAG Katalog)**:
   - Widget chat melayang yang menjawab pertanyaan berdasarkan data riil katalog PostgreSQL.
   - Validasi input & guardrail prompt injection (`middlewares/validateChatInput.js`).
   - Dukungan model cadangan (`GEMINI_FALLBACK_MODEL`) apabila model utama sibuk/timeout.
4. **REST API Produk & Monitoring Performa**:
   - Endpoint CRUD JSON `/api/produk` dengan validasi `utils/validateUtils.js` dan notifikasi Telegram aman (`safeNotify`).
   - Request tracing dengan header **`X-Request-Id`**, log JSON satu baris per request, dan buffer metrik in-memory (`middlewares/loggerMiddleware.js`).
   - Endpoint monitoring **`GET /health`**, **`GET /ready`**, dan **`GET /api/metrics`**, ditambah `GET /api/status`.
5. **Integrasi Bot Telegram (Opsional)**:
   - Aktif otomatis jika `TELEGRAM_BOT_TOKEN` dan `TELEGRAM_CHAT_ID` diisi di `.env`.
   - Mengirim notifikasi CRUD produk dan mendukung perintah bot (`/start`, `/stok`, `/cari`, dll.).

---

## Teknologi & Dependency

Sesuai [package.json](package.json) (`type: "commonjs"`, entry point: `app.js`):

- **Runtime dependencies:** `@google/genai`, `dotenv`, `ejs`, `express` (`^5.3.0`), `express-session`, `multer`, `node-telegram-bot-api`, `pg`.
- **Dev dependencies:** `@vitest/coverage-v8`, `nodemon`, `supertest`, `vitest`.

---

## Struktur Direktori Proyek

```text
PAW-Project-ZenQ/
├── bot/                  # Integrasi Telegram bot (bot.js, handlers/startHandler.js, handlers/stokHandler.js)
├── config/               # Konfigurasi appConfig.js, db.js, gemini.js, telegram.js, upload.js
├── controllers/          # apiController.js, authController.js, chatController.js, webController.js
├── Database/             # Skema database PostgreSQL (schema.sql)
├── DOCS/
│   ├── tugas/            # Laporan praktikum (week11 s.d. week15) dan screenshots/
│   └── uml/              # Diagram behavioral & structural serta aset gambar UML
├── middlewares/          # authMiddleware.js, loggerMiddleware.js, uploadMiddleware.js, validateChatInput.js
├── models/               # productModel.js, userModel.js
├── routes/               # apiRoutes.js, chatRoutes.js, webRoutes.js
├── scripts/              # load-test.js (script pengujian beban berbasis Node fetch)
├── services/             # geminiService.js, telegramService.js
├── tests/                # Unit & integration testing (Vitest + Supertest)
├── utils/                # dateFormatter.js, fileHelper.js, formatRupiah.js, validateUtils.js
├── views/                # Template EJS (index.ejs, detail.ejs, login.ejs, 404.ejs)
├── .env.example          # Template konfigurasi environment
├── .gitignore            # Pengecualian Git (termasuk .env)
├── app.js                # Entry point aplikasi Express
├── package.json          # Dependensi dan script npm
└── vitest.config.js      # Konfigurasi Vitest & coverage
```

---

## Daftar Endpoint

### Web View & Autentikasi
| Method | Endpoint | Akses | Deskripsi |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Publik | Halaman katalog produk (mendukung `?search=` dan `?kategori=`). |
| `GET` | `/produk/:id` | Publik | Halaman detail produk berdasarkan ID. |
| `GET` / `POST` | `/login` | Publik | Halaman & proses login berbasis session. |
| `GET` / `POST` | `/logout` | Login | Menghapus session pengguna dan redirect ke `/login`. |
| `POST` | `/produk/add` | Admin | Menambah produk baru (redirect `/login` jika belum login admin). |
| `POST` | `/produk/edit/:id` | Admin | Memperbarui data produk. |
| `POST` | `/produk/delete/:id` | Admin | Menghapus data produk. |

### REST API, AI Chatbot & Monitoring
| Method | Endpoint | Deskripsi |
| :--- | :--- | :--- |
| `GET` | `/health` | Pemeriksaan proses server (`{ status: "ok", uptime_s }`). |
| `GET` | `/ready` | Pemeriksaan kesiapan database PostgreSQL (`SELECT 1`, 200/503). |
| `GET` | `/api/metrics` | Ringkasan metrik performa (total request, 5xx, status counts, p50/p95/p99, memori). |
| `GET` | `/api/status` | Cek status dasar server API. |
| `GET` | `/api/produk` | Daftar produk (mendukung `?kategori=` dan `?search=`). |
| `GET` | `/api/produk/:id` | Detail satu produk berdasarkan ID. |
| `POST` | `/api/produk` | Tambah produk baru via JSON. |
| `PUT` | `/api/produk/:id` | Perbarui produk berdasarkan ID via JSON. |
| `DELETE` | `/api/produk/:id` | Hapus produk berdasarkan ID. |
| `POST` | `/api/chat` | Konsultasi laptop via ZenQ AI Assistant (Google Gemini). |

---

## Instalasi & Konfigurasi

### 1. Clone & Install Dependensi
```bash
git clone https://github.com/Bagaswidhi/PAW-Project-ZenQ.git
cd PAW-Project-ZenQ
npm install
```

### 2. Konfigurasi `.env`
Salin `.env.example` menjadi `.env`:
```bash
cp .env.example .env
```
Sesuaikan variabel sesuai kebutuhan (lihat [`.env.example`](.env.example)):
```env
# Server & Session
PORT=3000
SESSION_SECRET=

# Database PostgreSQL
DB_USER=postgres
DB_HOST=localhost
DB_NAME=zenq_db
DB_PASSWORD=isi_password_db
DB_PORT=5432

# Google Gemini AI (opsional — jika kosong, fitur AI tidak aktif)
GEMINI_API_KEY=isi_api_key_gemini_kamu
GEMINI_MODEL=gemini-3.1-flash-lite
GEMINI_FALLBACK_MODEL=gemini-3.5-flash-lite

# Telegram Bot Integration (opsional)
TELEGRAM_BOT_TOKEN=
TELEGRAM_CHAT_ID=
```
*(Model Gemini yang disarankan dapat disesuaikan dengan ketersediaan akun Google AI Studio Anda.)*

### 3. Setup Database PostgreSQL
Import skema tabel awal dari **`Database/schema.sql`** ke database `zenq_db`. Tabel `users` akan dibuat otomatis oleh `UserModel.initTable()` saat server pertama kali dijalankan.

### 4. Menjalankan Server
```bash
npm start
```
Akses aplikasi di **http://localhost:3000**.

---

## Pengujian & Load Testing

```bash
npm test                  # Menjalankan seluruh test Vitest
npm run test:unit         # Menjalankan unit test
npm run test:integration  # Menjalankan integration test
npm run coverage          # Menjalankan test dengan laporan coverage
```

Untuk load testing terhadap server yang sedang berjalan:
```bash
node scripts/load-test.js --url=http://localhost:3000 --requests=200 --concurrency=20 --timeout=5000 --endpoints=/health,/
```
