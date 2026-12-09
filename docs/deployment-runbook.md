# Deploy rehberi — Vercel + Neon PostgreSQL, seri no defteri ve Ceomed watcher

Bu belge uygulamanın Vercel'e alınması ve ardından **elle yapılması gereken her
adımı** sırasıyla anlatır. Mimari sözleşme: `docs/vercel-postgresql.md`.

> ## ⚠ Uygulamada giriş yoktur
>
> Uygulama kasıtlı olarak girişsizdir; `/api/data`, `/api/files` ve AI uçları
> dağıtıma ulaşabilen herkese açıktır. Canlıya almadan önce erişimi dağıtım
> seviyesinde kapatın (Adım 3). Eski Firebase dönemindeki kural/claim
> adımları (preflight, `sync-claims`, kural yayını, kural izleme) artık yoktur.

---

## Adım 0 — Vercel projesi ve depolar

1. Depoyu Vercel'e bağlayın (framework: Next.js; `vercel.json` kurulum ve
   derleme komutlarını belirler).
2. **Storage → Marketplace → Neon** ile PostgreSQL ekleyin. `DATABASE_URL`
   (havuzlanmış bağlantı) sunucu ortamına otomatik eklenir; tarayıcıya
   gönderilmez.
3. **Storage → Blob** ile **private** bir Blob deposu ekleyin;
   `BLOB_READ_WRITE_TOKEN` sunucu ortamına eklenir.

## Adım 1 — Ortam değişkenleri

Vercel → Project → Settings → Environment Variables (değerleri Git'e eklemeyin;
adlar `env.example` içinde):

| Değişken | Not |
|---|---|
| `DATABASE_URL` | Neon entegrasyonu ekler |
| `BLOB_READ_WRITE_TOKEN` | Blob entegrasyonu ekler |
| `APP_BASE_URL` | Uygulamanın HTTPS adresi |
| `CRON_SECRET` | Rastgele, uzun bir değer; Vercel Cron bunu `Authorization: Bearer` olarak gönderir |
| `QORE_ALLOWED_ORIGINS` | Paketlenmiş terminaller için tam origin listesi (ör. `capacitor://localhost,http://localhost`) |
| `SMTP_*`, `WHATSAPP_*`, `OPENAI_API_KEY`, Gemini anahtarı | İsteğe bağlı dış entegrasyonlar |

## Adım 2 — Yayınla ve doğrula

`main`'e merge veya `vercel deploy --prod`. Derleme `pnpm db:migrate && pnpm
build` çalıştırır; şema kurulumu tekrar çalıştırılabilir ve mevcut kayıtları
silmez.

Doğrulama:

- `GET /api/health/admin` → `ready: true`
- Bir dosya yükleyip indirin (Blob token'ı yoksa bu özellik çalışmaz).
- Vercel → Cron Jobs ekranında `/api/jobs` (`0 6 * * *`) görünmeli. Hobby
  planında günde bir kez çalışır; kuyruk ve hatırlatmalar bu çağrıya kadar
  bekleyebilir.

**Geri alma:** Vercel → Deployments → önceki sürüm → **Promote to Production**
(Instant Rollback). Şema değişiklikleri geri alınmaz; geri alınan kod mevcut
şemayla çalışabilmelidir.

## Adım 3 — Erişimi kapat

Vercel → Settings → Deployment Protection. Hobby planındaki Standard Protection
üretim alan adını korumayabilir; üretimi korumak için uygun plan, kurumun
erişim katmanı (SSO/VPN/proxy) veya eşdeğer bir koruma kullanın. Ceomed
işçileri ve otomasyonlar için gerekirse **Protection Bypass for Automation**
gizli değerini oluşturup işçi makinesinde `VERCEL_AUTOMATION_BYPASS_SECRET`
olarak ayarlayın.

## Adım 4 — Veri

Eski Firebase projesinden otomatik veri taşıma yapılmaz (bkz.
`docs/vercel-postgresql.md`). Mevcut üretim verisi taşınacaksa bu ayrı, onaylı
bir iş olarak planlanmalı; uygulamaya Firebase SDK'sı geri eklenmez.

## Adım 5 — Seri No Defteri'ni doldur

Yönetim panelinde **"Seri No Defteri Doldurma"** kartı:

1. **Önizle** — hiçbir şey yazmaz, sayıları gösterir.
2. **Defteri Doldur** — `depoStok`, `transfers/items`, `tuketimKayitlari`,
   `depotBrandCountSessions/items` ve eski `serialHistory` taranır.

İdempotenttir; tekrar çalıştırmak mükerrer kayıt üretmez ve stok belgelerine
dokunmaz.

Doldurma yapılmadan defter boştur ve geçmiş-seri kontrolü hiçbir şeyi
engellemez (güvenli tarafa düşer). Doldurdukça kontrol etkinleşir.

**Doğrulama:** Arama panelinde bir seri numarası aratın — "Seri No Defteri"
kartı birimin güncel durumunu, konumunu ve son işlemini göstermeli.

## Adım 6 — Ceomed: laboratuvar cari kodları

Otomatik aktarımın ön koşulu. Yönetim → Laboratuvarlar ekranından her
laboratuvara **`ceomedCariKodu`** girin (Ceomed'deki cari kodu, ör. `M51001`).

Aynı cari koda bağlı ek hizmet laboratuvarları varsa ayrıca **`sevkAdresi`**
alanını da doldurun — irsaliyenin `ADRES` alanıyla eşleştirilir.

Girilmeyen kurumların irsaliyeleri "eşleşmedi" gerekçesiyle onay kuyruğunda
bekler. Stok kaybolmaz, sadece elle aktarım gerekir.

## Adım 7 — Ceomed watcher'ı başlat

ERP ağına erişebilen Windows makinesinde:

```powershell
cd C:\Users\btuba\Desktop\qore.g4
git pull
cd scripts\ceomed-sync
npm install
.\run-watch.bat
type watch.log
```

`.env` dosyasına bağlantı ve izleme ayarlarını ekleyin (izleme varsayılanları yeterliyse
yalnız ilk iki satır gerekir):

```env
APP_BASE_URL=https://<uygulamanin-vercel-adresi>
# VERCEL_AUTOMATION_BYPASS_SECRET=<yalnız Vercel erişim koruması açıksa>
CEOMED_WATCH_IRSALIYE_SEC=60
CEOMED_WATCH_DEPO_SEC=120
CEOMED_WATCH_LOOKBACK_DAYS=7
CEOMED_AUTO_TRANSFER=1
```

Task Scheduler'a ekleyin:
- **Genel:** "Kullanıcı oturum açmış olsun olmasın çalıştır" + "En yüksek ayrıcalıklarla"
- **Tetikleyici:** "Oturum açıldığında"
- **Eylem:** Program `...\scripts\ceomed-sync\run-watch.bat`, Başlangıç `...\scripts\ceomed-sync`
- **Koşullar:** "Yalnızca AC güç kaynağında çalıştır" → **kapalı**
- **Ayarlar:** "Görev zaten çalışıyorsa yeni örnek başlatma" → seçili

## Adım 8 — Eski Ceomed görevlerini DEVRE DIŞI bırak

`watch.js` üçünün de işini yapar:

| Eski görev | Durum |
|---|---|
| `Ceomed Sync` (15 dk'da bir `run-sync.bat`) | **devre dışı** |
| `Ceomed Depo Sync` (günlük `run-depo-sync.bat`) | **devre dışı** |
| `Ceomed Sevkiyat Watcher` (`run-sevkiyat-watcher.bat`) | **devre dışı** |

Aynı anda çalışırlarsa mükerrer stok oluşmaz (belge kimlikleri
deterministiktir) ama ERP ve veritabanı (ve Vercel fonksiyon çağrıları) gereksiz yük alır.

Script'ler silinmedi; watcher'ı durdurup tek seferlik elle sync yapmak
isterseniz hâlâ çalışıyorlar.

## Adım 9 — İzle (birkaç iş günü)

**Vercel → Logs / Observability**: `/api/data` 4xx/5xx oranı, fonksiyon süreleri
ve çağrı sayısı. Açık sekmeler `onSnapshot` aboneliklerini 15 sn'de bir
yokladığı için çağrı sayısı plan limitine göre izlenmelidir.

**Kuyruk:** `qore_outbox` (bekleyen/başarısız olaylar) ve `qore_job_runs`
(son cron çalıştırmaları) tablolarını Neon konsolundan kontrol edin.

**`watch.log`**: satır biçimi
`[2026-08-04 09:15:02] [aktarım] IRS-001 → Merkez Lab: 12 birim`.
"BEKLİYOR — ..." satırları eşleşmeyen irsaliyeleri gösterir.

**Mal kabul paneli**: eşleşmeyen irsaliyelerde sarı uyarı kutusu ve gerekçesi
görünmeli.

---

## Kalıcı kural

Yeni bir koleksiyon için kural/indeks dosyası gerekmez; belgeler
`qore_documents` tablosuna ilk yazımda düşer. Okumalarda `scopedQuery()`,
yazımlarda `withCompanyScope()` kullanın. Gizli bilgi taşıyan bir koleksiyon
(ör. OAuth token'ları) `src/lib/data/server-only-collections.ts` listesine
eklenmeli ve yalnızca sunucu tarafında (`adminDb`) okunmalıdır.
