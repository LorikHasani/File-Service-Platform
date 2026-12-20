import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useAuthStore } from '@/stores/authStore';
import { Spinner } from '@/components/ui';
import seoRoutes from './seo-routes.json';

// Client Pages
const LoginPage = lazy(() => import('@/pages/Login').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('@/pages/Register').then((m) => ({ default: m.RegisterPage })));
const ForgotPasswordPage = lazy(() => import('@/pages/ForgotPassword').then((m) => ({ default: m.ForgotPasswordPage })));
const ResetPasswordPage = lazy(() => import('@/pages/ResetPassword').then((m) => ({ default: m.ResetPasswordPage })));
const DashboardPage = lazy(() => import('@/pages/Dashboard').then((m) => ({ default: m.DashboardPage })));
const NewJobPage = lazy(() => import('@/pages/NewJob').then((m) => ({ default: m.NewJobPage })));
const JobsListPage = lazy(() => import('@/pages/JobsList').then((m) => ({ default: m.JobsListPage })));
const JobDetailPage = lazy(() => import('@/pages/JobDetail').then((m) => ({ default: m.JobDetailPage })));
const CreditsPage = lazy(() => import('@/pages/Credits').then((m) => ({ default: m.CreditsPage })));
const InvoicesPage = lazy(() => import('@/pages/Invoices').then((m) => ({ default: m.InvoicesPage })));
const PerformanceCalculatorPage = lazy(() => import('@/pages/PerformanceCalculator').then((m) => ({ default: m.PerformanceCalculatorPage })));
import { LandingPage } from '@/pages/Landing';
const KwToHpPage = lazy(() => import('@/pages/KwToHp').then((m) => ({ default: m.KwToHpPage })));
const FaultCodesPage = lazy(() => import('@/pages/FaultCodes').then((m) => ({ default: m.FaultCodesPage })));
const PricesPage = lazy(() => import('@/pages/Prices').then((m) => ({ default: m.PricesPage })));
const TermsPage = lazy(() => import('@/pages/legal/Terms').then((m) => ({ default: m.TermsPage })));
const PrivacyPage = lazy(() => import('@/pages/legal/Privacy').then((m) => ({ default: m.PrivacyPage })));
const RefundPolicyPage = lazy(() => import('@/pages/legal/RefundPolicy').then((m) => ({ default: m.RefundPolicyPage })));

// Client Pages (continued)
const ProfilePage = lazy(() => import('@/pages/Profile').then((m) => ({ default: m.ProfilePage })));
const TicketsPage = lazy(() => import('@/pages/Tickets').then((m) => ({ default: m.TicketsPage })));
const TicketDetailPage = lazy(() => import('@/pages/TicketDetail').then((m) => ({ default: m.TicketDetailPage })));

// Admin Pages
const AdminDashboardPage = lazy(() => import('@/pages/admin/AdminDashboard').then((m) => ({ default: m.AdminDashboardPage })));
const AdminJobsPage = lazy(() => import('@/pages/admin/AdminJobs').then((m) => ({ default: m.AdminJobsPage })));
const AdminJobDetailPage = lazy(() => import('@/pages/admin/AdminJobDetail').then((m) => ({ default: m.AdminJobDetailPage })));
const AdminUsersPage = lazy(() => import('@/pages/admin/AdminUsers').then((m) => ({ default: m.AdminUsersPage })));
const AdminUserDetailPage = lazy(() => import('@/pages/admin/AdminUserDetail').then((m) => ({ default: m.AdminUserDetailPage })));
const AdminStatsPage = lazy(() => import('@/pages/admin/AdminStats').then((m) => ({ default: m.AdminStatsPage })));
const AdminServicesPage = lazy(() => import('@/pages/admin/AdminServices').then((m) => ({ default: m.AdminServicesPage })));
const AdminTicketsPage = lazy(() => import('@/pages/admin/AdminTickets').then((m) => ({ default: m.AdminTicketsPage })));
const AdminTicketDetailPage = lazy(() => import('@/pages/admin/AdminTicketDetail').then((m) => ({ default: m.AdminTicketDetailPage })));
const AdminEmailsPage = lazy(() => import('@/pages/admin/AdminEmails').then((m) => ({ default: m.AdminEmailsPage })));
const AdminNewsPage = lazy(() => import('@/pages/admin/AdminNews').then((m) => ({ default: m.AdminNewsPage })));
const AdminBannersPage = lazy(() => import('@/pages/admin/AdminBanners').then((m) => ({ default: m.AdminBannersPage })));
const AdminSchedulePage = lazy(() => import('@/pages/admin/AdminSchedule').then((m) => ({ default: m.AdminSchedulePage })));
const AdminPackagesPage = lazy(() => import('@/pages/admin/AdminPackages').then((m) => ({ default: m.AdminPackagesPage })));
const AdminTransactionsPage = lazy(() => import('@/pages/admin/AdminTransactions').then((m) => ({ default: m.AdminTransactionsPage })));
const AdminAuditLogPage = lazy(() => import('@/pages/admin/AdminAuditLog').then((m) => ({ default: m.AdminAuditLogPage })));

// Protected Route
// CRITICAL: Use boolean selectors (!!user, not user) so this component
// only re-renders when auth STATUS changes (logged in → logged out),
// NOT when the user object reference changes (which happens on every
// token refresh). Re-rendering ProtectedRoute re-renders Outlet which
// can cause child components to lose state or cancel in-flight fetches.
//
// GRACE PERIOD: When the user was previously authenticated, don't
// redirect immediately on auth drop. Supabase Realtime WebSocket
// reconnection, token refresh, and background tab recovery can all
// cause transient SIGNED_OUT events. Redirecting unmounts pages,
// destroying all React state and refs — the root cause of the
// "blank page / loading forever" bug on tab switch. Instead, keep
// rendering the current page for up to 5 s. If auth recovers
// (which it almost always does), the user never notices.
// Genuine sign-outs use window.location (hard nav) so they bypass
// this entirely.
const ProtectedRoute: React.FC<{ adminOnly?: boolean; clientOnly?: boolean }> = ({
  adminOnly = false,
  clientOnly = false,
}) => {
  const { pathname } = useLocation();
  const isAuthenticated = useAuthStore((s) => !!s.user);
  const isAdmin = useAuthStore((s) => s.isAdmin);
  const isLoading = useAuthStore((s) => s.isLoading);
  const wasAuthenticated = useRef(false);
  const [graceExpired, setGraceExpired] = useState(false);

  // Track that user has been authenticated at least once
  useEffect(() => {
    if (isAuthenticated) {
      wasAuthenticated.current = true;
      setGraceExpired(false);
    }
  }, [isAuthenticated]);

  // Grace period: when auth drops after being authenticated,
  // wait 5 s before redirecting to login
  useEffect(() => {
    if (!isAuthenticated && wasAuthenticated.current && !graceExpired) {
      const timer = setTimeout(() => setGraceExpired(true), 5000);
      return () => clearTimeout(timer);
    }
  }, [isAuthenticated, graceExpired]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-zinc-950">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!isAuthenticated) {
    // User was previously authenticated — keep showing the page
    // during the grace period so components don't unmount
    if (wasAuthenticated.current && !graceExpired) {
      return <Outlet />;
    }
    return <Navigate to="/login" replace />;
  }

  if (adminOnly && !isAdmin) return <Navigate to="/dashboard" replace />;
  if (clientOnly && isAdmin) return <Navigate to={adminPathFor(pathname)} replace />;

  return <Outlet />;
};

// Where an admin lands when they open a client-only URL: the matching admin
// page for jobs and tickets, the admin dashboard for everything else.
function adminPathFor(pathname: string): string {
  const detail = pathname.match(/^\/(jobs|tickets)\/([^/]+)$/);
  if (detail && detail[2] !== 'new') return `/admin/${detail[1]}/${detail[2]}`;
  if (pathname === '/jobs' || pathname === '/tickets') return `/admin${pathname}`;
  return '/admin';
}

// Public Route
const PublicRoute: React.FC = () => {
  const isAuthenticated = useAuthStore((s) => !!s.user);
  const isAdmin = useAuthStore((s) => s.isAdmin);
  const isLoading = useAuthStore((s) => s.isLoading);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-zinc-950">
        <Spinner size="lg" />
      </div>
    );
  }

  if (isAuthenticated) return <Navigate to={isAdmin ? '/admin' : '/dashboard'} replace />;

  return <Outlet />;
};

// ---------------------------------------------------------------------------
// Per-route SEO for the public pages. src/seo-routes.json is the one source:
// scripts/prerender-seo.mjs writes the same tags into a static HTML file per
// page at build time (so crawlers and link previews see them without running
// JS), and this keeps them right during client-side navigation. Every other
// path (the app behind login, and unknown URLs that fall through to the
// landing page) is marked noindex so it can't show up as a duplicate.
// ---------------------------------------------------------------------------
const SITE_URL = seoRoutes.siteUrl;
const SEO_BY_PATH: Record<string, { title: string; description: string }> = seoRoutes.pages;
const DEFAULT_SEO = SEO_BY_PATH['/'];

function setMeta(selector: string, attr: string, value: string) {
  document.querySelector(selector)?.setAttribute(attr, value);
}

const RouteSEO: React.FC = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    const meta = SEO_BY_PATH[pathname];
    const url = pathname === '/' ? `${SITE_URL}/` : `${SITE_URL}${pathname}`;

    document.title = meta?.title || 'ChipTuneFiles — File Portal';
    setMeta('meta[name="robots"]', 'content', meta
      ? 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
      : 'noindex, follow');

    const { title, description } = meta || DEFAULT_SEO;
    setMeta('meta[name="description"]', 'content', description);
    setMeta('link[rel="canonical"]', 'href', meta ? url : `${SITE_URL}/`);
    setMeta('meta[property="og:url"]', 'content', meta ? url : `${SITE_URL}/`);
    setMeta('meta[property="og:title"]', 'content', title);
    setMeta('meta[property="og:description"]', 'content', description);
    setMeta('meta[name="twitter:title"]', 'content', title);
    setMeta('meta[name="twitter:description"]', 'content', description);
  }, [pathname]);

  return null;
};

// Shown while a page's code is downloaded (every page but the landing page is
// split into its own chunk, so visitors don't download the whole app).
const PageLoader: React.FC = () => (
  <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-zinc-950">
    <Spinner size="lg" />
  </div>
);

// Placeholder for pages not yet built
const Placeholder: React.FC<{ title: string }> = ({ title }) => (
  <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-zinc-950">
    <div className="text-center">
      <h1 className="text-2xl font-bold mb-2">{title}</h1>
      <p className="text-zinc-500">Coming soon</p>
    </div>
  </div>
);

const App: React.FC = () => {
  const initialize = useAuthStore((s) => s.initialize);

  useEffect(() => {
    initialize();
    
    // Dark mode from localStorage
    const theme = localStorage.getItem('theme');
    if (theme === 'dark' || (!theme && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      document.documentElement.classList.add('dark');
    }
  }, [initialize]);

  return (
    <BrowserRouter>
      <RouteSEO />
      <Suspense fallback={<PageLoader />}>
      <Routes>
        {/* Landing Page — always accessible */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/refund-policy" element={<RefundPolicyPage />} />

        {/* Public Routes */}
        <Route element={<PublicRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        </Route>

        {/* Reset password — must stay outside PublicRoute: the email link
            signs the user in, and PublicRoute would redirect them away
            before they could set the new password. */}
        <Route path="/reset-password" element={<ResetPasswordPage />} />

        {/* Client Routes */}
        <Route element={<ProtectedRoute clientOnly />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/jobs" element={<JobsListPage />} />
          <Route path="/jobs/new" element={<NewJobPage />} />
          <Route path="/tcu/new" element={<Navigate to="/jobs/new" replace />} />
          <Route path="/jobs/:id" element={<JobDetailPage />} />
          <Route path="/calculator" element={<PerformanceCalculatorPage />} />
          <Route path="/credits" element={<CreditsPage />} />
          <Route path="/invoices" element={<InvoicesPage />} />
          <Route path="/prices" element={<PricesPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/tickets" element={<TicketsPage />} />
          <Route path="/tickets/:id" element={<TicketDetailPage />} />
        </Route>

        {/* Tools for clients and admins */}
        <Route element={<ProtectedRoute />}>
          <Route path="/kw-to-hp" element={<KwToHpPage />} />
          <Route path="/fault-codes" element={<FaultCodesPage />} />
        </Route>

        {/* Admin Routes */}
        <Route element={<ProtectedRoute adminOnly />}>
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="/admin/jobs" element={<AdminJobsPage />} />
          <Route path="/admin/jobs/:id" element={<AdminJobDetailPage />} />
          <Route path="/admin/users" element={<AdminUsersPage />} />
          <Route path="/admin/users/:id" element={<AdminUserDetailPage />} />
          <Route path="/admin/stats" element={<AdminStatsPage />} />
          <Route path="/admin/services" element={<AdminServicesPage />} />
          <Route path="/admin/tickets" element={<AdminTicketsPage />} />
          <Route path="/admin/tickets/:id" element={<AdminTicketDetailPage />} />
          <Route path="/admin/emails" element={<AdminEmailsPage />} />
          <Route path="/admin/news" element={<AdminNewsPage />} />
          <Route path="/admin/banners" element={<AdminBannersPage />} />
          <Route path="/admin/schedule" element={<AdminSchedulePage />} />
          <Route path="/admin/packages" element={<AdminPackagesPage />} />
          <Route path="/admin/transactions" element={<AdminTransactionsPage />} />
          <Route path="/admin/audit-log" element={<AdminAuditLogPage />} />
        </Route>

        {/* Catch-all */}
        <Route path="*" element={<LandingPage />} />
      </Routes>
      </Suspense>

      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: { background: '#18181b', color: '#fff', borderRadius: '8px' },
        }}
      />
    </BrowserRouter>
  );
};

export default App;
