# Android Terminal (APK)

Masaüstü terminalinin **aynısı**, Android paketinde. Ayrı bir uygulama
değildir: ekranlar, yazma mantığı, bağlantı davranışı ve tema tek kopyadır.
Masaüstü tarafı için bkz. [`masaustu-terminal.md`](./masaustu-terminal.md).

---

## Neden Capacitor

Arayüz paketin içinden açılır; veri ise `NEXT_PUBLIC_API_BASE_URL` üzerindeki
`/api/data` ucundan gelir (yerel veri önbelleği ve kalıcı yazma kuyruğu
yoktur). Bunun için sabit bir **güvenli kaynak** (secure origin) gerekir:
`localStorage` (tema, depo seçimi, bekleyen işlem defteri) ve sunucudaki
`QORE_ALLOWED_ORIGINS` eşleşmesi bu origin'e bağlıdır.

- Masaüstünde `file://` yetmediği için özel `app://` protokolü kuruldu.
- Android'de karşılığı Capacitor'ın `https://localhost` sunucusudur
  (`capacitor.config.ts` → `server.androidScheme: 'https'`).

Bu satır değiştirilirse origin değişir; sunucudaki `QORE_ALLOWED_ORIGINS`
listesi güncellenmezse veri istekleri `Origin rejected` ile reddedilir.

---

## Mimari — ne nereden geliyor

```
src/app/terminal/**          ekranlar          ┐
src/lib/**                   yazma mantığı     ├─ TEK KOPYA, üç kabukta ortak
src/components/terminal/**   arayüz parçaları  ┘
             │
             ├─ Next (web)            → /terminal rotası
             ├─ Vite → desktop/renderer-dist → Electron (.exe)
             └─ Vite → android-app/www       → Capacitor (.apk)
```

Vite yapılandırması ikisinde de aynıdır (`vite.config.terminal.ts`); hedefi iki
ortam değişkeni belirler:

| Değişken            | Masaüstü                 | Android            |
| ------------------- | ------------------------ | ------------------ |
| `TERMINAL_OUT_DIR`  | `desktop/renderer-dist`  | `android-app/www`  |
| `TERMINAL_TARGET`   | `desktop`                | `android`          |

---

## APK nasıl üretilir

### Yol 1 — GitHub Actions (kurulum gerektirmez, önerilen)

Actions → **Android APK** → *Run workflow*. İş bitince sayfanın altındaki
`qore-terminal-<commit>` çıktısını indirin; içinden çıkan `.apk` telefona
doğrudan kurulabilir.

Aynı iş akışı, terminal dosyalarına dokunan her PR'da da çalışır — böylece
"derleniyor mu?" sorusu birleştirmeden önce cevaplanmış olur.

### Yol 2 — Kendi makinenizde

Gereken: **JDK 21** ve **Android SDK** (Android Studio ile gelir).

```bash
npm install
npm run android:apk                   # hata ayıklama APK'sı
npm run android:apk -- --release      # imzasız yayın APK'sı
```

`android:apk` üç adımı ayrılmaz biçimde çalıştırır: arayüz paketi → `cap sync`
→ Gradle. **Bunları elle ayrı ayrı çalıştırmayın**; masaüstünde tam olarak bu
yüzden bir kez eski arayüzü taşıyan bir kurulum üretildi ve sebebi hiçbir
yerde görünmedi.

Çıktı: `android/app/build/outputs/apk/debug/app-debug.apk`

### Telefona kurma

APK'yı telefona kopyalayın ve dokunun. Android "bilinmeyen kaynak" uyarısı
verir; o uygulamaya (genelde dosya yöneticisi ya da tarayıcı) bir kereliğine
izin vermek yeterlidir.

Hata ayıklama APK'sı şirket içi dağıtım için yeterlidir. Play Store'a
çıkılacaksa yayın APK'sının imzalanması gerekir:

```bash
keytool -genkey -v -keystore qore-terminal.keystore \
  -alias qore -keyalg RSA -keysize 2048 -validity 10000
```

Sonra `android/app/build.gradle` içine `signingConfigs` eklenir. Keystore
dosyası **depoya konmaz**.

---

## Kabuk farkları — nerede ele alındılar

Ekranlarda `if (android)` dallanması **yoktur**. Farklar üç dosyada toplandı:

### 1. `src/lib/native-shell.ts`

| Konu | Neden gerekli |
| --- | --- |
| Durum çubuğu teması | Açık temada beyaz zemin üstünde beyaz saat okunmuyordu. |
| Donanım geri tuşu | Capacitor'ın varsayılanı WebView geçmişinde geri gitmek. Hash router'da bir vardiya boyunca onlarca kayıt birikiyor ve geri tuşu kullanıcıyı saatler önceki ekranlara gezdiriyordu. Yerine: bir üst seviye, ana ekranda çıkış. |
| İşleyici yığını | Kamera örtüsü açıkken geri tuşu örtüyü kapatmalı, ekranı değiştirmemeli. Yalnızca en üstteki işleyici çağrılır. |

Capacitor eklentileri **dinamik** import edilir — web ve masaüstü paketlerine
girmesinler diye. Yerel platform dışında her fonksiyon sessizce hiçbir şey
yapmaz.

### 2. `src/lib/pdf-delivery.ts`

`jsPDF.save()` gizli bir `<a download>` bağlantısına tıklar. Tarayıcıda ve
Electron'da çalışır; **Android WebView'ında sessizce hiçbir şey yapmaz** —
hata bile çıkmaz. Transfer tutanağı düğmesi basıldığında hiçbir şey olmazdı.

Android'de PDF önbelleğe yazılıp sistem paylaşım sayfası açılır: kullanıcı
yazıcıya, WhatsApp'a ya da Drive'a kendi gönderir. Web ve masaüstünde davranış
birebir aynı kaldı.

### 3. `src/components/terminal/camera-scan-button.tsx` — yerel barkod motoru

El terminallerindeki (Zebra, Honeywell, Urovo…) barkod okuyucular *keyboard
wedge* kipinde tuş vuruşu üretir; `useHidScanner` bunu zaten dinler ve
Android'de de **olduğu gibi çalışır** (`capacitor.config.ts` →
`android.captureInput: true`).

Ama aynı APK sıradan bir telefona da kurulabiliyor ve orada okutacak donanım
yok. Kamera düğmesi **yalnızca Android kabuğunda** görünür; okunan kod, HID
okuyucununkiyle aynı yoldan (`onScan({ raw })`) ekrana verilir — doğrulama ve
yazma mantığı tek kopya kalır.

**Motor: Google ML Kit** (`@capacitor-mlkit/barcode-scanning`), WebView'daki
ZXing değil. İlk sürüm kareleri JavaScript'e kopyalayıp tek iş parçacığında
çözüyordu; buruşuk etiket, küçük DataMatrix ve loş raf arasında yetersizdi.
ML Kit çözümlemeyi kamera akışının üstünde, yerel kodda yapar. Biçim listesi
**verilmez** — eklenti desteklediği bütün biçimleri arar; depoda hangi
tedarikçinin ne bastığı önceden bilinmiyor. Çözünürlük 1080p: 4K kare ML Kit'i
belirgin biçimde yavaşlatır, barkodda sınırlayıcı etken çözünürlük değil odak
ve ışıktır. Flaş, cihazda gerçekten varsa gösterilir.

Model **APK'nın içinde** (`assets/mlkit_barcode_models/`), Play Services'ten
indirilmez — yani ilk kullanımda bile internet gerekmez.

#### Önizleme neden bir "delik"

Eklentinin `startScan()` kipi kamerayı WebView'ın **arkasına, tam ekran** çizer;
önizlemeyi bir bölgeye sığdıran seçenek yok. Bu yüzden ekran 2×3 kareye bölünüp
sol üst karenin dışında kalan her yer opak boyanıyor; geriye kalan saydam kare
kameranın göründüğü delik oluyor.

Sonucu bilerek kabul edildi: delikte tam ekran görüntünün **sol üst bölgesi**
görünür (küçültülmüş tamamı değil). Buna karşılık **algılama karenin tamamını
kullanır** — delikte görünmeyen bir barkod da okunur. Delik nişan almak için.

Okutma **süreklidir**: ilk barkodda kapanmaz. Kalan beş kare, okutulan ürünlerin
listesi için boş bırakılıyor — görevli kutuları arka arkaya geçirirken listenin
büyüdüğünü görür.

Kamera izni yalnızca düğmeye basıldığında istenir ve
`<uses-feature … required="false">` sayesinde kamerası olmayan sabit
terminaller kurulum dışında kalmaz.

#### APK boyutu ve ABI

ML Kit dört mimari için de yerel kütüphane getiriyor ve APK'yı 33 MB'a
çıkarıyordu; bunun 11,6 MB'ı x86/x86_64 idi. O iki mimari pratikte yalnızca
emülatörlerde var, sahadaki cihazlar ARM. `android/app/build.gradle` yalnızca
`arm64-v8a` ve `armeabi-v7a` paketliyor (33 MB → 19 MB). x86 emülatörde denemek
gerekirse:

```bash
cd android && ./gradlew assembleDebug -PincludeX86
```

---

## Elle eşitleme düğmesi

Bağlantı göstergesinin yanındaki döngü simgesi (`src/lib/terminal-sync.ts`).
Düğme veri API'sinin sağlık ucunu (`/api/health/admin`, `NEXT_PUBLIC_API_BASE_URL`
üzerinden) yoklar ve bağlantının gerçekten kurulu olup olmadığını söyler.

Kalıcı bir yazma kuyruğu olmadığı için bu düğme yazım **göndermez**. Sonucu
bilinmeyen eski "bekliyor" kayıtları, ağ geri geldi diye "gönderildi"ye
çevrilmez; bu kayıtlar `/terminal/bekleyen` ekranında kalır ve kullanıcı
veriden kontrol edip gerekirse işlemi tekrarlar. Gitmemiş bir işlemi
"gönderildi" göstermek bu ekrandaki tek gerçek tehlike.

---

## Uygulama simgesi

Capacitor'ın ürettiği proje kendi varsayılan simgesiyle gelir; telefonun ana
ekranında jenerik bir logo duran uygulama yarım kalmış görünür.

`scripts/generate-android-icons.js` simgeleri çizer: INVITROLAB logosunun
**kare olan tek parçası** (atom küresi ve yörüngeleri), terminalin kendi koyu
zemininde. Depodaki `public/invlogo.png` geniş bir yazı markası olduğu için
kare bir simgeye sığdırıldığında okunmuyor — bu yüzden doğrudan kullanılmadı.

```bash
node scripts/generate-android-icons.js
```

Beş yoğunluğun üçer dosyasını (`ic_launcher`, `ic_launcher_round`,
`ic_launcher_foreground`) ve uyarlanabilir simgenin zemin rengini tazeler.
Simgeyi değiştirmek için betikteki `PALETTE` ve `sampleMark()` yeterli; dış
bağımlılık yok, PNG kodlayıcı betiğin içinde.

---

## İçerik Güvenlik Politikası

Politika `index.html` içinde değil, `vite.config.terminal.ts` → `injectCsp()`
içinde tek yerde tanımlıdır. İki hedef arasındaki **tek fark** `script-src`:

Capacitor, yerel köprüsünü sunucu tarafında satır içi bir `<script>` olarak
`<head>`in hemen ardına enjekte eder (`JSInjector.java`). Bu betik bizim meta
etiketimizden önce geldiği için ayrıştırıcıya göre politikaya takılmayabilir —
ama bu WebView sürümüne bağlı bir ayrıntı ve tutmadığında uygulama **köprüsüz**
açılır: geri tuşu, tutanak kaydı ve durum çubuğu çalışmaz.

Uygulamanın açılmasını ayrıştırıcı sırasına bağlamak yerine Android hedefinde
`'unsafe-inline'` açıkça veriliyor. Pakette bizim yazmadığımız betik zaten yok;
asıl koruma `default-src 'self'` ve `connect-src` beyaz listesi.

---

## Bilinen sınırlar

- **Veri için internet gerekir.** Uygulamada giriş yoktur; yerel veri
  önbelleği ve kalıcı yazma kuyruğu da yoktur. Bağlantı yokken yeni yazım
  yapılamaz.
- **Sessiz yazdırma yok.** Masaüstündeki `window.qoreDesktop.print()`in Android
  karşılığı yoktur; tutanak paylaşım sayfasından yazıcıya gönderilir.
- **Ekran boyutu.** Arayüz el terminali/tablet ölçüsüne göre tasarlandı. Küçük
  telefonlarda başlık şeridi alt satıra sarar (`TerminalShell`), okunur kalır
  ama ferah değildir.
- **Cihazda elle test edilmedi.** APK bu ortamda derlendi ve içeriği
  doğrulandı; gerçek cihazda okutma/bağlantı kopması davranış testi sizde.

---

## Tam ekran (immersive) kip

Uygulama açıldığında **durum çubuğu ve gezinme çubuğu gizlenir**; ekranın
tamamı işe ayrılır. Bu bir depo terminali: üstteki saat/pil/bildirim şeridi
hem yer yiyor hem de vardiya ortasında gelen bir bildirim okutma akışını
bölüyor.

Çubuklar **kaybolmaz, gizlenir**: kenardan kaydırınca geçici olarak gelir,
birkaç saniye sonra kendiliğinden çekilir. Tamamen erişilemez yapmak — gerçek
kiosk kilidi — cihazın sahiplik (device owner) ayarlarını gerektirir ve
kullanıcıyı telefonundan eder; istenen bu değil.

Üç yerde ele alındı:

| Yer | Ne yapıyor |
| --- | --- |
| `MainActivity.java` | Çubukları gizler; `onWindowFocusChanged` ile geri geldiklerinde yeniden gizler |
| `styles.xml` | Açılış temasında da tam ekran — yoksa her açılışta bir an durum çubuğu görünüp kayboluyor |
| `capacitor.config.ts` | `adjustMarginsForEdgeToEdge: 'disable'` — olmayan çubuklar için boşluk bırakılmasın |

### İki incelik

**`onWindowFocusChanged` şart.** Sistem, uygulama odağı kaybedip geri
kazandığında (bildirim gölgesi, kamera izni penceresi, paylaşım sayfası)
çubukları KALICI olarak geri getiriyor. O geri çağrı olmadan uygulama ilk izin
isteğinden sonra tam ekranlığını kaybediyor ve bir daha kazanmıyor.

**`setDecorFitsSystemWindows(false)` bilerek çağrılmıyor.** Pencere yerleşimi
sistemin insets hesabından alınırsa yazılım klavyesi açıldığında içerik yukarı
itilmez ve raf adresi / irsaliye numarası gibi alanlar klavyenin altında
kalır. Çubuklar zaten gizli olduğu için insets sıfır ve içerik ekranı
dolduruyor; ikisini birden yapmaya gerek yok. Manifest'te
`windowSoftInputMode="adjustResize"` bunu açıkça sabitliyor.

---

## Ana ekran widget'ı — ne gerekir

Henüz yok. Teknik engel şu: widget AYRI BİR SÜREÇTE çalışır ve WebView'ın
`localStorage`'ını okuyamaz. Bekleyen işlem defteri orada durduğu için widget
"bekleyen işlem sayısı" gibi en basit bilgiye bile doğrudan erişemez.

Yapılabilir yol iki parçalı:

1. Web katmanı, göstermek istediğimiz ÖZETİ her değiştiğinde
   `@capacitor/preferences` ile yazar (Android tarafında `SharedPreferences`).
2. Yerel bir `AppWidgetProvider` o özeti okuyup çizer ve
   `AppWidgetManager.updateAppWidget` ile tazeler.

Yani widget'ın göstereceği şeyin önceden kararlaştırılması gerekiyor — veri
köprüsü ancak taşınacak alanlar belliyken yazılabilir.

---

## İnen veri diskte nerede duruyor?

Diskte bir veri kopyası **tutulmaz**: terminal verisi her açılışta veri
API'sinden okunur ve bellekte durur. Cihazda yalnızca `localStorage` kayıtları
kalır: depo seçimi ve bekleyen işlemler defteri (`qore.terminal.depotId.*`,
`qore.terminal.pendingOps`) ve tema tercihi.

### Canlı bakmanın doğru yolu

**Masaüstü:** `Ctrl+Shift+I` → *Network* sekmesinde `/api/data` istekleri,
*Application* → *Local Storage* altında defter kayıtları.

**Android:** telefonda USB hata ayıklamayı açın, bilgisayarda Chrome'da
`chrome://inspect` → cihazın altındaki `Qore Terminal` → *inspect*. Aynı
DevTools penceresi açılır.

Çoğu soru için buna bile gerek yok: açılış ekranı koleksiyon koleksiyon kaç
kayıt indiğini gösteriyor, `/terminal/bekleyen` ekranı da onayı gelmemiş veya
başarısız işlemleri listeliyor.
