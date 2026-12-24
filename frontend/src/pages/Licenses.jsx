import React, { useEffect, useState } from 'react';
import { ShieldCheck, FileText, CheckCircle2 } from 'lucide-react';
import FadeIn from '../components/ui/FadeIn';

const DEFAULT_PAGE = {
  intro: 'در این صفحه وضعیت مجوزها و اطلاعات قابل استعلام فروشگاه را به‌صورت شفاف منتشر می‌کنیم. اطلاعات رسمی هر مجوز پس از دریافت و ثبت آن در همین صفحه قرار خواهد گرفت.',
  store_name: 'گالری طلا',
  entity_type: 'حقیقی',
  province: 'البرز',
};

const DEFAULT_LICENSES = [
  {
    code: 'enamad',
    title: 'نماد اعتماد الکترونیکی (اینماد)',
    description: 'در حال حاضر اینماد برای فروشگاه دریافت نشده است. اطلاعات و لینک استعلام رسمی پس از دریافت در این بخش منتشر خواهد شد.',
    status: 'not_obtained',
    status_label: 'دریافت نشده',
  },
  {
    code: 'union',
    title: 'پروانه کسب اتحادیه طلا',
    description: 'در حال حاضر پروانه کسب برای فروشگاه دریافت نشده است. اطلاعات و لینک استعلام رسمی پس از دریافت در این بخش منتشر خواهد شد.',
    status: 'not_obtained',
    status_label: 'دریافت نشده',
  },
];

export default function Licenses() {
  const [content, setContent] = useState({ page: DEFAULT_PAGE, licenses: DEFAULT_LICENSES });

  useEffect(() => {
    const controller = new AbortController();
    const apiBaseUrl = (import.meta.env.VITE_API_URL || 'http://localhost:8000/api').replace(/\\/+$/, '');

    fetch(`${apiBaseUrl}/core/licenses/`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error('Unable to load license content');
        return response.json();
      })
      .then((data) => {
        if (data?.page && Array.isArray(data.licenses)) {
          setContent(data);
        }
      })
      .catch((error) => {
        if (error.name !== 'AbortError') {
          // در صورت خطای API، متن شفاف پیش‌فرض نمایش داده می‌شود.
        }
      });

    return () => controller.abort();
  }, []);

  useEffect(() => {
    const previousTitle = document.title;
    const descriptionTag = document.querySelector('meta[name="description"]');
    const previousDescription = descriptionTag?.getAttribute('content');
    if (content.page.meta_title) document.title = content.page.meta_title;
    if (content.page.meta_desc && descriptionTag) {
      descriptionTag.setAttribute('content', content.page.meta_desc);
    }
    return () => {
      document.title = previousTitle;
      if (descriptionTag && previousDescription !== null) {
        descriptionTag.setAttribute('content', previousDescription);
      }
    };
  }, [content.page.meta_title, content.page.meta_desc]);

  const iconFor = (code) => {
    if (code === 'enamad') return <ShieldCheck size={40} className="text-[#C9A961]" />;
    return <FileText size={40} className="text-[#1E3A5F]" />;
  };

  return (
    <div className="bg-[#FAFAF8] min-h-screen py-16 overflow-hidden">
      <div className="max-w-4xl mx-auto px-6 text-gray-900">
        <FadeIn>
          <div className="text-center mb-16">
            <h1 className="text-3xl md:text-4xl font-bold text-[#1E3A5F] mb-4">
              مجوزها و اعتبارسنجی
            </h1>
            <p className="text-gray-600 max-w-2xl mx-auto leading-relaxed">
              {content.page.intro}
            </p>
          </div>
        </FadeIn>

        <div className="grid md:grid-cols-2 gap-8">
          {content.licenses.map((license, index) => {
            const issued = license.status === 'issued';
            const cardDelay = license.code === 'enamad' ? 150 : 300;
            return (
              <FadeIn key={license.id ?? license.code} delay={cardDelay}>
                <div className="bg-white border border-[#E5E7EB] rounded-2xl p-8 shadow-sm hover:shadow-md transition-shadow text-center h-full">
                  <div className={`w-20 h-20 mx-auto ${index === 0 ? 'bg-[#F5EDD8]' : 'bg-[#E8EEF5]'} rounded-full flex items-center justify-center mb-6`}>
                    {iconFor(license.code)}
                  </div>
                  <h2 className="text-xl font-bold text-[#1E3A5F] mb-3">{license.title}</h2>
                  <p className="text-sm text-gray-500 leading-relaxed mb-6">
                    {license.description}
                  </p>
                  <div className="bg-gray-50 rounded-lg p-3 mb-6 text-sm text-gray-600">
                    وضعیت: {license.status_label || (issued ? 'دریافت شده' : 'در حال پیگیری')}
                  </div>
                  {issued && license.license_number && (
                    <div className="bg-gray-50 rounded-lg p-3 mb-6 text-sm text-gray-600 font-mono" dir="ltr">
                      License ID: {license.license_number}
                    </div>
                  )}
                  {issued && license.verification_url ? (
                    <a
                      href={license.verification_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex items-center justify-center w-full h-11 ${index === 0 ? 'bg-[#1E3A5F] text-white hover:bg-[#152A45]' : 'border border-[#1E3A5F] text-[#1E3A5F] hover:bg-gray-50'} rounded-lg font-medium transition-colors`}
                    >
                      استعلام رسمی
                    </a>
                  ) : (
                    <p className="text-sm text-gray-500" aria-live="polite">
                      اطلاعات استعلام پس از دریافت مجوز منتشر می‌شود.
                    </p>
                  )}
                </div>
              </FadeIn>
            );
          })}
        </div>

        <FadeIn delay={450}>
          <div className="mt-12 bg-white border border-[#E5E7EB] rounded-2xl p-8">
            <h3 className="text-lg font-bold text-[#1E3A5F] mb-6 flex items-center gap-2">
              <CheckCircle2 className="text-green-600" />
              اطلاعات هویتی فروشگاه
            </h3>
            <div className="grid sm:grid-cols-2 gap-y-4 gap-x-8 text-sm">
              {[
                ['نام فروشگاه:', content.page.store_name],
                ['نوع شخصیت:', content.page.entity_type],
                ['استان:', content.page.province],
              ].filter(([, value]) => value).map(([label, value]) => (
                <div key={label} className="flex justify-between border-b border-gray-100 pb-2">
                  <span className="text-gray-500">{label}</span>
                  <span className="font-bold text-gray-900">{value}</span>
                </div>
              ))}
            </div>
          </div>
        </FadeIn>
      </div>
    </div>
  );
}
