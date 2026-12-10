/**
 * Vurgu rengini kullanım yerine göre doğru tokena çeviren yardımcılar.
 *
 * Paylaşılan bronz vurgu (modül kitlerinin varsayılan `AC`'si ya da
 * `--qc-accent`) iki ayrı role ayrılır:
 * - metin/ikon: `--qc-accent`, iki temada da cam üstünde ≥4.5:1;
 * - beyaz metin taşıyan dolgu: `--qc-accent-glass`. Açık bronz degrade beyaz
 *   metinle ~2.2:1 kalıyordu; koyu temada `--qc-accent` bilinçli olarak açık.
 * Modüle özgü başka bir vurgu kendi renklerini korur.
 */
export type AccentLike = { accent: string; primary: string };

const SHARED_PRIMARIES = new Set(['#c98a57', 'var(--qc-accent)']);

export function isSharedAccent(ac: AccentLike): boolean {
  return SHARED_PRIMARIES.has(ac.primary.trim().toLowerCase());
}

/** Beyaz metin taşıyan vurgu dolgusu. */
export function accentFill(ac: AccentLike): string {
  return isSharedAccent(ac)
    ? 'var(--qc-accent-glass)'
    : `linear-gradient(180deg, ${ac.accent}, ${ac.primary})`;
}

/** Cam üstünde vurgu renginde metin veya ikon. */
export function accentInk(ac: AccentLike): string {
  return isSharedAccent(ac) ? 'var(--qc-accent)' : ac.primary;
}

/**
 * Bir rengin saydam tonu. `${renk}16` gibi hex'e alfa eklemenin yerini alır:
 * o yazım renk bir CSS değişkeni olduğunda (`var(--qc-accent)16`) geçersiz
 * bildirim üretip zemini tamamen düşürüyordu. `alphaByte` 0–255.
 */
export function tint(color: string, alphaByte: number): string {
  const pct = Math.round((Math.max(0, Math.min(255, alphaByte)) / 255) * 1000) / 10;
  return `color-mix(in srgb, ${color} ${pct}%, transparent)`;
}
