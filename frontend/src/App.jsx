import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import TempHeader from './components/layout/TempHeader';
import Licenses from './pages/Licenses';
import About from './pages/About';
import Policies from './pages/Policies';
import Auth from './pages/Auth';
import Track from './pages/Track';
import Blog from './pages/Blog';
import BlogDetail from './pages/BlogDetail';
import NotFound from './pages/NotFound';
import Prices from './pages/Prices';
import Calculator from './pages/Calculator';
import FloatingCalculator from './components/ui/FloatingCalculator';
import Shop from './pages/Shop';
import Product from './pages/Product';
import AccountLayout from './components/layout/AccountLayout';
import Profile from './pages/account/Profile';
import Wishlist from './pages/account/Wishlist';
import Dashboard from './pages/account/Dashboard';
import Orders from './pages/account/orders';
import OrderDetail from './pages/account/OrderDetail';
import Support from './pages/account/Support';
import TicketDetail from './pages/account/TicketDetail';
import Addresses from './pages/account/Addresses';
import Reviews from './pages/account/Reviews';
import Referral from './pages/account/Referral';
import GoldFund from './pages/account/GoldFund';
import GiftCard from './pages/account/GiftCard';
import GiftCardView from './pages/GiftCardView';
import { useAuth } from './contexts/AuthContext';
import { CartProvider } from './contexts/CartContext';
import { WishlistProvider } from './contexts/WishlistContext';
import { LazyMotion, domAnimation } from 'framer-motion';

function Layout() {
  return (
    <LazyMotion features={domAnimation}>
      <div className="min-h-[100dvh] flex flex-col bg-[#FAFAF8]">
        <TempHeader />
        <main className="flex-1"><Outlet /></main>
        <FloatingCalculator />
      </div>
    </LazyMotion>
  );
}

export default function App() {
  const { user } = useAuth();
  return (
    <CartProvider>
      <WishlistProvider>
        <Routes>
          <Route path="/login" element={user ? <Navigate to="/" /> : <Auth />} />
          <Route path="/register" element={user ? <Navigate to="/" /> : <Auth />} />
          <Route path="/gift/:code" element={<GiftCardView />} />
          <Route element={<Layout />}>
            <Route path="/" element={<div className="min-h-screen flex items-center justify-center text-2xl text-gray-500">صفحه اصلی (به زودی)</div>} />
            <Route path="/licenses" element={<Licenses />} />
            <Route path="/about" element={<About />} />
            <Route path="/policies" element={<Policies />} />
            <Route path="/track" element={<Track />} />
            <Route path="/blog" element={<Blog />} />
            <Route path="/blog/:slug" element={<BlogDetail />} />
            <Route path="/prices" element={<Prices />} />
            <Route path="/calculator" element={<Calculator />} />
            <Route path="/shop" element={<Shop />} />
            <Route path="/product/:slug" element={<Product />} />

            {/* پنل کاربری */}
            <Route
              path="/account"
              element={user ? <AccountLayout /> : <Navigate to="/login" />}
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
      </WishlistProvider>
    </CartProvider>
  );
}