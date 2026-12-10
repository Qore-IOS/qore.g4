import { test } from 'node:test';
import assert from 'node:assert/strict';
import { groupNavItems, matchActiveNav, navIconColors } from '../../src/lib/nav-catalogue';

const items = [
  { key: 'yonetim', href: '/yonetim' },
  { key: 'dashboard', href: '/dashboard' },
  { key: 'mal-kabul', href: '/mal-kabul' },
  { key: 'planner' },
  { key: 'tanimlar', href: '/yonetim/tanimlar', subItems: [{ key: 'depolar', href: '/yonetim/tanimlar/depolar' }] },
  { key: 'bilinmeyen-panel', href: '/bilinmeyen' },
  { key: 'siparisler', href: '/siparisler' },
];

test('paneller sabit bölümlere katalog sırasıyla ayrılır', () => {
  const groups = groupNavItems(items);
  assert.deepEqual(
    groups.map((g) => [g.id, g.items.map((i) => i.key)]),
    [
      ['genel', ['dashboard', 'planner']],
      ['depo', ['mal-kabul', 'siparisler']],
      ['yonetim', ['tanimlar', 'yonetim']],
      ['diger', ['bilinmeyen-panel']],
    ],
  );
});

test('üst bölümün başlığı yoktur, boş bölümler atlanır', () => {
  const groups = groupNavItems([{ key: 'dashboard' }]);
  assert.equal(groups.length, 1);
  assert.equal(groups[0].title, null);
});

test('hiçbir panel kaybolmaz', () => {
  const total = groupNavItems(items).reduce((n, g) => n + g.items.length, 0);
  assert.equal(total, items.length);
});

test('en uzun eşleşen yol seçilir', () => {
  assert.deepEqual(matchActiveNav('/yonetim/tanimlar', items), { key: 'tanimlar', subKey: null });
  assert.deepEqual(matchActiveNav('/yonetim/kisisellistirme', items), { key: 'yonetim', subKey: null });
});

test('alt sayfa üst paneli ve alt öğeyi işaretler', () => {
  assert.deepEqual(matchActiveNav('/yonetim/tanimlar/depolar', items), { key: 'tanimlar', subKey: 'depolar' });
  assert.deepEqual(matchActiveNav('/mal-kabul/abc-123', items), { key: 'mal-kabul', subKey: null });
});

test('yalnızca tam yol parçası eşleşir', () => {
  assert.deepEqual(matchActiveNav('/mal-kabul-gecmis', items), { key: null, subKey: null });
  assert.deepEqual(matchActiveNav(null, items), { key: null, subKey: null });
});

test('bilinmeyen panel nötr renge düşer', () => {
  assert.deepEqual(navIconColors('yok-boyle-bir-panel'), ['#6b7280', '#4b5563']);
  assert.deepEqual(navIconColors('mal-kabul'), ['#22c55e', '#16a34a']);
});
