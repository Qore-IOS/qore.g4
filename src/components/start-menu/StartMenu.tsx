'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import {
  Sparkles,
  Search,
  ChevronRight,
  Plus,
  Settings,
  Power,
  CornerDownLeft,
  Sun,
  Moon,
  AppWindow,
  Clock3,
  Repeat2,
  Play,
  Pencil,
  Ban,
  FileClock,
} from 'lucide-react';
import { useTheme } from 'next-themes';
import { cn } from '@/lib/utils';
import { spring } from '@/lib/motion';
import { useAuth } from '@/contexts/auth-context';
import { useAI } from '@/contexts/ai-context';
import { useStartMenu } from '@/contexts/start-menu-context';
import { addDoc, collection, limit, onSnapshot, orderBy, query as documentQuery, serverTimestamp, updateDoc, doc, where, getDocs } from '../../lib/data/client';
import { toast } from 'sonner';
import { db } from '../../lib/data/client';

import { VIEWS } from '@/lib/constants';
import { ShortcutBuilderModal } from './ShortcutBuilderModal';
import { createShortcutDraft, type ShortcutDraft } from '@/lib/shortcuts/draft';
import {
  TONE_CHIP,
  toneForKey,
  PLACEHOLDER_RECENT_ACTIONS,
  PLACEHOLDER_DAILY_SUMMARY,
} from './data';

/* ---- shared surface / token classes (match the dock's glass language) ---- */
const SURFACE =
  'bg-white/85 dark:bg-zinc-900/85 backdrop-blur-2xl border border-gray-200/70 dark:border-white/10';
const SECTION_LABEL =
  'text-[11.5px] font-bold uppercase tracking-[0.06em] text-muted-foreground';
const SEE_ALL =
  'text-[12.5px] font-semibold text-[color:var(--qc-accent-fill)] dark:text-[color:var(--qc-accent)] inline-flex items-center gap-0.5 hover:opacity-80 transition';
const FIELD =
  'bg-black/[0.04] dark:bg-white/[0.04] border border-black/[0.05] dark:border-white/10 shadow-[inset_2px_2px_6px_rgba(150,160,180,0.22),inset_-2px_-2px_6px_rgba(255,255,255,0.55)] dark:shadow-[inset_2px_2px_6px_rgba(0,0,0,0.4)]';
const TILE =
  'bg-white dark:bg-white/[0.04] border border-black/[0.04] dark:border-white/[0.06] shadow-[0_5px_16px_-8px_rgba(20,28,50,0.35)] dark:shadow-none';
const ROW =
  'flex items-center gap-3 w-full px-2.5 py-2 rounded-xl text-left transition hover:bg-black/[0.04] dark:hover:bg-white/[0.06]';
/** On-brand accent fill — the app primary identity (bronze). */
// Marka vurgusu uygulamanın bronz dolgusudur (beyaz metinle 4.70:1).
const BRAND = 'bg-[color:var(--qc-accent-fill)] bg-[image:var(--qc-accent-glass)] shadow-[var(--qc-accent-glass-shadow)]';

/**
 * Henüz yayında olmayan alanları bulanıklaştırıp "Çok Yakında" rozetiyle
 * işaretler. İçerik görsel olarak kalır ama tıklanamaz/odaklanamaz.
 */
function ComingSoon({ children, label = 'Çok Yakında' }: { children: React.ReactNode; label?: string }) {
  return (
    <div className="relative select-none" aria-disabled="true">
      <div className="pointer-events-none blur-[3px] opacity-60 saturate-50" aria-hidden="true" {...{ inert: '' } as any}>
        {children}
      </div>
      <div className="absolute inset-0 grid place-items-center rounded-2xl bg-white/25 dark:bg-black/25">
        <span className="px-3 py-1.5 rounded-full text-[11.5px] font-extrabold tracking-wide text-white shadow-[0_1px_2px_rgba(0,0,0,0.14)] bg-[color:var(--qc-accent-fill)]">
          {label}
        </span>
      </div>
    </div>
  );
}


type ShortcutRunMode = 'manual' | 'scheduled' | 'manual_and_scheduled';

type SavedShortcut = {
  id: string;
  title?: string;
  description?: string;
  panelKey?: string;
  panelLabel?: string;
  actionKey?: string;
  actionLabel?: string;
  actionDescription?: string;
  actionHref?: string;
  runMode?: ShortcutRunMode;
  scheduleLabel?: string;
  schedule?: { type: 'once' | 'interval'; intervalDays?: number } | string | null;
  outputs?: string[];
  filters?: string[];
  recipients?: string[];
  deliveryChannels?: string[];
  outputFormats?: string[];
  enabled?: boolean;
  lastRunAt?: { toDate?: () => Date } | Date | null;
};

const OUTPUT_TO_DELIVERY_CHANNEL: Record<string, string> = {
  app: 'inApp',
  inApp: 'inApp',
  email: 'email',
  whatsapp: 'whatsapp',
  pdf: 'pdf',
  excel: 'excel',
};

const DELIVERY_TO_OUTPUT: Record<string, string> = {
  inApp: 'app',
  app: 'app',
  email: 'email',
  whatsapp: 'whatsapp',
  pdf: 'pdf',
  excel: 'excel',
};

function uniqueStrings(values: unknown[]): string[] {
  return Array.from(new Set(values.map((value) => String(value || '').trim()).filter(Boolean)));
}

function normalizePhoneForWhatsApp(value?: string | null): string | null {
  const digits = String(value || '').replace(/\D/g, '');
  if (!digits) return null;
  const withCountryCode = digits.length === 10 ? `90${digits}` : digits.startsWith('0') && digits.length === 11 ? `9${digits}` : digits;
  return withCountryCode.length >= 11 ? `${withCountryCode}@c.us` : null;
}


const isManualShortcut = (shortcut: SavedShortcut) => (shortcut.runMode || 'manual') === 'manual' || shortcut.runMode === 'manual_and_scheduled';
const isScheduledShortcut = (shortcut: SavedShortcut) => shortcut.runMode === 'scheduled' || shortcut.runMode === 'manual_and_scheduled';

/** Render **bold** segments of the daily-summary copy in the accent colour. */
function renderEmphasis(text: string) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((seg, i) => {
    if (seg.startsWith('**') && seg.endsWith('**')) {
      return (
        <b key={i} className="font-bold text-[color:var(--qc-accent-fill)] dark:text-[color:var(--qc-accent)]">
          {seg.slice(2, -2)}
        </b>
      );
    }
    return <React.Fragment key={i}>{seg}</React.Fragment>;
  });
}

export function StartMenu() {
  const { isOpen, close, toggle } = useStartMenu();
  const { currentUser, currentUserProfile, logout, setUserTheme, currentCompanyId } = useAuth();
  const { openAI } = useAI();

  const { theme, resolvedTheme } = useTheme();
  const router = useRouter();

  const [query, setQuery] = useState('');
  const [showAllPins, setShowAllPins] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [isShortcutBuilderOpen, setIsShortcutBuilderOpen] = useState(false);
  const [savedShortcuts, setSavedShortcuts] = useState<SavedShortcut[]>([]);
  const [shortcutDraft, setShortcutDraft] = useState<ShortcutDraft | null>(null);
  const [editingShortcutId, setEditingShortcutId] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Avoid hydration mismatch for the theme switch.
  useEffect(() => setMounted(true), []);
  const isDark = (theme === 'dark') || (theme === 'system' && resolvedTheme === 'dark');
  // 'user' role is forced to dark mode app-wide, so no theme switch for them.
  const canSwitchTheme = mounted && currentUserProfile?.role !== 'user';

  // Panels this user can reach (real data). Anonymous sessions see everything.
  const accessibleViews = useMemo<string[]>(
    () =>
      (currentUserProfile?.accessibleViews as string[] | undefined) ||
      (currentUser?.isAnonymous ? VIEWS.map((v) => v.key) : []),
    [currentUserProfile?.accessibleViews, currentUser?.isAnonymous],
  );

  // Navigable panels only (have an href — e.g. the action-only "planner" is out).
  const navViews = useMemo(
    () =>
      VIEWS.filter(
        (v) => v.type === 'nav' && !!v.href && accessibleViews.includes(v.key),
      ),
    [accessibleViews],
  );

  const q = query.trim();
  const results = useMemo(() => {
    if (!q) return [];
    const needle = q.toLocaleLowerCase('tr');
    return navViews
      .filter((v) => v.label.toLocaleLowerCase('tr').includes(needle))
      .slice(0, 8);
  }, [q, navViews]);

  const pins = showAllPins ? navViews : navViews.slice(0, 10);


  useEffect(() => {
    if (!currentUser?.uid) {
      setSavedShortcuts([]);
      return;
    }
    const shortcutsQuery = documentQuery(
      collection(db, 'shortcuts'),
      where('createdByUid', '==', currentUser.uid),
      orderBy('createdAt', 'desc'),
      limit(12),
    );
    return onSnapshot(shortcutsQuery, (snapshot) => {
      setSavedShortcuts(snapshot.docs.map((item) => ({ id: item.id, ...(item.data() as Omit<SavedShortcut, 'id'>) })));
    });
  }, [currentUser?.uid]);

  const saveShortcut = async (payload: any) => {
    if (!currentUser?.uid) return;
    const firstRunAt = payload.runMode === 'manual' ? null : new Date();
    const outputs = uniqueStrings(Array.isArray(payload.outputs) ? payload.outputs : []);
    const deliveryChannels = uniqueStrings(outputs.map((output) => OUTPUT_TO_DELIVERY_CHANNEL[output] || output));
    const outputFormats = uniqueStrings(outputs.filter((output) => output === 'pdf' || output === 'excel'));
    const profileEmail = currentUserProfile?.email || currentUser?.email || null;
    const profilePhone = normalizePhoneForWhatsApp(currentUserProfile?.phoneNumber);
    const recipients = uniqueStrings([
      ...(Array.isArray(payload.recipients) ? payload.recipients : []),
      ...(deliveryChannels.includes('email') && profileEmail ? [profileEmail] : []),
      ...(deliveryChannels.includes('whatsapp') && profilePhone ? [profilePhone] : []),
    ]);
    const shortcutPayload = {
      ...payload,
      outputs,
      deliveryChannels: deliveryChannels.length ? deliveryChannels : ['inApp'],
      outputFormats,
      recipients,
      channel: deliveryChannels[0] || 'inApp',
      title: payload.actionLabel,
      description: payload.actionDescription,
      actionHref: payload.actionHref || null,
      companyId: currentCompanyId || null,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Etc/UTC',
      updatedAt: serverTimestamp(),
    };

    if (editingShortcutId) {
      await updateDoc(doc(db, 'shortcuts', editingShortcutId), shortcutPayload);
      toast.success('Kestirme güncellendi.');
      setEditingShortcutId(null);
      return;
    }

    await addDoc(collection(db, 'shortcuts'), {
      ...shortcutPayload,
      createdByUid: currentUser.uid,
      createdByName: currentUserProfile?.name || currentUser?.displayName || currentUser?.email?.split('@')[0] || 'Kullanıcı',
      enabled: true,
      nextRunAt: firstRunAt,
      permissionSnapshot: {
        uid: currentUser.uid,
        companyId: currentCompanyId || null,
        role: currentUserProfile?.role || null,
        accessibleViews,
        permissions: accessibleViews,
        assignedLaboratories: currentUserProfile?.assignedLaboratories || [],
        assignedDepots: currentUserProfile?.assignedDepots || [],
      },
      createdAt: serverTimestamp(),
    });
    toast.success('Kestirme kaydedildi.');
  };

  const requestShortcutRun = async (shortcut: SavedShortcut) => {
    if (!currentUser?.uid) return;
    await addDoc(collection(db, 'shortcutRunRequests'), {
      shortcutId: shortcut.id,
      requestedByUid: currentUser.uid,
      companyId: currentCompanyId || null,
      status: 'queued',
      createdAt: serverTimestamp(),
    });
    toast.success('Çalıştırma isteği oluşturuldu.');
  };

  const disableShortcut = async (shortcut: SavedShortcut) => {
    await updateDoc(doc(db, 'shortcuts', shortcut.id), { enabled: false, updatedAt: serverTimestamp() });
    toast.success('Kestirme pasifleştirildi.');
  };

  const showLastRunLog = async (shortcut: SavedShortcut) => {
    const runsQuery = documentQuery(collection(db, 'shortcutRuns'), where('shortcutId', '==', shortcut.id), orderBy('createdAt', 'desc'), limit(1));
    const runs = await getDocs(runsQuery);
    if (runs.empty) {
      toast.info('Bu kestirme için çalışma logu yok.');
      return;
    }
    const run = runs.docs[0].data() as any;
    toast.info(run.message || run.error || `Son durum: ${run.status || 'bilinmiyor'}`);
  };

  // ⌘K / Ctrl+K toggles the launcher anywhere; Esc closes it.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        toggle();
        return;
      }
      if (e.key === 'Escape' && isOpen) close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, close, toggle]);

  // Focus search on open; reset transient state on close.
  useEffect(() => {
    if (isOpen) {
      const t = setTimeout(() => inputRef.current?.focus(), 60);
      return () => clearTimeout(t);
    }
    setQuery('');
    setShowAllPins(false);
  }, [isOpen]);

  // Panelleri doğrudan sayfaya yönlendir
  const go = (href?: string, title?: string, icon?: React.ElementType) => {
    if (!href) return;
    router.push(href);
    close();
  };

  // AI alanı şimdilik devre dışı ("Çok Yakında"). Panel araması çalışmaya devam eder.
  const askAI = () => {
    toast.info('QORE AI çok yakında.');
  };

  const openShortcutBuilder = (draft: ShortcutDraft | null = null) => {
    setEditingShortcutId(null);
    setShortcutDraft(draft);
    setIsShortcutBuilderOpen(true);
  };

  const editShortcut = (shortcut: SavedShortcut) => {
    const outputs = uniqueStrings([
      ...(Array.isArray(shortcut.outputs) ? shortcut.outputs : []),
      ...(Array.isArray(shortcut.deliveryChannels) ? shortcut.deliveryChannels.map((channel) => DELIVERY_TO_OUTPUT[channel] || channel) : []),
      ...(Array.isArray(shortcut.outputFormats) ? shortcut.outputFormats : []),
    ]);
    setEditingShortcutId(shortcut.id);
    setShortcutDraft({
      sourceText: shortcut.title || shortcut.actionLabel || 'Kayıtlı kestirme',
      panelKey: shortcut.panelKey,
      panelLabel: shortcut.panelLabel,
      actionKey: shortcut.actionKey,
      actionLabel: shortcut.actionLabel || shortcut.title,
      actionDescription: shortcut.actionDescription || shortcut.description,
      actionHref: shortcut.actionHref,
      filters: shortcut.filters || [],
      scheduleLabel: shortcut.scheduleLabel || 'Manuel',
      schedule: shortcut.schedule || null,
      channel: outputs[0] || 'app',
      outputs: outputs.length ? outputs : ['app'],
      recipients: shortcut.recipients || [],
    });
    setIsShortcutBuilderOpen(true);
  };

  const openShortcutDraftFromQuery = () => {
    const draft = createShortcutDraft({ text: q, accessibleViews });
    if (!draft) return false;
    openShortcutBuilder(draft);
    toast.success('Kestirme taslağı hazırlandı.');
    return true;
  };

  const onSearchKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (openShortcutDraftFromQuery()) return;
      if (results.length > 0) go(results[0].href);
      else askAI();
    }
  };

  const displayName =
    currentUserProfile?.name ||
    currentUser?.displayName ||
    currentUser?.email?.split('@')[0] ||
    'Kullanıcı';
  const initials = displayName
    .split(' ')
    .map((s) => s[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
  const role = currentUserProfile?.role?.replace(/_/g, ' ');

  const summary = PLACEHOLDER_DAILY_SUMMARY;
  // Masaüstü kenar çubuğu varken menü onun başlığına bağlıdır (globals.css).
  const fromSidebar =
    typeof document !== 'undefined' &&
    document.documentElement.dataset.qcNav === 'sidebar' &&
    window.innerWidth >= 768;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop — sits *under* the dock so the taskbar stays visible. */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={close}
            className="fixed inset-0 bg-black/20 dark:bg-black/45 backdrop-blur-[2px]"
            style={{ zIndex: 490 }}
          />

          {/* Centering wrapper — does NOT animate transform, so the panel's
              horizontal centering can't be clobbered by framer-motion's own
              transform (which is why it drifted right before). */}
          <div
            className="qc-startmenu-anchor fixed inset-x-0 flex justify-center px-3 pointer-events-none"
            style={{
              bottom: 'calc(var(--dock-gap) + var(--dock-h) + 12px)',
              zIndex: 510,
            }}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Başlat menüsü"
              // Kenar çubuğunda başlıktan (sol üst), dock'ta alttan doğar (§7).
              initial={fromSidebar ? { opacity: 0, x: -14, scale: 0.985 } : { opacity: 0, y: 18, scale: 0.985 }}
              animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
              exit={fromSidebar ? { opacity: 0, x: -14, scale: 0.985 } : { opacity: 0, y: 18, scale: 0.985 }}
              transition={spring.snappy}
              className={cn(
                'pointer-events-auto w-[min(96vw,900px)] rounded-[24px] p-3.5 flex flex-col gap-2.5 overflow-y-auto',
                SURFACE,
              )}
              style={{
                maxHeight:
                  'calc(100vh - var(--dock-gap) - var(--dock-h) - 28px)',
                boxShadow:
                  '0 30px 70px -24px rgba(20,28,60,0.45), 0 8px 24px -12px rgba(20,28,60,0.30)',
              }}
            >
              {/* ---- AI command / search bar ---- */}
              <div className={cn('flex items-center gap-2.5 h-[46px] px-2.5 rounded-2xl', FIELD)}>
                <button
                  type="button"
                  onClick={askAI}
                  className={cn(
                    'grid place-items-center h-8 w-8 rounded-xl text-white shrink-0',
                    BRAND,
                  )}
                  style={{ boxShadow: '0 1px 2px rgba(0,0,0,0.14)' }}
                  aria-label="Qore AI'ya sor"
                >
                  <Sparkles className="h-[17px] w-[17px]" />
                </button>
                <input
                  ref={inputRef}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={onSearchKey}
                  placeholder="Uygulamada arayın…"
                  className="flex-1 bg-transparent text-[14.5px] font-medium text-foreground placeholder:text-muted-foreground/70 focus:outline-none"
                />
                <kbd className="shrink-0 text-[11px] font-semibold text-muted-foreground px-2 py-1 rounded-lg bg-black/[0.04] dark:bg-white/[0.06] border border-black/[0.04] dark:border-white/10">
                  ⌘ K
                </kbd>
              </div>

              {q ? (
                /* ---- search results ---- */
                <div className="flex flex-col gap-1">
                  {createShortcutDraft({ text: q, accessibleViews }) && (
                    <button type="button" onClick={openShortcutDraftFromQuery} className={ROW}>
                      <span className={cn('grid place-items-center h-9 w-9 rounded-xl text-white shrink-0', BRAND)}>
                        <Plus className="h-[18px] w-[18px]" />
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="block text-[14px] font-semibold text-foreground">Kestirme taslağı oluştur</span>
                        <span className="block text-[12.5px] text-muted-foreground truncate">“{q}”</span>
                      </span>
                      <CornerDownLeft className="h-4 w-4 text-muted-foreground/60 shrink-0" />
                    </button>
                  )}

                  <button type="button" onClick={askAI} className={ROW}>
                    <span
                      className={cn(
                        'grid place-items-center h-9 w-9 rounded-xl text-white shrink-0',
                        BRAND,
                      )}
                    >
                      <Sparkles className="h-[18px] w-[18px]" />
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-[14px] font-semibold text-foreground">
                        Qore AI&apos;ya sor
                      </span>
                      <span className="block text-[12.5px] text-muted-foreground truncate">
                        “{q}”
                      </span>
                    </span>
                    <CornerDownLeft className="h-4 w-4 text-muted-foreground/60 shrink-0" />
                  </button>

                  {results.length > 0 && (
                    <div className={cn(SECTION_LABEL, 'mt-1.5 px-1')}>Paneller</div>
                  )}
                  {results.map((v) => (
                    <button
                      key={v.key}
                      type="button"
                      onClick={() => go(v.href, v.label, v.icon)}
                      className={ROW}
                    >
                      <span
                        className={cn(
                          'grid place-items-center h-9 w-9 rounded-xl shrink-0',
                          TONE_CHIP[toneForKey(v.key)],
                        )}
                      >
                        <v.icon className="h-[18px] w-[18px]" />
                      </span>
                      <span className="flex-1 text-[14px] font-semibold text-foreground">
                        {v.label}
                      </span>
                      <ChevronRight className="h-4 w-4 text-muted-foreground/50 shrink-0" />
                    </button>
                  ))}
                  {results.length === 0 && (
                    <div className="flex items-center gap-2 px-3 py-2 text-[13px] text-muted-foreground">
                      <Search className="h-4 w-4" />
                      Panel bulunamadı — Enter ile Qore AI’ya sorabilirsin.
                    </div>
                  )}
                </div>
              ) : (
                /* ---- default sections ---- */
                <>
                  {/* Günün özeti (placeholder — real AI digest wired later) */}
                  <ComingSoon>
                  <div
                    className="rounded-2xl p-3 flex gap-2.5 items-start"
                    style={{
                      background:
                        'linear-gradient(150deg, rgba(244,123,52,.13), rgba(122,92,240,.12))',
                    }}
                  >
                    <span
                      className={cn(
                        'grid place-items-center h-9 w-9 rounded-xl text-white shrink-0',
                        BRAND,
                      )}
                      style={{ boxShadow: '0 1px 2px rgba(0,0,0,0.14)' }}
                    >
                      <Sparkles className="h-[18px] w-[18px]" />
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="text-[11px] font-bold uppercase tracking-wide text-[color:var(--qc-accent-fill)] dark:text-[color:var(--qc-accent)]">
                        {summary.eyebrow}
                      </div>
                      <p className="mt-0.5 text-[13.5px] font-semibold leading-snug text-foreground">
                        {renderEmphasis(summary.message)}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {summary.actions.map((a, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => go(a.href, a.label)}
                            className={cn(
                              'px-3 py-1.5 rounded-lg text-[12.5px] font-bold transition active:translate-y-px',
                              a.variant === 'primary'
                                ? cn(
                                    BRAND,
                                    'text-white shadow-[0_1px_2px_rgba(0,0,0,0.14)]',
                                  )
                                : cn(TILE, 'text-foreground'),
                            )}
                          >
                            {a.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                  </ComingSoon>

                  {/* Sık kullanılanlar (real — from accessible panels) */}
                  <section>
                    <div className="flex items-baseline justify-between px-1">
                      <h3 className={SECTION_LABEL}>Sık Kullanılanlar</h3>
                      {navViews.length > 10 && (
                        <button
                          type="button"
                          onClick={() => setShowAllPins((s) => !s)}
                          className={SEE_ALL}
                        >
                          {showAllPins ? 'Daha az' : 'Tümünü gör'}
                          <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    <div className="mt-1.5 grid grid-cols-5 gap-2">
                      {pins.map((v) => (
                        <button
                          key={v.key}
                          type="button"
                          onClick={() => go(v.href, v.label, v.icon)}
                          className={cn(
                            'group flex flex-col items-center gap-1.5 rounded-xl px-1 pt-2 pb-2 transition hover:-translate-y-0.5 active:translate-y-0',
                            TILE,
                          )}
                        >
                          <span
                            className={cn(
                              'grid place-items-center h-9 w-9 rounded-xl',
                              TONE_CHIP[toneForKey(v.key)],
                            )}
                          >
                            <v.icon className="h-[18px] w-[18px]" />
                          </span>
                          <span className="text-[12px] font-semibold text-foreground text-center leading-tight">
                            {v.label}
                          </span>
                        </button>
                      ))}
                    </div>
                  </section>

                  {/* Kestirmeler — kullanıcının erişebildiği panellerden kataloglanır. */}
                  <ComingSoon>
                  <section>
                    <div className="flex items-baseline justify-between px-1">
                      <h3 className={SECTION_LABEL}>Kestirmeler</h3>
                      <span className="text-[11px] font-medium text-muted-foreground/70">
                        Yetkili paneller
                      </span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-2">
                      <button
                        type="button"
                        onClick={() => openShortcutBuilder()}
                        className={cn(
                          'inline-flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl text-[13px] font-semibold text-white transition hover:-translate-y-0.5 shadow-[0_1px_2px_rgba(0,0,0,0.14)]',
                          BRAND,
                        )}
                      >
                        <span className="grid place-items-center h-6 w-6 rounded-lg bg-white/20">
                          <Plus className="h-3.5 w-3.5" />
                        </span>
                        Kestirme oluştur
                      </button>
                      <button
                        type="button"
                        onClick={() => go('/kestirmeler')}
                        className="inline-flex items-center gap-2 rounded-xl border border-black/[0.05] bg-white px-3 py-1.5 text-[13px] font-semibold text-foreground transition hover:-translate-y-0.5 hover:bg-black/[0.03] dark:border-white/10 dark:bg-white/[0.04] dark:hover:bg-white/[0.08]"
                      >
                        <FileClock className="h-4 w-4 text-[color:var(--qc-accent-fill)] dark:text-[color:var(--qc-accent)]" />
                        Çalışma geçmişi
                      </button>
                      <div className="grid w-full gap-2 sm:grid-cols-2">
                        {savedShortcuts.filter(isManualShortcut).map((shortcut) => (
                          <div key={shortcut.id} className={cn('rounded-2xl p-3', TILE, shortcut.enabled === false && 'opacity-60')}>
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="truncate text-[13px] font-bold text-foreground">{shortcut.title || 'Kestirme'}</span>
                                  {isScheduledShortcut(shortcut) && (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-[color-mix(in_srgb,var(--qc-accent)_10%,transparent)] px-1.5 py-0.5 text-[10px] font-bold text-[color:var(--qc-accent-fill)] dark:text-[color:var(--qc-accent)]" title={shortcut.scheduleLabel}>
                                      <Clock3 className="h-3 w-3" /> <Repeat2 className="h-3 w-3" />
                                    </span>
                                  )}
                                </div>
                                <p className="mt-0.5 truncate text-[11.5px] text-muted-foreground">{shortcut.panelLabel || shortcut.description || 'Manuel kestirme'}</p>
                              </div>
                            </div>
                            <div className="mt-2 grid grid-cols-2 gap-1.5">
                              <ShortcutActionButton label="Şimdi çalıştır" icon={Play} onClick={() => requestShortcutRun(shortcut)} disabled={shortcut.enabled === false} />
                              <ShortcutActionButton label="Düzenle" icon={Pencil} onClick={() => editShortcut(shortcut)} />
                              <ShortcutActionButton label="Pasifleştir" icon={Ban} onClick={() => disableShortcut(shortcut)} disabled={shortcut.enabled === false} />
                              <ShortcutActionButton label="Son çalışma logu" icon={FileClock} onClick={() => showLastRunLog(shortcut)} />
                            </div>
                          </div>
                        ))}
                      </div>
                      {savedShortcuts.filter(isManualShortcut).length === 0 && (
                        <span className="text-[12px] text-muted-foreground">
                          Henüz manuel kestirme yok. Katalogdan bir kestirme oluşturabilirsiniz.
                        </span>
                      )}
                    </div>
                  </section>
                  </ComingSoon>

                  {/* Son yapılan işlemler — 2 sütun, tek ekrana sığsın diye
                      (placeholder; gerçek aktivite akışı sonra bağlanacak) */}
                  <section>
                    <div className="flex items-baseline justify-between px-1">
                      <h3 className={SECTION_LABEL}>Son Yapılan İşlemler</h3>
                      <span className="text-[11px] font-medium text-muted-foreground/70">
                        Yakında gerçek veri
                      </span>
                    </div>
                    <div className="mt-1 grid grid-cols-2 gap-x-3 gap-y-0.5">
                      {PLACEHOLDER_RECENT_ACTIONS.map((a) => (
                        <div
                          key={a.id}
                          className="flex items-center gap-2.5 px-1.5 py-1 rounded-xl"
                        >
                          <span
                            className={cn(
                              'grid place-items-center h-8 w-8 rounded-xl shrink-0',
                              TONE_CHIP[a.tone],
                            )}
                          >
                            <a.icon className="h-[16px] w-[16px]" />
                          </span>
                          <span className="flex-1 min-w-0">
                            <span className="block text-[13px] font-semibold text-foreground truncate">
                              {a.title}
                            </span>
                            <span className="block text-[11.5px] text-muted-foreground truncate">
                              {a.subtitle}
                            </span>
                          </span>
                          <span className="text-[11.5px] font-semibold text-muted-foreground whitespace-nowrap">
                            {a.time}
                          </span>
                        </div>
                      ))}
                    </div>
                  </section>
                </>
              )}

              {/* ---- footer: user + settings + power ---- */}
              <div className="flex items-center justify-between pt-2 mt-0.5 border-t border-black/[0.06] dark:border-white/[0.08]">
                <div className="flex items-center gap-2.5">
                  <span
                    className="grid place-items-center h-9 w-9 rounded-full text-white font-extrabold text-[14px]"
                    style={{ background: 'var(--qc-accent-glass)' }}
                  >
                    {initials}
                  </span>
                  <span>
                    <span className="block text-[14px] font-bold text-foreground">
                      {displayName}
                    </span>
                    {role && (
                      <span className="block text-[11.5px] text-muted-foreground capitalize">
                        {role}
                      </span>
                    )}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {/* Basit tema switch'i (dock'tan buraya taşındı) */}
                  {canSwitchTheme && (
                    <div className="flex items-center rounded-xl p-0.5 bg-black/[0.04] dark:bg-white/[0.06] border border-black/[0.05] dark:border-white/10">
                      <button
                        type="button"
                        onClick={() => setUserTheme('light')}
                        className={cn(
                          'grid place-items-center h-8 w-8 rounded-lg transition',
                          !isDark
                            ? 'bg-white text-[color:var(--qc-accent)] shadow-sm'
                            : 'text-muted-foreground hover:text-foreground',
                        )}
                        aria-label="Açık tema"
                        aria-pressed={!isDark}
                        title="Açık tema"
                      >
                        <Sun className="h-[16px] w-[16px]" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setUserTheme('dark')}
                        className={cn(
                          'grid place-items-center h-8 w-8 rounded-lg transition',
                          isDark
                            ? 'bg-zinc-800 text-amber-300 shadow-sm'
                            : 'text-muted-foreground hover:text-foreground',
                        )}
                        aria-label="Koyu tema"
                        aria-pressed={isDark}
                        title="Koyu tema"
                      >
                        <Moon className="h-[16px] w-[16px]" />
                      </button>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => go('/yonetim/kisisellistirme', 'Ayarlar', Settings)}
                    className={cn(
                      'grid place-items-center h-9 w-9 rounded-xl text-muted-foreground hover:text-foreground transition',
                      TILE,
                    )}
                    aria-label="Ayarlar"
                    title="Ayarlar"
                  >
                    <Settings className="h-[18px] w-[18px]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      close();
                      logout();
                    }}
                    className={cn(
                      'grid place-items-center h-9 w-9 rounded-xl text-muted-foreground hover:text-[color:var(--qc-accent)] transition',
                      TILE,
                    )}
                    aria-label="Çıkış Yap"
                    title="Çıkış Yap"
                  >
                    <Power className="h-[18px] w-[18px]" />
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
          <ShortcutBuilderModal
            open={isShortcutBuilderOpen}
            onOpenChange={(open) => {
              setIsShortcutBuilderOpen(open);
              if (!open) {
                setShortcutDraft(null);
                setEditingShortcutId(null);
              }
            }}
            accessibleViews={accessibleViews}
            initialDraft={shortcutDraft}
            onSave={saveShortcut}
          />
        </>
      )}
    </AnimatePresence>
  );
}

function ShortcutActionButton({ label, icon: Icon, onClick, disabled }: { label: string; icon: React.ElementType; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex items-center justify-center gap-1 rounded-lg bg-black/[0.04] px-2 py-1.5 text-[11px] font-semibold text-foreground transition hover:bg-black/[0.07] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-white/[0.06] dark:hover:bg-white/[0.1]"
    >
      <Icon className="h-3.5 w-3.5" />
      {label}
    </button>
  );
}

export default StartMenu;
