import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Package, CheckCircle2, Clock, MapPin, Phone, Truck, Home, AlertCircle, ArrowRight, FileText, CreditCard, XCircle, Copy } from 'lucide-react';
import { m, AnimatePresence } from 'framer-motion';
import FadeIn from '../components/ui/FadeIn';

const STEPS = [
  { id: 'placed', label: 'ثبت سفارش', icon: FileText, desc: 'سفارش شما ثبت شد', summary: 'سفارش شما دریافت شد و در صف بررسی قرار گرفت.' },
  { id: 'paid', label: 'تأیید پرداخت', icon: CheckCircle2, desc: 'پرداخت با موفقیت انجام شد', summary: 'پرداخت شما تأیید شد. فاکتور رسمی صادر گردید.' },
  { id: 'preparing', label: 'در حال آماده‌سازی', icon: Package, desc: 'سفارش شما در حال بسته‌بندی است', summary: 'کارشناسان ما در حال آماده‌سازی و بسته‌بندی هدیه شما هستند.' },
  { id: 'shipped', label: 'ارسال شده', icon: Truck, desc: 'مرسوله تحویل پست شد', summary: 'سفارش شما تحویل پیک شد و در مسیر رسیدن به شماست.' },
  { id: 'delivered', label: 'تحویل داده شد', icon: Home, desc: 'سفارش به دست شما رسید', summary: 'سفارش با موفقیت تحویل داده شد. از خرید شما سپاسگزاریم.' },
];

const StatusAnimation = ({ status }) => {
  return (
    <div className="flex flex-col items-center justify-center py-8">
      <div className="relative w-40 h-40 flex items-center justify-center mb-6">
        <AnimatePresence mode="wait">
          <m.div
            key={status}
            initial={{ opacity: 0, scale: 0.8, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: -20 }}
            transition={{ type: "spring", stiffness: 300, damping: 20 }}
            className="w-full h-full flex items-center justify-center"
          >
            {status === 'placed' && (
              <div className="relative">
                <FileText size={80} className="text-[#1E3A5F] opacity-20" strokeWidth={1} />
                <m.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.3, type: "spring" }} className="absolute inset-0 flex items-center justify-center">
                  <CheckCircle2 size={40} className="text-[#C9A961]" />
                </m.div>
              </div>
            )}
            {status === 'paid' && (
              <div className="relative flex flex-col items-center">
                <CreditCard size={80} className="text-[#1E3A5F]" strokeWidth={1.5} />
                <m.div initial={{ y: -40, opacity: 0 }} animate={{ y: 10, opacity: 1 }} transition={{ delay: 0.3, type: "spring", bounce: 0.5 }} className="absolute w-8 h-8 bg-[#C9A961] rounded-full border-2 border-white shadow-lg flex items-center justify-center text-white font-bold text-xs">✓</m.div>
              </div>
            )}
            {status === 'preparing' && (
              <div className="relative flex flex-col items-center">
                <Package size={80} className="text-[#1E3A5F]" strokeWidth={1.5} />
                <m.div animate={{ y: [-5, 5, -5] }} transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }} className="absolute top-2 w-20 h-2 bg-[#C9A961] rounded-full" />
              </div>
            )}
            {status === 'shipped' && (
              <div className="relative w-full h-full flex flex-col justify-end items-center pb-4">
                <div className="absolute bottom-4 w-full overflow-hidden h-1 flex justify-center">
                  <m.div animate={{ x: [0, -40] }} transition={{ repeat: Infinity, duration: 0.5, ease: "linear" }} className="flex gap-4 w-[200%]">
                    {[1,2,3,4,5,6].map(i => <div key={i} className="w-6 h-0.5 bg-gray-300" />)}
                  </m.div>
                </div>
                <m.div animate={{ y: [-2, 2, -2] }} transition={{ repeat: Infinity, duration: 0.5, ease: "easeInOut" }} className="relative z-10">
                  <svg width="100" height="70" viewBox="0 0 100 70" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="25" cy="55" r="12" stroke="#1E3A5F" strokeWidth="4"/>
                    <circle cx="75" cy="55" r="12" stroke="#1E3A5F" strokeWidth="4"/>
                    <path d="M25 55 L40 40 L65 40 L75 55" stroke="#1E3A5F" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M40 40 L50 25 L65 40" fill="#C9A961"/>
                    <path d="M50 25 C45 15, 60 10, 65 20" stroke="#1E3A5F" strokeWidth="4" strokeLinecap="round"/>
                    <circle cx="63" cy="12" r="5" fill="#1E3A5F"/>
                  </svg>
                </m.div>
              </div>
            )}
            {status === 'delivered' && (
              <div className="relative flex flex-col items-center">
                <Home size={80} className="text-[#1E3A5F]" strokeWidth={1.5} />
                <m.div initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.4, type: "spring" }} className="absolute -bottom-2 -right-2 bg-green-500 text-white p-1.5 rounded-full border-4 border-[#FAFAF8]">
                  <CheckCircle2 size={20} />
                </m.div>
              </div>
            )}
          </m.div>
        </AnimatePresence>
      </div>
      <div className="text-center max-w-sm mx-auto">
        <h3 className="text-xl font-bold text-[#1E3A5F] mb-2">{STEPS.find(s => s.id === status)?.label}</h3>
        <p className="text-gray-600 text-sm leading-relaxed">{STEPS.find(s => s.id === status)?.summary}</p>
      </div>
    </div>
  );
};

export default function Track() {
  const [orderCode, setOrderCode] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const navigate = useNavigate();

  const phoneValid = /^09\d{9}$/.test(phone);
  const phoneError = phone.length > 0 && !phoneValid ? (phone.length !== 11 ? `${11 - phone.length} رقم دیگر وارد کنید` : 'شماره باید با ۰۹ شروع شود') : '';
  
  const orderValid = orderCode.trim().length >= 5;
  const orderError = orderCode.length > 0 && !orderValid ? 'کد سفارش معتبر نیست' : '';

  const canSubmit = phoneValid && orderValid && !loading;

  const handleTrack = async (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    setError('');
    setNotFound(false);
    setLoading(true);

    try {
      await new Promise(r => setTimeout(r, 800)); 
      
      if (orderCode.toUpperCase() === 'WRONG') {
        setNotFound(true);
        return;
      }

      setResult({
        code: orderCode,
        status: 'shipped', // برای تست انیمیشن‌های مختلف این را عوض کنید
        items: [{ name: 'گوشواره اسپادانا طلا', weight: '۵.۰۵ گرم', qty: 1, price: '۱۶۶٬۳۰۰٬۰۰۰' }],
        total: '۱۶۶٬۳۰۰٬۰۰۰',
        trackingCode: '۱۲۳۴۵۶۷۸۹۰',
        estimatedDelivery: '۱۴۰۳/۰۸/۰۵',
        address: 'استان البرز، کرج، عظیمیه، بلوار طالقانی، پلاک ۱۲۰',
      });
    } catch {
      setError('ارتباط با سرور برقرار نشد.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setResult(null);
    setNotFound(false);
    setOrderCode('');
    setPhone('');
    setError('');
  };

  const currentIndex = result ? STEPS.findIndex(s => s.id === result.status) : 0;

  return (
    <div className="min-h-screen bg-[#FAFAF8] py-16">
      <div className="max-w-3xl mx-auto px-6">
        
        {!result && !notFound && (
          <FadeIn>
            <div className="text-center mb-10">
              <div className="w-16 h-16 mx-auto bg-[#F5EDD8] rounded-2xl flex items-center justify-center mb-6">
                <Search className="text-[#C9A961]" size={28} />
              </div>
              <h1 className="text-3xl md:text-4xl font-bold text-[#1E3A5F] mb-3">ردیابی سفارش</h1>
              <p className="text-gray-600">کد سفارش و شماره موبایل خود را وارد کنید تا وضعیت سفارش را ببینید.</p>
            </div>
          </FadeIn>
        )}

        {!result && !notFound && (
          <FadeIn delay={100}>
            <form onSubmit={handleTrack} className="bg-white border border-gray-200 rounded-2xl p-8 shadow-sm">
              <div className="space-y-5">
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">کد سفارش</label>
                  <div className="relative">
                    <FileText className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                    <input
                      type="text"
                      value={orderCode}
                      onChange={(e) => setOrderCode(e.target.value.toUpperCase())}
                      className={`w-full h-12 pr-10 pl-10 rounded-xl border text-gray-900 focus:outline-none focus:ring-1 transition-colors ${
                        orderCode.length === 0 ? 'border-gray-300 focus:border-[#1E3A5F] focus:ring-[#1E3A5F]'
                        : orderValid ? 'border-green-400 focus:border-green-500 focus:ring-green-200'
                        : 'border-red-400 focus:border-red-500 focus:ring-red-200'
                      }`}
                      placeholder="مثلاً ORD-1403-00456"
                      dir="ltr"
                    />
                    <div className={`absolute left-3 top-1/2 -translate-y-1/2 transition-all duration-300 ${orderCode.length > 0 && !orderValid ? 'opacity-100 scale-100' : 'opacity-0 scale-50 pointer-events-none'}`}>
                      <AlertCircle size={20} className="text-red-500" />
                    </div>
                    <div className={`absolute left-3 top-1/2 -translate-y-1/2 transition-all duration-300 ${orderValid && orderCode.length > 0 ? 'opacity-100 scale-100' : 'opacity-0 scale-50 pointer-events-none'}`}>
                      <CheckCircle2 size={20} className="text-green-500" />
                    </div>
                  </div>
                  <div className={`overflow-hidden transition-all duration-300 ${orderError ? 'max-h-8 mt-1.5 opacity-100' : 'max-h-0 opacity-0'}`}>
                    <p className="text-xs text-red-600 flex items-center gap-1"><AlertCircle size={12} />{orderError}</p>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">شماره موبایل</label>
                  <div className="relative">
                    <Phone className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/[^\d]/g, ''))}
                      className={`w-full h-12 pr-10 pl-10 rounded-xl border text-gray-900 focus:outline-none focus:ring-1 transition-colors ${
                        phone.length === 0 ? 'border-gray-300 focus:border-[#1E3A5F] focus:ring-[#1E3A5F]'
                        : phoneValid ? 'border-green-400 focus:border-green-500 focus:ring-green-200'
                        : 'border-red-400 focus:border-red-500 focus:ring-red-200'
                      }`}
                      placeholder="09121234567"
                      dir="ltr"
                      maxLength={11}
                    />
                    <div className={`absolute left-3 top-1/2 -translate-y-1/2 transition-all duration-300 ${phone.length > 0 && !phoneValid ? 'opacity-100 scale-100' : 'opacity-0 scale-50 pointer-events-none'}`}>
                      <AlertCircle size={20} className="text-red-500" />
                    </div>
                    <div className={`absolute left-3 top-1/2 -translate-y-1/2 transition-all duration-300 ${phoneValid && phone.length > 0 ? 'opacity-100 scale-100' : 'opacity-0 scale-50 pointer-events-none'}`}>
                      <CheckCircle2 size={20} className="text-green-500" />
                    </div>
                  </div>
                  <div className={`overflow-hidden transition-all duration-300 ${phoneError ? 'max-h-8 mt-1.5 opacity-100' : 'max-h-0 opacity-0'}`}>
                    <p className="text-xs text-red-600 flex items-center gap-1"><AlertCircle size={12} />{phoneError}</p>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={!canSubmit}
                  className="w-full h-12 mt-4 bg-[#1E3A5F] text-white rounded-xl font-medium hover:bg-[#152A45] transition-all flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <>
                      <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      در حال جستجو...
                    </>
                  ) : (
                    <>
                      <Search size={18} />
                      ردیابی سفارش
                    </>
                  )}
                </button>
              </div>
            </form>
          </FadeIn>
        )}

        {notFound && (
          <FadeIn delay={100}>
            <div className="bg-white border border-gray-200 rounded-2xl p-12 shadow-sm text-center">
              <div className="w-24 h-24 mx-auto bg-red-50 rounded-full flex items-center justify-center mb-6">
                <XCircle size={48} className="text-red-500" />
              </div>
              <h2 className="text-2xl font-bold text-[#1E3A5F] mb-3">سفارشی یافت نشد</h2>
              <p className="text-gray-600 mb-8 max-w-md mx-auto">
                سفارشی با این کد و شماره موبایل در سیستم ما ثبت نشده است. لطفاً اطلاعات وارد شده را بررسی کنید.
              </p>
              <button onClick={handleReset} className="px-8 h-12 bg-[#1E3A5F] text-white rounded-xl font-medium hover:bg-[#152A45] transition-all">
                تلاش دوباره
              </button>
            </div>
          </FadeIn>
        )}

        {result && (
          <FadeIn delay={100}>
            <div className="space-y-6">
              <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
                <div className="flex items-start justify-between flex-wrap gap-4">
                  <div>
                    <p className="text-sm text-gray-500 mb-1">کد سفارش</p>
                    <p className="text-xl font-bold text-[#1E3A5F] font-mono" dir="ltr">{result.code}</p>
                  </div>
                  <button onClick={handleReset} className="text-sm text-gray-500 hover:text-[#1E3A5F] flex items-center gap-1">
                    ردیابی سفارش دیگر <ArrowRight size={16} />
                  </button>
                </div>
              </div>

              <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
                <StatusAnimation status={result.status} />

                <div className="h-px bg-gray-100 w-full" />
                
                {/* 🎬 تایم‌لاین */}
                <div className="p-8 relative">
                  <div className="absolute top-[52px] bottom-[52px] right-[52px] w-0.5 bg-gray-200" />
                  <div 
                    className="absolute top-[52px] right-[52px] w-0.5 bg-[#C9A961] transition-all duration-1000"
                    style={{ 
                      height: `calc(${(currentIndex / (STEPS.length - 1)) * 100}% - ${currentIndex === 4 ? '0px' : '0px'})` 
                    }}
                  />

                  <div className="space-y-8">
                    {STEPS.map((step, index) => {
                      const isDone = index < currentIndex;
                      const isCurrent = index === currentIndex;
                      const isFuture = index > currentIndex;
                      const Icon = step.icon;
                      
                      return (
                        <div key={step.id} className="relative flex items-center gap-6">
                          
                          {/* 👇 اصلاح نهایی کلاس‌های آیکون */}
                          <div className={`
                            relative z-10 w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-all duration-500
                            ${isDone ? 'bg-[#C9A961] border-2 border-[#C9A961] text-white' : ''}
                            ${isCurrent ? 'bg-white border-2 border-[#1E3A5F] text-[#1E3A5F] ring-4 ring-[#1E3A5F]/10' : ''}
                            ${isFuture ? 'bg-white border-2 border-gray-200 text-gray-300' : ''}
                          `}>
                            <Icon size={18} />
                          </div>
                          
                          <div>
                            <p className={`font-bold ${isFuture ? 'text-gray-400' : (isCurrent ? 'text-[#1E3A5F]' : 'text-gray-800')}`}>
                              {step.label}
                              {isCurrent && (
                                <span className="mr-2 inline-flex items-center gap-1 text-[10px] bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full">
                                  فعلی
                                </span>
                              )}
                            </p>
                            <p className={`text-xs mt-0.5 ${isFuture ? 'text-gray-400' : 'text-gray-500'}`}>{step.desc}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* اطلاعات تکمیلی */}
                <div className="px-8 pb-8">
                  
                  {/* باکس کد رهگیری */}
                  {result.trackingCode && (
                    <div className="mb-6 relative overflow-hidden rounded-xl bg-gradient-to-r from-gray-50 to-[#F8F6F0] border border-gray-200 p-1">
                      <div className="flex flex-col sm:flex-row justify-between items-center bg-white/60 backdrop-blur-sm rounded-lg p-4 gap-4">
                        <div className="flex items-center gap-3 w-full sm:w-auto">
                          <div className="w-10 h-10 rounded-full bg-[#F5EDD8] flex items-center justify-center shrink-0">
                            <Truck size={20} className="text-[#C9A961]" />
                          </div>
                          <div>
                            <p className="text-xs text-gray-500 mb-0.5">کد رهگیری پستی</p>
                            <p className="font-bold font-mono text-[#1E3A5F] text-lg tracking-wider" dir="ltr">{result.trackingCode}</p>
                          </div>
                        </div>
                        <button 
                          onClick={() => navigator.clipboard.writeText(result.trackingCode)}
                          className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-lg text-sm text-gray-600 hover:text-[#1E3A5F] hover:border-[#1E3A5F] hover:bg-[#1E3A5F]/5 transition-all"
                        >
                          <Copy size={16} />
                          کپی کد
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-gray-50 rounded-xl">
                      <p className="text-xs text-gray-500 mb-1">تاریخ تخمینی تحویل</p>
                      <p className="font-bold text-[#1E3A5F] flex items-center gap-2">
                        <Clock size={16} className="text-[#C9A961]" />
                        {result.estimatedDelivery}
                      </p>
                    </div>
                    <div className="p-4 bg-gray-50 rounded-xl">
                      <p className="text-xs text-gray-500 mb-1">آدرس تحویل</p>
                      <p className="text-sm text-gray-700 flex items-start gap-2">
                        <MapPin size={16} className="text-[#C9A961] shrink-0 mt-0.5" />
                        <span className="line-clamp-2">{result.address}</span>
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </FadeIn>
        )}
      </div>
    </div>
  );
}