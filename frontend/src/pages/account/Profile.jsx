import { useEffect, useState } from 'react';
import {
  User, MapPin, ShieldCheck, Lock, Bell, Wallet,
  Plus, Trash2, Loader2, CheckCircle2, AlertCircle,
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';

const TABS = [
  { id: 'info', label: 'اطلاعات', icon: User },
  { id: 'address', label: 'آدرس‌ها', icon: MapPin },
  { id: 'kyc', label: 'احراز هویت', icon: ShieldCheck },
  { id: 'security', label: 'امنیت', icon: Lock },
  { id: 'notify', label: 'اعلان‌ها', icon: Bell },
  { id: 'finance', label: 'مالی', icon: Wallet },
];

const inputBase =
  'w-full h-11 px-3 rounded-xl border text-sm text-gray-900 placeholder:text-gray-400 outline-none bg-white transition-colors';

const borderFor = (hasValue, valid) => {
  if (!hasValue) return 'border-gray-300 focus:border-[#1E3A5F]';
  return valid
    ? 'border-green-400 focus:border-green-500'
    : 'border-red-400 focus:border-red-500';
};

const onlyPersianName = (s) => s.replace(/[^\u0600-\u06FF\u200c\s]/g, '');
const onlyDigits = (s) => s.replace(/\D/g, '');

const isValidNationalId = (code) => {
  if (!/^\d{10}$/.test(code)) return false;
  if (/^(\d)\1{9}$/.test(code)) return false;
  const check = +code[9];
  const sum = code
    .split('')
    .slice(0, 9)
    .reduce((acc, d, i) => acc + +d * (10 - i), 0);
  const r = sum % 11;
  return (r < 2 && check === r) || (r >= 2 && check === 11 - r);
};

const isValidEmail = (e) => !e || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
const isValidPhone = (p) => /^09\d{9}$/.test(p);
const isValidCard = (c) => /^\d{16}$/.test(c);
const isValidSheba = (s) => /^IR\d{24}$/i.test((s || '').replace(/\s/g, ''));
const isValidAccount = (a) => /^\d{8,30}$/.test(a);

const formatPrice = (n) => Math.round(Number(n) || 0).toLocaleString('fa-IR');

const JALALI_MONTHS = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند',
];
const JALALI_YEARS = Array.from({ length: 80 }, (_, i) => 1404 - i);

function parseJalali(str) {
  if (!str || typeof str !== 'string') return { jy: '', jm: '', jd: '' };
  const parts = str.split(/[\/\-]/);
  if (parts.length !== 3) return { jy: '', jm: '', jd: '' };
  return { jy: parts[0], jm: String(+parts[1] || ''), jd: String(+parts[2] || '') };
}

export default function Profile() {
  const { user, setUser } = useAuth();
  const [tab, setTab] = useState('info');
  const [me, setMe] = useState(user);
  const [loading, setLoading] = useState(!user);
  const [toast, setToast] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2500);
  };

  const loadMe = async () => {
    try {
      const res = await api.get('/accounts/me/');
      setMe(res.data);
      setUser?.(res.data);
    } catch {
      showToast('خطا در دریافت اطلاعات');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading && !me) {
    return (
      <div className="h-48 flex items-center justify-center bg-white rounded-3xl border border-gray-200">
        <Loader2 className="w-7 h-7 text-[#C9A961] animate-spin" />
      </div>
    );
  }

  return (
    <div className="bg-white rounded-3xl border border-gray-200 overflow-hidden shadow-sm">
      <div className="flex gap-1 p-2 border-b border-gray-100 overflow-x-auto custom-scrollbar">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`shrink-0 flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-sm font-bold transition-colors ${
              tab === id
                ? 'bg-[#1E3A5F] text-white'
                : 'text-gray-500 hover:bg-gray-50'
            }`}
          >
            <Icon size={14} className={tab === id ? 'text-[#C9A961]' : ''} />
            {label}
          </button>
        ))}
      </div>

      <div className="p-5 md:p-6">
        {toast && (
          <div className="mb-4 flex items-center gap-2 text-sm text-green-700 bg-green-50 rounded-xl px-3 py-2">
            <CheckCircle2 size={16} />
            {toast}
          </div>
        )}

        {tab === 'info' && (
          <InfoTab
            me={me}
            onSaved={(data) => {
              setMe(data);
              setUser?.(data);
              showToast('اطلاعات ذخیره شد');
            }}
          />
        )}
        {tab === 'address' && (
          <AddressTab
            addresses={me?.addresses || []}
            onChange={async () => {
              await loadMe();
              showToast('آدرس‌ها به‌روز شد');
            }}
          />
        )}
        {tab === 'kyc' && (
          <KycTab
            me={me}
            onChange={(data) => {
              setMe(data);
              setUser?.(data);
              showToast('درخواست احراز ثبت شد');
            }}
          />
        )}
        {tab === 'security' && <SecurityTab onDone={showToast} />}
        {tab === 'notify' && (
          <NotifyTab
            me={me}
            onSaved={(data) => {
              setMe(data);
              setUser?.(data);
              showToast('تنظیمات اعلان ذخیره شد');
            }}
          />
        )}
        {tab === 'finance' && (
          <FinanceTab
            me={me}
            onChange={async () => {
              await loadMe();
              showToast('حساب بانکی به‌روز شد');
            }}
          />
        )}
      </div>
    </div>
  );
}

function Field({ label, required, children }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs text-gray-600">
        {label}
        {required && <span className="text-red-500 mr-0.5">*</span>}
      </span>
      {children}
    </label>
  );
}

function ErrorLine({ show, text }) {
  if (!show) return null;
  return (
    <p className="text-xs text-red-600 mt-1 flex items-center gap-1">
      <AlertCircle size={12} />
      {text}
    </p>
  );
}

/* -------------------- اطلاعات -------------------- */
function InfoTab({ me, onSaved }) {
  const parsed = parseJalali(me?.birth_date);
  const [form, setForm] = useState({
    full_name: me?.full_name || '',
    email: me?.email || '',
    national_id: me?.national_id || '',
    jy: parsed.jy,
    jm: parsed.jm,
    jd: parsed.jd,
  });
  const [touched, setTouched] = useState({});
  const [saving, setSaving] = useState(false);

  const nameOk = form.full_name.trim().length >= 3;
  const nationalOk =
    form.national_id.length === 0 || isValidNationalId(form.national_id);
  const emailOk = isValidEmail(form.email);
  const formOk = nameOk && nationalOk && emailOk;

  const submit = async (e) => {
    e.preventDefault();
    setTouched({ full_name: true, national_id: true, email: true });
    if (!formOk) return;
    setSaving(true);
    try {
      const birth_date =
        form.jy && form.jm && form.jd
          ? `${form.jy}/${String(form.jm).padStart(2, '0')}/${String(form.jd).padStart(2, '0')}`
          : '';
      const res = await api.patch('/accounts/me/', {
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        national_id: form.national_id,
        birth_date,
      });
      onSaved(res.data);
    } catch {
      alert('خطا در ذخیره');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid sm:grid-cols-2 gap-4 max-w-2xl">
      <Field label="نام و نام خانوادگی" required>
        <input
          className={`${inputBase} ${borderFor(touched.full_name || form.full_name, nameOk)}`}
          value={form.full_name}
          onChange={(e) => setForm({ ...form, full_name: onlyPersianName(e.target.value) })}
          onBlur={() => setTouched((t) => ({ ...t, full_name: true }))}
          placeholder="مثلاً علی رضایی"
        />
        <ErrorLine show={(touched.full_name || form.full_name) && !nameOk} text="حداقل ۳ حرف فارسی" />
      </Field>

      <Field label="موبایل">
        <input className={`${inputBase} bg-gray-50 text-gray-500`} value={me?.phone || ''} disabled dir="ltr" />
      </Field>

      <Field label="ایمیل">
        <input
          type="email"
          dir="ltr"
          className={`${inputBase} ${borderFor(!!form.email, emailOk)}`}
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          placeholder="name@example.com"
        />
        <ErrorLine show={!!form.email && !emailOk} text="ایمیل معتبر نیست" />
      </Field>

      <Field label="کد ملی">
        <input
          dir="ltr"
          maxLength={10}
          className={`${inputBase} ${borderFor(!!form.national_id, nationalOk)}`}
          value={form.national_id}
          onChange={(e) =>
            setForm({ ...form, national_id: onlyDigits(e.target.value).slice(0, 10) })
          }
          placeholder="۱۰ رقم"
        />
        <ErrorLine
          show={!!form.national_id && !nationalOk}
          text={
            form.national_id.length < 10
              ? `${10 - form.national_id.length} رقم دیگر`
              : 'کد ملی نامعتبر است'
          }
        />
      </Field>

      <div className="sm:col-span-2">
        <Field label="تاریخ تولد (شمسی)">
          <div className="grid grid-cols-3 gap-2">
            <select
              className={inputBase}
              value={form.jd}
              onChange={(e) => setForm({ ...form, jd: e.target.value })}
            >
              <option value="">روز</option>
              {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
            <select
              className={inputBase}
              value={form.jm}
              onChange={(e) => setForm({ ...form, jm: e.target.value })}
            >
              <option value="">ماه</option>
              {JALALI_MONTHS.map((m, i) => (
                <option key={m} value={i + 1}>{m}</option>
              ))}
            </select>
            <select
              className={inputBase}
              value={form.jy}
              onChange={(e) => setForm({ ...form, jy: e.target.value })}
            >
              <option value="">سال</option>
              {JALALI_YEARS.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>
        </Field>
      </div>

      <div className="sm:col-span-2">
        <button
          type="submit"
          disabled={saving || !formOk}
          className="h-11 px-6 rounded-xl bg-[#1E3A5F] text-white text-sm font-bold disabled:opacity-40"
        >
          {saving ? '...' : 'ذخیره اطلاعات'}
        </button>
      </div>
    </form>
  );
}

/* -------------------- آدرس -------------------- */
function AddressTab({ addresses, onChange }) {
  const empty = {
    title: 'منزل',
    province: '',
    city: '',
    postal_code: '',
    address_line: '',
    receiver_name: '',
    receiver_phone: '',
    is_default: true,
  };
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);

  const provinceOk = form.province.trim().length >= 2;
  const cityOk = form.city.trim().length >= 2;
  const lineOk = form.address_line.trim().length >= 5;
  const receiverOk = form.receiver_name.trim().length >= 3;
  const phoneOk = isValidPhone(form.receiver_phone);
  const formOk = provinceOk && cityOk && lineOk && receiverOk && phoneOk;

  const add = async (e) => {
    e.preventDefault();
    if (!formOk) return;
    setSaving(true);
    try {
      await api.post('/accounts/addresses/', form);
      setForm({ ...empty, is_default: false });
      await onChange();
    } catch {
      alert('خطا در ثبت آدرس');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id) => {
    if (!confirm('آدرس حذف شود؟')) return;
    await api.delete(`/accounts/addresses/${id}/`);
    await onChange();
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="space-y-2">
        {addresses.length === 0 && (
          <p className="text-sm text-gray-400">هنوز آدرسی ثبت نشده است.</p>
        )}
        {addresses.map((a) => (
          <div key={a.id} className="p-4 rounded-2xl border border-gray-100 flex justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#1E3A5F]">
                {a.title}{' '}
                {a.is_default && (
                  <span className="text-[10px] text-[#C9A961] font-medium">پیش‌فرض</span>
                )}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                {a.province}، {a.city} — {a.address_line}
              </p>
              <p className="text-xs text-gray-400 mt-1">
                {a.receiver_name} · {a.receiver_phone}
              </p>
            </div>
            <button type="button" onClick={() => remove(a.id)} className="text-red-400 hover:text-red-600 shrink-0">
              <Trash2 size={16} />
            </button>
          </div>
        ))}
      </div>

      <form onSubmit={add} className="grid sm:grid-cols-2 gap-3 p-4 bg-gray-50 rounded-2xl border border-gray-100">
        <p className="sm:col-span-2 text-sm font-bold text-[#1E3A5F] flex items-center gap-2">
          <Plus size={16} className="text-[#C9A961]" />
          آدرس جدید
        </p>

        <Field label="عنوان">
          <input className={inputBase} value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </Field>
        <Field label="استان" required>
          <input
            className={`${inputBase} ${borderFor(!!form.province, provinceOk)}`}
            value={form.province}
            onChange={(e) => setForm({ ...form, province: onlyPersianName(e.target.value) })}
          />
        </Field>
        <Field label="شهر" required>
          <input
            className={`${inputBase} ${borderFor(!!form.city, cityOk)}`}
            value={form.city}
            onChange={(e) => setForm({ ...form, city: onlyPersianName(e.target.value) })}
          />
        </Field>
        <Field label="کد پستی">
          <input
            dir="ltr"
            maxLength={10}
            className={inputBase}
            value={form.postal_code}
            onChange={(e) => setForm({ ...form, postal_code: onlyDigits(e.target.value).slice(0, 10) })}
          />
        </Field>
        <Field label="نام گیرنده" required>
          <input
            className={`${inputBase} ${borderFor(!!form.receiver_name, receiverOk)}`}
            value={form.receiver_name}
            onChange={(e) => setForm({ ...form, receiver_name: onlyPersianName(e.target.value) })}
          />
        </Field>
        <Field label="موبایل گیرنده" required>
          <input
            dir="ltr"
            maxLength={11}
            className={`${inputBase} ${borderFor(!!form.receiver_phone, phoneOk)}`}
            value={form.receiver_phone}
            onChange={(e) =>
              setForm({ ...form, receiver_phone: onlyDigits(e.target.value).slice(0, 11) })
            }
            placeholder="09xxxxxxxxx"
          />
          <ErrorLine show={!!form.receiver_phone && !phoneOk} text="شماره باید ۱۱ رقم و با ۰۹ شروع شود" />
        </Field>
        <div className="sm:col-span-2">
          <Field label="آدرس کامل" required>
            <textarea
              className={`${inputBase} h-24 py-3 ${borderFor(!!form.address_line, lineOk)}`}
              value={form.address_line}
              onChange={(e) => setForm({ ...form, address_line: e.target.value })}
            />
          </Field>
        </div>
        <label className="flex items-center gap-2 text-sm text-gray-600 sm:col-span-2">
          <input
            type="checkbox"
            checked={form.is_default}
            onChange={(e) => setForm({ ...form, is_default: e.target.checked })}
            className="accent-[#C9A961]"
          />
          آدرس پیش‌فرض
        </label>
        <button
          type="submit"
          disabled={saving || !formOk}
          className="h-11 rounded-xl bg-[#C9A961] text-white text-sm font-bold sm:col-span-2 disabled:opacity-40"
        >
          {saving ? '...' : 'افزودن آدرس'}
        </button>
      </form>
    </div>
  );
}

/* -------------------- KYC -------------------- */
function KycTab({ me, onChange }) {
  const map = {
    none: 'ثبت نشده',
    pending: 'در انتظار بررسی',
    approved: 'تایید شده',
    rejected: 'رد شده',
  };
  const [loading, setLoading] = useState(false);

  const request = async () => {
    setLoading(true);
    try {
      const res = await api.post('/accounts/me/kyc/');
      onChange(res.data);
    } catch (e) {
      alert(e?.response?.data?.detail || 'خطا');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md space-y-4">
      <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100">
        <p className="text-xs text-gray-500 mb-1">وضعیت احراز هویت</p>
        <p className="text-base font-bold text-[#1E3A5F]">
          {map[me?.kyc_status] || me?.kyc_status}
        </p>
      </div>
      {me?.kyc_note && (
        <p className="text-xs text-amber-800 bg-amber-50 p-3 rounded-xl">{me.kyc_note}</p>
      )}
      {me?.kyc_status === 'none' || me?.kyc_status === 'rejected' ? (
        <button
          type="button"
          onClick={request}
          disabled={loading}
          className="h-11 px-5 rounded-xl bg-[#1E3A5F] text-white text-sm font-bold disabled:opacity-50"
        >
          {loading ? '...' : 'ارسال درخواست احراز هویت'}
        </button>
      ) : (
        <p className="text-xs text-gray-400">
          {me?.kyc_status === 'pending'
            ? 'درخواست شما در صف بررسی است.'
            : 'حساب شما تایید شده است.'}
        </p>
      )}
    </div>
  );
}

/* -------------------- امنیت -------------------- */
function SecurityTab({ onDone }) {
  const [old_password, setOld] = useState('');
  const [new_password, setNew] = useState('');
  const [loading, setLoading] = useState(false);

  const newOk =
    new_password.length >= 8 &&
    /[A-Za-z]/.test(new_password) &&
    /\d/.test(new_password);

  const submit = async (e) => {
    e.preventDefault();
    if (!newOk || !old_password) return;
    setLoading(true);
    try {
      const res = await api.post('/accounts/me/password/', {
        old_password,
        new_password,
      });
      onDone(res.data.detail || 'رمز تغییر کرد');
      setOld('');
      setNew('');
    } catch (err) {
      alert(err?.response?.data?.detail || 'خطا');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="max-w-sm space-y-3">
      <Field label="رمز فعلی" required>
        <input
          type="password"
          dir="ltr"
          className={inputBase}
          value={old_password}
          onChange={(e) => setOld(e.target.value)}
          required
        />
      </Field>
      <Field label="رمز جدید" required>
        <input
          type="password"
          dir="ltr"
          className={`${inputBase} ${borderFor(!!new_password, newOk)}`}
          value={new_password}
          onChange={(e) => setNew(e.target.value)}
          required
        />
        <ErrorLine
          show={!!new_password && !newOk}
          text="حداقل ۸ کاراکتر، شامل حرف و عدد"
        />
      </Field>
      <button
        type="submit"
        disabled={loading || !newOk || !old_password}
        className="h-11 px-5 rounded-xl bg-[#1E3A5F] text-white text-sm font-bold disabled:opacity-40"
      >
        {loading ? '...' : 'تغییر رمز عبور'}
      </button>
    </form>
  );
}

/* -------------------- اعلان -------------------- */
function NotifyTab({ me, onSaved }) {
  const [form, setForm] = useState({
    notify_sms: me?.notify_sms ?? true,
    notify_email: me?.notify_email ?? true,
    notify_price_alert: me?.notify_price_alert ?? true,
    notify_order: me?.notify_order ?? true,
  });
  const [saving, setSaving] = useState(false);

  const Toggle = ({ id, label }) => (
    <label className="flex items-center justify-between p-3 rounded-xl border border-gray-100">
      <span className="text-sm text-[#1E3A5F]">{label}</span>
      <input
        type="checkbox"
        className="accent-[#C9A961] w-4 h-4"
        checked={!!form[id]}
        onChange={(e) => setForm({ ...form, [id]: e.target.checked })}
      />
    </label>
  );

  const save = async () => {
    setSaving(true);
    try {
      const res = await api.patch('/accounts/me/', form);
      onSaved(res.data);
    } catch {
      alert('خطا');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-md space-y-2">
      <Toggle id="notify_sms" label="پیامک" />
      <Toggle id="notify_email" label="ایمیل" />
      <Toggle id="notify_price_alert" label="هشدار قیمت" />
      <Toggle id="notify_order" label="وضعیت سفارش" />
      <button
        type="button"
        onClick={save}
        disabled={saving}
        className="mt-3 h-11 px-5 rounded-xl bg-[#1E3A5F] text-white text-sm font-bold disabled:opacity-50"
      >
        {saving ? '...' : 'ذخیره اعلان‌ها'}
      </button>
    </div>
  );
}

/* -------------------- مالی + کارت/حساب/شبا -------------------- */
function FinanceTab({ me, onChange }) {
  const list = me?.bank_accounts || [];
  const empty = {
    title: 'حساب اصلی',
    card_number: '',
    account_number: '',
    sheba: 'IR',
  };
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);

  const cardOk = form.card_number.length === 0 || isValidCard(form.card_number);
  const accountOk =
    form.account_number.length === 0 || isValidAccount(form.account_number);
  const shebaRaw = (form.sheba || '').replace(/\s/g, '').toUpperCase();
  const shebaOk = shebaRaw === 'IR' || shebaRaw === '' || isValidSheba(shebaRaw);
  const hasOne =
    isValidCard(form.card_number) ||
    isValidAccount(form.account_number) ||
    isValidSheba(shebaRaw);
  const formOk = hasOne && cardOk && accountOk && shebaOk;

  const add = async (e) => {
    e.preventDefault();
    if (!formOk) return;
    setSaving(true);
    try {
      await api.post('/accounts/bank-accounts/', {
        title: form.title || 'حساب اصلی',
        card_number: form.card_number,
        account_number: form.account_number,
        sheba: shebaRaw === 'IR' ? '' : shebaRaw,
      });
      setForm(empty);
      await onChange();
    } catch {
      alert('خطا در ثبت حساب بانکی');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id) => {
    if (!confirm('این حساب حذف شود؟')) return;
    await api.delete(`/accounts/bank-accounts/${id}/`);
    await onChange();
  };

  const maskCard = (c) => {
    if (!c || c.length < 8) return c || '—';
    return `${c.slice(0, 4)} ···· ···· ${c.slice(-4)}`;
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="p-5 rounded-2xl bg-[#1E3A5F] text-white">
        <p className="text-xs text-gray-300">موجودی کیف پول</p>
        <p className="text-2xl font-bold text-[#C9A961] mt-1" dir="ltr">
          {formatPrice(me?.wallet_balance)}{' '}
          <span className="text-sm font-normal text-gray-300">تومان</span>
        </p>
      </div>

      <div className="space-y-2">
        <p className="text-sm font-bold text-[#1E3A5F]">حساب‌ها و کارت‌های ثبت‌شده</p>
        {list.length === 0 && (
          <p className="text-sm text-gray-400">هنوز حسابی ثبت نشده است.</p>
        )}
        {list.map((b) => (
          <div
            key={b.id}
            className="p-4 rounded-2xl border border-gray-100 flex justify-between gap-3"
          >
            <div className="min-w-0 space-y-1">
              <p className="text-sm font-bold text-[#1E3A5F]">
                {b.title}{' '}
                {b.is_verified ? (
                  <span className="text-[10px] text-green-600">تأیید شده</span>
                ) : (
                  <span className="text-[10px] text-amber-600">در انتظار تأیید</span>
                )}
              </p>
              {b.card_number && (
                <p className="text-xs text-gray-500" dir="ltr">
                  کارت: {maskCard(b.card_number)}
                </p>
              )}
              {b.account_number && (
                <p className="text-xs text-gray-500" dir="ltr">
                  حساب: {b.account_number}
                </p>
              )}
              {b.sheba && (
                <p className="text-xs text-gray-500" dir="ltr">
                  شبا: {b.sheba}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => remove(b.id)}
              className="text-red-400 hover:text-red-600 shrink-0"
            >
              <Trash2 size={16} />
            </button>
          </div>
        ))}
      </div>

      <form
        onSubmit={add}
        className="grid sm:grid-cols-2 gap-3 p-4 bg-gray-50 rounded-2xl border border-gray-100"
      >
        <p className="sm:col-span-2 text-sm font-bold text-[#1E3A5F] flex items-center gap-2">
          <Plus size={16} className="text-[#C9A961]" />
          افزودن کارت / حساب / شبا
        </p>
        <p className="sm:col-span-2 text-[11px] text-gray-400">
          حداقل یکی از سه فیلد کارت، حساب یا شبا را کامل وارد کنید. تأیید نهایی توسط پشتیبانی انجام می‌شود.
        </p>

        <Field label="عنوان">
          <input
            className={inputBase}
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="مثلاً کارت ملت"
          />
        </Field>

        <Field label="شماره کارت (۱۶ رقم)">
          <input
            dir="ltr"
            maxLength={16}
            className={`${inputBase} ${borderFor(!!form.card_number, cardOk)}`}
            value={form.card_number}
            onChange={(e) =>
              setForm({ ...form, card_number: onlyDigits(e.target.value).slice(0, 16) })
            }
            placeholder="6037..."
          />
          <ErrorLine
            show={!!form.card_number && !cardOk}
            text={
              form.card_number.length < 16
                ? `${16 - form.card_number.length} رقم دیگر`
                : 'شماره کارت نامعتبر'
            }
          />
        </Field>

        <Field label="شماره حساب">
          <input
            dir="ltr"
            maxLength={30}
            className={`${inputBase} ${borderFor(!!form.account_number, accountOk)}`}
            value={form.account_number}
            onChange={(e) =>
              setForm({ ...form, account_number: onlyDigits(e.target.value).slice(0, 30) })
            }
            placeholder="فقط رقم"
          />
          <ErrorLine
            show={!!form.account_number && !accountOk}
            text="حداقل ۸ رقم"
          />
        </Field>

        <Field label="شماره شبا">
          <input
            dir="ltr"
            maxLength={26}
            className={`${inputBase} ${borderFor(shebaRaw.length > 2, shebaOk)}`}
            value={form.sheba}
            onChange={(e) => {
              let v = e.target.value.toUpperCase().replace(/[^IR0-9]/gi, '');
              if (!v.startsWith('IR')) v = 'IR' + onlyDigits(v);
              setForm({ ...form, sheba: v.slice(0, 26) });
            }}
            placeholder="IRxxxxxxxxxxxxxxxxxxxxxxxx"
          />
          <ErrorLine
            show={shebaRaw.length > 2 && !shebaOk}
            text={`شبا باید IR + ۲۴ رقم باشد (${Math.max(0, 26 - shebaRaw.length)} کاراکتر مانده)`}
          />
        </Field>

        <button
          type="submit"
          disabled={saving || !formOk}
          className="h-11 rounded-xl bg-[#C9A961] text-white text-sm font-bold sm:col-span-2 disabled:opacity-40"
        >
          {saving ? '...' : 'ثبت حساب بانکی'}
        </button>
      </form>
    </div>
  );
}