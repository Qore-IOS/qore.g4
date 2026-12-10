import type { Transition } from 'framer-motion';

/**
 * Shared spring presets (apple-design `references/implementation.md` §1).
 * Components import these instead of hand-tuning stiffness/damping, so every
 * surface moves with one character. Bounce exists only in `sheet` and
 * `flick`, which follow a gesture that carried momentum.
 */
export const spring = {
  snappy: { type: 'spring', stiffness: 630, damping: 50 },
  default: { type: 'spring', stiffness: 440, damping: 42 },
  gentle: { type: 'spring', stiffness: 250, damping: 32 },
  sheet: { type: 'spring', stiffness: 440, damping: 34 },
  flick: { type: 'spring', stiffness: 250, damping: 25 },
} satisfies Record<string, Transition>;

/** Discrete, non-grabbable state changes (color, opacity, focus ring). */
export const ease = {
  fast: { duration: 0.12, ease: [0.4, 0, 0.2, 1] },
  normal: { duration: 0.2, ease: [0.4, 0, 0.2, 1] },
} satisfies Record<string, Transition>;
