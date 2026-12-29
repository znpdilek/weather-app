# Rotahava (Weather App)

[English](README.md) | **Türkçe**

Şehir ve yol hava durumu gösteren bir web uygulaması. (Projenin önceki adı: Modern Weather App.) Canlı veriyi kendi sunucu fonksiyonları üzerinden Open-Meteo'dan alır, hava koşullarına göre AI ile üretilmiş arka plan görselleri kullanır.

[![CI](https://github.com/znpdilek/weather-app/actions/workflows/ci.yml/badge.svg)](https://github.com/znpdilek/weather-app/actions/workflows/ci.yml)

**Canlı demo:** [weather-app-iota-eight-56.vercel.app](https://weather-app-iota-eight-56.vercel.app) (hesap gerekmez)

![Yol havası ekranı](docs/screenshots/trip.jpg)

---

## Özellikler

- **Kullanıcı authentication** - Email + şifre ile kayıt ve giriş (Supabase Auth)
- **Misafir erişimi** - Hava durumu ve harita giriş yapmadan kullanılabilir
- **Email doğrulama** - Kayıt sonrası gelen email linki ile hesap aktive edilir
- **Şehir araması** - Dünyanın herhangi bir şehri için anlık hava durumu
- **Tahmin** - 24 saatlik sıcaklık ve yağış ihtimali grafiği, 7 günlük tahmin
- **Hava kalitesi ve UV** - Avrupa indeksi, PM2.5/PM10 ve günün en yüksek UV değeri
- **Konumumu kullan** - İzinle, ~1 km'ye yuvarlanmış koordinatla bulunduğun yerin havası
- **Favoriler** - Giriş yapan kullanıcı şehirlerini hesabına kaydeder; Postgres satır düzeyi güvenlik (RLS) sayesinde herkes yalnızca kendi listesini görür
- **Yol havası** - Rota üzerindeki her noktanın varış saatindeki havası; sis, buzlanma, kar, yağmur ve rüzgâra göre daha uygun çıkış saati önerisi
- **°C / °F** - Seçim tarayıcıda hatırlanır
- **Detaylı veri** - Sıcaklık, hissedilen, nem, rüzgar hızı
- **Dinamik arka planlar** - Hava durumuna göre AI ile üretilmiş 6 farklı görsel (güneşli, bulutlu, yağmurlu, karlı, fırtınalı, sisli)
- **Responsive** - Mobil, tablet ve masaüstünde sorunsuz çalışır
- **Hızlı** - Vite ile build, Vercel CDN üzerinde dağıtılıyor
- **Hata yönetimi** - Geçersiz şehir, ağ hatası gibi durumlar için kullanıcı dostu mesajlar
- **Erişilebilir** - prefers-reduced-motion desteği, semantic HTML, ARIA etiketleri

## Harita görünümü (`/map`)

- Sol menüden **Harita görünümü** ile gidilir.
- Varsayılan olarak **dünya** görünümü (**Leaflet**, **OSM** karoları); konum izni istenmez.
- **Üst arama** ile şehir seçince harita `flyTo` ile odaklanır; aynı popover akışı açılır; hareket/zoom başlayınca çubuk gizlenir, durunca yeniden görünür.
- Haritaya **tıklanan nokta**: **Photon** (OpenStreetMap) ile yer adı / il / ülke; **anlık hava** tıklanan nokta için. Yerleşim yoksa (açık deniz) yalnızca hava durumu gösterilir.
- **Popover**: **[Wikipedia REST](https://en.wikipedia.org/api/rest_v1/)** ile önce Türkçe wiki, yoksa İngilizce; dışına tıklayınca ya da Esc ile kapanır. Masaüstü sol menüyü başlıktaki ok ile aç/kapa yapabilirsiniz.
- İsteğe bağlı: `src/lib/admin-boundaries.ts` içinde geoBoundaries ADM1 GeoJSON yardımcıları saklı; mevcut `/map` katmanı tile + tıklama üzerinden çalışır.

**Kaynak notu:** Wikimedia kullanım koşullarına uyun; akademik/demo amaçlı uygun atıf yapın.

---

## Teknoloji Yığını

| Katman | Teknoloji |
|---|---|
| Frontend | [React 18](https://react.dev) + [TypeScript](https://www.typescriptlang.org) |
| Build Tool | [Vite 8](https://vitejs.dev) |
| Stil | [Tailwind CSS 3](https://tailwindcss.com) |
| UI Bileşenleri | [shadcn/ui](https://ui.shadcn.com) — Button, Input, Card, Badge, Sidebar, Sheet, Separator, Popover |
| Harita | [Leaflet](https://leafletjs.com), [react-leaflet](https://react-leaflet.js.org) |
| Routing | [React Router 7](https://reactrouter.com) |
| Authentication | [Supabase Auth](https://supabase.com/auth) |
| Veritabanı | [Supabase Postgres](https://supabase.com/database) + Row Level Security |
| İkonlar | [lucide-react](https://lucide.dev) |
| Sunucu | [Vercel Functions](https://vercel.com/docs/functions) (TypeScript) |
| Hava verisi | [Open-Meteo](https://open-meteo.com) (CC BY 4.0); hava kalitesi [CAMS](https://atmosphere.copernicus.eu) |
| Şehir arama | [Open-Meteo Geocoding](https://open-meteo.com/en/docs/geocoding-api) / GeoNames |
| Haritada yer adı | [Photon](https://photon.komoot.io), yanıt vermezse [Nominatim](https://nominatim.org) / OpenStreetMap |
| Rota | [OSRM](https://project-osrm.org) / [FOSSGIS sunucusu](https://routing.openstreetmap.de/about.html), OpenStreetMap verisi |
| Test | [Vitest](https://vitest.dev) (`npm test`) |
| Görsel Üretimi | AI ile üretilmiş arka plan görselleri |
| Deploy | [Vercel](https://vercel.com) |
| Kod denetimi | [ESLint](https://eslint.org) + [typescript-eslint](https://typescript-eslint.io) |
| Versiyon Kontrol | Git + GitHub; her gönderimde lint, test ve build çalıştıran GitHub Actions |

---

## Klasör Yapısı

```
weather-app/
  api/                       # Sunucu uç noktaları: /api/weather, /api/forecast, /api/air-quality, /api/route, /api/route-weather, /api/place, /api/search
  server/                    # Doğrulama, hata yönetimi, dış servis istemcileri
  shared/                    # Sunucu ve arayüzün ortak tipleri
  supabase/
    migrations/              # Veritabanı şeması ve güvenlik kuralları
    tests/                   # Güvenlik kurallarının SQL testi
  public/
    backgrounds/             # AI ile üretilmiş hava durumu görselleri
      clear.webp
      clouds.webp
      rain.webp
      snow.webp
      thunder.webp
      mist.webp
    og.jpg                   # Sosyal medya önizlemesi
  src/
    components/
      ui/                    # shadcn/ui bileşenleri
        button.tsx
        input.tsx
        card.tsx
        badge.tsx
        popover.tsx
        sheet.tsx
        separator.tsx
        sidebar.tsx
      layout/
        main-layout.tsx      # Sidebar + Sheet (mobil) + Outlet
      map-explorer.tsx       # Leaflet + GeoJSON + Popover
      search-form.tsx        # Şehir arama
      status-state.tsx       # Loading / error / idle durumları
      user-menu.tsx          # Kullanıcı email + çıkış butonu
      weather-card.tsx       # Hava durumu kartı
      weather-details.tsx    # Detay metrikleri
    contexts/
      auth-context.tsx       # Auth state'i tüm uygulamada paylaşır
    pages/
      home.tsx               # Ana sayfa (hava arama + BackgroundShell)
      trip.tsx               # Yol havası sayfası
      map-view.tsx           # Harita sayfası (lazy MapExplorer)
      login.tsx              # Giriş sayfası
      signup.tsx             # Kayıt sayfası
    lib/
      api.ts                 # /api istemcisi + şehir arama
      admin-boundaries.ts    # geoBoundaries ADM1 URL + cache
      landmark.ts            # Wikipedia özet API
      supabase.ts            # Supabase client yapılandırması
      weather.ts             # Tip tanımları + yardımcı fonksiyonlar
      utils.ts               # cn() yardımcı fonksiyonu
    App.tsx                  # Routing yapılandırması
    main.tsx                 # Giriş noktası (Router + AuthProvider)
    index.css                # Tailwind direktifleri + tema değişkenleri
  .env.example
  tailwind.config.ts
  vite.config.ts
  package.json
```

---

## Lokal Kurulum

### Gereksinimler

- [Node.js](https://nodejs.org) 24
- [npm](https://www.npmjs.com) (Node ile birlikte gelir)
- [Supabase](https://supabase.com) projesi (isteğe bağlı, yalnızca üyelik ve favoriler için)

### Adımlar

```bash
# 1. Repo'yu klonla
git clone https://github.com/znpdilek/weather-app.git
cd weather-app

# 2. Bağımlılıkları kur
npm install

# 3. (İsteğe bağlı) Üyelik için ortam değişkenlerini ayarla
cp .env.example .env
# .env dosyasını aç ve VITE_SUPABASE_URL ve VITE_SUPABASE_ANON_KEY değerlerini gir
# Favoriler için supabase/migrations içindeki SQL'i Supabase SQL Editor'de çalıştır

# 4. Geliştirme sunucusunu başlat
npm run dev
```

Tarayıcıda `http://localhost:5173` adresini aç.

### Diğer komutlar

| Komut | Açıklama |
|---|---|
| `npm run dev` | Geliştirme sunucusunu başlatır (HMR ile) |
| `npm run build` | Production için optimize edilmiş build oluşturur |
| `npm run preview` | Production build'i lokalde önizler |
| `npm run lint` | ESLint ile kodu denetler |
| `npm test` | Vitest testlerini çalıştırır |

---

## Mimari Kararlar

### 1. Veri katmanı ayrımı (`src/lib/`)

API çağrıları, tip tanımları ve veri normalizasyonu UI'dan ayrı bir katmana taşındı. `src/components/` sadece görsel sunumdan sorumlu.

```
api/ + server/              -> Dış servisler, doğrulama, önbellek
src/lib/api.ts              -> /api istekleri
shared/weather.ts           -> Ortak tip tanımları
src/components/*            -> Sadece UI
```

### 2. Veri normalizasyonu

Dış servislerin yanıtı sunucuda (`server/open-meteo.ts`, `server/geocoding.ts`, `server/photon.ts`, `server/nominatim.ts`) `shared/weather.ts` içindeki sade tiplere dönüştürülür. Sağlayıcı değişse bile arayüz etkilenmez. Yanıtlar CDN'de önbelleğe alınır (hava 10 dakika, tahmin 15 dakika, hava kalitesi 30 dakika, yer adı ve arama 1 gün); koordinatlar ~1 km'ye yuvarlandığı için yakın istekler aynı kaydı kullanır.

### 3. Hava durumu -> görsel eşlemesi

`getWeatherImage(condition)` fonksiyonu `condition` alanını uygun arka plan görseline eşler. Yeni bir hava durumu eklemek için sadece bu fonksiyon ve `public/backgrounds/` güncellenir.

### 4. Tema sistemi

Tüm renkler `src/index.css` içinde CSS değişkenleri olarak tanımlandı (HSL formatında). Tek bir değişkeni değiştirerek tüm uygulamanın temasını değiştirebilirsin.

```css
:root {
  --primary: 198 93% 60%;
  --background: 222 47% 8%;
  /* ... */
}
```

### 5. Tip güvenliği

Tüm proje TypeScript ile yazıldı. API yanıtları, props, state - hepsi tipli. Build aşamasında (`tsc -b`) tip hataları yakalanır.

---

## Deploy

Proje [Vercel](https://vercel.com) üzerinde otomatik olarak deploy edilir. `main` branch'e her push işleminden sonra Vercel otomatik build başlatır.

### Ortam değişkenleri

Vercel dashboard -> Project Settings -> Environment Variables:

| Anahtar | Değer | Ortamlar |
|---|---|---|
| `VITE_SUPABASE_URL` | Supabase proje URL'i | Production, Preview |
| `VITE_SUPABASE_ANON_KEY` | Supabase anon (publishable) key | Production, Preview |

### Build ayarları

Vercel otomatik olarak Vite'i algılar:

- **Framework preset:** Vite
- **Build command:** `npm run build`
- **Output directory:** `dist`
- **Install command:** `npm install`

---

## Lisans

Bu proje eğitim amaçlı geliştirilmiştir.

---

**Geliştiren:** [@znpdilek](https://github.com/znpdilek)
