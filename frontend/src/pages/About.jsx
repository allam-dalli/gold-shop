import React, { useEffect, useRef, useState } from 'react';
import { MapPin, Phone, Clock, Send, Navigation, Loader2 } from 'lucide-react';
import FadeIn from '../components/ui/FadeIn';
import AnimatedCounter from '../components/ui/AnimatedCounter';
import api from '../services/api';

function validateName(value) {
  if (!value.trim()) return '';
  const parts = value.trim().split(/[ \u200c\-’']+/);
  if (parts.some((part) => !part || !Array.from(part).every((char) => /\p{L}/u.test(char)))) {
    return 'نام فقط می‌تواند شامل حروف و جداکننده‌های مجاز باشد.';
  }
  return '';
}

function validatePhone(value) {
  if (!value) return '';
  if (!/^[+]?[0-9]*$/.test(value)) {
    return 'شماره موبایل نباید شامل حروف یا فاصله باشد.';
  }

  if (value.startsWith('+')) {
    if (!'+98'.startsWith(value) && !value.startsWith('+98')) {
      return 'شماره باید با 09 یا +98 شروع شود.';
    }
    if (value.length <= 3) return '';
  } else {
    if (!value.startsWith('0')) {
      return 'شماره باید با 09 یا +98 شروع شود.';
    }
    if (value.length >= 2 && !value.startsWith('09')) {
      return 'شماره باید با 09 یا +98 شروع شود.';
    }
  }

  const normalized = value.startsWith('+98') ? '0' + value.slice(3) : value;
  if (normalized.length > 11) {
    return 'شماره موبایل باید ۱۱ رقم و با 09 شروع شود.';
  }
  if (normalized.startsWith('09') && normalized.length < 11) {
    return 'شماره موبایل باید ۱۱ رقم و با 09 شروع شود.';
  }
  if (normalized.length === 11 && !/^09[0-9]{9}$/.test(normalized)) {
    return 'شماره موبایل معتبر نیست.';
  }
  return '';
}

function validateMessage(value) {
  return value.trim() ? '' : (value ? 'متن پیام نمی‌تواند فقط شامل فاصله باشد.' : '');
}

export default function About() {
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    subject: 'سوال درباره محصولات',
    message: '',
  });
  const [formStatus, setFormStatus] = useState('idle'); // idle | loading | success | error
  const [formError, setFormError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({ name: '', phone: '', message: '' });
  const submitLockRef = useRef(false);
  const statusTimerRef = useRef(null);
  const [pageContent, setPageContent] = useState(null);

  useEffect(() => {
    let isMounted = true;
    if (typeof api.get === 'function') {
      api.get('/core/about/', { skipAuth: true })
        .then(({ data }) => {
          if (isMounted && data) setPageContent(data);
        })
        .catch(() => {
          // محتوای پیش‌فرض صفحه در زمان در دسترس نبودن API حفظ می‌شود.
        });
    }
    return () => { isMounted = false; };
  }, []);

  useEffect(() => {
    const previousTitle = document.title;
    const descriptionTag = document.querySelector('meta[name="description"]');
    const previousDescription = descriptionTag?.getAttribute('content');
    if (pageContent?.meta_title) document.title = pageContent.meta_title;
    if (pageContent?.meta_desc && descriptionTag) {
      descriptionTag.setAttribute('content', pageContent.meta_desc);
    }
    return () => {
      document.title = previousTitle;
      if (descriptionTag && previousDescription !== null) {
        descriptionTag.setAttribute('content', previousDescription);
      }
    };
  }, [pageContent?.meta_title, pageContent?.meta_desc]);

  useEffect(() => {
    return () => {
      if (statusTimerRef.current !== null) {
        window.clearTimeout(statusTimerRef.current);
      }
    };
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name === 'name') {
      if (!Array.from(value).every((char) => /\p{L}/u.test(char) || char === ' ' || char === '\u200c' || char === '-' || char === "'" || char === '’')) {
        setFieldErrors((prev) => ({ ...prev, name: 'نام فقط می‌تواند شامل حروف و جداکننده‌های مجاز باشد.' }));
        setFormError('');
        return;
      }
      setFormData((prev) => ({ ...prev, name: value }));
      setFieldErrors((prev) => ({ ...prev, name: validateName(value) }));
      setFormError('');
      return;
    }

    if (name === 'phone') {
      const normalizedDigits = value
        .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
        .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)));

      if (!/^[+]?[0-9]*$/.test(normalizedDigits)) {
        setFieldErrors((prev) => ({ ...prev, phone: 'شماره موبایل نباید شامل حروف یا فاصله باشد.' }));
        setFormError('');
        return;
      }
      setFormData((prev) => ({ ...prev, phone: normalizedDigits }));
      setFieldErrors((prev) => ({ ...prev, phone: validatePhone(normalizedDigits) }));
      setFormError('');
      return;
    }

    if (name === 'message') {
      setFormData((prev) => ({ ...prev, message: value }));
      setFieldErrors((prev) => ({ ...prev, message: validateMessage(value) }));
      setFormError('');
      return;
    }

    setFormData((prev) => ({ ...prev, [name]: value }));
    setFormError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitLockRef.current) return;

    setFormError('');

    const nextFieldErrors = {
      name: validateName(formData.name),
      phone: validatePhone(formData.phone),
      message: validateMessage(formData.message),
    };
    if (!formData.name.trim()) nextFieldErrors.name = 'نام الزامی است.';
    if (!formData.phone.trim()) nextFieldErrors.phone = 'شماره موبایل الزامی است.';
    if (!formData.message.trim()) nextFieldErrors.message = 'متن پیام الزامی است.';
    setFieldErrors(nextFieldErrors);

    if (Object.values(nextFieldErrors).some(Boolean)) {
      const missing = !formData.name.trim() || !formData.phone.trim() || !formData.message.trim();
      setFormError(missing
        ? 'لطفاً نام، شماره موبایل و متن پیام را پر کنید'
        : 'لطفاً خطاهای مشخص‌شده را اصلاح کنید.');
      return;
    }

    let normalizedPhone = formData.phone;
    if (normalizedPhone.startsWith('+98')) {
      normalizedPhone = '0' + normalizedPhone.slice(3);
    }

    submitLockRef.current = true;
    setFormStatus('loading');
    try {
      await api.post('/core/contact/', { ...formData, phone: normalizedPhone }, { skipAuth: true });
      setFormStatus('success');
      setFormData({
        name: '',
        phone: '',
        subject: 'سوال درباره محصولات',
        message: '',
      });
      setFieldErrors({ name: '', phone: '', message: '' });
      if (statusTimerRef.current !== null) {
        window.clearTimeout(statusTimerRef.current);
      }
      statusTimerRef.current = window.setTimeout(() => {
        setFormStatus('idle');
        statusTimerRef.current = null;
      }, 5000);
    } catch {
      setFormStatus('error');
      setFormError('ارسال پیام ناموفق بود. لطفاً بعداً دوباره تلاش کنید.');
    } finally {
      submitLockRef.current = false;
    }
  };

  return (
    <div className="bg-[#FAFAF8] min-h-screen py-12 md:py-16 overflow-x-hidden">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">

        {/* بخش معرفی */}
        <div className="grid md:grid-cols-2 gap-8 md:gap-12 items-center mb-16 md:mb-24">
          <div className="space-y-6 min-w-0">
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-[#1E3A5F] leading-tight">
              {pageContent?.title_line_one ?? 'داستان ما؛'} <br />
              {pageContent?.title_line_two ?? 'از تجارت بزرگ تا اصالت در هر گرم طلا'}
            </h1>

            <p className="text-gray-600 leading-relaxed text-base md:text-lg text-justify">
              {pageContent?.story_paragraph_one ?? 'گروه تجاری ما فعالیت خود را از سال ۱۳۸۰ در عرصه‌های مختلف اقتصادی از جمله واردات و صادرات و ساخت‌وساز آغاز کرده است. پس از سال‌ها تجربه و کسب اعتماد هموطنان، در سال ۱۴۰۵ تصمیم گرفتیم با ورود به صنعت طلا و جواهر، گامی نوین در ارائه خدمات به مشتریان عزیز برداریم.'}
            </p>
            <p className="text-gray-600 leading-relaxed text-justify">
              {pageContent?.story_paragraph_two ?? 'ما در گالری طلا، با بهره‌گیری از تجربه چندین ساله در تجارت، اصل را بر شفافیت کامل گذاشته‌ایم. تمام محصولات دارای فاکتور رسمی، ضمانت اصالت و قیمت‌گذاری شفاف (تفکیک اجرت و سود) هستند. ما در کنار فروش آنلاین، آماده ارائه مشاوره حضوری در فروشگاه فیزیکی خود هستیم.'}
            </p>

            <div className="flex items-center gap-8 md:gap-10 pt-4 md:pt-6">
              <div>
                <p className="text-3xl md:text-4xl font-bold text-[#A8873E]">
                  <AnimatedCounter end={pageContent?.experience_years ?? 25} suffix="+" />
                </p>
                <p className="text-xs sm:text-sm text-gray-500 mt-2 font-medium">
                  سال تجربه در کسب‌وکار
                </p>
              </div>
              <div className="w-px h-14 bg-gray-300"></div>
              <div>
                <p className="text-3xl md:text-4xl font-bold text-[#A8873E]">
                  <AnimatedCounter end={pageContent?.loyal_customers ?? 5000} suffix="+" />
                </p>
                <p className="text-xs sm:text-sm text-gray-500 mt-2 font-medium">
                  مشتری وفادار
                </p>
              </div>
            </div>
          </div>

          {/* تصویر فروشگاه (Placeholder) */}
          <div className="relative h-[280px] sm:h-[340px] md:h-[400px] rounded-2xl overflow-hidden shadow-xl border border-gray-200">
            {pageContent?.store_image_url ? (
              <img
                src={pageContent.store_image_url}
                alt={pageContent.store_image_alt || 'تصویر فروشگاه گالری طلا'}
                className="absolute inset-0 w-full h-full object-cover"
                loading="lazy"
                decoding="async"
              />
            ) : (
              <div className="absolute inset-0 bg-gray-100 flex flex-col items-center justify-center text-gray-400 px-4 text-center">
                <span className="text-lg">[تصویر فروشگاه فیزیکی]</span>
                <span className="text-sm mt-2">(بعدا عکس واقعی قرار می‌گیرد)</span>
              </div>
            )}
            <div className="absolute inset-0 border-4 border-[#C9A961]/20 rounded-2xl m-4 pointer-events-none"></div>
          </div>
        </div>

        {/* بخش تماس با ما */}
        <div id="contact" className="pt-12 md:pt-16 border-t border-gray-200 scroll-mt-24" style={{ contentVisibility: "auto", containIntrinsicSize: "auto 1200px" }}>
          <FadeIn>
            <div className="text-center mb-10 md:mb-12">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#1E3A5F] mb-4">
                ارتباط با ما
              </h2>
              <p className="text-gray-600 text-sm sm:text-base max-w-xl mx-auto">
                {pageContent?.contact_intro ?? 'برای مشاوره، پیگیری سفارش یا هرگونه سوال، از راه‌های زیر با ما در تماس باشید.'}
              </p>
            </div>
          </FadeIn>

          <div className="grid md:grid-cols-5 gap-6 md:gap-8">

            {/* ستون اطلاعات تماس و نقشه */}
            <div className="md:col-span-2 space-y-6 min-w-0">
              <FadeIn delay={100} className="bg-white p-6 sm:p-8 rounded-2xl border border-gray-200 shadow-sm">
                <h3 className="font-bold text-xl text-[#1E3A5F] mb-6">اطلاعات تماس</h3>

                <div className="flex items-start gap-4 mb-6">
                  <div className="w-10 h-10 bg-[#F5EDD8] rounded-full flex items-center justify-center shrink-0">
                    <MapPin className="text-[#C9A961]" size={20} />
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-gray-800">آدرس فروشگاه</p>
                    <p className="text-sm text-gray-500 mt-1 leading-relaxed">
                      {pageContent?.address || 'اطلاعات آدرس فروشگاه به‌زودی اعلام می‌شود.'}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4 mb-6">
                  <div className="w-10 h-10 bg-[#F5EDD8] rounded-full flex items-center justify-center shrink-0">
                    <Phone className="text-[#C9A961]" size={20} />
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-gray-800">شماره تماس</p>
                    <p className="text-sm text-gray-500 mt-1 font-mono" dir="ltr">
                      {pageContent?.landline_phone || 'ثبت نشده'}
                    </p>
                    <p className="text-sm text-gray-500 mt-1 font-mono" dir="ltr">
                      {pageContent?.mobile_phone || 'ثبت نشده'}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 bg-[#F5EDD8] rounded-full flex items-center justify-center shrink-0">
                    <Clock className="text-[#C9A961]" size={20} />
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-gray-800">ساعات کاری</p>
                    <p className="text-sm text-gray-500 mt-1">{pageContent?.weekday_hours || 'ساعات کاری اعلام نشده است.'}</p>
                    {pageContent?.friday_hours && <p className="text-sm text-gray-500">{pageContent.friday_hours}</p>}
                  </div>
                </div>
              </FadeIn>

              {/* باکس نقشه */}
              <FadeIn
                delay={200}
                className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden relative group h-56 md:h-64"
              >
                <div className="absolute inset-0 bg-gray-200 flex items-center justify-center">
                  <span className="text-gray-400 text-sm">موقعیت فروشگاه</span>
                </div>

                {pageContent?.map_url && (
                  <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center z-10">
                    <a
                      href={pageContent.map_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 bg-[#1E3A5F] text-white px-6 py-3 rounded-full font-medium hover:bg-[#152A45] transition-transform transform scale-95 group-hover:scale-100 shadow-xl"
                    >
                      <Navigation size={18} />
                      مسیریابی در نشان
                    </a>
                  </div>
                )}
              </FadeIn>
            </div>

            {/* ستون فرم تماس */}
            <FadeIn
              delay={300}
              className="md:col-span-3 bg-white p-6 sm:p-8 rounded-2xl border border-gray-200 shadow-sm min-w-0"
            >
              <h3 className="font-bold text-xl text-[#1E3A5F] mb-6">ارسال پیام</h3>

              <form className="space-y-4" onSubmit={handleSubmit} noValidate>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-sm font-medium text-gray-700 mb-1"
                    >
                      نام و نام خانوادگی
                    </label>
                    <input
                      id="contact-name"
                      name="name"
                      type="text"
                      maxLength={100}
                      value={formData.name}
                      onChange={handleChange}
                      aria-invalid={fieldErrors.name ? 'true' : 'false'}
                      aria-describedby={fieldErrors.name ? 'contact-name-error' : undefined}
                      className="w-full h-11 px-4 rounded-lg border border-gray-300 text-gray-900 focus:outline-none focus:border-[#1E3A5F] focus:ring-1 focus:ring-[#1E3A5F]"
                      placeholder="مثلاً علی رضایی"
                      disabled={formStatus === 'loading'}
                    />
                    {fieldErrors.name && <p id="contact-name-error" className="mt-1 text-xs text-red-600" aria-live="polite">{fieldErrors.name}</p>}
                  </div>
                  <div>
                    <label
                      htmlFor="contact-phone"
                      className="block text-sm font-medium text-gray-700 mb-1"
                    >
                      شماره موبایل
                    </label>
                    <input
                      id="contact-phone"
                      name="phone"
                      type="tel"
                      maxLength={20}
                      value={formData.phone}
                      onChange={handleChange}
                      aria-invalid={fieldErrors.phone ? 'true' : 'false'}
                      aria-describedby={fieldErrors.phone ? 'contact-phone-error' : undefined}
                      className="w-full h-11 px-4 rounded-lg border border-gray-300 text-gray-900 focus:outline-none focus:border-[#1E3A5F] focus:ring-1 focus:ring-[#1E3A5F]"
                      placeholder="۰۹۱۲۳۴۵۶۷۸۹"
                      disabled={formStatus === 'loading'}
                    />
                    {fieldErrors.phone && <p id="contact-phone-error" className="mt-1 text-xs text-red-600" aria-live="polite">{fieldErrors.phone}</p>}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-subject"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    موضوع
                  </label>
                  <select
                    id="contact-subject"
                    name="subject"
                    value={formData.subject}
                    onChange={handleChange}
                    className="w-full h-11 px-4 rounded-lg border border-gray-300 text-gray-900 bg-white focus:outline-none focus:border-[#1E3A5F] focus:ring-1 focus:ring-[#1E3A5F]"
                    disabled={formStatus === 'loading'}
                  >
                    <option className="text-gray-900">سوال درباره محصولات</option>
                    <option className="text-gray-900">پیگیری سفارش</option>
                    <option className="text-gray-900">مشاوره خرید</option>
                    <option className="text-gray-900">سایر موارد</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    متن پیام
                  </label>
                  <textarea
                    id="contact-message"
                    name="message"
                    rows="5"
                    maxLength={5000}
                    value={formData.message}
                    onChange={handleChange}
                    aria-invalid={fieldErrors.message ? 'true' : 'false'}
                    aria-describedby={fieldErrors.message ? 'contact-message-error' : undefined}
                    className="w-full p-4 rounded-lg border border-gray-300 text-gray-900 focus:outline-none focus:border-[#1E3A5F] focus:ring-1 focus:ring-[#1E3A5F]"
                    placeholder="پیام خود را اینجا بنویسید..."
                    disabled={formStatus === 'loading'}
                  ></textarea>
                  {fieldErrors.message && <p id="contact-message-error" className="mt-1 text-xs text-red-600" aria-live="polite">{fieldErrors.message}</p>}
                </div>

                {formError && (
                  <p className="text-sm text-red-600" role="alert">
                    {formError}
                  </p>
                )}

                {formStatus === 'success' && (
                  <p className="text-sm text-green-600" role="status">
                    ✓ پیام شما با موفقیت ارسال شد
                  </p>
                )}

                <button
                  type="submit"
                  disabled={formStatus === 'loading'}
                  className="flex items-center justify-center gap-2 w-full h-12 bg-[#1E3A5F] text-white rounded-lg font-medium hover:bg-[#152A45] transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {formStatus === 'loading' ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      در حال ارسال...
                    </>
                  ) : (
                    <>
                      <Send size={18} />
                      ارسال پیام
                    </>
                  )}
                </button>
              </form>
            </FadeIn>

          </div>
        </div>

      </div>
    </div>
  );
}