import React, { useState } from 'react';
import { X, GitCompare, Trash2, Gem } from 'lucide-react';
import { m, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';

const formatPrice = (num) => {
  if (!num || isNaN(num)) return '۰';
  return Math.round(num).toLocaleString('fa-IR');
};

function ProductImage({ product, size = 'md' }) {
  const [hasError, setHasError] = useState(false);
  const dimensions = size === 'sm' ? 'w-16 h-16' : 'w-20 h-20';
  const iconSize = size === 'sm' ? 20 : 24;

  return (
    <div
      className={`${dimensions} rounded-xl overflow-hidden border border-white/50 bg-gray-100 shadow-sm flex items-center justify-center shrink-0`}
    >
      {product.main_image && !hasError ? (
        <img
          src={product.main_image}
          alt={product.name}
          referrerPolicy="no-referrer"
          onError={() => setHasError(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <Gem size={iconSize} className="text-gray-400" strokeWidth={1.5} />
      )}
    </div>
  );
}

export default function CompareDrawer({ isOpen, onClose, products, goldRate, onClear }) {
  if (!products || products.length === 0) return null;

  const calcPrice = (product) => {
    const weight = product.min_weight || 0;
    const goldValue = weight * (goldRate / 18) * product.karat;
    const makingCharge = goldValue * (product.making_charge_percent / 100);
    const profit = (goldValue + makingCharge) * (product.profit_percent / 100);
    const vat = (goldValue + makingCharge + profit) * 0.09;
    return goldValue + makingCharge + profit + vat;
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* 🌫️ پس‌زمینه */}
          <m.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/30 backdrop-blur-sm z-[60]"
          />

          {/* 🪟 کانتینر اصلی: position fixed دقیقاً چسبیده به کف */}
          <m.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="fixed inset-x-0 z-[70]"
            style={{ bottom: 0 }} // 👈 صریح در style
          >
            {/* 
              👇 کشوی شیشه‌ای: 
              - لایه شیشه‌ای جداگانه در پس‌زمینه (absolute) که کلیک‌ها رو نمی‌بلعه
              - محتوا روی آن قرار می‌گیره و کلیک‌ها به درستی کار می‌کنند
            */}
            <div className="relative flex flex-col overflow-hidden rounded-t-3xl max-h-[75vh]">
              
              {/* 🎨 لایه پس‌زمینه شیشه‌ای (بدون هیچ تعاملی) */}
              <div
                className="absolute inset-0 rounded-t-3xl pointer-events-none"
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.15)',
                  backdropFilter: 'blur(30px) saturate(180%)',
                  WebkitBackdropFilter: 'blur(30px) saturate(180%)',
                  boxShadow: '0 -20px 60px rgba(30, 58, 95, 0.15), inset 0 1px 0 rgba(255, 255, 255, 0.6)',
                }}
              />

              {/* 📋 محتوای واقعی - روی لایه شیشه‌ای */}
              <div className="relative z-10 flex flex-col max-h-[75vh] overflow-hidden">
                
                {/* هدر */}
                <div
                  className="flex items-center justify-between p-4 sm:p-5 border-b border-white/30 shrink-0"
                  style={{ backgroundColor: 'rgba(255, 255, 255, 0.1)' }}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#1E3A5F] flex items-center justify-center shadow-lg">
                      <GitCompare size={18} className="text-white sm:w-5 sm:h-5" />
                    </div>
                    <div>
                      <h2 className="text-sm sm:text-base font-bold text-[#1E3A5F]">مقایسه محصولات</h2>
                      <p className="text-[10px] sm:text-xs text-[#1E3A5F]/70">
                        {products.length.toLocaleString('fa-IR')} محصول
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        onClear();
                      }}
                      className="text-xs text-red-600 bg-white/40 hover:bg-white/70 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-lg flex items-center gap-1 transition-colors font-medium shadow-sm border border-white/30 cursor-pointer"
                    >
                      <Trash2 size={14} /> <span className="hidden sm:inline">پاک کردن</span>
                    </button>
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        onClose();
                      }}
                      className="relative z-30 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-white/60 hover:bg-white/90 flex items-center justify-center text-[#1E3A5F] transition-colors shadow-sm border border-white/40 cursor-pointer"
                      aria-label="بستن"
                    >
                      <X size={18} />
                    </button>
                  </div>
                </div>

                {/* محتوا */}
                <div
                  className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 custom-scrollbar"
                  style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 16px)' }}
                >
                  {/* 📱 موبایل */}
                  <div className="md:hidden space-y-4 pb-2">
                    {products.map((p) => (
                      <div
                        key={p.id}
                        className="rounded-2xl p-3 sm:p-4 border border-white/40 shadow-sm"
                        style={{ backgroundColor: 'rgba(255, 255, 255, 0.4)' }}
                      >
                        <div className="flex gap-3 mb-3">
                          <ProductImage product={p} size="sm" />
                          <div className="flex-1 min-w-0">
                            <Link
                              to={`/product/${p.slug}`}
                              onClick={onClose}
                              className="font-bold text-[#1E3A5F] text-sm line-clamp-2"
                            >
                              {p.name}
                            </Link>
                            <div className="text-[11px] text-[#1E3A5F]/70 mt-1">
                              {p.min_weight} گرم - {p.karat} عیار
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[13px] mb-2">
                          <div className="flex justify-between border-b border-[#1E3A5F]/10 py-1">
                            <span className="text-[#1E3A5F]/70">اجرت:</span>
                            <span className="font-bold text-[#1E3A5F]">{p.making_charge_percent}٪</span>
                          </div>
                          <div className="flex justify-between border-b border-[#1E3A5F]/10 py-1">
                            <span className="text-[#1E3A5F]/70">سود:</span>
                            <span className="font-bold text-[#1E3A5F]">{p.profit_percent}٪</span>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-[#1E3A5F]/10 flex justify-between items-center">
                          <span className="text-[11px] text-[#1E3A5F]/70">قیمت نهایی:</span>
                          <span className="text-sm font-bold text-[#1E3A5F]">
                            {formatPrice(calcPrice(p))} <span className="text-[10px] font-normal">تومان</span>
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* 🖥️ دسکتاپ */}
                  <div className="hidden md:block">
                    <div className="overflow-x-auto pb-2">
                      <table className="w-full text-sm min-w-[500px] table-fixed">
                        <thead>
                          <tr>
                            <th className="text-right text-xs text-[#1E3A5F]/70 font-bold pb-4 pl-4 sticky right-0 z-10 w-24 bg-[#F4F4F2]">
                              مشخصات
                            </th>
                            {products.map((p) => (
                              <th key={p.id} className="text-center p-3 min-w-[140px] align-top">
                                <div className="flex flex-col items-center h-32 justify-start">
                                  <ProductImage product={p} size="md" />
                                  <Link
                                    to={`/product/${p.slug}`}
                                    onClick={onClose}
                                    className="text-xs font-bold text-[#1E3A5F] hover:text-[#C9A961] line-clamp-2 mt-2"
                                  >
                                    {p.name}
                                  </Link>
                                </div>
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="text-[#1E3A5F]">
                          <tr className="border-t border-white/30">
                            <td className="py-3 pl-4 text-xs font-medium text-[#1E3A5F]/70 sticky right-0 z-10 bg-[#F4F4F2]">وزن</td>
                            {products.map((p) => (
                              <td key={p.id} className="text-center py-3 font-medium">{p.min_weight} گرم</td>
                            ))}
                          </tr>
                          <tr className="border-t border-white/30 bg-white/10">
                            <td className="py-3 pl-4 text-xs font-medium text-[#1E3A5F]/70 sticky right-0 z-10 bg-[#F4F4F2]">عیار</td>
                            {products.map((p) => (
                              <td key={p.id} className="text-center py-3 font-medium">{p.karat} عیار</td>
                            ))}
                          </tr>
                          <tr className="border-t border-white/30">
                            <td className="py-3 pl-4 text-xs font-medium text-[#1E3A5F]/70 sticky right-0 z-10 bg-[#F4F4F2]">اجرت</td>
                            {products.map((p) => (
                              <td key={p.id} className="text-center py-3 font-medium">{p.making_charge_percent}٪</td>
                            ))}
                          </tr>
                          <tr className="border-t border-white/30 bg-white/10">
                            <td className="py-3 pl-4 text-xs font-medium text-[#1E3A5F]/70 sticky right-0 z-10 bg-[#F4F4F2]">سود</td>
                            {products.map((p) => (
                              <td key={p.id} className="text-center py-3 font-medium">{p.profit_percent}٪</td>
                            ))}
                          </tr>
                          <tr className="border-t border-white/50">
                            <td className="py-3 pl-4 text-xs font-bold text-[#1E3A5F] sticky right-0 z-10 bg-[#F4F4F2]">قیمت نهایی</td>
                            {products.map((p) => (
                              <td key={p.id} className="text-center py-3">
                                <span className="text-sm font-bold text-[#1E3A5F]" dir="ltr">
                                  {formatPrice(calcPrice(p))}
                                </span>
                                <span className="text-[10px] text-[#1E3A5F]/70 block">تومان</span>
                              </td>
                            ))}
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </m.div>
        </>
      )}
    </AnimatePresence>
  );
}