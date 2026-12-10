/**
 * Navigation catalogue for the desktop sidebar.
 *
 * The sidebar lists every panel the user can open, grouped by the work it
 * serves, in a fixed order. Nothing moves as usage changes, so a panel is
 * always found in the same place. Pure data and functions, with no React and
 * no DOM, so the grouping and the active-route rules are unit-tested.
 */

export interface NavLink {
  key: string;
  href?: string;
  subItems?: NavLink[];
}

export interface NavGroup<T> {
  id: string;
  /** Section heading; null for the top group, which has no heading. */
  title: string | null;
  items: T[];
}

const GROUPS: { id: string; title: string | null; keys: string[] }[] = [
  { id: 'genel', title: null, keys: ['dashboard', 'arama', 'planner'] },
  {
    id: 'depo',
    title: 'Depo ve Stok',
    keys: ['mal-kabul', 'siparisler', 'direkt-transfer', 'stok-yonetimi', 'depo-sayim', 'route-planlayici'],
  },
  {
    id: 'laboratuvar',
    title: 'Laboratuvar',
    keys: ['laboratuvar-yonetimi', 'urun-kullanim', 'sarf-dagitim', 'numune-arsivi', 'cihazdan-cikan-kit'],
  },
  {
    id: 'cihaz',
    title: 'Cihaz ve Servis',
    keys: ['cihaz-yonetimi-ana', 'bakim-takip', 'kumulatif-hesaplama', 'cihaz-ustu-hesaplama'],
  },
  {
    id: 'analiz',
    title: 'Analiz ve Rapor',
    keys: ['is-analizi', 'total-verimlilik', 'cost-dashboard', 'raporlama'],
  },
  { id: 'finans', title: 'Satın Alma ve Finans', keys: ['satin-alma', 'cari-odeme'] },
  { id: 'yonetim', title: 'Yönetim', keys: ['personel-islemleri', 'tanimlar', 'yonetim'] },
];

const OTHER_GROUP = { id: 'diger', title: 'Diğer' };

/**
 * Split items into the catalogue's sections. Items keep their catalogue order
 * inside a section; empty sections are dropped; keys the catalogue does not
 * know go to a trailing "Diğer" section so no panel is ever hidden.
 */
export function groupNavItems<T extends { key: string }>(items: readonly T[]): NavGroup<T>[] {
  const byKey = new Map(items.map((item) => [item.key, item]));
  const placed = new Set<string>();
  const groups: NavGroup<T>[] = [];

  for (const group of GROUPS) {
    const members = group.keys.flatMap((key) => {
      const item = byKey.get(key);
      if (!item) return [];
      placed.add(key);
      return [item];
    });
    if (members.length > 0) groups.push({ id: group.id, title: group.title, items: members });
  }

  const rest = items.filter((item) => !placed.has(item.key));
  if (rest.length > 0) groups.push({ ...OTHER_GROUP, items: rest });
  return groups;
}

function hrefMatches(pathname: string, href: string): boolean {
  if (!href || href === '/') return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Which top-level item (and which sub item, if any) owns the current route.
 * The longest matching href wins, so '/yonetim/tanimlar' selects "Tanımlar"
 * rather than "Yönetim", and '/mal-kabul/123' still selects "Mal Kabul".
 */
export function matchActiveNav(
  pathname: string | null | undefined,
  items: readonly NavLink[],
): { key: string | null; subKey: string | null } {
  let best = { key: null as string | null, subKey: null as string | null, length: -1 };
  if (!pathname) return { key: null, subKey: null };

  const visit = (topKey: string, node: NavLink, isSub: boolean) => {
    if (node.href && hrefMatches(pathname, node.href) && node.href.length > best.length) {
      best = { key: topKey, subKey: isSub ? node.key : null, length: node.href.length };
    }
    node.subItems?.forEach((child) => visit(topKey, child, true));
  };

  items.forEach((item) => visit(item.key, item, false));
  return { key: best.key, subKey: best.subKey };
}

/**
 * Two-stop colour for each panel's app-style icon tile (the "Channels & Apps"
 * row of the TV app). Moved here from the old bottom dock so the sidebar and
 * the home screen paint a panel in the same colour.
 */
export const NAV_ICON_COLORS: Record<string, [string, string]> = {
  dashboard: ['#3b82f6', '#1d4ed8'],
  planner: ['#8b5cf6', '#6d28d9'],
  arama: ['#14b8a6', '#0d9488'],
  'mal-kabul': ['#22c55e', '#16a34a'],
  siparisler: ['#f97316', '#ea580c'],
  'direkt-transfer': ['#6366f1', '#4f46e5'],
  'stok-yonetimi': ['#10b981', '#059669'],
  'depo-sayim': ['#06b6d4', '#0891b2'],
  'route-planlayici': ['#ec4899', '#db2777'],
  'laboratuvar-yonetimi': ['#8b5cf6', '#7c3aed'],
  'urun-kullanim': ['#f59e0b', '#d97706'],
  'sarf-dagitim': ['#f43f5e', '#e11d48'],
  'numune-arsivi': ['#64748b', '#475569'],
  'cihazdan-cikan-kit': ['#ef4444', '#dc2626'],
  'is-analizi': ['#0ea5e9', '#0284c7'],
  'total-verimlilik': ['#d946ef', '#c026d3'],
  'cost-dashboard': ['#eab308', '#ca8a04'],
  'cihaz-yonetimi-ana': ['#eab308', '#ca8a04'],
  raporlama: ['#60a5fa', '#4f46e5'],
  'kumulatif-hesaplama': ['#06b6d4', '#0891b2'],
  'cihaz-ustu-hesaplama': ['#f43f5e', '#e11d48'],
  'personel-islemleri': ['#14b8a6', '#06b6d4'],
  'bakim-takip': ['#f97316', '#ea580c'],
  tanimlar: ['#6b7280', '#4b5563'],
  'satin-alma': ['#f97316', '#ef4444'],
  'cari-odeme': ['#22c55e', '#16a34a'],
  yonetim: ['#6b7280', '#374151'],
  notifications: ['#ef4444', '#f43f5e'],
  // Sub items
  depolar: ['#0ea5e9', '#0284c7'],
  'borc-depolar': ['#6366f1', '#4f46e5'],
  'urun-kodlari': ['#f97316', '#ea580c'],
  adresler: ['#ec4899', '#db2777'],
  laboratuvarlar: ['#8b5cf6', '#7c3aed'],
  kullanicilar: ['#14b8a6', '#0d9488'],
  'test-yonetimi': ['#06b6d4', '#0891b2'],
  'barkod-formatlari': ['#64748b', '#475569'],
  'personel-yonetimi': ['#f59e0b', '#d97706'],
  'envanter-yonetimi': ['#22c55e', '#16a34a'],
  kisisellistirme: ['#d946ef', '#c026d3'],
  'oturum-yonetimi': ['#ef4444', '#dc2626'],
  'ek-mesai': ['#f97316', '#ea580c'],
  'izin-yonetimi': ['#22c55e', '#16a34a'],
  'masraf-yonetimi': ['#eab308', '#ca8a04'],
  'hareketsiz-stok': ['#64748b', '#475569'],
  'minmax-grafik': ['#3b82f6', '#1d4ed8'],
  'gecmis-stok': ['#8b5cf6', '#7c3aed'],
  'urun-talep': ['#3b82f6', '#1d4ed8'],
  'tuketim-istatistikleri': ['#d946ef', '#c026d3'],
  'kullanim-dogrulama': ['#22c55e', '#16a34a'],
  'mal-kabul-gecmis': ['#64748b', '#475569'],
  'siparis-gecmis': ['#f59e0b', '#d97706'],
  'teknik-servis': ['#f97316', '#ea580c'],
  'ariza-yonetimi': ['#ef4444', '#dc2626'],
  'ek-mesai-bildirimi': ['#f97316', '#ea580c'],
  'islem-formlarim': ['#6366f1', '#4f46e5'],
  stogum: ['#10b981', '#059669'],
};

const FALLBACK_COLORS: [string, string] = ['#6b7280', '#4b5563'];

export function navIconColors(key: string): [string, string] {
  return NAV_ICON_COLORS[key] ?? FALLBACK_COLORS;
}
