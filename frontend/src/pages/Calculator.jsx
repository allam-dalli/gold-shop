import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Scale, Gem, Percent, Receipt, HelpCircle, Copy, CheckCircle2, RefreshCw, Sparkles, ShoppingBag, HandCoins, Repeat, TrendingUp } from 'lucide-react';
import { m, AnimatePresence } from 'framer-motion';
import api from '../services/api';
import CountUp from '../components/ui/CountUp';

const formatPrice = (num) => {
  if (!num || isNaN(num)) return '۰';
  return Math.round(num).toLocaleString('fa-IR');
};

const formatWeight = (num) => {
  if (!num || isNaN(num)) return '۰';
  // نمایش با یک رقم اعشار اگر اعشاری بود
  return Number(num).toLocaleString('fa-IR', { maximumFractionDigits: 1 });
};

const VAT_PERCENT = 9;
const SELL_COMMISSION_PERCENT = 2;

const MODES = [
  { id: 'buy', label: 'خرید طلا', icon: ShoppingBag },
  { id: 'sell', label: 'فروش طلا', icon: HandCoins },
  { id: 'exchange', label: 'تعویض', icon: Repeat },
  { id: 'investment', label: 'سرمایه‌گذاری', icon: TrendingUp },
];

export default function Calculator() {
  const [mode, setMode] = useState('buy');
  
  // ورودی‌ها
  const [weight, setWeight] = useState(3);
  const [karat, setKarat] = useState(18);
  const [makingChargePercent, setMakingChargePercent] = useState(12);
  const [profitPercent, setProfitPercent] = useState(7);
  
  // ورودی‌های اختصاصی تعویض
  const [oldWeight, setOldWeight] = useState(2);
  const [oldKarat, setOldKarat] = useState(18);

  // نرخ و UI
  const [baseRate, setBaseRate] = useState(24906000);
  const [isLoadingRate, setIsLoadingRate] = useState(true);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [rateError, setRateError] = useState('');
  const [copied, setCopied] = useState(false);

  const containerRef = useRef(null);

  // 🖱️ افکت هاله موس
  const handleMouseMove = (e) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    containerRef.current.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
    containerRef.current.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
  };

  // 📥 دریافت نرخ
  useEffect(() => {
    const fetchRate = async () => {
      try {
        const res = await api.get('/blog/proxy-prices/');
        if (res.data?.gold?.gold18) {
          setBaseRate(res.data.gold.gold18);
          setLastUpdate(new Date());
          setRateError('');
        }
      } catch (err) {
        setRateError('نرخ لحظه‌ای در دسترس نیست (استفاده از نرخ پیش‌فرض)');
      } finally {
        setIsLoadingRate(false);
      }
    };
    fetchRate();
    const interval = setInterval(fetchRate, 60000);
    return () => clearInterval(interval);
  }, []);

  // 🧮 محاسبات بر اساس حالت
  const getRate = (k) => (baseRate / 18) * k;
  let result = {};

  if (mode === 'buy' || mode === 'investment') {
    const gv = weight * getRate(karat);
    const mc = mode === 'buy' ? gv * (makingChargePercent / 100) : 0;
    const pr = (gv + mc) * (profitPercent / 100);
    const vat = (gv + mc + pr) * (VAT_PERCENT / 100);
    result = { goldValue: gv, making: mc, profit: pr, vat, total: gv + mc + pr + vat };
  } else if (mode === 'sell') {
    const gv = weight * getRate(karat);
    const commission = gv * (SELL_COMMISSION_PERCENT / 100);
    result = { goldValue: gv, commission, total: gv - commission };
  } else if (mode === 'exchange') {
    const oldGv = oldWeight * getRate(oldKarat);
    const newGv = weight * getRate(karat);
    const mc = newGv * (makingChargePercent / 100);
    const pr = (newGv + mc) * (profitPercent / 100);
    const vat = (newGv + mc + pr) * (VAT_PERCENT / 100);
    const newInvoice = newGv + mc + pr + vat;
    result = { oldGoldValue: oldGv, goldValue: newGv, making: mc, profit: pr, vat, total: newInvoice - oldGv, newInvoice };
  }

  const handleCopy = async () => {
    const textToCopy = `مبلغ نهایی: ${formatPrice(Math.abs(result.total))} تومان`;
    
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(textToCopy);
      } else {
        const textArea = document.createElement("textarea");
        textArea.value = textToCopy;
        textArea.style.position = "absolute";
        textArea.style.left = "-999999px";
        document.body.prepend(textArea);
        textArea.select();
        document.execCommand('copy');
        textArea.remove();
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch (err) {
      console.error('کپی ناموفق بود:', err);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <div 
      ref={containerRef}
      onMouseMove={handleMouseMove}
      className="bg-[#FAFAF8] min-h-screen py-12 relative overflow-hidden group"
    >
      {/* هاله موس */}
      <div 
        className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-700 opacity-0 group-hover:opacity-100"
        style={{
          background: `radial-gradient(800px circle at var(--mouse-x, 50%) var(--mouse-y, 50%), rgba(201, 169, 97, 0.08), transparent 40%)`
        }}
      />

      <m.div 
        className="absolute top-0 right-0 w-[600px] h-[600px] bg-[#C9A961]/5 blur-[120px] rounded-full pointer-events-none"
        animate={{ scale: [1, 1.15, 1], opacity: [0.4, 0.7, 0.4] }}
        transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
      />

      <div className="max-w-6xl mx-auto px-6 relative z-10">
        
        {/* هدر */}
        <m.div initial={{ opacity: 0, y: -30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, ease: "easeOut" }} className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-gray-200 text-[#1E3A5F] text-xs font-medium mb-4 shadow-sm">
            <Sparkles size={14} className="text-[#C9A961]" />
            <span>ابزار شفافیت قیمت</span>
          </div>
          
          <h1 className="text-3xl md:text-5xl font-bold text-[#1E3A5F] mb-5">ماشین‌حساب جامع طلا</h1>
          
          <div className="flex flex-wrap items-center justify-center gap-3 text-sm text-gray-500">
            <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-full border border-gray-200 shadow-sm">
              {isLoadingRate ? (
                <RefreshCw size={14} className="text-[#C9A961] animate-spin" />
              ) : (
                <m.span 
                  animate={{ scale: [1, 1.5, 1], opacity: [1, 0.5, 1] }} transition={{ duration: 2, repeat: Infinity }}
                  className={`w-2.5 h-2.5 rounded-full ${rateError ? 'bg-yellow-500' : 'bg-green-500'}`} 
                />
              )}
              <span>نرخ لحظه‌ای ۱۸ عیار:</span>
              <span className="font-bold text-[#1E3A5F]" dir="ltr">
                {formatPrice(baseRate)} تومان
              </span>
            </div>
            {lastUpdate && (
              <span className="text-xs text-gray-400">(بروزرسانی: {lastUpdate.toLocaleTimeString('fa-IR')})</span>
            )}
          </div>
        </m.div>

        {/* تب‌های حالت */}
        <m.div 
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.8 }}
          className="flex flex-wrap justify-center gap-3 mb-10"
        >
          {MODES.map((modelitem) => {
            const Icon = modelitem.icon;
            const isActive = mode === modelitem.id;
            return (
              <button
                key={modelitem.id}
                onClick={() => setMode(modelitem.id)}
                className={`relative flex items-center gap-2 px-6 py-3 rounded-2xl font-bold text-sm transition-colors duration-500 ${
                  isActive ? 'text-white' : 'text-gray-500 hover:text-[#1E3A5F] bg-white border border-gray-200'
                }`}
              >
                {isActive && (
                  <m.div
                    layoutId="active-mode-bg"
                    className="absolute inset-0 bg-[#1E3A5F] rounded-2xl shadow-lg -z-10"
                    transition={{ type: "spring", stiffness: 150, damping: 25 }}
                  />
                )}
                <Icon size={18} />
                {modelitem.label}
              </button>
            );
          })}
        </m.div>

        <div className="grid lg:grid-cols-2 gap-8">
          
          {/* پنل ورودی‌ها */}
          <m.div 
            initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.8, delay: 0.3, ease: "easeOut" }}
            className="bg-white rounded-3xl border border-gray-200 shadow-sm p-8"
          >
            <AnimatePresence mode="wait">
              <m.div 
                key={mode}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.5, ease: "easeInOut" }}
                className="space-y-8"
              >
                {mode === 'exchange' && (
                  <div className="p-5 bg-gray-50 rounded-2xl border border-gray-100 mb-6">
                    <h3 className="text-sm font-bold text-[#1E3A5F] mb-4 flex items-center gap-2">
                      <Repeat size={16} className="text-[#C9A961]" />
                      طلای قدیمی شما
                    </h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs text-gray-500 mb-2 block">وزن (گرم)</label>
                        <input 
                          type="number" 
                          min="0.1" 
                          step="0.1"
                          value={oldWeight} 
                          onChange={(e) => {
                            const val = parseFloat(e.target.value) || 0.1;
                            setOldWeight(Math.max(0.1, val));
                          }}
                          className="w-full h-10 px-3 rounded-xl border border-gray-200 text-sm text-gray-900 focus:border-[#C9A961] outline-none" 
                        />
                      </div>
                      <div>
                        <label className="text-xs text-gray-500 mb-2 block">عیار</label>
                        <select 
                          value={oldKarat} onChange={(e) => setOldKarat(parseInt(e.target.value))}
                          className="w-full h-10 px-3 rounded-xl border border-gray-200 text-sm text-gray-900 focus:border-[#C9A961] outline-none bg-white"
                        >
                          <option value={18}>۱۸ عیار</option>
                          <option value={21}>۲۱ عیار</option>
                          <option value={24}>۲۴ عیار</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between mb-4">
                    <label className="text-sm font-bold text-[#1E3A5F] flex items-center gap-2">
                      <Scale size={18} className="text-[#C9A961]" />
                      {mode === 'exchange' ? 'وزن طلای جدید (گرم)' : 'وزن طلا (گرم)'}
                    </label>
                    <m.span 
                      key={weight}
                      initial={{ scale: 1.15, color: '#C9A961' }} 
                      animate={{ scale: 1, color: '#1E3A5F' }} 
                      transition={{ duration: 0.3 }}
                      className="text-sm font-bold bg-[#1E3A5F]/5 border border-[#1E3A5F]/10 px-3 py-1 rounded-lg" 
                      dir="ltr"
                    >
                      {formatWeight(weight)} گرم
                    </m.span>
                  </div>
                  <input
                    type="range" 
                    min="0.1" 
                    max="50" 
                    step="0.1" 
                    value={weight}
                    onChange={(e) => setWeight(parseFloat(e.target.value))}
                    className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-[#1E3A5F]"
                  />
                  <div className="flex justify-between text-xs text-gray-400 mt-2">
                    <span>۰.۱ گرم</span>
                    <span>۵۰ گرم</span>
                  </div>
                </div>

                <div>
                  <label className="text-sm font-bold text-[#1E3A5F] flex items-center gap-2 mb-4">
                    <Gem size={18} className="text-[#C9A961]" />
                    {mode === 'exchange' ? 'عیار طلای جدید' : 'عیار طلا'}
                  </label>
                  <div className="grid grid-cols-3 gap-3">
                    {[18, 21, 24].map((k) => (
                      <button
                        key={k} onClick={() => setKarat(k)}
                        className={`py-3 rounded-xl text-sm font-bold transition-all duration-300 ${
                          karat === k ? 'bg-[#1E3A5F] text-white shadow-md' : 'bg-gray-50 text-gray-600 border border-gray-200 hover:border-[#C9A961]'
                        }`}
                      >
                        {k} عیار
                      </button>
                    ))}
                  </div>
                </div>

                {(mode === 'buy' || mode === 'exchange') && (
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <label className="text-sm font-bold text-[#1E3A5F] flex items-center gap-2">
                        <Percent size={18} className="text-[#C9A961]" />
                        درصد اجرت ساخت
                      </label>
                      <m.span 
                        key={makingChargePercent}
                        initial={{ scale: 1.15, color: '#C9A961' }} 
                        animate={{ scale: 1, color: '#1E3A5F' }} 
                        transition={{ duration: 0.3 }}
                        className="text-sm font-bold bg-[#1E3A5F]/5 border border-[#1E3A5F]/10 px-3 py-1 rounded-lg" 
                        dir="ltr"
                      >
                        {makingChargePercent}٪
                      </m.span>
                    </div>
                    <input
                      type="range" min="0" max="40" step="0.5" value={makingChargePercent}
                      onChange={(e) => setMakingChargePercent(parseFloat(e.target.value))}
                      className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-[#1E3A5F]"
                    />
                  </div>
                )}

                {mode !== 'sell' && (
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <label className="text-sm font-bold text-[#1E3A5F] flex items-center gap-2">
                        <Percent size={18} className="text-[#C9A961]" />
                        درصد سود فروشنده
                      </label>
                      <m.span 
                        key={profitPercent}
                        initial={{ scale: 1.15, color: '#C9A961' }} 
                        animate={{ scale: 1, color: '#1E3A5F' }} 
                        transition={{ duration: 0.3 }}
                        className="text-sm font-bold bg-[#1E3A5F]/5 border border-[#1E3A5F]/10 px-3 py-1 rounded-lg" 
                        dir="ltr"
                      >
                        {profitPercent}٪
                      </m.span>
                    </div>
                    <input
                      type="range" min="0" max="30" step="0.5" value={profitPercent}
                      onChange={(e) => setProfitPercent(parseFloat(e.target.value))}
                      className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-[#1E3A5F]"
                    />
                  </div>
                )}

                {mode === 'sell' && (
                  <div className="p-4 bg-blue-50 rounded-xl border border-blue-100 flex items-start gap-3 mt-6">
                    <HelpCircle size={18} className="text-blue-600 shrink-0 mt-0.5" />
                    <p className="text-xs text-blue-800 leading-relaxed">
                      هنگام فروش، اجرت ساخت و مالیات کسر شده و {SELL_COMMISSION_PERCENT}٪ کارمزد از مبلغ نهایی کسر می‌شود.
                    </p>
                  </div>
                )}

                {mode === 'investment' && (
                  <div className="p-4 bg-yellow-50 rounded-xl border border-yellow-100 flex items-start gap-3 mt-6">
                    <HelpCircle size={18} className="text-yellow-600 shrink-0 mt-0.5" />
                    <p className="text-xs text-yellow-800 leading-relaxed">
                      در خرید شمش و طلای آب‌شده، اجرت ساخت وجود ندارد. فقط ارزش طلا + سود + مالیات محاسبه می‌شود.
                    </p>
                  </div>
                )}
              </m.div>
            </AnimatePresence>
          </m.div>

          {/* پنل فاکتور */}
          <m.div 
            initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.8, delay: 0.5, ease: "easeOut" }}
            className="relative"
          >
            <div className="bg-[#1E3A5F] rounded-3xl p-8 text-white shadow-2xl relative overflow-hidden sticky top-8">
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-[#C9A961] to-transparent" />
              
              <div className="flex items-center gap-3 mb-8 pb-6 border-b border-white/10">
                <Receipt size={24} className="text-[#C9A961]" />
                <h2 className="text-xl font-bold">
                  فاکتور {mode === 'buy' ? 'خرید' : mode === 'sell' ? 'فروش' : mode === 'exchange' ? 'تعویض' : 'سرمایه‌گذاری'}
                </h2>
              </div>

              <div className="space-y-4 text-sm">
                <AnimatePresence mode="popLayout">
                  
                  {mode === 'exchange' && (
                    <m.div layout initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="flex justify-between items-center pb-4 border-b border-white/10">
                      <span className="text-gray-300">ارزش طلای قدیمی ({formatWeight(oldWeight)} گرم)</span>
                      <span className="font-medium text-green-400" dir="ltr">
                        {formatPrice(result.oldGoldValue)} <span className="text-xs text-gray-400">تومان</span>
                      </span>
                    </m.div>
                  )}

                  <m.div layout className="flex justify-between items-center">
                    <span className="text-gray-300">ارزش طلا {mode === 'exchange' ? 'جدید' : ''} ({formatWeight(weight)} گرم {karat} عیار)</span>
                    <m.span key={result.goldValue} initial={{ y: -5, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="font-medium" dir="ltr">
                      {formatPrice(result.goldValue)}
                    </m.span>
                  </m.div>
                  
                  {result.making > 0 && (
                    <m.div layout className="flex justify-between items-center">
                      <span className="text-gray-300">اجرت ساخت ({makingChargePercent}٪)</span>
                      <m.span key={result.making} initial={{ y: -5, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="font-medium" dir="ltr">
                        {formatPrice(result.making)}
                      </m.span>
                    </m.div>
                  )}
                  
                  {result.profit > 0 && (
                    <m.div layout className="flex justify-between items-center">
                      <span className="text-gray-300">سود فروشنده ({profitPercent}٪)</span>
                      <m.span key={result.profit} initial={{ y: -5, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="font-medium" dir="ltr">
                        {formatPrice(result.profit)}
                      </m.span>
                    </m.div>
                  )}

                  {result.commission > 0 && (
                    <m.div layout className="flex justify-between items-center text-red-400">
                      <span>کارمزد خرید ({SELL_COMMISSION_PERCENT}٪)</span>
                      <span dir="ltr">- {formatPrice(result.commission)}</span>
                    </m.div>
                  )}
                  
                  {result.vat > 0 && (
                    <m.div layout className="flex justify-between items-center">
                      <span className="text-gray-300">مالیات بر ارزش افزوده ({VAT_PERCENT}٪)</span>
                      <m.span key={result.vat} initial={{ y: -5, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="font-medium" dir="ltr">
                        {formatPrice(result.vat)}
                      </m.span>
                    </m.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="mt-8 pt-6 border-t border-white/20">
                <p className="text-gray-300 text-sm mb-2">
                  {mode === 'sell' ? 'مبلغ قابل دریافت' : mode === 'exchange' ? 'مبلغ قابل پرداخت (مابه‌التفاوت)' : 'مبلغ قابل پرداخت'}
                </p>
                <div className="flex items-baseline gap-2">
                  <m.h3 layout className="text-4xl font-bold text-[#C9A961]" dir="ltr">
                    {result.total < 0 ? '-' : ''}
                    <CountUp end={Math.abs(result.total)} duration={1.2} />
                  </m.h3>
                  <span className="text-gray-400 text-sm">تومان</span>
                </div>
                {mode === 'exchange' && result.total < 0 && (
                  <p className="text-xs text-green-400 mt-2">* فروشگاه به شما بدهکار است</p>
                )}
              </div>

              <m.button
                onClick={handleCopy}
                whileTap={{ scale: 0.95 }}
                className={`w-full mt-8 h-12 font-bold rounded-xl transition-colors flex items-center justify-center overflow-hidden relative ${
                  copied 
                    ? 'bg-green-500 text-white' 
                    : 'bg-[#C9A961] text-[#1E3A5F] hover:bg-[#E5C158]'
                }`}
              >
                <AnimatePresence mode="wait">
                  {copied ? (
                    <m.div
                      key="copied"
                      initial={{ opacity: 0, scale: 0.5, y: 15 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.5, y: -15 }}
                      transition={{ duration: 0.3, type: "spring", stiffness: 300, damping: 20 }}
                      className="flex items-center gap-2"
                    >
                      <m.div initial={{ rotate: -90, scale: 0 }} animate={{ rotate: 0, scale: 1 }} transition={{ delay: 0.1, type: "spring" }}>
                        <CheckCircle2 size={20} />
                      </m.div>
                      کپی شد!
                    </m.div>
                  ) : (
                    <m.div
                      key="copy"
                      initial={{ opacity: 0, scale: 0.5, y: 15 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.5, y: -15 }}
                      transition={{ duration: 0.3, type: "spring", stiffness: 300, damping: 20 }}
                      className="flex items-center gap-2"
                    >
                      <Copy size={18} />
                      کپی مبلغ نهایی
                    </m.div>
                  )}
                </AnimatePresence>
              </m.button>
            </div>
          </m.div>
        </div>

        {/* CTA */}
        <m.div 
          initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.8, duration: 0.8 }}
          className="mt-16 text-center"
        >
          <p className="text-gray-500 mb-4">آماده خرید هستید؟</p>
          <Link to="/shop" className="inline-flex items-center gap-2 px-8 py-3 bg-[#1E3A5F] text-white font-bold rounded-xl hover:bg-[#152A45] transition-all shadow-lg hover:shadow-xl group">
            مشاهده فروشگاه
            <ArrowRight size={18} className="group-hover:-translate-x-1 transition-transform" />
          </Link>
        </m.div>

      </div>
    </div>
  );
}