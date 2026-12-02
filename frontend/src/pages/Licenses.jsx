import React from 'react';
import { ShieldCheck, FileText, CheckCircle2 } from 'lucide-react';
import FadeIn from '../components/ui/FadeIn';

export default function Licenses() {
  return (
    <div className="bg-[#FAFAF8] min-h-screen py-16 overflow-hidden">
      <div className="max-w-4xl mx-auto px-6 text-gray-900"> {/* 👈 رنگ پیش‌فرض کل صفحه تیره شد */}
        
        <FadeIn>
          <div className="text-center mb-16">
            <h1 className="text-3xl md:text-4xl font-bold text-[#1E3A5F] mb-4">
              مجوزها و اعتبارسنجی
            </h1>
            <p className="text-gray-600 max-w-2xl mx-auto leading-relaxed">
              ما برای جلب اعتماد شما و شفافیت کامل در فعالیت‌های تجاری، تمام مجوزهای قانونی لازم را دریافت کرده‌ایم. 
            </p>
          </div>
        </FadeIn>

        <div className="grid md:grid-cols-2 gap-8">
          {/* کارت اینماد */}
          <FadeIn delay={150}>
            <div className="bg-white border border-[#E5E7EB] rounded-2xl p-8 shadow-sm hover:shadow-md transition-shadow text-center h-full">
              <div className="w-20 h-20 mx-auto bg-[#F5EDD8] rounded-full flex items-center justify-center mb-6">
                <ShieldCheck size={40} className="text-[#C9A961]" />
              </div>
              <h2 className="text-xl font-bold text-[#1E3A5F] mb-3">نماد اعتماد الکترونیکی (اینماد)</h2>
              <p className="text-sm text-gray-500 leading-relaxed mb-6">
                این سایت دارای مجوز رسمی از مرکز توسعه تجارت الکترونیک بوده و تمامی تراکنش‌های آن تحت نظارت قرار دارد.
              </p>
              <div className="bg-gray-50 rounded-lg p-3 mb-6 text-sm text-gray-600 font-mono" dir="ltr">
                License ID: 123456789
              </div>
              <a href="#" className="inline-flex items-center justify-center w-full h-11 bg-[#1E3A5F] text-white rounded-lg font-medium hover:bg-[#152A45] transition-colors">
                استعلام اینماد
              </a>
            </div>
          </FadeIn>

          {/* کارت اتحادیه */}
          <FadeIn delay={300}>
            <div className="bg-white border border-[#E5E7EB] rounded-2xl p-8 shadow-sm hover:shadow-md transition-shadow text-center h-full">
              <div className="w-20 h-20 mx-auto bg-[#E8EEF5] rounded-full flex items-center justify-center mb-6">
                <FileText size={40} className="text-[#1E3A5F]" />
              </div>
              <h2 className="text-xl font-bold text-[#1E3A5F] mb-3">پروانه کسب اتحادیه طلا</h2>
              <p className="text-sm text-gray-500 leading-relaxed mb-6">
                این فروشگاه دارای پروانه کسب معتبر از اتحادیه طلا و جواهر استان البرز می‌باشد.
              </p>
              <div className="bg-gray-50 rounded-lg p-3 mb-6 text-sm text-gray-600 font-mono" dir="ltr">
                License ID: B-1402-8596
              </div>
              <a href="#" className="inline-flex items-center justify-center w-full h-11 border border-[#1E3A5F] text-[#1E3A5F] rounded-lg font-medium hover:bg-gray-50 transition-colors">
                استعلام مجوز اتحادیه
              </a>
            </div>
          </FadeIn>
        </div>

        <FadeIn delay={450}>
          <div className="mt-12 bg-white border border-[#E5E7EB] rounded-2xl p-8">
            <h3 className="text-lg font-bold text-[#1E3A5F] mb-6 flex items-center gap-2">
              <CheckCircle2 className="text-green-600" />
              اطلاعات هویتی فروشگاه
            </h3>
            <div className="grid sm:grid-cols-2 gap-y-4 gap-x-8 text-sm">
              <div className="flex justify-between border-b border-gray-100 pb-2">
                <span className="text-gray-500">نام فروشگاه:</span>
                <span className="font-bold text-gray-900">گالری طلا</span> {/* 👈 رنگ تیره اضافه شد */}
              </div>
              <div className="flex justify-between border-b border-gray-100 pb-2">
                <span className="text-gray-500">نوع شخصیت:</span>
                <span className="font-bold text-gray-900">حقیقی</span> {/* 👈 رنگ تیره اضافه شد */}
              </div>
              <div className="flex justify-between border-b border-gray-100 pb-2">
                <span className="text-gray-500">استان:</span>
                <span className="font-bold text-gray-900">البرز</span> {/* 👈 رنگ تیره اضافه شد */}
              </div>
              <div className="flex justify-between border-b border-gray-100 pb-2">
                <span className="text-gray-500">شماره پروانه:</span>
                <span className="font-bold text-gray-900 font-mono" dir="ltr">B-1402-8596</span> {/* 👈 رنگ تیره اضافه شد */}
              </div>
            </div>
          </div>
        </FadeIn>
      </div>
    </div>
  );
}