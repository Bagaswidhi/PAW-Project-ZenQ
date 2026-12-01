# Tugas Praktikum 11 — Unit Testing & Integration Testing

- **Project:** PAW-Project-ZenQ (ZenQ Store)
- **Nama / NIM:** Basna Yanti Djakiman / 20240140238
- **Test runner:** Vitest + Supertest, coverage provider `@vitest/coverage-v8`

## Cara Menjalankan

```bash
npm install
npm run test:unit          # unit testing
npm run test:integration   # integration testing
npm run coverage           # semua test + code coverage
```

Semua test memakai **mock**: koneksi database (`pool.query`) dan client Gemini diganti tiruan,
sehingga test tidak membutuhkan PostgreSQL, tidak membutuhkan API key, dan tidak merusak data aplikasi utama.

## Struktur Testing

```text
tests/
├── unit/
│   ├── controllers/   apiController, chat.controller, webController
│   ├── models/        productModel (query SQL dengan pool.query di-mock)
│   ├── services/      gemini.service (client Gemini di-mock)
│   └── utils/         validateProducts, dateFormatter, filehelper,
│                      loggerMiddleware, validateChatInput
├── integration/
│   ├── products.test.js   request -> route -> logger -> controller -> model -> response
│   ├── chat.test.js       request -> validateChatInput -> controller -> service Gemini -> response
│   └── web.test.js        request -> webRoutes -> webController -> model -> render EJS
├── fixtures/          data produk contoh + helper req/res tiruan
└── setup/             test-setup.js (NODE_ENV=test, API key dikosongkan)
```

## Screenshot 1 — Unit Testing

Perintah: `npm run test:unit`

![Hasil Unit Testing](screenshots/unit-test.png)

Unit test menguji fungsi secara terpisah: validasi data produk, guardrail input chat
(pesan kosong, terlalu panjang, prompt injection), logger, controller (status 200/201/400/404/500),
query SQL di model, dan parsing balasan Gemini termasuk fallback ke model cadangan.

## Screenshot 2 — Integration Testing

Perintah: `npm run test:integration`

![Hasil Integration Testing](screenshots/integration-test.png)

Integration test mengirim HTTP request sungguhan ke aplikasi Express memakai Supertest, lalu memeriksa
HTTP response. Skenario yang diuji: CRUD `/api/produk` (berhasil, data tidak valid, data tidak ditemukan,
database error), fitur Chat AI `/api/chat` (berhasil, validasi gagal, prompt injection, kuota habis),
dan halaman web EJS (katalog, detail, 404, tambah/edit/hapus produk).

## Screenshot 3 — Code Coverage

Perintah: `npm run coverage`

![Hasil Code Coverage](screenshots/coverage.png)

| Metrik | Hasil |
| :--- | :--- |
| Statements | 97.24% |
| Branches | 95.27% |
| Functions | 95.83% |
| Lines | 97.42% |

Bagian yang belum tercakup: blok `app.listen()` di `app.js`, karena saat testing server sengaja
tidak dijalankan (Supertest memakai objek `app` langsung).
