import { test } from 'node:test';
import assert from 'node:assert/strict';
import { touchesServerOnlyCollection } from '../../src/lib/data/server-only-collections';

test('takvim token koleksiyonu okuması reddedilir (belge, koleksiyon ve grup)', () => {
  assert.equal(touchesServerOnlyCollection({ action: 'read', ref: { kind: 'document', path: 'calendarConnections/u1' } }), true);
  assert.equal(touchesServerOnlyCollection({ action: 'read', ref: { kind: 'collection', path: 'calendarConnections' } }), true);
  assert.equal(touchesServerOnlyCollection({ action: 'count', ref: { kind: 'group', path: 'calendarOAuthStates' } }), true);
});

test('alt koleksiyon olarak da yakalanır', () => {
  assert.equal(touchesServerOnlyCollection({ action: 'read', ref: { kind: 'collection', path: 'users/u1/calendarConnections' } }), true);
});

test('yazım ve okuma sürümü listelerindeki yollar da denetlenir', () => {
  assert.equal(touchesServerOnlyCollection({ action: 'write', operations: [{ kind: 'set', path: 'depoStok/a', data: {} }, { kind: 'delete', path: 'calendarOAuthStates/x' }] }), true);
  assert.equal(touchesServerOnlyCollection({ action: 'write', operations: [], reads: [{ path: 'calendarConnections/u1', version: '1' }] }), true);
});

test('belge kimliği koleksiyon adıyla aynı olsa bile sıradan koleksiyonlar etkilenmez', () => {
  assert.equal(touchesServerOnlyCollection({ action: 'read', ref: { kind: 'document', path: 'settings/calendarConnections' } }), false);
  assert.equal(touchesServerOnlyCollection({ action: 'read', ref: { kind: 'collection', path: 'depoStok' } }), false);
  assert.equal(touchesServerOnlyCollection({ action: 'write', operations: [{ kind: 'set', path: 'orders/o1', data: {} }] }), false);
  assert.equal(touchesServerOnlyCollection(null), false);
});
