'use client';

/**
 * Desktop navigation: a floating Liquid Glass sidebar in the Apple TV /
 * visionOS idiom. It replaces the bottom dock on pointer + keyboard screens.
 *
 * - Every panel the user can open is listed, grouped by the work it serves,
 *   in a fixed order (src/lib/nav-catalogue.ts). Nothing moves with usage.
 * - The current panel sits on a white pill (the tvOS selection); the pill
 *   slides between rows with a shared layout animation (transform only).
 * - The header is the user and the clock; pressing it opens the Start menu
 *   (search, AI, theme, settings, sign out).
 * - It collapses to an icon rail. The choice is remembered on this device.
 *
 * The sidebar sets data attributes on <html>; globals.css turns them into
 * --qc-nav-w, which pushes content and fixed bars clear of the glass. The
 * collapsed look is pure CSS on html[data-qc-nav-collapsed], so the server's
 * expanded markup already paints as a rail before hydration.
 */

import React, { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion';
import { Calendar, ChevronDown, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import * as TooltipPrimitive from '@radix-ui/react-tooltip';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card';
import NotificationsBell from '@/components/notifications/NotificationsBell';
import { CalendarDockPanel } from '@/components/dock/CalendarDockPanel';
import { useAuth } from '@/contexts/auth-context';
import { useStartMenu } from '@/contexts/start-menu-context';
import type { DockItemData, DockSubItem } from '@/hooks/use-dock';
import { groupNavItems, matchActiveNav, navIconColors } from '@/lib/nav-catalogue';
import { recordDockVisit } from '@/lib/dock-usage';
import { spring } from '@/lib/motion';
import { cn } from '@/lib/utils';

const COLLAPSED_KEY = 'qore.sidebar.collapsed.v1';

/**
 * A pointer press does not move focus onto a nav row; Tab still reaches it.
 * Otherwise the clicked row keeps focus and a HID barcode scanner's trailing
 * Enter would activate it again.
 */
const keepFocusOnPointer = (e: React.MouseEvent) => e.preventDefault();

const clockFormat = new Intl.DateTimeFormat('tr-TR', {
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Europe/Istanbul',
});

function useMinuteClock(): string {
  const [label, setLabel] = useState('');
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      setLabel(clockFormat.format(new Date()));
      timer = setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50);
    };
    tick();
    return () => clearTimeout(timer);
  }, []);
  return label;
}

/** Same rule as the inline script in src/app/layout.tsx. */
function readCollapsed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const stored = window.localStorage.getItem(COLLAPSED_KEY);
    if (stored === '1') return true;
    if (stored === '0') return false;
  } catch {
    // Storage blocked: fall through to the width default.
  }
  // Narrow windows start as a rail so tables keep their width.
  return window.innerWidth < 1200;
}

/** App-icon tile: the panel's colour, a white glyph (Apple TV "Apps" row). */
function AppTile({ itemKey, icon: Icon, size = 'md' }: { itemKey: string; icon: React.ElementType; size?: 'md' | 'sm' }) {
  const [from, to] = navIconColors(itemKey);
  return (
    <span
      aria-hidden
      className={cn('qc-sb-tile', size === 'sm' && 'qc-sb-tile--sm')}
      style={{ backgroundImage: `linear-gradient(160deg, ${from}, ${to})` }}
    >
      <Icon strokeWidth={2.2} />
    </span>
  );
}

function SelectionPill({ shared }: { shared: boolean }) {
  // Inside a flyout the pill is static: a second shared-layout pill would
  // fight the sidebar's own pill for the same layoutId.
  if (!shared) return <span className="qc-sb-pill" aria-hidden />;
  return <motion.span layoutId="qc-sb-pill" className="qc-sb-pill" transition={spring.snappy} aria-hidden />;
}

interface RowProps {
  item: DockItemData | DockSubItem;
  plain?: boolean;
  selected: boolean;
  /** Ancestor of the selected row: label in bold, no pill. */
  within?: boolean;
  collapsed: boolean;
  sub?: boolean;
  /** false inside the rail's flyout (see SelectionPill). */
  sharedPill?: boolean;
}

function RowBody({ item, plain, selected, within, collapsed, sub, sharedPill = true }: RowProps) {
  const Icon = item.icon;
  return (
    <>
      {selected && <SelectionPill shared={sharedPill} />}
      {plain ? (
        <span aria-hidden className="qc-sb-glyph"><Icon strokeWidth={2} /></span>
      ) : sub ? (
        <span aria-hidden className="qc-sb-subglyph" style={{ color: navIconColors(item.key)[0] }}>
          <Icon strokeWidth={2.1} />
        </span>
      ) : (
        <AppTile itemKey={item.key} icon={Icon} />
      )}
      {!collapsed && <span className={cn('qc-sb-label', within && 'is-within')}>{item.label}</span>}
    </>
  );
}

type RowLinkProps = RowProps & { className?: string } & Omit<React.HTMLAttributes<HTMLElement>, 'className'>;

/**
 * A row is a real link (middle-click, copy address, prefetch on intent) or,
 * for a panel without a route, a button. It forwards ref and props so Radix
 * triggers (tooltip, hover card) can wrap it.
 */
const NavRowLink = React.forwardRef<HTMLElement, RowLinkProps>(function NavRowLink(
  { item, plain, selected, within, collapsed, sub, sharedPill, className, onClick, onMouseDown, ...rest },
  ref,
) {
  const body = { item, plain, selected, within, collapsed, sub, sharedPill };
  const shared = {
    ...rest,
    className: cn(
      'qc-sb-row',
      sub && 'qc-sb-row--sub',
      selected && 'is-selected',
      className,
    ),
    onMouseDown: (e: React.MouseEvent<HTMLElement>) => {
      onMouseDown?.(e);
      keepFocusOnPointer(e);
    },
    'aria-label': collapsed ? item.label : undefined,
  };
  if (item.href) {
    return (
      <Link
        ref={ref as React.Ref<HTMLAnchorElement>}
        href={item.href}
        prefetch={false}
        aria-current={selected ? 'page' : undefined}
        {...shared}
        onClick={onClick}
      >
        <RowBody {...body} />
      </Link>
    );
  }
  // Panels without a route (Planner) open in place.
  const dock = item as DockItemData;
  return (
    <button
      ref={ref as React.Ref<HTMLButtonElement>}
      type="button"
      {...shared}
      onClick={(e) => {
        onClick?.(e);
        dock.onClick?.();
      }}
    >
      <RowBody {...body} />
    </button>
  );
});

/** Tooltip on the rail: the label appears beside the icon. */
function RailTip({ label, enabled, children }: { label: string; enabled: boolean; children: React.ReactElement }) {
  if (!enabled) return children;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipPrimitive.Portal>
        <TooltipContent side="right" sideOffset={14}>{label}</TooltipContent>
      </TooltipPrimitive.Portal>
    </Tooltip>
  );
}

function SubList({
  items,
  activeSubKey,
  depth = 0,
  id,
  flyout = false,
}: {
  items: DockSubItem[];
  activeSubKey: string | null;
  depth?: number;
  id?: string;
  flyout?: boolean;
}) {
  return (
    <ul id={id} className="qc-sb-sublist" data-depth={depth}>
      {items.map((sub) => (
        <li key={sub.key}>
          <NavRowLink item={sub} sub selected={sub.key === activeSubKey} collapsed={false} sharedPill={!flyout} />
          {sub.subItems && sub.subItems.length > 0 && (
            <SubList items={sub.subItems} activeSubKey={activeSubKey} depth={depth + 1} flyout={flyout} />
          )}
        </li>
      ))}
    </ul>
  );
}

function NavItem({
  item,
  plain,
  activeKey,
  activeSubKey,
  collapsed,
  open,
  onToggle,
}: {
  item: DockItemData;
  plain: boolean;
  activeKey: string | null;
  activeSubKey: string | null;
  collapsed: boolean;
  open: boolean;
  onToggle: () => void;
}) {
  const listId = useId();
  const subItems = (item.subItems ?? []) as DockSubItem[];
  const hasSub = subItems.length > 0;
  const isActive = item.key === activeKey;
  // One pill on screen: on the sub row when a sub page is open, else here.
  const pillHere = isActive && (!activeSubKey || collapsed || !open);

  if (collapsed && hasSub) {
    // Rail: hovering or focusing the icon shows its pages beside it.
    return (
      <li className="qc-sb-item">
        <HoverCard openDelay={120} closeDelay={160}>
          <HoverCardTrigger asChild>
            <NavRowLink item={item} plain={plain} selected={pillHere} collapsed />
          </HoverCardTrigger>
          <HoverCardContent side="right" align="start" sideOffset={14} className="qc-sb-flyout">
            <p className="qc-sb-flyout-title">{item.label}</p>
            <SubList items={subItems} activeSubKey={isActive ? activeSubKey : null} flyout />
          </HoverCardContent>
        </HoverCard>
      </li>
    );
  }

  return (
    <li className="qc-sb-item">
      <RailTip label={item.label} enabled={collapsed}>
        <NavRowLink
          item={item}
          plain={plain}
          selected={pillHere}
          within={isActive && !pillHere}
          collapsed={collapsed}
          className={hasSub ? 'has-disclosure' : undefined}
        />
      </RailTip>
      {hasSub && !collapsed && (
        <>
          <button
            type="button"
            className={cn('qc-sb-disclosure', open && 'is-open', pillHere && 'on-pill')}
            aria-expanded={open}
            aria-controls={listId}
            aria-label={`${item.label} sayfaları`}
            onMouseDown={keepFocusOnPointer}
            onClick={onToggle}
          >
            <ChevronDown aria-hidden strokeWidth={2.4} />
          </button>
          {open && <SubList id={listId} items={subItems} activeSubKey={isActive ? activeSubKey : null} />}
        </>
      )}
    </li>
  );
}

function FooterButton({
  label,
  collapsed,
  pressed,
  onClick,
  children,
}: {
  label: string;
  collapsed: boolean;
  pressed?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          className="qc-sb-iconbtn"
          aria-label={label}
          aria-pressed={pressed}
          onMouseDown={keepFocusOnPointer}
          onClick={onClick}
        >
          {children}
        </button>
      </TooltipTrigger>
      <TooltipPrimitive.Portal>
        <TooltipContent side={collapsed ? 'right' : 'top'} sideOffset={collapsed ? 14 : 8}>{label}</TooltipContent>
      </TooltipPrimitive.Portal>
    </Tooltip>
  );
}

export function GlassSidebar({ items }: { items: DockItemData[] }) {
  const pathname = usePathname();
  const { currentUser, currentUserProfile } = useAuth();
  const { toggle: toggleStartMenu, isOpen: startMenuOpen } = useStartMenu();
  const clock = useMinuteClock();

  // First render always matches the server (expanded); the stored choice is
  // applied before paint. Until then CSS draws the rail from the <html>
  // attribute the inline script in layout.tsx set, so nothing flashes.
  const [collapsed, setCollapsed] = useState(false);
  useLayoutEffect(() => { setCollapsed(readCollapsed()); }, []);
  const [calendarOpen, setCalendarOpen] = useState(false);

  const navItems = useMemo(() => items.filter((i) => i.type === 'nav'), [items]);
  const notifications = items.find((i) => i.key === 'notifications');
  const groups = useMemo(() => groupNavItems(navItems), [navItems]);
  const { key: activeKey, subKey: activeSubKey } = useMemo(
    () => matchActiveNav(pathname, navItems),
    [pathname, navItems],
  );

  // Disclosure groups: the one holding the current page opens by itself.
  const [openKeys, setOpenKeys] = useState<Set<string>>(() => new Set(activeSubKey && activeKey ? [activeKey] : []));
  useEffect(() => {
    if (!activeKey || !activeSubKey) return;
    setOpenKeys((prev) => (prev.has(activeKey) ? prev : new Set(prev).add(activeKey)));
  }, [activeKey, activeSubKey]);
  const toggleOpen = useCallback((key: string) => {
    setOpenKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }, []);

  // The current page's row stays in view, also after collapsing or reloading
  // deep inside a long catalogue.
  const scrollRef = useRef<HTMLElement>(null);
  useEffect(() => {
    scrollRef.current
      ?.querySelector<HTMLElement>('.qc-sb-row.is-selected')
      ?.scrollIntoView({ block: 'nearest' });
  }, [activeKey, activeSubKey, collapsed]);

  // The home screen's "frequently used" row learns from these visits.
  useEffect(() => { recordDockVisit(activeKey); }, [activeKey]);
  useEffect(() => { setCalendarOpen(false); }, [pathname]);

  // Publish the layout to CSS (globals.css → --qc-nav-w, dock tokens).
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.qcNav = 'sidebar';
    if (collapsed) root.dataset.qcNavCollapsed = '';
    else delete root.dataset.qcNavCollapsed;
  }, [collapsed]);
  useLayoutEffect(() => () => {
    const root = document.documentElement;
    delete root.dataset.qcNav;
    delete root.dataset.qcNavCollapsed;
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try { window.localStorage.setItem(COLLAPSED_KEY, next ? '1' : '0'); } catch { /* not persisted */ }
      return next;
    });
  };

  const displayName =
    currentUserProfile?.name || currentUser?.displayName || currentUser?.email?.split('@')[0] || 'Kullanıcı';
  const initials = displayName
    .split(' ')
    .map((s) => s[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toLocaleUpperCase('tr');

  return (
    <TooltipProvider delayDuration={250}>
      <aside className="qc-sidebar" aria-label="Ana gezinme">
        <div className="qc-sb-head">
          <RailTip label="Başlat menüsü" enabled={collapsed}>
            <button
              type="button"
              className="qc-sb-profile"
              onClick={toggleStartMenu}
              onMouseDown={keepFocusOnPointer}
              aria-label={`Başlat menüsü · ${displayName}`}
              aria-expanded={startMenuOpen}
              aria-haspopup="dialog"
            >
              <span aria-hidden className="qc-sb-avatar">{initials}</span>
              {!collapsed && (
                <span className="qc-sb-who">
                  <span className="qc-sb-name">{displayName}</span>
                  <span className="qc-sb-sub">Başlat menüsü</span>
                </span>
              )}
            </button>
          </RailTip>
          {!collapsed && clock && (
            <time className="qc-sb-clock" aria-label={`Saat ${clock}`}>{clock}</time>
          )}
        </div>

        <LayoutGroup id="qc-sidebar">
          <motion.nav ref={scrollRef} layoutScroll className="qc-sb-scroll" aria-label="Paneller">
            {groups.map((group) => (
              <section key={group.id} className="qc-sb-group" aria-labelledby={group.title ? `qc-sb-h-${group.id}` : undefined}>
                {group.title &&
                  (collapsed ? (
                    <hr className="qc-sb-rule" aria-hidden />
                  ) : (
                    <h2 id={`qc-sb-h-${group.id}`} className="qc-sb-heading">{group.title}</h2>
                  ))}
                <ul className="qc-sb-list">
                  {group.items.map((item) => (
                    <NavItem
                      key={item.key}
                      item={item}
                      plain={group.title === null}
                      activeKey={activeKey}
                      activeSubKey={activeSubKey}
                      collapsed={collapsed}
                      open={openKeys.has(item.key)}
                      onToggle={() => toggleOpen(item.key)}
                    />
                  ))}
                </ul>
              </section>
            ))}
          </motion.nav>
        </LayoutGroup>

        <div className="qc-sb-foot">
          <FooterButton
            label="Takvim"
            collapsed={collapsed}
            pressed={calendarOpen}
            onClick={() => setCalendarOpen((o) => !o)}
          >
            <Calendar aria-hidden strokeWidth={2} />
          </FooterButton>
          {notifications && (
            <NotificationsBell
              label={notifications.label}
              items={notifications.items || []}
              unreadCount={notifications.unreadCount || 0}
              loading={notifications.loading || false}
              triggerClassName="qc-sb-iconbtn"
              side="right"
            />
          )}
          <span className="qc-sb-foot-spacer" aria-hidden />
          <FooterButton
            label={collapsed ? 'Kenar çubuğunu genişlet' : 'Kenar çubuğunu daralt'}
            collapsed={collapsed}
            onClick={toggleCollapsed}
          >
            {collapsed ? <PanelLeftOpen aria-hidden strokeWidth={2} /> : <PanelLeftClose aria-hidden strokeWidth={2} />}
          </FooterButton>
        </div>
      </aside>

      <AnimatePresence>
        {calendarOpen && (
          <CalendarDockPanel key="cal" placement="sidebar" onClose={() => setCalendarOpen(false)} />
        )}
      </AnimatePresence>
    </TooltipProvider>
  );
}

export default GlassSidebar;
