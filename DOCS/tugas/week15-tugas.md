# Laporan Praktikum PAW — Week 15
**Pengujian Menyeluruh, Monitoring Performa, dan Refactoring Aplikasi**

> **Catatan Path:** Sesuai catatan review asisten untuk merapikan dokumentasi ke dalam folder `DOCS/`, file laporan ini ditempatkan di `DOCS/tugas/week15-tugas.md`.

---

## 1. Identitas Project dan Deskripsi Aplikasi

- **Nama Project / Aplikasi:** `PAW-Project-ZenQ` (**ZenQ Store**)
- **Deskripsi:** Aplikasi web katalog laptop dan konsultasi cerdas berbasis **Express.js 5**, **EJS**, **PostgreSQL**, **Google Gemini AI**, serta integrasi opsional **Telegram Bot**.
- **Fungsi Utama:**
  - Menampilkan katalog laptop, pencarian keyword, filter kategori, dan halaman detail produk.
  - Autentikasi session admin (`/login`, `/logout`) untuk melindungi rute CRUD web (`/produk/add`, `/produk/edit/:id`, `/produk/delete/:id`).
  - Konsultasi rekomendasi laptop via widget **ZenQ AI Assistant** menggunakan konteks katalog riil dari PostgreSQL.
  - REST API CRUD produk (`/api/produk`) dan endpoint monitoring (`/health`, `/ready`, `/api/metrics`, `/api/status`).
  - Notifikasi CRUD produk dan command admin melalui bot Telegram (opsional).
- **Teknologi:** Node.js (CommonJS), Express 5, EJS, PostgreSQL (`pg`), `@google/genai`, `express-session`, `multer`, `node-telegram-bot-api`, Vitest, Supertest.

### Screenshot Tampilan Aplikasi

![Tampilan Beranda Katalog ZenQ Store](screenshots/week15-beranda.png)

---

## 2. Hasil Review Kode Bersama Asisten

Audit *read-only* dilakukan sebelum perubahan kode untuk memetakan masalah struktur, penamaan, konfigurasi, dan kesiapan Week 15:

| Area Review | Temuan Awal | Rekomendasi Perbaikan |
| :--- | :--- | :--- |
| Penamaan file | Masih campur antara *dot-separated* (`chat.controller.js`, `chat.routes.js`, `gemini.service.js`, `telegram.service.js`, `start.handler.js`, `stok.handler.js`), lowercase penuh (`filehelper.js`), dan `camelCase` (`apiController.js`, `webController.js`). | Seragamkan seluruh file terkait ke `camelCase` tanpa titik menggunakan `git mv`. |
| Utilitas validasi | `utils/validateProducts.js` kurang umum secara penamaan dan masih diimpor dengan nama lama. | Rename menjadi `utils/validateUtils.js` beserta unit test dan import-nya. |
| Struktur dokumentasi | Folder `tugas/` dan `uml/` berada di root project; belum ada folder `DOCS/`. | Pindahkan `tugas/` dan `uml/` ke dalam `DOCS/`. |
| Konfigurasi `.env.example` & `package.json` | Duplikasi `GEMINI_API_KEY` dan `GEMINI_MODEL` di `.env.example`, belum ada `SESSION_SECRET`; field `"main"` di `package.json` masih `"index.js"` dan `nodemon` ada di `dependencies`. | Rapikan `.env.example`, ubah `"main"` ke `"app.js"`, dan pindahkan `nodemon` ke `devDependencies`. |
| Keamanan `.env` | `.env` sudah ter-ignore oleh `.gitignore` dan tidak pernah masuk riwayat Git (`git ls-files .env` & `git log -- .env` kosong). | Pertahankan dan jangan pernah commit `.env`. |
| Database `zenq_db` | Saat audit awal hanya terdapat tabel `products` (4 baris); tabel `users` dibuat otomatis saat `app.js` dijalankan. | Pastikan `npm start` dijalankan agar tabel `users` tersedia untuk E2E testing. |
| Kesiapan Week 15 | Belum ada `X-Request-Id`, logging JSON, `/health`, `/ready`, `/api/metrics`, script load testing, JSDoc, dan `README.md` masih memuat typo `shcema.sql`. | Implementasikan monitoring, load test script, JSDoc, dan perbarui `README.md`. |

---

## 3. Sesi Refactoring Aplikasi

Seluruh refactoring diterapkan dengan alasan yang jelas dan dicatat dalam commit terpisah (tanpa menyentuh `.env`, `test-ai.js`, atau `tests/unit/services/openai.service.test.js`):

### Sesi 1 (`f953893`) — Penyeragaman Penamaan File (`camelCase`) & Perapian Konfigurasi
*(Commit `f953893`: `Week15(review): review application code with assistant`, berisi pula diff Refactoring 1 karena file Refactoring 1 sudah ter-stage saat marker dibuat.)*

- **Masalah:** Penamaan file tidak seragam (*dot-separated* vs `camelCase`), duplikasi key di `.env.example`, dan `"main"` pada `package.json` masih `"index.js"`.
- **Perubahan:** Rename 10 file ke `camelCase` (`chatController.js`, `chatRoutes.js`, `geminiService.js`, `telegramService.js`, `startHandler.js`, `stokHandler.js`, `fileHelper.js` via *two-step `git mv`*, `chatController.test.js`, `geminiService.test.js`, `geminiNoApiKey.test.js`), perbarui seluruh import, rapikan `.env.example`, dan perbaiki `package.json`.
- **Cuplikan Sebelum vs Sesudah (`git show f953893`):**
  ```diff
  --- a/app.js
  +++ b/app.js
  -const chatRoutes = require('./routes/chat.routes');
  +const chatRoutes = require('./routes/chatRoutes');

  --- a/bot/bot.js
  +++ b/bot/bot.js
  -const { handleStart } = require('./handlers/start.handler');
  -const { handleStok, handleCari, handleProdukDetail } = require('./handlers/stok.handler');
  +const { handleStart } = require('./handlers/startHandler');
  +const { handleStok, handleCari, handleProdukDetail } = require('./handlers/stokHandler');

  --- a/package.json
  +++ b/package.json
  -  "main": "index.js",
  +  "main": "app.js",
  -    "nodemon": "^3.1.14",   // dari dependencies
  +    "nodemon": "^3.1.14",   // ke devDependencies
  ```

### Sesi 2 (`d3b49ed`) — Rename `validateProducts` → `validateUtils` & Organisasi Folder `DOCS/`
- **Masalah:** Nama `validateProducts` kurang konsisten dan dokumentasi `tugas/`/`uml/` belum terpusat di `DOCS/`.
- **Perubahan:** Rename `utils/validateProducts.js` → `utils/validateUtils.js`, `tests/unit/utils/validateProducts.test.js` → `tests/unit/utils/validateUtils.test.js`, pindahkan `tugas/` → `DOCS/tugas/` dan `uml/` → `DOCS/uml/`, serta perbarui import di `controllers/apiController.js`, `controllers/webController.js`, `DOCS/tugas/week11-tugas.md`, dan `DOCS/uml/behavior/diagram-behavior.md`.
- **Cuplikan Sebelum vs Sesudah (`git show d3b49ed`):**
  ```diff
  --- a/controllers/apiController.js
  +++ b/controllers/apiController.js
  -const { cleanBody, validateProduct } = require('../utils/validateProducts');
  +const { cleanBody, validateProduct } = require('../utils/validateUtils');

  --- a/controllers/webController.js
  +++ b/controllers/webController.js
  -const { cleanBody, validateProduct } = require('../utils/validateProducts');
  +const { cleanBody, validateProduct } = require('../utils/validateUtils');
  - } = require('../services/telegram.service');
  + } = require('../services/telegramService');
  ```
- **Catatan Aset Statis:** Berdasarkan `git grep -n "validateProducts"`, tidak ada lagi referensi di kode aktif atau markdown. Teks lama `validateProducts` hanya tersisa di dalam **6 file gambar PNG UML statis** pada `DOCS/uml/gambar/` (`ClassDiagramZenQ.png`, `ComponentDiagramZenQ.png`, `DeploymentDiagramZenQ.png`, `ObjectDiagramZenQ.png`, `SequenceDiagramAdmin.png`, `StateMachineChatAIZenQ.png`).

### Sesi 3 (`6612b81`) — Perbaikan Bug Notifikasi Telegram `apiController.js` & Update Tes Admin
- **Masalah (temuan saat menjalankan `npm test`):**
  1. `controllers/apiController.js` memanggil `notifyProductCreated`, `notifyProductUpdated`, dan `notifyProductDeleted` tanpa mengimpornya, dan memanggil `notifyProductCreated(newProduct, 'REST API')` sebelum `const newProduct` dideklarasikan/divalidasi sehingga seluruh `POST`/`PUT`/`DELETE /api/produk` berpotensi mengembalikan HTTP `500`.
  2. 6 tes di `tests/integration/web.test.js` masih memakai asumsi sebelum proteksi `requireAdmin` (Week 14).
- **Perubahan:** Import fungsi notifikasi dari `../services/telegramService`, pindahkan panggilan setelah operasi DB sukses, bungkus dengan helper `safeNotify(...)` agar kegagalan notifikasi tidak menggagalkan respons CRUD, serta perbarui `tests/integration/web.test.js` dengan skenario guest (`302` redirect `/login`) dan admin terautentikasi (`request.agent(app)`).
- **Cuplikan Sebelum vs Sesudah (`git show 6612b81`):**
  ```diff
  --- a/controllers/apiController.js
  +++ b/controllers/apiController.js
  +const {
  +  notifyProductCreated,
  +  notifyProductUpdated,
  +  notifyProductDeleted
  +} = require('../services/telegramService');
  +
  +const safeNotify = async (notifyFn) => {
  +  try {
  +    await notifyFn();
  +  } catch (err) {
  +    console.error('[TELEGRAM] Notifikasi API gagal:', err.message);
  +  }
  +};
  ...
     const data = cleanBody(req.body);
  -  await notifyProductCreated(newProduct, 'REST API');
     const errors = validateProduct(data);
  ...
     const newProduct = await ProductModel.create(data);
  +  await safeNotify(() => notifyProductCreated(newProduct, 'REST API'));
  ```

---

## 4. Hasil Pengujian Ulang Setelah Refactoring

Perintah verifikasi seluruh test resmi:
```bash
npx vitest run --exclude tests/unit/services/openai.service.test.js
```

- **Hasil Akhir:** **`Test Files: 15 passed (15)`**, **`Tests: 119 passed (119)`** — seluruh tes unit dan integrasi lulus tanpa error.

![Hasil Vitest Bagian 1](screenshots/week15-vitest-1.png)

![Hasil Vitest Bagian 2](screenshots/week15-vitest-2.png)

- **Verifikasi Endpoint Monitoring (`http://localhost:3000`):**
  - `GET /health` → Status **`200`**, `X-Request-Id: req-6a6c876f577d`, body: `{"status":"ok","uptime_s":280.96}`
  - `GET /ready` → Status **`200`**, `X-Request-Id: req-bbdddae86e9a`, body: `{"status":"ready","database":"connected"}`
  - `GET /api/metrics` → Status **`200`**, mengembalikan ringkasan request, status counts, latensi (`p50`/`p95`/`p99`), dan penggunaan memori (`rss`/`heap_used`/`heap_total`).

![Output Monitoring Health Ready dan Metrics](screenshots/week15-monitoring-log.png)
- **Catatan Tambahan Diagnosa AI Assistant:** Selama pengujian lokal ditemukan model `gemini-3.8-flash` sempat mengalami timeout (>25 detik) dan `GEMINI_FALLBACK_MODEL` belum diisi di `.env`. Pengujian cepat terhadap API key menunjukkan `gemini-3.1-flash-lite` (1.429 ms) dan `gemini-3.5-flash-lite` (4.838 ms) merespons normal.

---

## 5. Link Video End-to-End Testing

- **Tautan Video (Google Drive):** https://drive.google.com/file/d/168BLnTY3zb4tfBObctYfp95FfjX3Gpcq/view?usp=drivesdk
- **Cakupan Pengujian dalam Video:**
  - Menjalankan server aplikasi (`npm start`).
  - Pengujian login pelanggan dan **skenario gagal** (login dengan password salah).
  - Login sebagai **Admin**, filter kategori katalog, dan konsultasi melalui **ZenQ AI Chatbot**.
  - **Skenario berhasil** operasi CRUD produk (Create, Update, Delete) dan verifikasi data pada PostgreSQL `zenq_db` melalui pgAdmin.
  - Pemeriksaan log JSON pada terminal server serta endpoint `/api/metrics`.

---

## 6. Konfigurasi dan Hasil Load Testing

Script pengujian: [`scripts/load-test.js`](../../scripts/load-test.js) (Node.js built-in `fetch`, tanpa dependency tambahan).

- **Perintah:**
  ```bash
  node scripts/load-test.js --url=http://localhost:3000 --requests=200 --concurrency=20 --endpoints=/health,/
  ```
- **Konfigurasi:** Target URL `http://localhost:3000`, `200` request per endpoint, `concurrency: 20`, timeout `5000 ms`.

| Endpoint | p50 | p95 | p99 | RPS | HTTP Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `/health` | 5.63 ms | 28.5 ms | 33.04 ms | 1798.52 | 200: 200 |
| `/` | 30.23 ms | 212.65 ms | 413.2 ms | 355.21 | 200: 200 |

![Output Load Testing](screenshots/week15-load-test.png)

### Snapshot `/api/metrics` (Setelah Load Test + Verifikasi `/health` & `/ready`)

```json
{
  "total_requests": 402,
  "error_5xx": 0,
  "status_counts": { "200": 402 },
  "latency_ms": {
    "p50": 1.62,
    "p95": 102.5,
    "p99": 368.09,
    "sample_size": 402
  },
  "memory_mb": {
    "rss": 77.62,
    "heap_used": 22.41,
    "heap_total": 24.16
  }
}
```

---

## 7. Analisis Log, Error, dan Kendala

| Status | Jumlah | Keterangan |
| :--- | :--- | :--- |
| 200 OK | 400 | Seluruh request load test (`/health` dan `/`) berhasil. |
| 4xx | 0 | Tidak ada client error selama load test. |
| 5xx | 0 | Tidak ada server error selama load test. |
| Timeout | 0 | Tidak ada request melewati batas waktu `5000 ms`. |
| Network Error | 0 | Tidak ada kegagalan koneksi ke server. |

**Analisis Singkat:**
- Pengujian load testing berjalan **tanpa error** (`400/400` request sukses `200 OK`).
- Endpoint `/health` jauh lebih cepat (`p50: 5.63 ms`, `1798.52 RPS`) karena hanya mengembalikan JSON uptime tanpa akses database maupun rendering view.
- Endpoint `/` memiliki latensi lebih tinggi pada ekor distribusi (`p50: 30.23 ms`, `p95: 212.65 ms`, `p99: 413.2 ms`, `355.21 RPS`), wajar karena setiap request mengeksekusi query PostgreSQL (`zenq_db`) dan render template EJS (`index.ejs`) pada `concurrency: 20`.
- Catatan terpisah: endpoint eksternal `POST /api/chat` (Google Gemini) memiliki latensi jaringan eksternal yang lebih tinggi dibandingkan endpoint lokal, sehingga tidak dimasukkan dalam beban load testing paralel berulang.

---

## 8. Implementasi JSDoc

Dokumentasi JSDoc lengkap (deskripsi, `@param`, `@returns`) telah ditambahkan pada fungsi-fungsi inti berikut tanpa mengubah logika kode:

- **`middlewares/loggerMiddleware.js`:** `loggerMiddleware`, `getMetricsSummary`.
- **`utils/validateUtils.js`:** `cleanBody`, `validateProduct`.
- **`controllers/apiController.js`:** `safeNotify`, `getStatus`, `getProducts`, `getProductById`, `createProduct`, `updateProduct`, `deleteProduct`.
- **`scripts/load-test.js`:** `parseArgs`, `percentile`, `runEndpointTest`, `formatStatusSummary`.

Contoh implementasi JSDoc dari `utils/validateUtils.js`:
```js
/**
 * Memvalidasi data produk terhadap aturan field wajib, batas panjang teks, dan rentang numerik.
 * @param {Object<string, any>} data - Data produk yang sudah dibersihkan.
 * @returns {string[]} Daftar pesan error validasi (array kosong jika data valid).
 */
const validateProduct = (data) => {
  // Implementasi validasi
};
```

---

## 9. Ringkasan Perubahan `README.md`

`README.md` diperbarui agar sesuai dengan kondisi aktual repository:
- Memperbaiki typo `shcema.sql` menjadi `Database/schema.sql`.
- Menambahkan fitur yang benar-benar ada saat ini: autentikasi session admin (`/login`, `/logout`), bot Telegram opsional, request logging JSON dengan `X-Request-Id`, dan endpoint monitoring.
- Memperbarui daftar dependency (`express` `^5.3.0`, `nodemon` di `devDependencies`, `node-telegram-bot-api`, `express-session`, dll.).
- Memperbarui struktur direktori (`bot/`, `DOCS/tugas/`, `DOCS/uml/`, `scripts/`, `tests/`, `utils/validateUtils.js`, `utils/fileHelper.js`).
- Melengkapi contoh `.env` sesuai `.env.example` (termasuk `SESSION_SECRET` dan variabel opsional Telegram/Gemini), perintah testing Vitest, endpoint `/health`, `/ready`, `/api/metrics`, dan perintah menjalankan `scripts/load-test.js`.
