import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import TempHeader from './components/layout/TempHeader';
import { useAuth } from './contexts/AuthContext';
import { useLocation } from 'react-router-dom';

// Load the animation runtime only on routes that actually use motion components.
const MotionBoundary = lazy(() => import('./components/ui/MotionBoundary'));
const CommerceProviders = lazy(() => import('./components/CommerceProviders'));

// --- Lazy pages ---
const FloatingCalculator = lazy(() => import('./components/ui/FloatingCalculator'));
const Licenses = lazy(() => import('./pages/Licenses'));
const About = lazy(() => import('./pages/About'));
const Policies = lazy(() => import('./pages/Policies'));
const Auth = lazy(() => import('./pages/Auth'));
const Track = lazy(() => import('./pages/Track'));
const Blog = lazy(() => import('./pages/Blog'));
const BlogDetail = lazy(() => import('./pages/BlogDetail'));
const NotFound = lazy(() => import('./pages/NotFound'));
const Prices = lazy(() => import('./pages/Prices'));
const Calculator = lazy(() => import('./pages/Calculator'));
const Shop = lazy(() => import('./pages/Shop'));
const Product = lazy(() => import('./pages/Product'));
const AccountLayout = lazy(() => import('./components/layout/AccountLayout'));
const Profile = lazy(() => import('./pages/account/Profile'));
const Wishlist = lazy(() => import('./pages/account/Wishlist'));
const Dashboard = lazy(() => import('./pages/account/Dashboard'));
const Orders = lazy(() => import('./pages/account/orders'));
const OrderDetail = lazy(() => import('./pages/account/OrderDetail'));
const Support = lazy(() => import('./pages/account/support'));
const TicketDetail = lazy(() => import('./pages/account/TicketDetail'));
const Addresses = lazy(() => import('./pages/account/Addresses'));
const Reviews = lazy(() => import('./pages/account/Reviews'));
const Referral = lazy(() => import('./pages/account/Referral'));
const GoldFund = lazy(() => import('./pages/account/GoldFund'));
const GiftCard = lazy(() => import('./pages/account/GiftCard'));
const GiftCardView = lazy(() => import('./pages/GiftCardView'));

function PageLoader() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="w-8 h-8 border-4 border-[#C9A961] border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

function MotionRoute({ children }) {
  return <MotionBoundary>{children}</MotionBoundary>;
}

function Layout() {
  const { pathname } = useLocation();
  const showCalc =
    pathname.startsWith('/shop') ||
    pathname.startsWith('/product') ||
    pathname.startsWith('/calculator') ||
    pathname.startsWith('/prices');

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#FAFAF8]">
      <TempHeader />
      <main className="flex-1">
        <Suspense fallback={<PageLoader />}>
          <Outlet />
        </Suspense>
      </main>
      {showCalc && (
        <Suspense fallback={null}>
          <MotionBoundary>
            <FloatingCalculator />
          </MotionBoundary>
        </Suspense>
      )}
    </div>
  );
}

export default function App() {
  const { user, loading } = useAuth();
  const authPage = loading
    ? <PageLoader />
    : user
      ? <Navigate to="/" replace />
      : <Auth />;

  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/login" element={authPage} />
        <Route path="/register" element={authPage} />
        <Route path="/gift/:code" element={<GiftCardView />} />
        <Route element={<Layout />}>
          <Route path="/" element={<div className="min-h-screen flex items-center justify-center text-2xl text-gray-500">صفحه اصلی (به زودی)</div>} />
          <Route path="/licenses" element={<Licenses />} />
          <Route path="/about" element={<About />} />
          <Route path="/policies" element={<MotionRoute><Policies /></MotionRoute>} />
          <Route path="/track" element={<Track />} />
          <Route path="/blog" element={<Blog />} />
          <Route path="/blog/:slug" element={<BlogDetail />} />
          <Route path="/prices" element={<MotionRoute><Prices /></MotionRoute>} />
          <Route path="/calculator" element={<MotionRoute><Calculator /></MotionRoute>} />
          <Route path="/shop" element={<CommerceProviders><MotionRoute><Shop /></MotionRoute></CommerceProviders>} />
          <Route path="/product/:slug" element={<CommerceProviders><MotionRoute><Product /></MotionRoute></CommerceProviders>} />

          <Route
            path="/account"
            element={
              loading
                ? <PageLoader />
                : user
                  ? <CommerceProviders><MotionRoute><AccountLayout /></MotionRoute></CommerceProviders>
                  : <Navigate to="/login" replace />
            }
          >
            <Route index element={<Dashboard />} />
            <Route path="wishlist" element={<Wishlist />} />
            <Route path="profile" element={<Profile />} />
            <Route path="orders" element={<Orders />} />
            <Route path="orders/:id" element={<OrderDetail />} />
            <Route path="support" element={<Support />} />
            <Route path="support/:id" element={<TicketDetail />} />
            <Route path="addresses" element={<Addresses />} />
            <Route path="reviews" element={<Reviews />} />
            <Route path="referral" element={<Referral />} />
            <Route path="gold-fund" element={<GoldFund />} />
            <Route path="gift-cards" element={<GiftCard />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}
