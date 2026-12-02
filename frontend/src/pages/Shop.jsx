import React, { useState, useEffect, useMemo } from 'react';
import { Filter, X, SlidersHorizontal, Package, GitCompare, Sparkles, TrendingUp, Gem } from 'lucide-react';
import { m, AnimatePresence } from 'framer-motion';
import api from '../services/api';
import useGoldPrice from '../hooks/useGoldPrice';
import ProductCard from '../components/product/ProductCard';
import FilterPanel from '../components/product/FilterPanel';
import CompareDrawer from '../components/product/CompareDrawer';
import CountUp from '../components/ui/CountUp';
import CanvasParticles from '../components/ui/CanvasParticles'; // 👈 جدید

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.06, delayChildren: 0.1 } },
};

// 🌌 لکه‌های نورانی پس‌زمینه (برای دادن حس رنگی و عمق)
const BackgroundGlow = () => (
  <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
    <m.div 
      className="absolute top-[-10%] right-[-10%] w-[600px] h-[600px] rounded-full bg-[#C9A961]/10 blur-[120px]"
      animate={{ scale: [1, 1.2, 1], opacity: [0.5, 0.8, 0.5] }}
      transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
    />
    <m.div 
      className="absolute bottom-[-10%] left-[-10%] w-[700px] h-[700px] rounded-full bg-[#1E3A5F]/5 blur-[120px]"
      animate={{ scale: [1, 1.1, 1], opacity: [0.4, 0.7, 0.4] }}
      transition={{ duration: 12, repeat: Infinity, ease: "easeInOut", delay: 2 }}
    />
  </div>
);

export default function Shop() {
  const { goldRate } = useGoldPrice();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([{ id: 'all', name: 'همه محصولات', slug: '' }]);
  const [loading, setLoading] = useState(true);
  const [categoriesLoading, setCategoriesLoading] = useState(true);

  const [selectedGender, setSelectedGender] = useState('all');
  const [selectedKarat, setSelectedKarat] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [minPrice, setMinPrice] = useState(0);
  const [maxPrice, setMaxPrice] = useState(0);
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const [compareIds, setCompareIds] = useState([]);
  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const [playingVideoId, setPlayingVideoId] = useState(null);

  useEffect(() => {
    return () => setPlayingVideoId(null);
  }, []);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await api.get('/products/categories/');
        setCategories([{ id: 'all', name: 'همه محصولات', slug: '' }, ...res.data]);
      } catch (err) {
        console.error(err);
      } finally {
        setCategoriesLoading(false);
      }
    };
    fetchCategories();
  }, []);

  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (selectedGender !== 'all') params.append('gender', selectedGender);
        if (selectedKarat !== 'all') params.append('karat', selectedKarat);
        if (selectedCategory !== 'all' && selectedCategory) params.append('category', selectedCategory);
        if (searchQuery.trim()) params.append('search', searchQuery.trim());
        const res = await api.get(`/products/?${params.toString()}`);
        setProducts(res.data);
      } catch (err) {
        console.error(err);
        setProducts([]);
      } finally {
        setLoading(false);
      }
    };
    const timer = setTimeout(fetchProducts, 300);
    return () => clearTimeout(timer);
  }, [selectedGender, selectedKarat, selectedCategory, searchQuery]);

  useEffect(() => {
    const sync = () => {
      const ids = JSON.parse(localStorage.getItem('compare_list') || '[]');
      setCompareIds(ids);
    };
    sync();
    window.addEventListener('compareUpdated', sync);
    return () => window.removeEventListener('compareUpdated', sync);
  }, []);

  const displayProducts = useMemo(() => {
    return products.filter((p) => {
      const weight = p.min_weight || 0;
      const gv = weight * (goldRate / 18) * p.karat;
      const mc = gv * (p.making_charge_percent / 100);
      const pr = (gv + mc) * (p.profit_percent / 100);
      const vat = (gv + mc + pr) * 0.09;
      const total = gv + mc + pr + vat;
      if (minPrice > 0 && total < minPrice) return false;
      if (maxPrice > 0 && total > maxPrice) return false;
      return true;
    });
  }, [products, minPrice, maxPrice, goldRate]);

  const compareProducts = useMemo(() => {
    return products.filter((p) => compareIds.includes(p.id));
  }, [products, compareIds]);

  const hasActiveFilter =
    selectedGender !== 'all' ||
    selectedKarat !== 'all' ||
    (selectedCategory !== 'all' && selectedCategory) ||
    searchQuery.trim() !== '' ||
    minPrice > 0 ||
    maxPrice > 0;

  const resetFilters = () => {
    setSelectedGender('all');
    setSelectedKarat('all');
    setSelectedCategory('all');
    setSearchQuery('');
    setMinPrice(0);
    setMaxPrice(0);
  };

  const handleClearCompare = () => {
    localStorage.setItem('compare_list', '[]');
    window.dispatchEvent(new Event('compareUpdated'));
    setIsCompareOpen(false);
  };

  const filterProps = {
    searchQuery, setSearchQuery,
    selectedCategory, setSelectedCategory,
    selectedGender, setSelectedGender,
    selectedKarat, setSelectedKarat,
    minPrice, setMinPrice,
    maxPrice, setMaxPrice,
    categories, categoriesLoading,
    onReset: resetFilters,
    hasActiveFilter,
  };

  return (
    // 🌟 پس‌زمینه گرادیانت رنگی‌تر
    <div className="bg-gradient-to-br from-[#F8F6F0] via-[#FAFAF8] to-[#F0EDE4] min-h-screen relative">
      
      <BackgroundGlow />
      <CanvasParticles /> {/* 👈 جایگزین GoldenParticles شد */}

      {/* هیرو */}
      <section className="relative overflow-hidden py-16 md:py-24 mb-8 z-10">
        <div className="max-w-7xl mx-auto px-6 relative">
          <m.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center"
          >
            <m.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2, type: 'spring' }}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/70 backdrop-blur-md border border-[#C9A961]/30 text-[#1E3A5F] text-xs font-medium mb-6 shadow-sm"
            >
              <m.div animate={{ rotate: [0, 15, -15, 0] }} transition={{ duration: 3, repeat: Infinity }}>
                <Sparkles size={14} className="text-[#C9A961]" />
              </m.div>
              <span>مجموعه لوکس طلا</span>
            </m.div>

            <m.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="text-4xl md:text-6xl font-bold text-[#1E3A5F] mb-4 leading-tight"
            >
              زیبایی در{' '}
              <span className="relative inline-block">
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#C9A961] via-[#E5C158] to-[#C9A961]">
                  هر گرم
                </span>
                <m.span
                  className="absolute -bottom-2 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-[#C9A961] to-transparent rounded-full"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ delay: 0.8, duration: 1 }}
                />
              </span>
            </m.h1>

            <m.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="text-gray-500 text-base md:text-lg max-w-2xl mx-auto mb-8"
            >
              مجموعه‌ای از زیباترین طراحی‌های طلا با قیمت شفاف و فاکتور رسمی
            </m.p>

            <m.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7 }}
              className="inline-flex flex-wrap justify-center gap-6 md:gap-12 bg-white/60 backdrop-blur-xl border border-white/60 rounded-2xl px-8 py-4 shadow-xl shadow-[#C9A961]/5"
            >
              <div className="text-center">
                <div className="flex items-center gap-2 text-2xl md:text-3xl font-bold text-[#1E3A5F]">
                  <Gem size={20} className="text-[#C9A961]" />
                  <CountUp end={displayProducts.length} duration={1.5} />
                </div>
                <div className="text-xs text-gray-500 mt-1">محصول موجود</div>
              </div>
              <div className="w-px bg-gray-200" />
              <div className="text-center">
                <div className="flex items-center gap-2 text-2xl md:text-3xl font-bold text-[#1E3A5F]">
                  <TrendingUp size={20} className="text-[#C9A961]" />
                  <span>۹۹٪</span>
                </div>
                <div className="text-xs text-gray-500 mt-1">رضایت مشتریان</div>
              </div>
              <div className="w-px bg-gray-200" />
              <div className="text-center">
                <div className="flex items-center gap-2 text-2xl md:text-3xl font-bold text-[#1E3A5F]">
                  <Sparkles size={20} className="text-[#C9A961]" />
                  <span>۱۰۰٪</span>
                </div>
                <div className="text-xs text-gray-500 mt-1">فاکتور رسمی</div>
              </div>
            </m.div>
          </m.div>
        </div>
      </section>

      {/* محصولات */}
      <div className="max-w-7xl mx-auto px-6 pb-12 relative z-10">
        <div className="flex gap-8 items-start">
          
          {/* 👇 سایدبار فیلتر */}
          <m.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="hidden lg:block w-64 shrink-0"
          >
            <div className="sticky top-24 bg-white/70 backdrop-blur-2xl rounded-3xl border border-white/60 shadow-xl shadow-[#C9A961]/10 overflow-hidden">
              <div className="flex items-center gap-2 px-6 py-5 border-b border-gray-100/60 bg-white/30">
                <m.div animate={{ rotate: [0, 10, -10, 0] }} transition={{ duration: 4, repeat: Infinity }}>
                  <Filter size={18} className="text-[#C9A961]" />
                </m.div>
                <h2 className="font-bold text-[#1E3A5F]">فیلترها</h2>
              </div>
              <div className="p-6 max-h-[calc(100vh-220px)] overflow-y-auto custom-scrollbar">
                <FilterPanel {...filterProps} />
              </div>
            </div>
          </m.div>

          <div className={`flex-1 min-w-0 ${compareIds.length > 0 ? 'pb-24 lg:pb-0' : ''}`}>
            <m.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="flex items-center justify-between mb-6 pb-4 border-b border-gray-200/50"
            >
              <div className="flex items-baseline gap-2">
                <span className="text-sm text-gray-500">نمایش</span>
                <m.span
                  key={displayProducts.length}
                  initial={{ scale: 1.3, color: '#C9A961' }}
                  animate={{ scale: 1, color: '#1E3A5F' }}
                  className="text-lg font-bold"
                >
                  {loading ? '...' : displayProducts.length.toLocaleString('fa-IR')}
                </m.span>
                <span className="text-sm text-gray-500">محصول</span>
              </div>
              <m.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setIsFilterOpen(true)}
                className="lg:hidden flex items-center gap-2 px-4 py-2 bg-white/70 backdrop-blur-md border border-white/60 rounded-xl text-sm font-medium text-[#1E3A5F] shadow-sm"
              >
                <SlidersHorizontal size={16} />
                فیلترها
                {hasActiveFilter && <span className="w-2 h-2 rounded-full bg-[#C9A961] animate-pulse" />}
              </m.button>
            </m.div>

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
                {[...Array(6)].map((_, i) => (
                  <m.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
                    className="bg-white/60 backdrop-blur-md rounded-3xl border border-white/40 overflow-hidden shadow-sm">
                    <div className="aspect-square bg-gray-200/50 animate-pulse" />
                    <div className="p-5 space-y-3">
                      <div className="h-4 bg-gray-200/50 rounded w-3/4 animate-pulse" />
                      <div className="h-3 bg-gray-200/50 rounded w-1/2 animate-pulse" />
                      <div className="h-6 bg-gray-200/50 rounded w-full mt-4 animate-pulse" />
                    </div>
                  </m.div>
                ))}
              </div>
            ) : displayProducts.length === 0 ? (
              <m.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                className="text-center py-20 bg-white/70 backdrop-blur-md rounded-3xl border border-gray-200 shadow-lg">
                <m.div animate={{ y: [0, -10, 0] }} transition={{ duration: 2, repeat: Infinity }} className="inline-block">
                  <Package size={56} className="text-gray-300 mb-4" strokeWidth={1} />
                </m.div>
                <h3 className="text-lg font-bold text-gray-600 mb-2">محصولی یافت نشد</h3>
                <p className="text-gray-400 text-sm mb-6">با تغییر فیلترها دوباره تلاش کنید.</p>
                {hasActiveFilter && (
                  <m.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={resetFilters}
                    className="px-6 py-2.5 bg-[#1E3A5F] text-white rounded-xl text-sm font-medium hover:bg-[#152A45] shadow-lg">
                    پاک کردن فیلترها
                  </m.button>
                )}
              </m.div>
            ) : (
              <m.div variants={containerVariants} initial="hidden" animate="visible"
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
                {displayProducts.map((product, idx) => (
                  <ProductCard key={product.id} product={product} goldRate={goldRate} index={idx}
                    playingVideoId={playingVideoId} setPlayingVideoId={setPlayingVideoId} />
                ))}
              </m.div>
            )}
          </div>
        </div>
      </div>

      {/* فیلتر موبایل */}
      <AnimatePresence>
        {isFilterOpen && (
          <>
            <m.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setIsFilterOpen(false)}
              className="fixed inset-0 bg-black/30 backdrop-blur-md z-50 lg:hidden"
            />
            <m.div
              initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 250, damping: 28 }}
              className="fixed top-0 right-0 bottom-0 w-[85%] max-w-sm z-50 flex flex-col lg:hidden rounded-l-3xl overflow-hidden border-l border-white/50"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.15)',
                backdropFilter: 'blur(30px) saturate(180%)',
                WebkitBackdropFilter: 'blur(30px) saturate(180%)',
                boxShadow: '-20px 0 60px rgba(30, 58, 95, 0.15), inset 1px 0 0 rgba(255, 255, 255, 0.6)',
              }}
            >
              <div className="flex items-center justify-between p-5 border-b border-white/30" style={{ backgroundColor: 'rgba(255, 255, 255, 0.1)' }}>
                <div className="flex items-center gap-2">
                  <Filter size={18} className="text-[#C9A961]" />
                  <h2 className="font-bold text-[#1E3A5F]">فیلترها</h2>
                </div>
                <m.button whileTap={{ scale: 0.9 }} onClick={() => setIsFilterOpen(false)}
                  className="w-10 h-10 rounded-full bg-white/40 hover:bg-white/70 flex items-center justify-center text-[#1E3A5F] border border-white/30">
                  <X size={18} />
                </m.button>
              </div>
              <div className="flex-1 overflow-y-auto p-5 custom-scrollbar">
                <FilterPanel {...filterProps} isGlass={true} />
              </div>
              <div className="p-4 border-t border-white/30" style={{ backgroundColor: 'rgba(255, 255, 255, 0.1)' }}>
                <m.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={() => setIsFilterOpen(false)}
                  className="w-full h-12 bg-[#1E3A5F] text-white font-bold rounded-xl hover:bg-[#152A45] shadow-lg">
                  مشاهده {displayProducts.length.toLocaleString('fa-IR')} محصول
                </m.button>
              </div>
            </m.div>
          </>
        )}
      </AnimatePresence>

      {/* دکمه شناور مقایسه */}
      <AnimatePresence>
        {compareIds.length > 0 && (
          <m.button
            initial={{ scale: 0, opacity: 0, y: 50 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0, opacity: 0, y: 50 }}
            whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
            onClick={() => setIsCompareOpen(true)}
            className="fixed z-40 h-14 px-5 rounded-full bg-[#1E3A5F] text-white shadow-2xl flex items-center gap-3 font-bold border border-[#C9A961]/40 bottom-6 left-1/2 -translate-x-1/2 lg:left-auto lg:right-6 lg:translate-x-0"
          >
            <m.div animate={{ rotate: [0, 10, -10, 0] }} transition={{ duration: 2, repeat: Infinity }} className="relative">
              <GitCompare size={22} />
              <span className="absolute -top-2 -right-2 bg-[#C9A961] text-[#1E3A5F] text-[10px] w-5 h-5 rounded-full flex items-center justify-center border-2 border-[#1E3A5F] font-bold">
                {compareIds.length}
              </span>
            </m.div>
            <span className="text-sm">مقایسه محصولات</span>
          </m.button>
        )}
      </AnimatePresence>

      <CompareDrawer isOpen={isCompareOpen} onClose={() => setIsCompareOpen(false)}
        products={compareProducts} goldRate={goldRate} onClear={handleClearCompare} />
    </div>
  );
}