# Marka Kılavuzu — AlumniTrack

> Teknik tasarım kuralları (renk kodları, tipografi ölçüleri, bileşenler, sayfa sayfa düzen) için ➡️ [DESIGN.md](./DESIGN.md).
> Proje mimarisi ve kurulum için ➡️ [README.md](./README.md).

---

## 1. İsim

**AlumniTrack** — *İstanbul Üniversitesi Mezun Ağı*

- **Alumni** (Latince "mezunlar") + **Track** (iz, yol, takip). İsim iki şeyi birden söyler: mezunların *izini sürmek* ve her mezunun kendi *yolunu* göstermek.
- Arayüzde her zaman iki satır birlikte kullanılır: üstte `AlumniTrack`, altında daha küçük ve gri `İstanbul Üniversitesi Mezun Ağı`. Tek başına "AlumniTrack" kısaltması yalnızca dar ekranlarda (telefon üst çubuğu) kullanılır.
- Yazım: tek kelime, iki büyük harf (`AlumniTrack`). "Alumni Track", "ALUMNITRACK", "alumnitrack" kullanılmaz.

## 2. Vaat (tek cümle)

**"Beyazıt'tan çıkan her yol burada kesişir."**

Üniversitenin tarihi kapısı Beyazıt'tan mezun olan herkes farklı bir yöne gider: bir şirkete, başka bir şehre, başka bir ülkeye. AlumniTrack bu yolları yeniden bir araya getirir: mezun bulur, mentor bulur, iş bulur, etkinlikte buluşur.

### Slogan (kısa kullanım)

**"Mezun oldun, ağdan çıkmadın."**

Kayıt ekranında, e-postalarda ve sosyal medya profillerinde kullanılır.

## 3. Kime konuşuyoruz?

| Kitle | Ne istiyor? | Onlara ne diyoruz? |
| :--- | :--- | :--- |
| **Son sınıf öğrencisi** | Staj, ilk iş, yol gösterecek biri | "Senden önce bu yoldan geçen 4 mezun şu an mentorluk veriyor." |
| **Yeni mezun (0–5 yıl)** | İş ilanı, ağ kurmak | "Bu hafta 3 yeni ilan, ikisi senin bölümünden." |
| **Deneyimli mezun** | Geri vermek, işe alım yapmak | "Ekibine İÜ'lü birini al: ilanını yayınla, başvuranları gör." |
| **Yönetici / fakülte** | Ağın sağlığını görmek | "Bu dönem 12 doğrulama bekliyor." |

## 4. Ses ve üslup

**Bir kampüs abisi/ablası gibi konuşuruz: sıcak, net, kısa.** Resmî yazışma dili değil, satış dili de değil.

| Yaparız | Yapmayız |
| :--- | :--- |
| "Elif Yılmaz, Trendyol'da Backend Developer." | "Harika bir profesyonel ağa katılın! 🚀" |
| "Başvurun alındı. İlan sahibi Ahmet Bey'e iletildi." | "İşleminiz başarıyla gerçekleştirilmiştir." |
| "Bu ilana zaten başvurdun." | "Hata 409: Conflict." |
| "Henüz ilan yok. İlk ilanı sen yayınla." | "Kayıt bulunamadı." |
| Sayıyı yazarız: "128 mezun, 14 şirket" | Sayıyı süsleriz: "Yüzlerce mezun!" |

Kurallar:
- **Sen** diye hitap ederiz (öğrenciler ve genç mezunlar ana kitle). Yönetim ekranlarında da aynı dil.
- Cümle başı büyük harf, geri kalan küçük ("Mezun dizini", "Mezun Dizini" değil). Tamamen büyük harfli etiket yok.
- Emoji kullanılmaz, ünlem işareti en fazla bir yerde.
- Rakamlar gerçek veriden gelir, uydurulmaz. Bilinmeyen değer `—` ile gösterilir.
- Hata mesajı ne olduğunu ve ne yapılacağını söyler: "E-posta zaten kayıtlı. Giriş yapmayı dene."

## 5. İşaret (logo)

İşaret, **Beyazıt kapısının kemeri**: üstü yuvarlak, altı açık bir kemer silueti, içinde kemerin altından geçen bir yol çizgisi. Kapıdan çıkan yol = mezunun yolu.

```
   ╭───╮
   │ │ │     kemer (kapı) + ortasından aşağı inen yol
   │ │ │
```

- Kemer **Beyazıt mavisi** (`#1d4f91`), yol çizgisi aynı renk; arka plan yok, kutu yok.
- Boyutlar: kenar çubuğunda 24 px, telefon üst çubuğunda 20 px, favicon 16 px.
- Kod: SVG olarak çizilir (`server/public/brand/mark.svg`, `client/public/mark.svg`).
- Kullanılmaz: gradyan, gölge, mavi kare içinde beyaz harf, mezuniyet kepi ikonu (her mezun sitesinde var, bize ait değil).

## 6. Renkler (özet)

| İsim | Kod | Nerede? |
| :--- | :--- | :--- |
| **Beyazıt mavisi** | `#1d4f91` | Tek marka rengi: ana buton, aktif menü ikonu, grafik verisi, linkler |
| Mavi açık ton | `#eef3fa` | Aktif menü satırı, rozet zemini, plan kartı |
| Mavi ilerleme | `#d6e2f2` | İlerleme çubukları, seçili satır |
| Mavi koyu mürekkep | `#12325c` | Açık mavi zemin üstündeki yazı |
| Zemin | `#f8f9fb` | Sayfa arka planı |
| Yüzey | `#ffffff` | Kartlar, tablolar |
| Mürekkep | `#111827` | Tüm metin |

Renk bütçesi: bir ekranın en fazla %10'u renkli olur, büyük alanlar her zaman açık tonla boyanır. Tam ayrıntı ve koyu tema: [DESIGN.md §2](./DESIGN.md#2-renk).

## 7. Yazı karakteri

**DM Sans** (Google Fonts, açık lisans), tek aile. Türkçe karakterleri (ç, ğ, ı, İ, ö, ş, ü) tam destekler. Başlıklar 600–700, metin 400, sayılar `tabular-nums`.

## 8. İlk izlenim (müşterinin ilk gördükleri)

1. **Ana sayfa**: ağın kendisi — bu hafta katılan mezunlar, açık ilan sayısı, yaklaşan etkinlik. Reklam afişi değil, canlı bir pano.
2. **Mezun dizini**: her mezunun baş harfli renkli rozeti, bölümü, mezuniyet yılı ve şu an çalıştığı yer.
3. **404 sayfası**: "Bu yol Beyazıt'a çıkmıyor." + ana sayfaya ve mezun dizinine dönüş.

## 9. İsim ve marka kontrolleri (yayına almadan önce)

- [ ] TÜRKPATENT'te "AlumniTrack" için 9. ve 42. sınıfta tescil araması
- [ ] `alumnitrack.com.tr` / `alumnitrack.app` alan adı uygunluğu
- [ ] Instagram, LinkedIn, X kullanıcı adı: `@alumnitrack_iu`
- [ ] İstanbul Üniversitesi kurumsal kimlik birimiyle "İstanbul Üniversitesi" adının kullanım izni

## 10. Örnek siteler

Kendi tasarım ekibi olan üç gerçek ürün. Yapay zekayla üretilmiş ya da hazır şablon site seçilmedi.

| Site | Bizde karşılığı | Bizde olmayan |
| :--- | :--- | :--- |
| [IBM](https://www.ibm.com/) | Beyaz zemin üstünde tek güçlü mavi, gölge yok | Düz köşe, mavi-mor renk geçişi |
| [Linear](https://linear.app/) | Bir ton farkla ayrılan yüzeyler, küçük durum rozetleri | Varsayılan koyu tema |
| [Notion](https://www.notion.com/) | Ekranda tek dolu düğme, bol beyaz alan | Dev başlık, hap biçimli düğme |

Ayrıntılar: [docs/design/references.md](./docs/design/references.md)
