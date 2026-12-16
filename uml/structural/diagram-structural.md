# Structural Diagrams — ZenQ Store

Dokumentasi diagram struktural (*structural diagrams*) yang memodelkan struktur kelas perangkat lunak, instansiasi objek saat *runtime*, pengelompokan modul fisik, serta infrastruktur penerapan (*deployment*) pada aplikasi **ZenQ Store**.

---

## 1.1 Class Diagram
Merancang cetak biru (*blueprint*) struktur statis sistem pada arsitektur **MVC + Service Layer**, meliputi lapisan *Controller* (`WebController`, `AuthController`, `ChatController`), *Middleware & Helper* (`SecurityMiddlewares`, `ValidateProducts`), *Service* (`GeminiService`), serta *Model* (`ProductModel`, `UserModel`).

![Class Diagram ZenQ Store](../gambar/ClassDiagramZenQ.png)

---

## 1.2 Object Diagram
Menggambarkan contoh nyata instansiasi (*object instances*) dari *Class Diagram* pada kondisi *runtime* tertentu untuk menguji validitas relasi data saat sesi konsultasi rekomendasi laptop dan proses validasi pembaruan katalog oleh admin berlangsung.

![Object Diagram ZenQ Store](../gambar/ObjectDiagramZenQ.png)

---

## 1.3 Component Diagram
Mengelompokkan kelas dan modul kode program ke dalam komponen perangkat lunak yang terpisah beserta ketergantungannya, mencakup komponen tampilan (*EJS Views*, *Chat Widget*), *Express Routers*, *Auth & Guardrail Middlewares*, *MVC Controllers*, *Gemini Service*, *Data Access Models*, dan *External Gemini API*.

![Component Diagram ZenQ Store](../gambar/ComponentDiagramZenQ.png)

---

## 1.4 Deployment Diagram
Memetakan penempatan artefak perangkat lunak ke dalam infrastruktur perangkat keras dan *execution environment* yang digunakan, yaitu **Client Device** (Web Browser), **Application Host Server** (Node.js + Express), **Database Server** (PostgreSQL `zenq_store`), dan **Google Cloud Infrastructure** (Gemini LLM Models).

![Deployment Diagram ZenQ Store](../gambar/DeploymentDiagramZenQ.png)