import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ArrowRight, Loader2, Sparkles } from 'lucide-react';
import { m, AnimatePresence } from 'framer-motion';
import api from '../../services/api';
import useGoldPrice from '../../hooks/useGoldPrice';
import { useWishlist } from '../../contexts/WishlistContext';
import ProductCard from '../../components/product/ProductCard';

export default function Wishlist() {
  const { ids } = useWishlist();
  const { goldRate } = useGoldPrice();

  const [allProducts, setAllProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [playingVideoId, setPlayingVideoId] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const res = await api.get('/products/');
        const list = res.data.results || res.data || [];
        if (!cancelled) setAllProducts(list);
      } catch {
        if (!cancelled) setAllProducts([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // فیلتر زنده بر اساس ids → با حذف از علاقه‌مندی، بلافاصله از لیست حذف می‌شود
  const products = allProducts.filter((p) => ids.includes(p.id));

  const isEmpty = !loading && products.length === 0;

  return (
    <div className="space-y-6">
      {/* هدر */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-[#1E3A5F] flex items-center gap-2">
            <Heart size={22} className="text-[#C9A961]" />
            علاقه‌مندی‌های من
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            {loading
              ? 'در حال بارگذاری...'
              : `${products.length.toLocaleString('fa-IR')} محصول ذخیره شده`}
          </p>
        </div>
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 text-sm font-medium text-[#1E3A5F] hover:text-[#C9A961] transition-colors"
        >
          مشاهده فروشگاه
          <ArrowRight size={14} />
        </Link>
      </div>

      {/* حالت بارگذاری */}
      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => (
            <div
              key={i}
              className="bg-white rounded-3xl border border-gray-200 overflow-hidden"
            >
              <div className="aspect-square bg-gray-100 animate-pulse" />
              <div className="p-5 space-y-3">
                <div className="h-4 bg-gray-100 rounded w-3/4 animate-pulse" />
                <div className="h-3 bg-gray-100 rounded w-1/2 animate-pulse" />
                <div className="h-6 bg-gray-100 rounded w-full mt-4 animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* حالت خالی */}
      {isEmpty && (
        <m.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center py-16 bg-white rounded-3xl border border-gray-200"
        >
          <m.div
            animate={{ scale: [1, 1.1, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="inline-flex w-20 h-20 rounded-full bg-[#C9A961]/10 items-center justify-center mb-4"
          >
            <Heart size={36} className="text-[#C9A961]" />
          </m.div>
          <h3 className="text-lg font-bold text-[#1E3A5F] mb-2">
            هنوز محصولی به علاقه‌مندی اضافه نکرده‌اید
          </h3>
          <p className="text-sm text-gray-500 mb-6 max-w-sm mx-auto">
            روی آیکون قلب هر محصول در فروشگاه بزنید تا اینجا ذخیره شود.
          </p>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 px-6 py-3 bg-[#1E3A5F] text-white rounded-xl font-bold hover:bg-[#152A45] transition-colors"
          >
            <Sparkles size={16} />
            شروع خرید
            <ArrowRight size={14} />
          </Link>
        </m.div>
      )}

      {/* گرید محصولات */}
      {!loading && products.length > 0 && (
        <m.div
          layout
          className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4"
        >
          <AnimatePresence mode="popLayout">
            {products.map((product, idx) => (
              <m.div
                key={product.id}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.25 }}
              >
                <ProductCard
                  product={product}
                  goldRate={goldRate}
                  index={idx}
                  playingVideoId={playingVideoId}
                  setPlayingVideoId={setPlayingVideoId}
                />
              </m.div>
            ))}
          </AnimatePresence>
        </m.div>
      )}
    </div>
  );
}