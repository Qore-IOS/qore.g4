
"use client";

import React, { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/contexts/auth-context";
import { GlassSidebar } from "@/components/shell/GlassSidebar";
import TaskPlannerPanel from "./TaskPlannerPanel";
import AutoRedirectOnLogin from "./AutoRedirectOnLogin";
import OnlyUsageAutoRedirect from "./OnlyUsageAutoRedirect";
import { useDock } from "@/hooks/use-dock";
import PresenceManager from "./PresenceManager";
import PersistentNotificationToast from "./notifications/PersistentNotificationToast";
import PageShell from "./responsive/PageShell";
import { useProductCodes, useBarcodeFormatsQuery, useDepots, useAddressDefinitions, useUsers, useHospitals } from "@/hooks/useDatabaseQueries";
import dynamic from 'next/dynamic';

const MobileDock = dynamic(() => import('./MobileDock'), { ssr: false });

const QoreTechnicShell = dynamic(() => import('./qore-technic-shell'), { ssr: false });
const LojistikTerminalShell = dynamic(() => import('./lojistik-terminal-shell'), { ssr: false });

function MasterDataPrefetch() {
  useProductCodes();
  useBarcodeFormatsQuery();
  useDepots();
  useAddressDefinitions();
  useUsers();
  useHospitals();
  return null;
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const {
    currentUser,
    currentUserProfile,
    isLoadingAuth,
  } = useAuth();

  const pathname = usePathname();

  // Check if user is a teknisyen - hide dock for them
  const isTeknisyen = currentUserProfile?.role === 'teknisyen';
  // QOREtechnic hub users: teknik_servis and aplikasyon get the new hub shell and no global dock
  const isQoreTechnicRole =
    currentUserProfile?.role === 'teknik_servis' ||
    currentUserProfile?.role === 'aplikasyon';
  // Sarf dağıtım personeli: tek ekran (QR ile teslim al / teslim et) — dock yok.
  const isSarfDagitimPersonel = currentUserProfile?.role === 'sarf_dagitim_personeli';
  // Lojistik terminal: lojistik_sorumlusu gets a dedicated work terminal
  // shell (its own collapsible sidebar, no global dock).
  const isLojistikTerminalRole = currentUserProfile?.role === 'lojistik_sorumlusu';
  const router = useRouter();

  const isWideContentRoute = pathname?.startsWith("/total-verimlilik");
  const isMaliyetSayimRoute = pathname?.startsWith("/maliyet-sayim");
  const isDepoSayimRoute = pathname?.startsWith("/depo-sayim");
  const isLaboratuvarSayimRoute = /^\/laboratuvar\/sayim\/[^/]+\/?$/.test(pathname || "");
  const isLaboratuvarYonetimiRoute = pathname === "/laboratuvar-yonetimi";
  const isEdgeToEdgeRoute =
    pathname?.startsWith("/maliyet-gozlem") ||
    pathname?.startsWith("/maliyet-sayim") ||
    pathname?.startsWith("/depo-sayim") ||
    isLaboratuvarYonetimiRoute ||
    isLaboratuvarSayimRoute ||
    pathname?.startsWith("/cost-dashboard") ||
    pathname?.startsWith("/cihaz-test-dagilimi") ||
    pathname?.startsWith("/satin-alma") ||
    pathname?.startsWith("/cari-odeme") ||
    pathname?.startsWith("/sarf-dagitim") ||
    pathname?.startsWith("/sarf-teslimat") ||
    // Yönetim ve alt panelleri (envanter yönetimi hariç) yeni tasarım dilinde
    (pathname?.startsWith("/yonetim") && !pathname?.startsWith("/yonetim/envanter-yonetimi")) ||
    pathname === "/dashboard" ||
    pathname?.startsWith("/dashboard/");

  const {
    dockItems,
    isPlannerPanelOpen,
    setIsPlannerPanelOpen,
    isMobile,
  } = useDock();


  useEffect(() => {
    if (!isLoadingAuth && !currentUser) {
      router.replace("/dashboard");
    }
  }, [currentUser, isLoadingAuth, router]);

  useEffect(() => {
    if (pathname && pathname !== "/") {
      localStorage.setItem("last_path", pathname);
    }
  }, [pathname]);

  if (isLoadingAuth || !currentUser) {
    return null;
  }



  // Sarf dağıtım personeli — tek ekranlık teslimat arayüzü.
  // Dock / sidebar yok; sayfa kendi başlığını ve çıkışını barındırır.
  if (isSarfDagitimPersonel) {
    return (
      <>
        <MasterDataPrefetch />
        <PresenceManager />
        <AutoRedirectOnLogin />
        <PersistentNotificationToast />
        {children}
      </>
    );
  }

  // Lojistik terminal — dedicated shell for lojistik_sorumlusu role.
  // No global dock / sidebar / mobile dock. The shell provides its own navigation.
  if (isLojistikTerminalRole) {
    return (
      <>
        <MasterDataPrefetch />
        <PresenceManager />
        <AutoRedirectOnLogin />
        <OnlyUsageAutoRedirect />
        <PersistentNotificationToast />
        <LojistikTerminalShell>{children}</LojistikTerminalShell>
        <TaskPlannerPanel
          open={isPlannerPanelOpen}
          onClose={() => setIsPlannerPanelOpen(false)}
        />
      </>
    );
  }

  // QOREtechnic hub — dedicated shell for teknik_servis and aplikasyon roles.
  // No global dock / sidebar / mobile dock. The shell provides its own navigation.
  if (isQoreTechnicRole) {
    return (
      <>
        <MasterDataPrefetch />
        <PresenceManager />
        <AutoRedirectOnLogin />
        <OnlyUsageAutoRedirect />
        <PersistentNotificationToast />
        <QoreTechnicShell>{children}</QoreTechnicShell>
        <TaskPlannerPanel
          open={isPlannerPanelOpen}
          onClose={() => setIsPlannerPanelOpen(false)}
        />
      </>
    );
  }

  // Varsayılan kabuk: masaüstünde cam kenar çubuğu, telefonda alt sekme çubuğu.
  return (
    <div className="qc-shell flex min-h-screen flex-col items-center">
      <MasterDataPrefetch />
      <PresenceManager />
      <AutoRedirectOnLogin />
      <OnlyUsageAutoRedirect />
      {/* Masaüstü gezinme: Apple TV / visionOS tarzı cam kenar çubuğu. DOM'da
          içerikten önce durur ki klavyede Tab önce gezinmeye ulaşsın; konumu
          sabittir. İçerik ve sabit çubuklar --qc-nav-w kadar itilir (globals.css). */}
      {!isMobile && !isTeknisyen && !isLaboratuvarSayimRoute && <GlassSidebar items={dockItems} />}
      <main className="flex w-full flex-1 flex-col items-center">
        <PersistentNotificationToast />
        <PageShell
          edgeToEdge={isEdgeToEdgeRoute}
          className={`w-full flex-1 ${isWideContentRoute ? "max-w-none md:px-3" : ""} ${pathname?.startsWith("/cari-odeme") ? "bg-transparent" : ""} ${isLaboratuvarSayimRoute || isDepoSayimRoute ? "!pb-0" : ""}`}
        >
          {children}
        </PageShell>

        {!isTeknisyen && !isMaliyetSayimRoute && !isLaboratuvarSayimRoute && !isDepoSayimRoute && <MobileDock items={dockItems} />}


        <TaskPlannerPanel
          open={isPlannerPanelOpen}
          onClose={() => setIsPlannerPanelOpen(false)}
        />
      </main>
    </div>
  );
}
