import React, { Suspense, lazy } from "react";
import { Routes, Route, Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/core/hooks/useAuth";
import DashboardLayout from "./app/(dashboard)/layout";

// Auth Pages
const LoginPage = lazy(() => import("./app/(auth)/login/page"));
const ForgotPasswordPage = lazy(() => import("./app/(auth)/forgot-password/page"));
const ResetPasswordPage = lazy(() => import("./app/(auth)/reset-password/page"));

// Dashboard Pages
const DashboardOverviewPage = lazy(() => import("./app/(dashboard)/page"));
const ProductsPage = lazy(() => import("./app/(dashboard)/products/page"));
const ListingsPage = lazy(() => import("./app/(dashboard)/listings/page"));
const LivestockSellersPage = lazy(() => import("./app/(dashboard)/listings/sellers/page"));
const SuppliesSellersPage = lazy(() => import("./app/(dashboard)/listings/supplies-sellers/page"));
const ListingCategoriesPage = lazy(() => import("./app/(dashboard)/listings/categories/page"));
const CategoriesPage = lazy(() => import("./app/(dashboard)/categories/page"));
const AuctionsPage = lazy(() => import("./app/(dashboard)/auctions/page"));
const UsersPage = lazy(() => import("./app/(dashboard)/users/page"));
const UserAccountsPage = lazy(() => import("./app/(dashboard)/user-accounts/page"));
const AccountsPage = lazy(() => import("./app/(dashboard)/accounts/page"));
const InvoicesPage = lazy(() => import("./app/(dashboard)/invoices/page"));
const AccountingPage = lazy(() => import("./app/(dashboard)/accounting/page"));
const FinancePage = lazy(() => import("./app/(dashboard)/finance/page"));
const OrdersPage = lazy(() => import("./app/(dashboard)/orders/page"));
const OrdersReviewsPage = lazy(() => import("./app/(dashboard)/orders/reviews/page"));
const ReviewsPage = lazy(() => import("./app/(dashboard)/reviews/page"));
const TicketsPage = lazy(() => import("./app/(dashboard)/tickets/page"));
const ViolationsPage = lazy(() => import("./app/(dashboard)/violations/page"));
const AdsPage = lazy(() => import("./app/(dashboard)/ads/page"));
const AdvertisementsPage = lazy(() => import("./app/(dashboard)/advertisements/page"));
const NotificationsPage = lazy(() => import("./app/(dashboard)/notifications/page"));
const SettingsPage = lazy(() => import("./app/(dashboard)/settings/page"));

function PageLoader() {
  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-[#F8F4EF]">
      <div className="h-8 w-8 animate-spin rounded-full border-3 border-[#1B6B4A] border-t-transparent" />
    </div>
  );
}

function ProtectedRoute() {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <PageLoader />;
  }

  if (!isAuthenticated) {
    const redirectPath = `${location.pathname}${location.search}`;
    const loginTarget =
      redirectPath && redirectPath !== "/"
        ? `/login?redirect=${encodeURIComponent(redirectPath)}`
        : "/login";
    return <Navigate to={loginTarget} replace />;
  }

  return <Outlet />;
}

function PublicOnlyRoute() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <PageLoader />;
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}

export function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        {/* Auth Routes (redirect to dashboard if already logged in) */}
        <Route element={<PublicOnlyRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
        </Route>

        {/* Protected Dashboard Shell with Layout */}
        <Route element={<ProtectedRoute />}>
          <Route element={<DashboardLayout />}>
          <Route path="/" element={<DashboardOverviewPage />} />
          <Route path="/products" element={<ProductsPage />} />
          <Route path="/listings" element={<ListingsPage />} />
          <Route path="/listings/sellers" element={<LivestockSellersPage />} />
          <Route path="/listings/supplies-sellers" element={<SuppliesSellersPage />} />
          <Route path="/listings/categories" element={<ListingCategoriesPage />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/auctions" element={<AuctionsPage />} />
          <Route path="/users" element={<UsersPage />} />
          <Route path="/user-accounts" element={<UserAccountsPage />} />
          <Route path="/accounts" element={<AccountsPage />} />
          <Route path="/invoices" element={<InvoicesPage />} />
          <Route path="/accounting" element={<AccountingPage />} />
          <Route path="/finance" element={<FinancePage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/orders/reviews" element={<OrdersReviewsPage />} />
          <Route path="/reviews" element={<ReviewsPage />} />
          <Route path="/tickets" element={<TicketsPage />} />
          <Route path="/violations" element={<ViolationsPage />} />
          <Route path="/ads" element={<AdsPage />} />
          <Route path="/advertisements" element={<AdvertisementsPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          </Route>
        </Route>

        {/* Catch-all redirect to Dashboard (ProtectedRoute handles unauthenticated redirect to /login) */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

export default App;
