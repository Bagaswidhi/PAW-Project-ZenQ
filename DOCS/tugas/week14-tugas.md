# Implementasi Integrasi Telegram Bot pada Aplikasi Web (Pertemuan 14)

## 1. Identitas

- **Nama:** Bagas Satya Widhi
- **NIM:** 20240140170
- **Tautan repositori:** https://github.com/Bagaswidhi/PAW-Project-ZenQ
- **Tanggal pengujian:** 22 Desember 2026
- **Nama Bot Telegram:** [ZenQ Store Admin Bot] (`@zenq_store_bot`)

---

## 2. Pembuatan Bot Telegram (BotFather)

Bot dibuat melalui layanan resmi `@BotFather` dengan perintah `/newbot`. Token HTTP API disimpan secara lokal pada file `.env` dan tidak ditampilkan pada dokumentasi maupun repositori.

![Pembuatan Bot di BotFather](screenshots/week14-botfather.png)

---

## 3. Konfigurasi Environment

Kredensial integrasi disimpan pada file `.env` (terdaftar di `.gitignore`):

- `TELEGRAM_BOT_TOKEN`: Token HTTP API dari `@BotFather` (dirahasiakan).
- `TELEGRAM_CHAT_ID`: Chat ID akun Telegram admin sebagai tujuan notifikasi otomatis dan otorisasi perintah administratif.

Template variabel kosong tanpa kredensial asli disediakan pada file `.env.example` agar anggota tim lain dapat melakukan konfigurasi lokal dengan aman.

---

## 4. Integrasi Notifikasi Proses Bisnis (Web → Telegram)

Aplikasi **ZenQ Store** mengirimkan notifikasi otomatis ke Telegram Admin **setelah** operasi database PostgreSQL berhasil dijalankan pada `controllers/webController.js` dan `controllers/apiController.js` melalui *service* terpusat `services/telegram.service.js`:

- **Tambah Produk** (`POST /produk/add` & `POST /api/produk`)
- **Update Produk** (`POST /produk/edit/:id` & `PUT /api/produk/:id`) — menyertakan perbandingan perubahan harga/stok serta peringatan apabila stok habis (`0`) atau menipis (`≤ 2`)
- **Hapus Produk** (`POST /produk/delete/:id` & `DELETE /api/produk/:id`)

![Notifikasi CRUD yang Diterima di Telegram](screenshots/week14-notif-telegram.png)

---

## 5. Implementasi Bot Command & Long Polling

Bot berjalan menggunakan mekanisme **Long Polling** yang diinisialisasi satu kali di `bot/bot.js` di dalam blok `if (require.main === module)` pada `app.js` agar tidak terjadi duplikasi proses polling maupun bentrok saat pengujian otomatis (Supertest).

### A. Command `/start` (dan `/help`)
Menampilkan pesan sambutan, panduan daftar perintah, status akses pengguna, serta Chat ID.

![Pengujian Command /start](screenshots/week14-bot-command-start.png)

### B. Command `/stok` *(Khusus Admin)*
Mengambil data stok seluruh produk secara *real-time* dari PostgreSQL melalui `ProductModel.getAll()`, lengkap dengan ringkasan total model, total unit, jumlah stok habis, dan jumlah stok menipis (`≤ 2`). Akses perintah ini dibatasi oleh validasi `isAdminChat(chatId)` terhadap `TELEGRAM_CHAT_ID`.

![Pengujian Command /stok](screenshots/week14-bot-command-stok.png)

### C. Command `/cari <kata kunci>`
Mencari laptop berdasarkan nama, kategori, atau prosesor langsung dari database PostgreSQL.

![Pengujian Command /cari](screenshots/week14-bot-command-cari.png)

### D. Command `/produk <id>`
Menampilkan spesifikasi lengkap, harga, stok, rating, jumlah terjual, dan deskripsi produk berdasarkan ID dari database PostgreSQL.

![Pengujian Command /produk](screenshots/week14-bot-command-produk.png)

---

## 6. Pengujian Integrasi & Analisis Kendala

### A. Tabel Hasil Pengujian

| No | Skenario Pengujian | Ekspektasi | Hasil Aktual | Status |
|---|---|---|---|---|
| 1 | Pembuatan bot melalui `@BotFather` | Bot berhasil dibuat dan token API diperoleh | Bot aktif dan terhubung ke aplikasi melalui token di `.env` (`week14-botfather.png`) | Lulus |
| 2 | Notifikasi perubahan data produk (CRUD) ke Telegram | Setelah proses CRUD berhasil di database, notifikasi terkirim ke Telegram admin | Notifikasi edit produk diterima di Telegram (`week14-notif-telegram.png`) | Lulus |
| 3 | Kirim `/start` ke bot Telegram | Bot menampilkan sapaan, status akses, Chat ID, dan daftar perintah | Bot membalas status `Admin Terverifikasi`, Chat ID, serta panduan perintah (`week14-bot-command-start.png`) | Lulus |
| 4 | Kirim `/stok` dari akun Telegram Admin | Bot menampilkan ringkasan stok real-time dari PostgreSQL | Bot menampilkan total 5 model (45 unit) beserta harga dan status stok tiap produk (`week14-bot-command-stok.png`) | Lulus |
| 5 | Kirim `/cari lenovo` ke bot Telegram | Bot mengembalikan produk yang sesuai kata kunci dari database | Bot menampilkan hasil pencarian berisi 2 produk Lenovo (`week14-bot-command-cari.png`) | Lulus |
| 6 | Kirim `/produk <id>` ke bot Telegram | Bot menampilkan detail spesifikasi sesuai ID; tanpa ID menampilkan panduan format | /produk 1 (`week14-bot-command-produk.png`) | Lulus |
| 7 | Kosongkan `TELEGRAM_BOT_TOKEN` di `.env` (*graceful degradation*) | Aplikasi web tetap berjalan (tidak *crash*) dan mencatat peringatan di konsol | Server tetap aktif dan log peringatan token kosong tampil di terminal (`week14-notokenbot.png`) | Lulus |

### B. Bukti Pengujian Tanpa Token (`TELEGRAM_BOT_TOKEN` Kosong)

![Pengujian Aplikasi Tanpa Token Bot](screenshots/week14-notokenbot.png)

### C. Analisis Kendala & Solusi

1. **Ketidakcocokan API `node-telegram-bot-api` v2.5.0:** Saat instalasi awal, npm memasang versi `^2.5.0` yang mengubah struktur ekspor modul menjadi objek (`Api`, `Bot`, `longPoll`, dll.) sehingga memicu `TypeError: TelegramBot is not a constructor`. **Solusi:** melakukan *downgrade* ke cabang klasik `node-telegram-bot-api@0` agar kompatibel dengan pola `new TelegramBot(...)` dan *long polling*.
2. **Entitas HTML `&le;` tidak dirender Telegram pada `/stok`:** Mode `parse_mode: 'HTML'` milik Telegram tidak mengenali entitas `&le;` sehingga teks tampil mentah sebagai `(&le;2)`. **Solusi:** mengganti entitas tersebut dengan karakter Unicode langsung (`≤`).
3. **Error `404 Not Found` saat mengambil Chat ID lewat `getUpdates`:** Terjadi ketika URL hanya ditulis sampai `api.telegram.org/bot` tanpa menyambungkan token bot dan path `/getUpdates`. **Solusi:** melengkapi format URL menjadi `https://api.telegram.org/bot<TOKEN>/getUpdates` setelah mengirim pesan `/start` pertama ke bot baru.
4. **Potensi `409 Conflict` & karakter khusus HTML:** Risiko dua proses *long polling* aktif diatasi dengan menjalankan `initTelegramBot()` hanya di dalam blok `if (require.main === module)` pada `app.js`, serta penerapan fungsi `escapeHtml()` agar karakter `&`, `<`, atau `>` pada data produk tidak memicu galat *parsing* pesan Telegram.

---

## 7. Kesimpulan

Integrasi Telegram Bot pada **ZenQ Store** menggunakan mekanisme *long polling*, *service* terpusat (`services/telegram.service.js`), dan pemisahan *handler* command berjalan baik. Aplikasi mampu mengirimkan notifikasi otomatis dari proses bisnis CRUD ke Telegram admin, melayani kueri katalog real-time dari PostgreSQL melalui perintah `/start`, `/stok`, `/cari`, dan `/produk`, serta tetap stabil ketika `TELEGRAM_BOT_TOKEN` tidak tersedia.