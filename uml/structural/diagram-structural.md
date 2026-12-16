# Structural Diagrams — ZenQ Store

Dokumentasi diagram struktural (*structural diagrams*) yang memodelkan susunan kelas/modul perangkat lunak beserta arsitektur fisik penerapan (*deployment*) pada aplikasi **ZenQ Store**.

---

## 1. Class Diagram
Menggambarkan struktur modul utama beserta atribut dan *method*-nya pada arsitektur **MVC + Service Layer**, meliputi lapisan *Controller* (`WebController`, `AuthController`, `ChatController`), *Middleware & Helper* (`SecurityMiddlewares`, `ValidateProducts`), *Service* (`GeminiService`), serta *Model* (`ProductModel`, `UserModel`).

![Class Diagram ZenQ Store](../gambar/ClassDiagramZenQ.png)

---

## 2. Component & Deployment Diagram
Menggambarkan pemetaan komponen perangkat lunak di atas infrastruktur fisik yang digunakan, yaitu **Client Web Browser** (antarmuka EJS dan widget chat), **Application Server Node.js + Express**, **PostgreSQL Server** (database `zenq_store`), dan layanan eksternal **Google Cloud Platform (Google Gemini API)**.

![Component and Deployment Diagram ZenQ Store](../gambar/Component-DeploymentDiagramZenQ.png)