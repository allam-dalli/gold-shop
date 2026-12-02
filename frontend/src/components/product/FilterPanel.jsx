import React from 'react';
import { Search } from 'lucide-react';
import { m, AnimatePresence } from 'framer-motion';

const GENDERS = [
  { id: 'all', label: 'همه' },
  { id: 'women', label: 'زنانه' },
  { id: 'men', label: 'مردانه' },
  { id: 'kids', label: 'بچگانه' },
  { id: 'unisex', label: 'یونیسکس' },
];

const KARATS = [
  { id: 'all', label: 'همه' },
  { id: '18', label: '۱۸ عیار' },
  { id: '21', label: '۲۱ عیار' },
  { id: '24', label: '۲۴ عیار' },
];

const formatInputNumber = (num) => (num ? Number(num).toLocaleString('en-US') : '');
const parseInputNumber = (str) => {
  const raw = String(str).replace(/[^\d]/g, '');
  return raw ? Number(raw) : 0;
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.08, delayChildren: 0.1 } },
};

const sectionVariants = {
  hidden: { opacity: 0, x: -20 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.4 } },
};

export default function FilterPanel({
  searchQuery, setSearchQuery,
  selectedCategory, setSelectedCategory,
  selectedGender, setSelectedGender,
  selectedKarat, setSelectedKarat,
  minPrice, setMinPrice,
  maxPrice, setMaxPrice,
  categories, categoriesLoading,
  onReset, hasActiveFilter,
  isGlass = false,
}) {
  const inputStyle = isGlass
    ? 'bg-white/40 backdrop-blur-md border-white/50 focus:bg-white/60'
    : 'bg-gray-50 focus:bg-white border-gray-200';
  
  const buttonStyle = (active) => isGlass
    ? active
      ? 'bg-[#1E3A5F] text-white border-[#1E3A5F] shadow-lg'
      : 'bg-white/40 text-gray-700 border-white/50 hover:bg-white/60'
    : active
      ? 'bg-[#1E3A5F] text-white border-[#1E3A5F] shadow-md'
      : 'bg-white text-gray-600 border-gray-200 hover:border-[#C9A961]';

  return (
    <m.div variants={containerVariants} initial="hidden" animate="visible" className="space-y-7">
      <m.div variants={sectionVariants}>
        <h3 className="text-sm font-bold text-[#1E3A5F] mb-3">جستجو</h3>
        <div className="relative">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="نام محصول..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            // 👇 تغییر text-sm به text-base برای جلوگیری از زوم
            className={`w-full h-11 pr-10 pl-3 rounded-xl border text-base text-gray-900 focus:border-[#C9A961] outline-none transition-colors ${inputStyle}`}
          />
        </div>
      </m.div>

      <m.div variants={sectionVariants}>
        <h3 className="text-sm font-bold text-[#1E3A5F] mb-3">بازه قیمت (تومان)</h3>
        <div className="flex flex-col gap-3">
          <div>
            <label className="text-xs text-gray-600 mb-1.5 block">حداقل قیمت</label>
            <input
              type="text"
              inputMode="numeric"
              value={formatInputNumber(minPrice)}
              onChange={(e) => setMinPrice(parseInputNumber(e.target.value))}
              placeholder="مثلاً 5,000,000"
              // 👇 تغییر text-sm به text-base
              className={`w-full h-10 px-3 rounded-lg border text-base text-gray-900 focus:border-[#C9A961] outline-none text-left transition-colors ${inputStyle}`}
              dir="ltr"
            />
          </div>
          <div>
            <label className="text-xs text-gray-600 mb-1.5 block">حداکثر قیمت</label>
            <input
              type="text"
              inputMode="numeric"
              value={formatInputNumber(maxPrice)}
              onChange={(e) => setMaxPrice(parseInputNumber(e.target.value))}
              placeholder="مثلاً 500,000,000"
              // 👇 تغییر text-sm به text-base
              className={`w-full h-10 px-3 rounded-lg border text-base text-gray-900 focus:border-[#C9A961] outline-none text-left transition-colors ${inputStyle}`}
              dir="ltr"
            />
          </div>
        </div>
        <p className="text-[10px] text-gray-500 mt-2">* خالی = بدون محدودیت</p>
      </m.div>

      <m.div variants={sectionVariants}>
        <h3 className="text-sm font-bold text-[#1E3A5F] mb-3">دسته‌بندی</h3>
        {categoriesLoading ? (
          <div className="space-y-2">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-9 bg-white/40 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : (
          <m.div variants={containerVariants} className="space-y-1">
            {categories.map((cat) => {
              const slug = cat.slug || 'all';
              const isActive = selectedCategory === slug;
              return (
                <m.button
                  key={slug}
                  variants={sectionVariants}
                  onClick={() => setSelectedCategory(slug)}
                  whileHover={{ x: 4 }}
                  className={`block w-full text-right px-3 py-2 rounded-lg text-sm transition-all border ${
                    isActive
                      ? 'bg-[#1E3A5F] text-white font-medium shadow-md border-[#1E3A5F]'
                      : isGlass
                        ? 'bg-white/40 text-gray-700 hover:bg-white/60 border-white/50'
                        : 'bg-white text-gray-600 hover:bg-gray-100 border-transparent'
                  }`}
                >
                  {cat.name}
                </m.button>
              );
            })}
          </m.div>
        )}
      </m.div>

      <m.div variants={sectionVariants}>
        <h3 className="text-sm font-bold text-[#1E3A5F] mb-3">جنسیت</h3>
        <div className="flex flex-wrap gap-2">
          {GENDERS.map((g) => (
            <m.button
              key={g.id}
              onClick={() => setSelectedGender(g.id)}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className={`px-3 py-1.5 rounded-lg text-sm transition-all border ${buttonStyle(selectedGender === g.id)}`}
            >
              {g.label}
            </m.button>
          ))}
        </div>
      </m.div>

      <m.div variants={sectionVariants}>
        <h3 className="text-sm font-bold text-[#1E3A5F] mb-3">عیار</h3>
        <div className="flex flex-wrap gap-2">
          {KARATS.map((k) => (
            <m.button
              key={k.id}
              onClick={() => setSelectedKarat(k.id)}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className={`px-3 py-1.5 rounded-lg text-sm transition-all border ${buttonStyle(selectedKarat === k.id)}`}
            >
              {k.label}
            </m.button>
          ))}
        </div>
      </m.div>

      <AnimatePresence>
        {hasActiveFilter && (
          <m.button
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            onClick={onReset}
            className={`w-full py-2.5 text-sm text-red-600 border rounded-xl hover:bg-red-100 transition-colors font-medium overflow-hidden ${
              isGlass ? 'bg-red-50/60 border-red-200/50 backdrop-blur-sm' : 'bg-red-50 border-red-100'
            }`}
          >
            پاک کردن همه فیلترها
          </m.button>
        )}
      </AnimatePresence>
    </m.div>
  );
}