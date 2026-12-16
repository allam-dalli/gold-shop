import { useState, useEffect, useMemo, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { m, AnimatePresence } from 'framer-motion';
import {
  Heart, ShoppingBag, Scale, ShieldCheck, Truck, RotateCcw,
  ChevronLeft, ChevronRight, ZoomIn, Bell, Share2,
  CheckCircle2, AlertCircle, Minus, Plus, Sparkles, Award, Star,
  ArrowRight, GitCompare, ChevronDown,
} from 'lucide-react';
import api from '../services/api';
import useGoldPrice from '../hooks/useGoldPrice';
import { useCart } from '../contexts/CartContext';
import { useWishlist } from '../contexts/WishlistContext';
import CountUp from '../components/ui/CountUp';
import ProductCard from '../components/product/ProductCard';
import CompareDrawer from '../components/product/CompareDrawer';
import usePriceAlerts from '../hooks/usePriceAlerts';


const VAT_PERCENT = 9;
const PRICE_LOCK_MINUTES = 15;

// بعداً از پنل ادمین می‌آید — فعلاً ثابت
// isActive را از پنل می‌توانی خاموش/روشن کنی
const PAYMENT_METHODS = [
  {
    id: 'online',
    label: 'پرداخت آنلاین',
    feePercent: 0,
    installments: 0,
    desc: 'پرداخت امن از طریق درگاه بانکی',
    isActive: true,
  },
  {
    id: 'card',
    label: 'کارت به کارت',
    feePercent: 0,
    installments: 0,
    desc: 'انتقال مستقیم به کارت فروشگاه',
    isActive: true,
  },
  {
    id: 'digipay',
    label: 'اقساط دیجی‌پی',
    feePercent: 10,
    installments: 4,
    desc: '۴ قسط مساوی — بدون سود',
    isActive: true,
  },
  {
    id: 'snapppay',
    label: 'اقساط اسنپ‌پی',
    feePercent: 15,
    installments: 4,
    desc: '۴ قسط مساوی — بدون سود',
    isActive: true,
  },
  {
    id: 'usdt',
    label: 'پرداخت با تتر (USDT)',
    feePercent: 0,
    installments: 0,
    desc: 'مبلغ معادل به تتر محاسبه می‌شود',
    isActive: true,
  },
];

// نرخ تقریبی تتر به تومان — بعداً از API / پنل
const USDT_TOMAN_RATE = 1_150_000;

const PLACEHOLDER =
  'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect fill="%23f3f4f6" width="400" height="400"/><text x="50%" y="50%" text-anchor="middle" fill="%239ca3af" font-size="16">تصویر موجود نیست</text></svg>';

const COLOR_LABELS = { yellow: 'زرد', white: 'سفید', rose: 'رزگلد' };
const BRILLIANCE_LABELS = { polished: 'براق', matte: 'مات', mirror: 'آینه‌ای' };

const formatPrice = (num) => {
  if (num == null || isNaN(num)) return '۰';
  return Math.round(Number(num)).toLocaleString('fa-IR');
};

const formatWeight = (num) => {
  if (num == null || num === '' || isNaN(num)) return '—';
  return Number(num).toLocaleString('fa-IR', { maximumFractionDigits: 2 });
};

const formatUsdt = (num) => {
  if (num == null || isNaN(num) || num <= 0) return '۰';
  return Number(num).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

const genderLabel = (g) => {
  if (!g) return null;
  const val = (typeof g === 'string' ? g : g.name || g.slug || '').toLowerCase();
  const map = {
    women: 'زنانه', female: 'زنانه', woman: 'زنانه', zananeh: 'زنانه',
    men: 'مردانه', male: 'مردانه', man: 'مردانه', mardaneh: 'مردانه',
    kids: 'بچگانه', children: 'بچگانه', child: 'بچگانه',
    girl: 'دخترانه', girls: 'دخترانه', boy: 'پسرانه', boys: 'پسرانه',
    unisex: 'یونیسکس',
  };
  return map[val] || (typeof g === 'string' ? g : g.name || '—');
};

const categoryName = (c) => {
  if (!c) return '—';
  if (typeof c === 'string') return c;
  return c.name || c.title || c.slug || '—';
};

const normalizeImages = (imgs) => {
  if (!Array.isArray(imgs)) return [];
  return imgs
    .map((i) =>
      typeof i === 'string'
        ? i
        : i?.image_url || i?.url || i?.image || i?.src || ''
    )
    .filter(Boolean);
};

const getVariants = (p) => {
  if (!p || !Array.isArray(p.variants)) return [];
  return p.variants.filter((v) => v.is_active !== false);
};

const getWeightOptions = (p) => {
  const weights = getVariants(p)
    .map((v) => Number(v.weight))
    .filter((w) => !isNaN(w) && w > 0);
  return [...new Set(weights)];
};

const getStock = (p) =>
  getVariants(p).reduce((sum, v) => sum + (Number(v.stock) || 0), 0);

const getStockForWeight = (p, weight) => {
  const v = getVariants(p).find((x) => Number(x.weight) === Number(weight));
  return v ? Number(v.stock) || 0 : 0;
};

const pickWeight = (p) => {
  const opts = getWeightOptions(p);
  return opts.length ? opts[0] : null;
};

export default function Product() {
  const { slug } = useParams();
  const { goldRate, loading: rateLoading } = useGoldPrice();
  const { addToCart } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const {
      
    addAlert,
    removeAlert,
    findAlertForProduct,
  } = usePriceAlerts();

  const [product, setProduct] = useState(null);
  const [similar, setSimilar] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedWeight, setSelectedWeight] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState('description');
  const [addedToCart, setAddedToCart] = useState(false);
  const [zoomPos, setZoomPos] = useState({ x: 50, y: 50, show: false });
  const [lockRemaining, setLockRemaining] = useState(PRICE_LOCK_MINUTES * 60);
  const [toast, setToast] = useState(null);

  const [showPriceAlert, setShowPriceAlert] = useState(false);
  const [alertPrice, setAlertPrice] = useState('');
  const [compareIds, setCompareIds] = useState([]);
  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const [playingVideoId, setPlayingVideoId] = useState(null);
  const [compareProducts, setCompareProducts] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [reviewName, setReviewName] = useState('');
  const [reviewText, setReviewText] = useState('');
  const [reviewRating, setReviewRating] = useState(5);

  const [paymentMethod, setPaymentMethod] = useState('online');
  const [paymentOpen, setPaymentOpen] = useState(false);

  const galleryRef = useRef(null);

  const activeMethods = useMemo(
    () => PAYMENT_METHODS.filter((m) => m.isActive !== false),
    []
  );

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  };

  useEffect(() => {
    let cancelled = false;
    const fetchProduct = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await api.get(`/products/${slug}/`);
        if (cancelled) return;
        setProduct(res.data);
        setSelectedWeight(pickWeight(res.data));
        setSelectedImage(0);
        try {
          const revRes = await api.get(`/products/${slug}/reviews/`);
          const data = revRes.data;
          setReviews(Array.isArray(data) ? data : data.results || []);
        } catch {
          setReviews([]);
        }
        try {
          const cat = categoryName(res.data.category);
          const simRes = await api.get(
            `/products/?category=${encodeURIComponent(cat)}&limit=5`
          );
          const items = simRes.data.results || simRes.data || [];
          setSimilar(items.filter((p) => p.id !== res.data.id).slice(0, 4));
        } catch {}
      } catch {
        if (!cancelled) setError('محصول مورد نظر پیدا نشد');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchProduct();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  useEffect(() => {
    setLockRemaining(PRICE_LOCK_MINUTES * 60);
    const interval = setInterval(() => {
      setLockRemaining((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [selectedWeight, goldRate]);

  useEffect(() => {
    const sync = () => {
      try {
        const ids = JSON.parse(localStorage.getItem('compare_list') || '[]');
        setCompareIds(ids);
      } catch {
        setCompareIds([]);
      }
    };
    sync();
    window.addEventListener('compareUpdated', sync);
    return () => window.removeEventListener('compareUpdated', sync);
  }, []);

  useEffect(() => {
    if (!compareIds.length) {
      setCompareProducts([]);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const res = await api.get('/products/');
        const all = res.data.results || res.data || [];
        if (!cancelled) {
          setCompareProducts(all.filter((p) => compareIds.includes(p.id)));
        }
      } catch {
        if (!cancelled) setCompareProducts([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [compareIds]);

  const effectiveWeight = selectedWeight ?? pickWeight(product) ?? 0;
  const totalStock = getStock(product);
  const selectedStock = getStockForWeight(product, effectiveWeight);

  const price = useMemo(() => {
    const rate = Number(goldRate);
    const w = Number(effectiveWeight);
    if (!product || !rate || !w || isNaN(rate) || isNaN(w)) return null;

    const karat = Number(product.karat) || 18;
    const goldValue = w * (rate / 18) * karat;
    const making = goldValue * ((parseFloat(product.making_charge_percent) || 0) / 100);
    const profit = (goldValue + making) * ((parseFloat(product.profit_percent) || 0) / 100);
    const vat = (goldValue + making + profit) * (VAT_PERCENT / 100);

    return {
      goldValue,
      making,
      profit,
      vat,
      total: goldValue + making + profit + vat,
      perGram: rate * (karat / 18),
    };
  }, [product, goldRate, effectiveWeight]);

  const selectedPayment =
    activeMethods.find((m) => m.id === paymentMethod) || activeMethods[0] || null;

  const paymentFee = price && selectedPayment
    ? (price.total * (selectedPayment.feePercent || 0)) / 100
    : 0;
  const finalTotal = price ? price.total + paymentFee : 0;

  const installmentCount = selectedPayment?.installments || 0;
  const installmentAmount =
    installmentCount > 0 ? finalTotal / installmentCount : 0;

  const usdtAmount =
    paymentMethod === 'usdt' && finalTotal > 0
      ? finalTotal / USDT_TOMAN_RATE
      : 0;

  const inWishlist = product ? isInWishlist(product.id) : false;
  const inCompare = product ? compareIds.includes(product.id) : false;
  const existingPriceAlert = product ? findAlertForProduct(product.id) : null;


  const handleAddToCart = () => {
    if (!product || !price || selectedStock <= 0) return;
    addToCart({
      id: product.id,
      slug: product.slug,
      name: product.name,
      image: normalizeImages(product.images)[0] || PLACEHOLDER,
      weight: effectiveWeight,
      karat: product.karat,
      unitPrice: finalTotal,
      paymentMethod,
      installmentCount: installmentCount || undefined,
      installmentAmount: installmentCount ? installmentAmount : undefined,
      usdtAmount: paymentMethod === 'usdt' ? usdtAmount : undefined,
      quantity,
    });
    setAddedToCart(true);
    setTimeout(() => setAddedToCart(false), 2500);
  };

  const handleZoom = (e) => {
    if (!galleryRef.current) return;
    const rect = galleryRef.current.getBoundingClientRect();
    setZoomPos({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
      show: true,
    });
  };

  const handleShare = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: product.name, url });
      } else if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(url);
        showToast('لینک محصول کپی شد');
      } else {
        showToast('کپی لینک در این مرورگر پشتیبانی نمی‌شود');
      }
    } catch {}
  };

  const handleCompare = () => {
    if (!product) return;
    try {
      const list = JSON.parse(localStorage.getItem('compare_list') || '[]');
      const exists = list.includes(product.id);

      if (exists) {
        const next = list.filter((id) => id !== product.id);
        localStorage.setItem('compare_list', JSON.stringify(next));
        window.dispatchEvent(new Event('compareUpdated'));
        showToast('از لیست مقایسه حذف شد');
        return;
      }

      if (list.length >= 4) {
        showToast('حداکثر ۴ محصول قابل مقایسه است');
        return;
      }

      localStorage.setItem('compare_list', JSON.stringify([...list, product.id]));
      window.dispatchEvent(new Event('compareUpdated'));
      showToast('به لیست مقایسه اضافه شد');
    } catch {
      showToast('عملیات مقایسه ناموفق بود');
    }
  };

  const handleClearCompare = () => {
    localStorage.setItem('compare_list', '[]');
    window.dispatchEvent(new Event('compareUpdated'));
    setIsCompareOpen(false);
  };

  const submitReview = async () => {
    if (!product) return;
    if (!reviewName.trim() || !reviewText.trim()) {
      showToast('نام و متن نظر را وارد کنید');
      return;
    }
    try {
      await api.post(`/products/${product.slug}/reviews/`, {
        name: reviewName.trim(),
        text: reviewText.trim(),
        rating: reviewRating,
      });
      setReviewName('');
      setReviewText('');
      setReviewRating(5);
      showToast('نظر شما ثبت شد و پس از تایید نمایش داده می‌شود');
    } catch {
      showToast('ثبت نظر ناموفق بود');
    }
  };

  const submitPriceAlert = async () => {
    if (!product) return;
    if (!alertPrice || isNaN(alertPrice) || Number(alertPrice) <= 0) {
      showToast('قیمت معتبر وارد کنید');
      return;
    }

    try {
      // اگر از قبل هشدار برای این محصول هست، اول حذف و بعد ثبت جدید (به‌روزرسانی)
      if (existingPriceAlert) {
        await removeAlert(existingPriceAlert);
      }
      await addAlert(product, Number(alertPrice));
      setShowPriceAlert(false);
      setAlertPrice('');
      showToast('هشدار قیمت ثبت شد');
    } catch (err) {
      showToast(err.response?.data?.detail || 'ثبت هشدار ناموفق بود');
    }
  };

  const handleRemovePriceAlert = async () => {
    if (!existingPriceAlert) return;
    try {
      await removeAlert(existingPriceAlert);
      setShowPriceAlert(false);
      setAlertPrice('');
      showToast('هشدار قیمت حذف شد');
    } catch (err) {
      showToast(err.response?.data?.detail || 'حذف هشدار ناموفق بود');
    }
  };

  if (loading) return <ProductSkeleton />;
  if (error || !product) return <ProductNotFound />;

  const images = normalizeImages(product.images);
  const displayImages = images.length ? images : [PLACEHOLDER];
  const weightOptions = getWeightOptions(product);
  const lockMinutes = Math.floor(lockRemaining / 60);
  const lockSeconds = lockRemaining % 60;

  return (
    <div className="bg-[#FAFAF8] min-h-screen pb-24 lg:pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6">
        <nav className="flex items-center gap-2 text-xs text-gray-500 mb-6">
          <Link to="/" className="hover:text-[#1E3A5F]">خانه</Link>
          <ChevronLeft size={12} />
          <Link to="/shop" className="hover:text-[#1E3A5F]">فروشگاه</Link>
          <ChevronLeft size={12} />
          <span className="text-[#1E3A5F] font-medium truncate">{product.name}</span>
        </nav>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid lg:grid-cols-2 gap-8 lg:gap-12">
          {/* گالری */}
          <div className="lg:sticky lg:top-24 lg:self-start">
            <m.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="space-y-4"
            >
              <div
                ref={galleryRef}
                onMouseMove={handleZoom}
                onMouseLeave={() => setZoomPos((p) => ({ ...p, show: false }))}
                className="relative aspect-square bg-white rounded-3xl overflow-hidden border border-gray-200 group cursor-zoom-in"
              >
                <AnimatePresence mode="wait">
                  <m.div
                    key={selectedImage}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="w-full h-full"
                  >
                    <img
                      src={displayImages[selectedImage]}
                      alt={product.name}
                      onError={(e) => { e.currentTarget.src = PLACEHOLDER; }}
                      className="w-full h-full object-cover transition-transform duration-200 ease-out"
                      style={
                        zoomPos.show
                          ? {
                              transform: 'scale(1.8)',
                              transformOrigin: `${zoomPos.x}% ${zoomPos.y}%`,
                            }
                          : { transform: 'scale(1)' }
                      }
                    />
                  </m.div>
                </AnimatePresence>

                {displayImages.length > 1 && (
                  <>
                    <button
                      onClick={() =>
                        setSelectedImage((i) => (i - 1 + displayImages.length) % displayImages.length)
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center shadow-lg hover:bg-white transition-all opacity-0 group-hover:opacity-100"
                    >
                      <ChevronRight size={20} className="text-[#1E3A5F]" />
                    </button>
                    <button
                      onClick={() => setSelectedImage((i) => (i + 1) % displayImages.length)}
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center shadow-lg hover:bg-white transition-all opacity-0 group-hover:opacity-100"
                    >
                      <ChevronLeft size={20} className="text-[#1E3A5F]" />
                    </button>
                  </>
                )}

                <div className="absolute top-3 right-3 flex flex-col gap-2">
                  {product.is_new && (
                    <span className="px-3 py-1 rounded-full bg-[#C9A961] text-white text-xs font-bold shadow-lg">
                      جدید
                    </span>
                  )}
                  {product.is_bestseller && (
                    <span className="px-3 py-1 rounded-full bg-[#1E3A5F] text-white text-xs font-bold shadow-lg">
                      پرفروش
                    </span>
                  )}
                </div>

                <div className="absolute bottom-3 left-3 px-3 py-1.5 rounded-full bg-black/50 backdrop-blur-sm text-white text-xs flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <ZoomIn size={12} />
                  برای بزرگ‌نمایی موس را حرکت دهید
                </div>
              </div>

              {displayImages.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-2 custom-scrollbar">
                  {displayImages.map((img, idx) => (
                    <button
                      key={idx}
                      onClick={() => setSelectedImage(idx)}
                      className={`shrink-0 w-20 h-20 rounded-xl overflow-hidden border-2 transition-all ${
                        selectedImage === idx
                          ? 'border-[#C9A961] shadow-lg scale-105'
                          : 'border-gray-200 hover:border-[#C9A961]/50'
                      }`}
                    >
                      <img
                        src={img}
                        alt=""
                        onError={(e) => { e.currentTarget.src = PLACEHOLDER; }}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </m.div>
          </div>

          {/* اطلاعات */}
          <m.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.15 }}
            className="space-y-6"
          >
            <div>
              <div className="flex items-center gap-2 mb-2">
                {genderLabel(product.gender) && (
                  <span className="text-xs px-2 py-1 rounded-lg bg-[#1E3A5F]/5 text-[#1E3A5F] font-medium">
                    {genderLabel(product.gender)}
                  </span>
                )}
                <span className="text-xs text-gray-400">کد: {product.id}</span>
                {totalStock <= 0 && (
                  <span className="text-xs px-2 py-1 rounded-lg bg-red-50 text-red-600 font-medium">
                    ناموجود
                  </span>
                )}
              </div>
              <h1 className="text-2xl md:text-3xl font-bold text-[#1E3A5F] mb-3 leading-tight">
                {product.name}
              </h1>
            </div>

            {/* مشخصات سریع */}
            <div className="p-4 bg-white rounded-2xl border border-gray-200">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                <div className="bg-gray-50 rounded-xl p-3">
                  <p className="text-[11px] text-gray-400 mb-1 flex items-center gap-1">
                    <Scale size={11} className="text-[#C9A961]" />
                    وزن
                  </p>
                  {weightOptions.length > 1 ? (
                    <div className="flex flex-wrap gap-1">
                      {weightOptions.map((w) => (
                        <button
                          key={w}
                          onClick={() => setSelectedWeight(Number(w))}
                          className={`px-2 py-1 rounded-lg text-xs font-bold transition-all ${
                            Number(selectedWeight) === Number(w)
                              ? 'bg-[#1E3A5F] text-white'
                              : 'bg-white text-gray-600 border border-gray-200'
                          }`}
                        >
                          {formatWeight(w)}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm font-bold text-[#1E3A5F]">
                      {effectiveWeight ? `${formatWeight(effectiveWeight)} گرم` : '—'}
                    </p>
                  )}
                </div>

                <div className="bg-gray-50 rounded-xl p-3">
                  <p className="text-[11px] text-gray-400 mb-1">عیار</p>
                  <p className="text-sm font-bold text-[#1E3A5F]">{product.karat || 18} عیار</p>
                </div>

                <div className="bg-gray-50 rounded-xl p-3">
                  <p className="text-[11px] text-gray-400 mb-1">اجرت</p>
                  <p className="text-sm font-bold text-[#1E3A5F]">
                    {parseFloat(product.making_charge_percent) || 0}٪
                  </p>
                </div>

                <div className="bg-gray-50 rounded-xl p-3">
                  <p className="text-[11px] text-gray-400 mb-1">رنگ</p>
                  <p className="text-sm font-bold text-[#1E3A5F]">
                    {COLOR_LABELS[product.color] || product.color || '—'}
                  </p>
                </div>

                <div className="bg-gray-50 rounded-xl p-3">
                  <p className="text-[11px] text-gray-400 mb-1">درخشندگی</p>
                  <p className="text-sm font-bold text-[#1E3A5F]">
                    {BRILLIANCE_LABELS[product.brilliance] || product.brilliance || '—'}
                  </p>
                </div>
              </div>
            </div>

            {/* کارت فاکتور */}
            {price ? (
              <m.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="relative bg-[#1E3A5F] rounded-3xl p-6 text-white overflow-hidden"
              >
                <div className="absolute -top-20 -left-20 w-40 h-40 rounded-full bg-[#C9A961]/10 blur-3xl" />
                <div className="relative">
                  <div className="flex items-center justify-between mb-4 pb-4 border-b border-white/10">
                    <div className="flex items-center gap-2 text-xs text-gray-300">
                      <m.span
                        animate={{ scale: [1, 1.5, 1], opacity: [1, 0.5, 1] }}
                        transition={{ duration: 2, repeat: Infinity }}
                        className={`w-2 h-2 rounded-full ${
                          rateLoading ? 'bg-yellow-500' : 'bg-green-500'
                        }`}
                      />
                      نرخ لحظه‌ای هر گرم {product.karat || 18} عیار
                    </div>
                    <span className="text-xs text-gray-300" dir="ltr">
                      {goldRate ? formatPrice(price.perGram) : '...'} تومان
                    </span>
                  </div>

                  <div className="space-y-2.5 text-sm mb-4">
                    <PriceRow
                      label={`وزن × نرخ (${formatWeight(effectiveWeight)} گرم)`}
                      value={price.goldValue}
                    />
                    {price.making > 0 && (
                      <PriceRow
                        label={`اجرت ساخت (${parseFloat(product.making_charge_percent) || 0}٪)`}
                        value={price.making}
                      />
                    )}
                    {price.profit > 0 && (
                      <PriceRow
                        label={`سود فروشنده (${parseFloat(product.profit_percent) || 0}٪)`}
                        value={price.profit}
                      />
                    )}
                    {price.vat > 0 && (
                      <PriceRow
                        label={`مالیات بر ارزش افزوده (${VAT_PERCENT}٪)`}
                        value={price.vat}
                      />
                    )}
                  </div>

                  <div className="pt-4 border-t border-white/20">
                    <p className="text-xs text-gray-300 mb-1">مبلغ نهایی قابل پرداخت</p>

                    {paymentFee > 0 && (
                      <div className="flex items-center justify-between text-xs text-gray-300 mb-2">
                        <span>کارمزد ({selectedPayment?.feePercent}٪)</span>
                        <span dir="ltr">+ {formatPrice(paymentFee)} تومان</span>
                      </div>
                    )}

                    <div className="flex items-baseline gap-2">
                      <CountUp
                        key={`${paymentMethod}-${Math.round(finalTotal)}`}
                        end={finalTotal}
                        duration={0.8}
                        className="text-3xl font-bold text-[#C9A961]"
                      />
                      <span className="text-gray-400 text-sm">تومان</span>
                    </div>

                    {/* مبلغ هر قسط */}
                    {installmentCount > 0 && (
                      <p className="mt-2 text-xs text-[#C9A961]">
                        پرداخت در {installmentCount.toLocaleString('fa-IR')} قسط مساوی — هر قسط:{' '}
                        <span className="font-bold" dir="ltr">
                          {formatPrice(installmentAmount)}
                        </span>{' '}
                        تومان
                      </p>
                    )}

                    {/* معادل تتر */}
                    {paymentMethod === 'usdt' && usdtAmount > 0 && (
                      <p className="mt-2 text-xs text-[#C9A961]">
                        معادل تقریبی:{' '}
                        <span className="font-bold" dir="ltr">
                          {formatUsdt(usdtAmount)} USDT
                        </span>
                        <span className="text-gray-400 mr-1">
                          (نرخ حدودی {formatPrice(USDT_TOMAN_RATE)} تومان)
                        </span>
                      </p>
                    )}
                  </div>

                  <div
                    className={`mt-3 flex items-center gap-2 text-xs ${
                      lockRemaining > 0 ? 'text-green-400' : 'text-red-400'
                    }`}
                  >
                    <ShieldCheck size={14} />
                    {lockRemaining > 0 ? (
                      <span>
                        این قیمت تا {lockMinutes}:{String(lockSeconds).padStart(2, '0')} دیگر
                        معتبر است
                      </span>
                    ) : (
                      <span>قیمت منقضی شده — در حال به‌روزرسانی</span>
                    )}
                  </div>
                </div>
              </m.div>
            ) : (
              <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-2xl text-sm text-yellow-800 flex items-start gap-2">
                <AlertCircle size={16} className="shrink-0 mt-0.5" />
                <span>برای نمایش قیمت، ابتدا وزن محصول باید ثبت شود.</span>
              </div>
            )}

            {/* کشوی روش پرداخت */}
            {price && activeMethods.length > 0 && (
              <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setPaymentOpen((o) => !o)}
                  className="w-full flex items-center justify-between p-4 text-right"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <ShieldCheck size={16} className="text-[#C9A961] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#1E3A5F]">روش پرداخت</p>
                      <p className="text-[11px] text-gray-500 truncate">
                        {selectedPayment?.label || 'انتخاب کنید'}
                        {installmentCount > 0 &&
                          ` — هر قسط ${formatPrice(installmentAmount)} تومان`}
                        {paymentMethod === 'usdt' &&
                          usdtAmount > 0 &&
                          ` — ${formatUsdt(usdtAmount)} USDT`}
                      </p>
                    </div>
                  </div>
                  <m.span
                    animate={{ rotate: paymentOpen ? 180 : 0 }}
                    transition={{ duration: 0.2 }}
                    className="shrink-0 text-gray-400"
                  >
                    <ChevronDown size={18} />
                  </m.span>
                </button>

                <AnimatePresence initial={false}>
                  {paymentOpen && (
                    <m.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25 }}
                      className="overflow-hidden"
                    >
                      <div className="px-4 pb-4 space-y-2 border-t border-gray-100 pt-3">
                        {activeMethods.map((method) => {
                          const methodFee =
                            (price.total * (method.feePercent || 0)) / 100;
                          const methodTotal = price.total + methodFee;
                          const perInstallment =
                            method.installments > 0
                              ? methodTotal / method.installments
                              : 0;
                          const methodUsdt =
                            method.id === 'usdt' && methodTotal > 0
                              ? methodTotal / USDT_TOMAN_RATE
                              : 0;
                          const selected = paymentMethod === method.id;

                          return (
                            <button
                              key={method.id}
                              type="button"
                              onClick={() => {
                                setPaymentMethod(method.id);
                                setPaymentOpen(false);
                              }}
                              className={`w-full text-right p-3 rounded-xl border transition-all ${
                                selected
                                  ? 'border-[#C9A961] bg-[#C9A961]/10'
                                  : 'border-gray-200 hover:border-[#C9A961]/40'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <p className="text-sm font-bold text-[#1E3A5F]">
                                    {method.label}
                                  </p>
                                  <p className="text-[11px] text-gray-500 mt-0.5">
                                    {method.desc}
                                  </p>
                                  {method.installments > 0 && (
                                    <p className="text-[11px] text-[#C9A961] mt-1">
                                      هر قسط:{' '}
                                      <span dir="ltr" className="font-bold">
                                        {formatPrice(perInstallment)}
                                      </span>{' '}
                                      تومان
                                    </p>
                                  )}
                                  {method.id === 'usdt' && methodUsdt > 0 && (
                                    <p className="text-[11px] text-[#C9A961] mt-1" dir="ltr">
                                      ≈ {formatUsdt(methodUsdt)} USDT
                                    </p>
                                  )}
                                </div>
                                {selected && (
                                  <CheckCircle2
                                    size={18}
                                    className="text-[#C9A961] shrink-0 mt-0.5"
                                  />
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </m.div>
                  )}
                </AnimatePresence>
              </div>
            )}

            {/* تعداد + افزودن */}
            <div className="flex items-center gap-3">
              <div className="flex items-center bg-white border border-gray-200 rounded-xl overflow-hidden">
                <button
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-10 h-12 flex items-center justify-center hover:bg-gray-50 transition-colors"
                >
                  <Minus size={16} className="text-[#1E3A5F]" />
                </button>
                <span className="w-10 text-center font-bold text-[#1E3A5F]">{quantity}</span>
                <button
                  onClick={() => setQuantity((q) => Math.min(selectedStock || 1, q + 1))}
                  className="w-10 h-12 flex items-center justify-center hover:bg-gray-50 transition-colors"
                >
                  <Plus size={16} className="text-[#1E3A5F]" />
                </button>
              </div>

              <m.button
                onClick={handleAddToCart}
                disabled={!price || selectedStock <= 0}
                whileTap={{ scale: 0.97 }}
                className={`flex-1 h-12 rounded-xl font-bold flex items-center justify-center gap-2 transition-colors ${
                  addedToCart
                    ? 'bg-green-500 text-white'
                    : !price || selectedStock <= 0
                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    : 'bg-[#C9A961] text-white hover:bg-[#B89851]'
                }`}
              >
                <AnimatePresence mode="wait">
                  {addedToCart ? (
                    <m.span
                      key="added"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex items-center gap-2"
                    >
                      <CheckCircle2 size={18} />
                      به سبد اضافه شد
                    </m.span>
                  ) : !price || selectedStock <= 0 ? (
                    <m.span key="disabled" className="flex items-center gap-2">
                      <AlertCircle size={18} />
                      ناموجود
                    </m.span>
                  ) : (
                    <m.span
                      key="add"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex items-center gap-2"
                    >
                      <ShoppingBag size={18} />
                      افزودن به سبد خرید
                    </m.span>
                  )}
                </AnimatePresence>
              </m.button>
            </div>

            {/* دکمه‌های اکشن */}
            <div className="flex items-center gap-2">
              <ActionBtn
                icon={Heart}
                label={inWishlist ? 'در علاقه‌مندی' : 'علاقه‌مندی'}
                active={inWishlist}
                onClick={() => {
                  toggleWishlist(product.id);
                  showToast(inWishlist ? 'از علاقه‌مندی حذف شد' : 'به علاقه‌مندی اضافه شد');
                }}
              />
              <ActionBtn
                icon={Bell}
                label={existingPriceAlert ? 'هشدار فعال' : 'هشدار قیمت'}
                active={!!existingPriceAlert || showPriceAlert}
                onClick={() => {
                  const next = !showPriceAlert;
                  setShowPriceAlert(next);
                  if (next && existingPriceAlert) {
                    setAlertPrice(String(existingPriceAlert.target_price ?? ''));
                  }
                }}
              />
              <ActionBtn
                icon={GitCompare}
                label={inCompare ? 'در مقایسه' : 'مقایسه'}
                active={inCompare}
                onClick={handleCompare}
              />
              <ActionBtn icon={Share2} label="اشتراک" onClick={handleShare} />
            </div>

            {/* کشوی هشدار قیمت */}
            <AnimatePresence>
              {showPriceAlert && (
                <m.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="p-4 bg-white border border-gray-200 rounded-2xl space-y-3">
                    {existingPriceAlert && (
                      <div className="flex items-center justify-between gap-2 text-xs bg-[#C9A961]/10 text-[#1E3A5F] rounded-xl px-3 py-2">
                        <span>
                          هشدار فعلی:{' '}
                          <b dir="ltr">{formatPrice(existingPriceAlert.target_price)}</b> تومان
                        </span>
                        <button
                          type="button"
                          onClick={handleRemovePriceAlert}
                          className="text-red-500 hover:text-red-600 font-bold shrink-0"
                        >
                          حذف هشدار
                        </button>
                      </div>
                    )}

                    <p className="text-sm text-gray-600">
                      اگر قیمت به این مبلغ یا کمتر رسید، اطلاع داده می‌شود:
                    </p>
                    <input
                      type="number"
                      value={alertPrice}
                      onChange={(e) => setAlertPrice(e.target.value)}
                      placeholder="قیمت هدف (تومان)"
                      className="w-full h-11 px-4 rounded-xl border border-gray-200 text-sm text-gray-900 bg-gray-50 outline-none focus:border-[#C9A961] focus:bg-white transition-colors"
                      dir="ltr"
                    />
                    <button
                      onClick={submitPriceAlert}
                      className="w-full h-11 rounded-xl bg-[#1E3A5F] text-white text-sm font-bold hover:bg-[#152A45] transition-colors"
                    >
                      {existingPriceAlert ? 'به‌روزرسانی هشدار' : 'ثبت هشدار'}
                    </button>
                  </div>
                </m.div>
              )}
            </AnimatePresence>

            <div className="grid grid-cols-2 gap-3">
              <TrustItem icon={Award} title="ضمانت اصالت" desc="فاکتور رسمی با کد رهگیری" />
              <TrustItem icon={Truck} title="ارسال بیمه‌شده" desc="ارسال امن با بیمه" />
              <TrustItem icon={RotateCcw} title="۷ روز بازگشت" desc="شرایط بازگشت شفاف" />
              <TrustItem icon={ShieldCheck} title="پرداخت امن" desc="درگاه مورد تایید" />
            </div>
          </m.div>
        </div>

        {/* تب‌ها */}
        <m.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mt-16"
        >
          <div className="flex gap-1 bg-white rounded-2xl p-1 border border-gray-200 mb-6 overflow-x-auto">
            {[
              { id: 'description', label: 'توضیحات' },
              { id: 'specs', label: 'مشخصات' },
              { id: 'reviews', label: `نظرات (${reviews.length.toLocaleString('fa-IR')})` },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className="relative flex-1 min-w-[120px] py-3 rounded-xl text-sm font-bold transition-colors overflow-hidden"
              >
                {activeTab === tab.id && (
                  <m.div
                    layoutId="product-tab-bg"
                    className="absolute inset-0 bg-[#1E3A5F] rounded-xl"
                    transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                  />
                )}
                <span
                  className={`relative z-10 ${
                    activeTab === tab.id ? 'text-white' : 'text-gray-500'
                  }`}
                >
                  {tab.label}
                </span>
              </button>
            ))}
          </div>

          <div className="bg-white rounded-3xl border border-gray-200 p-6 md:p-8">
            <AnimatePresence mode="wait">
              <m.div
                key={activeTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3 }}
              >
                {activeTab === 'description' && (
                  <div className="prose prose-sm max-w-none text-gray-700 leading-relaxed">
                    {product.description || 'توضیحاتی برای این محصول ثبت نشده است.'}
                  </div>
                )}

                {activeTab === 'specs' && (
                  <div className="grid md:grid-cols-2 gap-4">
                    <SpecRow label="وزن" value={`${formatWeight(effectiveWeight)} گرم`} />
                    <SpecRow label="عیار" value={`${product.karat || 18} عیار`} />
                    <SpecRow
                      label="رنگ"
                      value={COLOR_LABELS[product.color] || product.color || '—'}
                    />
                    <SpecRow
                      label="درخشندگی"
                      value={
                        BRILLIANCE_LABELS[product.brilliance] || product.brilliance || '—'
                      }
                    />
                    <SpecRow label="دسته‌بندی" value={categoryName(product.category)} />
                    <SpecRow label="جنسیت" value={genderLabel(product.gender) || '—'} />
                    <SpecRow
                      label="اجرت ساخت"
                      value={`${parseFloat(product.making_charge_percent) || 0}٪`}
                    />
                    <SpecRow
                      label="سود فروشنده"
                      value={`${parseFloat(product.profit_percent) || 0}٪`}
                    />
                    <SpecRow label="کد محصول" value={String(product.id)} />
                    <SpecRow
                      label="موجودی"
                      value={selectedStock > 0 ? 'موجود' : 'ناموجود'}
                    />
                  </div>
                )}

                {activeTab === 'reviews' && (
                  <div className="space-y-6">
                    <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100 space-y-3">
                      <p className="text-sm font-bold text-[#1E3A5F]">ثبت نظر شما</p>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => setReviewRating(n)}
                            className="p-0.5"
                          >
                            <Star
                              size={20}
                              className={
                                n <= reviewRating
                                  ? 'fill-[#C9A961] text-[#C9A961]'
                                  : 'text-gray-300'
                              }
                            />
                          </button>
                        ))}
                        <span className="text-xs text-gray-500 mr-2">
                          {reviewRating} از ۵
                        </span>
                      </div>
                      <input
                        type="text"
                        value={reviewName}
                        onChange={(e) => setReviewName(e.target.value)}
                        placeholder="نام شما"
                        className="w-full h-11 px-4 rounded-xl border border-gray-200 text-sm outline-none focus:border-[#C9A961] !text-gray-900 bg-white placeholder:text-gray-400 [color-scheme:light]"
                      />
                      <textarea
                        value={reviewText}
                        onChange={(e) => setReviewText(e.target.value)}
                        placeholder="نظر خود را بنویسید..."
                        rows={3}
                        className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm outline-none focus:border-[#C9A961] resize-none !text-gray-900 bg-white placeholder:text-gray-400 [color-scheme:light]"
                      />
                      <button
                        onClick={submitReview}
                        className="h-11 px-6 rounded-xl bg-[#1E3A5F] text-white text-sm font-bold hover:bg-[#152A45] transition-colors"
                      >
                        ارسال نظر
                      </button>
                    </div>

                    {reviews.length === 0 ? (
                      <div className="text-center py-8 text-gray-400 text-sm">
                        هنوز نظری ثبت نشده است. اولین نفر باشید.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {reviews.map((r) => (
                          <div
                            key={r.id}
                            className="p-4 bg-white rounded-2xl border border-gray-100"
                          >
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center gap-2">
                                <div className="w-8 h-8 rounded-full bg-[#C9A961]/15 flex items-center justify-center text-xs font-bold text-[#1E3A5F]">
                                  {r.name?.charAt(0) || '؟'}
                                </div>
                                <div>
                                  <p className="text-sm font-bold text-[#1E3A5F]">{r.name}</p>
                                  <p className="text-[10px] text-gray-400">
                                    {r.date ||
                                      (r.created_at
                                        ? new Date(r.created_at).toLocaleDateString('fa-IR')
                                        : '')}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-0.5">
                                {[1, 2, 3, 4, 5].map((n) => (
                                  <Star
                                    key={n}
                                    size={12}
                                    className={
                                      n <= r.rating
                                        ? 'fill-[#C9A961] text-[#C9A961]'
                                        : 'text-gray-200'
                                    }
                                  />
                                ))}
                              </div>
                            </div>
                            <p className="text-sm text-gray-600 leading-relaxed">{r.text}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </m.div>
            </AnimatePresence>
          </div>
        </m.div>

        {similar.length > 0 && (
          <m.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mt-16"
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-[#1E3A5F] flex items-center gap-2">
                <Sparkles size={18} className="text-[#C9A961]" />
                محصولات مشابه
              </h2>
              <Link
                to="/shop"
                className="text-sm text-[#1E3A5F] hover:text-[#C9A961] flex items-center gap-1"
              >
                مشاهده همه
                <ArrowRight size={14} />
              </Link>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {similar.map((item, idx) => (
                <ProductCard
                  key={item.id}
                  product={item}
                  goldRate={goldRate}
                  index={idx}
                  playingVideoId={playingVideoId}
                  setPlayingVideoId={setPlayingVideoId}
                />
              ))}
            </div>
          </m.div>
        )}
      </div>

      {price && (
        <div className="fixed bottom-0 left-0 right-0 lg:hidden bg-white/95 backdrop-blur-lg border-t border-gray-200 p-3 z-40">
          <div className="flex items-center gap-3">
            <div className="flex-1 min-w-0">
              <p className="text-xs text-gray-500">مبلغ نهایی</p>
              <div className="flex items-baseline gap-1">
                <span className="text-lg font-bold text-[#1E3A5F]" dir="ltr">
                  {formatPrice(finalTotal)}
                </span>
                <span className="text-xs text-gray-500">تومان</span>
              </div>
              {installmentCount > 0 && (
                <p className="text-[10px] text-[#C9A961]">
                  هر قسط {formatPrice(installmentAmount)} تومان
                </p>
              )}
            </div>
            <button
              onClick={handleAddToCart}
              disabled={selectedStock <= 0}
              className={`h-12 px-4 rounded-xl font-bold flex items-center gap-2 ${
                addedToCart
                  ? 'bg-green-500 text-white'
                  : selectedStock <= 0
                  ? 'bg-gray-300 text-gray-500'
                  : 'bg-[#C9A961] text-white'
              }`}
            >
              <ShoppingBag size={18} />
              {addedToCart ? 'اضافه شد' : selectedStock <= 0 ? 'ناموجود' : 'افزودن'}
            </button>
          </div>
        </div>
      )}

      <AnimatePresence>
        {compareIds.length > 0 && (
          <m.button
            initial={{ scale: 0, opacity: 0, y: 50 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0, opacity: 0, y: 50 }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setIsCompareOpen(true)}
            className="fixed z-40 h-14 w-14 lg:w-auto lg:px-5 rounded-full bg-[#1E3A5F] text-white shadow-2xl flex items-center justify-center gap-3 font-bold border border-[#C9A961]/40 left-4 bottom-40 lg:bottom-6 lg:left-auto lg:right-6"
            aria-label="مقایسه محصولات"
          >
            <div className="relative">
              <GitCompare size={22} />
              <span className="absolute -top-2 -right-2 bg-[#C9A961] text-[#1E3A5F] text-[10px] w-5 h-5 rounded-full flex items-center justify-center border-2 border-[#1E3A5F] font-bold">
                {compareIds.length}
              </span>
            </div>
            <span className="text-sm hidden lg:inline">مقایسه محصولات</span>
          </m.button>
        )}
      </AnimatePresence>

      <CompareDrawer
        isOpen={isCompareOpen}
        onClose={() => setIsCompareOpen(false)}
        products={compareProducts}
        goldRate={goldRate}
        onClear={handleClearCompare}
      />

      <AnimatePresence>
        {toast && (
          <m.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 bg-[#1E3A5F] text-white text-sm px-5 py-3 rounded-xl shadow-2xl"
          >
            {toast}
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function PriceRow({ label, value }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-gray-300">{label}</span>
      <span className="font-medium" dir="ltr">
        {formatPrice(value)}
      </span>
    </div>
  );
}

function ActionBtn({ icon: Icon, label, active, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`flex-1 flex flex-col items-center gap-1 py-3 rounded-xl border transition-all ${
        active
          ? 'bg-[#C9A961]/10 border-[#C9A961] text-[#C9A961]'
          : 'bg-white border-gray-200 text-gray-500 hover:border-[#C9A961] hover:text-[#C9A961]'
      }`}
    >
      <Icon size={18} className={active ? 'fill-[#C9A961]' : ''} />
      <span className="text-[10px] font-medium">{label}</span>
    </button>
  );
}

function TrustItem({ icon: Icon, title, desc }) {
  return (
    <div className="flex items-start gap-2 p-3 bg-white rounded-xl border border-gray-100">
      <div className="w-8 h-8 rounded-lg bg-[#C9A961]/10 flex items-center justify-center shrink-0">
        <Icon size={16} className="text-[#C9A961]" />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-bold text-[#1E3A5F]">{title}</p>
        <p className="text-[10px] text-gray-500 mt-0.5">{desc}</p>
      </div>
    </div>
  );
}

function SpecRow({ label, value }) {
  return (
    <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
      <span className="text-sm text-gray-500">{label}</span>
      <span className="text-sm font-bold text-[#1E3A5F]">{value}</span>
    </div>
  );
}

function ProductSkeleton() {
  return (
    <div className="bg-[#FAFAF8] min-h-screen py-12">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid lg:grid-cols-2 gap-12">
          <div className="aspect-square bg-gray-200 rounded-3xl animate-pulse" />
          <div className="space-y-4">
            <div className="h-8 bg-gray-200 rounded-xl w-3/4 animate-pulse" />
            <div className="h-4 bg-gray-200 rounded-xl w-1/2 animate-pulse" />
            <div className="h-32 bg-gray-200 rounded-2xl animate-pulse" />
            <div className="h-12 bg-gray-200 rounded-xl animate-pulse" />
          </div>
        </div>
      </div>
    </div>
  );
}

function ProductNotFound() {
  return (
    <div className="bg-[#FAFAF8] min-h-screen flex items-center justify-center px-6">
      <div className="text-center max-w-md">
        <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-[#C9A961]/10 flex items-center justify-center">
          <AlertCircle size={40} className="text-[#C9A961]" />
        </div>
        <h2 className="text-2xl font-bold text-[#1E3A5F] mb-3">محصول پیدا نشد</h2>
        <p className="text-gray-500 mb-6">ممکن است محصول حذف شده باشد یا لینک اشتباه باشد</p>
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 px-6 py-3 bg-[#1E3A5F] text-white rounded-xl font-bold hover:bg-[#152A45] transition-colors"
        >
          بازگشت به فروشگاه
          <ArrowRight size={16} />
        </Link>
      </div>
    </div>
  );
}