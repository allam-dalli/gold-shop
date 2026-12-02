import React, { useState, useEffect, useRef, memo } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Gem, Play, Pause, GitCompare, Loader2, Eye, AlertCircle } from 'lucide-react';
import { m, useMotionValue, useTransform, useSpring } from 'framer-motion';

const PLACEHOLDER_GRADIENT = 'bg-gradient-to-br from-[#F5EDD8] to-[#E8D9B0]';

const formatPrice = (num) => {
  if (num == null || isNaN(num)) return '۰';
  return Math.round(Number(num)).toLocaleString('fa-IR');
};

const formatWeight = (num) => {
  if (num == null || isNaN(num)) return '۰';
  return Number(num).toLocaleString('fa-IR', { maximumFractionDigits: 2 });
};

const getVariants = (p) => {
  if (!p || !Array.isArray(p.variants)) return [];
  return p.variants.filter((v) => v.is_active !== false);
};

const getWeights = (p) =>
  getVariants(p)
    .map((v) => Number(v.weight))
    .filter((w) => !isNaN(w) && w > 0);

const getTotalStock = (p) =>
  getVariants(p).reduce((s, v) => s + (Number(v.stock) || 0), 0);

const getMainImage = (p) => {
  if (p?.main_image) return p.main_image;
  if (!p || !Array.isArray(p.images) || !p.images.length) return null;
  const main = p.images.find((i) => i.is_main) || p.images[0];
  return main?.image_url || main?.url || main?.image || null;
};

const getMinPrice = (p, goldRate) => {
  if (!goldRate) return null;

  const weights = getWeights(p);
  const minWeight = weights.length
    ? Math.min(...weights)
    : p?.min_weight != null
    ? Number(p.min_weight)
    : null;

  if (!minWeight || isNaN(minWeight)) return null;

  const karat = Number(p.karat) || 18;
  const goldValue = minWeight * (goldRate / 18) * karat;
  const making = goldValue * ((parseFloat(p.making_charge_percent) || 0) / 100);
  const profit = (goldValue + making) * ((parseFloat(p.profit_percent) || 0) / 100);
  const vat = (goldValue + making + profit) * 0.09;

  return {
    total: goldValue + making + profit + vat,
    weight: minWeight,
  };
};

const cardVariants = {
  hidden: { opacity: 0, y: 40, scale: 0.95 },
  visible: (i) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { delay: i * 0.06, duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] },
  }),
};

function ProductCard({ product, goldRate, index = 0, playingVideoId, setPlayingVideoId }) {
  const [isFavorite, setIsFavorite] = useState(false);
  const [isComparing, setIsComparing] = useState(false);
  const [showHeartAnim, setShowHeartAnim] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [isVideoLoading, setIsVideoLoading] = useState(false);

  const videoRef = useRef(null);
  const cardRef = useRef(null);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [12, -12]), {
    stiffness: 300,
    damping: 30,
  });
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-12, 12]), {
    stiffness: 300,
    damping: 30,
  });

  const canControlVideo = typeof setPlayingVideoId === 'function';
  const isVideoPlaying = canControlVideo && playingVideoId === product.id;
  const hasVideo = Boolean(product.video_url);

  const mainImage = getMainImage(product);
  const weights = getWeights(product);

  const minWeight = weights.length
    ? Math.min(...weights)
    : product.min_weight != null
    ? Number(product.min_weight)
    : null;

  const maxWeight = weights.length
    ? Math.max(...weights)
    : product.max_weight != null
    ? Number(product.max_weight)
    : null;

  const hasMultiWeight =
    minWeight != null && maxWeight != null && minWeight !== maxWeight;

  const totalStock = getTotalStock(product);

  const isOutOfStock =
    product.in_stock === false ||
    (product.in_stock == null && totalStock <= 0 && minWeight == null);

  const karat = Number(product.karat) || 18;
  const priceInfo = getMinPrice(product, goldRate);

  useEffect(() => {
    const sync = () => {
      try {
        const favs = JSON.parse(localStorage.getItem('wishlist') || '[]');
        const comp = JSON.parse(localStorage.getItem('compare_list') || '[]');
        setIsFavorite(favs.includes(product.id));
        setIsComparing(comp.includes(product.id));
      } catch {}
    };
    sync();
    window.addEventListener('wishlistUpdated', sync);
    window.addEventListener('compareUpdated', sync);
    return () => {
      window.removeEventListener('wishlistUpdated', sync);
      window.removeEventListener('compareUpdated', sync);
    };
  }, [product.id]);

  useEffect(() => {
    if (!videoRef.current || !product.video_url || !cardRef.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && videoRef.current && videoRef.current.preload === 'none') {
            videoRef.current.preload = 'metadata';
          }
        });
      },
      { threshold: 0.5 }
    );
    observer.observe(cardRef.current);
    return () => observer.disconnect();
  }, [product.video_url]);

  useEffect(() => {
    if (!videoRef.current) return;
    if (isVideoPlaying) {
      setIsVideoLoading(true);
      const p = videoRef.current.play();
      if (p !== undefined) {
        p.then(() => setIsVideoLoading(false)).catch(() => setIsVideoLoading(false));
      }
    } else {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
      setIsVideoLoading(false);
    }
  }, [isVideoPlaying]);

  const handleMouseMove = (e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    mouseX.set((e.clientX - rect.left) / rect.width - 0.5);
    mouseY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleMouseLeaveCard = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  // 🖱️ دسکتاپ: با ورود موس ویدیو پلی شود، با خروج متوقف
  const handleMouseEnter = () => {
    if (!hasVideo || !canControlVideo) return;
    if (window.matchMedia('(hover: none)').matches) return;
    setPlayingVideoId(product.id);
  };

  const handleMouseLeave = () => {
    if (!hasVideo || !canControlVideo) return;
    if (window.matchMedia('(hover: none)').matches) return;
    setPlayingVideoId(null);
  };

  // 📱 موبایل: با لمس ناحیه ویدیو، پلی/پاز شود (بدون رفتن به صفحه محصول)
  const handleVideoAreaClick = (e) => {
    if (!hasVideo || !canControlVideo) return;
    if (!window.matchMedia('(hover: none)').matches) return; // فقط دستگاه لمسی
    e.preventDefault();
    e.stopPropagation();
    setPlayingVideoId(isVideoPlaying ? null : product.id);
  };

  const toggleVideo = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!hasVideo || !canControlVideo) return;
    setPlayingVideoId(isVideoPlaying ? null : product.id);
  };

  const toggleFavorite = (e) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      const list = JSON.parse(localStorage.getItem('wishlist') || '[]');
      const currently = list.includes(product.id);
      const newList = currently ? list.filter((id) => id !== product.id) : [...list, product.id];
      if (!currently) {
        setShowHeartAnim(true);
        setTimeout(() => setShowHeartAnim(false), 600);
      }
      localStorage.setItem('wishlist', JSON.stringify(newList));
      window.dispatchEvent(new Event('wishlistUpdated'));
    } catch {}
  };

  const toggleCompare = (e) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      const list = JSON.parse(localStorage.getItem('compare_list') || '[]');
      const currently = list.includes(product.id);
      if (currently) {
        localStorage.setItem(
          'compare_list',
          JSON.stringify(list.filter((id) => id !== product.id))
        );
      } else {
        if (list.length >= 4) {
          alert('حداکثر ۴ محصول را می‌توانید مقایسه کنید.');
          return;
        }
        localStorage.setItem('compare_list', JSON.stringify([...list, product.id]));
      }
      window.dispatchEvent(new Event('compareUpdated'));
    } catch {}
  };

  return (
    <m.div
      ref={cardRef}
      custom={index}
      initial="hidden"
      animate="visible"
      variants={cardVariants}
      style={{ perspective: 1000 }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeaveCard}
      className="h-full"
    >
      <Link to={`/product/${product.slug}`} className="block h-full group">
        <m.div
          style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
          className="bg-white rounded-3xl border border-gray-200/80 overflow-hidden h-full flex flex-col transition-shadow duration-500 shadow-sm hover:shadow-2xl hover:shadow-[#C9A961]/20 hover:border-[#C9A961]/40 relative"
        >
          <m.div
            className="absolute inset-0 rounded-3xl pointer-events-none z-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
            style={{
              background:
                'radial-gradient(circle at 50% 0%, rgba(201,169,97,0.12), transparent 70%)',
            }}
          />

          <div
            className="relative aspect-square overflow-hidden touch-manipulation"
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            onClick={handleVideoAreaClick}
          >
            <div
              className={`absolute inset-0 ${PLACEHOLDER_GRADIENT} flex flex-col items-center justify-center`}
            >
              <Gem size={56} className="text-[#C9A961]/60" strokeWidth={1.2} />
              <span className="text-xs mt-3 text-[#1E3A5F]/50">بدون تصویر</span>
            </div>

            {mainImage && !imageError && (
              <m.img
                src={mainImage}
                alt={product.name}
                referrerPolicy="no-referrer"
                loading={index < 4 ? 'eager' : 'lazy'}
                onError={() => setImageError(true)}
                className={`relative z-10 w-full h-full object-cover ${
                  isVideoPlaying ? 'opacity-0' : 'opacity-100'
                }`}
                whileHover={{ scale: 1.08 }}
                transition={{ duration: 0.6, ease: 'easeOut' }}
              />
            )}

            {hasVideo && (
              <video
                ref={videoRef}
                src={product.video_url}
                muted
                loop
                playsInline
                preload="none"
                className={`absolute inset-0 w-full h-full object-cover z-10 transition-opacity duration-300 ${
                  isVideoPlaying ? 'opacity-100' : 'opacity-0 pointer-events-none'
                }`}
              />
            )}

            {isVideoPlaying && isVideoLoading && (
              <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/30 backdrop-blur-sm pointer-events-none">
                <Loader2 className="w-8 h-8 text-[#C9A961] animate-spin" />
              </div>
            )}

            {/* دکمه پلی/پاز (فقط موبایل) */}
            {hasVideo && canControlVideo && (
              <m.button
                onClick={toggleVideo}
                onTouchStart={(e) => e.stopPropagation()}
                onTouchEnd={(e) => e.stopPropagation()}
                whileTap={{ scale: 0.85 }}
                className="absolute bottom-14 left-3 z-30 lg:hidden w-10 h-10 rounded-full bg-black/60 backdrop-blur-md text-white flex items-center justify-center shadow-lg"
                aria-label={isVideoPlaying ? 'توقف ویدیو' : 'پخش ویدیو'}
              >
                {isVideoPlaying ? (
                  <Pause size={16} fill="white" />
                ) : (
                  <Play size={16} fill="white" />
                )}
              </m.button>
            )}

            <div className="absolute top-3 right-3 z-20 flex flex-col gap-2 pointer-events-none">
              {product.is_new && (
                <m.span
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="text-[10px] font-bold px-2.5 py-1 rounded-full shadow-md text-white bg-gradient-to-r from-[#C9A961] to-[#B8954A]"
                >
                  جدید
                </m.span>
              )}
              {product.is_bestseller && (
                <m.span
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.1 }}
                  className="text-[10px] font-bold px-2.5 py-1 rounded-full shadow-md text-white bg-gradient-to-r from-[#1E3A5F] to-[#152A45]"
                >
                  پرفروش
                </m.span>
              )}
              {isOutOfStock && (
                <m.span
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.2 }}
                  className="text-[10px] font-bold px-2.5 py-1 rounded-full shadow-md text-white bg-gradient-to-r from-red-500 to-red-600 flex items-center gap-1"
                >
                  <AlertCircle size={10} />
                  ناموجود
                </m.span>
              )}
            </div>

            <m.button
              onClick={toggleFavorite}
              onTouchStart={(e) => e.stopPropagation()}
              onTouchEnd={(e) => e.stopPropagation()}
              whileHover={{ scale: 1.15 }}
              whileTap={{ scale: 0.85 }}
              className="absolute top-3 left-3 z-20 w-9 h-9 rounded-full bg-white/95 backdrop-blur-sm shadow-md flex items-center justify-center"
            >
              <m.div
                animate={showHeartAnim ? { scale: [1, 1.5, 1] } : {}}
                transition={{ duration: 0.4 }}
              >
                <Heart
                  size={18}
                  className={isFavorite ? 'fill-red-500 text-red-500' : 'text-gray-500'}
                />
              </m.div>
            </m.button>

            <m.button
              onClick={toggleCompare}
              onTouchStart={(e) => e.stopPropagation()}
              onTouchEnd={(e) => e.stopPropagation()}
              whileTap={{ scale: 0.9 }}
              className={`absolute bottom-14 right-3 z-30 h-8 px-2.5 rounded-full backdrop-blur-md shadow-md flex items-center gap-1 text-[10px] font-bold transition-colors ${
                isComparing ? 'bg-[#1E3A5F] text-white' : 'bg-white/95 text-gray-700'
              }`}
            >
              <GitCompare size={14} />
              {isComparing ? 'در مقایسه' : 'مقایسه'}
            </m.button>

            <div
              className="absolute bottom-0 left-0 right-0 z-20 flex items-center justify-center gap-2 py-3 border-t border-white/30 transition-all duration-400 md:translate-y-full md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100"
              style={{
                backgroundColor: 'rgba(30, 58, 95, 0.4)',
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
              }}
            >
              <Eye size={16} className="text-white" />
              <span className="text-xs font-bold text-white">مشاهده جزئیات</span>
            </div>
          </div>

          <div className="p-5 flex flex-col flex-1 relative z-10">
            <h3 className="text-sm md:text-base font-bold text-[#1E3A5F] mb-2 line-clamp-1 group-hover:text-[#C9A961] transition-colors">
              {product.name}
            </h3>

            <div className="flex items-center gap-2 text-xs text-gray-500 mb-4 flex-wrap">
              {minWeight != null && (
                <span className="bg-gradient-to-r from-gray-50 to-gray-100 px-2 py-0.5 rounded-full text-[11px] border border-gray-100">
                  {hasMultiWeight
                    ? `${formatWeight(minWeight)} تا ${formatWeight(maxWeight)} گرم`
                    : `${formatWeight(minWeight)} گرم`}
                </span>
              )}
              <span className="bg-gradient-to-r from-gray-50 to-gray-100 px-2 py-0.5 rounded-full text-[11px] border border-gray-100">
                {karat} عیار
              </span>
            </div>

            <div className="mt-auto pt-4 border-t border-gray-100/80">
              {priceInfo ? (
                <>
                  <p className="text-xs text-gray-400 mb-1">
                    {hasMultiWeight ? 'شروع قیمت از' : 'قیمت'}
                  </p>
                  <p
                    className={`text-lg font-bold transition-colors ${
                      isOutOfStock
                        ? 'text-gray-400'
                        : 'text-[#1E3A5F] group-hover:text-[#C9A961]'
                    }`}
                    dir="ltr"
                  >
                    {formatPrice(priceInfo.total)}{' '}
                    <span className="text-xs font-normal text-gray-500">تومان</span>
                  </p>
                </>
              ) : (
                <p className="text-xs text-gray-400">قیمت نامشخص</p>
              )}
            </div>
          </div>
        </m.div>
      </Link>
    </m.div>
  );
}

export default memo(ProductCard);