# DESIGN.md — AlumniTrack Tasarım Sistemi

> Marka kimliği (isim, ses, slogan, logo hikâyesi) için ➡️ [brand.md](./brand.md) · Proje ve kurulum için ➡️ [README.md](./README.md) · Veri modeli için ➡️ [ddd.md](./ddd.md)

Bu doküman, projedeki **her sayfanın** nasıl görüneceğini belirleyen kuralları içerir. Kurallar iki kod tabanında da aynıdır:

| Kod tabanı | Sayfalar | Stil dosyası |
| :--- | :--- | :--- |
| `server/` (Express, sunucu taraflı HTML) | `/users`, `/users/:id`, `/users/new`, `/users/:id/edit`, `/announcements` ve alt sayfaları, `/` karşılama (`public/index.html`), `/about`, `/404` | `server/public/css/app.css` (tek dosya, tüm sayfalar `<link>` ile yükler) |
| `client/` (Next.js 14 + Tailwind) | `/`, `/alumni`, `/alumni/[id]`, `/mentorship`, `/jobs`, `/events`, `/admin`, `/login`, `/register`, `/verify-email` | `client/tailwind.config.ts` (token'lar) + `client/src/styles/globals.css` (bileşen sınıfları) |

İncelenen örnekler ve önce/sonra: [docs/design/references.md](./docs/design/references.md)

---

## 1. Tasarım yönü: "Accent ladder" (açık tema)

**Tek cümle:** Tek marka rengi (Beyazıt mavisi) tam gücüyle yalnızca küçük işaretlerde görünür; büyük alanları onun açık tonları boyar.

- Bu bir **uygulama arayüzüdür** (insanlar içinde çalışır: arar, filtreler, başvurur, onaylar), afiş değil. Sakin, düz, bilgi yoğun.
- Renk **veriye** gider, çerçeveye değil. Bir ekranın renkli pikselleri %3–10 arasıdır.
- Yüzeyler düzdür: dinlenen hiçbir şeyde gölge yok. Ayırma = 1 px açık çizgi **ya da** bir ton farkı.
- **Ürünün yüzü (bize ait olan):**
  1. Renk merdiveni İÜ'nün kendi mavisinden kurulur.
  2. **Mezuniyet yılı şeridi:** mezunları mezuniyet yılına göre küçük kutularla gösteren birim grafiği. Ana sayfada ve mezun dizininde görünür; hiçbir hazır şablonda yoktur.
  3. Her kişinin **baş harfli rozeti**: kişi adından türetilen sabit, açık bir ton (komşu kişiler arasında en az 60° renk farkı).

## 2. Renk

### 2.1 Açık tema (varsayılan)

```css
:root {
  --ground:       #f8f9fb;  /* sayfa zemini (mavinin en açık tonuna doğru bir adım) */
  --surface:      #ffffff;  /* kart, tablo, form */
  --raised:       #f1f3f6;  /* iç içe panel, hover satırı */
  --border:       #e4e7ec;  /* kart kenarı, tablo çizgisi */
  --rule:         #eef0f3;  /* tablo satır çizgisi */
  --control:      #cfd5dd;  /* input kenarı */
  --text:         #111827;  /* tüm metin */
  --muted:        #5b6472;  /* ikincil metin (4.5:1 üstü kontrast) */

  --accent:       #1d4f91;  /* Beyazıt mavisi: ana buton, link, aktif ikon, grafik verisi */
  --accent-hover: #173f74;
  --accent-soft:  #eef3fa;  /* aktif menü satırı, rozet zemini */
  --accent-track: #d6e2f2;  /* ilerleme izi, seçili satır */
  --accent-ink:   #12325c;  /* açık mavi zemin üstündeki yazı */

  --positive: #247b50;  --negative: #c4242a;  --warning: #92400e;
  --pill-positive-bg: #dcfce7; --pill-positive-ink: #14532d;
  --pill-negative-bg: #ffedea; --pill-negative-ink: #831c1e;
  --pill-warning-bg:  #fffbeb; --pill-warning-ink:  #92400e;
  --pill-neutral-bg:  #f1f3f6; --pill-neutral-ink:  #374151;
  --pill-accent-bg:   #eef3fa; --pill-accent-ink:   #12325c;
}
```

### 2.2 Koyu tema (client'taki tema düğmesi)

```css
.dark {
  --ground: #0e1116; --surface: #161a21; --raised: #1d222b;
  --border: #2a303b; --rule: #222731; --control: #3a4250;
  --text: #e8ebf0;   --muted: #9aa3b2;
  --accent: #7fa8e0; --accent-hover: #9dbce8;
  --accent-soft: #17243a; --accent-track: #22385a; --accent-ink: #cfe0f7;
}
```

### 2.3 Kullanım kuralları

- **Tam mavi (`--accent`) sadece:** tek dolu buton stili, linkler, aktif menü ikonu, grafik verisi, odak halkası.
- **Açık tonlar (`--accent-soft`, `--accent-track`):** aktif menü satırı, rozetler, ilerleme çubukları, seçili satır.
- **Durum renkleri** sadece durum rozetlerinde (Onaylandı / Bekliyor / Reddedildi). Büyük alan boyamaz.
- **Yasak:** gradyan (arka plan, buton, yazı), mor/çivit (violet/indigo), ikinci bir vurgu rengi ailesi, gölge ve parıltı, cam (backdrop-blur) paneller.

## 3. Tipografi

**DM Sans** — tek aile. `font-family: "DM Sans", system-ui, sans-serif`

| Rol | Boyut | Ağırlık | Nerede |
| :--- | :--- | :--- | :--- |
| Sayfa başlığı (`h1`) | 28–32 px | 700 | Her sayfada bir tane |
| Bölüm başlığı (`h2`) | 18 px | 600 | Kart ve bölüm başlıkları |
| KPI rakamı | 24 px | 600 | Özet şeridi |
| Metin | 14–15 px | 400 | Tablo, form, paragraf (okuma metni 16 px) |
| Küçük | 12–13 px | 400–500 | Tablo başlığı, açıklama, meta satırı |

- Rakamlar: tablolarda, KPI'larda ve değişen her sayıda `font-variant-numeric: tabular-nums`.
- **Cümle düzeni** ("Mezun dizini"). Tamamen büyük harfli, harf aralığı açılmış küçük etiket yok.
- Monospace sadece gerçek kod bloklarında (ör. API örnekleri).
- Başlıklar en fazla iki satır; uzarsa kelime kısaltılır.

## 4. Boşluk, ızgara, köşe

| Token | Değer |
| :--- | :--- |
| `--gap` | 24 px (yatay ve dikey tek boşluk değeri) |
| `--pad` | 24 px kart iç boşluğu (telefonda 16 px) |
| `--radius-card` | 8 px |
| `--radius-control` | 6 px (buton, input) |
| `--control-height` | 36 px (buton, input, select) |
| `--row-height` | 48 px (tek satırlı tablo satırı), 64 px (rozetli kişi satırı) |
| `--sidebar-width` | 240 px |

- İçerik alanı akışkan, iki yanda eşit 32 px kenar (telefonda 16 px).
- Kart içindeki boşluk < kartlar arası boşluk.

## 5. Kabuk (Shell): "Open plane"

```
┌────────────┬──────────────────────────────────────────────┐
│ [kemer] AlumniTrack │  Sayfa başlığı           [Ana eylem] │
│ İÜ Mezun Ağı        │  gri açıklama satırı                 │
│                     │                                      │
│ Ağ                  │  ┌───────── içerik ─────────────┐    │
│  ▣ Ana sayfa        │  │                              │    │
│  ○ Mezunlar         │  │                              │    │
│  ○ Mentorluk        │  └──────────────────────────────┘    │
│ Kariyer             │                                      │
│  ○ İlanlar          │                                      │
│  ○ Etkinlikler      │                                      │
│ Yönetim             │                                      │
│  ○ Yönetim paneli   │                                      │
│                     │                                      │
│ ─ alt: tema, giriş ─│                                      │
└─────────────────────┴──────────────────────────────────────┘
```

- **Kenar çubuğu** sayfa zemininde (`--ground`), içerikten tek 1 px çizgiyle ayrılır. Üst çubuk yok.
- Üstte işaret + iki satırlı isim. Menü 34 px aralıkla; gruplar 12–13 px gri, cümle düzeninde başlıklar ("Ağ", "Kariyer", "Yönetim").
- **Aktif menü öğesi:** `--accent-soft` zemin, `--accent-ink` yazı, ikon `--accent`. Sol renk çubuğu yok.
- İkonlar 16 px çizgi (lucide, 1.5 px kalınlık). Sunucu sayfalarında ikon yok, sadece etiket.
- Alt kısım: tema düğmesi, Giriş yap / Kayıt ol (client) veya API dokümanı / Sağlık (server).
- **Telefon (< 900 px):** kenar çubuğu 52 px üst çubuğa katlanır (işaret + sayfa adı + Menü düğmesi); menü tam ekran açılır.

## 6. Bileşenler

| Bileşen | Kural |
| :--- | :--- |
| **Buton (ana)** | `--accent` dolgu, beyaz yazı, 36 px, köşe 6 px, gölge yok. Ekranda bir tane. |
| **Buton (ikincil)** | Beyaz zemin, 1 px `--control` kenar, mürekkep yazı. |
| **Buton (tehlike)** | Beyaz zemin, `--negative` yazı ve kenar; sadece silmede. |
| **Input / select / textarea** | 36 px, 1 px `--control` kenar, odakta 2 px `--accent` halka. Etiket üstte, 13 px, 500. Kısıt (ör. "en fazla 120 karakter") alanın altında, `aria-describedby` ile bağlı. |
| **Kart** | `--surface`, 1 px `--border`, köşe 8 px, gölge yok. Başlık kartın dışında (üstünde) ya da kartın ilk satırında 18 px. |
| **Tablo** | Kart yok ya da tek kart; başlık satırı 12–13 px gri, dolgusuz; satırlar arası 1 px `--rule`; zebra yok; sayılar sağa yaslı; satır hover'da `--raised`. |
| **Rozet (pill)** | 12 px, 500, 2–8 px iç boşluk, tam yuvarlak; durum renkleri yalnızca §2.1'deki pill çiftleri. |
| **Kişi rozeti (avatar)** | 32 px (listede) / 64 px (profilde) daire, kişiye özgü açık ton + koyu baş harfler. Fotoğraf varsa fotoğraf. |
| **KPI şeridi** | Tek kart, 1 px ayraçlarla 3–5 hücre: 13 px gri etiket, 24 px rakam, 12 px açıklama ("geçen aya göre"). İkon yok, mini grafik yok. |
| **Boş durum** | Kartın çerçevesi kalır; içinde tek cümle + tek eylem: "Henüz ilan yok. İlk ilanı sen yayınla." |
| **Uyarı (alert)** | Sol 3 px durum renginde kenar değil; açık durum zemini + koyu durum yazısı, ikon/emoji yok. |

## 7. Sayfa sayfa düzen

| Sayfa | Ekranın tek sorusu | Düzen |
| :--- | :--- | :--- |
| **Karşılama** `/` (giriş yapmamış ziyaretçi) | "Burası ne, bana ne sağlar?" | Kabuksuz, tam genişlik. Dev kemer penceresi kaydırınca tüm ekrana açılır; kapı yerinde dururken 1890'lar, 1901, 1953 ve 2025 fotoğrafları geçer → mezuniyet yılı seçici (her kemer bir mezun) → canlı dizin, mentor, ilan ve etkinlik önizlemesi → üç adım → kapanış. Tek şekil: **kemer**. `components/landing/` |
| **Ana sayfa** `/` (giriş yapan) | "Ağda bu hafta ne oldu?" | Başlık satırı + KPI şeridi (mezun, açık ilan, mentor, yaklaşan etkinlik) + **mezuniyet yılı şeridi** (en büyük blok) + sağ sütun: yeni ilanlar ve yaklaşan etkinlik listesi |
| **Mezun dizini** `/alumni` | "Kimi arıyorum?" | Liste ekranı: arama + filtre çubuğu (bölüm, yıl, sektör), sayaç ("128 mezun"), rozetli kişi tablosu |
| **Mezun profili** `/alumni/[id]` | "Bu kişi kim, nasıl ulaşırım?" | Detay: nesne başlık kartı (avatar, ad, unvan, şirket, eylemler) + sekmeler + 6 sütunluk ızgara (deneyim, eğitim, yetenekler) |
| **Mentorluk** `/mentorship` | "Kim bana mentorluk yapabilir?" | Liste: mentor satırları + "Talep gönder" eylemi; kendi taleplerim sağ sütunda |
| **İlanlar** `/jobs` | "Bana uygun açık ilan var mı?" | Liste: sekmeler (Tümü / Tam zamanlı / Staj / Uzaktan), arama, ilan satırları (başlık, şirket, şehir, tür rozeti, başvuru sayısı) |
| **Etkinlikler** `/events` | "Ne zaman, nerede buluşuyoruz?" | Liste: tarih sütunu (gün büyük, ay küçük) + etkinlik bilgisi + katılımcı/kapasite ilerleme çubuğu |
| **Yönetim** `/admin` | "Onay bekleyen ne var?" | Genel bakış: KPI şeridi + doğrulama bekleyen kullanıcılar tablosu (onayla / reddet) |
| **Giriş / Kayıt** `/login`, `/register` | "Hesabıma nasıl girerim?" | Ortalanmış tek form kartı (400 px), üstte işaret + isim, altta karşı sayfaya link |
| **Kullanıcılar** `/users` (server) | "Sistemde kimler var?" | Liste: başlık + "Yeni kullanıcı" + tablo (avatar, ad, e-posta, rol rozeti, işlemler) |
| **Kullanıcı detayı** `/users/:id` (server) | "Bu kullanıcının ilanları?" | Detay: nesne başlık kartı + ilan tablosu |
| **Kullanıcı formu** `/users/new`, `/users/:id/edit` | — | 560 px form kartı |
| **Duyurular** `/announcements` (server) | "Son duyurular neler?" | Liste: kategori sekmeleri + arama + duyuru satırları (öncelik rozeti, kategori, tarih) |
| **Duyuru detayı / formu** | — | 720 px okuma sütunu / 560 px form kartı |
| **Karşılama** `public/index.html` | "Bu sunucuda neler var?" | Başlık + uç nokta tablosu (HTML sayfaları, JSON API, dokümantasyon) |
| **Hakkında** `/about` | — | 720 px okuma sütunu |
| **404** `/404` | "Neredeyim, nasıl dönerim?" | Ortada: "Bu yol Beyazıt'a çıkmıyor.", istenen yol, 3 dönüş linki |

## 8. Durumlar

- **Odak:** her tıklanabilir öğede 2 px `--accent` odak halkası (`:focus-visible`), 2 px boşlukla.
- **Hover:** buton bir ton koyulaşır; tablo satırı `--raised`; link altı çizilir.
- **Yükleniyor:** içerik kadar yer kaplayan gri bloklar değil; "Yükleniyor…" yazısı ve sabit kart çerçevesi.
- **Boş / sıfır:** sıfır `0` yazılır, eksik değer `—`. Boş liste çerçevesini korur.
- **Hata:** formda alanın altında kırmızı 13 px mesaj (API'nin `fields` cevabından); sayfa düzeyinde açık kırmızı uyarı.
- **Hareket:** sadece 120–180 ms renk/opaklık geçişleri. `prefers-reduced-motion` altında kapalı.

## 9. Erişilebilirlik

- Metin kontrastı en az 4.5:1 (mürekkep `#111827` / zemin `#f8f9fb` ≈ 16:1; mavi `#1d4f91` / beyaz ≈ 8:1; gri `#5b6472` / beyaz ≈ 6:1).
- Her sayfada tek `h1`; her bölümün başlığı var.
- Sadece ikon olan düğmelerde `aria-label`.
- Tüm kontroller klavyeyle, okuma sırasında kullanılabilir.

## 10. Yapılmayacaklar (eski tasarımdan kaldırılanlar)

| Eskiden vardı | Yerine |
| :--- | :--- |
| Mavi→çivit gradyan logo yazısı, gradyan rozetler | Düz `--text` isim, SVG kemer işareti |
| Menüde emoji (🏠 👤 📢) | Sadece etiket (server) / 16 px çizgi ikon (client) |
| Gölgeli, 12–16 px yuvarlak kartlar | Gölgesiz, 1 px kenarlı, 8 px kartlar |
| Cam efektli (blur) yapışkan üst menü | Kenar çubuğu kabuk |
| İkonlu renkli kutucuklu özellik kartları | KPI şeridi ve gerçek veri listeleri |
| Mavi + çivit + yeşil + turuncu karışık vurgular | Tek mavi ve açık tonları; durum renkleri sadece rozetlerde |
