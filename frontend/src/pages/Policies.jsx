import React, { useState } from 'react';
import { FileText, Shield, RotateCcw, HelpCircle, ChevronDown } from 'lucide-react';
import { m, AnimatePresence } from 'framer-motion';
import FadeIn from '../components/ui/FadeIn';

const TABS = [
  { id: 'terms', label: 'قوانین خرید', icon: FileText },
  { id: 'privacy', label: 'حریم خصوصی', icon: Shield },
  { id: 'returns', label: 'شرایط مرجوعی', icon: RotateCcw },
  { id: 'faq', label: 'سوالات متداول', icon: HelpCircle },
];

export default function Policies() {
  const [activeTab, setActiveTab] = useState('terms');

  return (
    <div className="bg-page min-h-screen py-12 md:py-16">
      <div className="max-w-4xl mx-auto px-6 text-fg">
        
        <div className="text-center mb-12">
            <h1 className="text-3xl md:text-4xl font-bold text-primary mb-4">
              قوانین و مقررات
            </h1>
            <p className="text-muted max-w-2xl mx-auto leading-relaxed">
              لطفاً قبل از ثبت سفارش، بخش‌های مختلف قوانین را با دقت مطالعه فرمایید. ثبت سفارش به منزله پذیرش کامل این قوانین است.
            </p>
        </div>

        {/* 🎬 نوار تب‌ها با انیمیشن */}
        <FadeIn delay={150}>
          <div role="tablist" aria-label="بخش‌های قوانین و مقررات" className="mb-8 flex flex-nowrap sm:flex-wrap sm:justify-center gap-2 overflow-x-auto rounded-2xl border border-line bg-surface p-2 shadow-sm relative">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  type="button" role="tab" aria-selected={isActive} aria-controls={`policy-panel-${tab.id}`} id={`policy-tab-${tab.id}`} className="relative z-10 flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-5 py-3 text-sm font-medium transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  {/* 🪄 حباب آبی متحرک */}
                  {isActive && (
                    <m.div
                      layoutId="active-tab-pill"
                      className="absolute inset-0 bg-[#1E3A5F] rounded-xl shadow-md -z-10"
                      transition={{ type: "spring", stiffness: 400, damping: 30 }}
                    />
                  )}
                  
                  {/* انیمیشن آیکون و متن */}
                  <m.div
                    animate={{
                      color: isActive ? '#FFFFFF' : '#4B5563', // سفید برای فعال، خاکستری برای غیرفعال
                      scale: isActive ? 1.05 : 1,
                    }}
                    transition={{ duration: 0.2 }}
                    className="flex items-center gap-2"
                  >
                    <Icon size={18} />
                    <span>{tab.label}</span>
                  </m.div>
                </button>
              );
            })}
          </div>
        </FadeIn>

        {/* محتوای تب‌ها با انیمیشن جابه‌جایی */}
        <div className="relative">
          <AnimatePresence mode="wait">
            <m.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
              className="bg-surface border border-line rounded-2xl p-8 md:p-12 shadow-sm min-h-[400px] text-fg leading-loose"
            >
              
              {/* ۱. قوانین خرید */}
              {activeTab === 'terms' && (
                <div className="space-y-6">
                  <h2 className="text-2xl font-bold text-primary mb-6 border-b pb-4">قوانین ثبت سفارش و خرید</h2>
                  <p>تمامی فرآیندهای خرید در گالری طلا بر اساس نرخ لحظه‌ای طلا انجام می‌شود. قیمت‌های نمایش داده شده شامل ارزش طلا، اجرت ساخت، سود فروشنده و مالیات بر ارزش افزوده به صورت کاملاً شفاف تفکیک شده است.</p>
                  <h3 className="text-lg font-bold text-primary mt-8 mb-2">۱. قفل قیمت (Price Lock)</h3>
                  <p>هنگام ورود به صفحه پرداخت، قیمت محصولات به مدت ۱۵ دقیقه قفل می‌شود. در صورت اتمام این زمان و عدم پرداخت، سفارش لغو شده و قیمت‌ها بر اساس نرخ جدید به‌روزرسانی می‌شوند.</p>
                  <h3 className="text-lg font-bold text-primary mt-8 mb-2">۲. روش‌های پرداخت</h3>
                  <p>شما می‌توانید از طریق درگاه‌های بانکی امن، کارت به کارت (پس از تأیید کارشناسان) یا پرداخت اقساطی (با احتساب کارمزد درگاه) سفارش خود را تکمیل کنید.</p>
                  <h3 className="text-lg font-bold text-primary mt-8 mb-2">۳. صدور فاکتور رسمی</h3>
                  <p>برای تمامی سفارش‌ها، فاکتور رسمی با کد رهگیری معتبر صادر می‌شود. جهت صدور فاکتور، درج کد ملی خریدار الزامی است.</p>
                </div>
              )}

              {/* ۲. حریم خصوصی */}
              {activeTab === 'privacy' && (
                <div className="space-y-6">
                  <h2 className="text-2xl font-bold text-primary mb-6 border-b pb-4">سیاست حریم خصوصی</h2>
                  <p>امنیت اطلاعات شخصی شما برای ما از اهمیت بالایی برخوردار است. ما متعهد می‌شویم که اطلاعات شما را تنها در جهت بهبود خدمات و مطابق با قوانین جمهوری اسلامی ایران استفاده کنیم.</p>
                  <h3 className="text-lg font-bold text-primary mt-8 mb-2">اطلاعات جمع‌آوری شده</h3>
                  <p>ما نام، شماره تماس، آدرس و کد ملی شما را صرفاً جهت صدور فاکتور رسمی و ارسال سفارش دریافت می‌کنیم.</p>
                  <h3 className="text-lg font-bold text-primary mt-8 mb-2">عدم اشتراک‌گذاری</h3>
                  <p>اطلاعات شما به هیچ عنوان در اختیار اشخاص ثالث قرار نمی‌گیرد، مگر در مواردی که مراجع قانونی و قضایی درخواست کنند.</p>
                </div>
              )}

              {/* ۳. شرایط مرجوعی */}
              {activeTab === 'returns' && (
                <div className="space-y-6">
                  <h2 className="text-2xl font-bold text-primary mb-6 border-b pb-4">شرایط بازگشت و ضمانت</h2>
                  <p>فروشگاه ما متعهد به ارائه کالای اصل و باکیفیت است. در صورتی که کالای دریافتی با مشخصات ثبت شده مغایرت داشته باشد، می‌توانید درخواست مرجوعی ثبت کنید.</p>
                  <h3 className="text-lg font-bold text-primary mt-8 mb-2">مهلت بازگشت</h3>
                  <p>شما تا ۷ روز پس از دریافت کالا فرصت دارید تا در صورت عدم استفاده و باز نشدن پلمب، درخواست مرجوعی خود را از طریق پنل کاربری ثبت کنید.</p>
                  <h3 className="text-lg font-bold text-primary mt-8 mb-2">استثناها (مهم)</h3>
                  <p className="bg-surface2 p-4 rounded-lg border border-line text-fg">
                    توجه داشته باشید که طلای سفارشی و دست‌ساز، شمش‌های سرمایه‌گذاری و محصولاتی که شخصی‌سازی (مثل حکاکی) شده‌اند، به دلیل ماهیت خاص، شامل شرایط بازگشت نمی‌شوند.
                  </p>
                </div>
              )}

              {/* ۴. سوالات متداول */}
              {activeTab === 'faq' && (
                <div className="space-y-4">
                  <h2 className="text-2xl font-bold text-primary mb-6 border-b pb-4">سوالات متداول</h2>
                  
                  <details className="group border border-line rounded-xl p-4 open:bg-surface2 transition-all">
                    <summary className="flex justify-between items-center cursor-pointer font-medium text-primary">
                      اجرت ساخت چیست و چگونه محاسبه می‌شود؟
                      <ChevronDown className="group-open:rotate-180 transition-transform" size={18} />
                    </summary>
                    <p className="mt-4 text-muted text-sm leading-relaxed">
                      اجرت ساخت، هزینه‌ای است که بابت طراحی و ساخت زیورآلات دریافت می‌شود. در گالری طلا، درصد اجرت به صورت شفاف برای هر محصول مشخص شده است.
                    </p>
                  </details>

                  <details className="group border border-line rounded-xl p-4 open:bg-surface2 transition-all">
                    <summary className="flex justify-between items-center cursor-pointer font-medium text-primary">
                      آیا فاکتور رسمی صادر می‌شود؟
                      <ChevronDown className="group-open:rotate-180 transition-transform" size={18} />
                    </summary>
                    <p className="mt-4 text-muted text-sm leading-relaxed">
                      بله، برای تمامی خریدهای آنلاین و حضوری، فاکتور رسمی با کد رهگیری صادر می‌شود که نشان‌دهنده اصالت کالا است.
                    </p>
                  </details>

                  <details className="group border border-line rounded-xl p-4 open:bg-surface2 transition-all">
                    <summary className="flex justify-between items-center cursor-pointer font-medium text-primary">
                      ارسال کالا چگونه انجام می‌شود؟
                      <ChevronDown className="group-open:rotate-180 transition-transform" size={18} />
                    </summary>
                    <p className="mt-4 text-muted text-sm leading-relaxed">
                      تمامی مرسولات با پست پیشتاز یا تیپاکس و به صورت بیمه‌شده ارسال می‌شوند. همچنین امکان تحویل حضوری در فروشگاه البرز وجود دارد.
                    </p>
                  </details>
                </div>
              )}

            </m.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}