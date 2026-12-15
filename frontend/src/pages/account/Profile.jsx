import { useEffect, useState } from 'react';
import {
  User, MapPin, ShieldCheck, Lock, Bell, Wallet,
  Plus, Trash2, Loader2, CheckCircle2, AlertCircle, UploadCloud,Edit2
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { formatWithCommas, numberToWords } from '../../utils/format';


const TABS = [
  { id: 'info', label: 'اطلاعات', icon: User },
  { id: 'finance', label: 'مالی', icon: Wallet },
  { id: 'kyc', label: 'احراز هویت', icon: ShieldCheck },
  { id: 'security', label: 'امنیت', icon: Lock },
  { id: 'address', label: 'آدرس‌ها', icon: MapPin },
  { id: 'notify', label: 'اعلان‌ها', icon: Bell },
];

const inputBase =
  'w-full h-11 px-3 rounded-xl border text-sm !text-gray-900 placeholder:text-gray-400 outline-none bg-white transition-colors';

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

/* -------------------- KYC (آپلود مدارک) -------------------- */
function KycTab({ me, onChange }) {
  const [nationalCard, setNationalCard] = useState(null);
  const [birthCertificate, setBirthCertificate] = useState(null);
  const [loading, setLoading] = useState(false);

  const map = {
    none: 'ثبت نشده',
    pending: 'در انتظار بررسی',
    approved: 'تایید شده',
    rejected: 'رد شده',
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!nationalCard) {
      alert('لطفاً تصویر کارت ملی را انتخاب کنید');
      return;
    }

    setLoading(true);
    const formData = new FormData();
    formData.append('kyc_national_card', nationalCard);
    if (birthCertificate) {
      formData.append('kyc_birth_certificate', birthCertificate);
    }

    try {
      const res = await api.post('/accounts/me/kyc/', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      onChange(res.data);
    } catch (err) {
      alert(err?.response?.data?.detail || 'خطا در ارسال مدارک');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md space-y-4">
      <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100 flex items-center justify-between">
        <p className="text-sm text-gray-600">وضعیت فعلی:</p>
        <p className={`text-sm font-bold ${me?.kyc_status === 'approved' ? 'text-green-600' : me?.kyc_status === 'pending' ? 'text-amber-600' : 'text-gray-500'}`}>
          {map[me?.kyc_status] || me?.kyc_status}
        </p>
      </div>

      {me?.kyc_note && (
        <p className="text-xs text-amber-800 bg-amber-50 p-3 rounded-xl">{me.kyc_note}</p>
      )}

      {(me?.kyc_status === 'none' || me?.kyc_status === 'rejected') ? (
        <form onSubmit={handleUpload} className="p-5 border-2 border-dashed border-gray-300 rounded-2xl bg-gray-50 space-y-4">
          <p className="text-xs text-gray-500 mb-2">تصاویر باید واضح و خوانا باشند (فرمت JPG یا PNG).</p>
          
          <div>
            <label className="text-sm font-bold text-[#1E3A5F] block mb-2">تصویر کارت ملی (الزامی)</label>
            <input 
              type="file" 
              accept="image/*" 
              onChange={(e) => setNationalCard(e.target.files[0])} 
              className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-bold file:bg-[#C9A961] file:text-white hover:file:bg-[#B89851]" 
            />
          </div>

          <div>
            <label className="text-sm font-bold text-[#1E3A5F] block mb-2">تصویر شناسنامه (اختیاری)</label>
            <input 
              type="file" 
              accept="image/*" 
              onChange={(e) => setBirthCertificate(e.target.files[0])} 
              className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-bold file:bg-gray-200 file:text-gray-700 hover:file:bg-gray-300" 
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 bg-[#1E3A5F] text-white rounded-xl font-bold flex items-center justify-center gap-2 disabled:opacity-50 mt-2"
          >
            {loading ? <Loader2 className="animate-spin" size={18} /> : <><UploadCloud size={18}/> ارسال مدارک</>}
          </button>
        </form>
      ) : (
        <div className="p-4 bg-blue-50 text-blue-800 rounded-xl text-sm border border-blue-200 text-center">
          {me?.kyc_status === 'pending' 
            ? 'مدارک شما در حال بررسی توسط کارشناسان است. به زودی نتیجه به شما اطلاع داده می‌شود.'
            : 'حساب شما با موفقیت تایید شده است.'}
        </div>
      )}
    </div>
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
  const [editId, setEditId] = useState(null); // 👈 حافظه برای حالت ویرایش

  const provinceOk = form.province.trim().length >= 2;
  const cityOk = form.city.trim().length >= 2;
  const lineOk = form.address_line.trim().length >= 5;
  const receiverOk = form.receiver_name.trim().length >= 3;
  const phoneOk = isValidPhone(form.receiver_phone);
  const formOk = provinceOk && cityOk && lineOk && receiverOk && phoneOk;

  // 👇 این تابع تصمیم می‌گیرد آدرس جدید بسازد یا ویرایش کند
  const add = async (e) => {
    e.preventDefault();
    if (!formOk) return;
    setSaving(true);
    try {
      if (editId) {
        // اگر در حال ویرایش بود (editId مقدار داشت)
        await api.patch(`/accounts/addresses/${editId}/`, form);
      } else {
        // اگر آدرس جدید بود
        await api.post('/accounts/addresses/', form);
      }
      // بعد از اتمام، فرم را پاک میکنیم و از حالت ویرایش خارج میشویم
      setForm({ ...empty, is_default: false });
      setEditId(null); 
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
            
            <div className="flex items-start">
              {/* 👇 دکمه ویرایش */}
              <button 
                type="button" 
                onClick={() => {
                  setForm({ ...a }); 
                  setEditId(a.id);   
                }} 
                className="text-blue-400 hover:text-blue-600 shrink-0 mr-2"
              >
                <Edit2 size={16} />
              </button>
              
              {/* 👇 دکمه حذف */}
              <button type="button" onClick={() => remove(a.id)} className="text-red-400 hover:text-red-600 shrink-0">
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>

      <form onSubmit={add} className="grid sm:grid-cols-2 gap-3 p-4 bg-gray-50 rounded-2xl border border-gray-100">
        <p className="sm:col-span-2 text-sm font-bold text-[#1E3A5F] flex items-center gap-2">
          <Plus size={16} className="text-[#C9A961]" />
          {editId ? 'ویرایش آدرس' : 'آدرس جدید'} {/* 👈 عنوان فرم عوض میشه */}
        </p>

        <Field label="عنوان">
          <input className={inputBase} value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </Field>
        <Field label="استان" required>
          <input className={`${inputBase} ${borderFor(!!form.province, provinceOk)}`} value={form.province} onChange={(e) => setForm({ ...form, province: onlyPersianName(e.target.value) })} />
        </Field>
        <Field label="شهر" required>
          <input className={`${inputBase} ${borderFor(!!form.city, cityOk)}`} value={form.city} onChange={(e) => setForm({ ...form, city: onlyPersianName(e.target.value) })} />
        </Field>
        <Field label="کد پستی">
          <input dir="ltr" maxLength={10} className={inputBase} value={form.postal_code} onChange={(e) => setForm({ ...form, postal_code: onlyDigits(e.target.value).slice(0, 10) })} />
        </Field>
        <Field label="نام گیرنده" required>
          <input className={`${inputBase} ${borderFor(!!form.receiver_name, receiverOk)}`} value={form.receiver_name} onChange={(e) => setForm({ ...form, receiver_name: onlyPersianName(e.target.value) })} />
        </Field>
        <Field label="موبایل گیرنده" required>
          <input dir="ltr" maxLength={11} className={`${inputBase} ${borderFor(!!form.receiver_phone, phoneOk)}`} value={form.receiver_phone} onChange={(e) => setForm({ ...form, receiver_phone: onlyDigits(e.target.value).slice(0, 11) })} placeholder="09xxxxxxxxx" />
          <ErrorLine show={!!form.receiver_phone && !phoneOk} text="شماره باید ۱۱ رقم و با ۰۹ شروع شود" />
        </Field>
        <div className="sm:col-span-2">
          <Field label="آدرس کامل" required>
            <textarea className={`${inputBase} h-24 py-3 ${borderFor(!!form.address_line, lineOk)}`} value={form.address_line} onChange={(e) => setForm({ ...form, address_line: e.target.value })} />
          </Field>
        </div>
        <label className="flex items-center gap-2 text-sm text-gray-600 sm:col-span-2">
          <input type="checkbox" checked={form.is_default} onChange={(e) => setForm({ ...form, is_default: e.target.checked })} className="accent-[#C9A961]" />
          آدرس پیش‌فرض
        </label>
        
        <div className="sm:col-span-2 flex gap-2">
          {/* 👇 دکمه ثبت (متنش داینامیک شده) */}
          <button type="submit" disabled={saving || !formOk} className="flex-1 h-11 rounded-xl bg-[#C9A961] text-white text-sm font-bold disabled:opacity-40">
            {saving ? '...' : editId ? 'ذخیره تغییرات' : 'افزودن آدرس'}
          </button>
          
          {/* 👇 دکمه انصراف (فقط در حالت ویرایش دیده میشه) */}
          {editId && (
            <button 
              type="button" 
              onClick={() => { setForm(empty); setEditId(null); }} 
              className="px-4 h-11 rounded-xl bg-gray-200 text-gray-700 text-sm font-bold"
            >
              انصراف
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
/* -------------------- امنیت -------------------- */
function SecurityTab({ onDone }) {
  const [step, setStep] = useState('form');
  const [currentPassword, setCurrent] = useState('');
  const [new_password, setNew] = useState('');
  const [confirm_password, setConfirm] = useState('');
  const [otp, setOtp] = useState('');
  const [sending, setSending] = useState(false);
  const [changing, setChanging] = useState(false);

  const newOk =
    new_password.length >= 8 &&
    /[A-Za-z]/.test(new_password) &&
    /\d/.test(new_password);
  const matchOk = new_password && confirm_password && new_password === confirm_password;
  const currentOk = currentPassword.length >= 6;

  const handleSendOtp = async (e) => {
    e.preventDefault(); // 👈 این خط مهم‌ترین تغییر است
    if (!newOk || !matchOk || !currentOk) return;
    setSending(true);
    try {
      await api.post('/accounts/me/password/send-otp/', { current_password: currentPassword });
      setStep('otp');
      onDone('کد تایید به شماره شما ارسال شد');
    } catch (err) {
      alert(err?.response?.data?.detail || 'خطا در ارسال کد');
    } finally {
      setSending(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!otp) return;
    setChanging(true);
    try {
      const res = await api.post('/accounts/me/password/change/', {
        current_password: currentPassword,
        new_password,
        confirm_password,
        otp,
      });
      onDone(res.data.detail || 'رمز تغییر کرد');
      setStep('form');
      setCurrent('');
      setNew('');
      setConfirm('');
      setOtp('');
    } catch (err) {
      alert(err?.response?.data?.detail || 'خطا');
    } finally {
      setChanging(false);
    }
  };

  if (step === 'otp') {
    return (
      <form onSubmit={handleChangePassword} className="max-w-sm space-y-3">
        <div className="p-3 bg-blue-50 border border-blue-100 rounded-xl text-xs text-blue-700">
          کد تایید به شماره موبایل شما ارسال شد. (کد تست: 123456)
        </div>
        <Field label="کد تایید" required>
          <input
            dir="ltr"
            maxLength={6}
            className={`${inputBase} text-center font-mono text-lg tracking-widest`}
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="------"
            required
          />
        </Field>
        <button
          type="submit"
          disabled={changing || otp.length !== 6}
          className="h-11 px-5 rounded-xl bg-[#C9A961] text-white text-sm font-bold disabled:opacity-40"
        >
          {changing ? '...' : 'تغییر رمز عبور'}
        </button>
        <button
          type="button"
          onClick={() => { setStep('form'); setOtp(''); }}
          className="h-11 px-5 rounded-xl bg-gray-100 text-gray-700 text-sm font-bold"
        >
          بازگشت
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={handleSendOtp} className="max-w-sm space-y-3">
      <Field label="رمز فعلی" required>
        <input
          type="password"
          dir="ltr"
          className={inputBase}
          value={currentPassword}
          onChange={(e) => setCurrent(e.target.value)}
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
        <ErrorLine show={!!new_password && !newOk} text="حداقل ۸ کاراکتر، شامل حرف و عدد" />
      </Field>
      <Field label="تکرار رمز جدید" required>
        <input
          type="password"
          dir="ltr"
          className={`${inputBase} ${borderFor(!!confirm_password, matchOk)}`}
          value={confirm_password}
          onChange={(e) => setConfirm(e.target.value)}
          required
        />
        <ErrorLine show={!!confirm_password && !matchOk} text="رمزها یکسان نیستند" />
      </Field>
      <button
        type="submit"
        disabled={sending || !newOk || !matchOk || !currentOk}
        className="h-11 px-5 rounded-xl bg-[#1E3A5F] text-white text-sm font-bold disabled:opacity-40"
      >
        {sending ? '...' : 'ارسال کد تایید'}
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
  const [subTab, setSubTab] = useState('wallet'); // 'wallet' | 'history' | 'bank'
  const [amount, setAmount] = useState('');
  const [transactions, setTransactions] = useState([]);
  const [loadingTx, setLoadingTx] = useState(false);

  const list = me?.bank_accounts || [];
  const empty = { title: 'حساب اصلی', card_number: '', account_number: '', sheba: 'IR' };
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/accounts/wallet/')
      .then(res => setTransactions(res.data))
      .catch(err => console.log(err));
  }, []);

  const handleDeposit = async () => {
    const val = amount.replace(/,/g, '');
    if (!val || val <= 0) return;
    setLoadingTx(true);
    try {
      await api.post('/accounts/wallet/deposit/', { amount: val });
      setAmount('');
      const res = await api.get('/accounts/wallet/');
      setTransactions(res.data);
      onChange();
      alert('کیف پول با موفقیت شارژ شد');
    } catch {
      alert('خطا در شارژ کیف پول');
    } finally {
      setLoadingTx(false);
    }
  };

  const cardOk = form.card_number.length === 0 || isValidCard(form.card_number);
  const accountOk = form.account_number.length === 0 || isValidAccount(form.account_number);
  const shebaRaw = (form.sheba || '').replace(/\s/g, '').toUpperCase();
  const shebaOk = shebaRaw === 'IR' || shebaRaw === '' || isValidSheba(shebaRaw);
  const hasOne = isValidCard(form.card_number) || isValidAccount(form.account_number) || isValidSheba(shebaRaw);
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
    <div className="space-y-4">
      {/* زیر-تب‌ها */}
      <div className="flex gap-1 bg-gray-50 rounded-xl p-1">
        {[
          { id: 'wallet', label: 'کیف پول' },
          { id: 'history', label: 'تاریخچه تراکنش‌ها' },
          { id: 'bank', label: 'حساب‌ها و کارت‌ها' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`flex-1 py-2.5 rounded-lg text-xs md:text-sm font-bold transition-colors ${
              subTab === t.id
                ? 'bg-[#1E3A5F] text-white shadow-sm'
                : 'text-gray-600 hover:bg-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* زیر-تب: کیف پول */}
      {subTab === 'wallet' && (
        <div className="space-y-4">
          <div className="p-5 rounded-2xl bg-[#1E3A5F] text-white flex flex-col sm:flex-row justify-between items-center gap-4">
            <div>
              <p className="text-xs text-gray-300">موجودی کیف پول</p>
              <p className="text-2xl font-bold text-[#C9A961] mt-1" dir="ltr">
                {formatPrice(me?.wallet_balance)} <span className="text-sm font-normal text-gray-300">تومان</span>
              </p>
            </div>
            <div className="flex flex-col items-end gap-1 w-full sm:w-auto">
              <div className="flex gap-2 w-full">
                <input
                  value={amount}
                  onChange={(e) => {
                    const val = e.target.value.replace(/,/g, '');
                    if (!isNaN(val)) setAmount(formatWithCommas(val));
                  }}
                  placeholder="مبلغ شارژ"
                  className="flex-1 sm:w-40 h-11 px-3 rounded-xl text-gray-900 bg-white text-sm outline-none"
                />
                <button
                  onClick={handleDeposit}
                  disabled={loadingTx}
                  className="px-4 h-11 bg-[#C9A961] text-[#1E3A5F] font-bold rounded-xl text-sm whitespace-nowrap"
                >
                  {loadingTx ? '...' : 'شارژ'}
                </button>
              </div>
              {amount && (
                <p className="text-[10px] text-[#C9A961] w-full text-left pr-1">
                  {numberToWords(amount.replace(/,/g, ''))} تومان
                </p>
              )}
            </div>
          </div>
          <p className="text-[11px] text-gray-400 text-center">
            💡 شارژ کیف پول فعلاً به صورت تستی است (بدون درگاه). بعد از اتصال به درگاه، پرداخت واقعی انجام می‌شود.
          </p>
        </div>
      )}

      {/* زیر-تب: تاریخچه */}
      {subTab === 'history' && (
        <div className="space-y-2 max-h-[400px] overflow-y-auto custom-scrollbar pr-1">
          {transactions.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-8">تراکنشی ندارید.</p>
          ) : (
            transactions.map((tx) => (
              <div key={tx.id} className="flex justify-between items-center p-3 rounded-xl border border-gray-100 bg-gray-50">
                <div>
                  <p className="text-sm font-bold text-[#1E3A5F]">{tx.type}</p>
                  <p className="text-xs text-gray-500">{tx.description} - {tx.date}</p>
                </div>
                <p className={`text-sm font-bold ${tx.type === 'شارژ کیف پول' ? 'text-green-600' : 'text-red-600'}`} dir="ltr">
                  {tx.type === 'شارژ کیف پول' ? '+' : '-'} {formatPrice(tx.amount)}
                </p>
              </div>
            ))
          )}
        </div>
      )}

      {/* زیر-تب: حساب‌ها */}
      {subTab === 'bank' && (
        <div className="space-y-4">
          <div className="space-y-2">
            {list.length === 0 && (
              <p className="text-sm text-gray-400">هنوز حسابی ثبت نشده است.</p>
            )}
            {list.map((b) => (
              <div key={b.id} className="p-4 rounded-2xl border border-gray-100 flex justify-between gap-3">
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
                    <p className="text-xs text-gray-500" dir="ltr">کارت: {maskCard(b.card_number)}</p>
                  )}
                  {b.account_number && (
                    <p className="text-xs text-gray-500" dir="ltr">حساب: {b.account_number}</p>
                  )}
                  {b.sheba && (
                    <p className="text-xs text-gray-500" dir="ltr">شبا: {b.sheba}</p>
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

          <form onSubmit={add} className="grid sm:grid-cols-2 gap-3 p-4 bg-gray-50 rounded-2xl border border-gray-100">
            <p className="sm:col-span-2 text-sm font-bold text-[#1E3A5F] flex items-center gap-2">
              <Plus size={16} className="text-[#C9A961]" /> افزودن کارت / حساب / شبا
            </p>
            <Field label="عنوان">
              <input className={inputBase} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="مثلاً کارت ملت" />
            </Field>
            <Field label="شماره کارت (۱۶ رقم)">
              <input dir="ltr" maxLength={16} className={`${inputBase} ${borderFor(!!form.card_number, cardOk)}`} value={form.card_number} onChange={(e) => setForm({ ...form, card_number: onlyDigits(e.target.value).slice(0, 16) })} placeholder="6037..." />
              <ErrorLine show={!!form.card_number && !cardOk} text={form.card_number.length < 16 ? `${16 - form.card_number.length} رقم دیگر` : 'شماره کارت نامعتبر'} />
            </Field>
            <Field label="شماره حساب">
              <input dir="ltr" maxLength={30} className={`${inputBase} ${borderFor(!!form.account_number, accountOk)}`} value={form.account_number} onChange={(e) => setForm({ ...form, account_number: onlyDigits(e.target.value).slice(0, 30) })} placeholder="فقط رقم" />
              <ErrorLine show={!!form.account_number && !accountOk} text="حداقل ۸ رقم" />
            </Field>
            <Field label="شماره شبا">
              <input dir="ltr" maxLength={26} className={`${inputBase} ${borderFor(shebaRaw.length > 2, shebaOk)}`} value={form.sheba} onChange={(e) => {
                let v = e.target.value.toUpperCase().replace(/[^IR0-9]/gi, '');
                if (!v.startsWith('IR')) v = 'IR' + onlyDigits(v);
                setForm({ ...form, sheba: v.slice(0, 26) });
              }} placeholder="IRxxxxxxxxxxxxxxxxxxxxxxxx" />
              <ErrorLine show={shebaRaw.length > 2 && !shebaOk} text={`شبا باید IR + ۲۴ رقم باشد`} />
            </Field>
            <button type="submit" disabled={saving || !formOk} className="h-11 rounded-xl bg-[#C9A961] text-white text-sm font-bold sm:col-span-2 disabled:opacity-40">
              {saving ? '...' : 'ثبت حساب بانکی'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}