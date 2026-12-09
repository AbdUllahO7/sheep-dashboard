import React, { useState, useEffect, useRef } from "react";
import { Outlet, useLocation, Link } from "react-router-dom";
import { useTranslation, TranslationKey } from "@/i18n";
import { siteConfig } from "@/config/site.config";
import { Sidebar, Header } from "@/components/layout";

const navKeyMap: Record<string, TranslationKey> = {
  overview: "nav.dashboard",
  products: "nav.products",
  "livestock-sellers": "nav.livestockSellers",
  "supplies-sellers": "nav.suppliesSellers",
  customers: "nav.customers",
  categories: "nav.categories",
  auctions: "nav.auctions",
  reports: "nav.reports",
  reviews: "nav.reviews",
  "user-accounts": "nav.userAccounts",
  tickets: "nav.tickets",
  ads: "nav.ads",
  accounting: "nav.accounting",
  invoices: "nav.invoices",
  notifications: "nav.notifications" as any,
  settings: "nav.settings",
};

export default function DashboardLayout({
  children,
}: {
  children?: React.ReactNode;
}) {
  const { t } = useTranslation();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mainRef = useRef<HTMLElement>(null);

  // Scroll to top on route change
  useEffect(() => {
    if (mainRef.current) {
      mainRef.current.scrollTo(0, 0);
    }
    window.scrollTo(0, 0);
  }, [location.pathname]);

  // Find active nav item for breadcrumb
  const currentNav = siteConfig.sidebarNav.find((item) =>
    item.href === "/" ? location.pathname === "/" : location.pathname.startsWith(item.href)
  );
  const currentTitle = currentNav
    ? t(navKeyMap[currentNav.id] || "nav.dashboard", currentNav.titleAr)
    : t("dashboard.title");

  return (
    <div className="flex min-h-screen bg-[#F4F5F9] text-[#1E1E2D]">
      {/* 1. Modular Sidebar Component */}
      <Sidebar
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* 2. Main Content Wrapper */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Top Header Component */}
        <Header onOpenMobileMenu={() => setMobileMenuOpen(true)} />

        {/* Dynamic Subheader / Breadcrumb bar */}
        <div className="bg-white border-b border-[#EDEEF2] px-6 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#8E8E93]">
            <Link to="/" className="hover:text-[#1B6B4A] transition-colors">
              {t("dashboard.title", "لوحة التحكم")}
            </Link>
            {location.pathname !== "/" && (
              <>
                <span className="text-[#C4C4C4]">/</span>
                <span className="text-[#1E1E2D] font-bold">{currentTitle}</span>
              </>
            )}
          </div>
        </div>

        {/* Main Content View with keyed transition */}
        <main ref={mainRef} className="flex-1 overflow-y-auto p-5 md:p-6 bg-[#F4F5F9]">
          <div key={location.pathname} className="animate-page">
            {children || <Outlet />}
          </div>
        </main>
      </div>
    </div>
  );
}
