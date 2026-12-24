import React, { useEffect, useState } from 'react';
import { FileText, Shield, RotateCcw, HelpCircle, ChevronDown } from 'lucide-react';
import api from '../services/api';

const TABS = [
  { id: 'terms', label: 'قوانین خرید', icon: FileText },
  { id: 'privacy', label: 'حریم خصوصی', icon: Shield },
  { id: 'returns', label: 'شرایط مرجوعی', icon: RotateCcw },
  { id: 'faq', label: 'سوالات متداول', icon: HelpCircle },
];

const DEFAULT_POLICY_DATA = {
  sections: [
    { key: 'terms', tab_label: 'قوانین خرید', title: 'قوانین ثبت سفارش و خرید', clauses: [
      { heading: '', body: 'تمامی فرآیندهای خرید در گالری طلا بر اساس نرخ لحظه‌ای طلا انجام می‌شود. قیمت‌های نمایش داده شده شامل ارزش طلا، اجرت ساخت، سود فروشنده و مالیات بر ارزش افزوده به صورت کاملاً شفاف تفکیک شده است.' },
      { heading: '۱. قفل قیمت (Price Lock)', body: 'هنگام ورود به صفحه پرداخت، قیمت محصولات به مدت ۱۵ دقیقه قفل می‌شود. در صورت اتمام این زمان و عدم پرداخت، سفارش لغو شده و قیمت‌ها بر اساس نرخ جدید به‌روزرسانی می‌شوند.' },
      { heading: '۲. روش‌های پرداخت', body: 'شما می‌توانید از طریق درگاه‌های بانکی امن، کارت به کارت (پس از تأیید کارشناسان) یا پرداخت اقساطی (با احتساب کارمزد درگاه) سفارش خود را تکمیل کنید.' },
      { heading: '۳. صدور فاکتور رسمی', body: 'برای تمامی سفارش‌ها، فاکتور رسمی با کد رهگیری معتبر صادر می‌شود. جهت صدور فاکتور، درج کد ملی خریدار الزامی است.' },
    ]},
    { key: 'privacy', tab_label: 'حریم خصوصی', title: 'سیاست حریم خصوصی', clauses: [
      { heading: '', body: 'امنیت اطلاعات شخصی شما برای ما از اهمیت بالایی برخوردار است. ما متعهد می‌شویم که اطلاعات شما را تنها در جهت بهبود خدمات و مطابق با قوانین جمهوری اسلامی ایران استفاده کنیم.' },
      { heading: 'اطلاعات جمع‌آوری شده', body: 'ما نام، شماره تماس، آدرس و کد ملی شما را صرفاً جهت صدور فاکتور رسمی و ارسال سفارش دریافت می‌کنیم.' },
      { heading: 'عدم اشتراک‌گذاری', body: 'اطلاعات شما به هیچ عنوان در اختیار اشخاص ثالث قرار نمی‌گیرد، مگر در مواردی که مراجع قانونی و قضایی درخواست کنند.' },
    ]},
    { key: 'returns', tab_label: 'شرایط مرجوعی', title: 'شرایط بازگشت و ضمانت', clauses: [
      { heading: '', body: 'فروشگاه ما متعهد به ارائه کالای اصل و باکیفیت است. در صورتی که کالای دریافتی با مشخصات ثبت شده مغایرت داشته باشد، می‌توانید درخواست مرجوعی ثبت کنید.' },
      { heading: 'مهلت بازگشت', body: 'شما تا ۷ روز پس از دریافت کالا فرصت دارید تا در صورت عدم استفاده و باز نشدن پلمب، درخواست مرجوعی خود را از طریق پنل کاربری ثبت کنید.' },
      { heading: 'استثناها (مهم)', body: 'توجه داشته باشید که طلای سفارشی و دست‌ساز، شمش‌های سرمایه‌گذاری و محصولاتی که شخصی‌سازی (مثل حکاکی) شده‌اند، به دلیل ماهیت خاص، شامل شرایط بازگشت نمی‌شوند.' },
    ]},
  ],
  faqs: [
    { question: 'اجرت ساخت چیست و چگونه محاسبه می‌شود؟', answer: 'اجرت ساخت، هزینه‌ای است که بابت طراحی و ساخت زیورآلات دریافت می‌شود. در گالری طلا، درصد اجرت به صورت شفاف برای هر محصول مشخص شده است.' },
    { question: 'آیا فاکتور رسمی صادر می‌شود؟', answer: 'بله، برای تمامی خریدهای آنلاین و حضوری، فاکتور رسمی با کد رهگیری صادر می‌شود که نشان‌دهنده اصالت کالا است.' },
    { question: 'ارسال کالا چگونه انجام می‌شود؟', answer: 'تمامی مرسولات با پست پیشتاز یا تیپاکس و به صورت بیمه‌شده ارسال می‌شوند. همچنین امکان تحویل حضوری در فروشگاه البرز وجود دارد.' },
  ],
};

export default function Policies() {
  const [activeTab, setActiveTab] = useState('terms');
  const [policyData, setPolicyData] = useState(DEFAULT_POLICY_DATA);

  useEffect(() => {
    let cancelled = false;
    api.get('/core/policies/', { skipAuth: true })
      .then(({ data }) => {
        if (!cancelled && Array.isArray(data?.sections) && Array.isArray(data?.faqs)) {
          setPolicyData(data);
          const availableKeys = data.sections.map((section) => section.key);
          setActiveTab((current) => availableKeys.includes(current) ? current : (availableKeys[0] || 'faq'));
        }
      })
      .catch(() => {
        // Keep the bundled content available if the public API is temporarily unavailable.
      });
    return () => { cancelled = true; };
  }, []);

  const visibleTabs = [
    ...policyData.sections
      .map((section) => {
        const tab = TABS.find((item) => item.id === section.key);
        return tab ? { ...tab, label: section.tab_label || tab.label } : null;
      })
      .filter(Boolean),
    ...(policyData.faqs.length ? [TABS.find((tab) => tab.id === 'faq')] : []),
  ];
  const activeSection = policyData.sections.find((section) => section.key === activeTab);

  return (
    <div className="bg-[#FAFAF8] min-h-screen py-16 overflow-hidden">
      <div className="max-w-6xl mx-auto px-6 text-gray-900">
        
        <div className="text-center mb-12">
            <h1 className="text-3xl md:text-4xl font-bold text-[#1E3A5F] mb-4">
              قوانین و مقررات
            </h1>
            <p className="text-gray-600 max-w-2xl mx-auto leading-relaxed">
              لطفاً قبل از ثبت سفارش، بخش‌های مختلف قوانین را با دقت مطالعه فرمایید. ثبت سفارش به منزله پذیرش کامل این قوانین است.
            </p>
        </div>

        <div
          role="tablist"
          aria-label="بخش‌های قوانین و مقررات"
          aria-orientation="horizontal"
          className="mb-8 grid grid-cols-2 md:grid-cols-4 gap-2 bg-white p-2 rounded-2xl border border-gray-200 shadow-sm relative"
          onKeyDown={(event) => {
            const currentIndex = visibleTabs.findIndex((tab) => tab.id === activeTab);
            let nextIndex = currentIndex;
            if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % visibleTabs.length;
            if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + visibleTabs.length) % visibleTabs.length;
            if (event.key === 'Home') nextIndex = 0;
            if (event.key === 'End') nextIndex = visibleTabs.length - 1;
            if (nextIndex !== currentIndex) {
              event.preventDefault();
              const nextTab = visibleTabs[nextIndex];
              setActiveTab(nextTab.id);
              event.currentTarget.querySelector(`[data-tab-id="${nextTab.id}"]`)?.focus();
            }
          }}
        >
          {visibleTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`policies-tab-${tab.id}`}
                data-tab-id={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-controls="policies-panel"
                tabIndex={isActive ? 0 : -1}
                onClick={() => setActiveTab(tab.id)}
                className={`relative isolate flex w-full min-w-0 items-center justify-center gap-2 px-3 sm:px-5 py-3 rounded-xl text-sm font-medium transition-colors duration-300 z-10 ${isActive ? "bg-[#1E3A5F] shadow-md text-white" : "bg-transparent text-gray-600"}`}
              >
                <span className="relative z-10 flex items-center gap-2 transition-transform duration-200" style={{ transform: isActive ? 'scale(1.05)' : 'scale(1)' }}>
                  <Icon size={18} />
                  <span>{tab.label}</span>
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative">
          <div
            id="policies-panel"
            role="tabpanel"
            aria-labelledby={`policies-tab-${activeTab}`}
            tabIndex={0}
            className="bg-white border border-gray-200 rounded-2xl p-6 sm:p-8 md:p-12 shadow-sm min-h-[400px] text-gray-700 leading-loose"
          >
              
              {activeTab === 'faq' && (
                <div className="space-y-4">
                  <h2 className="text-2xl font-bold text-[#1E3A5F] mb-6 border-b border-gray-200 pb-4">سوالات متداول</h2>
                  {policyData.faqs.map((faq) => (
                    <details key={faq.id || faq.question} className="group border border-gray-200 rounded-xl p-4 open:bg-gray-50 transition-all">
                      <summary className="flex justify-between items-center gap-4 cursor-pointer font-medium text-[#1E3A5F]">
                        <span>{faq.question}</span>
                        <ChevronDown className="group-open:rotate-180 transition-transform shrink-0" size={18} />
                      </summary>
                      <p className="mt-4 text-gray-600 text-sm leading-relaxed whitespace-pre-line">{faq.answer}</p>
                    </details>
                  ))}
                </div>
              )}

              {activeSection && (
                <div className="space-y-6">
                  <h2 className="text-xl sm:text-2xl font-bold text-[#1E3A5F] mb-6 border-b border-gray-200 pb-4">{activeSection.title}</h2>
                  {activeSection.clauses.map((clause) => (
                    <section key={clause.id || clause.heading || clause.body}>
                      {clause.heading && <h3 className="text-base sm:text-lg font-bold text-[#1E3A5F] mt-8 mb-2">{clause.heading}</h3>}
                      <p className={`leading-loose whitespace-pre-line ${activeTab === 'returns' && clause.heading.startsWith('استثناها') ? 'bg-gray-50 p-4 rounded-lg border border-gray-200 text-gray-900' : ''}`}>{clause.body}</p>
                    </section>
                  ))}
                </div>
              )}

          </div>
        </div>
      </div>
    </div>
  );
}