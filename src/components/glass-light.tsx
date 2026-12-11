'use client';

import { useEffect } from 'react';

/**
 * Liquid Glass ışığı: basılan (ya da imleçle üzerinde gezilen) cam kontrolün
 * içinde ışığın doğacağı noktayı `--lg-x` / `--lg-y` CSS değişkenleri olarak
 * yazar. Görselin kendisi globals.css'teki `.lg-press::after` katmanıdır;
 * yalnızca opacity'si değişir (apple-design §11).
 *
 * - Basma: ışık AYNI karede, parmağın/imlecin altında doğar (§1 — geri
 *   bildirim pointer-down'da).
 * - Hover: yalnızca gerçek imleçte `(hover: hover) and (pointer: fine)`;
 *   dokunmatikte hareket izlenmez. rAF ile karede en fazla bir yazım.
 * - React durumu yok; uygulama genelinde tek bir belge dinleyicisi.
 */
export function GlassLight() {
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    let raf = 0;
    let target: HTMLElement | null = null;
    let x = 0;
    let y = 0;

    const write = () => {
      raf = 0;
      if (!target) return;
      const rect = target.getBoundingClientRect();
      target.style.setProperty('--lg-x', `${(x - rect.left).toFixed(1)}px`);
      target.style.setProperty('--lg-y', `${(y - rect.top).toFixed(1)}px`);
    };

    const locate = (e: PointerEvent): HTMLElement | null => {
      const el = e.target instanceof Element ? e.target.closest('.lg-press') : null;
      return el instanceof HTMLElement ? el : null;
    };

    const onDown = (e: PointerEvent) => {
      const el = locate(e);
      if (!el) return;
      target = el;
      x = e.clientX;
      y = e.clientY;
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      write();
    };

    const onMove = (e: PointerEvent) => {
      if (!finePointer.matches) return;
      const el = locate(e);
      if (!el) return;
      target = el;
      x = e.clientX;
      y = e.clientY;
      if (!raf) raf = requestAnimationFrame(write);
    };

    document.addEventListener('pointerdown', onDown, { capture: true, passive: true });
    document.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      document.removeEventListener('pointerdown', onDown, { capture: true });
      document.removeEventListener('pointermove', onMove);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return null;
}
