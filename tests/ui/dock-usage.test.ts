import { test } from 'node:test';
import assert from 'node:assert/strict';
import { selectDockKeys } from '../../src/lib/dock-usage';

const katalog = ['dashboard', 'arama', 'mal-kabul', 'siparisler', 'direkt-transfer', 'stok-yonetimi', 'depo-sayim', 'raporlama', 'yonetim', 'cari-odeme'];

test('kullanım yoksa katalog sırasındaki ilk paneller seçilir', () => {
  assert.deepEqual(selectDockKeys(katalog, null, {}, 3), ['dashboard', 'arama', 'mal-kabul']);
});

test('en çok ziyaret edilenler seçilir ama katalog sırasında gösterilir', () => {
  const kullanim = { 'cari-odeme': 9, 'depo-sayim': 5, arama: 2 };
  assert.deepEqual(selectDockKeys(katalog, null, kullanim, 3), ['arama', 'depo-sayim', 'cari-odeme']);
});

test('açık panel her zaman dock’ta kalır', () => {
  const kullanim = { 'cari-odeme': 9, 'depo-sayim': 5, arama: 2 };
  assert.deepEqual(selectDockKeys(katalog, 'yonetim', kullanim, 3), ['depo-sayim', 'yonetim', 'cari-odeme']);
});

test('katalog sınırın altındaysa hepsi aynen döner', () => {
  assert.deepEqual(selectDockKeys(['a', 'b'], 'b', { a: 1 }, 8), ['a', 'b']);
});

test('katalogda olmayan açık anahtar seçimi bozmaz', () => {
  assert.deepEqual(selectDockKeys(katalog, 'bilinmeyen', {}, 2), ['dashboard', 'arama']);
});
