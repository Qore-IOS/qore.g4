/**
 * @fileoverview Çevrimdışı yazma — "önce yerel" tamamlama.
 *
 * ÇÖZDÜĞÜ SORUN
 *
 * `writeBatch(...).commit()` ile dönen söz, yazım veri API'si tarafından
 * (PostgreSQL işlemi tamamlanınca) onaylandığında çözülür. Yavaş ya da
 * kopuk bir bağlantıda bu onay gecikebilir.
 *
 * Bunun pratikteki sonucu, `await batch.commit()` yazan her ekranın
 * bağlantı zayıfken "Kaydediliyor…" konumunda beklemesidir. Kullanıcı işlemin
 * kaydedilip kaydedilmediğini bilemez, listeyi temizleyemez, çıkamaz.
 *
 * ÖNEMLİ SINIR: veri API'sinin yerel önbelleği veya kalıcı yazma kuyruğu
 * YOKTUR. Zaman aşımından sonra yazım arka planda sürer; başarısız olursa
 * OTOMATİK YENİDEN DENENMEZ, bekleyen işlemler defterinde "başarısız"
 * olarak görünür ve kullanıcının işlemi tekrarlaması gerekir.
 *
 * ÇÖZÜM
 *
 * `commitLocalFirst()`, commit sözünü kısa bir zaman aşımıyla yarıştırır:
 *
 *   - Sunucu zamanında onaylarsa      → `'synced'`
 *   - Zaman aşımı kazanırsa           → `'pending'` (istek sürüyor, sonucu izleniyor)
 *   - Söz reddedilirse                → fırlatır (gerçek hata: izin, geçersiz veri)
 *
 * Zaman aşımı yolunda özgün söz BIRAKILMAZ; arka planda izlenmeye devam eder
 * ve sonucuna göre bekleyen sayaç güncellenir. Böylece "3 işlem senkron
 * bekliyor" göstergesi gerçeği yansıtır.
 */

import { markOperationFailed, markOperationSent } from '@/lib/pending-operations';


/**
 * Sunucu onayı için beklenecek süre.
 *
 * Çevrimiçi bir yazım tipik olarak 100–400 ms'de onaylanır. 2 saniye, yavaş
 * bir bağlantıda gereksiz yere "bekliyor" demeyecek kadar uzun; çevrimdışı
 * bir kullanıcıyı oyalamayacak kadar kısa.
 */
const SERVER_ACK_TIMEOUT_MS = 2000;

export type CommitOutcome = 'synced' | 'pending';

/**
 * Bir commit sözünün nihai sonucu.
 *
 * Ayrımlı birleşim (`{ok:true} | {ok:false;error}`) DEĞİL: bu proje
 * `strict: false` ile derleniyor ve orada `!result.ok` daraltması çalışmıyor,
 * `error` alanı görünmez oluyor. Tek şekilli tip hem derleniyor hem de burada
 * okunması daha kolay.
 */
type CommitSettlement = { ok: boolean; error?: unknown };

type PendingListener = (count: number) => void;

let pendingCount = 0;
const listeners = new Set<PendingListener>();

function setPending(next: number) {
  pendingCount = Math.max(0, next);
  listeners.forEach(listener => listener(pendingCount));
}

/** Sunucu onayı bekleyen yazım sayısı. */
export function getPendingWriteCount(): number {
  return pendingCount;
}

/**
 * Bekleyen yazım sayısını dinler.
 * @returns Aboneliği sonlandıran fonksiyon.
 */
export function subscribeToPendingWrites(listener: PendingListener): () => void {
  listeners.add(listener);
  listener(pendingCount);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Bir yazımı BEKLEMEDEN kuyruğa alır.
 *
 * `commitLocalFirst`'ten farkı, çağıranın hiç beklememesidir. Yerel önbellek
 * olmadığı için veri, sunucu onayı gelene kadar diğer ekranlarda görünmeyebilir;
 * yazım reddedilirse `onSettled` ve bekleyen işlemler defteri bunu bildirir.
 *
 * Terminal ekranları bunu kullanır — depoda barkod okutan bir kullanıcının
 * "Kaydediliyor…" görmesi için hiçbir sebep yok. Sunucu onayı gelene kadar
 * işlem bekleyen sayaca yazılır ve üst şeritteki göstergede görünür.
 *
 * Bir `operationId` verilirse bekleyen işlemler defteri de güncellenir
 * (bkz. `src/lib/pending-operations.ts`): işlem sunucuya işlenince "gönderildi",
 * reddedilirse "başarısız" olarak işaretlenir. Böylece kullanıcı neyin
 * beklediğini ve neyin gittiğini ekranda görebilir.
 *
 * @param onSettled Sunucu sonucu geldiğinde çağrılır (arka planda).
 */
export function queueWrite(
  commit: Promise<unknown>,
  onSettled?: (result: { ok: boolean; error?: unknown }) => void,
  operationId?: string,
): void {
  setPending(pendingCount + 1);
  commit.then(
    () => {
      setPending(pendingCount - 1);
      if (operationId) markOperationSent(operationId);
      onSettled?.({ ok: true });
    },
    (error: unknown) => {
      setPending(pendingCount - 1);
      // Gerçek bir ret (kural ihlali, geçersiz belge) sessizce kaybolmamalı.
      console.error('[offline-write] Kuyruktaki yazım reddedildi:', error);
      if (operationId) markOperationFailed(operationId, error);
      onSettled?.({ ok: false, error });
    },
  );
}

/**
 * Bir veritabanı yazımını, arayüzü kilitlemeden tamamlar.
 *
 * @param commit Yazımı başlatan söz — ör. `batch.commit()`.
 * @param options.timeoutMs Sunucu onayı için beklenecek süre.
 * @returns Yazımın sunucuya işlenip işlenmediği.
 * @throws Yazım gerçekten reddedilirse (izin hatası, geçersiz belge) hatayı
 *         aynen fırlatır — bu bir bağlantı sorunu değildir ve yutulmamalıdır.
 */
export async function commitLocalFirst(
  commit: Promise<unknown>,
  options?: { timeoutMs?: number },
): Promise<CommitOutcome> {
  const timeoutMs = options?.timeoutMs ?? SERVER_ACK_TIMEOUT_MS;

  // Zaman aşımı kazandığında sözün reddi işlenmeden kalırsa Node/tarayıcı
  // "unhandled rejection" üretir. Bu yüzden sonuç HER ZAMAN burada işlenir;
  // aşağıdaki yarış yalnızca ne kadar bekleneceğine karar verir.
  const tracked: Promise<CommitSettlement> = commit.then(
    () => ({ ok: true }),
    (error: unknown) => ({ ok: false, error }),
  );

  const timer = new Promise<'timeout'>(resolve => {
    setTimeout(() => resolve('timeout'), timeoutMs);
  });

  const winner = await Promise.race([tracked, timer]);

  if (winner !== 'timeout') {
    if (!winner.ok) throw winner.error;
    return 'synced';
  }

  // Zaman aşımı: yazım yerel önbellekte, kuyrukta bekliyor. Sayaç, gerçek
  // sonuç geldiğinde düşürülür.
  setPending(pendingCount + 1);
  void tracked.then(result => {
    setPending(pendingCount - 1);
    if (!result.ok) {
      // Bağlantı geri geldiğinde reddedilen bir yazım gerçek bir sorundur
      // (ör. kural ihlali). Kullanıcı o an başka ekranda olabileceği için
      // en azından günlüğe düşer.
      console.error('[offline-write] Kuyruktaki yazım reddedildi:', result.error);
    }
  });

  return 'pending';
}
