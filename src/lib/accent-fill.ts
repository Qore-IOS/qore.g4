/**
 * Beyaz metin taşıyan vurgu dolgusu.
 *
 * Paylaşılan bronz vurgu (modül kitlerinin varsayılan `AC`'si ya da
 * `--qc-accent`) kontrast güvenli `--qc-accent-glass` dolgusunu kullanır:
 * açık bronz degrade beyaz metinle ~2.2:1 kalıyordu ve koyu temada
 * `--qc-accent` bilinçli olarak metin için açık tutulur. Modüle özgü başka
 * bir vurgu kendi degradesini korur.
 */
export type AccentLike = { accent: string; primary: string };

const SHARED_PRIMARIES = new Set(['#c98a57', 'var(--qc-accent)']);

export function isSharedAccent(ac: AccentLike): boolean {
  return SHARED_PRIMARIES.has(ac.primary.trim().toLowerCase());
}

export function accentFill(ac: AccentLike): string {
  return isSharedAccent(ac)
    ? 'var(--qc-accent-glass)'
    : `linear-gradient(180deg, ${ac.accent}, ${ac.primary})`;
}
