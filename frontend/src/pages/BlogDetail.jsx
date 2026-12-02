import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Clock, Calendar, ArrowRight, ArrowLeft, Copy, Send, MessageCircle, BookOpen, Layers, ChevronRight, ChevronLeft, ChevronUp } from 'lucide-react';
import { m, AnimatePresence } from 'framer-motion';
import api from '../services/api';

export default function BlogDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const contentRef = useRef(null);
  const headerRef = useRef(null);

  const [article, setArticle] = useState(null);
  const [relatedArticles, setRelatedArticles] = useState([]);
  const [prevArticle, setPrevArticle] = useState(null);
  const [nextArticle, setNextArticle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [readingProgress, setReadingProgress] = useState(0);
  const [showScrollTop, setShowScrollTop] = useState(false);

  // 📥 دریافت مقاله + مقالات مرتبط + قبلی/بعدی
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      window.scrollTo(0, 0);
      try {
        // همه مقالات را بگیر
        const allRes = await api.get('/blog/articles/');
        const allArticles = allRes.data;
        
        // مقاله فعلی را پیدا کن
        const currentIndex = allArticles.findIndex(a => a.slug === slug);
        
        if (currentIndex === -1) {
          setError('مقاله‌ای با این آدرس یافت نشد.');
          setLoading(false);
          return;
        }

        // دریافت جزئیات کامل مقاله
        const res = await api.get(`/blog/articles/${slug}/`);
        setArticle(res.data);

        // مقاله قبلی و بعدی (با توجه به ترتیب نمایش در دیتابیس که جدیدترین‌ها اول هستند)
        setPrevArticle(currentIndex > 0 ? allArticles[currentIndex - 1] : null);
        setNextArticle(currentIndex < allArticles.length - 1 ? allArticles[currentIndex + 1] : null);

        // مقالات مرتبط از همان دسته
        const related = allArticles
          .filter(a => a.id !== res.data.id && a.category?.id === res.data.category?.id)
          .slice(0, 3);
        setRelatedArticles(related);

      } catch (err) {
        setError('خطا در دریافت مقاله.');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [slug]);

  // 📊 نوار پیشرفت مطالعه + دکمه بازگشت به بالا
  useEffect(() => {
    const handleScroll = () => {
      if (contentRef.current) {
        const el = contentRef.current;
        const total = el.scrollHeight - el.clientHeight;
        const scrolled = (window.scrollY - el.offsetTop + 200) / total;
        setReadingProgress(Math.min(100, Math.max(0, scrolled * 100)));
      }
      setShowScrollTop(window.scrollY > 600);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [article]);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const shareLinks = {
    telegram: `https://t.me/share/url?url=${encodeURIComponent(typeof window !== 'undefined' ? window.location.href : '')}&text=${encodeURIComponent(article?.title || '')}`,
    whatsapp: `https://wa.me/?text=${encodeURIComponent((article?.title || '') + ' ' + (typeof window !== 'undefined' ? window.location.href : ''))}`,
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleDateString('fa-IR', { year: 'numeric', month: 'long', day: 'numeric' });
  };

  // 📝 تبدیل متن به پاراگراف‌های متحرک
  const renderContent = (content) => {
    if (!content) return null;
    return content.split('\n').map((para, i) => {
      if (!para.trim()) return <div key={i} className="h-4" />;
      return (
        <m.p
          key={i}
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-50px" }}
          transition={{ duration: 0.5, delay: i * 0.05 }}
          className="mb-6 leading-[2] text-gray-300 text-[17px]"
        >
          {para}
        </m.p>
      );
    });
  };

  if (loading) {
    return (
      <div className="bg-[#0B0F19] min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-[#C9A961]/30 border-t-[#C9A961] rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-400">در حال بارگذاری مقاله...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-[#0B0F19] min-h-screen flex items-center justify-center px-6">
        <div className="text-center max-w-md">
          <Layers size={64} className="mx-auto text-gray-600 mb-6" />
          <h1 className="text-2xl font-bold text-white mb-3">مقاله پیدا نشد</h1>
          <p className="text-gray-400 mb-8">{error}</p>
          <button
            onClick={() => navigate('/blog')}
            className="inline-flex items-center gap-2 px-6 py-3 bg-[#C9A961] text-[#0B0F19] font-bold rounded-xl hover:bg-[#E5C158] transition-colors"
          >
            <ArrowRight size={18} />
            بازگشت به وبلاگ
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#0B0F19] min-h-screen relative">
      
      {/* 📊 نوار پیشرفت مطالعه */}
      <div className="fixed top-0 left-0 right-0 h-1 bg-[#121827] z-50">
        <m.div
          className="h-full bg-gradient-to-l from-[#C9A961] to-[#E5C158]"
          style={{ width: `${readingProgress}%` }}
          transition={{ duration: 0.1 }}
        />
      </div>

      {/* 🖼️ هدر مقاله */}
      <div ref={headerRef} className="relative h-[500px] md:h-[600px] overflow-hidden">
        <m.img
          initial={{ scale: 1.1 }}
          animate={{ scale: 1 }}
          transition={{ duration: 1.2, ease: "easeOut" }}
          src={article.image_url}
          alt={article.title}
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0F19] via-[#0B0F19]/70 to-[#0B0F19]/30" />
        
        {/* دکمه بازگشت */}
        <div className="absolute top-6 right-6 z-10">
          <Link
            to="/blog"
            className="inline-flex items-center gap-2 px-4 py-2 bg-white/10 backdrop-blur-md border border-white/20 rounded-xl text-white text-sm hover:bg-white/20 transition-all"
          >
            <ArrowRight size={16} />
            بازگشت به وبلاگ
          </Link>
        </div>

        {/* محتوای هدر */}
        <div className="absolute bottom-0 left-0 right-0 p-6 md:p-12">
          <div className="max-w-4xl mx-auto">
            <m.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
            >
              {article.category && (
                <m.span
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.5 }}
                  className="inline-block text-xs font-bold text-[#0B0F19] bg-[#C9A961] px-3 py-1.5 rounded-md mb-4"
                >
                  {article.category.name}
                </m.span>
              )}
              
              <h1 className="text-3xl md:text-5xl font-bold text-white leading-tight mb-6">
                {article.title}
              </h1>

              <div className="flex flex-wrap items-center gap-6 text-sm text-gray-300">
                <span className="flex items-center gap-2">
                  <Calendar size={16} className="text-[#C9A961]" />
                  {formatDate(article.created_at)}
                </span>
                <span className="flex items-center gap-2">
                  <Clock size={16} className="text-[#C9A961]" />
                  {article.read_time}
                </span>
                <span className="flex items-center gap-2">
                  <BookOpen size={16} className="text-[#C9A961]" />
                  گالری طلا
                </span>
              </div>
            </m.div>
          </div>
        </div>
      </div>

      {/* 📖 محتوای اصلی */}
      <div className="max-w-6xl mx-auto px-6 py-16">
        <div className="grid lg:grid-cols-[1fr_280px] gap-12">
          
          {/* ستون راست: متن */}
          <article ref={contentRef} className="min-w-0">
            
            {/* خلاصه */}
            <m.div
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 }}
              className="bg-[#121827] border-r-4 border-[#C9A961] rounded-r-2xl p-6 mb-10"
            >
              <p className="text-gray-200 text-lg leading-relaxed font-medium">
                {article.excerpt}
              </p>
            </m.div>

            {/* متن کامل */}
            <div>{renderContent(article.content)}</div>

            {/* 📤 اشتراک‌گذاری پایین */}
            <m.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="mt-16 pt-8 border-t border-white/10"
            >
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <p className="text-gray-400 text-sm">این مقاله برایتان مفید بود؟ با دوستانتان به اشتراک بگذارید.</p>
                
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    onClick={handleCopyLink}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                      copied
                        ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                        : 'bg-white/5 text-gray-300 border border-white/10 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Copy size={16} />
                    {copied ? 'کپی شد!' : 'کپی لینک'}
                  </button>
                  
                  <a href={shareLinks.telegram} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-2 px-4 py-2 bg-white/5 text-gray-300 border border-white/10 rounded-lg text-sm font-medium hover:bg-white/10 hover:text-white transition-all">
                    <Send size={16} /> تلگرام
                  </a>
                  
                  <a href={shareLinks.whatsapp} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-2 px-4 py-2 bg-white/5 text-gray-300 border border-white/10 rounded-lg text-sm font-medium hover:bg-white/10 hover:text-white transition-all">
                    <MessageCircle size={16} /> واتساپ
                  </a>
                </div>
              </div>
            </m.div>

          </article>

          {/* ستون چپ: سایدبار */}
          <aside className="hidden lg:block">
            <div className="sticky top-8 space-y-6">
              
              <div className="bg-[#121827] rounded-2xl border border-white/5 p-6">
                <h3 className="text-white font-bold mb-4 flex items-center gap-2">
                  <BookOpen size={18} className="text-[#C9A961]" />
                  درباره این مقاله
                </h3>
                <div className="space-y-3 text-sm">
                  <div className="flex items-center justify-between text-gray-400">
                    <span>دسته‌بندی</span>
                    <span className="text-[#C9A961] font-medium">{article.category?.name}</span>
                  </div>
                  <div className="flex items-center justify-between text-gray-400">
                    <span>تاریخ انتشار</span>
                    <span className="text-white">{formatDate(article.created_at)}</span>
                  </div>
                  <div className="flex items-center justify-between text-gray-400">
                    <span>زمان مطالعه</span>
                    <span className="text-white">{article.read_time}</span>
                  </div>
                </div>
              </div>

              <Link to="/blog"
                className="flex items-center justify-center gap-2 w-full h-12 bg-[#C9A961] text-[#0B0F19] font-bold rounded-xl hover:bg-[#E5C158] transition-colors">
                <ArrowRight size={18} />
                بازگشت به وبلاگ
              </Link>

            </div>
          </aside>

        </div>

        {/* 🧭 ناوبری مقاله قبلی/بعدی */}
        {(prevArticle || nextArticle) && (
          <m.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mt-16 pt-10 border-t border-white/10"
          >
            <div className="grid md:grid-cols-2 gap-6">
              
              {/* مقاله بعدی (سمت راست - چون RTL) */}
              {nextArticle ? (
                <Link to={`/blog/${nextArticle.slug}`} className="group">
                  <div className="bg-[#121827] border border-white/5 hover:border-[#C9A961]/40 rounded-2xl p-6 h-full transition-all duration-300 hover:bg-[#161C2C]">
                    <div className="flex items-center gap-2 text-xs text-[#C9A961] mb-3">
                      <ChevronLeft size={16} />
                      <span className="font-bold">مقاله بعدی</span>
                    </div>
                    <h3 className="text-white font-bold leading-relaxed mb-2 group-hover:text-[#C9A961] transition-colors line-clamp-2">
                      {nextArticle.title}
                    </h3>
                    <div className="flex items-center gap-2 text-xs text-gray-500 mt-3">
                      <Clock size={12} />
                      {nextArticle.read_time}
                    </div>
                  </div>
                </Link>
              ) : <div />}

              {/* مقاله قبلی (سمت چپ) */}
              {prevArticle ? (
                <Link to={`/blog/${prevArticle.slug}`} className="group">
                  <div className="bg-[#121827] border border-white/5 hover:border-[#C9A961]/40 rounded-2xl p-6 h-full transition-all duration-300 hover:bg-[#161C2C] text-left">
                    <div className="flex items-center gap-2 text-xs text-[#C9A961] mb-3 justify-end">
                      <span className="font-bold">مقاله قبلی</span>
                      <ChevronRight size={16} />
                    </div>
                    <h3 className="text-white font-bold leading-relaxed mb-2 group-hover:text-[#C9A961] transition-colors line-clamp-2">
                      {prevArticle.title}
                    </h3>
                    <div className="flex items-center gap-2 text-xs text-gray-500 mt-3 justify-end">
                      <Clock size={12} />
                      {prevArticle.read_time}
                    </div>
                  </div>
                </Link>
              ) : <div />}

            </div>
          </m.div>
        )}

        {/* 🔗 مقالات مرتبط */}
        {relatedArticles.length > 0 && (
          <div className="mt-20 pt-12 border-t border-white/10">
            <h2 className="text-2xl font-bold text-white mb-8 text-center">
              مقالات مرتبط
            </h2>
            
            <div className="grid md:grid-cols-3 gap-6">
              {relatedArticles.map((rel, idx) => (
                <m.div
                  key={rel.id}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: idx * 0.1 }}
                >
                  <Link to={`/blog/${rel.slug}`} className="block group h-full">
                    <div className="bg-[#121827] rounded-2xl overflow-hidden border border-white/5 hover:border-[#C9A961]/30 transition-all duration-300 h-full flex flex-col">
                      <div className="relative h-40 overflow-hidden">
                        <img src={rel.image_url} alt={rel.title}
                          className="w-full h-full object-cover opacity-70 group-hover:opacity-100 group-hover:scale-105 transition-all duration-500" />
                      </div>
                      <div className="p-5 flex-1 flex flex-col">
                        <span className="text-[#C9A961] text-xs font-medium mb-2">{rel.category?.name}</span>
                        <h3 className="text-white font-bold leading-relaxed mb-3 line-clamp-2 group-hover:text-[#C9A961] transition-colors">
                          {rel.title}
                        </h3>
                        <div className="flex items-center gap-2 text-xs text-gray-500 mt-auto pt-3 border-t border-white/5">
                          <Clock size={12} />
                          {rel.read_time}
                        </div>
                      </div>
                    </div>
                  </Link>
                </m.div>
              ))}
            </div>
          </div>
        )}

      </div>

      {/* ⬆️ دکمه بازگشت به بالا (شناور) */}
      <AnimatePresence>
        {showScrollTop && (
          <m.button
            initial={{ opacity: 0, scale: 0.8, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 20 }}
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="fixed bottom-8 left-8 w-12 h-12 rounded-full bg-[#C9A961] text-[#0B0F19] flex items-center justify-center shadow-2xl hover:bg-[#E5C158] transition-colors z-40"
          >
            <ChevronUp size={24} />
          </m.button>
        )}
      </AnimatePresence>

    </div>
  );
}