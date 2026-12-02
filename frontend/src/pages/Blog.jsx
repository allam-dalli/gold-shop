import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Search, ArrowRight, ArrowLeft, Sparkles, TrendingUp, Layers } from 'lucide-react';
import { m, AnimatePresence } from 'framer-motion';
import api from '../services/api'; // 👈 اضافه کردن API

// دسته‌بندی‌ها فعلاً ثابت هستند (بعداً می‌توانیم آن‌ها را هم از دیتابیس بگیریم)
const CATEGORIES = ['همه', 'تکنولوژی', 'امنیت', 'طراحی', 'هوش مصنوعی', 'آینده‌نگری'];

const sliderVariants = {
  enter: (direction) => ({ x: direction > 0 ? 1000 : -1000, opacity: 0 }),
  center: { zIndex: 1, x: 0, opacity: 1 },
  exit: (direction) => ({ zIndex: 0, x: direction < 0 ? 1000 : -1000, opacity: 0 })
};

const gridVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.12, delayChildren: 0.1 }
  }
};

const cardVariants = {
  hidden: { opacity: 0, y: 30 },
  show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 250, damping: 20 } }
};

export default function Blog() {
  const [activeCategory, setActiveCategory] = useState('همه');
  const [searchQuery, setSearchQuery] = useState('');
  const containerRef = useRef(null);

  // 👇 استیت‌های مربوط به دیتابیس
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);

  const [[page, direction], setPage] = useState([0, 0]);
  const [isHovered, setIsHovered] = useState(false);

  // 🌟 افکت هاله طلایی
  const handleMouseMove = (e) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    containerRef.current.style.setProperty('--mouse-x', `${x}px`);
    containerRef.current.style.setProperty('--mouse-y', `${y}px`);
  };

  // 👇 دریافت داده‌ها از بک‌اند
  useEffect(() => {
    const fetchArticles = async () => {
      try {
        const res = await api.get('/blog/articles/');
        setArticles(res.data);
      } catch (error) {
        console.error("خطا در دریافت مقالات:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchArticles();
  }, []);

  // فیلتر کردن داده‌های دریافتی
  const filteredArticles = articles.filter((article) => {
    const matchCategory = activeCategory === 'همه' || (article.category && article.category.name === activeCategory);
    const matchSearch = article.title.includes(searchQuery) || article.excerpt.includes(searchQuery);
    return matchCategory && matchSearch;
  });

  const galleryArticles = filteredArticles.slice(0, 3);
  const gridArticles = filteredArticles.slice(3);

  const imageIndex = galleryArticles.length > 0 ? Math.abs(page % galleryArticles.length) : 0;

  const paginate = (newDirection) => {
    if (galleryArticles.length === 0) return;
    setPage([page + newDirection, newDirection]);
  };

  // ⏱️ تایمر خودکار
  useEffect(() => {
    if (isHovered || galleryArticles.length <= 1) return;
    const timer = setInterval(() => {
      paginate(1);
    }, 5000);
    return () => clearInterval(timer);
  }, [page, isHovered, galleryArticles.length]);

  // 👇 حالت لودینگ
  if (loading) {
    return (
      <div className="bg-[#0B0F19] min-h-screen flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-[#C9A961]/30 border-t-[#C9A961] rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div 
      ref={containerRef}
      onMouseMove={handleMouseMove}
      className="bg-[#0B0F19] min-h-screen py-20 relative overflow-hidden group selection:bg-[#C9A961]/30"
    >
      <div 
        className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-500 opacity-0 group-hover:opacity-100"
        style={{
          background: `radial-gradient(700px circle at var(--mouse-x, 50%) var(--mouse-y, 50%), rgba(201, 169, 97, 0.18), transparent 40%)`
        }}
      />

      <div className="max-w-7xl mx-auto px-6 relative z-10">
        
        <div className="text-center mb-16">
          <m.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#121827] border border-white/5 text-[#C9A961] text-xs font-medium mb-6"
          >
            <Sparkles size={14} />
            <span>مجله تخصصی آینده طلا</span>
          </m.div>
          <m.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-4xl md:text-5xl font-bold text-white mb-6 tracking-tight"
          >
            فراتر از <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#E5C158] to-[#C9A961]">درخشش</span>
          </m.h1>
          <m.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-gray-400 max-w-2xl mx-auto text-lg"
          >
            کاوشی در تقاطع طلا، فناوری و آینده‌ای که در آن سرمایه‌گذاری شکل جدیدی به خود می‌گیرد.
          </m.p>
        </div>

        <m.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="flex flex-col lg:flex-row justify-between items-center gap-6 mb-12 bg-[#121827] p-3 rounded-2xl border border-white/5 relative z-20"
        >
          <div className="flex flex-wrap justify-center gap-2 w-full lg:w-auto">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => {
                  setActiveCategory(cat);
                  setPage([0, 0]);
                }}
                className={`relative px-5 py-2.5 rounded-xl text-sm font-medium transition-colors duration-300 ${
                  activeCategory === cat ? 'text-[#0B0F19]' : 'text-gray-400 hover:text-white'
                }`}
              >
                {activeCategory === cat && (
                  <m.div
                    layoutId="active-category-pill"
                    className="absolute inset-0 bg-[#C9A961] rounded-xl shadow-[0_0_15px_rgba(201,169,97,0.3)] -z-10"
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  />
                )}
                <span className="relative z-10">{cat}</span>
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
            <input
              type="text"
              placeholder="جستجو در مقالات..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage([0, 0]);
              }}
              className="w-full h-11 pr-11 pl-4 rounded-xl bg-[#0B0F19] border border-white/10 text-white placeholder:text-gray-600 focus:outline-none focus:border-[#C9A961]/50 transition-colors"
            />
          </div>
        </m.div>

        <AnimatePresence mode="wait">
          <m.div
            key={activeCategory + searchQuery}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.4, ease: "easeInOut" }}
          >
            {filteredArticles.length === 0 ? (
              <div className="text-center py-32 bg-[#121827] rounded-3xl border border-white/5">
                <Layers size={48} className="mx-auto text-gray-600 mb-4" />
                <h3 className="text-xl font-bold text-gray-400">مقاله‌ای یافت نشد</h3>
              </div>
            ) : (
              <div className="space-y-16">
                
                {galleryArticles.length > 0 && (
                  <div 
                    className="relative w-full h-[500px] md:h-[450px] rounded-[2rem] overflow-hidden border border-white/10 shadow-2xl bg-[#121827]"
                    onMouseEnter={() => setIsHovered(true)}
                    onMouseLeave={() => setIsHovered(false)}
                  >
                    <AnimatePresence initial={false} custom={direction}>
                      <m.div
                        key={page}
                        custom={direction}
                        variants={sliderVariants}
                        initial="enter"
                        animate="center"
                        exit="exit"
                        transition={{
                          x: { type: "spring", stiffness: 300, damping: 30 },
                          opacity: { duration: 0.3 }
                        }}
                        drag="x"
                        dragConstraints={{ left: 0, right: 0 }}
                        dragElastic={1}
                        onDragEnd={(e, { offset, velocity }) => {
                          const swipe = Math.abs(offset.x) * velocity.x;
                          if (swipe < -10000) paginate(1);
                          else if (swipe > 10000) paginate(-1);
                        }}
                        className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing"
                      >
                        <img
                          src={galleryArticles[imageIndex].image_url}
                          alt={galleryArticles[imageIndex].title}
                          className="absolute inset-0 w-full h-full object-cover opacity-60 pointer-events-none"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0F19] via-[#0B0F19]/80 to-transparent pointer-events-none" />
                        
                        <div className="absolute bottom-0 left-0 right-0 p-6 md:p-12 lg:px-24 flex flex-col justify-end pointer-events-none">
                          <div className="flex items-center gap-3 mb-4">
                            <span className="flex items-center gap-1 text-xs font-bold text-[#0B0F19] bg-[#C9A961] px-3 py-1 rounded-md">
                              <TrendingUp size={14} /> مقاله ویژه
                            </span>
                            <span className="text-xs text-gray-300 bg-black/50 backdrop-blur-md px-3 py-1 rounded-md border border-white/10">
                              {galleryArticles[imageIndex].category?.name}
                            </span>
                          </div>
                          
                          <h2 className="text-2xl md:text-4xl font-bold text-white mb-4 line-clamp-2 leading-tight">
                            {galleryArticles[imageIndex].title}
                          </h2>
                          
                          <p className="text-gray-300 text-sm md:text-base mb-8 max-w-2xl line-clamp-2">
                            {galleryArticles[imageIndex].excerpt}
                          </p>

                          <div className="flex items-center justify-between mt-auto">
                            <Link 
                              to={`/blog/${galleryArticles[imageIndex].slug}`}
                              className="pointer-events-auto inline-flex items-center gap-2 px-6 py-3 bg-[#C9A961] text-[#0B0F19] font-bold text-sm rounded-xl hover:bg-[#E5C158] transition-colors"
                            >
                              خواندن مقاله <ArrowRight size={16} />
                            </Link>
                            <div className="flex items-center gap-4 text-xs text-gray-400">
                              <span className="flex items-center gap-1"><Clock size={14} /> {galleryArticles[imageIndex].read_time}</span>
                            </div>
                          </div>
                        </div>
                      </m.div>
                    </AnimatePresence>

                    <div className="absolute top-1/2 -translate-y-1/2 left-4 right-4 hidden lg:flex justify-between pointer-events-none z-10">
                      <button onClick={() => paginate(1)} className="pointer-events-auto w-12 h-12 rounded-full bg-black/30 backdrop-blur-md border border-white/20 flex items-center justify-center text-white hover:bg-[#C9A961] hover:text-[#0B0F19] hover:border-[#C9A961] transition-all">
                        <ArrowRight size={24} />
                      </button>
                      <button onClick={() => paginate(-1)} className="pointer-events-auto w-12 h-12 rounded-full bg-black/30 backdrop-blur-md border border-white/20 flex items-center justify-center text-white hover:bg-[#C9A961] hover:text-[#0B0F19] hover:border-[#C9A961] transition-all">
                        <ArrowLeft size={24} />
                      </button>
                    </div>

                    <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-2 z-10">
                      {galleryArticles.map((_, idx) => (
                        <button
                          key={idx}
                          onClick={() => {
                            const dir = idx > imageIndex ? 1 : -1;
                            setPage([page + (idx - imageIndex), dir]);
                          }}
                          className={`h-1.5 rounded-full transition-all duration-300 ${
                            idx === imageIndex ? 'bg-[#C9A961] w-8' : 'bg-white/30 hover:bg-white/60 w-2'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {gridArticles.length > 0 && (
                  <div>
                    <h3 className="text-xl font-bold text-white mb-6 border-r-4 border-[#C9A961] pr-3">آخرین مقالات</h3>
                    
                    <m.div 
                      variants={gridVariants}
                      initial="hidden"
                      animate="show"
                      className="grid md:grid-cols-2 lg:grid-cols-3 gap-6"
                    >
                      {gridArticles.map((article) => (
                        <m.div variants={cardVariants} key={article.id}>
                          <Link to={`/blog/${article.slug}`} className="block group h-full">
                            <div className="bg-[#121827] rounded-2xl overflow-hidden border border-white/5 hover:border-[#C9A961]/30 hover:bg-[#161C2C] transition-all duration-300 h-full flex flex-col">
                              <div className="relative h-48 overflow-hidden shrink-0">
                                <img
                                  src={article.image_url}
                                  alt={article.title}
                                  className="w-full h-full object-cover opacity-70 group-hover:opacity-100 group-hover:scale-105 transition-all duration-500"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-[#121827] to-transparent opacity-60" />
                              </div>

                              <div className="p-5 flex flex-col flex-1">
                                <div className="flex items-center gap-3 text-[11px] text-gray-500 mb-3">
                                  <span className="text-[#C9A961] bg-[#C9A961]/10 px-2 py-0.5 rounded border border-[#C9A961]/20">{article.category?.name}</span>
                                  <span className="flex items-center gap-1"><Clock size={12} /> {article.read_time}</span>
                                </div>
                                <h3 className="text-lg font-bold text-white leading-relaxed mb-2 group-hover:text-[#C9A961] transition-colors line-clamp-2">
                                  {article.title}
                                </h3>
                                <p className="text-sm text-gray-400 leading-relaxed mb-4 line-clamp-2 flex-1">
                                  {article.excerpt}
                                </p>
                                
                                <div className="flex items-center text-xs text-[#C9A961] font-bold mt-auto pt-3 border-t border-white/5">
                                  <span className="flex items-center gap-1 group-hover:-translate-x-1 transition-transform">
                                    مطالعه بیشتر <ArrowRight size={14} />
                                  </span>
                                </div>
                              </div>
                            </div>
                          </Link>
                        </m.div>
                      ))}
                    </m.div>
                  </div>
                )}
              </div>
            )}
          </m.div>
        </AnimatePresence>

      </div>
    </div>
  );
}