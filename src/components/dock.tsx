
"use client";

/**
 * Masaüstü dock — clay yüzey üzerinde Apple tarzı yakınlık büyütmesi.
 *
 * Kabuk, mobil dock ile birebir aynı prensiple kurulur: framer-motion'sız
 * düz bir div. Bunun nedeni kozmetik değil, işlevsel: motion.div'in opacity
 * animasyonu sırasında eklediği will-change, Chromium'da elemanı backdrop
 * root/compositor maliyetini büyütüyordu. Görünürlük saf CSS transition ile yönetilir;
 * kabukta pahalı backdrop/canvas/filter katmanı bulunmaz. Framer-motion yalnızca
 * alt menüler ve tıklama geri bildirimi gibi hafif yaprak öğelerde kullanılır.
 */

import React, { useState, useEffect, useRef, useCallback, useLayoutEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from '@/components/ui/tooltip';
import { ChevronRight, Calendar, MoreHorizontal } from 'lucide-react';
import NotificationsBell from '@/components/notifications/NotificationsBell';
import type { DockItemData } from '@/hooks/use-dock';
import { useAuth } from '@/contexts/auth-context';
import { useStartMenu } from '@/contexts/start-menu-context';
import { useRouter } from 'next/navigation';
import { CalendarDockPanel } from '@/components/dock/CalendarDockPanel';
import Image from 'next/image';
import { useIconMappings, getIconSrc } from '@/hooks/useIconMappings';
import { spring } from '@/lib/motion';
import { recordDockVisit, selectDockKeys } from '@/lib/dock-usage';
import { LiquidGlassSurface } from '@/components/ui/liquid-glass';

/** Enter/Space on a focusable non-button element behaves like a click. */
const activateOnKey = (handler: () => void) => (e: React.KeyboardEvent) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    handler();
  }
};

/**
 * Fare/dokunmayla basınca odak dock öğesine geçmez; klavye kullanıcısı Tab ile yine ulaşır.
 * Aksi halde tıklanan öğe odakta kalır ve HID barkod okuyucunun sonlandırıcı Enter'ı
 * aynı dock eylemini yeniden tetikler (ör. tema değiştirme).
 */
const keepFocusOnPointer = (e: React.MouseEvent) => e.preventDefault();

// Apple-like colorful icon colors - applied directly to the icon SVG via CSS gradient text
// Each icon gets a unique vibrant color pair for a 3D gradient feel
const ICON_COLORS: Record<string, [string, string]> = {
  'dashboard': ['#3b82f6', '#1d4ed8'],   // blue
  'planner': ['#8b5cf6', '#6d28d9'],   // purple
  'arama': ['#14b8a6', '#0d9488'],   // teal
  'mal-kabul': ['#22c55e', '#16a34a'],   // green
  'siparisler': ['#f97316', '#ea580c'],   // orange
  'direkt-transfer': ['#6366f1', '#4f46e5'],   // indigo
  'stok-yonetimi': ['#10b981', '#059669'],   // emerald
  'depo-sayim': ['#06b6d4', '#0891b2'],   // cyan
  'route-planlayici': ['#ec4899', '#db2777'],   // pink
  'laboratuvar-yonetimi': ['#8b5cf6', '#7c3aed'],   // violet
  'urun-kullanim': ['#f59e0b', '#d97706'],   // amber
  'sarf-dagitim': ['#f43f5e', '#e11d48'],   // rose
  'numune-arsivi': ['#64748b', '#475569'],   // slate
  'cihazdan-cikan-kit': ['#ef4444', '#dc2626'],   // red
  'is-analizi': ['#0ea5e9', '#0284c7'],   // sky
  'total-verimlilik': ['#d946ef', '#c026d3'],   // fuchsia
  'cihaz-yonetimi-ana': ['#eab308', '#ca8a04'],   // yellow
  'raporlama': ['#60a5fa', '#4f46e5'],   // blue-indigo
  'personel-islemleri': ['#14b8a6', '#06b6d4'],   // teal-cyan
  'tanimlar': ['#6b7280', '#4b5563'],   // gray
  'satin-alma': ['#f97316', '#ef4444'],   // orange-red
  'yonetim': ['#6b7280', '#374151'],   // gray-dark
  'notifications': ['#ef4444', '#f43f5e'],   // red-rose
  'logout': ['#ef4444', '#dc2626'],   // red
  // Sub-item keys for colorful submenu icons
  'depolar': ['#0ea5e9', '#0284c7'],   // sky
  'borc-depolar': ['#6366f1', '#4f46e5'],   // indigo
  'urun-kodlari': ['#f97316', '#ea580c'],   // orange
  'adresler': ['#ec4899', '#db2777'],   // pink
  'laboratuvarlar': ['#8b5cf6', '#7c3aed'],   // violet
  'kullanicilar': ['#14b8a6', '#0d9488'],   // teal
  'test-yonetimi': ['#06b6d4', '#0891b2'],   // cyan
  'barkod-formatlari': ['#64748b', '#475569'],   // slate
  'personel-yonetimi': ['#f59e0b', '#d97706'],   // amber
  'envanter-yonetimi': ['#22c55e', '#16a34a'],   // green
  'kisisellistirme': ['#d946ef', '#c026d3'],   // fuchsia
  'oturum-yonetimi': ['#ef4444', '#dc2626'],   // red
  'ek-mesai': ['#f97316', '#ea580c'],   // orange
  'izin-yonetimi': ['#22c55e', '#16a34a'],   // green
  'masraf-yonetimi': ['#eab308', '#ca8a04'],   // yellow
  'hareketsiz-stok': ['#64748b', '#475569'],   // slate
  'minmax-grafik': ['#3b82f6', '#1d4ed8'],   // blue
  'gecmis-stok': ['#8b5cf6', '#7c3aed'],   // violet
  'kumulatif-hesaplama': ['#06b6d4', '#0891b2'],   // cyan
  'cihaz-ustu-hesaplama': ['#f43f5e', '#e11d48'],   // rose
  'urun-talep': ['#3b82f6', '#1d4ed8'],   // blue
  'tuketim-istatistikleri': ['#d946ef', '#c026d3'],  // fuchsia
  'kullanim-dogrulama': ['#22c55e', '#16a34a'],   // green
  'mal-kabul-gecmis': ['#64748b', '#475569'],   // slate
  'siparis-gecmis': ['#f59e0b', '#d97706'],   // amber
  'cost-dashboard': ['#eab308', '#ca8a04'],   // yellow
  'teknik-servis': ['#f97316', '#ea580c'],   // orange
  'ariza-yonetimi': ['#ef4444', '#dc2626'],   // red
  'ek-mesai-bildirimi': ['#f97316', '#ea580c'],   // orange
  'islem-formlarim': ['#6366f1', '#4f46e5'],   // indigo
  'stogum': ['#10b981', '#059669'],   // emerald
};

interface DockProps {
  items: DockItemData[];
  currentView: string;
  className?: string;
  setTheme: (theme: string) => void;
  isVisible: boolean;
}

const DockItem = ({
  item,
  isActive,
  isLiquidMode,
  isLiquidHovered,
  onRefSet,
  customIcon,
  magnification = 1,
  onHoverChange,
}: {
  item: DockItemData;
  isActive: boolean;
  isLiquidMode?: boolean;
  isLiquidHovered?: boolean;
  onRefSet?: (el: HTMLDivElement | null) => void;
  customIcon?: string;
  magnification?: number;
  onHoverChange?: (hovered: boolean) => void;
}) => {
  const router = useRouter();
  const [isHovered, setIsHovered] = useState(false);
  const [activeSubMenu, setActiveSubMenu] = useState<string | null>(null);
  const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const subMenuTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [tooltipOpen, setTooltipOpen] = useState(false);

  // Viewport-aware submenu positioning
  const submenuRef = useRef<HTMLDivElement>(null);
  const nestedSubmenuRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const iconRef = useRef<HTMLDivElement>(null);

  // Doğrudan sayfaya yönlendir
  const handleNavigate = (e: React.MouseEvent, path?: string) => {
    if (path) {
      e.stopPropagation();
      router.push(path);
    } else if (item.onClick) {
      item.onClick();
    }
  };

  // Stabilized hover handlers with delay to prevent flickering
  const handleMouseEnter = () => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = null;
    }
    setIsHovered(true);
    onHoverChange?.(true);
  };

  const handleMouseLeave = () => {
    hoverTimeoutRef.current = setTimeout(() => {
      setIsHovered(false);
      setActiveSubMenu(null);
      onHoverChange?.(false);
    }, 150); // Small delay to allow moving to submenu
  };

  const handleSubMenuEnter = (subKey: string) => {
    if (subMenuTimeoutRef.current) {
      clearTimeout(subMenuTimeoutRef.current);
      subMenuTimeoutRef.current = null;
    }
    setActiveSubMenu(subKey);
  };

  const handleSubMenuLeave = () => {
    subMenuTimeoutRef.current = setTimeout(() => {
      setActiveSubMenu(null);
    }, 100);
  };

  // Cleanup timeouts on unmount
  useEffect(() => {
    return () => {
      if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
      if (subMenuTimeoutRef.current) clearTimeout(subMenuTimeoutRef.current);
    };
  }, []);

  // Adjust main submenu: clamp horizontally, flip vertically if needed
  useEffect(() => {
    if (!isHovered || !submenuRef.current) return;
    const menu = submenuRef.current;
    const rect = menu.getBoundingClientRect();
    const vw = window.innerWidth;

    // Reset
    menu.style.transform = '';
    menu.style.bottom = 'calc(100% + 24px)';
    menu.style.top = '';
    menu.style.marginTop = '';

    // If the menu overflows above the viewport, flip it below the dock icon
    if (rect.top < 8) {
      menu.style.bottom = 'auto';
      menu.style.top = '100%';
      menu.style.marginTop = '4px';
    }

    // Re-measure after potential flip
    const rect2 = menu.getBoundingClientRect();

    // Clamp horizontally
    if (rect2.right > vw - 8) {
      menu.style.transform = `translateX(-${rect2.right - vw + 12}px)`;
    } else if (rect2.left < 8) {
      menu.style.transform = `translateX(${12 - rect2.left}px)`;
    }
  }, [isHovered]);

  // Adjust nested submenu: flip left if overflows right, flip up if overflows bottom
  useEffect(() => {
    if (!activeSubMenu) return;
    const el = nestedSubmenuRefs.current.get(activeSubMenu);
    if (!el) return;

    // Reset first
    el.style.left = '';
    el.style.right = '';
    el.style.top = '';
    el.style.bottom = '';
    el.style.marginLeft = '4px';
    el.style.marginRight = '';

    const rect = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    // Flip horizontally: if overflows right, position to the left
    if (rect.right > vw - 8) {
      el.style.left = 'auto';
      el.style.right = '100%';
      el.style.marginLeft = '0';
      el.style.marginRight = '4px';
    }

    // Re-measure after horizontal flip
    const rect2 = el.getBoundingClientRect();

    // Vertical: if overflows bottom, shift up
    if (rect2.bottom > vh - 8) {
      const overflow = rect2.bottom - vh + 12;
      el.style.top = `-${overflow}px`;
    }
    // If overflows top, shift down
    if (rect2.top < 8) {
      el.style.top = `${8 - rect2.top}px`;
    }
  }, [activeSubMenu]);

  if (item.key === 'notifications') {
    return (
      <div className="relative flex items-center justify-center">
        <NotificationsBell
          label={item.label}
          items={item.items || []}
          unreadCount={item.unreadCount || 0}
          loading={item.loading || false}
          customIcon={customIcon}
        />
      </div>
    );
  }

  const hasSubItems = item.subItems && item.subItems.length > 0;

  const iconColors = ICON_COLORS[item.key] || ['#6b7280', '#4b5563'];
  const iconGradientStyle = {
    background: `linear-gradient(135deg, ${iconColors[0]}, ${iconColors[1]})`,
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    backgroundClip: 'text',
    filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.15))',
  } as React.CSSProperties;

  // Alt menü kabuğu: ürün kullanım KPI kartlarıyla aynı prensipte sade yüzey; backdrop/canvas yok.
  const submenuSurface = "qdock-menu-surface";

  // Shared preset (apple-design implementation.md §1) — no per-component numbers.
  const fastSpring = spring.snappy;

  // For items with submenus, use a different structure
  // Tooltip wraps only the icon, not the submenu
  if (hasSubItems) {
    return (
      <div
        className="relative flex flex-col items-center"
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        {/* Submenu positioned above the icon - no scroll, fits all buttons */}
        <AnimatePresence>
          {isHovered && (
            <motion.div
              ref={submenuRef}
              initial={{ opacity: 0, y: 8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.97 }}
              transition={spring.snappy}
              className={cn("absolute bottom-full flex flex-col items-stretch gap-0.5 p-1.5 rounded-2xl", submenuSurface)}
              style={{
                bottom: 'calc(100% + 24px)',
                marginBottom: '0',
                transformOrigin: 'bottom center',
                zIndex: 'var(--z-float)',
                whiteSpace: 'nowrap',
                willChange: 'auto',
              } as React.CSSProperties}
            >
              {/* Invisible bridge to prevent gap between submenu and icon */}
              <div className="absolute -bottom-6 left-0 right-0 h-7" />
              {item.subItems!.map(sub => {
                const subColors = ICON_COLORS[sub.key] || ['#6b7280', '#4b5563'];
                return (
                  <div
                    key={sub.key}
                    className="relative"
                    onMouseEnter={() => handleSubMenuEnter(sub.key)}
                    onMouseLeave={handleSubMenuLeave}
                  >
                    <button
                      className="flex items-center gap-2.5 w-full px-3 py-2 rounded-lg text-sm font-medium [@media(hover:hover)]:hover:bg-[color:var(--qc-fill)] focus-visible:bg-[color:var(--qc-fill)] transition-colors text-left"
                      onClick={(e) => handleNavigate(e, sub.href)}
                    >
                      <sub.icon className="w-4 h-4 flex-shrink-0" style={{ color: subColors[0] }} />
                      <span className="text-foreground">{sub.label}</span>
                      {sub.subItems && <ChevronRight className="w-3.5 h-3.5 ml-auto flex-shrink-0 opacity-40" />}
                    </button>
                    {/* Nested Sub-Menu - viewport aware */}
                    <AnimatePresence>
                      {activeSubMenu === sub.key && sub.subItems && (
                        <motion.div
                          ref={(el) => { if (el) nestedSubmenuRefs.current.set(sub.key, el); }}
                          initial={{ opacity: 0, scale: 0.97 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.97 }}
                          transition={spring.snappy}
                          className={cn("absolute left-full top-0 ml-1 flex flex-col items-stretch gap-0.5 p-1.5 rounded-xl", submenuSurface)}
                          style={{
                            transformOrigin: 'left top',
                            zIndex: 'var(--z-float)',
                            whiteSpace: 'nowrap',
                            willChange: 'auto',
                          } as React.CSSProperties}
                        >
                                      {/* Invisible bridge for nested menu */}
                          <div className="absolute -left-2 top-0 bottom-0 w-3" />
                          {sub.subItems.map(nestedSub => {
                            const nestedColors = ICON_COLORS[nestedSub.key] || ['#6b7280', '#4b5563'];
                            return (
                              <button
                                key={nestedSub.key}
                                className="relative flex items-center gap-2.5 w-full px-3 py-2 rounded-lg text-sm font-medium [@media(hover:hover)]:hover:bg-[color:var(--qc-fill)] focus-visible:bg-[color:var(--qc-fill)] transition-colors text-left"
                                onClick={(e) => handleNavigate(e, nestedSub.href)}
                              >
                                <nestedSub.icon className="w-4 h-4 flex-shrink-0" style={{ color: nestedColors[0] }} />
                                <span className="text-foreground">{nestedSub.label}</span>
                              </button>
                            );
                          })}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Tooltip wraps ONLY the icon - HIDDEN when submenu is open */}
        <Tooltip open={(!isLiquidMode && !isHovered) ? tooltipOpen : false} onOpenChange={setTooltipOpen}>
          <TooltipTrigger asChild>
            <motion.div
              ref={(el) => { if (onRefSet) onRefSet(el); (iconRef as React.MutableRefObject<HTMLDivElement | null>).current = el; }}
              animate={{ scale: magnification, y: magnification > 1 ? -(magnification - 1) * 40 : 0 }}
              className={cn(
                'dock-item-wrapper flex items-center justify-center cursor-pointer',
                isActive && item.type === 'nav' && 'active',
                isLiquidMode && isLiquidHovered && 'z-20'
              )}
              transition={fastSpring}
              role="button"
              tabIndex={0}
              onMouseDown={keepFocusOnPointer}
              aria-label={item.label}
              aria-current={isActive && item.type === 'nav' ? 'page' : undefined}
              onKeyDown={activateOnKey(() => (item.href ? router.push(item.href) : item.onClick?.()))}
              onClick={(e) => handleNavigate(e, item.href)}
            >
              {customIcon ? (
                <Image src={getIconSrc(customIcon)} alt={item.label} width={34} height={34} className="dock-item-icon object-contain" />
              ) : (
                <item.icon className="dock-item-icon" style={iconGradientStyle} />
              )}
            </motion.div>
          </TooltipTrigger>
          {!isLiquidMode && !isHovered && (
            <TooltipPrimitive.Portal>
              <TooltipContent
                side="top"
                align="center"
                sideOffset={30}
                className="dock-tooltip"
                style={{ zIndex: 'var(--z-float)' } as React.CSSProperties}
              >
                <p>{item.label}</p>
              </TooltipContent>
            </TooltipPrimitive.Portal>
          )}
        </Tooltip>
      </div>
    );
  }

  // For items without submenus, tooltip on top
  const itemContent = (
    <div
      ref={(el) => { if (onRefSet) onRefSet(el as HTMLDivElement | null); }}
      className="relative flex flex-col items-center"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <motion.div
        animate={{ scale: magnification, y: magnification > 1 ? -(magnification - 1) * 40 : 0 }}
        className={cn(
          'dock-item-wrapper flex items-center justify-center cursor-pointer',
          isActive && item.type === 'nav' && 'active',
          isLiquidMode && isLiquidHovered && 'z-20'
        )}
        transition={fastSpring}
        role="button"
        tabIndex={0}
        onMouseDown={keepFocusOnPointer}
        aria-label={item.label}
        aria-current={isActive && item.type === 'nav' ? 'page' : undefined}
        onKeyDown={activateOnKey(() => (item.href ? router.push(item.href) : item.onClick?.()))}
        onClick={(e) => handleNavigate(e, item.href)}
      >
        {customIcon ? (
          <Image src={getIconSrc(customIcon)} alt={item.label} width={34} height={34} className="dock-item-icon object-contain" />
        ) : (
          <item.icon className="dock-item-icon" style={iconGradientStyle} />
        )}
      </motion.div>
    </div>
  );

  return (
    <Tooltip open={isLiquidMode ? false : tooltipOpen} onOpenChange={setTooltipOpen}>
      <TooltipTrigger asChild>
        {itemContent}
      </TooltipTrigger>
      {!isLiquidMode && (
        <TooltipPrimitive.Portal>
          <TooltipContent
            side="top"
            align="center"
            sideOffset={30}
            className="dock-tooltip"
            style={{ zIndex: 'var(--z-float)' } as React.CSSProperties}
          >
            <p>{item.label}</p>
          </TooltipContent>
        </TooltipPrimitive.Portal>
      )}
    </Tooltip>
  );
};

// Marka işareti: çizim yerine gerçek QORE logosu kullanılır.
const DockBrandMark = () => (
  <Image
    src="/newlogowh.png"
    alt="QORE"
    width={34}
    height={34}
    priority
    className="h-7 w-7 shrink-0 object-contain"
  />
);

// Windows-vari "Başlat" düğmesi — Qore Start menüsünü açar.
const DockLogo = () => {
  const { toggle, isOpen } = useStartMenu();
  const [tooltipOpen, setTooltipOpen] = useState(false);

  return (
    <Tooltip open={isOpen ? false : tooltipOpen} onOpenChange={setTooltipOpen}>
      <TooltipTrigger asChild>
        <motion.button
          transition={spring.snappy}
          onClick={toggle}
          onMouseDown={keepFocusOnPointer}
          aria-label="Başlat · tüm paneller"
          aria-expanded={isOpen}
          className={cn(
            'lg-press lg-sheen lg-tinted relative flex items-center justify-center h-11 w-11 cursor-pointer rounded-[14px] text-white',
            'bg-[color:var(--qc-accent-fill)] bg-[image:var(--qc-accent-glass)]',
            'shadow-[var(--qc-accent-glass-shadow)]',
            isOpen && 'outline outline-[3px] outline-offset-2 outline-[color:var(--qc-focus)]'
          )}
        >
          <DockBrandMark />
        </motion.button>
      </TooltipTrigger>
      <TooltipPrimitive.Portal>
        <TooltipContent side="top" align="center" sideOffset={30} className="dock-tooltip" style={{ zIndex: 'var(--z-float)' } as React.CSSProperties}>
          <p>Başlat · tüm paneller</p>
        </TooltipContent>
      </TooltipPrimitive.Portal>
    </Tooltip>
  );
};

// Takvim kısayolu — dock'un sağ bölgesinde, basınca takvim panelini açar.
const CalendarDockButton = ({ open, onToggle, customIcon }: { open: boolean; onToggle: () => void; customIcon?: string }) => {
  const [tooltipOpen, setTooltipOpen] = useState(false);
  const calGradient = {
    background: 'linear-gradient(135deg, #3b82f6, #1d4ed8)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    backgroundClip: 'text',
    filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.15))',
  } as React.CSSProperties;
  return (
    <Tooltip open={open ? false : tooltipOpen} onOpenChange={setTooltipOpen}>
      <TooltipTrigger asChild>
        <motion.div
          transition={spring.snappy}
          className={cn('dock-item-wrapper flex items-center justify-center cursor-pointer', open && 'active')}
          onClick={onToggle}
          onKeyDown={activateOnKey(onToggle)}
          role="button"
          tabIndex={0}
          onMouseDown={keepFocusOnPointer}
          aria-label="Takvim"
          aria-expanded={open}
        >
          {customIcon ? (
            <Image src={getIconSrc(customIcon)} alt="Takvim" width={34} height={34} className="dock-item-icon object-contain" />
          ) : (
            <Calendar className="dock-item-icon" style={calGradient} />
          )}
        </motion.div>
      </TooltipTrigger>
      <TooltipPrimitive.Portal>
        <TooltipContent side="top" align="center" sideOffset={30} className="dock-tooltip" style={{ zIndex: 'var(--z-float)' } as React.CSSProperties}>
          <p>Takvim · Planlama</p>
        </TooltipContent>
      </TooltipPrimitive.Portal>
    </Tooltip>
  );
};

// Taşan panelleri gösteren sakin bir "•••" düğmesi; Başlat menüsünü açar.
const DockOverflowButton = ({ hiddenCount }: { hiddenCount: number }) => {
  const { toggle, isOpen } = useStartMenu();
  const label = `${hiddenCount} panel daha · tümünü göster`;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div
          role="button"
          tabIndex={0}
          onMouseDown={keepFocusOnPointer}
          aria-label={label}
          aria-expanded={isOpen}
          onClick={toggle}
          onKeyDown={activateOnKey(toggle)}
          className="dock-item-wrapper flex items-center justify-center cursor-pointer text-[color:var(--qc-ink2)]"
        >
          <MoreHorizontal className="h-5 w-5" />
        </div>
      </TooltipTrigger>
      <TooltipPrimitive.Portal>
        <TooltipContent side="top" align="center" sideOffset={30} className="dock-tooltip" style={{ zIndex: 'var(--z-float)' } as React.CSSProperties}>
          <p>{label}</p>
        </TooltipContent>
      </TooltipPrimitive.Portal>
    </Tooltip>
  );
};

export function Dock({ items, currentView, className, setTheme, isVisible }: DockProps) {
  const { currentUserProfile } = useAuth();
  // Pahalı cam kırılması kapalı; yakınlık büyütmesi hafif spring animasyonuyla çalışır.
  const isLiquidMode = false;
  const iconData = useIconMappings();
  const dockIcons = iconData?.mappings?.dock || {};

  // Refs for each item to track positions
  const itemRefs = useRef<Map<string, HTMLDivElement | null>>(new Map());
  const dockRef = useRef<HTMLDivElement>(null);
  const dockContentRef = useRef<HTMLDivElement>(null);

  // Calendar shortcut (right zone). Close it when navigating to another view.
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  useEffect(() => { setCalendarOpen(false); }, [currentView]);

  // Auto-fit: shrink the whole dock proportionally if it would overflow the
  // viewport (many panels). offsetWidth is the layout width — unaffected by the
  // transform scale we apply — so it's a stable basis for the ratio.
  const [fitScale, setFitScale] = useState(1);
  const recomputeFit = useCallback(() => {
    const el = dockRef.current;
    if (!el) return;
    const natural = el.offsetWidth;
    const avail = window.innerWidth - 24;
    const next = natural > avail ? Math.max(0.5, avail / natural) : 1;
    setFitScale((prev) => (Math.abs(prev - next) > 0.005 ? next : prev));
  }, []);

  // Get ref setter for each item
  const setItemRef = useCallback((key: string, el: HTMLDivElement | null) => {
    if (el) {
      itemRefs.current.set(key, el);
    }
  }, []);

  // Logout stays in the dock only for the 'user' role; everyone else uses the
  // Start menu's logout. The theme toggle moved to the Start menu entirely.
  const role = currentUserProfile?.role;
  const showDockLogout = role === 'user';
  const logoutItem = items.find((i) => i.key === 'logout');

  // Sade dock: en çok kullanılan paneller + açık panel; gerisi Başlat menüsünde.
  // Kullanım bu cihazda öğrenilir (src/lib/dock-usage.ts), sıra katalog sırasıdır.
  useEffect(() => { recordDockVisit(currentView); }, [currentView]);
  const navItems = items.filter((i) => i.type === 'nav');
  const actionItems = items.filter((i) => i.type !== 'nav' && i.key !== 'logout');
  // Dock yalnızca istemcide çizilir (AppLayout oturum yüklenene dek null döner),
  // bu yüzden ilk çizimde localStorage okunabilir; tam listeden daralma titremesi olmaz.
  const navSignature = navItems.map((i) => i.key).join('|');
  const [dockKeys, setDockKeys] = useState<string[]>(() => selectDockKeys(navItems.map((i) => i.key), currentView));
  useEffect(() => {
    setDockKeys(selectDockKeys(navSignature ? navSignature.split('|') : [], currentView));
  }, [navSignature, currentView]);
  const dockKeySet = new Set(dockKeys);
  const visibleNav = navItems.filter((i) => dockKeySet.has(i.key));
  const hiddenCount = navItems.length - visibleNav.length;
  const mainItems = [...visibleNav, ...actionItems];

  // Recompute auto-fit on mount, on resize, and when the item set changes.
  useLayoutEffect(() => { recomputeFit(); }, [recomputeFit, mainItems.length, showDockLogout]);
  useEffect(() => {
    window.addEventListener('resize', recomputeFit);
    return () => window.removeEventListener('resize', recomputeFit);
  }, [recomputeFit]);

  return (
    <div className={cn(className)}>
      <TooltipProvider delayDuration={150}>
        {/* Clay kabuk; ikonlar imlece olan sıralı uzaklığa göre yaylı biçimde büyür. */}
        <div
          ref={dockRef}
          className={cn(
            "relative flex h-[76px] items-end gap-1 px-3 py-2.5 rounded-[26px]",
            "transition-opacity duration-300 ease-in-out",
            "qdock-flat-shell qdock-lqg",
            !isVisible && "opacity-0 pointer-events-none"
          )}
          style={{ zoom: fitScale } as React.CSSProperties}
        >
          {/* Liquid Glass: dock içeriğin üstünde yüzer, kenarlarında altından
              geçen sayfayı mercek gibi büker. Kabuğun kendisi backdrop-filter
              almaz (yoksa kırılma katmanı sayfayı değil kabuğu örnekler). */}
          <LiquidGlassSurface radius={26} strength={34} dispersion={0.08} blur={3} bezel={22} zoom={0.06} fallbackBlur={28} shine={false} />
          {/* Content wrapper for position reference */}
          <div ref={dockContentRef} className="relative flex items-end gap-1">
            <DockLogo />
            {mainItems.map((item, index) => (
              <DockItem
                key={item.key}
                item={item}
                isActive={item.key === currentView && item.type === 'nav'}
                isLiquidMode={isLiquidMode}
                isLiquidHovered={false}
                onRefSet={(el) => setItemRef(item.key, el)}
                customIcon={dockIcons[item.key]}
                magnification={hoveredIndex === null ? 1 : index === hoveredIndex ? 1.1 : Math.abs(index - hoveredIndex) === 1 ? 1.03 : 1}
                onHoverChange={(hovered) => setHoveredIndex(hovered ? index : (current) => current === index ? null : current)}
              />
            ))}

            {hiddenCount > 0 && <DockOverflowButton hiddenCount={hiddenCount} />}

            <div className="qdock-sep" />
            <CalendarDockButton open={calendarOpen} onToggle={() => setCalendarOpen((o) => !o)} customIcon={dockIcons['calendar']} />
            {showDockLogout && logoutItem && (
              <DockItem
                key={logoutItem.key}
                item={logoutItem}
                isActive={false}
                isLiquidMode={isLiquidMode}
                isLiquidHovered={false}
                onRefSet={(el) => setItemRef(logoutItem.key, el)}
                customIcon={dockIcons[logoutItem.key]}
              />
            )}
          </div>
        </div>
      </TooltipProvider>

      <AnimatePresence>
        {calendarOpen && <CalendarDockPanel key="cal" onClose={() => setCalendarOpen(false)} />}
      </AnimatePresence>
    </div>
  );
}
