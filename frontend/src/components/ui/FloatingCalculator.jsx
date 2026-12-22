import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Calculator, X, Scale, Gem, ArrowRight, Sparkles, Percent,
  Receipt, RefreshCw
} from 'lucide-react';
import { m, AnimatePresence } from 'framer-motion';
import { getGoldPrices } from '../../services/goldPrices';
import CountUp from './CountUp';

const formatPrice = (num) => {
  if (num == null || isNaN(num)) return '۰';
  return Math.round(Number(num)).toLocaleString('fa-IR');
};

const formatWeight = (num) => {
  if (num == null || isNaN(num)) return '۰';
  return Number(num).toLocaleString('fa-IR', { maximumFractionDigits: 1 });
};

const VAT_PERCENT = 9;

export default function FloatingCalculator() {
  const [isOpen, setIsOpen] = useState(false);
  const [weight, setWeight] = useState(1);
  const [karat, setKarat] = useState(18);
  const [makingChargePercent, setMakingChargePercent] = useState(12);
  const [profitPercent, setProfitPercent] = useState(7);
  const [baseRate, setBaseRate] = useState(24906000);
  const [isLoadingRate, setIsLoadingRate] = useState(true);

  const location = useLocation();
  // در صفحه محصول، نوار پایین «افزودن به سبد» وجود دارد
  const isProductPage = location.pathname.startsWith('/product/');

  // دریافت نرخ از سرویس مشترک؛ درخواست‌های هم‌زمان در کل برنامه یکی می‌شوند.
  useEffect(() => {
    let cancelled = false;

    const fetchRate = async () => {
      try {
        const data = await getGoldPrices();
        if (!cancelled && data?.gold?.gold18) {
          setBaseRate(data.gold.gold18);
        }
      } catch (err) {
        if (!cancelled) console.error('خطا در دریافت نرخ');
      } finally {
        if (!cancelled) setIsLoadingRate(false);
      }
    };

    fetchRate();
    const interval = setInterval(fetchRate, 60000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  // محاسبات
  const getRate = (k) => (baseRate / 18) * k;
  const goldValue = weight * getRate(karat);
  const makingCharge = goldValue * (makingChargePercent / 100);
  const profit = (goldValue + makingCharge) * (profitPercent / 100);
  const vat = (goldValue + makingCharge + profit) * (VAT_PERCENT / 100);
  const total = goldValue + makingCharge + profit + vat;

  return (
    <>
      {/* دکمه شناور */}
      <m.button
        onClick={() => setIsOpen(true)}
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 1, type: 'spring', stiffness: 200 }}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.95 }}
        className={`fixed left-4 z-40 w-14 h-14 rounded-full bg-[#1E3A5F] text-white shadow-2xl flex items-center justify-center hover:bg-[#152A45] transition-colors ${
          isProductPage ? 'bottom-24 lg:bottom-6' : 'bottom-6'
        }`}
        aria-label="ماشین‌حساب"
      >
        <Calculator size={22} />
        <m.span
          className="absolute -top-1 -right-1 w-3 h-3 bg-[#C9A961] rounded-full"
          animate={{ scale: [1, 1.3, 1], opacity: [1, 0.7, 1] }}
          transition={{ duration: 2, repeat: Infinity }}
        />
      </m.button>

      {/* کشو شیشه‌ای */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* بک‌دراپ */}
            <m.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40"
            />

            {/* پنل */}
            <m.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="fixed top-0 left-0 bottom-0 w-full max-w-sm z-50 flex flex-col overflow-hidden border-r border-white/50"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.12)',
                backdropFilter: 'blur(30px) saturate(180%)',
                WebkitBackdropFilter: 'blur(30px) saturate(180%)',
                boxShadow: '20px 0 60px rgba(30, 58, 95, 0.15), inset -1px 0 0 rgba(255, 255, 255, 0.6)',
              }}
            >
              {/* هدر */}
              <div
                className="p-5 border-b border-white/30 flex items-center justify-between"
                style={{ backgroundColor: 'rgba(255, 255, 255, 0.1)' }}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#1E3A5F] flex items-center justify-center shadow-lg">
                    <Calculator size={20} className="text-white" />
                  </div>
                  <div>
                    <h2 className="font-bold text-[#1E3A5F]">ماشین‌حساب سریع</h2>
                    <p className="text-xs text-[#1E3A5F]/70">محاسبه کامل قیمت طلا</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsOpen(false)}
                  className="w-10 h-10 rounded-full bg-white/40 hover:bg-white/80 flex items-center justify-center text-[#1E3A5F] transition-colors shadow-sm border border-white/30"
                >
                  <X size={18} />
                </button>
              </div>

              {/* محتوا */}
              <div className="flex-1 overflow-y-auto p-5 space-y-5 custom-scrollbar">

                {/* نرخ لحظه‌ای */}
                <div
                  className="rounded-2xl p-4 border border-white/40 shadow-sm"
                  style={{
                    backgroundColor: 'rgba(255, 255, 255, 0.35)',
                    backdropFilter: 'blur(20px)',
                    WebkitBackdropFilter: 'blur(20px)',
                  }}
                >
                  <p className="text-xs text-[#1E3A5F]/70 mb-1">نرخ لحظه‌ای ۱۸ عیار</p>
                  <div className="flex items-center gap-2">
                    {isLoadingRate ? (
                      <RefreshCw size={12} className="text-[#C9A961] animate-spin" />
                    ) : (
                      <m.div
                        className="w-2 h-2 bg-green-500 rounded-full"
                        animate={{ scale: [1, 1.5, 1] }}
                        transition={{ duration: 1.5, repeat: Infinity }}
                      />
                    )}
                    <p className="text-lg font-bold text-[#1E3A5F]" dir="ltr">
                      {formatPrice(baseRate)} <span className="text-xs text-[#1E3A5F]/60">تومان</span>
                    </p>
                  </div>
                </div>

                {/* وزن */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <label className="text-sm font-bold text-[#1E3A5F] flex items-center gap-2">
                      <Scale size={16} className="text-[#C9A961]" />
                      وزن طلا (گرم)
                    </label>
                    <span
                      className="text-sm font-bold text-[#1E3A5F] px-3 py-1 rounded-lg border border-white/40"
                      style={{ backgroundColor: 'rgba(255, 255, 255, 0.5)' }}
                      dir="ltr"
                    >
                      {formatWeight(weight)} گرم
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0.1"
                    max="50"
                    step="0.1"
                    value={weight}
                    onChange={(e) => setWeight(parseFloat(e.target.value))}
                    className="w-full h-2 rounded-lg appearance-none cursor-pointer accent-[#1E3A5F]"
                    style={{ backgroundColor: 'rgba(255, 255, 255, 0.5)' }}
                  />
                  <div className="flex justify-between text-xs text-[#1E3A5F]/60 mt-1">
                    <span>۰.۱ گرم</span>
                    <span>۵۰ گرم</span>
                  </div>
                </div>

                {/* عیار */}
                <div>
                  <label className="text-sm font-bold text-[#1E3A5F] flex items-center gap-2 mb-3">
                    <Gem size={16} className="text-[#C9A961]" />
                    عیار
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[18, 21, 24].map((k) => (
                      <button
                        key={k}
                        onClick={() => setKarat(k)}
                        className={`py-2 rounded-lg text-sm font-bold transition-all border ${
                          karat === k
                            ? 'bg-[#1E3A5F] text-white border-[#1E3A5F] shadow-md'
                            : 'text-[#1E3A5F] border-white/40 hover:bg-white/60'
                        }`}
                        style={
                          karat !== k
                            ? { backgroundColor: 'rgba(255, 255, 255, 0.4)' }
                            : {}
                        }
                      >
                        {k} عیار
                      </button>
                    ))}
                  </div>
                </div>

                {/* اجرت ساخت */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <label className="text-sm font-bold text-[#1E3A5F] flex items-center gap-2">
                      <Percent size={16} className="text-[#C9A961]" />
                      اجرت ساخت
                    </label>
                    <span
                      className="text-sm font-bold text-[#1E3A5F] px-3 py-1 rounded-lg border border-white/40"
                      style={{ backgroundColor: 'rgba(255, 255, 255, 0.5)' }}
                      dir="ltr"
                    >
                      {makingChargePercent}٪
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="40"
                    step="0.5"
                    value={makingChargePercent}
                    onChange={(e) => setMakingChargePercent(parseFloat(e.target.value))}
                    className="w-full h-2 rounded-lg appearance-none cursor-pointer accent-[#1E3A5F]"
                    style={{ backgroundColor: 'rgba(255, 255, 255, 0.5)' }}
                  />
                </div>

                {/* سود فروشنده */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <label className="text-sm font-bold text-[#1E3A5F] flex items-center gap-2">
                      <Percent size={16} className="text-[#C9A961]" />
                      سود فروشنده
                    </label>
                    <span
                      className="text-sm font-bold text-[#1E3A5F] px-3 py-1 rounded-lg border border-white/40"
                      style={{ backgroundColor: 'rgba(255, 255, 255, 0.5)' }}
                      dir="ltr"
                    >
                      {profitPercent}٪
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="30"
                    step="0.5"
                    value={profitPercent}
                    onChange={(e) => setProfitPercent(parseFloat(e.target.value))}
                    className="w-full h-2 rounded-lg appearance-none cursor-pointer accent-[#1E3A5F]"
                    style={{ backgroundColor: 'rgba(255, 255, 255, 0.5)' }}
                  />
                </div>

                {/* فاکتور */}
                <div
                  className="rounded-2xl p-5 text-white border border-[#1E3A5F]/30 shadow-xl"
                  style={{
                    backgroundColor: 'rgba(30, 58, 95, 0.85)',
                    backdropFilter: 'blur(20px)',
                    WebkitBackdropFilter: 'blur(20px)',
                  }}
                >
                  <div className="flex items-center gap-2 mb-4 pb-3 border-b border-white/20">
                    <Receipt size={16} className="text-[#C9A961]" />
                    <span className="text-sm font-bold">فاکتور محاسبه</span>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between text-white/80">
                      <span>ارزش طلا</span>
                      <span dir="ltr">{formatPrice(goldValue)}</span>
                    </div>
                    <div className="flex justify-between text-white/80">
                      <span>اجرت ({makingChargePercent}٪)</span>
                      <span dir="ltr">{formatPrice(makingCharge)}</span>
                    </div>
                    <div className="flex justify-between text-white/80">
                      <span>سود ({profitPercent}٪)</span>
                      <span dir="ltr">{formatPrice(profit)}</span>
                    </div>
                    <div className="flex justify-between text-white/80 pb-2 border-b border-white/20">
                      <span>مالیات ({VAT_PERCENT}٪)</span>
                      <span dir="ltr">{formatPrice(vat)}</span>
                    </div>
                  </div>

                  <div className="mt-3 pt-3">
                    <p className="text-xs text-white/70 mb-1">مبلغ نهایی</p>
                    <div className="flex items-baseline gap-1">
                      <h3 className="text-2xl font-bold text-[#C9A961]" dir="ltr">
                        <CountUp end={total} duration={1} />
                      </h3>
                      <span className="text-xs text-white/70">تومان</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* فوتر */}
              <div
                className="p-4 border-t border-white/30"
                style={{ backgroundColor: 'rgba(255, 255, 255, 0.1)' }}
              >
                <Link
                  to="/calculator"
                  onClick={() => setIsOpen(false)}
                  className="flex items-center justify-center gap-2 w-full h-11 bg-[#C9A961] text-[#1E3A5F] font-bold rounded-xl hover:bg-[#E5C158] transition-colors group text-sm shadow-md"
                >
                  <Sparkles size={16} />
                  ماشین‌حساب کامل
                  <ArrowRight size={14} className="group-hover:-translate-x-1 transition-transform" />
                </Link>
              </div>
            </m.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}