import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { 
  Package, Heart, MessageCircle, Bell, 
  ChevronLeft, UserCheck, Sparkles, TrendingUp, Landmark 
} from 'lucide-react';
import { m } from 'framer-motion';
import api from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { useWishlist } from '../../contexts/WishlistContext';
import PriceAlertsDrawer from '../../components/account/PriceAlertsDrawer';

const formatPrice = (num) => {
  if (!num || isNaN(num)) return '۰';
  return Math.round(Number(num)).toLocaleString('fa-IR');
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1 } }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 24 } }
};

export default function Dashboard() {
  const { user } = useAuth();
  const { ids } = useWishlist();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [priceAlertsCount, setPriceAlertsCount] = useState(0);

  // 👇 استیت جدید برای باز و بسته کردن کشوی هشدار قیمت
  const [isPriceAlertsOpen, setIsPriceAlertsOpen] = useState(false);

  // تابع شمارش هشدارها (با useCallback تا در listenerها پایدار باشد)
  const countAlerts = useCallback(() => {
    if (user) {
      api.get('/accounts/price-alerts/')
        .then(res => setPriceAlertsCount(res.data.length))
        .catch(() => setPriceAlertsCount(0));
    } else {
      let count = 0;
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('price_alert_')) count++;
      }
      setPriceAlertsCount(count);
    }
  }, [user]);

  // ۱. شمارش هشدارها + شنونده‌ها
  useEffect(() => {
    countAlerts();

    window.addEventListener('storage', countAlerts);
    window.addEventListener('focus', countAlerts);
    window.addEventListener('priceAlertsUpdated', countAlerts);

    return () => {
      window.removeEventListener('storage', countAlerts);
      window.removeEventListener('focus', countAlerts);
      window.removeEventListener('priceAlertsUpdated', countAlerts);
    };
  }, [countAlerts]);

  // ۲. دریافت داده‌های داشبورد از بک‌اند
  useEffect(() => {
    let cancelled = false;
    const fetchDashboard = async () => {
      try {
        const res = await api.get('/accounts/dashboard/');
        if (!cancelled) setData(res.data);
      } catch (err) {
        console.error('خطا در دریافت داشبورد', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchDashboard();

    return () => { cancelled = true; };
  }, []);

  const userName = user?.full_name || user?.name || 'کاربر';
  const profileCompletion = data?.profile_completion ?? 0;

  if (loading) return <DashboardSkeleton />;

  // آمار
  const stats = [
    { 
      title: 'کل سفارش‌ها', 
      value: data?.stats?.orders ?? 0, 
      icon: Package, 
      textColor: 'text-blue-500',
      bgColor: 'bg-blue-50',
      link: '/account/orders' 
    },
    { 
      title: 'علاقه‌مندی‌ها', 
      value: ids?.length ?? 0,
      icon: Heart, 
      textColor: 'text-red-500',
      bgColor: 'bg-red-50',
      link: '/account/wishlist' 
    },
    {
      title: 'موجودی صندوق طلا',
      value: (data?.stats?.gold_fund_grams || 0).toFixed(3),
      icon: Landmark,
      textColor: 'text-amber-600',
      bgColor: 'bg-amber-50',
      link: '/account/gold-fund' 
    },
    { 
      title: 'هشدارهای قیمت', 
      value: priceAlertsCount,
      icon: Bell, 
      textColor: 'text-purple-500',
      bgColor: 'bg-purple-50',
      onClick: () => setIsPriceAlertsOpen(true),
    },
  ];

  return (
    <m.div 
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* هدر خوش‌آمدگویی */}
      <m.div variants={itemVariants} className="bg-gradient-to-l from-[#1E3A5F] to-[#2A4D7A] rounded-3xl p-6 md:p-8 text-white relative overflow-hidden shadow-lg">
        <div className="absolute top-0 left-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 -translate-x-1/2 blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl md:text-2xl font-bold mb-2 flex items-center gap-2">
              سلام، {userName} <Sparkles size={20} className="text-[#C9A961]" />
            </h1>
            <p className="text-sm text-gray-300">
              به داشبورد شخصی خود خوش آمدید. امروز چه خبر؟
            </p>
          </div>
          <Link 
            to="/shop" 
            className="inline-flex items-center justify-center gap-2 bg-[#C9A961] hover:bg-[#E5C158] text-[#1E3A5F] px-6 py-3 rounded-xl font-bold transition-all shadow-md shrink-0"
          >
            <TrendingUp size={18} />
            شروع خرید جدید
          </Link>
        </div>
      </m.div>

      {/* کارت‌های خلاصه */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        {stats.map((stat, i) => {
          const Icon = stat.icon;
          
          const cardContent = (
            <>
              <div className="flex items-center justify-between mb-3">
                <div className={`w-10 h-10 rounded-xl ${stat.bgColor} flex items-center justify-center`}>
                  <Icon size={20} className={stat.textColor} />
                </div>
                <ChevronLeft size={16} className="text-gray-300 group-hover:text-[#C9A961] transition-colors" />
              </div>
              <p className="text-2xl md:text-3xl font-bold text-[#1E3A5F] mb-1" dir="ltr">
                {Number(stat.value).toLocaleString('fa-IR')}
              </p>
              <p className="text-xs md:text-sm text-gray-500 font-medium">{stat.title}</p>
            </>
          );

          const cardClass = "block w-full text-right bg-white rounded-2xl border border-gray-200 p-4 md:p-5 hover:shadow-lg transition-all hover:-translate-y-1 group";

          return (
            <m.div key={i} variants={itemVariants}>
              {stat.onClick ? (
                <button onClick={stat.onClick} className={cardClass}>
                  {cardContent}
                </button>
              ) : (
                <Link to={stat.link} className={cardClass}>
                  {cardContent}
                </Link>
              )}
            </m.div>
          );
        })}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* آخرین سفارش‌ها */}
        <m.div variants={itemVariants} className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-3xl border border-gray-200 p-5 md:p-6 shadow-sm">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-bold text-[#1E3A5F] flex items-center gap-2">
                <Package size={18} className="text-[#C9A961]" />
                آخرین سفارش‌ها
              </h2>
              <Link to="/account/orders" className="text-xs text-[#1E3A5F] hover:text-[#C9A961] font-medium transition-colors">
                مشاهده همه
              </Link>
            </div>

            {data?.recent_orders?.length > 0 ? (
              <div className="space-y-3 max-h-[320px] overflow-y-auto custom-scrollbar pr-2">
                {data.recent_orders.map((order) => (
                  <div key={order.id} className="flex items-center justify-between p-3 md:p-4 bg-gray-50 rounded-2xl border border-gray-100">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center shadow-sm">
                        <Package size={18} className="text-gray-400" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-[#1E3A5F]">سفارش #{order.id}</p>
                        <p className="text-[10px] text-gray-500">{order.date}</p>
                      </div>
                    </div>
                    <div className="text-left">
                      <p className="text-sm font-bold text-[#1E3A5F]" dir="ltr">{formatPrice(order.total)} تومان</p>
                      <span className="text-[10px] px-2 py-0.5 bg-[#C9A961]/10 text-[#C9A961] rounded-md font-bold inline-block mt-1">
                        {order.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-10">
                <Package size={40} className="mx-auto text-gray-200 mb-3" />
                <p className="text-sm text-gray-500">هنوز سفارشی ثبت نکرده‌اید.</p>
              </div>
            )}
          </div>
        </m.div>

        {/* ستون اعلان‌ها و پروفایل */}
        <m.div variants={itemVariants} className="space-y-6">
          
          {/* اعلان‌ها */}
          <div className="bg-white rounded-3xl border border-gray-200 p-5 shadow-sm">
            <h2 className="font-bold text-[#1E3A5F] flex items-center gap-2 mb-4">
              <Bell size={18} className="text-[#C9A961]" />
              اعلان‌ها
            </h2>
            <div className="space-y-3">
              {data?.notifications?.length > 0 ? data.notifications.map((n) => (
                <div key={n.id} className="p-3 bg-blue-50/50 rounded-xl border border-blue-100 relative">
                  {!n.is_read && <span className="absolute top-3 left-3 w-2 h-2 bg-blue-500 rounded-full" />}
                  <p className="text-sm font-bold text-[#1E3A5F] mb-1">{n.title}</p>
                  <p className="text-xs text-gray-600 leading-relaxed">{n.message}</p>
                  <p className="text-[10px] text-gray-400 mt-2">{n.date}</p>
                </div>
              )) : (
                <p className="text-sm text-gray-500 text-center py-4">اعلان جدیدی ندارید.</p>
              )}
            </div>
          </div>

          {/* وضعیت پروفایل */}
          <div className="bg-gradient-to-br from-white to-gray-50 rounded-3xl border border-gray-200 p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <UserCheck size={18} className="text-green-500" />
              <h2 className="font-bold text-[#1E3A5F]">وضعیت پروفایل</h2>
            </div>
            <p className="text-xs text-gray-500 mb-3">با تکمیل پروفایل خود، خرید سریع‌تر و امن‌تری داشته باشید.</p>
            <div className="w-full bg-gray-200 rounded-full h-2 mb-3">
              <div 
                className="bg-[#C9A961] h-2 rounded-full transition-all duration-500" 
                style={{ width: `${profileCompletion}%` }} 
              />
            </div>
            <div className="flex justify-between text-xs font-bold text-[#1E3A5F]">
              <span>{profileCompletion.toLocaleString('fa-IR')}٪ تکمیل شده</span>
              <Link to="/account/profile" className="text-[#C9A961] hover:underline">تکمیل</Link>
            </div>
          </div>
        </m.div>
      </div>

      {/* کامپوننت کشوی هشدارهای قیمت */}
      <PriceAlertsDrawer 
        isOpen={isPriceAlertsOpen} 
        onClose={() => setIsPriceAlertsOpen(false)} 
      />

    </m.div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-40 bg-gray-200 rounded-3xl" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => <div key={i} className="h-32 bg-gray-200 rounded-2xl" />)}
      </div>
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 h-80 bg-gray-200 rounded-3xl" />
        <div className="h-80 bg-gray-200 rounded-3xl" />
      </div>
    </div>
  );
}