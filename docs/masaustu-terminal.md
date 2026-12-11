# Masaüstü Terminal (`/terminal` + Electron)

Depo zeminindeki kullanıcılar için sadeleştirilmiş bir arayüz ve onu masaüstü
uygulaması olarak paketleyen bir Electron kabuğu.

> Aynı arayüzün Android (APK) kabuğu için bkz.
> [`android-terminal.md`](./android-terminal.md). Ekranlar ve yazma mantığı
> ortaktır; yalnızca kabuk değişir.

## Neden

Web panelleri (`/mal-kabul`, `/direkt-transfer`, `/siparisler`) yıllar içinde
çok sayıda uç durumu kapsayacak şekilde büyüdü. Bu, ofisteki kullanıcı için
doğru; ama elinde barkod okuyucuyla ayakta duran depo görevlisi için gereğinden
karmaşık. Terminal, o kullanıcının %90 durumunu tek ekranda bitirir.

## Mimarinin özü: tek yazma yolu

Masaüstü uygulaması **kendi veri katmanını taşımaz**. Web uygulamasıyla aynı
veri API'sine (`NEXT_PUBLIC_API_BASE_URL` → `/api/data` → PostgreSQL) ve aynı
koleksiyonlara yazar. Pakette SQL parolası veya bulut anahtarı bulunmaz.

Daha da önemlisi, mal kabul ve direkt transferin veritabanına **nasıl** yazıldığı
tek bir yerde tanımlıdır:

| Modül | Ne üretir | Kimler kullanır |
| --- | --- | --- |
| `src/lib/mal-kabul/write.ts` | `depoStok`, `serialHistory` intake olayı, Seri No Defteri `mal_kabul` olayı, `malKabulTransactions` başlığı/satırları | `ana-panel.tsx` (manuel + Oto Kabul), `/terminal/mal-kabul` |
| `src/lib/direkt-transfer/write.ts` | `depoStok` sevk güncellemesi, `serialHistory` transfer olayı, defter `transfer`/`borc`/`tuketim` olayları, `transfers/{id}/items`, `borcTransfers`, `tuketimKayitlari` | `direkt-transfer-panel.tsx`, `/terminal/transfer` |

Bu modüller çıkarılmadan önce aynı mantığın panel bileşenleri içinde iki ayrı
kopyası vardı. Terminal üçüncü bir kopya yazsaydı, iki uygulama stoğu farklı
şekillerde güncelleyebilirdi — ve bu tür bir sapma aylar sonra, sayımda ortaya
çıkar. Bir alan eklenecekse **tek yer yukarıdaki modüllerdir**.

## Kimlik ve erişim

Uygulamada giriş yoktur. Terminal, web uygulamasının `AuthProvider`'ını
kullanır; bu sağlayıcı paylaşılan çalışma alanı kimliğini
(`src/lib/workspace.ts`, `__legacy__` kapsamı) verir. Şirket alanları kayıt
etiketidir, erişim sınırı değildir.

Erişim dağıtım seviyesinde korunur. Terminalin origin'i sunucuda
`QORE_ALLOWED_ORIGINS` listesinde olmalı ve Vercel erişim koruması bu istemci
akışına uygun yapılandırılmalıdır (bkz. `docs/vercel-postgresql.md`).

## Ekranlar

| Rota | İş | Kapsam notu |
| --- | --- | --- |
| `/terminal` | Başlangıç ekranı, depo seçimi | Depo seçimi cihazda hatırlanır (`useTerminalDepot`) |
| `/terminal/mal-kabul` | Barkod okut → raf/irsaliye ata → stoğa al | **Seri numaralı** kalemler. Lot/adet grupları, irsaliye OCR'ı, Excel içe aktarma ve toplu QR devri web panelinde kalır |
| `/terminal/transfer` | Depodan laboratuvara sevk | **Seri numaralı** kalemler. Borç modu, FEFO kısmi tahsis, şablonlar ve tutanak basımı web panelinde kalır |
| `/terminal/siparisler` | Açık siparişleri listeler | Toplama `/terminal/toplama` ekranında |
| `/terminal/toplama` | Sipariş toplama (FEFO önerili) | **Seri numaralı** kalemler; `?order=<id>` ile açılır |
| `/terminal/sorgu` | Barkod okut → ürün nerede | Salt okunur |

### Sipariş toplama nasıl ortaklaştırıldı

Terminal toplama ekranı SADE bir sürümdür ama ikinci bir yazma yolu açmaz:

- Stok hareketi `applyTransferItemWrites` ile yazılır — direkt transferin
  kullandığı fonksiyonun aynısı. Sipariş bağlamı `orderId` alanıyla verilir;
  o zaman defter olayı `siparis_karsilama` tipiyle yazılır.
- Siparişin kapanışı `applyOrderCompletionWrite` ile yapılır: tam
  karşılandıysa `ordersArchive`'a taşınır, kısmiyse kalan kalemler yazılıp
  durum `kismi` olur. Bu kural web ekranından çıkarılmıştır.

Terminalde bilerek YOKTUR: gerekçeli FEFO aşımı (burada FEFO bir öneridir,
engel değil), kurum bazlı özel ürün sıralaması, iki adımlı doğrulama. Bu
durumlar için web toplama ekranı kullanılmalıdır.

## Önyükleme: veri girişte iner ve BELLEKTE tutulur

Terminal açılırken tüm çalışma verisi yerele indirilir (`src/lib/terminal-prefetch.ts`):
stok kartları, barkod formatları, depolar, laboratuvarlar ve seçili deponun
stoğu + siparişleri. İndirme `onSnapshot` ile yapılır — ilk anlık görüntü
indirmedir, sonraki değişiklikler hem önbelleği hem belleği günceller.

**Ekranlar veriyi BURADAN okur** (`useTerminalData()`). TanStack hook'ları
(`useDepots`, `useProductCodes`, `useUnshippedDepoStokByDepot` …) terminalde
BİLEREK kullanılmaz.

### Neden — panel geçişindeki donmanın sebebi

O hook'lar `getDocs` ile sorgu atar ve 5 dakikalık tazelik süresi dolduktan
sonra her ekran açılışında yeniden çalışır. Çevrimdışıyken bu ölümcüldü: ağ
arayüzü "bağlı" görünüp internet olmadığında (depoda tipik hâl) `getDocs`
sunucu yanıtını zaman aşımına kadar bekler ve arayüz donar.

Sahada görülen "panel değiştiriyorum, uygulama donuyor" tam olarak buydu.
Artık navigasyon yolunda tek bir ağ çağrısı yoktur.

Aynı sebeple stok sorgu ekranı bağlantı yokken sunucuya sorgu ATMAZ: bellekte
zaten yüklü olan depo stoğunda arar ve kapsamı ("yalnızca bu deponun stoğunda arandı") açıkça
söyler.

## Bekleyen işlemler

Sunucu onayı henüz gelmemiş işlemler `/terminal/bekleyen` ekranında
listelenir: ne zaman yapıldığı, kaç kalem olduğu, gönderildi mi, başarısız mı.

**Kalıcı bir yazma kuyruğu yoktur.** İstek arka planda sürer; başarısız olursa
otomatik yeniden denenmez ve defterde "başarısız" olarak kalır — kullanıcı
işlemi tekrarlamalıdır. `src/lib/pending-operations.ts` yalnızca insan
tarafından okunabilir bir defter tutar ve durumu yansıtır.

**Otomatik yeniden gönderim BİLEREK yazılmadı.** Sonucu belirsiz bir isteği
tekrar göndermek aynı seri numarasının iki kez stoğa girmesi demek olabilirdi.

Defter `localStorage`'da saklanır; üst şeritteki bağlantı göstergesi de bu
sayacı okur, böylece uygulama kapanıp açıldığında bekleyen işlem varsa
görünür kalır.

## İşlemler beklemez

Terminaldeki düğmeler sunucu yanıtını en fazla kısa bir süre (2 sn) bekler:

- `commitLocalFirst()` onay zamanında gelirse işlemi `synced` sayar; gelmezse
  `pending` döner ve istek arka planda izlenir. Yerel önbellek olmadığı için
  `pending` işlem **henüz kaydedilmiş sayılmaz**.
- Liste temizlenir; kullanıcı bir sonraki işe geçer.
- Gönderim durumu üst şeritteki bağlantı göstergesinden ve `/terminal/bekleyen`
  ekranından izlenir.

Mal kabulde **geçmiş seri kontrolü okutma anında, arka planda** yapılır —
kaydetme anında değil. Böylece hem düğme beklemez, hem de kullanıcı sorunu
kutuyu elindeyken görür. Engelli seriler satırda işaretlenir ve kaydetmede
atlanır.

## Arayüz ilkeleri

- Tek ekranda tek iş; sekme ve menü yok
- Rakam tuşlarıyla akış seçimi, `Esc` ile geri
- Renk tek başına anlam taşımaz — durum metni de sonucu söyler
- Okutma yolunda ağ turu yok: depo stoğu önbellekten okunur, aksi hâlde
  saniyede birkaç kutu okutan kullanıcı her okutmada beklerdi

## Bağlantı gereksinimi

Terminal **çevrimiçi çalışır**: okumalar ve yazımlar veri API'sine gider,
yerel veri önbelleği yoktur. Bağlantı yokken yeni yazım yapılamaz.

Masaüstü uygulaması iki kipten birinde çalışır:

| Kip | Arayüz nereden gelir | İnternetsiz açılır mı |
| --- | --- | --- |
| **Gömülü** (varsayılan) | `desktop/renderer-dist`, uygulamayla birlikte kurulur | Arayüz açılır, veri gelmez |
| **Uzak** | Yayındaki `/terminal` adresinden | Hayır |

`QORE_TERMINAL_URL` verilmişse uzak kip kazanır (geliştirme için); aksi hâlde
gömülü paket varsa o kullanılır.

### Gömülü kip nasıl çalışır

Paket `app://terminal` özel protokolünden sunulur — `file://` DEĞİL.
Chromium'da `file://` opak bir kaynaktır; sabit bir origin, `localStorage`
(tema, bekleyen işlem defteri) ve `QORE_ALLOWED_ORIGINS` eşleşmesi için
gereklidir.

### `batch.commit()` tuzağı

`writeBatch().commit()` sözü veri API'si onayladığında çözülür. Yavaş ya da
kopuk bağlantıda bu onay gecikir; `await` edilirse ekran "Kaydediliyor…"
konumunda bekler.

`src/lib/offline-write.ts` bunu çözer: commit kısa bir zaman aşımıyla
yarıştırılır, zaman aşımı kazanırsa işlem `'pending'` sayılır (istek sürüyor,
henüz kaydedilmedi) ve bekleyen sayacı artar. Özgün söz bırakılmaz, arka
planda izlenir; başarısız olursa defterde "başarısız" görünür.

**Yeni bir terminal yazma yolu eklerken `await batch.commit()` YAZMAYIN**,
`commitLocalFirst(batch.commit())` kullanın.

### Bağlantı göstergesi

Her terminal ekranının üst şeridinde bağlantı ve kuyruk durumu durur
(`src/components/terminal/connection-badge.tsx`). Çevrimdışı çalışabilen bir
uygulamada en tehlikeli şey, kullanıcının yazımın henüz onaylanmadığını
bilmemesidir.

## Masaüstünün diğer getirdikleri

- **Barkod okuyucu:** HID okuyucular global `keydown` ile yakalanır; "input'a
  odak vermeyi unuttum, tarama kayboldu" sorunu ortadan kalkar
- **Yazıcı:** `window.qoreDesktop.print({ silent: true })` ile etiket/irsaliye
  yazıcısına diyalogsuz basım

## Transfer tutanağı

Direkt transfer tamamlandığında sağ üstte "Tutanağı indir" kartı belirir. PDF,
transfer geçmişi detay sayfasının kullandığı `generateTransferTutanakPDF`
üreticisiyle oluşturulur — tasarım birebir aynıdır, ikinci bir şablon yoktur.

Tutanak verisi veritabanından DEĞİL, işlem anında saklanan bellekten gelir:
transfer henüz onaylanmamış olabilir ve bağlantı yokken sunucudan okunamaz. PDF'in
fontları ve logoları pakete gömülür (`vite.config.terminal.ts` → `copyPdfAssets`),
aksi hâlde çevrimdışı basımda Türkçe karakterler bozulurdu.

## Açık / koyu tema

Terminal her iki temada da çalışır; anahtar üst şeritte. Tercih **makineye**
aittir (kullanıcı profiline değil) ve `localStorage`'da saklanır — aynı hesapla
giren iki terminalden biri güneş alan bir rampada, diğeri loş bir depoda
olabilir.

Tema React yüklenmeden `theme-boot.js` ile uygulanır; ayrı dosya olmasının
sebebi CSP'nin satır içi betiğe izin vermemesidir.

Zemin BİLEREK `body`'ye verilmez: `globals.css` `body`'yi
`background: transparent !important` ile saydam bırakıp zemini `html` üzerinde
boyar. Terminal stillerine bir `body` kuralı yazmak sessizce etkisiz kalır.

## Gömülü paket nasıl üretilir

Arayüz, web uygulamasının `src/` ağacını olduğu gibi kullanan ayrı bir Vite
paketidir (`terminal-app/`). Ekranlar KOPYALANMAZ — `src/app/terminal/**`
altındaki aynı bileşenler import edilir. Next'e özgü üç bağımlılık
`vite.config.terminal.ts` içinde kesilir:

| Bağımlılık | Nasıl çözülür |
| --- | --- |
| `next/navigation` | Hash tabanlı router shim'i (`terminal-app/shims/next-navigation.tsx`) |
| `@/actions/stokActions` | İstemci veri katmanı karşılıkları (`terminal-app/shims/stok-actions.ts` → `src/lib/master-data.ts`) |
| `process.env.NEXT_PUBLIC_*` | Derleme zamanında sabit değer (`define`) |

```bash
# Zorunlu: uygulamanın Vercel adresi (.env.local veya ortam değişkeni)
NEXT_PUBLIC_API_BASE_URL=https://<uygulamanin-vercel-adresi> pnpm build:terminal   # → desktop/renderer-dist
cd desktop && npm install
npm start                    # gömülü paketi açar
npm run dist:win             # .exe içine gömülü paketle birlikte
```

Ayrıntı: [`desktop/README.md`](../desktop/README.md)

## Sınırlar ve sonraki adımlar

- Terminal yalnızca **seri numaralı** kalemleri işler. Seri numarası olmayan
  lot/adet takipli ürünler için web paneli kullanılmalıdır.
- Gömülü kipte arayüz güncellemesi için **yeni `.exe` gerekir** — web deploy'u
  yetmez. Uzak kipte tersi geçerlidir. Kurumda hangi kipin kullanıldığı bu
  yüzden operasyonel bir karardır.
- Veri için internet gerekir; yerel veri önbelleği veya kalıcı yazma kuyruğu
  yoktur, bağlantı yokken yeni yazım yapılamaz.
- Sipariş toplama devredilmiş durumdadır; terminale özel sade bir toplama
  ekranı istenirse, `/siparisler/[orderId]/toplama` içindeki yazma mantığı da
  önce `src/lib/` altına çıkarılmalıdır — terminalin geri kalanında izlenen
  yaklaşımın aynısı.
