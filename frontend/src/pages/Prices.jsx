import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, Calculator, ArrowLeft, BarChart3, Gem, Coins, Scale, Banknote, Globe, TrendingUp, TrendingDown, AlertCircle, Activity } from 'lucide-react';
import { motion, AnimatePresence, useMotionValue } from 'framer-motion';
import api from '../services/api';
import CandlestickChart from '../components/charts/CandlestickChart';
import CountUp from '../components/ui/CountUp';
import TiltCard from '../components/ui/TiltCard';

const formatPrice = (num) => {
  if (!num || isNaN(num)) return '—';
  return Number(num).toLocaleString('fa-IR');
};

const INITIAL_DATA = {
  gold: { gold18: 24906000, gold21: 29057000, gold24: 33208000, mesghal: 107924000 },
  metals: [
    { name: 'سکه امامی', price: 253250000 },
    { name: 'سکه بهار آزادی', price: 238500000 },
    { name: 'نیم سکه', price: 131500000 },
    { name: 'ربع سکه', price: 87500000 },
  ],
  currencies: [
    { name: 'دلار آمریکا', sell: 89500 },
    { name: 'یورو', sell: 97500 },
    { name: 'پوند انگلیس', sell: 113000 },
    { name: 'درهم امارات', sell: 24300 },
    { name: 'انس جهانی طلا', sell: 2650, unit: 'دلار' },
  ],
  history: [],
};

const generateMockChartData = (basePrice) => {
  const data = [];
  let price = basePrice * 0.95;
  const today = new Date();
  for (let i = 30; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    const timeStr = date.toISOString().split('T')[0];
    const open = price;
    const change = (Math.random() - 0.48) * (basePrice * 0.02);
    const close = open + change;
    const high = Math.max(open, close) + Math.random() * (basePrice * 0.005);
    const low = Math.min(open, close) - Math.random() * (basePrice * 0.005);
    data.push({ time: timeStr, open: Math.round(open), high: Math.round(high), low: Math.round(low), close: Math.round(close) });
    price = close;
  }
  return data;
};

// 🎬 واریانت‌های انیمیشن
const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.08, delayChildren: 0.1 },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 30, scale: 0.95 },
  show: {
    opacity: 1, y: 0, scale: 1,
    transition: { type: 'spring', stiffness: 200, damping: 20 },
  },
};

const sectionLineVariants = {
  hidden: { width: 0 },
  show: { width: 24, transition: { duration: 0.6, ease: 'easeOut' } },
};

export default function Prices() {
  const [marketData, setMarketData] = useState(INITIAL_DATA);
  const [chartData, setChartData] = useState(generateMockChartData(INITIAL_DATA.gold.gold18));
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [lastUpdate, setLastUpdate] = useState(null);
  const [flashKey, setFlashKey] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  const containerRef = useRef(null);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  // 🖱️ افکت هاله طلایی موس
  const handleMouseMove = (e) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    containerRef.current.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
    containerRef.current.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
  };

  const fetchPrices = async (isAuto = false) => {
    if (!isAuto) setIsRefreshing(true);
    try {
      const res = await api.get('/blog/proxy-prices/');
      const data = res.data;
      
      if (data && data.gold && data.gold.gold18) {
        setMarketData(data);
        if (data.history && data.history.length > 0) {
          const ohlc = data.history.map(item => ({
            time: item.date, open: item.open, high: item.high, low: item.low, close: item.close,
          })).sort((a, b) => new Date(a.time) - new Date(b.time));
          setChartData(ohlc);
        } else {
          setChartData(generateMockChartData(data.gold.gold18));
        }
        setLastUpdate(new Date());
        setFlashKey(prev => prev + 1); // برای افکت فلش
        setError('');
      } else {
        setError('داده‌های لحظه‌ای در دسترس نیست. نمایش اطلاعات پیش‌فرض.');
      }
    } catch (err) {
      setError('ارتباط با سرور برقرار نشد. نمایش اطلاعات پیش‌فرض.');
    } finally {
      setIsRefreshing(false);
      setIsLoading(false);
    }
  };

  useEffect(() => {
    setTimeout(() => fetchPrices(), 500); // تاخیر کوتاه برای دیدن Skeleton
    const interval = setInterval(() => fetchPrices(true), 60000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      className="bg-[#FAFAF8] min-h-screen py-12 relative overflow-hidden group"
    >
      {/* 🌟 هاله طلایی موس */}
      <div
        className="pointer-events-none fixed inset-0 z-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
        style={{
          background: `radial-gradient(500px circle at var(--mouse-x, 50%) var(--mouse-y, 50%), rgba(201, 169, 97, 0.08), transparent 40%)`,
        }}
      />

      {/* 🌊 درخشش متحرک پس‌زمینه */}
      <motion.div
        className="absolute top-0 right-0 w-[600px] h-[600px] rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(201,169,97,0.08), transparent 70%)' }}
        animate={{
          x: [0, 50, 0],
          y: [0, 30, 0],
          scale: [1, 1.1, 1],
        }}
        transition={{ duration: 15, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="absolute bottom-0 left-0 w-[500px] h-[500px] rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(30,58,95,0.05), transparent 70%)' }}
        animate={{
          x: [0, -30, 0],
          y: [0, -40, 0],
          scale: [1, 1.2, 1],
        }}
        transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
      />

      <div className="max-w-7xl mx-auto px-6 relative z-10">
        
        {/* هدر */}
        <motion.div
          initial={{ opacity: 0, y: -30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          className="text-center mb-10"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2, type: 'spring' }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-gray-200 text-[#1E3A5F] text-xs font-medium mb-4 shadow-sm"
          >
            <motion.span
              className="w-2 h-2 bg-green-500 rounded-full"
              animate={{ scale: [1, 1.5, 1], opacity: [1, 0.5, 1] }}
              transition={{ duration: 1.5, repeat: Infinity }}
            />
            <span>داشبورد بازار (داده‌های زنده ۲۴طلا)</span>
          </motion.div>
          
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.6 }}
            className="text-3xl md:text-5xl font-bold text-[#1E3A5F] mb-3"
          >
            نرخ لحظه‌ای طلا و ارز
          </motion.h1>
          
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="text-gray-500"
          >
            به‌روزرسانی خودکار هر ۶۰ ثانیه
          </motion.p>
        </motion.div>

        {/* هشدار */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mb-6 bg-yellow-50 border border-yellow-200 text-yellow-800 rounded-xl p-4 flex items-center gap-3 overflow-hidden"
            >
              <AlertCircle size={20} />
              <span className="text-sm">{error}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* نوار آپدیت */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.6 }}
          className="flex flex-wrap items-center justify-between bg-white rounded-2xl p-4 border border-gray-200 shadow-sm mb-8 gap-4"
        >
          <div className="flex items-center gap-3">
            <motion.div
              className="w-10 h-10 rounded-full bg-green-500/10 flex items-center justify-center"
              animate={{ rotate: [0, 5, -5, 0] }}
              transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
            >
              <TrendingUp size={20} className="text-green-600" />
            </motion.div>
            <div>
              <p className="text-xs text-gray-500">آخرین به‌روزرسانی</p>
              <p className="text-sm font-bold text-[#1E3A5F]">
                {lastUpdate ? lastUpdate.toLocaleTimeString('fa-IR') : 'در حال دریافت...'}
              </p>
            </div>
          </div>
          
          <motion.button
            onClick={() => fetchPrices()}
            disabled={isRefreshing}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="flex items-center gap-2 px-5 py-2.5 bg-[#1E3A5F] text-white rounded-xl text-sm font-medium hover:bg-[#152A45] transition-colors disabled:opacity-50"
          >
            <motion.div
              animate={isRefreshing ? { rotate: 360 } : { rotate: 0 }}
              transition={
                isRefreshing
                  ? { duration: 1, repeat: Infinity, ease: 'linear' }
                  : { duration: 0.3 }
              }
            >
              <RefreshCw size={16} />
            </motion.div>
            {isRefreshing ? 'در حال دریافت...' : 'به‌روزرسانی'}
          </motion.button>
        </motion.div>

        {/* نمودار */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.7, ease: 'easeOut' }}
          className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6 mb-10 relative overflow-hidden"
        >
          {/* خط طلایی متحرک بالا */}
          <motion.div
            className="absolute top-0 left-0 h-1 bg-gradient-to-r from-transparent via-[#C9A961] to-transparent"
            initial={{ width: '0%' }}
            animate={{ width: '100%' }}
            transition={{ delay: 1, duration: 1.5, ease: 'easeInOut' }}
          />
          
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-[#1E3A5F] flex items-center gap-2">
              <motion.div
                animate={{ rotate: [0, 10, -10, 0] }}
                transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
              >
                <BarChart3 size={20} className="text-[#C9A961]" />
              </motion.div>
              نمودار قیمت طلای ۱۸ عیار
            </h2>
            <div className="flex items-center gap-2 text-xs text-gray-500">
              <motion.span
                className="w-2 h-2 bg-green-500 rounded-full"
                animate={{ scale: [1, 1.4, 1], opacity: [1, 0.6, 1] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              />
              زنده
            </div>
          </div>
          <div className="h-[400px]">
            <CandlestickChart data={chartData} />
          </div>
        </motion.div>

        {/* 🥇 بخش طلا و سکه */}
        <div className="mb-10">
          <div className="flex items-center gap-3 mb-5">
            <motion.div
              variants={sectionLineVariants}
              initial="hidden"
              animate="show"
              className="h-6 bg-gradient-to-b from-[#C9A961] to-[#B8954A] rounded-full"
            />
            <motion.h2
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5 }}
              className="text-xl font-bold text-[#1E3A5F]"
            >
              طلا و سکه
            </motion.h2>
          </div>

          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="show"
            className="grid grid-cols-2 lg:grid-cols-4 gap-4"
          >
            {isLoading ? (
              <>
                {[...Array(8)].map((_, i) => <SkeletonCard key={i} />)}
              </>
            ) : (
              <>
                <PriceCard label="طلای ۱۸ عیار" value={marketData.gold?.gold18} type="gold" flashKey={flashKey} />
                <PriceCard label="طلای ۲۱ عیار" value={marketData.gold?.gold21} type="gold" flashKey={flashKey} />
                <PriceCard label="طلای ۲۴ عیار" value={marketData.gold?.gold24} type="gold" flashKey={flashKey} />
                <PriceCard label="مثقال طلا" value={marketData.gold?.mesghal} type="mesghal" flashKey={flashKey} />
                {marketData.metals?.map((m, i) => m.price && (
                  <PriceCard key={i} label={m.name} value={m.price} type="coin" flashKey={flashKey} />
                ))}
              </>
            )}
          </motion.div>
        </div>

        {/* 💵 بخش ارز */}
        <div>
          <div className="flex items-center gap-3 mb-5">
            <motion.div
              variants={sectionLineVariants}
              initial="hidden"
              animate="show"
              className="h-6 bg-gradient-to-b from-emerald-500 to-emerald-600 rounded-full"
            />
            <motion.h2
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5 }}
              className="text-xl font-bold text-[#1E3A5F]"
            >
              ارز و انس جهانی
            </motion.h2>
          </div>

          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="show"
            className="grid grid-cols-2 lg:grid-cols-4 gap-4"
          >
            {isLoading ? (
              <>
                {[...Array(4)].map((_, i) => <SkeletonCard key={i} />)}
              </>
            ) : (
              marketData.currencies?.filter(c => c.sell).map((c, i) => (
                <PriceCard
                  key={i}
                  label={c.name}
                  value={c.sell}
                  type={c.name.includes('انس') ? 'ounce' : 'currency'}
                  unit={c.unit || 'تومان'}
                  flashKey={flashKey}
                />
              ))
            )}
          </motion.div>
        </div>

        {/* CTA */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="mt-16 grid md:grid-cols-2 gap-6"
        >
          <Link to="/calculator" className="group">
            <motion.div
              whileHover={{ y: -5, boxShadow: '0 20px 40px rgba(201,169,97,0.3)' }}
              className="bg-gradient-to-br from-[#C9A961] to-[#B8954A] rounded-2xl p-6 flex items-center justify-between transition-all"
            >
              <div>
                <h3 className="text-white font-bold text-lg mb-1">محاسبه قیمت طلای خود</h3>
                <p className="text-white/80 text-sm">با ماشین‌حساب دقیق ما</p>
              </div>
              <motion.div
                animate={{ rotate: [0, 15, -15, 0] }}
                transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
              >
                <Calculator size={32} className="text-white" />
              </motion.div>
            </motion.div>
          </Link>
          
          <Link to="/blog" className="group">
            <motion.div
              whileHover={{ y: -5, boxShadow: '0 20px 40px rgba(0,0,0,0.08)' }}
              className="bg-white border border-gray-200 rounded-2xl p-6 flex items-center justify-between transition-all h-full"
            >
              <div>
                <h3 className="text-[#1E3A5F] font-bold text-lg mb-1">مجله تخصصی طلا</h3>
                <p className="text-gray-500 text-sm">آموزش و تحلیل بازار</p>
              </div>
              <motion.div
                animate={{ x: [0, -5, 0] }}
                transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
              >
                <ArrowLeft size={32} className="text-[#C9A961]" />
              </motion.div>
            </motion.div>
          </Link>
        </motion.div>

      </div>
    </div>
  );
}

// ============================================
// 💎 کامپوننت کارت قیمت با انیمیشن‌های کامل
// ============================================
function PriceCard({ label, value, type, unit = 'تومان', flashKey }) {
  if (!value) return null;

  const getIcon = (type) => {
    switch (type) {
      case 'gold': return { Icon: Gem, color: 'text-[#C9A961]', bg: 'bg-[#C9A961]/10', ring: 'ring-[#C9A961]/30' };
      case 'mesghal': return { Icon: Scale, color: 'text-amber-600', bg: 'bg-amber-600/10', ring: 'ring-amber-500/30' };
      case 'coin': return { Icon: Coins, color: 'text-yellow-600', bg: 'bg-yellow-600/10', ring: 'ring-yellow-500/30' };
      case 'ounce': return { Icon: Globe, color: 'text-blue-600', bg: 'bg-blue-600/10', ring: 'ring-blue-500/30' };
      default: return { Icon: Banknote, color: 'text-emerald-600', bg: 'bg-emerald-600/10', ring: 'ring-emerald-500/30' };
    }
  };
  const { Icon, color, bg, ring } = getIcon(type);

  return (
    <motion.div variants={cardVariants}>
      <TiltCard intensity={6} className="h-full">
        <motion.div
          whileHover={{ borderColor: 'rgba(201,169,97,0.4)' }}
          className="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm transition-colors group relative overflow-hidden h-full"
        >
          {/* 🎬 افکت فلش قیمت هنگام آپدیت */}
          <AnimatePresence mode="wait">
            <motion.div
              key={flashKey}
              initial={{ opacity: 0.4, scale: 0.8 }}
              animate={{ opacity: 0, scale: 1.5 }}
              transition={{ duration: 0.8 }}
              className={`absolute inset-0 rounded-2xl pointer-events-none ${type === 'gold' || type === 'mesghal' || type === 'coin' ? 'bg-[#C9A961]' : 'bg-emerald-500'}`}
            />
          </AnimatePresence>

          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-3">
              <motion.div
                whileHover={{ scale: 1.15, rotate: 8 }}
                transition={{ type: 'spring', stiffness: 400 }}
                className={`w-10 h-10 rounded-full ${bg} flex items-center justify-center shrink-0 group-hover:ring-2 ${ring} transition-all`}
              >
                <Icon size={20} className={color} strokeWidth={1.5} />
              </motion.div>
              <p className="text-gray-500 text-xs font-medium line-clamp-1">{label}</p>
            </div>

            <motion.p
              className="text-lg font-bold text-[#1E3A5F] group-hover:text-[#C9A961] transition-colors"
              dir="ltr"
            >
              <CountUp end={value} duration={1.8} delay={0.2} />
            </motion.p>
            <span className="text-[10px] text-gray-400">{unit}</span>
          </div>
        </motion.div>
      </TiltCard>
    </motion.div>
  );
}

// 🦴 Skeleton Loading
function SkeletonCard() {
  return (
    <div className="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm">
      <div className="flex items-center gap-3 mb-3">
        <motion.div
          className="w-10 h-10 rounded-full bg-gray-200"
          animate={{ opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 1.5, repeat: Infinity }}
        />
        <motion.div
          className="h-3 w-20 bg-gray-200 rounded"
          animate={{ opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 1.5, repeat: Infinity, delay: 0.1 }}
        />
      </div>
      <motion.div
        className="h-6 w-32 bg-gray-200 rounded mb-2"
        animate={{ opacity: [0.5, 1, 0.5] }}
        transition={{ duration: 1.5, repeat: Infinity, delay: 0.2 }}
      />
      <motion.div
        className="h-2 w-10 bg-gray-200 rounded"
        animate={{ opacity: [0.5, 1, 0.5] }}
        transition={{ duration: 1.5, repeat: Infinity, delay: 0.3 }}
      />
    </div>
  );
}