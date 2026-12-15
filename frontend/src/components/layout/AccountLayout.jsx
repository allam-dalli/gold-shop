import { useState, Suspense } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  LayoutDashboard, Package, Heart, User, MessageCircle,
  LogOut, ChevronLeft, MapPin, Star, Menu, X, Loader2 , Gift , Landmark
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { m, AnimatePresence } from 'framer-motion';

const menuItems = [
  { to: '/account', icon: LayoutDashboard, label: 'داشبورد', end: true },
  { to: '/account/orders', icon: Package, label: 'سفارش‌ها'},
  { to: '/account/wishlist', icon: Heart, label: 'علاقه‌مندی‌ها' },
  { to: '/account/gold-fund', icon: Landmark, label: 'صندوق طلا' },
  { to: '/account/profile', icon: User, label: 'پروفایل'},
  { to: '/account/addresses', icon: MapPin, label: 'آدرس‌ها', },
  { to: '/account/gift-cards', icon: Gift, label: 'کارت هدیه' },
  { to: '/account/referral', icon: Gift, label: 'دعوت دوستان' },
  { to: '/account/reviews', icon: Star, label: 'دیدگاه‌ها',  },
  { to: '/account/support', icon: MessageCircle, label: 'پشتیبانی', },
];

export default function AccountLayout() {
  const { user, logout } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  
  const userName = user?.full_name || user?.name || user?.phone || 'کاربر';
  const userPhone = user?.phone || user?.mobile || '';

  const handleLogout = () => {
    logout?.();
    setIsMenuOpen(false);
  };

  // کامپوننت لیست منو (مشترک بین دسکتاپ و موبایل)
  const MenuList = ({ onClickItem }) => (
    <div className="flex flex-col w-full">
      {menuItems.map((item) => {
        const Icon = item.icon;
        if (item.soon) {
          return (
            <div key={item.to} className="flex items-center justify-between px-5 py-4 text-sm font-medium border-b border-gray-100 last:border-0 text-gray-400 cursor-not-allowed">
              <div className="flex items-center gap-3">
                <Icon size={18} className="text-gray-300" />
                <span>{item.label}</span>
              </div>
              <span className="text-[10px] bg-gray-100 text-gray-400 px-2 py-0.5 rounded">به زودی</span>
            </div>
          );
        }
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onClickItem}
            className={({ isActive }) =>
              `flex items-center justify-between px-5 py-4 text-sm font-medium border-b border-gray-100 last:border-0 transition-colors ${
                isActive ? 'bg-[#1E3A5F] text-white' : 'text-gray-700 hover:bg-gray-50'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <div className="flex items-center gap-3">
                  <Icon size={18} className={isActive ? 'text-[#C9A961]' : 'text-gray-400'} />
                  <span>{item.label}</span>
                </div>
                <ChevronLeft size={16} className={isActive ? 'text-white' : 'text-gray-300'} />
              </>
            )}
          </NavLink>
        );
      })}
      <button onClick={handleLogout} className="w-full flex items-center justify-between px-5 py-4 text-sm font-medium text-red-500 hover:bg-red-50 transition-colors">
        <div className="flex items-center gap-3">
          <LogOut size={18} />
          <span>خروج از حساب</span>
        </div>
      </button>
    </div>
  );

  return (
    <div className="bg-[#FAFAF8] min-h-screen pb-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-6">
        
        {/* بنر خوش‌آمدگویی فشرده و شیک */}
        <m.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl border border-gray-200 p-4 mb-6 shadow-sm flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#C9A961]/10 flex items-center justify-center shrink-0">
              <User size={20} className="text-[#C9A961]" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm lg:text-base font-bold text-[#1E3A5F] truncate">
                سلام، {userName} 👋
              </h1>
              {userPhone && <p className="text-[10px] lg:text-xs text-gray-500 truncate" dir="ltr">{userPhone}</p>}
            </div>
          </div>
          
          {/* دکمه باز کردن منو (فقط موبایل) */}
          <button
            onClick={() => setIsMenuOpen(true)}
            className="lg:hidden flex items-center gap-2 px-4 py-2 bg-[#1E3A5F] text-white rounded-xl text-sm font-bold shadow-md hover:bg-[#152A45] transition-colors"
          >
            <Menu size={16} />
            منو
          </button>
        </m.div>

        <div className="grid lg:grid-cols-[260px_1fr] gap-6 items-start">
          
          {/* سایدبار دسکتاپ (سمت راست) */}
          <aside className="hidden lg:block w-full bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm sticky top-24">
            <MenuList />
          </aside>

          {/* محتوای اصلی (سمت چپ) */}
          <main className="min-w-0">
            {/* 👇 Suspense باعث می‌شود هنگام جابه‌جایی بین صفحات پنل، فقط محتوا لود شود و کل صفحه پرش نکند */}
            <Suspense fallback={
              <div className="h-64 flex items-center justify-center bg-white rounded-3xl border border-gray-200">
                <Loader2 className="w-8 h-8 text-[#C9A961] animate-spin" />
              </div>
            }>
              <Outlet />
            </Suspense>
          </main>

        </div>
      </div>

      {/* کشوی موبایل (شیشه‌ای، مثل ماشین‌حساب) */}
      <AnimatePresence>
        {isMenuOpen && (
          <>
            {/* بک‌دراپ */}
            <m.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMenuOpen(false)}
              className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50 lg:hidden"
            />
            {/* کشو */}
            <m.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="fixed top-0 right-0 bottom-0 w-[85%] max-w-sm z-50 flex flex-col lg:hidden rounded-l-3xl overflow-hidden border-l border-white/50"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.4)',
                backdropFilter: 'blur(30px) saturate(180%)',
                WebkitBackdropFilter: 'blur(30px) saturate(180%)',
                boxShadow: '-20px 0 60px rgba(30, 58, 95, 0.15), inset 1px 0 0 rgba(255, 255, 255, 0.6)',
              }}
            >
              <div className="flex items-center justify-between p-5 border-b border-white/30" style={{ backgroundColor: 'rgba(255, 255, 255, 0.1)' }}>
                <h2 className="font-bold text-[#1E3A5F]">منوی حساب کاربری</h2>
                <button onClick={() => setIsMenuOpen(false)} className="w-10 h-10 rounded-full bg-white/40 hover:bg-white/70 flex items-center justify-center text-[#1E3A5F] border border-white/30">
                  <X size={18} />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto custom-scrollbar pt-2">
                <div className="bg-white/60 rounded-2xl mx-2 overflow-hidden shadow-sm">
                  <MenuList onClickItem={() => setIsMenuOpen(false)} />
                </div>
              </div>
            </m.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}