import { test } from 'node:test';
import assert from 'node:assert/strict';
import { accentFill, accentInk, isSharedAccent, tint } from '../../src/lib/accent-fill';

test('shared bronze accent uses the contrast-safe fill token', () => {
  assert.equal(accentFill({ primary: '#C98A57', accent: '#E0B776' }), 'var(--qc-accent-glass)');
  assert.equal(accentFill({ primary: 'var(--qc-accent)', accent: 'var(--qc-accent2)' }), 'var(--qc-accent-glass)');
});

test('a module-specific accent keeps its own gradient and ink', () => {
  const ac = { primary: '#2563EB', accent: '#60A5FA' };
  assert.equal(isSharedAccent(ac), false);
  assert.equal(accentFill(ac), 'linear-gradient(180deg, #60A5FA, #2563EB)');
  assert.equal(accentInk(ac), '#2563EB');
});

test('shared accent text uses the themed accent ink', () => {
  assert.equal(accentInk({ primary: '#C98A57', accent: '#E0B776' }), 'var(--qc-accent)');
});

test('tint works for hex colors and CSS variables', () => {
  assert.equal(tint('#C98A57', 0x16), 'color-mix(in srgb, #C98A57 8.6%, transparent)');
  assert.equal(tint('var(--qc-accent)', 0xff), 'color-mix(in srgb, var(--qc-accent) 100%, transparent)');
  assert.equal(tint('#000', 0), 'color-mix(in srgb, #000 0%, transparent)');
});
