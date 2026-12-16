# Behaviour Diagrams — ZenQ Store

Dokumentasi diagram perilaku (*behaviour diagrams*) yang memodelkan interaksi pengguna, alur aktivitas bisnis, pertukaran pesan antar-objek, serta perubahan status sesi pada aplikasi **ZenQ Store**.

---

## 2.1 Use Case Diagram
Memetakan batasan sistem beserta fungsionalitas utama antara aktor **Pelanggan** (pencarian katalog, detail spesifikasi, konsultasi ZenQ AI Assistant, dan eskalasi layanan pelanggan) serta aktor **Admin Toko** (autentikasi login/logout, pengelolaan data produk CRUD, dan tindak lanjut eskalasi).

![Use Case Diagram ZenQ Store](../gambar/UseCaseZenQ.png)

---

## 2.2 Activity Diagram
Merinci alur kerja paralel (*swimlane*) antara aktivitas **Pelanggan**, pemrosesan logika pada **Sistem Web ZenQ Store** (validasi input, pemeriksaan *prompt injection*, pengambilan stok *real-time* + pemanggilan Gemini API, dan otorisasi admin), serta aktivitas **Admin Toko**.

![Activity Diagram ZenQ Store](../gambar/ActvityDiagramZenQ.png)

---

## 2.3 Sequence Diagram

### A. Sequence Diagram — Konsultasi ZenQ AI Assistant
Memetakan urutan komunikasi antar-objek saat pelanggan mengirim pertanyaan melalui widget chat (`POST /api/chat`), mulai dari validasi keamanan pada `validateChatInput`, pengambilan katalog dari PostgreSQL, pemanggilan Google Gemini API dengan `RESPONSE_SCHEMA`, hingga penampilan kartu rekomendasi produk.

![Sequence Diagram Chat AI](../gambar/SequenceDiagramChatAI.png)

### B. Sequence Diagram — Autentikasi & Manajemen Produk (Admin)
Memetakan urutan komunikasi saat **Admin Toko** melakukan proses autentikasi melalui `/login`, verifikasi hak akses sesi oleh *middleware* `requireAdmin`, pembersihan serta validasi input produk melalui `validateProducts`, hingga operasi CRUD ke database PostgreSQL.

![Sequence Diagram Admin](../gambar/SequenceDiagramAdmin.png)

---

## 2.4 State Machine Diagram
Mendefinisikan perubahan status (*state*) objek sesi **ZenQ AI Chat Widget** akibat kejadian (*event*) tertentu selama siklus hidupnya, mulai dari tertutup, siap menerima pesan, validasi input, pemrosesan API Gemini, penanganan *error*, hingga transisi eskalasi admin setelah 2 kali gagal paham.

![State Machine Diagram ZenQ Store](../gambar/StateMachineChatAIZenQ.png)