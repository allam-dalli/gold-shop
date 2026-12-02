import { Fragment } from 'react';
import { useTheme } from '../contexts/ThemeContext';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Badge from '../components/ui/Badge';
import Card from '../components/ui/Card';
import { formatPrice } from '../lib/format';

const DARK_PALETTE = [
  ['پس‌زمینه', '#0A0C10'],
  ['سطح', '#12151C'],
  ['سطح ۲', '#1A1E27'],
  ['طلایی', '#D4AF37'],
  ['طلایی روشن', '#E5C158'],
  ['متن', '#F5F5F0'],
  ['متن ثانویه', '#A0A5B1'],
  ['خط', '#2A2E38'],
];

const LIGHT_PALETTE = [
  ['پس‌زمینه', '#FAFAF8'],
  ['سطح', '#FFFFFF'],
  ['سطح ۲', '#F5F5F3'],
  ['طلایی', '#C9A961'],
  ['طلایی روشن', '#E8D9B0'],
  ['متن', '#1A1A1A'],
  ['متن ثانویه', '#6B7280'],
  ['خط', '#E5E7EB'],
];

export default function DesignLab() {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen bg-page text-fg p-6 md:p-10">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-10 pb-6 border-b border-line">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold mb-2">آزمایشگاه طراحی</h1>
            <p className="text-muted">
              تم فعلی: {theme === 'dark' ? 'تاریک (Dark Luxury)' : 'روشن (Light Clean)'}
            </p>
          </div>
          <button
            onClick={toggleTheme}
            className="h-11 px-5 rounded-lg bg-primary text-primaryText font-medium hover:bg-primaryHover transition-colors focus:outline-none focus:ring-2 focus:ring-accent focus:ring-offset-2 focus:ring-offset-page"
          >
            تغییر تم
          </button>
        </div>

        <Section title="۱. پالت رنگ">
          <div className="grid md:grid-cols-2 gap-6">
            <PaletteColumn title="تم تاریک (Dark)" items={DARK_PALETTE} />
            <PaletteColumn title="تم روشن (Light)" items={LIGHT_PALETTE} />
          </div>
        </Section>

        <Section title="۲. تایپوگرافی">
          <div className="bg-surface border border-line rounded-lg p-6 space-y-4">
            {[12, 14, 16, 18, 20, 24, 30, 36, 48].map((size) => (
              <div
                key={size}
                className="flex items-baseline gap-4 pb-3 border-b border-line last:border-0 last:pb-0"
              >
                <span className="w-16 text-sm text-muted flex-shrink-0">{size}px</span>
                <span style={{ fontSize: `${size}px`, lineHeight: size >= 24 ? 1.3 : 1.7 }}>
                  طلای اصل با فاکتور رسمی
                </span>
              </div>
            ))}
          </div>
        </Section>

        <Section title="۳. دکمه‌ها">
          {['primary', 'secondary', 'ghost', 'danger'].map((variant) => (
            <div key={variant} className="bg-surface border border-line rounded-lg p-6 mb-4 overflow-x-auto">
              <h3 className="text-lg font-bold mb-4 capitalize">{variant}</h3>
              <div className="grid grid-cols-[auto_repeat(4,1fr)] gap-3 items-center min-w-[700px]">
                <span />
                {['عادی', 'هاور', 'غیرفعال', 'لودینگ'].map((s) => (
                  <span key={s} className="text-sm text-muted text-center">
                    {s}
                  </span>
                ))}
                {['sm', 'md', 'lg'].map((size) => (
                  <Fragment key={size}>
                    <span className="text-sm text-muted">
                      {size === 'sm' ? 'کوچک' : size === 'md' ? 'متوسط' : 'بزرگ'}
                    </span>
                    {['normal', 'hover', 'disabled', 'loading'].map((state) => (
                      <Button key={state} variant={variant} size={size} state={state}>
                        دکمه
                      </Button>
                    ))}
                  </Fragment>
                ))}
              </div>
            </div>
          ))}
        </Section>

        <Section title="۴. فیلدهای فرم">
          <div className="bg-surface border border-line rounded-lg p-6 grid md:grid-cols-2 gap-6">
            <Input label="نام و نام خانوادگی" placeholder="مثلاً علی رضایی" />
            <Input
              label="شماره موبایل"
              error="شماره موبایل نامعتبر است"
              defaultValue="۰۹۱۲۳۴"
            />
            <Input label="ایمیل" defaultValue="user@example.com" />
            <Input label="غیرفعال" disabled defaultValue="قابل ویرایش نیست" />
          </div>
        </Section>

        <Section title="۵. برچسب‌ها">
          <div className="flex flex-wrap gap-3 bg-surface border border-line rounded-lg p-6">
            <Badge variant="gold">جدید</Badge>
            <Badge variant="success">موجود</Badge>
            <Badge variant="muted">ناموجود</Badge>
            <Badge variant="warning">در انتظار</Badge>
            <Badge variant="error">لغو شده</Badge>
            <Badge variant="info">اطلاع</Badge>
          </div>
        </Section>

        <Section title="۶. کارت محصول">
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <Card hover className="!p-0 overflow-hidden">
              <div className="aspect-square bg-surface2 flex items-center justify-center text-muted text-sm">
                تصویر محصول
              </div>
              <div className="p-4 space-y-1">
                <h3 className="text-lg font-bold">گوشواره اسپادانا طلا</h3>
                <p className="text-sm text-muted">۵.۰۵ گرم — ۱۸ عیار</p>
                <p className="text-base font-bold text-accent pt-2">
                  {formatPrice(166300000)} تومان
                </p>
                <Button variant="primary" size="md" className="mt-3 w-full">
                  مشاهده
                </Button>
              </div>
            </Card>
          </div>
        </Section>

        <Section title="۷. سایه‌ها">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {[
              { name: 'sm', cls: 'shadow-sm' },
              { name: 'md', cls: 'shadow-md' },
              { name: 'lg', cls: 'shadow-lg' },
              { name: 'xl', cls: 'shadow-xl' },
            ].map(({ name, cls }) => (
              <div
                key={name}
                className={`h-28 bg-surface rounded-lg ${cls} flex items-center justify-center text-sm font-medium`}
              >
                shadow-{name}
              </div>
            ))}
          </div>
        </Section>

        <Section title="۸. شعاع گوشه">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {[
              { cls: 'rounded-sm', label: '۴px' },
              { cls: 'rounded-md', label: '۸px' },
              { cls: 'rounded-lg', label: '۱۲px' },
              { cls: 'rounded-xl', label: '۱۶px' },
            ].map(({ cls, label }) => (
              <div
                key={label}
                className={`h-28 bg-surface border border-accent ${cls} flex items-center justify-center text-sm font-medium`}
              >
                {label}
              </div>
            ))}
          </div>
        </Section>
      </div>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <section className="mb-16">
      <h2 className="text-2xl font-bold mb-6">{title}</h2>
      {children}
    </section>
  );
}

function PaletteColumn({ title, items }) {
  return (
    <div className="bg-surface border border-line rounded-lg p-6">
      <h3 className="text-lg font-bold mb-4">{title}</h3>
      <div className="space-y-3">
        {items.map(([name, hex]) => (
          <div key={name} className="flex items-center gap-3">
            <div
              className="w-12 h-12 rounded-md border border-line flex-shrink-0"
              style={{ backgroundColor: hex }}
            />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium">{name}</p>
              <p className="text-xs text-muted font-mono" dir="ltr">
                {hex}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}