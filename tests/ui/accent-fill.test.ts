import { test } from 'node:test';
import assert from 'node:assert/strict';
import { accentFill, isSharedAccent } from '../../src/lib/accent-fill';

test('shared bronze accent uses the contrast-safe fill token', () => {
  assert.equal(accentFill({ primary: '#C98A57', accent: '#E0B776' }), 'var(--qc-accent-glass)');
  assert.equal(accentFill({ primary: 'var(--qc-accent)', accent: 'var(--qc-accent2)' }), 'var(--qc-accent-glass)');
});

test('a module-specific accent keeps its own gradient', () => {
  const ac = { primary: '#2563EB', accent: '#60A5FA' };
  assert.equal(isSharedAccent(ac), false);
  assert.equal(accentFill(ac), 'linear-gradient(180deg, #60A5FA, #2563EB)');
});
