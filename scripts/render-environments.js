#!/usr/bin/env node
/**
 * Renders the app's environment wallpapers (public/environments/*.webp).
 *
 * visionOS places glass windows inside an "environment"; Qore's equivalent is
 * a sculpted wall of wooden slats that follow one smooth flow field, lit from
 * the upper right, with depth of field. Light theme: oak; dark theme: walnut.
 * The images are rendered once with Chromium's canvas and committed, so the
 * app pays no runtime cost. Deterministic: fixed seeds give identical output.
 *
 *   node scripts/render-environments.js            # writes public/environments
 *   node scripts/render-environments.js <outDir>
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const PALETTES = {
  day: {
    base: '#D9C3A5',
    woods: ['#E4CFB0', '#D8BC94', '#CCAA7E', '#E9D8BD', '#C9A273', '#DEC5A1'],
    gap: 'rgba(92,58,28,0.55)',
    lit: 'rgba(255,250,240,0.55)', dim: 'rgba(80,48,20,0.42)',
    grain: 'rgba(120,78,40,0.10)',
    light: [{ x: 0.82, y: 0.14, r: 0.7, c: 'rgba(255,251,242,0.70)' }, { x: 0.12, y: 0.02, r: 0.32, c: 'rgba(255,246,230,0.26)' }],
    vignette: 'rgba(70,42,16,0.30)', haze: 'rgba(246,238,226,0.12)', blur: 1.4, farBlur: 7,
  },
  night: {
    base: '#140E0A',
    woods: ['#3A2516', '#2E1D11', '#45301C', '#342214', '#4E3520', '#29190F'],
    gap: 'rgba(0,0,0,0.70)',
    lit: 'rgba(240,178,110,0.40)', dim: 'rgba(0,0,0,0.60)',
    grain: 'rgba(0,0,0,0.20)',
    light: [{ x: 0.8, y: 0.12, r: 0.68, c: 'rgba(214,146,80,0.30)' }, { x: 0.08, y: 0.98, r: 0.5, c: 'rgba(80,100,150,0.10)' }],
    vignette: 'rgba(0,0,0,0.62)', haze: 'rgba(12,8,6,0.06)', blur: 1.4, farBlur: 7,
  },
};

function render(W, H, P, seed) {
  let s = seed >>> 0;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = P.base; g.fillRect(0, 0, W, H);
  const unit = Math.max(W, H);
  const M = Math.round(21 * H / Math.min(W, H) * (W > H ? 1 : 0.62));
  const span = H * 1.5, top = -H * 0.25;
  const pitch = span / M;
  const k1 = (Math.PI * 2) / (unit * 1.35), k2 = (Math.PI * 2) / (unit * 0.62);
  // flow field: amplitude and phase drift slowly from slat to slat
  const field = (x, t) => {
    const A = unit * (0.085 + 0.045 * Math.sin(Math.PI * 2 * t * 0.9 + 0.8));
    const swell = unit * 0.075 * Math.exp(-Math.pow(x / W - 0.6, 2) / 0.05) * Math.sin(Math.PI * Math.min(1, Math.max(0, t * 1.15)));
    const B = unit * (0.018 + 0.012 * Math.cos(Math.PI * 2 * t * 1.4));
    const phi = 2.6 * t + 0.5 * Math.sin(3.1 * t);
    const psi = 1.7 * t + 0.4;
    return top + t * span + A * Math.sin(k1 * x + phi) + B * Math.sin(k2 * x + psi) - swell - 0.10 * H * (x / W);
  };
  const step = 6;
  for (let i = 0; i <= M; i++) {
    const t = i / M, t2 = (i + 0.94) / M;
    const wood = P.woods[Math.floor(rnd() * P.woods.length)];
    const yA = (x) => field(x, t), yB = (x) => field(x, t2);
    // slat body
    g.beginPath();
    for (let x = -step; x <= W + step; x += step) g.lineTo(x, yA(x));
    for (let x = W + step; x >= -step; x -= step) g.lineTo(x, yB(x));
    g.closePath(); g.fillStyle = wood; g.fill();
    // light by slope (light from upper right): rising-to-the-right faces are lit
    for (let x = -step; x <= W; x += step) {
      const slope = (yA(x + step) - yA(x)) / step; // <0 means rising to the right
      const lit = Math.max(0, Math.min(1, -slope * 1.6));
      const dim = Math.max(0, Math.min(1, slope * 1.6));
      if (lit < 0.02 && dim < 0.02) continue;
      g.beginPath();
      g.moveTo(x, yA(x)); g.lineTo(x + step + 0.6, yA(x + step));
      g.lineTo(x + step + 0.6, yB(x + step)); g.lineTo(x, yB(x)); g.closePath();
      g.fillStyle = lit > dim
        ? P.lit.replace(/[\d.]+\)$/, (m) => (parseFloat(m) * lit).toFixed(3) + ')')
        : P.dim.replace(/[\d.]+\)$/, (m) => (parseFloat(m) * dim).toFixed(3) + ')');
      g.fill();
    }
    // cylindrical rounding: bright upper lip, shaded lower lip
    const lip = (a, col, w) => {
      g.beginPath();
      for (let x = -step; x <= W + step; x += step) g.lineTo(x, yA(x) + (yB(x) - yA(x)) * a);
      g.lineWidth = w; g.strokeStyle = col; g.stroke();
    };
    lip(0.16, P.lit.replace(/[\d.]+\)$/, (m) => (parseFloat(m) * 0.55).toFixed(3) + ')'), pitch * 0.16);
    lip(0.92, P.dim.replace(/[\d.]+\)$/, (m) => (parseFloat(m) * 0.6).toFixed(3) + ')'), pitch * 0.14);
    // grain
    for (let j = 0; j < 7; j++) {
      const a = 0.12 + rnd() * 0.76, w = (rnd() - 0.5) * pitch * 0.2, kk = k2 * (1.5 + rnd() * 2);
      g.beginPath();
      for (let x = -step; x <= W + step; x += step) g.lineTo(x, yA(x) + (yB(x) - yA(x)) * a + w * Math.sin(kk * x));
      g.lineWidth = 0.5 + rnd() * 1.1; g.strokeStyle = P.grain; g.stroke();
    }
    // gap between slats
    g.beginPath();
    for (let x = -step; x <= W + step; x += step) g.lineTo(x, yB(x) + pitch * 0.03);
    g.lineWidth = Math.max(1.2, pitch * 0.07); g.strokeStyle = P.gap; g.stroke();
  }
  g.globalCompositeOperation = 'screen';
  for (const L of P.light) {
    const r = g.createRadialGradient(L.x * W, L.y * H, 0, L.x * W, L.y * H, L.r * unit);
    r.addColorStop(0, L.c); r.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = r; g.fillRect(0, 0, W, H);
  }
  g.globalCompositeOperation = 'source-over';
  g.fillStyle = P.haze; g.fillRect(0, 0, W, H);
  const v = g.createRadialGradient(W * 0.55, H * 0.45, unit * 0.22, W * 0.5, H * 0.5, unit * 0.78);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, P.vignette);
  g.fillStyle = v; g.fillRect(0, 0, W, H);
  const px = (v) => (v * Math.min(W, H) / 900).toFixed(2) + 'px';
  const out = document.createElement('canvas'); out.width = W; out.height = H;
  const o = out.getContext('2d');
  o.filter = `blur(${px(P.farBlur)})`; o.drawImage(c, 0, 0); o.filter = 'none';
  // in-focus region around the light pool, feathered into the far blur
  const near = document.createElement('canvas'); near.width = W; near.height = H;
  const n = near.getContext('2d');
  n.filter = `blur(${px(P.blur)})`; n.drawImage(c, 0, 0); n.filter = 'none';
  n.globalCompositeOperation = 'destination-in';
  const m = n.createRadialGradient(W * 0.62, H * 0.38, 0, W * 0.62, H * 0.38, unit * 0.62);
  m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(0.55, 'rgba(0,0,0,0.85)'); m.addColorStop(1, 'rgba(0,0,0,0)');
  n.fillStyle = m; n.fillRect(0, 0, W, H);
  o.drawImage(near, 0, 0);
  return out.toDataURL('image/webp', 0.82);
}

(async () => {
  const outDir = process.argv[2] || path.join(__dirname, '..', 'public', 'environments');
  fs.mkdirSync(outDir, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.setContent('<html><body></body></html>');
  const jobs = [['oak', 'day', 2560, 1600, 21], ['walnut', 'night', 2560, 1600, 21], ['oak-portrait', 'day', 1290, 2600, 33], ['walnut-portrait', 'night', 1290, 2600, 33]];
  for (const [name, palette, W, H, seed] of jobs) {
    const pal = PALETTES[palette];
    const data = await p.evaluate(`(${render.toString()})(${W},${H},${JSON.stringify(pal)},${seed})`);
    const buf = Buffer.from(data.split(',')[1], 'base64');
    fs.writeFileSync(path.join(outDir, `${name}.webp`), buf);
    console.log(name, (buf.length / 1024).toFixed(0) + ' KB');
  }
  await b.close();
})();
