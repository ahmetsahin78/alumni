# 🎓 Alumni Tracking System

A modern, comprehensive web platform designed for universities (such as Istanbul University) and educational academies to maintain strong, lifelong connections with their graduates. This system centralizes career tracking, mentorship programs, job postings, and detailed institutional statistics under one roof.

> 🌍 **Canlı:** [alumni-tracking-client.onrender.com](https://alumni-tracking-client.onrender.com) · API: [alumni-tracking-api.onrender.com/api/health](https://alumni-tracking-api.onrender.com/api/health) · Swagger: [/api/swagger](https://alumni-tracking-api.onrender.com/api/swagger)
> (Render ücretsiz plan: 15 dk boşta kalınca uyur, ilk açılış ~1 dk sürebilir. Kurulum: [Deploy (Render)](#-deploy-render-ücretsiz-yol))

> 📊 **Veritabanı ve Veri Tasarımı Dokümantasyonu:**
> Tüm veritabanı tabloları, ER diyagramı, PK/FK kısıtlamaları ve alan spesifikasyonları için ➡️ [ddd.md (Data Design Documentation)](./ddd.md) dosyasına bakınız.

> 🎨 **Tasarım ve Marka:**
> - [brand.md](./brand.md) — isim, vaat ("Beyazıt'tan çıkan her yol burada kesişir."), slogan, ses ve üslup, kemer işareti, renk ve yazı özeti.
> - [DESIGN.md](./DESIGN.md) — tasarım sistemi: renk token'ları (açık/koyu), DM Sans tipografi, kenar çubuğu kabuğu, bileşenler ve **her sayfanın** düzeni.
> - [docs/design/references.md](./docs/design/references.md) — incelenen üç tasarım sistemi ve önce/sonra ekran görüntüleri.

---

## 🎨 Tasarım Sistemi (Hafta: Design)

**Karşılama sayfası:** giriş yapmamış ziyaretçi `/` adresinde Beyazıt kapısının kemeri üzerine kurulu bir tanıtım sayfası görür (giriş animasyonları GSAP ScrollTrigger; `prefers-reduced-motion` açıksa sabit). Fotoğraflar Wikimedia Commons'tan, kaynak ve lisansları sayfanın altında yazar.

Bu hafta **tüm sayfalar** tek bir tasarım sistemine geçirildi. Kurallar [DESIGN.md](./DESIGN.md), marka kimliği [brand.md](./brand.md) dosyasında.

| | Eski | Yeni |
| :--- | :--- | :--- |
| Renk | Mavi + çivit + yeşil + turuncu, gradyanlar | Tek marka rengi **Beyazıt mavisi** `#1d4f91` ve açık tonları |
| Yazı | Plus Jakarta Sans / sistem fontu | **DM Sans** (tek aile, `tabular-nums` rakamlar) |
| Kabuk | Cam efektli üst menü, emojili linkler | **Kenar çubuğu** (telefonda üst çubuk + menü) |
| Yüzeyler | Gölgeli, çok yuvarlak kartlar | Gölgesiz, 1 px kenarlı, 8 px kartlar |
| İmza öğe | İkonlu özellik kartları | **Mezuniyet yılı şeridi** (her kare bir mezun) ve baş harfli kişi rozetleri |

Yeniden tasarlanan sayfalar:

- **Sunucu (Express HTML):** `/users`, `/users/:id`, `/users/new`, `/users/:id/edit`, `/announcements` (+ detay, yeni, düzenle), `/index.html`, `/about`, `/404`. Ortak stil: `server/public/css/app.css`, kabuk: `server/src/views/layout.ts`.
- **İstemci (Next.js):** `/`, `/alumni`, `/alumni/[id]`, `/mentorship`, `/jobs`, `/events`, `/admin`, `/login`, `/register`. Token'lar: `client/tailwind.config.ts`, bileşen sınıfları: `client/src/styles/globals.css`, kabuk: `client/src/components/Navbar.tsx`.

---

## 🏛️ Mimari: MVC + PostgreSQL (Prisma ORM)

Proje **MVC (Model-View-Controller)** desenine göre katmanlanmıştır. Hafta 04'te modeller **In-Memory** olarak başladı; sonraki haftalarda kalıcılık **PostgreSQL + Prisma ORM** ile sağlandı. Modeller (`User.model.ts` vb.) artık doğrudan veritabanını kullanır. Veritabanına ulaşılamazsa `User`/`Announcement` modelleri geçici olarak bellek içi yedek veriye düşer (sadece demo amaçlı).

### 📐 Katmanlı Mimari Şeması

Her istek aynı katmanlardan geçer. Her katman yalnızca bir altındakini bilir:

```plaintext
 İstemci (Next.js / tarayıcı / Postman)
     │  HTTP
     ▼
 Middleware      logger → express.json → authenticate → authorize → validate        (src/middlewares)
     │
     ▼
 Route           URL + metot → controller fonksiyonu                                  (src/routes)
     │
     ▼
 Controller      isteği okur, cevabı yazar (status kodu, JSON / HTML); iş kuralı yok   (src/controllers)
     │
     ▼
 Service         iş kuralları: kayıt, şifre sıfırlama, rol değişimi, e-posta şablonu   (src/services)
     │                     │
     ▼                     ▼
 Model / Prisma     Provider (dış servis adaptörü)                                     (src/models, src/services/*/providers)
     │                     │
     ▼                     ▼
 PostgreSQL         Mailtrap (SMTP) · Telegram (HTTPS) · Gravatar (HTTPS) · Console (geliştirme)
```

Tahtadaki örnek: **Controller → Service → Provider**. `AuthController.forgotPassword` → `AuthService.forgotPassword` (token üret, veritabanına özetini yaz) → `MailService.passwordReset` (şablon) → `MailtrapProvider.send` (SMTP). Controller hangi e-posta servisinin kullanıldığını bilmez; Mailtrap'i başka bir servisle değiştirmek için yalnızca yeni bir provider yazılır.

Sayfa (MVC) tarafındaki rota haritası:

```
[İstemci / Tarayıcı]
       │
       ▼
 [Express Router] (server/src/routes)
   ├── /users                    ──► UserController          ──► UserViews (HTML)   ◄── UserModel ─┐
   ├── /api/users                ──► ApiUserController       ──► JSON               ◄── UserModel  │
   ├── /api/users/:id/jobs       ──► ApiJobController        ──► JSON               ◄── JobPostingModel
   ├── /api/jobs/:id/applications──► ApiJobController        ──► JSON               ◄── ApplicationModel
   ├── /announcements            ──► AnnouncementController  ──► AnnouncementViews  ◄── AnnouncementModel
   └── /api/announcements        ──► ApiAnnouncementController ► JSON               ◄── AnnouncementModel
                                                                                          │
                                                                    Prisma Client ◄───────┘──► PostgreSQL
```

### 🧱 Katmanların Rolleri ve Sorumlulukları

1. **Model Katmanı (`server/src/models/`)**:
   - **`User.model.ts`**: Kullanıcı/Mezun verilerini (`IUser`) Prisma üzerinden `users` tablosunda yönetir. Temel CRUD metotlarını (`findAll`, `findById`, `findByEmail`, `create`, `replace`, `patch`, `delete`, `reset`) barındırır.
   - **`Announcement.model.ts`**: Ödev görevi (Homework) kapsamında duyuruların (`IAnnouncement`) model yapısını ve CRUD işlemlerini yürütür.
   - **`JobPosting.model.ts`**: `job_postings` tablosu (kullanıcının ilanları, doğrulama, oluşturma).
   - **`Application.model.ts`**: `applications` tablosu (başvuru oluşturma, `(jobId, userId)` tekrarında `DuplicateApplicationError` → 409, iki liste).
   - Prisma şeması ve ilişkiler: `server/prisma/schema.prisma`. Tablo tasarımı: [ddd.md](./ddd.md).

2. **View Katmanı (`server/src/views/`)**:
   - Sunucu taraflı HTML (Server-Side Rendering) görünüm şablonları üretir.
   - **`layout.ts`**: Ortak responsive gezinme çubuğu (Navbar), sistem bildirimleri (Alerts), başlık ve altbilgi (Footer).
   - **`user.views.ts`**: Kullanıcı listesi (tablo & arama), kullanıcı profil detayı, yeni kullanıcı kayıt formu ve düzenleme formu.
   - **`announcement.views.ts`**: Duyuru panosu (kartlar & filtreleme), duyuru detayı, duyuru ekleme ve düzenleme arayüzü (**Homework Management Interface**).

3. **Controller Katmanı (`server/src/controllers/`)**:
   - **View Controller'lar (`UserController.ts`, `AnnouncementController.ts`)**: HTTP isteklerini karşılar, Model'den veriyi çeker ve ilgili HTML görünümünü oluşturup tarayıcıya döner veya form işlemlerinde yönlendirme (redirect) yapar.
   - **API Controller'lar (`ApiUserController.ts`, `ApiAnnouncementController.ts`, `ApiJobController.ts`)**: RESTful JSON servisleridir. Standart HTTP durum kodları (200 OK, 201 Created, 400 Bad Request, 404 Not Found, 409 Conflict) ile JSON yanıt döner.

4. **Routing Katmanı (`server/src/routes/`)**:
   - İstek URL'lerini ve HTTP metotlarını (GET, POST, PUT, PATCH, DELETE) ilgili Controller fonksiyonlarına eşler.
   - `user.routes.ts` & `announcement.routes.ts` (View rotaları).
   - `apiUser.routes.ts` & `apiAnnouncement.routes.ts` (JSON API rotaları).
   - `auth.routes.ts` & `admin.routes.ts` (giriş, kayıt, şifre sıfırlama, yönetim).

5. **Middleware Katmanı (`server/src/middlewares/`)**: Controller'dan önce çalışan ortak işler: `logger`, `authenticate` / `authorize` / `selfOrAdmin`, `validateJobPosting`, `notFound` (404), `errorHandler` (5xx + `logs/error.log`).

6. **Service Katmanı (`server/src/services/`)**: İş kuralları. Controller'lar ince kalır; kural burada yazılır ve test edilir.
   - `auth.service.ts`: kayıt, giriş, profil, şifre sıfırlama (token üretimi, süre, tek kullanım).
   - `admin.service.ts`: istatistik, kullanıcı listesi, rol değiştirme (son yönetici kuralı), silme.
   - `mail/mail.service.ts`: hangi e-postanın, hangi şablonla, kime gideceği; sağlayıcı seçimi.
   - `avatar/avatar.service.ts`: kullanıcının profil fotoğrafı adresi.

7. **Provider Katmanı (`server/src/services/*/providers`)**: Dış servislerle konuşan adaptörler. Hepsi aynı arayüzü uygular (`MailProvider`, `AvatarProvider`), böylece servis kodu değişmeden sağlayıcı değiştirilebilir.

---

## 📮 Dış Servisler (Outside Services)

| Servis | Ne için? | Katmanlar | Ayar (`server/.env`) |
| :--- | :--- | :--- | :--- |
| **Mailtrap** (Email Testing) | Hoş geldin e-postası, şifre sıfırlama bağlantısı, "şifren değişti" bildirimi, yönetim panelinden test e-postası | `AuthController` / `AdminController` → `MailService` → `MailtrapProvider` (nodemailer SMTP) | `MAILTRAP_USER`, `MAILTRAP_PASS` (+ `MAILTRAP_HOST`, `MAILTRAP_PORT`, `MAIL_FROM`, `CLIENT_URL`) |
| **Console** (yedek) | Mailtrap ayarlı değilken ve testlerde e-postayı terminale yazar, bellekte son 50 mesajı tutar | `MailService` → `ConsoleProvider` | `MAIL_PROVIDER=console` ya da Mailtrap bilgileri boş |
| **Telegram** | Yeni ilan yayınlanınca seçilen sohbete kısa bildirim (isteğe bağlı) | `ApiJobController` / `JobController` → `NotifyService` (`fetch`) | `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` (boşsa kapalı) |
| **Gravatar** | Profil fotoğrafı: e-postanın MD5 özetinden resim adresi. Hesap ya da API anahtarı gerekmez; Gravatar'ı olmayan kişide baş harfli rozet görünür | `AuthService` / `AdminService` → `AvatarService` → `GravatarProvider` | `AVATAR_PROVIDER=gravatar` (kapatmak için `none`) |

### E-posta akışları

| Ne zaman? | E-posta | Uç nokta |
| :--- | :--- | :--- |
| Kayıt olunca | "E-postanı doğrula" + 24 saat geçerli, tek kullanımlık bağlantı (`/verify-email?token=…`) | `POST /api/auth/register`, `POST /api/auth/resend-verification` |
| E-posta doğrulanınca | "AlumniTrack'e hoş geldin" + profil bağlantısı (mezunlara doğrulama notu) | `POST /api/auth/verify-email` |
| Şifremi unuttum | "Şifreni sıfırla" + 30 dakika geçerli, tek kullanımlık bağlantı (`/reset-password?token=…`) | `POST /api/auth/forgot-password` |
| Şifre değişince | "Şifren değişti" uyarısı | `POST /api/auth/reset-password` |
| Yönetim paneli | "Test e-postası" (alıcı seçilebilir) | `POST /api/admin/mail/test` (yalnızca ADMIN) |

Kurallar:
- `forgot-password` hesap olsa da olmasa da **aynı cevabı** verir (kayıtlı e-postalar dışarıdan öğrenilemez).
- **E-posta doğrulanmadan giriş yapılamaz** (doğru şifreyle bile `403`). Yeniden gönderme de hesap olsun olmasın aynı cevabı verir; aynı hesaba dakikada en fazla bir e-posta gider.
- Doğrulama ve sıfırlama token'ları 32 rastgele bayttır; veritabanına (`email_verifications`, `password_resets`) yalnızca **SHA-256 özeti** yazılır. Süresi dolmuş, kullanılmış ya da bilinmeyen token → `400`.
- E-posta gönderilemezse kayıt ve şifre işlemi yine başarılı olur, hata terminale yazılır. Yalnızca paneldeki test, sağlayıcı hatasını `502` ile gösterir.
- Hesap e-postaları **arka planda** gönderilir: kullanıcı beklemez ve `forgot-password` cevabının süresi hesabın var olup olmadığını ele vermez.
- **Dış servis çökerse uygulama çalışmaya devam eder.** Mailtrap'in her bağlantı adımında ve Telegram isteğinde sınır **5 saniye**dir; hata yalnızca terminale yazılır.
- Mailtrap ücretsiz planı arka arkaya gelen e-postaları `550 Too many emails per second` ile reddeder. `MailtrapProvider` e-postaları bir **sıraya** alır, birer birer gönderir ve reddedileni 5 / 10 / 20 saniye sonra yeniden dener.

### Mailtrap kurulumu (adım adım)

1. [mailtrap.io](https://mailtrap.io) adresinde ücretsiz hesap aç.
2. **Email Testing → Inboxes → My Inbox → SMTP Settings** sekmesine gir, *Integrations* listesinden **Nodemailer** seç.
3. Görünen `user` ve `pass` değerlerini `server/.env` dosyasına yaz:
   ```bash
   MAILTRAP_USER=xxxxxxxxxxxxxx
   MAILTRAP_PASS=xxxxxxxxxxxxxx
   ```
4. Sunucuyu yeniden başlat (`npm run dev`).
5. Yönetici olarak giriş yap → **Yönetim paneli → E-posta testi** → *Test e-postası gönder*. Rozet "Mailtrap bağlı" olmalı ve e-posta Mailtrap gelen kutusuna düşmeli.
6. `/register` ile hesap aç: doğrulama e-postası Mailtrap'te görünür. Bağlantıya tıkla, sonra giriş yap. `/forgot-password` e-postası da aynı kutuya düşer.

> Mailtrap'in test gelen kutusu e-postaları gerçek alıcıya **göndermez** (canlı sitede de). Yeni üyeyi yönetici açar: **Yönetim paneli → Kullanıcılar → E-postayı onayla**. `.env` dosyası `.gitignore` içindedir, şifreler repoya girmez.

### Telegram kurulumu (isteğe bağlı)

1. Telegram'da **@BotFather** → `/newbot` → verdiği token'ı `server/.env` içinde `TELEGRAM_BOT_TOKEN` yap.
2. Yeni bota bir mesaj yaz (ya da botu bir gruba ekle).
3. `https://api.telegram.org/bot<TOKEN>/getUpdates` adresini aç, `chat.id` değerini `TELEGRAM_CHAT_ID` yap.
4. Sunucuyu yeniden başlat ve bir ilan yayınla: mesaj sohbete düşer.

### Sağlık kontrolü (`GET /api/health`)

| Durum | Kod | Cevap |
| :--- | :--- | :--- |
| Her şey çalışıyor | `200` | `{ "status": "ok", "checks": { "database": …, "mail": …, "telegram": … } }` |
| Veritabanı ya da e-posta sunucusu cevap vermiyor | `503` | `"status": "error"`; hangisinin çöktüğü `checks` içinde yazar |

E-posta sonucu 5 dakika (hata ise 30 saniye) saklanır; her yoklamada Mailtrap'e bağlanılmaz. Ayarlanmamış Telegram hata sayılmaz.

---

## 📁 Detaylı Proje Dizin Yapısı

```plaintext
alumni-tracking-system/
├── docker-compose.yml              # PostgreSQL + server + client konteynerleri
├── .env.example                    # Kök ortam değişkenleri şablonu (docker compose okur)
├── README.md                       # Bu dosya
├── ddd.md                          # Veri tasarımı: tablolar, FK'ler, delete rule
│
├── client/                         # Frontend (Next.js 14 + Tailwind CSS)
│   └── src/app, src/components, src/lib
│
└── server/                         # Backend (Node.js + Express + TypeScript + Prisma)
    ├── .env.example                # Server ortam değişkenleri şablonu (cp ile .env yapılır)
    ├── package.json
    ├── prisma/
    │   ├── schema.prisma           # Modeller ve ilişkiler (User, JobPosting, Application, ...)
    │   ├── seed.ts                 # Tabloları doğru sırayla boşaltır, id sayaçlarını sıfırlar, örnek veri ekler
    │   └── migrations/
    │       ├── 20261014_init/                          # İlk şema
    │       ├── 20261023160000_job_postings_applications/ # job_postings INT id + applications tablosu
    │       └── 20261112100000_job_posting_rules/          # title VARCHAR(120), location/description opsiyonel
    ├── logs/                       # error.log (5xx hataları; git'e eklenmez, ilk hatada oluşur)
    ├── postman/                    # Geçersiz istek koleksiyonu (Postman'e import edilir)
    ├── public/                     # Statik sayfalar (index.html, about.html, 404.html)
    └── src/
        ├── index.ts                # Express uygulaması ve global middleware'ler
        ├── middlewares/            # logger, validateJobPosting, notFound (404), errorHandler (5xx), auth
        ├── prisma.ts               # Paylaşılan PrismaClient
        ├── test-runner.ts          # Uçtan uca testler (npm test)
        ├── models/                 # [MODEL] User, Announcement, JobPosting, Application
        ├── views/                  # [VIEW] layout, user.views (profil + ilanlar), announcement.views
        ├── controllers/            # [CONTROLLER] UserController, ApiUserController, ApiJobController, ...
        ├── routes/                 # Rota tanımları (index.ts hepsini /api altında birleştirir)
        ├── database/factories/     # user, job, application, announcement, alumni factory'leri
        ├── services/               # job, auth, event, mentorship servisleri
        ├── docs/swaggerSpec.ts     # OpenAPI 3.0 tanımları
        ├── storage/                # Hafta 03 in-memory alumni deposu
        └── types/
```

---

## 🌐 Uç Noktalar ve Rota Haritası (Endpoint Map)

### 1. Kullanıcı Modülü (User Module - Sınıf İçi Görevler)

| HTTP Metodu | Rota / URL | Katman | Açıklama |
| :--- | :--- | :--- | :--- |
| **GET** | `/users` | View | Kullanıcı listesi HTML sayfası (Arama & filtreleme destekli) |
| **GET** | `/users/new` 🔒 | View | Yeni kullanıcı oluşturma HTML formu |
| **POST** | `/users` 🔒 | View | Form verisi ile yeni kullanıcı kaydetme ve listeye yönlendirme |
| **GET** | `/users/:id` | View | Tekil kullanıcı profil detayı HTML sayfası |
| **GET** | `/users/:id/edit` 🔒 | View | Kullanıcı bilgisi düzenleme HTML formu |
| **POST** | `/users/:id/edit` 🔒 | View | Kullanıcı güncelleme formunu işleme |
| **POST** | `/users/:id/delete` 🔒 | View | Kullanıcı kaydını silme ve listeye yönlendirme |
| **GET** | `/api/users` | REST API | Tüm kullanıcıları JSON formatında getirir |
| **POST** | `/api/users` | REST API | Yeni kullanıcı oluşturur (`201 Created`; rol yalnızca Alumni / Student, `409` e-posta kayıtlı) |
| **GET** | `/api/users/:id` | REST API | ID'ye göre tekil kullanıcı JSON verisi |
| **PUT** | `/api/users/:id` 🔒 | REST API | Kullanıcıyı bütünsel olarak günceller (kendisi ya da ADMIN; rol değişmez) |
| **PATCH** | `/api/users/:id` 🔒 | REST API | Kullanıcıyı kısmi olarak günceller (kendisi ya da ADMIN; rol değişmez) |
| **DELETE** | `/api/users/:id` 🔒 | REST API | Kullanıcı kaydını siler (yalnızca ADMIN) |

> 🔒 HTML sayfalarında ekleme, düzenleme ve silme yalnızca **ADMIN** içindir (duyurularda ADMIN ve FACULTY). Giriş yoksa `/login?next=…` sayfasına yönlendirilir; oturum `HttpOnly`, `SameSite=Lax` çerezde tutulur.

### 1b. İş İlanları ve Başvurular (Jobs & Applications)

| HTTP Metodu | Rota / URL | Başarılı | Hata durumları |
| :--- | :--- | :--- | :--- |
| **POST** | `/api/users/:id/jobs` 🔒 | `201` oluşturulan ilan | `401` token yok, `403` başkasının hesabı (ADMIN hariç), `400 validation failed` (`title` zorunlu ve ≤120 karakter, `company` zorunlu; `location`/`description` opsiyonel), `404` kullanıcı yok |
| **GET** | `/api/users/:id/jobs` | `200` kullanıcının ilanları | `404` kullanıcı yok |
| **GET** | `/api/users/:id` | `200` kullanıcı + `jobs` dizisi | `404` kullanıcı yok |
| **GET** | `/users/:id` | HTML profil sayfası + ilan tablosu | `404` |
| **POST** | `/api/jobs/:id/applications` 🔒 | `201` başvuru (başvuran = token sahibi; ADMIN `{ "userId" }` ile başkası adına) | `401` token yok, `409` aynı kullanıcı ikinci kez, `404` ilan ya da kullanıcı yok |
| **GET** | `/api/jobs/:id/applications` | `200` ilana başvuranlar (kullanıcı bilgisiyle) | `404` ilan yok |
| **GET** | `/api/users/:id/applications` 🔒 | `200` kullanıcının başvuruları (ilan bilgisiyle) | `401`, `403` başkasının başvuruları, `404` kullanıcı yok |

> 🔒 = `Authorization: Bearer <token>` gerekir (bkz. [Kimlik doğrulama ve yetkilendirme](#-kimlik-doğrulama-ve-yetkilendirme-auth)). Kullanıcı id'leri UUID, ilan ve başvuru id'leri INT'tir. **Delete rule:** kullanıcı silinince ilanları ve başvuruları, ilan silinince başvuruları silinir (`ON DELETE CASCADE`, ayrıntı: [ddd.md](./ddd.md), bölüm 7b).

Hızlı deneme (seed sonrası; `<USER_ID>` için `GET /api/users` çıktısından bir id alın). En kolayı **Swagger** (`http://localhost:5001/api/swagger` → "Jobs & Applications" → *Try it out*). Terminalden denemek için:

**macOS / Linux / Git Bash:**

```bash
curl -X POST http://localhost:5001/api/users/<USER_ID>/jobs \
  -H "Content-Type: application/json" \
  -d '{"title":"Stajyer","company":"Trendyol","location":"İstanbul","description":"Yaz stajı"}'

curl -X POST http://localhost:5001/api/jobs/1/applications \
  -H "Content-Type: application/json" -d '{"userId":"<USER_ID>"}'   # 201, tekrar -> 409
```

**Windows PowerShell** (yukarıdaki `\` ve tek tırnaklı `curl` komutları Windows'ta çalışmaz):

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:5001/api/users/<USER_ID>/jobs `
  -ContentType "application/json" `
  -Body '{"title":"Stajyer","company":"Trendyol","location":"Istanbul","description":"Yaz staji"}'

Invoke-RestMethod -Method Post -Uri http://localhost:5001/api/jobs/1/applications `
  -ContentType "application/json" -Body '{"userId":"<USER_ID>"}'
```

### 1c. Middleware Hattı (Logger, Validation, 404 & 5xx Guardian)

Her istek aynı sırayla bu "hat"tan geçer; loglama, doğrulama ve hata yakalama artık her controller'da tekrar edilmez:

```plaintext
istek ─► logger ─► express.json ─► rota ─► validateJobPosting ─► controller ─► yanıt
                        │                         │                    │
                        │ bozuk JSON              │ kural ihlali       │ next(err)
                        ▼                         ▼                    ▼
               400 invalid JSON         400 validation failed    errorHandler (5xx -> logs/error.log)

hiçbir rota eşleşmezse ─► notFound (404 Guardian)
```

| Middleware | Dosya | Ne yapar? |
| :--- | :--- | :--- |
| **Logger** | `server/src/middlewares/logger.ts` | Her isteği terminale yazar: `time  method  route  status  duration` |
| **Validation** | `server/src/middlewares/validateJobPosting.ts` | İlan body'sini [ddd.md](./ddd.md) kurallarına göre kontrol eder → `400 { error: "validation failed", fields }` |
| **404 Guardian** | `server/src/middlewares/notFound.ts` | Tanımsız rota: API/Postman → `404 { error: "not found", reason }`; tarayıcı → `/404` sayfasına **redirect** |
| **5xx Guardian** | `server/src/middlewares/errorHandler.ts` | Beklenmeyen hata → `500 { error: "internal server error", errorId }`; stack trace istemciye gitmez, `server/logs/error.log` dosyasına yazılır |

Terminal log örneği:

```plaintext
10:20:30  POST    /api/users/1/jobs                 201   18 ms
10:20:31  POST    /api/users/1/jobs                 400   3 ms
10:20:35  GET     /api/nope                         404   1 ms
10:20:40  GET     /foo                              302   1 ms
```

**Geçersiz istekleri Postman'de deneme:** `server/postman/invalid-requests.postman_collection.json` dosyasını Postman → *Import* ile açın, `baseUrl` ve `userId` değişkenlerini ayarlayın (`userId` için `GET /api/users` çıktısından bir id alın) ve istekleri tek tek gönderin.

| Geçersiz istek | Beklenen yanıt |
| :--- | :--- |
| `POST /api/users/<id>/jobs` body `{}` | `400 { "error": "validation failed", "fields": { "title": ..., "company": ... } }` |
| `POST /api/users/<id>/jobs` title 121 karakter | `400` → `fields.title = "title must be at most 120 characters"` |
| `POST /api/users/<id>/jobs` body `{ title: ` (bozuk JSON) | `400 { "error": "invalid JSON" }` |
| `POST /api/users/<olmayan-id>/jobs` geçerli body | `404` kullanıcı bulunamadı |
| `GET /api/olmayan-rota` | `404 { "error": "not found", "reason": "No route matches GET /api/olmayan-rota" }` |
| Tarayıcıda `http://localhost:5001/olmayan-sayfa` | `302` → `/404?path=/olmayan-sayfa` (genel 404 sayfası) |

### 2. Duyuru Modülü (Announcement Module - Ödev Görevleri)

| HTTP Metodu | Rota / URL | Katman | Açıklama |
| :--- | :--- | :--- | :--- |
| **GET** | `/announcements` | View UI | Duyuru panosu ve yönetim arayüzü (Filtreleme & Arama) |
| **GET** | `/announcements/new` 🔒 | View UI | Yeni duyuru yayınlama formu |
| **POST** | `/announcements` 🔒 | View UI | Yeni duyuru oluşturup panoya yönlendirme |
| **GET** | `/announcements/:id` | View UI | Tekil duyuru makale görünümü |
| **GET** | `/announcements/:id/edit` 🔒 | View UI | Duyuru düzenleme formu |
| **POST** | `/announcements/:id/edit` 🔒 | View UI | Duyuruyu güncelleme |
| **POST** | `/announcements/:id/delete` 🔒 | View UI | Duyuruyu silme |
| **GET** | `/api/announcements` | REST API | Tüm duyuruları JSON formatında getirir |
| **POST** | `/api/announcements` 🔒 | REST API | Yeni duyuru ekler (`201 Created`) |
| **GET** | `/api/announcements/:id` | REST API | Tekil duyuru JSON verisi |
| **PUT** | `/api/announcements/:id` 🔒 | REST API | Duyuruyu bütünsel olarak günceller |
| **PATCH** | `/api/announcements/:id` 🔒 | REST API | Duyuruyu kısmi olarak günceller |
| **DELETE** | `/api/announcements/:id` 🔒 | REST API | Duyuruyu siler |

### 3. Sistem & Ders İçi Temel Uç Noktalar (Whiteboard Rotaları)

| HTTP Metodu | Rota / URL | Açıklama | Beklenen Yanıt Örneği |
| :--- | :--- | :--- | :--- |
| **GET** | `/` | Temel kök kontrol yanıtı | `"ok"` |
| **GET** | `/hello` | Statik karşılama mesajı | `"Hello, World!"` |
| **GET** | `/hello/:name` (veya `/hello/{name}`) | Dinamik karşılama mesajı | `/hello/emre` ➡️ `"Hello, Emre!"` |
| **GET** | `/sum/:number1/:number2` | İki sayıyı toplama rotası | `/sum/15/27` ➡️ `"42"` |
| **GET** | `/api/swagger` (veya `/api-docs`) | Swagger UI Etkileşimli API Dokümantasyonu | HTML Arayüzü |
| **GET** | `/api/swagger.json` | OpenAPI 3.0 Ham JSON Spesifikasyonu | JSON |
| **GET** | `/api/health` | Sağlık: veritabanı, e-posta, Telegram, uptime, RAM (`200` / `503`) | JSON |
| **GET** | `/api/home` | Ana sayfadaki sayılar ve listeler (veritabanından; e-posta içermez) | JSON |
| **GET** | `/404` | Genel 404 sayfası (tanımsız sayfalar buraya yönlendirilir) | HTML, `404` |

---

## 🔑 Kimlik Doğrulama ve Yetkilendirme (Auth)

**Authentication** "kimsin?" sorusunu, **authorization** "bunu yapmaya yetkin var mı?" sorusunu cevaplar. Kullanıcılar, roller ve yetki matrisi: [ddd.md → Kullanıcılar ve roller](./ddd.md#-kullanıcılar-ve-roller-authentication--authorization).

```plaintext
Client                                         Server
  │  POST /api/auth/login {email, password}  ──►  şifre bcrypt ile karşılaştırılır
  │  ◄──  200 { token, user }                     JWT imzalanır (id, email, role, jti; 1 saat)
  │
  │  GET /api/... + Authorization: Bearer <token> ──►  authenticate  (401: yok / geçersiz / çıkış yapılmış)
  │                                                    authorize([ADMIN])  (403: rol yetmiyor)
  │  ◄──  200 cevap                                    controller
  │
  │  POST /api/auth/logout  ──►  token'ın jti'si iptal listesine; aynı token artık 401
```

### Uç noktalar

| Metot | Rota | Erişim | Açıklama |
| :--- | :--- | :--- | :--- |
| **POST** | `/api/auth/register` | herkes | Kayıt: `firstName`, `lastName`, `email`, `password` (≥8, harf + rakam), `role` (`STUDENT`/`ALUMNI`), `department`, `graduationYear`, `company?`, `headline?`, `location?`, `acceptTerms: true` → `201 { user }` + doğrulama e-postası, `400 validation failed`, `409` e-posta kayıtlı |
| **POST** | `/api/auth/verify-email` | herkes | `{ token }` → `200`, `400` bağlantı geçersiz / süresi dolmuş / kullanılmış |
| **POST** | `/api/auth/resend-verification` | herkes | `{ email }` → her durumda aynı `200` cevabı |
| **POST** | `/api/login` (= `/api/auth/login`) | herkes | `{ email, password }` → `200 { token, user }`, `401` e-posta ya da şifre hatalı, `403` e-posta doğrulanmamış |
| **POST** | `/api/auth/logout` | 🔒 giriş | Token'ı iptal eder |
| **GET** | `/api/me` (= `/api/auth/me`) | 🔒 giriş | Giriş yapan kullanıcı (ilan ve başvuru sayılarıyla) |
| **PATCH** | `/api/auth/me` | 🔒 giriş | Kendi profilini düzenler |
| **POST** | `/api/auth/forgot-password` | herkes | `{ email }` → sıfırlama bağlantısı e-postayla gider (hesap yoksa da aynı `200` cevabı) |
| **POST** | `/api/auth/reset-password` | herkes | `{ token, password }` → `200` şifre değişti, `400` bağlantı geçersiz / süresi dolmuş / kullanılmış |
| **GET** / **POST** | `/api/admin/mail/status`, `/api/admin/mail/test` | 🔒 ADMIN | Aktif e-posta sağlayıcısı, test e-postası (`{ to? }`) |
| **GET** | `/api/admin/users?search=&role=` | 🔒 ADMIN | Kullanıcı listesi |
| **PATCH** | `/api/admin/users/:id/role` | 🔒 ADMIN | `{ role }` → rol ver / al (`409` son yönetici) |
| **PATCH** | `/api/admin/users/:id/verify` | 🔒 ADMIN | `{ isVerified }` → doğrula / kaldır |
| **PATCH** | `/api/admin/users/:id/approve-email` | 🔒 ADMIN | E-postası ulaşmayan üyeyi elle onayla; üye giriş yapabilir |
| **DELETE** | `/api/admin/users/:id` | 🔒 ADMIN | Kullanıcıyı sil (`409` kendini silemezsin) |
| **GET** | `/api/admin/statistics`, `/api/admin/verifications` | 🔒 ADMIN | Panel özeti, doğrulama bekleyenler |

### Middleware (`server/src/middlewares/auth.ts`)

| Middleware | Ne yapar? |
| :--- | :--- |
| `authenticate` | `Bearer` token'ı doğrular, iptal edilmiş mi bakar, kullanıcıyı ve **güncel rolünü veritabanından** okuyup `req.user`'a koyar. Hata → `401 { error: "unauthorized" }` |
| `authorize([roller])` | `req.user.role` listede değilse `403 { error: "forbidden" }` |
| `selfOrAdmin("id")` | `/:id` giriş yapan kullanıcının kendisi değilse (ve ADMIN değilse) `403` |
| `pageAuth([roller])` | HTML sayfaları: oturum çerezine bakar; giriş yoksa `/login`, rol yetmiyorsa 403 sayfası |

Örnek: `POST /api/users/:id/jobs` → `authenticate` → `selfOrAdmin` → `validateJobPosting` → controller.

### Client tarafı

| Parça | Dosya | Görev |
| :--- | :--- | :--- |
| Oturum | `client/src/lib/auth.tsx` | `AuthProvider` / `useAuth()`: token `localStorage`'da, açılışta `GET /auth/me` ile doğrulanır, `signOut()` sunucuda token'ı iptal eder. Token'ın süresi (1 saat) sayfa açıkken dolarsa `lib/api.ts` girişe yönlendirir |
| Sayfa koruması | `client/src/components/RequireAuth.tsx` | Giriş yoksa `/login?next=…`, rol uygun değilse 403 kartı |
| Dinamik menü | `client/src/components/Navbar.tsx` | Menü öğeleri role göre: ziyaretçi → herkese açık sayfalar; giriş → Mentorluk, Profilim, Başvurularım; ALUMNI/FACULTY/ADMIN → İlanlarım; ADMIN → Yönetim paneli. Altta ad, rol ve **Çıkış yap** |
| Kayıt / giriş | `/register`, `/login` | Alan hataları sunucunun `fields` cevabından, alanın altında gösterilir; girişten sonra role göre yönlendirme (`ADMIN` → `/admin`, diğerleri → `/me`) |
| Kullanıcıya özel sayfalar | `/me`, `/me/applications`, `/me/jobs` | Profilim (görüntüle + düzenle), Başvurularım, İlanlarım (+ yeni ilan) |
| Yönetim paneli | `/admin` (yalnızca ADMIN) | Özet, doğrulama bekleyenler, **kullanıcılar ve roller** tablosu: ara, rol değiştir, doğrula, sil |

> Menüde bir bağlantının görünmemesi güvenlik değildir; aynı kurallar sunucuda `authorize` / `selfOrAdmin` ile de uygulanır. Doğrudan API'ye istek atan biri de 401/403 alır.

### Yönetici hesabı

Canlı ortamda ilk yönetici `ADMIN_EMAIL` ve `ADMIN_PASSWORD` değişkenlerinden açılır: sunucu başlarken bu hesap yoksa oluşturur, varsa dokunmaz.

Seed iki yönetici oluşturur (şifre: `Password123!`):

| Hesap | Rol |
| :--- | :--- |
| `ahmet.sahin@istanbul.edu.tr` (Ahmet Şahin, proje sahibi) | `ADMIN` |
| `admin@istanbul.edu.tr` (Sistem Yöneticisi) | `ADMIN` |

Diğer seed hesapları: `emre.akadal@istanbul.edu.tr` (FACULTY), `elif.kaya@istanbul.edu.tr` (ALUMNI), `can.ozturk@istanbul.edu.tr` (STUDENT). Giriş sayfasındaki **Demo hesapları** düğmeleri formu doldurur.

Kendi kaydettiğin bir hesabı yönetici yapmak için (`server/` klasöründe):

```bash
npm run make-admin -- senin@e-postan.com
```

Sonraki yöneticiler yönetim panelinden (`/admin` → Kullanıcılar ve roller → Rol) atanır.

---

## 🛠️ Kurulum ve Çalıştırma (sıfırdan, adım adım)

**Gerekenler:** Node.js 20+, npm, Git ve Docker Desktop (veritabanı için). Docker yerine kendi PostgreSQL 16 kurulumunuzu da kullanabilirsiniz (aşağıda not var).

> Komutlar macOS/Linux terminali ve Windows **PowerShell** için aynıdır. (Eski `cmd.exe` kullanıyorsanız `cp` yerine `copy` yazın.)

### 1. Clone

```bash
git clone https://github.com/ahmetsahin78/alumni-tracking-system.git
cd alumni-tracking-system
```

### 2. Install

```bash
cd server
npm install
```

`npm install` sonunda Prisma Client otomatik üretilir. Üretilmezse: `npx prisma generate`.

### 3. `.env` dosyası

```bash
# hâlâ server/ klasöründesiniz
cp .env.example .env
```

Şablondaki `DATABASE_URL` (`postgres` / `postgres` @ `localhost:5432` / `alumni_db`), `docker-compose.yml` içindeki Postgres ile birebir aynıdır, değiştirmeden çalışır. Kendi Postgres'inizi kullanıyorsanız sadece `DATABASE_URL`'i düzenleyin. `.env` git'e eklenmez (`.gitignore`).

### 4. Database'i başlat

```bash
# proje kök klasöründen sadece veritabanı konteynerini açın
cd ..
docker compose up -d postgres
docker compose ps          # alumni_postgres "healthy" olana kadar birkaç saniye bekleyin
cd server
```

*Docker yoksa:* kendi PostgreSQL'inizde `alumni_db` adında bir veritabanı oluşturup `.env` içindeki `DATABASE_URL`'i ona göre güncelleyin.

### 5. Migrate (ve Prisma Client'ı üret)

```bash
npx prisma migrate deploy
npx prisma generate
```

`prisma generate`, şemadaki modellere (`Application` vb.) göre Prisma Client'ı yeniden üretir. Daha önce `npm install` yapılmış bir klasörde (ör. `git pull` sonrası) bu adım atlanırsa seed `Property 'application' does not exist` hatası verir.

Bu komut `prisma/migrations/` altındaki iki migration'ı sırayla uygular: `init` ve `job_postings_applications`. Şemayı kendiniz değiştirdiğinizde yeni migration üretmek için `npm run prisma:migrate` (`prisma migrate dev`) kullanın.

### 6. Seed

```bash
npm run prisma:seed
```

Seed tabloları FK sırasına göre (önce `applications`, en son `users`) boşaltır, INT id sayaçlarını 1'e sıfırlar ve örnek kullanıcı, ilan ve başvuru ekler. Tekrar tekrar çalıştırılabilir. Her seferinde ilk ilanın id'si `1` olur.

> Her şeyi silip baştan kurmak için: `npx prisma migrate reset` (migration'ları yeniden uygular ve seed'i otomatik çalıştırır).

### 7. Start

```bash
npm run dev
```

Sunucu **`http://localhost:5001`** adresinde açılır:
- 👤 Kullanıcılar (HTML): [http://localhost:5001/users](http://localhost:5001/users). Bir kullanıcıya tıklayınca profilinde **iş ilanları** listelenir.
- 🔌 Kullanıcılar API: [http://localhost:5001/api/users](http://localhost:5001/api/users)
- 📢 Duyurular: [http://localhost:5001/announcements](http://localhost:5001/announcements)
- 📖 Swagger: [http://localhost:5001/api/swagger](http://localhost:5001/api/swagger)
- 💚 Sağlık: [http://localhost:5001/api/health](http://localhost:5001/api/health)

### 8. Testler

```bash
npm test
```

Testler kullanıcı, duyuru, view ve swagger uçlarına ek olarak, veritabanı bağlıyken **jobs ve applications** akışını da sınar: 201/400/404, `GET /api/users/:id` içindeki `jobs`, başvuruda 201/409/404, iki liste, profil sayfası ve delete rule (cascade). Sonda `0 FAILED` görmelisiniz.

Testler e-posta doğrulama (süresi dolmuş, kullanılmış, eski bağlantı), yetkisiz yazma istekleri, Telegram ve e-posta sunucusu çökmesi durumlarını da sınar. GitHub Actions her push'ta aynı testleri boş bir PostgreSQL üzerinde çalıştırır.

### (Opsiyonel) Frontend

```bash
cd ../client
npm install
npm run dev      # http://localhost:3000
```

### 🧯 Sık Karşılaşılan Hatalar

| Hata | Sebep / Çözüm |
| :--- | :--- |
| `P1000: Authentication failed` | `server/.env` içindeki kullanıcı/şifre, çalışan Postgres ile uyuşmuyor. Docker kullanıyorsanız şablondaki `postgres:postgres` değerini değiştirmeyin. |
| `P1001: Can't reach database server at localhost:5432` | Postgres çalışmıyor: `docker compose up -d postgres`. |
| `port 5432 is already allocated` | Bilgisayarda başka bir Postgres çalışıyor. Onu durdurun ya da kök `.env`'de `DB_PORT=5433` yapıp `DATABASE_URL`'deki portu da `5433` yapın. |
| `@prisma/client did not initialize yet` ya da `Property 'application' does not exist on type 'PrismaClient'` | Prisma Client eski şemaya göre üretilmiş: `npx prisma generate` çalıştırın. |
| `The table "public.applications" does not exist` | Migration uygulanmamış: `npx prisma migrate deploy`. |

---

## 🚀 Deploy (Render, ücretsiz yol)

İki ücretsiz servis kullanılır. **Render.com** uygulamayı çalıştırır, **Neon** veritabanını tutar.

- Proje PostgreSQL kullandığı için veritabanı olarak Postgres sunan Neon seçildi. Tahtadaki MySQL → TiDB Cloud yolu, MySQL projeleri için.
- Render'ın kendi ücretsiz veritabanı 30 gün sonra siliniyor. Bu yüzden veritabanı Render'da değil.

Yerelde servisleri `docker-compose.yml` tanımlıyor. Render'da bu işi kökteki [`render.yaml`](render.yaml) yapıyor (Blueprint):

| docker-compose.yml | render.yaml | Adres |
| :--- | :--- | :--- |
| `postgres` | (yok, Neon kullanılıyor) | Neon bağlantı adresi |
| `server` | `alumni-tracking-api` | `https://alumni-tracking-api.onrender.com` |
| `client` | `alumni-tracking-client` | `https://alumni-tracking-client.onrender.com` |

**Kurulum (bir kez yapılır):**

1. **Neon'da veritabanı aç.**
   - [neon.tech](https://neon.tech)'e GitHub hesabınla gir ve yeni bir proje oluştur (bölge: Frankfurt).
   - *Connect* ekranında **Connection pooling** seçeneğini kapat.
   - Görünen `postgresql://...?sslmode=require` adresini kopyala. Bu adres `DATABASE_URL` olacak.
2. **Tabloları ve demo verileri yükle.** Kendi bilgisayarında, `server/` klasöründe çalıştır:
   ```bash
   DATABASE_URL="<neon adresi>" npx prisma migrate deploy
   DATABASE_URL="<neon adresi>" npm run prisma:seed
   ```
   Dikkat: Seed komutu veritabanındaki tüm verileri silip demo verileri yeniden yükler. Sadece ilk kurulumda çalıştır.
3. **Render'da Blueprint oluştur.**
   - [render.com](https://render.com)'a GitHub hesabınla gir.
   - **New → Blueprint** menüsünden bu repoyu seç. Render `render.yaml` dosyasını okur ve iki servisi listeler.
   - Panelden girilmesi gereken değerleri doldur: `DATABASE_URL` (1. adımdaki adres), `MAILTRAP_USER` ve `MAILTRAP_PASS` (`server/.env`'deki değerler). `ADMIN_EMAIL` + `ADMIN_PASSWORD` (ilk yönetici) ve `TELEGRAM_*` isteğe bağlıdır.
   - Blueprint daha önce kurulduysa Render yeni değişkenleri sormaz: API servisi → **Environment** sekmesinden elle eklenir.
   - `JWT_SECRET` değerini Render kendisi rastgele üretir.
4. **Deploy'u başlat.** **Apply** dedikten sonra Render iki servisi kurar.
   - API her açılışta önce `prisma migrate deploy` çalıştırır (`server/scripts/start.js`), sonra istek kabul eder. Veritabanı uyuyorsa birkaç kez dener.
5. **Kontrol et.**
   - `https://alumni-tracking-api.onrender.com/api/health` adresi `200` dönmeli.
   - Site `https://alumni-tracking-client.onrender.com` adresinde açılır. Demo hesaplar yerel kurulumla aynıdır.

Sonrası otomatik: `main`'e yapılan push'ta önce GitHub Actions çalışır (testler, Docker imajı, `/api/health`). **Hepsi yeşilse** Render iki servisi yeniden deploy eder.

**Bilinmesi gerekenler:**
- **Uyku modu:** Ücretsiz servisler 15 dakika istek gelmezse uyur. İlk istek 30–60 saniye sürebilir.
- **Servis adı:** Render'da servis adı başkası tarafından alınmışsa adresler farklı çıkar. O durumda şunları güncelleyip yeniden deploy et:
  - client servisinde `NEXT_PUBLIC_API_URL`
  - api servisinde `CLIENT_URL`
- **Loglar:** `logs/error.log` Render'da kalıcı değil, her deploy'da silinir. Hatalara Render panelindeki **Logs** sekmesinden bakılır.

---

## 🔐 Ortam Değişkenleri (Environment Variables)

- **`JWT_SECRET`**, **`JWT_EXPIRES_IN`** (`server/.env`): token imzalama anahtarı ve süresi (varsayılan `1h`). Gerçek ortamda uzun, rastgele bir `JWT_SECRET` kullanın.
- **`server/.env`**: `npm run dev`, Prisma CLI ve seed bunu okur. `server/.env.example`'dan kopyalanır (adım 3).
- **`ADMIN_EMAIL`**, **`ADMIN_PASSWORD`**, **`TELEGRAM_BOT_TOKEN`**, **`TELEGRAM_CHAT_ID`** (`server/.env`, isteğe bağlı): ilk yönetici ve ilan bildirimi.
- **Kök `.env`** (opsiyonel): sadece `docker compose` okur (DB kullanıcı/şifre/port). Yoksa varsayılanlar kullanılır: `postgres` / `postgres` / `alumni_db` / `5432`. Oluşturmak için kök dizinde `cp .env.example .env`.
- `.env` dosyaları `.gitignore` içindedir. Repoda yalnızca hassas bilgi içermeyen şablonlar (`.env.example`, `.example.env`) bulunur.

---

## ✅ Sınav Öncesi Kontrol: "README'den Kurulum" Testi

Amaç: bir sınıf arkadaşının projeyi **sadece bu README'yi** takip ederek sıfırdan kurabilmesi (clone → install → .env → database → migrate → seed → start).

- **Bulunan ilk takılma noktası:** Önceki README'de yerel kurulum sadece `npm install` + `npm run dev`'den ibaretti. `.env`, veritabanı, migrate ve seed adımları yoktu. Ayrıca `server/.env.example` şifre olarak `your_secure_password_here` içeriyordu, Docker'daki Postgres ise `postgres` şifresiyle açılıyordu. Bu yüzden şablonu kopyalayan biri `prisma migrate` adımında **`P1000: Authentication failed`** hatası alıyordu.
- **İkinci takılma noktası:** Projeyi daha önce kurmuş biri `git pull` sonrası sadece `migrate deploy` + seed çalıştırdığında Prisma Client eski şemayla kalıyordu ve seed `Property 'application' does not exist` hatası veriyordu. Çözüm olarak 5. adıma `npx prisma generate` eklendi.
- **Üçüncü olası takılma:** README'deki `curl` örnekleri Windows cmd/PowerShell'de çalışmıyordu. PowerShell karşılıkları ve Swagger yolu eklendi.
- **Düzeltme:**
  - Kurulum bölümü yukarıdaki 7 adımlı sıraya getirildi.
  - `server/.env.example` ve `server/.example.env` içindeki bağlantı bilgileri `docker-compose.yml` varsayılanlarıyla eşitlendi.
  - Seed script'i tek seferlik çalışan `ts-node` ile çalıştırılıyor.
  - `prisma migrate reset` için `"prisma": { "seed": ... }` ayarı eklendi.
  - Hata tablosu eklendi.

---

## 🐳 Docker ile Başlatma ve Veri Kalıcılığı ("The Forgetting Test")

Sistem, çoklu konteyner mimarisini yönetmek ve veritabanı kalıcılığını sağlamak için `docker-compose.yml` kullanır:

```bash
# 1. Konteynerleri inşa et ve başlat (tablolar açılışta otomatik oluşur)
docker compose up --build -d

# 2. Başlangıç verilerini (Seed) yükle
docker compose exec server npm run prisma:seed
```

### 🧪 "The Forgetting Test" Doğrulama Adımları:
1. **Kayıt Oluştur:** [http://localhost:5001/users](http://localhost:5001/users) veya `/api/users` üzerinden yeni bir mezun kaydı ekleyin.
2. **Konteynerleri Kapat:** `docker compose down` komutunu çalıştırın. (Konteynerler ve ağ durdurulur; ancak `alumni_tracking_postgres_data` hacmi korunur).
3. **Konteynerleri Yeniden Başlat:** `docker compose up -d` komutu ile tekrar ayağa kaldırın.
4. **Kayıt Kontrolü:** [http://localhost:5001/users](http://localhost:5001/users) adresini açtığınızda oluşturduğunuz kaydın silinmediğini ve eksiksiz durduğunu doğrulayın.

---

> 📖 **Veri Modeli Detayları:** Tablolar ve ilişkiler için ➡️ [ddd.md](./ddd.md) dokümanını inceleyebilirsiniz.
