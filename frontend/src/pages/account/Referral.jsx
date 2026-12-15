import { useState } from 'react';
import { Gift, Copy, CheckCircle2, Users, TreePine, Loader2, Link as LinkIcon } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../services/api';

export default function Referral() {
  const { user, setUser } = useAuth();
  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState(null);
  const [refCode, setRefCode] = useState('');
  const [applying, setApplying] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  const code = user?.referral_code;
  const link = code ? `${window.location.origin}/register?ref=${code}` : '';
  const hasBeenReferred = Boolean(user?.referred_by);

  const copy = async (text, type) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(type);
      setTimeout(() => setCopied(null), 2000);
    } catch {}
  };

  const handleGenerate = async () => {
    setGenerating(true);
    setMessage({ type: '', text: '' });
    try {
      const res = await api.post('/accounts/referral/generate/');
      setUser?.({ ...user, referral_code: res.data.code });
    } catch (err) {
      setMessage({ type: 'error', text: 'خطا در ساخت کد دعوت' });
    } finally {
      setGenerating(false);
    }
  };

  const handleApplyCode = async () => {
    if (!refCode.trim()) return;
    setApplying(true);
    setMessage({ type: '', text: '' });
    try {
      const res = await api.post('/accounts/referral/apply/', { code: refCode.trim().toUpperCase() });
      setMessage({ type: 'success', text: res.data.detail });
      setRefCode('');
      const meRes = await api.get('/accounts/me/');
      setUser?.(meRes.data);
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.detail || 'خطا در ثبت کد' });
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* هدر */}
      <div>
        <h1 className="text-xl font-bold text-[#1E3A5F] flex items-center gap-2">
          <Gift size={22} className="text-[#C9A961]" />
          دعوت از دوستان
        </h1>
        <p className="text-xs text-gray-500 mt-1">کد یا لینک خود را با دوستانتان به اشتراک بگذارید</p>
      </div>

      {/* پیام */}
      {message.text && (
        <div className={`p-3 rounded-xl text-sm flex items-center gap-2 ${
          message.type === 'success'
            ? 'bg-green-50 border border-green-200 text-green-700'
            : 'bg-red-50 border border-red-200 text-red-700'
        }`}>
          {message.type === 'success' && <CheckCircle2 size={16} />}
          {message.text}
        </div>
      )}

      {/* 👇 ورود کد معرف — فقط اگر کاربر قبلاً دعوت نشده باشه */}
      {!hasBeenReferred && (
        <div className="bg-white rounded-3xl border border-gray-200 p-6">
          <div className="flex items-center gap-2 mb-3">
            <LinkIcon size={18} className="text-[#C9A961]" />
            <h3 className="font-bold text-[#1E3A5F]">کد معرف دارید؟</h3>
          </div>
          <p className="text-xs text-gray-500 mb-4">
            اگر کسی شما را به سایت دعوت کرده، کد معرف او را اینجا وارد کنید تا تخفیف شما فعال شود.
          </p>
          <div className="flex gap-2">
            <input
              value={refCode}
              onChange={(e) => setRefCode(e.target.value.toUpperCase())}
              placeholder="مثلاً GOLD7X2K9M"
              className="flex-1 h-12 px-4 rounded-xl border border-gray-200 text-sm outline-none focus:border-[#C9A961] !text-gray-900 bg-white font-mono"
              dir="ltr"
            />
            <button
              onClick={handleApplyCode}
              disabled={applying || !refCode.trim()}
              className="px-6 h-12 bg-[#1E3A5F] text-white rounded-xl text-sm font-bold hover:bg-[#152A45] disabled:opacity-50"
            >
              {applying ? '...' : 'ثبت کد'}
            </button>
          </div>
        </div>
      )}

      {/* اگر کاربر دعوت شده */}
      {hasBeenReferred && (
        <div className="bg-green-50 rounded-2xl border border-green-200 p-4 flex items-center gap-3">
          <CheckCircle2 size={20} className="text-green-600" />
          <p className="text-sm text-green-700">
            شما توسط یکی از دوستانتان به سایت دعوت شده‌اید. 🎉
          </p>
        </div>
      )}

      {/* کد دعوت خود کاربر */}
      {!code ? (
        <div className="bg-white rounded-3xl border border-gray-200 p-8 text-center">
          <div className="w-20 h-20 mx-auto bg-[#C9A961]/10 rounded-full flex items-center justify-center mb-4">
            <Gift size={40} className="text-[#C9A961]" />
          </div>
          <h3 className="text-lg font-bold text-[#1E3A5F] mb-2">هنوز کد دعوت نساخته‌اید</h3>
          <p className="text-sm text-gray-500 mb-6 max-w-sm mx-auto">
            با یک کلیک کد اختصاصی خود را بسازید و دوستانتان را دعوت کنید
          </p>
          <button
            onClick={handleGenerate}
            disabled={generating}
            className="inline-flex items-center gap-2 px-6 h-12 bg-[#C9A961] text-white rounded-xl font-bold hover:bg-[#B89851] transition-colors disabled:opacity-50"
          >
            {generating ? <Loader2 className="animate-spin" size={18}/> : <Gift size={18}/>}
            {generating ? 'در حال ساخت...' : 'ساخت کد دعوت'}
          </button>
        </div>
      ) : (
        <>
          <div className="bg-white rounded-3xl border border-gray-200 p-6 space-y-4">
            <div>
              <p className="text-xs text-gray-500 mb-2">کد دعوت شما</p>
              <div className="flex gap-2">
                <div className="flex-1 h-12 px-4 rounded-xl bg-gray-50 border border-gray-200 flex items-center justify-center font-mono font-bold text-lg text-[#1E3A5F]" dir="ltr">
                  {code}
                </div>
                <button
                  onClick={() => copy(code, 'code')}
                  className="w-12 h-12 rounded-xl bg-[#1E3A5F] text-white flex items-center justify-center hover:bg-[#152A45]"
                >
                  {copied === 'code' ? <CheckCircle2 size={18}/> : <Copy size={18}/>}
                </button>
              </div>
            </div>

            <div>
              <p className="text-xs text-gray-500 mb-2">لینک دعوت</p>
              <div className="flex gap-2">
                <input
                  readOnly
                  value={link}
                  className="flex-1 h-12 px-4 rounded-xl bg-gray-50 border border-gray-200 text-xs !text-gray-700"
                  dir="ltr"
                />
                <button
                  onClick={() => copy(link, 'link')}
                  className="w-12 h-12 rounded-xl bg-[#C9A961] text-white flex items-center justify-center hover:bg-[#B89851]"
                >
                  {copied === 'link' ? <CheckCircle2 size={18}/> : <Copy size={18}/>}
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl border border-gray-200 p-5">
              <Users size={24} className="text-[#C9A961] mb-2" />
              <p className="text-xs text-gray-500">دعوت‌شده‌های مستقیم</p>
              <p className="text-2xl font-bold text-[#1E3A5F] mt-1">
                {(user?.referrals_count || 0).toLocaleString('fa-IR')}
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-gray-200 p-5">
              <TreePine size={24} className="text-[#C9A961] mb-2" />
              <p className="text-xs text-gray-500">کل شبکه</p>
              <p className="text-2xl font-bold text-[#1E3A5F] mt-1">—</p>
            </div>
          </div>

          <div className="p-4 bg-blue-50 rounded-xl border border-blue-100 text-sm text-blue-800">
            🚧 سیستم پاداش رفرال به زودی فعال می‌شود.
          </div>
        </>
      )}
    </div>
  );
}