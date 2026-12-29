# Ürün Gereksinim Belgesi (PRD)

> **Arşiv belgesi.** Nisan 2026'daki ilk sürümün planıdır; güncel özellikler ve mimari için [README](README.md) dosyasına bak.

**Proje Adı:** Modern Weather App  
**Tip:** Web Uygulaması  
**Versiyon:** 1.0.0

---

## 1. Amaç

Kullanıcının dünyanın herhangi bir şehri için anlık hava durumu bilgisini, modern ve görsel olarak zengin bir arayüzde görebileceği bir web uygulaması geliştirmek.

Proje aynı zamanda öğrenim amaçlı:

- Modern frontend ekosistemini (React, TypeScript, Tailwind, shadcn/ui) uygulamalı öğrenmek
- Üçüncü taraf API entegrasyonu deneyimi kazanmak
- Git versiyon kontrolü ve Vercel deploy süreçlerini deneyimlemek
- AI ile görsel üretim teknolojisini bir projede kullanmak

---

## 2. Hedef Kitle

- Hızlı şekilde bir şehrin hava durumunu öğrenmek isteyen son kullanıcılar
- Frontend geliştirme süreçlerini incelemek isteyen geliştiriciler

---

## 3. Hedefler

### Birincil hedefler

1. Kullanıcı bir şehir adı girip hava durumu bilgisini görebilmeli
2. Arayüz responsive olmalı (mobil, tablet, masaüstü)
3. Hata durumlarında (geçersiz şehir, ağ hatası) kullanıcıya açık mesajlar verilmeli
4. Hava durumuna göre dinamik görseller ile kullanıcı deneyimi zenginleştirilmeli

### İkincil hedefler

1. Kod kalitesi: Bileşen bazlı, tip güvenli, sürdürülebilir mimari
2. Performans: Lighthouse performans skoru 90+
3. Erişilebilirlik: Klavye ile gezinme, screen reader uyumluluğu

---

## 4. Özellikler (Functional Requirements)

### F0 - Kullanıcı Authentication (Supabase Auth)
- Yeni kullanıcı email + şifre ile **kayıt** olabilir
- Kayıt sonrası gelen email linki ile hesabını **doğrular**
- Kayıtlı kullanıcı email + şifre ile **giriş** yapabilir
- Login olmamış kullanıcı **/login** sayfasına yönlendirilir (ProtectedRoute)
- Header'da kullanıcı email'i ve **çıkış** butonu gösterilir
- Şifreler bcrypt ile hash'lenir (Supabase tarafında otomatik)
- JWT token'lar localStorage'da saklanır, otomatik yenilenir
- Hatalı giriş denemeleri kullanıcı dostu mesajlarla bildirilir

### F1 - Şehir Arama
- Kullanıcı bir input alanına şehir adı yazabilir
- "Ara" butonuna tıklayarak veya Enter'a basarak arama tetiklenir
- Boş arama önlenir (input boşsa istek gönderilmez)

### F2 - Hava Durumu Görüntüleme
- Bulunan şehir için aşağıdaki bilgiler gösterilir:
  - Şehir adı ve ülke kodu
  - Sıcaklık (C)
  - Hissedilen sıcaklık (C)
  - Hava durumu açıklaması (Türkçe)
  - Nem oranı (%)
  - Rüzgar hızı (km/h)
  - Hava durumu ikonu

### F3 - Dinamik Arka Planlar
- Hava durumu ana koşuluna göre arka plan görseli değişir:
  - **Clear** -> Güneşli kırlar
  - **Clouds** -> Parçalı bulutlu manzara
  - **Rain / Drizzle** -> Yağmurlu sokak
  - **Snow** -> Karlı orman
  - **Thunderstorm** -> Şimşekli gökyüzü
  - **Mist / Fog / Haze** -> Sisli orman
- Görseller AI ile üretilmiştir (Nano Banana yaklaşımı)
- Görsel değişiminde 0.7 saniyelik yumuşak fade-in animasyonu uygulanır

### F4 - Durum Yönetimi
- **Idle:** Hiçbir arama yapılmadığında karşılama mesajı
- **Loading:** Arama sırasında "Aranıyor..." göstergesi
- **Error:** Hata durumunda anlaşılır mesaj (örn: "Şehir bulunamadı")
- **Success:** Veri başarıyla geldiğinde hava durumu kartı

---

## 5. Functional Olmayan Gereksinimler (Non-Functional)

### N1 - Performans
- İlk yüklenme süresi < 2 saniye (Vercel CDN üzerinde)
- API yanıt süresi < 1 saniye (OpenWeather)
- Görsel boyutları optimize edilmiş (jpg formatı)

### N2 - Responsive Tasarım
- 320px (küçük telefon) ile 1920px (geniş masaüstü) arasında sorunsuz çalışmalı
- Mobile-first yaklaşımı, Tailwind breakpoint'leri (`sm:`, `md:`)

### N3 - Erişilebilirlik
- Semantic HTML (`<header>`, `<main>`, `<form>`)
- ARIA etiketleri (input için `aria-label`, dekoratif öğeler için `aria-hidden`)
- Klavyeyle tam gezinilebilirlik
- `prefers-reduced-motion` desteği

### N4 - Güvenlik
- API key'ler kodda hardcode edilmeyecek, ortam değişkeni olarak saklanacak
- `.env` dosyası `.gitignore`'a ekli
- HTTPS üzerinden API istekleri

### N5 - Sürdürülebilirlik
- TypeScript ile tip güvenliği
- Bileşen bazlı mimari (her bileşen tek sorumluluk)
- Veri katmanı ile UI katmanının ayrılması
- Tutarlı klasör yapısı

---

## 6. Teknoloji Yığını

| Katman | Seçim | Gerekçe |
|---|---|---|
| Frontend Framework | React 18 | Popüler, geniş ekosistem, mentor isteği |
| Dil | TypeScript | Tip güvenliği, IDE desteği, hata yakalama |
| Build Tool | Vite | Hızlı dev server, modern ESM bazlı |
| Stil | Tailwind CSS | Utility-first, hızlı geliştirme |
| UI Bileşenleri | shadcn/ui | Modern, accessible, copy-paste yaklaşımı |
| Routing | React Router 7 | Standart, declarative, nested routes |
| Authentication | Supabase Auth | Email/password, JWT, hashing, RLS otomatik |
| Database | Supabase (PostgreSQL) | Auth ile entegre, ücretsiz tier |
| İkonlar | lucide-react | Tutarlı, hafif |
| API | OpenWeather | Ücretsiz tier, geniş şehir kapsamı |
| Görsel Üretimi | AI image generation | Mentor isteği (Nano Banana yaklaşımı) |
| Hosting | Vercel | Otomatik deploy, ücretsiz tier, CDN |
| Versiyon Kontrol | Git + GitHub | Standart |

---

## 6.1 Authentication ve Authorization Kavramları

### Authentication (Kimlik Doğrulama)

**Tanım:** "Sen kimsin?" sorusunun cevabı. Kullanıcı kim olduğunu kanıtlar.

**Bu projede:** Email + şifre ile yapıldı. Supabase Auth servisi kullanılarak:
- Şifreler bcrypt ile hash'lenip saklanır (asla düz metin değil)
- Login sonrası JWT (JSON Web Token) üretilir
- Token localStorage'da saklanır, otomatik yenilenir
- Email doğrulama ile hesap aktifleştirilir

### Authorization (Yetkilendirme)

**Tanım:** "Ne yapabilirsin?" sorusunun cevabı. Authentication tamamlandıktan sonra kullanıcının hangi kaynaklara erişebileceğine karar verir.

**Bu projede:**
- Login olmamış kullanıcı sadece **/login** ve **/signup** sayfalarını görebilir
- Login olmuş kullanıcı hava durumu sayfasına (**/**) erişebilir
- ProtectedRoute bileşeni bu kontrolü yapar
- İleride eklenebilecek RLS (Row Level Security) ile her kullanıcı sadece kendi verilerini görebilir

### Kullanılan Güvenlik Teknolojileri

| Teknoloji | Amaç |
|---|---|
| **bcrypt hashing** | Şifreler asla düz metin saklanmaz, geriye çevrilemez |
| **JWT (JSON Web Token)** | Her istekte kim olduğunu kanıtlar, server stateless çalışır |
| **HTTPS** | Tüm auth verileri şifrelenmiş kanaldan geçer |
| **Email verification** | Hesabın gerçek bir email adresine ait olduğunu garantiler |
| **Row Level Security (RLS)** | Veritabanı seviyesinde "her kullanıcı sadece kendi verisini görür" garantisi |

---

## 7. Mimari Genel Bakış

```
[ Kullanıcı ]
     |
     v
[ React UI ]  <-  Tailwind + shadcn/ui
     |
     v
[ State Yönetimi ]  <-  useState (pages/home.tsx)
     |
     v
[ API Katmanı ]  <-  src/lib/api.ts
     |
     v
[ OpenWeather API ]
     |
     v
[ Veri Normalizasyonu ]  <-  src/lib/weather.ts
     |
     v
[ UI Render ]  <-  WeatherCard + BackgroundShell
```

### Katmanlar

1. **UI Katmanı** (`src/components/`) - Sadece görsel render, business logic yok
2. **Veri Katmanı** (`src/lib/`) - API çağrıları, tip tanımları, normalizasyon
3. **State Katmanı** (`src/pages/home.tsx`) - Hava durumu ekranının tek state kaynağı (single source of truth)

---

## 8. Başarı Kriterleri

- [x] Kullanıcı email + şifre ile kayıt olabiliyor (Supabase Auth)
- [x] Email doğrulama ile hesap aktifleştiriliyor
- [x] Login zorunluluğu var, korumalı sayfalara erişim güvenli
- [x] Çıkış yapma çalışıyor
- [x] Kullanıcı bir şehir araması yapıp hava durumunu görebiliyor
- [x] Sonuç ekranı tüm gerekli verileri içeriyor
- [x] Hata durumlarında kullanıcı dostu mesaj gösteriliyor
- [x] Mobil ve masaüstünde responsive çalışıyor
- [x] Hava durumuna göre arka plan değişiyor
- [x] Kod GitHub'a yüklendi
- [x] Vercel'de production'a deploy edildi
- [x] HTTPS üzerinden erişilebilir

---

## 9. Olası Geliştirmeler (Roadmap)

İleride eklenebilecek özellikler (mevcut sürümde yer almıyor):

- [ ] 5 günlük tahmin (forecast)
- [ ] Saatlik hava durumu grafiği
- [ ] Geolocation API ile otomatik mevcut konum
- [ ] Sıcaklık birimi seçimi (C / F)
- [ ] Çoklu dil desteği (i18n)
- [ ] Favori şehir kaydetme (localStorage)
- [ ] Hava kalitesi indeksi (AQI)
- [ ] PWA desteği (offline çalışma)

---

## 10. Kullanıcı Hikayeleri

> **Kullanıcı 1 (Yolcu):** "Yarın İstanbul'a gidiyorum. Yağmur yağacak mı, yoksa şemsiye gerekmiyor mu, hızlıca öğrenmek istiyorum."  
> -> Şehir arar, sonucu görür, kararını verir.

> **Kullanıcı 2 (Geliştirici):** "Yeni bir frontend projesi başlatacağım. Bu projeyi inceleyerek modern stack nasıl kuruluyor görmek istiyorum."  
> -> GitHub'da kodu inceler, README'den teknik detayları öğrenir.

---

**Doküman Sahibi:** [@znpdilek](https://github.com/znpdilek)  
**Son Güncelleme:** 2026-04-27
