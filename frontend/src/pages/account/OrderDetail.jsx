import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { 
  Package, ArrowRight, MapPin, Clock, CreditCard, 
  FileText, CheckCircle2, Truck, AlertCircle, Home, RotateCcw
} from 'lucide-react';
import { m } from 'framer-motion';
import api from '../../services/api';

const formatPrice = (num) => {
  if (!num || isNaN(num)) return '۰';
  return Math.round(Number(num)).toLocaleString('fa-IR');
};

const STATUS_COLORS = {
  pending: 'bg-yellow-50 text-yellow-700 border-yellow-200',
  paid: 'bg-blue-50 text-blue-700 border-blue-200',
  processing: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  shipped: 'bg-purple-50 text-purple-700 border-purple-200',
  delivered: 'bg-green-50 text-green-700 border-green-200',
  cancelled: 'bg-red-50 text-red-700 border-red-200',
};

// 🚀 کش برای حس اپلیکیشن
const orderDetailCache = {};

export default function OrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [order, setOrder] = useState(() => orderDetailCache[id] || null);
  const [loading, setLoading] = useState(!orderDetailCache[id]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (orderDetailCache[id]) {
      setOrder(orderDetailCache[id]);
      setLoading(false);
    } else {
      setLoading(true);
    }

    let cancelled = false;
    const fetchOrder = async () => {
      try {
        const res = await api.get(`/orders/${id}/`);
        if (!cancelled) {
          orderDetailCache[id] = res.data;
          setOrder(res.data);
          setError('');
        }
      } catch (err) {
        if (!cancelled) setError('سفارش پیدا نشد یا دسترسی ندارید.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchOrder();
    return () => { cancelled = true; };
  }, [id]);

  if (loading) return <OrderDetailSkeleton />;
  if (error || !order) return <OrderNotFound />;

  const statusColor = STATUS_COLORS[order.status] || STATUS_COLORS.pending;

  // محاسبه دقیق ایندکس برای تایم‌لاین
  let currentIndex = order.timeline.findIndex(s => s.active);
  if (currentIndex === -1) {
    currentIndex = Math.max(0, order.timeline.filter(s => s.done).length - 1);
  }

  return (
    <m.div 
      initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
      className="space-y-6 max-w-4xl mx-auto"
    >
      {/* هدر و بازگشت */}
      <div className="flex items-center justify-between">
        <button 
          onClick={() => navigate('/account/orders')}
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-[#1E3A5F] transition-colors"
        >
          <ArrowRight size={16} />
          بازگشت به سفارش‌ها
        </button>
        <div className="text-left">
          <h1 className="text-lg font-bold text-[#1E3A5F]">سفارش {order.code}</h1>
          <p className="text-xs text-gray-500">{order.created_at_jalali}</p>
        </div>
      </div>

      {/* 🎬 تایم‌لاین افقی */}
      <div className="bg-white rounded-3xl border border-gray-200 p-6 md:p-8">
        <div className="relative flex items-start justify-between">
          
          {/* خط پس‌زمینه */}
          <div className="absolute top-5 right-8 left-8 h-0.5 bg-gray-200" />

          {/* خط پیشرفت طلایی */}
          <div
            className="absolute top-5 right-8 h-0.5 bg-[#C9A961] transition-all duration-1000"
            style={{ width: `calc(${(currentIndex / (order.timeline.length - 1)) * 100}%)` }}
          />

          {order.timeline.map((step, index) => {
            const isDone = index < currentIndex;
            const isCurrent = index === currentIndex;
            const isFuture = index > currentIndex;

            let Icon = FileText;
            if (step.key === 'pending') Icon = FileText;
            else if (step.key === 'paid') Icon = CheckCircle2;
            else if (step.key === 'processing') Icon = Package;
            else if (step.key === 'shipped') Icon = Truck;
            else if (step.key === 'delivered') Icon = Home;

            return (
              <div key={step.key} className="flex flex-col items-center gap-2 relative z-10 w-16">
                {/* 👇 bg-white از اینجا حذف شد تا رنگ‌ها اعمال شوند */}
                <div className={`
                  w-10 h-10 rounded-full flex items-center justify-center shrink-0 border-2 transition-all duration-500
                  ${isDone ? 'bg-[#C9A961] border-[#C9A961] text-white' : ''}
                  ${isCurrent ? 'bg-white border-[#1E3A5F] text-[#1E3A5F] ring-4 ring-[#1E3A5F]/10' : ''}
                  ${isFuture ? 'bg-white border-gray-200 text-gray-300' : ''}
                `}>
                  {isDone ? (
                    <CheckCircle2 size={18} className="text-white" />
                  ) : (
                    <Icon size={18} />
                  )}
                </div>
                <span className={`
                  text-[10px] md:text-xs font-bold text-center
                  ${isDone || isCurrent ? 'text-[#1E3A5F]' : 'text-gray-400'}
                `}>
                  {step.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {/* ستون اقلام و مالی */}
        <div className="md:col-span-2 space-y-6">
          <div className="bg-white rounded-3xl border border-gray-200 p-5 md:p-6">
            <h2 className="font-bold text-[#1E3A5F] flex items-center gap-2 mb-4">
              <Package size={18} className="text-[#C9A961]" />
              اقلام سفارش
            </h2>
            
            <div className="space-y-4">
              {order.items?.map((item) => (
                <div key={item.id} className="flex gap-4 p-3 bg-gray-50 rounded-2xl border border-gray-100">
                  <div className="w-16 h-16 md:w-20 md:h-20 rounded-xl overflow-hidden bg-white shrink-0">
                    {item.image_snapshot ? (
                      <img src={item.image_snapshot} alt={item.name_snapshot} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-300"><Package size={24} /></div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-bold text-[#1E3A5F] truncate">{item.name_snapshot}</h3>
                    <div className="flex items-center gap-2 text-[10px] md:text-xs text-gray-500 mt-1">
                      <span>{item.weight} گرم</span>
                      <span>•</span>
                      <span>{item.karat} عیار</span>
                      <span>•</span>
                      <span>تعداد: {item.quantity}</span>
                    </div>
                    <div className="mt-2 flex justify-between items-end">
                      <span className="text-[10px] text-gray-400">مبلغ کل این ردیف:</span>
                      <span className="text-sm font-bold text-[#1E3A5F]" dir="ltr">
                        {formatPrice(item.total)} تومان
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 pt-4 border-t border-gray-100 space-y-2 text-sm">
              <div className="flex justify-between text-gray-500">
                <span>جمع اقلام</span>
                <span dir="ltr">{formatPrice(order.subtotal)} تومان</span>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between text-red-500">
                  <span>تخفیف</span>
                  <span dir="ltr">- {formatPrice(order.discount)} تومان</span>
                </div>
              )}
              <div className="flex justify-between text-gray-500">
                <span>هزینه ارسال</span>
                <span dir="ltr">{order.shipping_cost > 0 ? `${formatPrice(order.shipping_cost)} تومان` : 'رایگان'}</span>
              </div>
              <div className="flex justify-between font-bold text-[#1E3A5F] text-base pt-2 border-t border-gray-100 mt-2">
                <span>مبلغ نهایی</span>
                <span dir="ltr">{formatPrice(order.total)} تومان</span>
              </div>
            </div>
          </div>
        </div>

        {/* ستون اطلاعات ارسال */}
        <div className="space-y-6">
          <div className="bg-white rounded-3xl border border-gray-200 p-5">
            <h2 className="font-bold text-[#1E3A5F] flex items-center gap-2 mb-4">
              <MapPin size={18} className="text-[#C9A961]" />
              اطلاعات گیرنده
            </h2>
            <div className="space-y-3 text-sm text-gray-600">
              <p className="font-bold text-[#1E3A5F]">{order.receiver_name}</p>
              <p dir="ltr" className="text-right">{order.receiver_phone}</p>
              <p>{order.province}، {order.city}</p>
              <p className="text-xs leading-relaxed text-gray-500">{order.full_address}</p>
              <p className="text-xs text-gray-400">کد پستی: {order.postal_code}</p>
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-gray-200 p-5">
            <h2 className="font-bold text-[#1E3A5F] flex items-center gap-2 mb-4">
              <FileText size={18} className="text-[#C9A961]" />
              وضعیت پرداخت
            </h2>
            <div className={`p-3 rounded-xl border text-center font-bold text-sm ${statusColor}`}>
              {order.payment_status_label}
            </div>
            {order.tracking_code && (
              <div className="mt-4 p-3 bg-blue-50 rounded-xl border border-blue-100">
                <p className="text-xs text-blue-600 mb-1">کد رهگیری مرسوله:</p>
                <p className="text-xs text-gray-500 mt-2">روش پرداخت: {order.payment_method || 'نامشخص'}</p>
                <p className="font-bold text-[#1E3A5F] text-center" dir="ltr">{order.tracking_code}</p>
              </div>
            )}
            
                        {/* 👇 دکمه‌های فاکتور و مرجوعی را اینجا اضافه کن */}
            <div className="mt-4 space-y-2">
              <a
                href={`http://localhost:8000/api/orders/${order.id}/invoice/`}
                target="_blank"
                rel="noreferrer"
                className="w-full flex items-center justify-center gap-2 py-2.5 bg-gray-100 text-gray-700 rounded-xl text-sm font-bold hover:bg-gray-200 transition"
              >
                <FileText size={16} />
                دانلود فاکتور
              </a>

              {order.status === 'delivered' && (
                <button
                  onClick={() => {
                    const reason = prompt('لطفاً دلیل مرجوعی را وارد کنید:');
                    if (reason) {
                      api.post(`/orders/${order.id}/return/`, { reason })
                        .then(() => alert('درخواست مرجوعی ثبت شد'))
                        .catch(() => alert('خطا در ثبت مرجوعی'));
                    }
                  }}
                  className="w-full flex items-center justify-center gap-2 py-2.5 bg-red-50 text-red-600 rounded-xl text-sm font-bold hover:bg-red-100 transition"
                >
                  <RotateCcw size={16} />
                  درخواست مرجوعی / تعویض
                </button>
              )}
            </div>
            {order.status === 'pending' && (
              <div className="mt-4 p-4 bg-yellow-50 rounded-xl border border-yellow-200 text-center">
                <AlertCircle size={20} className="text-yellow-600 mx-auto mb-2" />
                <p className="text-xs text-yellow-800 mb-3">این سفارش در انتظار پرداخت است. قیمت‌ها فقط تا ۱۵ دقیقه دیگر معتبر هستند.</p>
                <button className="w-full py-2.5 bg-[#C9A961] text-white rounded-xl text-sm font-bold hover:bg-[#B89851] transition-colors">
                  پرداخت سفارش
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </m.div>
  );
}

function OrderDetailSkeleton() {
  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-pulse">
      <div className="h-8 w-32 bg-gray-200 rounded-lg" />
      <div className="h-32 bg-gray-200 rounded-3xl" />
      <div className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-2 h-96 bg-gray-200 rounded-3xl" />
        <div className="h-96 bg-gray-200 rounded-3xl" />
      </div>
    </div>
  );
}

function OrderNotFound() {
  return (
    <div className="text-center py-20 bg-white rounded-3xl border border-gray-200 max-w-2xl mx-auto mt-10">
      <AlertCircle size={48} className="mx-auto text-gray-300 mb-4" />
      <h2 className="text-lg font-bold text-[#1E3A5F] mb-2">سفارش پیدا نشد</h2>
      <p className="text-sm text-gray-500 mb-6">ممکن است سفارش حذف شده باشد یا لینک اشتباه باشد.</p>
      <Link to="/account/orders" className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#1E3A5F] text-white rounded-xl font-bold hover:bg-[#152A45] transition-colors">
        <ArrowRight size={16} />
        بازگشت به لیست
      </Link>
    </div>
  );
}