import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { m, AnimatePresence } from 'framer-motion';
import { Bell, X, Trash2, Loader2, Package } from 'lucide-react';
import usePriceAlerts from '../../hooks/usePriceAlerts';

const formatPrice = (num) => {
  if (!num || isNaN(num)) return '۰';
  return Math.round(Number(num)).toLocaleString('fa-IR');
};

export default function PriceAlertsDrawer({ isOpen, onClose }) {
  const { alerts, loading, removeAlert, refetch } = usePriceAlerts();

  // هر بار کشو باز شد، یک بار تازه‌سازی کن
  useEffect(() => {
    if (isOpen) refetch();
  }, [isOpen, refetch]);

  const handleRemove = async (item) => {
    try {
      await removeAlert(item);
    } catch (err) {
      console.error('خطا در حذف هشدار:', err);
    }
  };

  if (typeof document === 'undefined' || !document.body) return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <>
          {/* بک‌دراپ */}
          <m.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50"
          />

          {/* کشو */}
          <m.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="fixed top-0 right-0 bottom-0 w-[90%] max-w-md z-50 flex flex-col overflow-hidden border-l border-white/50"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.35)',
              backdropFilter: 'blur(30px) saturate(180%)',
              WebkitBackdropFilter: 'blur(30px) saturate(180%)',
              boxShadow:
                '-20px 0 60px rgba(30, 58, 95, 0.15), inset 1px 0 0 rgba(255, 255, 255, 0.6)',
            }}
          >
            {/* هدر */}
            <div
              className="flex items-center justify-between p-5 border-b border-white/40"
              style={{ backgroundColor: 'rgba(255, 255, 255, 0.15)' }}
            >
              <div className="flex items-center gap-2">
                <Bell size={18} className="text-[#C9A961]" />
                <h2 className="font-bold text-[#1E3A5F]">هشدارهای قیمت من</h2>
              </div>
              <button
                onClick={onClose}
                className="w-10 h-10 rounded-full bg-white/50 hover:bg-white/80 flex items-center justify-center text-[#1E3A5F] border border-white/40 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* محتوا */}
            <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
              {loading ? (
                <div className="flex flex-col items-center justify-center h-40">
                  <Loader2 className="w-8 h-8 text-[#C9A961] animate-spin" />
                </div>
              ) : alerts.length === 0 ? (
                <div className="text-center py-16">
                  <Bell size={48} className="mx-auto text-gray-300 mb-4" />
                  <p className="text-sm text-gray-500 mb-2">
                    هنوز هشدار قیمتی ثبت نکرده‌اید.
                  </p>
                  <p className="text-xs text-gray-400">
                    در صفحه هر محصول روی «هشدار قیمت» بزنید.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {alerts.map((item) => {
                    const productUrl = item.product_slug
                      ? `/product/${item.product_slug}`
                      : '/shop';

                    return (
                      <div
                        key={item.id}
                        className="bg-white/70 backdrop-blur-md rounded-2xl border border-white/60 p-3 flex items-center gap-3 shadow-sm"
                      >
                        <Link to={productUrl} onClick={onClose} className="shrink-0">
                          <div className="w-16 h-16 rounded-xl overflow-hidden bg-gray-100 flex items-center justify-center">
                            {item.product_image ? (
                              <img
                                src={item.product_image}
                                alt={item.product_name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <Package size={24} className="text-gray-300" />
                            )}
                          </div>
                        </Link>

                        <div className="flex-1 min-w-0">
                          <Link to={productUrl} onClick={onClose}>
                            <h3 className="text-sm font-bold text-[#1E3A5F] truncate hover:text-[#C9A961] transition-colors">
                              {item.product_name}
                            </h3>
                          </Link>
                          <div className="mt-1 text-xs">
                            <span className="text-gray-500">قیمت هدف: </span>
                            <span className="font-bold text-[#C9A961]" dir="ltr">
                              {formatPrice(item.target_price)} تومان
                            </span>
                          </div>
                        </div>

                        <button
                          onClick={() => handleRemove(item)}
                          className="w-8 h-8 rounded-lg bg-red-50 hover:bg-red-100 flex items-center justify-center text-red-500 transition-colors shrink-0"
                          aria-label="حذف هشدار"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </m.div>
        </>
      )}
    </AnimatePresence>,
    document.body
  );
}