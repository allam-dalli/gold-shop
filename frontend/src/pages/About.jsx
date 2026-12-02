import React from 'react';
import { MapPin, Phone, Clock, Send, Navigation } from 'lucide-react';
import FadeIn from '../components/ui/FadeIn';
import AnimatedCounter from '../components/ui/AnimatedCounter';

export default function About() {
  return (
    <div className="bg-[#FAFAF8] min-h-screen py-16 overflow-hidden">
      <div className="max-w-6xl mx-auto px-6">
        
        {/* بخش معرفی (درباره ما) */}
        <div className="grid md:grid-cols-2 gap-12 items-center mb-24">
          <FadeIn delay={100} className="space-y-6">
            <h1 className="text-4xl font-bold text-[#1E3A5F] leading-tight">
              داستان ما؛ <br />
              از تجارت بزرگ تا اصالت در هر گرم طلا
            </h1>
            <p className="text-gray-600 leading-relaxed text-lg text-justify">
              گروه تجاری ما فعالیت خود را از سال ۱۳۸۰ در عرصه‌های مختلف اقتصادی از جمله واردات و صادرات و ساخت‌وساز آغاز کرده است. پس از سال‌ها تجربه و کسب اعتماد هموطنان، در سال ۱۴۰۵ تصمیم گرفتیم با ورود به صنعت طلا و جواهر، گامی نوین در ارائه خدمات به مشتریان عزیز برداریم.
            </p>
            <p className="text-gray-600 leading-relaxed text-justify">
              ما در گالری طلا، با بهره‌گیری از تجربه چندین ساله در تجارت، اصل را بر شفافیت کامل گذاشته‌ایم. تمام محصولات دارای فاکتور رسمی، ضمانت اصالت و قیمت‌گذاری شفاف (تفکیک اجرت و سود) هستند. ما در کنار فروش آنلاین، آماده ارائه مشاوره حضوری در فروشگاه فیزیکی خود هستیم.
            </p>
            
            <div className="flex items-center gap-10 pt-6">
              <div>
                <p className="text-4xl font-bold text-[#C9A961]">
                  <AnimatedCounter end={25} suffix="+" />
                </p>
                <p className="text-sm text-gray-500 mt-2 font-medium">سال تجربه در کسب‌وکار</p>
              </div>
              <div className="w-px h-14 bg-gray-300"></div>
              <div>
                <p className="text-4xl font-bold text-[#C9A961]">
                  <AnimatedCounter end={5000} suffix="+" />
                </p>
                <p className="text-sm text-gray-500 mt-2 font-medium">مشتری وفادار</p>
              </div>
            </div>
          </FadeIn>
          
          {/* تصویر فروشگاه (Placeholder) */}
          <FadeIn delay={300} className="relative h-[400px] rounded-2xl overflow-hidden shadow-xl border border-gray-200">
            <div className="absolute inset-0 bg-gray-100 flex flex-col items-center justify-center text-gray-400">
              <span className="text-lg">[تصویر فروشگاه فیزیکی]</span>
              <span className="text-sm mt-2">(بعدا عکس واقعی قرار می‌گیرد)</span>
            </div>
            <div className="absolute inset-0 border-4 border-[#C9A961]/20 rounded-2xl m-4 pointer-events-none"></div>
          </FadeIn>
        </div>

        {/* بخش تماس با ما */}
        <div id="contact" className="pt-16 border-t border-gray-200">
          <FadeIn>
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-[#1E3A5F] mb-4">ارتباط با ما</h2>
              <p className="text-gray-600">برای مشاوره، پیگیری سفارش یا هرگونه سوال، از راه‌های زیر با ما در تماس باشید.</p>
            </div>
          </FadeIn>

          <div className="grid md:grid-cols-5 gap-8">
            
            {/* ستون اطلاعات تماس و نقشه */}
            <div className="md:col-span-2 space-y-6">
              <FadeIn delay={100} className="bg-white p-8 rounded-2xl border border-gray-200 shadow-sm">
                <h3 className="font-bold text-xl text-[#1E3A5F] mb-6">اطلاعات تماس</h3>
                
                <div className="flex items-start gap-4 mb-6">
                  <div className="w-10 h-10 bg-[#F5EDD8] rounded-full flex items-center justify-center shrink-0">
                    <MapPin className="text-[#C9A961]" size={20} />
                  </div>
                  <div>
                    <p className="font-medium text-gray-800">آدرس فروشگاه</p>
                    <p className="text-sm text-gray-500 mt-1 leading-relaxed">استان البرز، کرج، [آدرس دقیق بعدا قرار می‌گیرد]</p>
                  </div>
                </div>

                <div className="flex items-start gap-4 mb-6">
                  <div className="w-10 h-10 bg-[#F5EDD8] rounded-full flex items-center justify-center shrink-0">
                    <Phone className="text-[#C9A961]" size={20} />
                  </div>
                  <div>
                    <p className="font-medium text-gray-800">شماره تماس</p>
                    <p className="text-sm text-gray-500 mt-1 font-mono" dir="ltr">۰۲۶ - XXXXXXXX</p>
                    <p className="text-sm text-gray-500 mt-1 font-mono" dir="ltr">۰۹۱۲ - XXXXXXX</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 bg-[#F5EDD8] rounded-full flex items-center justify-center shrink-0">
                    <Clock className="text-[#C9A961]" size={20} />
                  </div>
                  <div>
                    <p className="font-medium text-gray-800">ساعات کاری</p>
                    <p className="text-sm text-gray-500 mt-1">شنبه تا پنجشنبه: ۹ صبح الی ۲۰</p>
                    <p className="text-sm text-gray-500">جمعه‌ها: تعطیل</p>
                  </div>
                </div>
              </FadeIn>

              {/* 👇 باکس نقشه (این بخش جدید است) */}
              <FadeIn delay={200} className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden relative group h-64">
                {/* تصویر نقشه (فعلا یک عکس استاتیک) */}
                <div className="absolute inset-0 bg-gray-200 flex items-center justify-center">
                   {/* بعدا اینجا تصویر نقشه واقعی رو میذاریم */}
                   <span className="text-gray-400 text-sm">[تصویر نقشه اینجا قرار می‌گیرد]</span>
                </div>
                
                {/* لایه رویی برای دکمه مسیریابی */}
                <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center z-10">
                  <a 
                    href="https://neshan.org/maps" // 👈 بعدا لینک دقیق موقعیت مغازه رو اینجا میذاریم
                    target="_blank" 
                    rel="noreferrer"
                    className="flex items-center gap-2 bg-[#1E3A5F] text-white px-6 py-3 rounded-full font-medium hover:bg-[#152A45] transition-transform transform scale-95 group-hover:scale-100 shadow-xl"
                  >
                    <Navigation size={18} />
                    مسیریابی در نشان
                  </a>
                </div>
              </FadeIn>
            </div>

            {/* ستون فرم تماس */}
            <FadeIn delay={300} className="md:col-span-3 bg-white p-8 rounded-2xl border border-gray-200 shadow-sm">
              <h3 className="font-bold text-xl text-[#1E3A5F] mb-6">ارسال پیام</h3>
              <form className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">نام و نام خانوادگی</label>
                    <input type="text" className="w-full h-11 px-4 rounded-lg border border-gray-300 text-gray-900 focus:outline-none focus:border-[#1E3A5F] focus:ring-1 focus:ring-[#1E3A5F]" placeholder="مثلاً علی رضایی" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">شماره موبایل</label>
                    <input type="tel" className="w-full h-11 px-4 rounded-lg border border-gray-300 text-gray-900 focus:outline-none focus:border-[#1E3A5F] focus:ring-1 focus:ring-[#1E3A5F]" placeholder="۰۹۱۲۳۴۵۶۷۸۹" />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">موضوع</label>
                  <select className="w-full h-11 px-4 rounded-lg border border-gray-300 text-gray-900 bg-white focus:outline-none focus:border-[#1E3A5F] focus:ring-1 focus:ring-[#1E3A5F]">
                    <option className="text-gray-900">سوال درباره محصولات</option>
                    <option className="text-gray-900">پیگیری سفارش</option>
                    <option className="text-gray-900">مشاوره خرید</option>
                    <option className="text-gray-900">سایر موارد</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">متن پیام</label>
                  <textarea rows="5" className="w-full p-4 rounded-lg border border-gray-300 text-gray-900 focus:outline-none focus:border-[#1E3A5F] focus:ring-1 focus:ring-[#1E3A5F]" placeholder="پیام خود را اینجا بنویسید..."></textarea>
                </div>
                <button type="button" className="flex items-center justify-center gap-2 w-full h-12 bg-[#1E3A5F] text-white rounded-lg font-medium hover:bg-[#152A45] transition-colors">
                  <Send size={18} />
                  ارسال پیام
                </button>
              </form>
            </FadeIn>
            
          </div>
        </div>

      </div>
    </div>
  );
}