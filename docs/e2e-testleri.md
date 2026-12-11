# Uçtan uca testler

> Yeniden yazım programı, Faz 0 · madde 3 — emniyet ağı.

## Neden var

Yeniden yazımdan önce ölçülen durum: **35 test dosyası, 9.506 satır — tamamı
`src/lib/` altındaki saf modüller. UI davranışını koruyan sıfır test.** Bu hâlde
yapılan her panel yeniden yazımı kör uçuştur: panel derlenir, testler yeşil
kalır, kullanıcı ekranı açtığında akış kırıktır.

Bu ağ, dilim dilim yeniden yazım sırasında "davranış korundu mu?" sorusunu
otomatik yanıtlar.

## Nasıl koşar

```bash
pnpm test:e2e
```

Zincir (`playwright.config.ts`):

```
playwright test
  ├─ webServer: pnpm db:local && next dev -p 9002 --hostname 127.0.0.1
  │    └─ QORE_LOCAL_DATABASE=/tmp/qore-e2e-db (veya E2E_DATABASE_DIR)
  │       → izole yerel PostgreSQL (PGlite) dizini
  ├─ globalSetup: tests/e2e/setup.ts → seed.js temel veriyi tohumlar
  └─ specs/*.spec.ts
```

Tohumlama, uygulama ve testler **aynı** loopback API'ye
(`APP_BASE_URL=http://127.0.0.1:9002`) ve aynı yerel SQL dizinine bakar.

### Ön koşullar

| Gereksinim | Not |
|---|---|
| Node 22 + pnpm | `pnpm install --frozen-lockfile` |
| `@playwright/test` | `devDependencies`'te |
| Tarayıcı | `npx playwright install chromium` (CI'da bu yapılır) |

Java, emülatör veya bulut kimlik bilgisi gerekmez.

**Hazır tarayıcı taşıyan ortamlar** (bazı geliştirme/ajan konteynerleri) için
kaçış kapısı vardır — orada `playwright install` çalıştırmak yerine ikiliyi
gösterin:

```bash
PLAYWRIGHT_CHROMIUM_PATH=/opt/pw-browsers/chromium pnpm test:e2e
```

Bu değişken CI'da **tanımsızdır**; orada Playwright kendi sürümüne birebir uyan
tarayıcıyı indirir ve kullanır.

## Üretim verisi güvenliği

Testler canlı Neon veritabanına hiçbir koşulda dokunamaz:

1. `webServer.env` yalnızca `QORE_LOCAL_DATABASE` verir; `DATABASE_URL`
   tanımlanmaz. Yerel seçenek üretimde etkinleştirilemez.
2. `tests/e2e/seed.js`, `APP_BASE_URL` loopback (`127.0.0.1`/`localhost`)
   değilse **çalışmayı reddeder**.
3. `tests/e2e/fixtures.ts` aynı kontrolü yapar.
4. Testler dış alıcılara e-posta/WhatsApp göndermez; cron ucu kendi
   `CRON_SECRET`'ı olmadan 401/503 döner (`database.spec.ts` bunu doğrular).

## Şirket kapsamı — en kritik ayar

Uygulamada giriş yoktur; paylaşılan çalışma alanı kimliği
(`src/lib/workspace.ts`) `__legacy__` şirket kapsamıyla çalışır. Tohumlanan
her doküman **aynı** kapsamı (`COMPANY_ID`) taşır. İkisi ayrışırsa uygulama
açılır ama paneller boş kalır — ve bu testte "veri yok" gibi görünür. Bu yüzden
kapsam tek yerden (`seed.js`) gelir.

## Yapı

```
tests/e2e/
  setup.ts         globalSetup — seed.js'i çalıştırır
  seed.js          Yerel veritabanı tohumlaması + testlerin paylaştığı sabitler
  helpers.ts       girisYap, barkodOkut, panelHazir
  fixtures.ts      Doğrudan veriyle (loopback /api/data) aranjman ve doğrulama
  specs/
    database.spec.ts        /api/data yaz-oku-say-sil, sağlık ve cron yetkisi
    oturum.spec.ts          Duman testi — yığın ayakta mı?
    direkt-transfer.spec.ts Stok yaşam döngüsü (Faz 4 · dilim 01)
```

### Tasarım kuralları

**Aranjman UI'dan yapılmaz.** Bir lotu depoya koymak için mal kabul ekranı
kullanılırsa, transfer testi mal kabul ekranına bağımlı hâle gelir; biri
kırılınca ikisi birden kırmızıya döner ve hata nereden geliyor belli olmaz.
Aranjman ve doğrulama doğrudan veriyle (`fixtures.ts`) yapılır, arada kalan
tek şey test edilen akıştır.

**Doğrulama ekrandan değil veriden yapılır.** Ekranda "başarılı" yazması
stoğun taşındığı anlamına gelmez. Testler `expect.poll` ile belgenin gerçekten
`isShipped: true` ve `hedefKurumId` almış olmasını bekler.

**Barkod gerçek yoldan okutulur.** Uygulama fiziksel okuyucuyu klavye olayı
olarak dinler (`useHidScanner`). Bir input'a `fill()` yapmak bu kodu hiç
çalıştırmaz ve okutma yolundaki regresyonları kaçırır; `barkodOkut` yardımcısı
karakterleri tuş tuş yazıp Enter'a basar.

**Sabit bekleme yok.** Paneller açılışta "hazırlanıyor" durumunda kalır ve erken
yapılan tıklama sessizce kaybolur (bkz. direkt transfer `transferDataReady`).
Testler gerçek hazır sinyalini bekler, `waitForTimeout` kullanmaz.

## Testlerin tutunma noktaları

Panel kontrollerine `data-testid` eklendi (`dt-kaynak-depo`, `dt-hedef-lab`,
`dt-transfer-et`). Metne göre seçim burada güvenilmez:

- Kaynak depo seçicisi tek depo varsa onu **kendi seçer** ("Auto-select first
  depot"), dolayısıyla `"Kaynak depo seçin"` placeholder'ı hiç render edilmez.
- `"Kaynak Depo"` etiketi sayfada birden fazla öğeye çözülür ve Playwright
  strict mode ihlali verir.

Yeniden yazım sırasında panel değişse bile bu kancalar korunmalıdır; testin
kırılması davranışın değiştiğini göstermeli, seçicinin eskidiğini değil.

## Tohumlanan veri

| Koleksiyon | İçerik |
|---|---|
| `users` | personel kaydı (`e2e@qore.test`, admin rolü); kimlik doğrulama hesabı değildir |
| `depots` | E2E Merkez Depo |
| `hospitals` | E2E Laboratuvar (`consumptionTrackingEnabled`, `fefoEnabled`) |
| `productCodes` | biri seri takipli, biri lot takipli — iki kod yolu da kapsansın |
| `barcodeFormats` | sabit uzunlukta konumsal format (aşağıya bakınız) |

Gerçek Roche/GS1 formatlarını kopyalamak yerine alanları açıkça belli olan bir
format tanımlanır; testin okuttuğu barkodun neyi ifade ettiği tek bakışta
anlaşılır ve üretim formatları değişse bile test kırılmaz:

```
pozisyon  0-10   referans (stok kodu)   11 hane
pozisyon 11-16   lot                     6 hane
pozisyon 17-22   miad (yyMMdd)           6 hane
pozisyon 23-32   seri                   10 hane
```

## Faz 0 çıkış ölçütü

Plan beş kritik akışın E2E ile kayıtlı olmasını istiyor. Durum:

- [x] **Altyapı** — yerel PostgreSQL, tohumlama, çalışma alanı, şirket kapsamı, veri API'si
- [~] Direkt transfer — depodan laboratuvara (yazıldı, `fixme`; aşağıya bakınız)
- [ ] Mal kabul — barkodla stok girişi
- [ ] Laboratuvar ürün kullanımı
- [ ] Depo sayımı

Kalan akışlar, ilgili dilimler taşınmadan **önce** yazılmalıdır.

### Açık kalan: hedef laboratuvar seçicisi devre dışı

> Aşağıdaki teşhis eski belge deposu emülatörü döneminde yapıldı. Yerel
> PostgreSQL ortamında yeniden değerlendirilmeli; test hâlâ `fixme`.

Transfer testi hedef laboratuvarı seçemiyordu. Panel `disabled={hospitals.length === 0}`
diyor, yani `useHospitals()` boş dönüyor. Şunlar **elendi** — hepsi tek tek
doğrulandı, tekrar denenmesine gerek yok:

| Şüpheli | Sonuç |
|---|---|
| Veri yok mu? | `hospitals/e2e-lab` tohumlanıyordu — veriden okunarak doğrulandı |
| Kurallar mı engelliyor? | Eski erişim kuralları altında liste **okunabiliyordu** (1 belge); artık kural katmanı yok |
| Şirket kapsamı mı bozuk? | Aynı kapsamla `depots` yükleniyor; kaynak depo seçicisi "E2E Merkez Depo" gösteriyor |
| Hook gölgelenmesi mi? | Tek bir `useHospitals` tanımı var, panel doğru import ediyor |

**Kalan şüpheli:** React Query'nin `['hospitals', companyId, …]` anahtarını,
şirket kapsamı yerleşmeden önce boş sonuçla önbelleğe alması —
`staleTime` bir saat olduğu için sonuç o koşu boyunca boş kalır. `useDepots`
aynı yapıda olduğu hâlde etkilenmemesi, sorunun bir YARIŞ DURUMU olduğunu
düşündürüyor; bu da neden depoların yüklenip laboratuvarların yüklenmediğini
açıklar.

Test silinmedi: yazıldığı hâliyle doğru akışı tarif ediyor ve `fixme`
kaldırıldığı an çalışmaya hazır.
