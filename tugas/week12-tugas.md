# PPAW — Project Berkelanjutan: Pengujian Keamanan

**Project:** PAW-Project-ZenQ (ZenQ Store)

**Fitur yang diuji:** CRUD produk, pencarian katalog, halaman EJS, dan chat AI

## Metode Pengujian

Pengujian dilakukan pada aplikasi lokal. Pengujian API memakai Supertest dan mock `pool.query`, sehingga skenario invalid tidak mengubah database. Pengujian XSS pada chat memakai respons AI tiruan di browser; tidak ada payload atau cookie yang dikirim ke layanan AI. Satu produk sementara dipakai untuk mengamati sanitasi server-side dan langsung dihapus setelah pengujian (DELETE mengembalikan 200).

![Halaman katalog lokal yang digunakan untuk pengujian](screenshots/week12-katalog.png)

## 1. Validasi Input Server-Side

**Payload:** data produk lengkap dengan `harga: 1000000000000000` dan `stok: "bukan angka"`. Pengujian tambahan mengirim field wajib yang hilang, tipe nama yang salah, dan angka di atas batas kolom database.

**Hasil:** server membalas `400 Bad Request` dengan pesan validasi. API tidak memanggil query database untuk data yang ditolak. Validasi berjalan di backend, bukan hanya mengandalkan atribut form HTML. Harga dibatasi sesuai `NUMERIC(12,2)` dan stok/terjual mengikuti batas `INT` PostgreSQL.

![Payload invalid dan respons 400 dari API lokal](screenshots/week12-validation.png)

## 2. Sanitasi Input

**Input:** nama `  Week12 Sanitization Check ...  `, kategori ` Laptop Gaming `, dan deskripsi ` <b>tes</b> `.

**Hasil:** spasi awal/akhir dihapus sebelum nilai diteruskan ke model. Markup `<b>tes</b>` tetap disimpan sebagai teks data, bukan dihapus; karakter markup harus di-escape saat ditampilkan, agar data valid tidak berubah makna. Produk sementara berhasil dihapus setelah pengujian.

![Perbandingan input dan nilai yang dikembalikan server setelah trim](screenshots/week12-sanitization.png)

## 3. HTML Escaping EJS

**Payload demonstrasi aman:** `<b>apa gitu</b>`.

- `ejs.render('<%= input %>', ...)` menghasilkan `&lt;b&gt;apa gitu&lt;/b&gt;`, sehingga browser menampilkan tag sebagai teks.
- `ejs.render('<%- input %>', ...)` menghasilkan markup mentah dan browser membuat tulisan tebal.
- Template aplikasi menggunakan `<%= %>` untuk nilai produk dan pencarian. Nilai produk yang sebelumnya ditempatkan ke dalam `onclick` dipindahkan ke atribut `data-*` yang di-escape, lalu dibaca melalui event listener; data pengguna tidak lagi disisipkan sebagai kode JavaScript.

![Perbandingan output auto-escape dan raw HTML](screenshots/week12-html-escaping.png)

## 4. SQL Injection

**Payload pencarian:** `' OR '1'='1`.

**Hasil:** pencarian tidak mengubah logika query dan tidak mengembalikan seluruh katalog; halaman menampilkan hasil kosong. `ProductModel.getAll` mengirim payload sebagai nilai parameter (`$1`), bukan menyambungkannya ke teks SQL. Test integrasi memverifikasi teks query tidak memuat payload dan nilai parameter tetap berisi payload pencarian.

![Payload SQL injection di pencarian lokal dengan hasil kosong](screenshots/week12-sql-injection.png)

## 5. XSS

**Payload lokal:** `<img src=x onerror=alert(1)>` — tidak menggunakan cookie atau mengirim data keluar.

**Hasil:** payload ditampilkan sebagai teks pada pesan pengguna dan balasan chat tiruan. Browser tidak membuat elemen `<img>` dan tidak menampilkan dialog JavaScript. `formatMarkdown` melakukan escaping sebelum menambahkan format Markdown. Nilai nama/deskripsi produk pada halaman EJS juga diuji dengan payload serupa dan keluar sebagai teks.

![Payload XSS pada chat lokal; input dan balasan tetap berupa teks](screenshots/week12-xss.png)

**CSP:** aplikasi belum mengatur Content Security Policy. Escaping tetap perlindungan utama untuk output ini; CSP dapat ditambahkan sebagai pertahanan berlapis.

## Temuan dan Perbaikan

Sebelum perbaikan, deskripsi produk dari database ikut dirangkai ke dalam pesan `system` Gemini. Karena deskripsi dapat berasal dari input CRUD, instruksi yang tersimpan di dalamnya berpotensi memengaruhi model. Setelah perbaikan, instruksi sistem bersifat statis, sedangkan katalog dan pertanyaan dikirim sebagai data JSON di pesan pengguna dengan penanda tidak tepercaya. Test Gemini memakai mock; tidak ada panggilan API sungguhan.

Validasi server-side pada endpoint tambah produk API juga diperkuat agar konsisten dengan form web. Batas panjang teks dan rentang numerik mengikuti tipe kolom database.

## Hasil Otomatis

`npm run coverage` — **16 file test lulus, 117 test lulus**. Pengujian mencakup validasi, sanitasi, parameterized query, output EJS, dan pemisahan konteks katalog untuk AI. Database dan Gemini client di-mock dalam rangkaian otomatis.

Tes otomatis hanya memakai mock dan tidak membutuhkan API key atau kuota provider AI.
