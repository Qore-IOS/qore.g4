/**
 * @fileoverview Mal Kabul — claymorphic cream design kit
 * @description Shared design tokens, keyframes and presentational components
 * for the Mal Kabul panel + history page, matching the Siparişler / Direkt
 * Transfer cream-clay language.
 */

'use client';

import React, { useState } from 'react';
import { Camera, Plus, FileText, Search, RefreshCw, Check, Package, QrCode, Box, Trash2, ArrowRight, MapPin, AlertTriangle, FileSpreadsheet } from 'lucide-react';

// ── Cream clay design tokens (matches Siparişler / Direkt Transfer) ──────────
export const MK_C = {
  // Renkler globals.css'teki --qc-* değişkenlerinden okunur; böylece açık/koyu
  // tema değişince tüm clay panelleri tek noktadan yeniden renklenir.
  bg0: 'var(--qc-bg0)',
  surface: 'var(--qc-surface)',
  surface2: 'var(--qc-surface2)',
  surfaceHi: 'var(--qc-surface-hi)',
  ink1: 'var(--qc-ink1)',
  ink2: 'var(--qc-ink2)',
  ink3: 'var(--qc-ink3)',
  line: 'var(--qc-line)',
  accent: 'var(--qc-accent)',
  accent2: 'var(--qc-accent2)',
  accentGlow: 'var(--qc-accent-glow)',
  waterSolid: 'var(--qc-water-solid)',
  waterDeep: 'var(--qc-water-deep)',
  amber: 'var(--qc-amber)',
  amberSoft: 'var(--qc-amber-soft)',
  danger: 'var(--qc-danger)',
  /** Small red text (inside a red-tinted chip too). */
  dangerInk: 'var(--qc-danger-ink)',
  // tvOS seçimi: segment/sekme/liste seçiminde beyaz hap, koyu metin.
  selectBg: 'var(--qc-select-bg)',
  selectInk: 'var(--qc-select-ink)',
  selectShadow: 'var(--qc-select-shadow)',
  // accent'in şeffaf tonları — daha önce `${C.accentA09}` gibi hex+alfa
  // birleştirmesiyle üretiliyordu, var() ile bu mümkün olmadığı için token'landı.
  accentA08: 'color-mix(in srgb, var(--qc-accent) 8%, transparent)',
  accentA09: 'color-mix(in srgb, var(--qc-accent) 9%, transparent)',
  accentA25: 'color-mix(in srgb, var(--qc-accent) 25%, transparent)',
  accentA27: 'color-mix(in srgb, var(--qc-accent) 27%, transparent)',
  accentA33: 'color-mix(in srgb, var(--qc-accent) 33%, transparent)',
  accentA40: 'color-mix(in srgb, var(--qc-accent) 40%, transparent)',
  accentA67: 'color-mix(in srgb, var(--qc-accent) 67%, transparent)',
  accentA80: 'color-mix(in srgb, var(--qc-accent) 80%, transparent)',
  amberA27: 'color-mix(in srgb, var(--qc-amber) 27%, transparent)',
  ink3A40: 'color-mix(in srgb, var(--qc-ink3) 40%, transparent)',
  // Durum renklerinin yumuşak zeminleri. Daha önce panellerde `rgba(111,181,133,0.14)`
  // gibi açık-tema sabitleriyle yazılıyordu; token'a bağlanınca koyu temada da
  // doğru tonu alıyorlar.
  waterA14: 'color-mix(in srgb, var(--qc-water-solid) 14%, transparent)',
  waterA09: 'color-mix(in srgb, var(--qc-water-solid) 9%, transparent)',
  dangerA12: 'color-mix(in srgb, var(--qc-danger) 12%, transparent)',
  dangerA18: 'color-mix(in srgb, var(--qc-danger) 18%, transparent)',
  skyA16: 'color-mix(in srgb, var(--qc-sky) 16%, transparent)',
  violetA16: 'color-mix(in srgb, var(--qc-violet) 16%, transparent)',
  // Malzemenin ışığı yakaladığı iç parlaklık (açık: beyaz, koyu: bronz kırıntı).
  hi: 'var(--qc-hi)',
  hiStrong: 'var(--qc-hi-strong)',
  // Kısayol döşemesinin ikon yüzeyi ve bronz panelin gradyan durakları.
  tileFace: 'var(--qc-tile-face)',
  brownTop: 'var(--qc-brown-top)',
  brownMid: 'var(--qc-brown-mid)',
  brownDeep: 'var(--qc-brown-deep)',
  onBrown: 'var(--qc-on-brown)',
  tileGlyph: 'var(--qc-tile-glyph)',
  floatShadow: 'var(--qc-float-shadow)',
  waterHi: 'var(--qc-water-hi)',
  radius: 24,
  radiusSm: 16,
  radiusLg: 32,
  radiusPill: 999,
  clay: 'var(--qc-clay)',
  clayPress: 'var(--qc-clay-press)',
  clayInset: 'var(--qc-clay-inset)',
  clayFlat: 'var(--qc-clay-flat)',
} as const;

/** Keyframes + shell helpers injected once per page. */
export function MkClayStyles() {
  return (
    <style>{`
      @keyframes mkAmberPulse {
        0%,100% { box-shadow: 0 0 0 0 rgba(224,163,62,0.45), inset 0 3px 5px rgba(255,255,255,0.6), inset 0 -5px 9px rgba(150,100,30,0.35); }
        50% { box-shadow: 0 0 0 10px rgba(224,163,62,0), inset 0 3px 5px rgba(255,255,255,0.6), inset 0 -5px 9px rgba(150,100,30,0.35); }
      }
      @keyframes mkReadyGlow {
        0%,100% { box-shadow: inset 0 1px 1px rgba(255,255,255,0.9), inset 0 -3px 7px rgba(178,160,128,0.14), 0 10px 24px -12px rgba(150,128,96,0.34), 0 2px 6px -2px rgba(150,128,96,0.16), 0 0 0 1.5px rgba(111,181,133,0.55), 0 0 16px -3px rgba(111,181,133,0.25); }
        50% { box-shadow: inset 0 1px 1px rgba(255,255,255,0.9), inset 0 -3px 7px rgba(178,160,128,0.14), 0 10px 24px -12px rgba(150,128,96,0.34), 0 2px 6px -2px rgba(150,128,96,0.16), 0 0 0 1.5px rgba(111,181,133,0.9), 0 0 26px 1px rgba(111,181,133,0.5); }
      }
      @keyframes mkLivePulse { 0%,100% { box-shadow: 0 0 0 0 rgba(111,181,133,0.55); } 70% { box-shadow: 0 0 0 7px rgba(111,181,133,0); } }
      @keyframes mkCountPop { 0% { transform: scale(0.55); opacity: 0; } 55% { transform: scale(1.18); } 100% { transform: scale(1); opacity: 1; } }
      @keyframes mkBob { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-2px); } }
      @keyframes mkSpin { to { transform: rotate(360deg); } }
      @keyframes mkPopIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
      @keyframes mkFadeIn { from { opacity: 0; } to { opacity: 1; } }
      @keyframes mkValueFlash {
        0% { transform: scale(1); }
        30% { transform: scale(1.07); text-shadow: 0 0 16px rgba(201,138,87,0.55); }
        100% { transform: scale(1); text-shadow: none; }
      }
      @keyframes mkRise { from { opacity: 0; transform: translateY(14px) scale(0.97); } to { opacity: 1; transform: none; } }
      @keyframes mkPeakPop { 0% { opacity: 0; transform: translateY(6px) scale(0.6); } 60% { transform: translateY(0) scale(1.12); } 100% { opacity: 1; transform: scale(1); } }
      @media (prefers-reduced-motion: reduce) {
        .clay-shell *, .mk-shell * { animation-duration: 0.001ms !important; animation-iteration-count: 1 !important; transition-duration: 0.001ms !important; }
      }
      .mk-shell { font-family: var(--qc-font); background: var(--qc-shell-bg); color: var(--qc-ink1); min-height: 100vh; -webkit-font-smoothing: antialiased; }
      .mk-grid-kpi { display: grid; grid-template-columns: minmax(0,1fr) minmax(0,1.15fr); gap: 14px; }
      @media (max-width: 1079px) { .mk-grid-kpi { grid-template-columns: 1fr; } }
    `}</style>
  );
}

// ── Canonical clay shell ─────────────────────────────────────────────────────
/**
 * Kök sarmalayıcı for clay (krem) tasarımlı paneller.
 *
 * Gelecekte clay'e geçecek HER panel içeriğini bununla sarmalamalı (veya
 * doğrudan `clay-shell` sınıfını kök div'ine eklemeli). Bu sayede:
 *  - viewport baştan başa krem ile sarılır (gri tema zemini görünmez),
 *  - page-shell'in yan boşluğu/genişlik sınırı kaldırılır (köşeli ara katman
 *    oluşmaz),
 *  - clay keyframe'leri (mkSpin, mkPopIn, …) otomatik enjekte edilir.
 *
 * Zemin/çerçeve davranışı globals.css'teki `.clay-shell` sözleşmesiyle gelir;
 * yeni panel eklerken globals.css'i düzenlemeye gerek yoktur.
 */
export function ClayShell({ children, className, style }: {
  children: React.ReactNode; className?: string; style?: React.CSSProperties;
}) {
  return (
    <>
      <MkClayStyles />
      <div aria-hidden className="clay-shell-backdrop" />
      <div className={['clay-shell', className].filter(Boolean).join(' ')} style={style}>
        {children}
      </div>
    </>
  );
}

/** Kök clay sarmalayıcı sınıf adı — manuel kullanım için (örn. className birleştirme). */
export const CLAY_SHELL_CLASS = 'clay-shell';

const C = MK_C;

// ── Top stepper (Depo → Okut → Kabul) ────────────────────────────────────────
export function MkTopStepper({ active }: { active: number }) {
  const steps = ['Depo', 'Okut', 'Kabul'];
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      {steps.map((label, i) => {
        const cur = active === i;
        const done = active > i;
        return (
          <React.Fragment key={label}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <span style={{
                width: 30, height: 30, borderRadius: '50%', display: 'grid', placeItems: 'center', fontSize: 13, fontWeight: 800, flexShrink: 0,
                background: done ? 'linear-gradient(180deg, #8FD3A6, #6FB585)' : cur ? 'var(--qc-accent-glass)' : C.surface2,
                boxShadow: done
                  ? '0 5px 14px -5px rgba(111,181,133,0.55), inset 0 1px 0 rgba(255,255,255,0.35)'
                  : cur
                  ? `0 5px 14px -5px ${C.accentGlow}, inset 0 1px 0 rgba(255,255,255,0.35)`
                  : C.clayInset,
                color: (done || cur) ? '#fff' : C.ink3, transition: 'all 320ms cubic-bezier(0.34,1.56,0.64,1)',
                transform: cur ? 'scale(1.08)' : 'scale(1)',
              }}>{done ? <Check size={14} /> : i + 1}</span>
              <span style={{ fontSize: 13.5, fontWeight: cur ? 800 : 600, color: cur ? C.ink1 : done ? C.waterDeep : C.ink3, whiteSpace: 'nowrap', transition: 'color 320ms ease' }}>{label}</span>
            </div>
            {i < 2 && (
              <div style={{ width: 32, height: 3, borderRadius: 2, overflow: 'hidden', background: C.surface2, boxShadow: C.clayInset }}>
                <div style={{ height: '100%', width: active > i ? '100%' : '0%', background: `linear-gradient(90deg, ${C.waterSolid}, ${C.waterDeep})`, borderRadius: 2, transition: 'width 400ms ease' }} />
              </div>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

// ── Soft pill button (Geçmiş / Bekleyen İrsaliyeler) ─────────────────────────
export function MkSoftBtn({ icon, children, onClick, disabled, badge, accentIcon = true }: {
  icon?: React.ReactNode; children: React.ReactNode; onClick?: () => void; disabled?: boolean; badge?: number; accentIcon?: boolean;
}) {
  return (
    <button onClick={disabled ? undefined : onClick} disabled={disabled} style={{
      all: 'unset', cursor: disabled ? 'not-allowed' : 'pointer', position: 'relative', display: 'inline-flex', alignItems: 'center', gap: 9,
      height: 46, padding: '0 18px', borderRadius: C.radiusSm,
      background: `linear-gradient(180deg, ${C.surfaceHi}, ${C.surface2})`, boxShadow: C.clay,
      color: C.ink1, fontSize: 14, fontWeight: 700, whiteSpace: 'nowrap', opacity: disabled ? 0.5 : 1,
    }}>
      {icon && <span style={{ color: accentIcon ? C.accent : C.ink2, display: 'inline-flex' }}>{icon}</span>}
      {children}
      {badge != null && badge > 0 && (
        <span style={{ position: 'absolute', top: -7, right: -7, minWidth: 22, height: 22, padding: '0 6px', borderRadius: 999, display: 'grid', placeItems: 'center', background: 'hsl(var(--destructive))', color: '#fff', fontSize: 12, fontWeight: 800, boxShadow: '0 4px 9px -3px rgba(192,121,106,0.7)' }}>{badge}</span>
      )}
    </button>
  );
}

// ── Readiness KPI card ───────────────────────────────────────────────────────
const MK_READY_STEPS = ['Barkod formatları', 'Stok & adres verileri', 'İrsaliye eşleştirme'];

export type MkLastItem = { stokAdi: string; stokKodu: string; seriNumarasi?: string; lotNumarasi?: string; miad?: string; qty: number; unit: string } | null;

export function MkReadinessCard({ stage, ready, pct, lastItem, lotCount, unitCount, pulse, onReload, feedback }: {
  stage: number; ready: boolean; pct: number; lastItem: MkLastItem; lotCount: number; unitCount: number; pulse: boolean; onReload: () => void;
  feedback?: { type: 'success' | 'error'; message: string } | null;
}) {
  const readyShadow = `${C.clay}, 0 0 0 1.5px rgba(111,181,133,0.55), 0 0 16px -3px rgba(111,181,133,0.25)`;
  const loadingShadow = `${C.clay}, 0 0 0 1.5px rgba(224,163,62,0.32)`;
  return (
    <div style={{
      padding: 16, borderRadius: C.radius, minHeight: 184,
      background: `linear-gradient(180deg, ${C.surface} 0%, ${C.surface2} 100%)`,
      boxShadow: ready ? readyShadow : loadingShadow,
      animation: ready ? 'mkReadyGlow 2.6s ease-in-out infinite' : undefined,
      transition: 'box-shadow 600ms ease', display: 'flex', flexDirection: 'column',
    }}>
      {ready
        ? <MkReadyView lastItem={lastItem} lotCount={lotCount} unitCount={unitCount} pulse={pulse} onReload={onReload} feedback={feedback} />
        : <MkPreparingView stage={stage} pct={pct} onReload={onReload} />}
    </div>
  );
}

function MkReloadBtn({ onReload, size = 34 }: { onReload: () => void; size?: number }) {
  return (
    <button onClick={onReload} aria-label="Yeniden yükle" style={{
      all: 'unset', cursor: 'pointer', width: size, height: size, borderRadius: '50%', flexShrink: 0,
      display: 'grid', placeItems: 'center', color: C.ink2,
      background: `linear-gradient(180deg, ${C.surfaceHi}, ${C.surface2})`, boxShadow: C.clayFlat,
    }}><RefreshCw size={16} /></button>
  );
}

function MkReadyView({ lastItem, lotCount, unitCount, pulse, onReload, feedback }: {
  lastItem: MkLastItem; lotCount: number; unitCount: number; pulse: boolean; onReload: () => void;
  feedback?: { type: 'success' | 'error'; message: string } | null;
}) {
  const showError = feedback?.type === 'error';
  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 11, fontWeight: 700, color: C.waterDeep, letterSpacing: '0.06em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>
          <span style={{ position: 'relative', width: 12, height: 12 }}>
            <span style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: C.waterSolid, animation: 'mkLivePulse 1.8s ease-in-out infinite' }} />
          </span>
          Sistem Hazır · Barkod Okutmaya Hazır
        </span>
        <span style={{ marginLeft: 'auto' }}><MkReloadBtn onReload={onReload} /></span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 150px', gap: 14, flex: 1 }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 10.5, fontWeight: 700, color: C.waterDeep, letterSpacing: '0.07em', textTransform: 'uppercase', marginBottom: 8 }}>Son Okutulan Ürün</div>
          {showError ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, height: 86 }}>
              <span style={{ color: C.danger, display: 'inline-flex' }}><AlertTriangle size={22} /></span>
              <div style={{ fontSize: 13.5, fontWeight: 700, color: C.danger, lineHeight: 1.35 }}>{feedback?.message}</div>
            </div>
          ) : lastItem ? (
            <div key={lastItem.stokKodu + lastItem.qty} style={{ animation: 'mkPopIn 260ms ease' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                <span style={{
                  width: 42, height: 42, borderRadius: 13, flexShrink: 0, display: 'grid', placeItems: 'center', color: '#fff',
                  background: 'radial-gradient(circle at 32% 28%, #A6E3BC 0%, #6FB585 78%)',
                  boxShadow: 'inset 0 2px 3px rgba(255,255,255,0.55), 0 6px 12px -5px rgba(111,181,133,0.6)',
                }}><Box size={20} /></span>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 14.5, fontWeight: 800, color: C.ink1, lineHeight: 1.2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{lastItem.stokAdi}</div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: C.ink2, fontFamily: 'ui-monospace, monospace', marginTop: 2 }}>{lastItem.stokKodu}</div>
                </div>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                {lastItem.seriNumarasi && <span style={chipMono}>SN: {lastItem.seriNumarasi}</span>}
                {lastItem.lotNumarasi && <span style={chipMono}>Lot: {lastItem.lotNumarasi}</span>}
                {lastItem.miad && <span style={chipMono}>SKT: {lastItem.miad}</span>}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
                <span style={{ fontSize: 12, fontWeight: 600, color: C.ink2 }}>Bu üründen</span>
                <span key={lastItem.qty} style={{
                  display: 'inline-flex', alignItems: 'baseline', gap: 4, padding: '5px 12px', borderRadius: C.radiusPill,
                  background: 'linear-gradient(180deg, #8FD3A6, #6FB585)',
                  boxShadow: '0 5px 11px -5px rgba(111,181,133,0.7), inset 0 1px 0 rgba(255,255,255,0.4)',
                  color: '#fff', animation: pulse ? 'mkCountPop 480ms ease' : 'none',
                }}>
                  <span style={{ fontSize: 18, fontWeight: 800, lineHeight: 1 }}>{lastItem.qty}</span>
                  <span style={{ fontSize: 11, fontWeight: 700, opacity: 0.92 }}>{lastItem.unit}</span>
                </span>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, height: 86 }}>
              <span style={{ display: 'inline-flex', color: C.waterDeep, animation: 'mkBob 2.4s ease-in-out infinite' }}><QrCode size={26} /></span>
              <div>
                <div style={{ fontSize: 14, fontWeight: 700, color: C.ink1 }}>Barkod okutun</div>
                <div style={{ fontSize: 12, fontWeight: 500, color: C.ink2, marginTop: 2 }}>Son okutulan ürün burada görünecek.</div>
              </div>
            </div>
          )}
        </div>

        <div style={{ borderRadius: C.radiusSm, padding: '12px 14px', background: C.surface2, boxShadow: C.clayInset, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 10 }}>
          <div style={{ fontSize: 10.5, fontWeight: 700, color: C.ink3, letterSpacing: '0.06em', textTransform: 'uppercase' }}>Okuma Adetleri</div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
            <span style={{ fontSize: 26, fontWeight: 800, color: C.waterDeep, lineHeight: 1 }}>{lotCount}</span>
            <span style={{ fontSize: 12, fontWeight: 600, color: C.ink2 }}>lot</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
            <span style={{ fontSize: 26, fontWeight: 800, color: C.ink1, lineHeight: 1 }}>{unitCount}</span>
            <span style={{ fontSize: 12, fontWeight: 600, color: C.ink2 }}>ürün</span>
          </div>
        </div>
      </div>
    </>
  );
}

const chipMono: React.CSSProperties = { padding: '3px 9px', borderRadius: 999, background: MK_C.surface2, boxShadow: MK_C.clayInset, fontSize: 11, fontWeight: 600, color: MK_C.ink2, fontFamily: 'ui-monospace, monospace', whiteSpace: 'nowrap' };

function MkPreparingView({ stage, pct, onReload }: { stage: number; pct: number; onReload: () => void }) {
  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', gap: 13 }}>
        <div style={{
          width: 46, height: 46, borderRadius: '50%', flexShrink: 0,
          background: 'radial-gradient(circle at 32% 28%, #F4CE86 0%, #E0A33E 75%)',
          boxShadow: 'inset 0 3px 5px rgba(255,255,255,0.6), inset 0 -5px 9px rgba(150,100,30,0.35)',
          animation: 'mkAmberPulse 1.8s ease-in-out infinite', display: 'grid', placeItems: 'center', color: '#fff',
        }}>
          <span style={{ display: 'inline-flex', animation: 'mkSpin 1.1s linear infinite' }}><RefreshCw size={19} /></span>
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: C.ink3, letterSpacing: '0.06em', textTransform: 'uppercase' }}>Sistem Durumu</div>
          <div style={{ fontSize: 16, fontWeight: 800, letterSpacing: '-0.01em', color: C.amber, marginTop: 2 }}>Sistem Hazırlanıyor…</div>
        </div>
        <span style={{ fontSize: 15, fontWeight: 800, color: C.amber }}>%{pct}</span>
      </div>
      <div style={{ margin: '12px 0' }}>
        <div style={{ height: 7, borderRadius: 99, background: C.surface2, boxShadow: C.clayInset, overflow: 'hidden' }}>
          <div style={{ height: '100%', width: `${pct}%`, borderRadius: 99, background: C.amber, transition: 'width 500ms ease' }} />
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
        {MK_READY_STEPS.map((label, i) => {
          const done = stage > i, loading = stage === i;
          return (
            <div key={label} style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 7, padding: '11px 8px', borderRadius: C.radiusSm,
              background: done ? 'rgba(111,181,133,0.10)' : loading ? C.amberSoft : C.surface2,
              boxShadow: done || loading ? 'none' : C.clayInset, transition: 'background 400ms ease', textAlign: 'center',
            }}>
              <span style={{
                width: 26, height: 26, borderRadius: '50%', flexShrink: 0, display: 'grid', placeItems: 'center',
                background: done ? C.waterSolid : loading ? C.amber : C.surfaceHi,
                boxShadow: done || loading ? 'none' : C.clayInset, color: done || loading ? '#fff' : C.ink3,
              }}>
                {done ? <Check size={14} /> : loading ? <span style={{ display: 'inline-flex', animation: 'mkSpin 1s linear infinite' }}><RefreshCw size={13} /></span> : <span style={{ width: 6, height: 6, borderRadius: '50%', background: C.ink3 }} />}
              </span>
              <span style={{ fontSize: 11.5, fontWeight: 700, color: done ? C.waterDeep : loading ? '#9A6F1E' : C.ink2, lineHeight: 1.2 }}>{label}</span>
            </div>
          );
        })}
      </div>
    </>
  );
}

// ── Add panel (5 tiles) ──────────────────────────────────────────────────────
export function MkAddTile({ icon, label, onClick, disabled, highlight, badge, active }: {
  icon: React.ReactNode; label: string; onClick?: () => void; disabled?: boolean; highlight?: boolean; badge?: number; active?: boolean;
}) {
  const [p, setP] = useState(false);
  const hl = highlight && !disabled;
  const pressed = p || active;
  return (
    <button onClick={disabled ? undefined : onClick}
      onPointerDown={() => !disabled && setP(true)} onPointerUp={() => setP(false)} onPointerLeave={() => setP(false)}
      style={{
        all: 'unset', cursor: disabled ? 'not-allowed' : 'pointer', boxSizing: 'border-box', position: 'relative',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 9, padding: '14px 6px',
        borderRadius: C.radiusSm,
        background: hl ? 'var(--qc-accent-glass)' : active ? C.surface2 : `linear-gradient(180deg, ${C.surfaceHi}, ${C.surface2})`,
        boxShadow: pressed ? C.clayPress : (hl ? `inset 0 1px 0 rgba(255,255,255,0.4), 0 10px 20px -9px ${C.accentGlow}` : C.clayFlat),
        color: disabled ? C.ink3 : hl ? '#fff' : C.ink1, opacity: disabled ? 0.5 : 1,
        transition: 'transform 200ms ease, box-shadow 200ms ease', transform: p ? 'translateY(1px) scale(0.97)' : 'none', textAlign: 'center',
      }}>
      <span style={{ color: disabled ? C.ink3 : hl ? '#fff' : C.accent, display: 'inline-flex' }}>{icon}</span>
      <span style={{ fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap' }}>{label}</span>
      {badge != null && badge > 0 && (
        <span style={{ position: 'absolute', top: 6, right: 6, minWidth: 20, height: 20, padding: '0 5px', borderRadius: 999, display: 'grid', placeItems: 'center', background: 'hsl(var(--destructive))', color: '#fff', fontSize: 11, fontWeight: 800 }}>{badge}</span>
      )}
    </button>
  );
}

export function MkAddPanel({ ready, onTekli, onSeri, onManual, onIrsaliye, onDepoda, onExcel, manualActive, irsaliyeBadge, depodaDisabled, depodaLoading }: {
  ready: boolean; onTekli: () => void; onSeri: () => void; onManual: () => void; onIrsaliye: () => void; onDepoda: () => void; onExcel?: () => void;
  manualActive?: boolean; irsaliyeBadge?: number; depodaDisabled?: boolean; depodaLoading?: boolean;
}) {
  return (
    <div style={{ padding: 16, borderRadius: C.radius, minHeight: 184, background: `linear-gradient(180deg, ${C.surface} 0%, ${C.surface2} 100%)`, boxShadow: C.clay, display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
        <span style={{ fontSize: 11.5, fontWeight: 700, color: C.ink3, letterSpacing: '0.07em', textTransform: 'uppercase' }}>Ürün Ekle</span>
        {!ready && (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '3px 9px', borderRadius: 999, background: C.amberSoft, color: '#9A6F1E', fontSize: 11, fontWeight: 700 }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: C.amber }} /> Hazırlanıyor
          </span>
        )}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: onExcel ? 'repeat(6, 1fr)' : 'repeat(5, 1fr)', gap: 9, flex: 1 }}>
        <MkAddTile icon={<Camera size={20} />} label="Tekli Tara" onClick={onTekli} disabled={!ready} />
        <MkAddTile icon={<Camera size={20} />} label="Seri Tarama" onClick={onSeri} disabled={!ready} highlight />
        <MkAddTile icon={<Plus size={20} />} label="Manuel Ekle" onClick={onManual} active={manualActive} />
        <MkAddTile icon={<FileText size={20} />} label="İrsaliye Tara" onClick={onIrsaliye} disabled={!ready} badge={irsaliyeBadge} />
        <MkAddTile icon={depodaLoading ? <span style={{ display: 'inline-flex', animation: 'mkSpin 1s linear infinite' }}><RefreshCw size={18} /></span> : <Search size={20} />} label={depodaLoading ? 'Sorgulanıyor…' : 'Depoda Kontrol'} onClick={onDepoda} disabled={depodaDisabled} />
        {onExcel && <MkAddTile icon={<FileSpreadsheet size={20} />} label="Excel'den Gir" onClick={onExcel} disabled={!ready} />}
      </div>
    </div>
  );
}

// ── Toolbar chip button ──────────────────────────────────────────────────────
export function MkChipBtn({ icon, children, onClick, active, danger, disabled, title }: {
  icon?: React.ReactNode; children: React.ReactNode; onClick?: () => void; active?: boolean; danger?: boolean; disabled?: boolean; title?: string;
}) {
  return (
    <button onClick={disabled ? undefined : onClick} disabled={disabled} title={title} style={{
      all: 'unset', cursor: disabled ? 'not-allowed' : 'pointer', display: 'inline-flex', alignItems: 'center', gap: 8, height: 40, padding: '0 14px',
      borderRadius: C.radiusSm,
      background: active ? `${C.accentA09}` : `linear-gradient(180deg, ${C.surfaceHi}, ${C.surface2})`,
      boxShadow: active ? `inset 0 0 0 1.5px ${C.accentA40}` : C.clay,
      color: danger ? C.danger : active ? C.accent : C.ink1, fontSize: 13, fontWeight: 700, whiteSpace: 'nowrap', opacity: disabled ? 0.4 : 1,
    }}>
      {icon}{children}
    </button>
  );
}

// ── Accept button ────────────────────────────────────────────────────────────
export function MkAcceptBtn({ count, onClick, disabled, loading, label }: { count: number; onClick: () => void; disabled?: boolean; loading?: boolean; label?: string }) {
  const [p, setP] = useState(false);
  const on = count > 0 && !disabled;
  return (
    <button onClick={on && !loading ? onClick : undefined} onPointerDown={() => on && setP(true)} onPointerUp={() => setP(false)} onPointerLeave={() => setP(false)}
      style={{
        all: 'unset', cursor: (on && !loading) ? 'pointer' : 'not-allowed', display: 'inline-flex', alignItems: 'center', gap: 10, height: 50, padding: '0 26px',
        borderRadius: C.radiusSm,
        background: on ? 'linear-gradient(180deg, #8FD3A6 0%, #6FB585 100%)' : C.surface2,
        boxShadow: on
          ? (p
              ? 'inset 0 3px 8px rgba(40,110,70,0.35), 0 2px 6px -4px rgba(111,181,133,0.3)'
              : 'inset 0 1px 0 rgba(255,255,255,0.45), 0 14px 26px -10px rgba(111,181,133,0.65), 0 4px 10px -6px rgba(111,181,133,0.4)')
          : C.clayInset,
        color: on ? '#fff' : C.ink3, fontWeight: 800, fontSize: 14.5,
        transition: 'transform 200ms cubic-bezier(0.34,1.56,0.64,1), box-shadow 200ms ease',
        transform: p ? 'translateY(2px) scale(0.98)' : on ? 'translateY(-1px)' : 'none',
        letterSpacing: '-0.01em',
      }}>
      {loading
        ? <span style={{ display: 'inline-flex', animation: 'mkSpin 1s linear infinite' }}><RefreshCw size={18} /></span>
        : <span style={{ display: 'inline-flex', color: on ? 'rgba(255,255,255,0.9)' : C.ink3 }}><Box size={18} /></span>}
      <span style={{ whiteSpace: 'nowrap' }}>{label ?? `Kabul Et ve Stoğa Ekle (${count})`}</span>
      {on && !loading && !p && (
        <span style={{ display: 'inline-flex', opacity: 0.8, marginLeft: 2 }}>
          <ArrowRight size={16} />
        </span>
      )}
    </button>
  );
}

// ── Small chips for product rows ─────────────────────────────────────────────
export function MkWarnChip({ children }: { children: React.ReactNode }) {
  return <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '5px 10px', borderRadius: C.radiusPill, background: C.amberSoft, color: '#9A6F1E', fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap' }}>{children}</span>;
}
export function MkGoodChip({ children, mono }: { children: React.ReactNode; mono?: boolean }) {
  return <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '5px 11px', borderRadius: C.radiusPill, background: C.surface2, boxShadow: C.clayInset, color: C.ink1, fontSize: 12.5, fontWeight: 700, fontFamily: mono ? 'ui-monospace, monospace' : 'inherit', whiteSpace: 'nowrap' }}>{children}</span>;
}

// ── Empty state ──────────────────────────────────────────────────────────────
export function MkEmptyState({ ready, onSerial, onIrsaliye, onAI, irsaliyeBadge }: {
  ready: boolean; onSerial: () => void; onIrsaliye: () => void; onAI: () => void; irsaliyeBadge?: number;
}) {
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 18, padding: '64px 40px', textAlign: 'center' }}>
      <div style={{ width: 86, height: 86, borderRadius: '30%', display: 'grid', placeItems: 'center', background: C.surface2, boxShadow: C.clayInset, color: ready ? C.accent : C.ink3, animation: ready ? 'mkBob 2.4s ease-in-out infinite' : 'none' }}>
        {ready ? <Search size={36} /> : <span style={{ display: 'inline-flex', animation: 'mkSpin 1.2s linear infinite', color: C.amber }}><RefreshCw size={32} /></span>}
      </div>
      <div>
        <div style={{ fontSize: 19, fontWeight: 800, color: C.ink1 }}>{ready ? 'Okutulmuş ürün bulunmuyor' : 'Sistem hazırlanıyor…'}</div>
        <div style={{ fontSize: 14.5, color: C.ink2, fontWeight: 500, marginTop: 6 }}>{ready ? 'Başlamak için bir yöntem seçin:' : 'Veriler yükleniyor, hazır olunca tarama açılacak.'}</div>
      </div>
      {ready && (
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
          <button onClick={onSerial} style={{ all: 'unset', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 9, height: 50, padding: '0 22px', borderRadius: C.radiusSm, background: 'var(--qc-accent-glass)', boxShadow: `inset 0 1px 0 rgba(255,255,255,0.4), 0 12px 22px -10px ${C.accentGlow}`, color: '#fff', fontWeight: 800, fontSize: 14.5 }}>
            <Camera size={19} /> Seri Tarama Başlat
          </button>
          <button onClick={onIrsaliye} style={{ all: 'unset', cursor: 'pointer', position: 'relative', display: 'inline-flex', alignItems: 'center', gap: 9, height: 50, padding: '0 22px', borderRadius: C.radiusSm, background: `linear-gradient(180deg, ${C.surfaceHi}, ${C.surface2})`, boxShadow: C.clay, color: C.ink1, fontWeight: 700, fontSize: 14.5 }}>
            <span style={{ color: C.accent, display: 'inline-flex' }}><FileText size={19} /></span> PDF İrsaliye Yükle
            {irsaliyeBadge != null && irsaliyeBadge > 0 && <span style={{ position: 'absolute', top: -6, right: -6, minWidth: 20, height: 20, padding: '0 5px', borderRadius: 999, display: 'grid', placeItems: 'center', background: 'hsl(var(--destructive))', color: '#fff', fontSize: 11, fontWeight: 800 }}>{irsaliyeBadge}</span>}
          </button>
          <button onClick={onAI} style={{ all: 'unset', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 9, height: 50, padding: '0 22px', borderRadius: C.radiusSm, background: `linear-gradient(180deg, ${C.surfaceHi}, ${C.surface2})`, boxShadow: C.clay, color: C.ink1, fontWeight: 700, fontSize: 14.5 }}>
            <span style={{ color: C.accent, display: 'inline-flex' }}><Search size={18} /></span> AI Toplu Barkod Tara
          </button>
        </div>
      )}
    </div>
  );
}

// ── Waybill card (Bekleyen İrsaliyeler) ──────────────────────────────────────
export function MkWaybillCard({ title, subtitle, code, selected, onClick, children }: {
  title: string; subtitle?: string; code?: string; selected?: boolean; onClick?: () => void; children?: React.ReactNode;
}) {
  const [p, setP] = useState(false);
  return (
    <div style={{ borderRadius: C.radius, background: C.surfaceHi, boxShadow: selected ? `${C.clayFlat}, 0 0 0 1.5px ${C.accentA40}` : (p ? C.clayPress : C.clayFlat), transition: 'box-shadow 200ms ease' }}>
      <button onClick={onClick} onPointerDown={() => setP(true)} onPointerUp={() => setP(false)} onPointerLeave={() => setP(false)}
        style={{ all: 'unset', cursor: 'pointer', boxSizing: 'border-box', width: '100%', display: 'flex', alignItems: 'center', gap: 16, padding: '16px 20px' }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 21, fontWeight: 800, letterSpacing: '-0.01em', color: C.ink1 }}>{title}</div>
          {subtitle && <div style={{ fontSize: 13, color: C.ink2, fontWeight: 600, marginTop: 3 }}>{subtitle}</div>}
        </div>
        {code && <span style={{ fontSize: 12.5, fontWeight: 700, color: C.ink3, fontFamily: 'ui-monospace, monospace' }}>{code}</span>}
        <span style={{ color: C.accent, display: 'inline-flex' }}><ArrowRight size={20} /></span>
      </button>
      {children && <div style={{ padding: '0 20px 16px' }}>{children}</div>}
    </div>
  );
}
