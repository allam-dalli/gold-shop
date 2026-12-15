import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Package, ChevronLeft, Filter, ShoppingBag, Clock, Landmark, Gift, Wallet } from 'lucide-react';
import { m, AnimatePresence } from 'framer-motion';
import api from '../../services/api';

const formatPrice = (num) => {
  if (!num || isNaN(num)) return '۰';
  return Math.round(Number(num)).toLocaleString('fa-IR');
};

const STATUS_COLORS = {
  pending: 'bg-yellow-50 text-yellow-700 border-yellow-200',
  paid: 'bg-blue-50 text-blue-700 border-blue-200',
  processing: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  shipped: 'bg-purple-50 text-purple-700 border-purple-200',
  delivered: 'bg-green-50 text-green-700 border-green-200',
  cancelled: 'bg-red-50 text-red-700 border-red-200',
  returned: 'bg-gray-50 text-gray-700 border-gray-200',
};

const TABS = [
  { id: 'all', label: 'همه', icon: Filter },
  { id: 'order', label: 'سفارش‌ها', icon: Package },
  { id: 'gold', label: 'صندوق طلا', icon: Landmark },
  { id: 'gift', label: 'کارت هدیه', icon: Gift },
  { id: 'wallet', label: 'کیف پول', icon: Wallet },
];

// 🚀 کش سراسری برای حس اپلیکیشن
const cache = { list: null };

export default function Orders() {
  const [activeTab, setActiveTab] = useState('all');
  const [history, setHistory] = useState(cache.list || null);
  const [loading, setLoading] = useState(!cache.list);

  useEffect(() => {
    if (cache.list) {
      setHistory(cache.list);
      setLoading(false);
    } else {
      setLoading(true);
    }

    let cancelled = false;
    const fetch = async () => {
      try {
        const res = await api.get('/accounts/financial-history/');
        if (!cancelled) {
          cache.list = res.data;
          setHistory(res.data);
        }
      } catch (err) {
        console.error('خطا در دریافت گزارشات:', err);
        if (!cancelled) setHistory(cache.list || []);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetch();
    return () => { cancelled = true; };
  }, []);

  const filtered = useMemo(() => {
    if (!history) return [];
    if (activeTab === 'all') return history;
    return history.filter(item => item.type === activeTab);
  }, [history, activeTab]);

  return (
    <div className="space-y-6">
      {/* هدر */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-[#1E3A5F] flex items-center gap-2">
            <Package size={22} className="text-[#C9A961]" />
            گزارشات مالی و سفارش‌ها
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            {loading ? 'در حال بارگذاری...' : `${filtered.length.toLocaleString('fa-IR')} تراکنش`}
          </p>
        </div>
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#1E3A5F] text-white rounded-xl text-sm font-bold hover:bg-[#152A45] transition-colors"
        >
          <ShoppingBag size={16} />
          خرید جدید
        </Link>
      </div>

      {/* تب‌ها */}
      <div className="bg-white rounded-2xl border border-gray-200 p-2 overflow-x-auto">
        <div className="flex gap-1 min-w-max">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs md:text-sm font-bold whitespace-nowrap transition-colors overflow-hidden ${
                  isActive ? 'text-white' : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                {isActive && (
                  <m.div
                    layoutId="fin-tab-bg"
                    className="absolute inset-0 bg-[#1E3A5F] rounded-xl"
                    transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                  />
                )}
                <Icon size={14} className="relative z-10" />
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* محتوا */}
      {loading && !history ? (
        <div className="grid gap-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="bg-white rounded-2xl border border-gray-200 p-4 animate-pulse">
              <div className="h-16 bg-gray-100 rounded-xl" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <m.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center py-16 bg-white rounded-3xl border border-gray-200"
        >
          <Package size={48} className="mx-auto text-gray-200 mb-4" />
          <h3 className="text-lg font-bold text-[#1E3A5F] mb-2">تراکنشی ندارید</h3>
          <p className="text-sm text-gray-500 mb-6">در این بخش هنوز تراکنشی ثبت نشده است.</p>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 px-6 py-3 bg-[#C9A961] text-white rounded-xl font-bold hover:bg-[#B89851] transition-colors"
          >
            <ShoppingBag size={16} />
            شروع خرید
          </Link>
        </m.div>
      ) : (
        <m.div layout className="space-y-3">
          <AnimatePresence mode="popLayout">
            {filtered.map((item, idx) => (
              <m.div
                key={`${item.type}-${item.id}`}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2, delay: idx * 0.02 }}
              >
                <TransactionCard item={item} />
              </m.div>
            ))}
          </AnimatePresence>
        </m.div>
      )}
    </div>
  );
}

function TransactionCard({ item }) {
  // ۱. سفارش عادی
  if (item.type === 'order') {
    const statusColor = STATUS_COLORS[item.status] || STATUS_COLORS.returned;
    return (
      <Link
        to={item.link}
        className="block bg-white rounded-2xl border border-gray-200 p-4 hover:shadow-lg hover:border-[#C9A961]/40 transition-all group"
      >
        <div className="flex items-start gap-3 md:gap-4">
          <div className="w-14 h-14 md:w-16 md:h-16 rounded-xl overflow-hidden bg-gray-50 flex items-center justify-center shrink-0">
            {item.first_item_image ? (
              <img
                src={item.first_item_image}
                alt=""
                className="w-full h-full object-cover"
                onError={(e) => { e.currentTarget.style.display = 'none'; }}
              />
            ) : (
              <Package size={24} className="text-gray-300" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2 mb-1">
              <h3 className="text-sm md:text-base font-bold text-[#1E3A5F] truncate group-hover:text-[#C9A961] transition-colors">
                سفارش {item.code}
              </h3>
              <ChevronLeft size={16} className="text-gray-300 group-hover:text-[#C9A961] transition-colors shrink-0" />
            </div>
            <div className="flex items-center gap-2 md:gap-3 text-xs text-gray-500 mb-2 flex-wrap">
              <span className="flex items-center gap-1">
                <Clock size={12} />
                {item.date}
              </span>
              <span>•</span>
              <span>{item.items_count} کالا</span>
            </div>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className={`text-[10px] md:text-xs px-2 py-0.5 rounded-md border font-bold ${statusColor}`}>
                {item.status_label}
              </span>
              <p className="text-sm md:text-base font-bold text-[#1E3A5F]" dir="ltr">
                {formatPrice(item.amount)} <span className="text-xs font-normal text-gray-500">تومان</span>
              </p>
            </div>
          </div>
        </div>
      </Link>
    );
  }

  // ۲. صندوق طلا
  if (item.type === 'gold') {
    const isBuy = item.type_key === 'buy';
    return (
      <Link
        to={item.link}
        className="block bg-white rounded-2xl border border-gray-200 p-4 hover:shadow-lg hover:border-[#C9A961]/40 transition-all group"
      >
        <div className="flex items-center gap-4">
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${isBuy ? 'bg-amber-50 text-amber-600' : 'bg-red-50 text-red-600'}`}>
            <Landmark size={20} />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-bold text-[#1E3A5F] truncate group-hover:text-[#C9A961] transition-colors">
              {item.title}
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">{item.date}</p>
          </div>
          <div className="text-left shrink-0">
            <p className={`text-sm font-bold ${isBuy ? 'text-green-600' : 'text-red-600'}`} dir="ltr">
              {isBuy ? '+' : '-'}{item.gram_amount} گرم
            </p>
            <p className="text-xs text-gray-500" dir="ltr">
              {formatPrice(item.amount)} تومان
            </p>
          </div>
        </div>
      </Link>
    );
  }

  // ۳. کارت هدیه
  if (item.type === 'gift') {
    return (
      <Link
        to={item.link}
        className="block bg-white rounded-2xl border border-gray-200 p-4 hover:shadow-lg hover:border-[#C9A961]/40 transition-all group"
      >
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
            <Gift size={20} />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-bold text-[#1E3A5F] truncate group-hover:text-[#C9A961] transition-colors">
              کارت هدیه ({item.theme_label})
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              {item.date} • کد: <span className="font-mono">{item.code}</span>
            </p>
          </div>
          <div className="text-left shrink-0">
            <p className="text-sm font-bold text-[#1E3A5F]" dir="ltr">
              {formatPrice(item.amount)} تومان
            </p>
            <span className={`text-[10px] px-2 py-0.5 rounded-md font-bold ${
              item.status === 'used' ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'
            }`}>
              {item.status_label}
            </span>
          </div>
        </div>
      </Link>
    );
  }

  // ۴. کیف پول
  if (item.type === 'wallet') {
    const isDeposit = item.type_key === 'deposit';
    return (
      <Link
        to={item.link}
        className="block bg-white rounded-2xl border border-gray-200 p-4 hover:shadow-lg hover:border-[#C9A961]/40 transition-all group"
      >
        <div className="flex items-center gap-4">
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${isDeposit ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'}`}>
            <Wallet size={20} />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-bold text-[#1E3A5F] truncate group-hover:text-[#C9A961] transition-colors">
              {item.type_label}
            </h3>
            <p className="text-xs text-gray-500 mt-0.5 truncate">
              {item.description || item.date}
            </p>
          </div>
          <div className="text-left shrink-0">
            <p className={`text-sm font-bold ${isDeposit ? 'text-green-600' : 'text-red-600'}`} dir="ltr">
              {isDeposit ? '+' : '-'}{formatPrice(item.amount)} تومان
            </p>
            <p className="text-xs text-gray-500">{item.date}</p>
          </div>
        </div>
      </Link>
    );
  }

  return null;
}