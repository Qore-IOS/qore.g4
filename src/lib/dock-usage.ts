/**
 * Local, per-device panel usage for the desktop dock.
 *
 * The dock shows a short, stable set of panels instead of every panel the
 * user can open (the Start menu holds the full catalogue). Which panels make
 * the cut is learned from visits on this device; nothing leaves the browser.
 *
 * Selection is by visit count, but the chosen panels are always rendered in
 * their catalogue order so icons do not jump around as counts change.
 */

const STORAGE_KEY = 'qore.dock.usage.v1';
export const DOCK_PANEL_LIMIT = 8;

type UsageMap = Record<string, number>;

function read(): UsageMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? (parsed as UsageMap) : {};
  } catch {
    return {};
  }
}

export function recordDockVisit(key: string | null | undefined): void {
  if (!key || typeof window === 'undefined') return;
  try {
    const usage = read();
    usage[key] = (usage[key] ?? 0) + 1;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(usage));
  } catch {
    // Storage full or blocked: the dock falls back to catalogue order.
  }
}

/**
 * Pick at most `limit` keys: most-visited first, catalogue order breaking ties
 * (so a fresh device shows the first panels of the catalogue). The active key
 * is always included. The result keeps catalogue order.
 */
export function selectDockKeys(
  catalogue: readonly string[],
  activeKey: string | null | undefined,
  usage: UsageMap = read(),
  limit = DOCK_PANEL_LIMIT,
): string[] {
  if (catalogue.length <= limit) return [...catalogue];
  const rank = new Map(catalogue.map((key, index) => [key, index]));
  const picked = [...catalogue]
    .sort((a, b) => (usage[b] ?? 0) - (usage[a] ?? 0) || rank.get(a)! - rank.get(b)!)
    .slice(0, limit);
  if (activeKey && rank.has(activeKey) && !picked.includes(activeKey)) {
    picked[picked.length - 1] = activeKey;
  }
  const chosen = new Set(picked);
  return catalogue.filter((key) => chosen.has(key));
}
