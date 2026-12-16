# Behavior Diagrams — ZenQ Store

Dokumentasi diagram perilaku (*behavioral diagrams*) yang menggambarkan interaksi aktor, alur aktivitas sistem, serta urutan pertukaran pesan pada aplikasi **ZenQ Store**.

---

## 1. Use Case Diagram
Menggambarkan hak akses dan fungsionalitas utama antara **Pelanggan** (pencarian katalog, detail produk, konsultasi ZenQ AI Assistant, dan eskalasi layanan pelanggan) serta **Admin Toko** (autentikasi login/logout, pengelolaan data produk CRUD, dan tindak lanjut eskalasi).

![Use Case Diagram ZenQ Store](../gambar/UseCaseZenQ.png)

---

## 2. Activity Diagram
Menggambarkan alur kerja paralel (*swimlane*) antara aktivitas **Pelanggan**, pemrosesan logika pada **Sistem Web ZenQ Store** (validasi input, pemeriksaan *prompt injection*, pemanggilan Google Gemini API, dan verifikasi akses admin), serta aktivitas **Admin Toko**.

![Activity Diagram ZenQ Store](../gambar/ActvityDiagramZenQ.png)

---

## 3. Sequence Diagram — Konsultasi ZenQ AI Assistant
Menggambarkan urutan komunikasi objek saat pelanggan mengirim pertanyaan melalui widget chat (`POST /api/chat`), mulai dari sanitasi dan pengecekan *guardrail* di `validateChatInput`, pengambilan stok *real-time* dari PostgreSQL, pemanggilan Gemini API dengan `RESPONSE_SCHEMA`, hingga penampilan kartu rekomendasi produk.

![Sequence Diagram Chat AI](../gambar/SequenceDiagramChatAI.png)

---

## 4. Sequence Diagram — Autentikasi & Manajemen Produk (Admin)
Menggambarkan alur proses autentikasi **Admin Toko** melalui `/login`, validasi hak akses sesi oleh *middleware* `requireAdmin`, pembersihan serta validasi input produk melalui `validateProducts`, hingga operasi CRUD ke database PostgreSQL.

![Sequence Diagram Admin](../gambar/SequenceDiagramAdmin.png)