import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Gift, Copy, CheckCircle2, Send, Inbox, ShoppingBag, Share2, Eye } from 'lucide-react';
import { m, AnimatePresence } from 'framer-motion';
import api from '../../services/api';
import { formatWithCommas } from '../../utils/format';
import { GIFT_THEMES, getTheme } from '../../utils/giftThemes';

const formatPrice = (num) => {
  if (!num || isNaN(num)) return '۰';
  return Math.round(Number(num)).toLocaleString('fa-IR');
};

const TABS = [
  { id: 'buy', label: 'خرید کارت', icon: ShoppingBag },
  { id: 'purchased', label: 'کارت‌های من', icon: Send },
  { id: 'received', label: 'هدایای دریافتی', icon: Inbox },
];

export default function GiftCard() {
  const [tab, setTab] = useState('buy');
  const [purchased, setPurchased] = useState([]);
  const [received, setReceived] = useState([]);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState('');

  // فرم خرید
  const [theme, setTheme] = useState('general');
  const [amount, setAmount] = useState('');
  const [message, setMessage] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [walletBalance, setWalletBalance] = useState(0);
  const [showDeposit, setShowDeposit] = useState(false);
  const [depositAmount, setDepositAmount] = useState('');
  const [depositing, setDepositing] = useState(false);

  // 👇 جدید: کد هدیه
  const [giftCode, setGiftCode] = useState('');
  const [claimingCode, setClaimingCode] = useState(false);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const fetchAll = async () => {
    try {
      const [pRes, rRes, meRes] = await Promise.all([
        api.get('/finance/gift-cards/purchased/'),
        api.get('/finance/gift-cards/received/'),
        api.get('/accounts/me/'),
      ]);
      setPurchased(pRes.data);
      setReceived(rRes.data);
      setWalletBalance(meRes.data.wallet_balance);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const handleBuy = async (e) => {
    e.preventDefault();
    const val = amount.replace(/,/g, '');
    if (!val || val < 100000) return showToast('حداقل مبلغ ۱۰۰,۰۰۰ تومان است');
    setSubmitting(true);
    try {
      const res = await api.post('/finance/gift-cards/buy/', {
        amount: val,
        theme,
        message,
        recipient_phone: recipientPhone,
        recipient_name: recipientName,
      });
      showToast(`کارت هدیه با کد ${res.data.code} ساخته شد`);
      setAmount('');
      setMessage('');
      setRecipientPhone('');
      setRecipientName('');
      await fetchAll();
      setTab('purchased');
    } catch (err) {
      showToast(err.response?.data?.detail || 'خطا در خرید');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeposit = async () => {
    const val = depositAmount.replace(/,/g, '');
    if (!val || val < 10000) return showToast('حداقل مبلغ ۱۰,۰۰۰ تومان است');
    setDepositing(true);
    try {
      await api.post('/accounts/wallet/deposit/', { amount: val });
      setDepositAmount('');
      setShowDeposit(false);
      showToast('کیف پول شارژ شد');
      await fetchAll();
    } catch (err) {
      showToast(err.response?.data?.detail || 'خطا در شارژ');
    } finally {
      setDepositing(false);
    }
  };

  // 👇 جدید: دریافت هدیه با کد
  const handleClaimByCode = async () => {
    if (giftCode.length !== 12) return;
    setClaimingCode(true);
    try {
      await api.post(`/finance/gift-cards/${giftCode}/claim/`);
      showToast('کارت به هدایای شما اضافه شد 🎉');
      setGiftCode('');
      await fetchAll();
    } catch (err) {
      showToast(err.response?.data?.detail || 'کد نامعتبر یا قبلاً دریافت شده');
    } finally {
      setClaimingCode(false);
    }
  };

  const handleCopy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast('کپی شد');
    } catch {}
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-xl font-bold text-[#1E3A5F] flex items-center gap-2">
          <Gift size={22} className="text-[#C9A961]" /> کارت هدیه
        </h1>
        <p className="text-xs text-gray-500 mt-1">کارت هدیه‌ای خاص برای عزیزانتان بسازید</p>
      </div>

      <AnimatePresence>
        {toast && (
          <m.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="p-3 bg-green-50 border border-green-200 text-green-700 rounded-xl text-sm flex items-center gap-2"
          >
            <CheckCircle2 size={16} /> {toast}
          </m.div>
        )}
      </AnimatePresence>

      {/* کارت کیف پول */}
      <div className="bg-gradient-to-br from-[#1E3A5F] to-[#2A4D7A] text-white p-5 rounded-3xl shadow-lg flex justify-between items-center">
        <div>
          <p className="text-xs text-gray-300">موجودی کیف پول</p>
          <p className="text-2xl font-bold text-[#C9A961] mt-1" dir="ltr">
            {formatPrice(walletBalance)} <span className="text-sm font-normal text-gray-300">تومان</span>
          </p>
        </div>
        <button
          onClick={() => setShowDeposit(true)}
          className="px-4 py-2.5 bg-[#C9A961] text-[#1E3A5F] rounded-xl text-sm font-bold hover:bg-[#E5C158]"
        >
          + افزایش موجودی
        </button>
      </div>

      {/* کشوی افزایش موجودی */}
      <AnimatePresence>
        {showDeposit && (
          <m.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="bg-white border border-gray-200 rounded-2xl p-4 space-y-3">
              <p className="text-sm font-bold text-[#1E3A5F]">افزایش موجودی کیف پول</p>
              <input
                value={depositAmount}
                onChange={(e) => setDepositAmount(formatWithCommas(e.target.value.replace(/,/g, '')))}
                placeholder="مبلغ به تومان"
                className="w-full h-11 px-4 rounded-xl border border-gray-200 text-sm outline-none focus:border-[#C9A961] !text-gray-900 bg-white"
              />
              <div className="flex gap-2">
                <button
                  onClick={handleDeposit}
                  disabled={depositing}
                  className="flex-1 h-11 bg-[#C9A961] text-white rounded-xl font-bold disabled:opacity-50"
                >
                  {depositing ? '...' : 'شارژ کیف پول'}
                </button>
                <button
                  onClick={() => setShowDeposit(false)}
                  className="px-4 h-11 bg-gray-100 text-gray-700 rounded-xl font-bold"
                >
                  انصراف
                </button>
              </div>
            </div>
          </m.div>
        )}
      </AnimatePresence>

      {/* تب‌ها */}
      <div className="flex gap-1 bg-white rounded-2xl p-1 border border-gray-200">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`relative flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold transition-colors overflow-hidden ${
              tab === id ? 'text-white' : 'text-gray-500 hover:bg-gray-50'
            }`}
          >
            {tab === id && (
              <m.div layoutId="gc-tab-bg" className="absolute inset-0 bg-[#1E3A5F] rounded-xl" />
            )}
            <span className="relative z-10 flex items-center gap-2">
              <Icon size={16} /> {label}
            </span>
          </button>
        ))}
      </div>

      {/* تب خرید */}
      {tab === 'buy' && (
        <form onSubmit={handleBuy} className="space-y-5">
          <div className="bg-white rounded-3xl border border-gray-200 p-5">
            <h3 className="font-bold text-[#1E3A5F] mb-4 text-sm">طرح کارت را انتخاب کنید</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {GIFT_THEMES.map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTheme(t.id)}
                    className={`relative p-3 rounded-2xl border-2 transition-all ${
                      theme === t.id ? 'border-[#C9A961] scale-105 shadow-lg' : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className={`w-full aspect-[4/3] rounded-xl bg-gradient-to-br ${t.gradient} flex items-center justify-center mb-2 relative overflow-hidden`}>
                      <div className="absolute -top-6 -right-6 w-20 h-20 rounded-full bg-white/10 blur-xl" />
                      <Icon size={38} className={t.accent} strokeWidth={1.5} />
                    </div>
                    <p className="text-xs font-bold text-[#1E3A5F]">{t.name}</p>
                    {theme === t.id && (
                      <div className="absolute top-1 right-1 w-5 h-5 bg-[#C9A961] rounded-full flex items-center justify-center">
                        <CheckCircle2 size={12} className="text-white" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-gray-200 p-5">
            <h3 className="font-bold text-[#1E3A5F] mb-4 text-sm">پیش‌نمایش کارت</h3>
            <GiftCardVisual
              theme={getTheme(theme)}
              amount={amount}
              message={message}
              recipientName={recipientName}
            />
          </div>

          <div className="bg-white rounded-3xl border border-gray-200 p-5 space-y-4">
            <div>
              <label className="text-sm font-bold text-[#1E3A5F] mb-2 block">مبلغ (تومان)</label>
              <input
                value={amount}
                onChange={(e) => setAmount(formatWithCommas(e.target.value.replace(/,/g, '')))}
                placeholder="حداقل ۱۰۰,۰۰۰ تومان"
                className="w-full h-12 px-4 rounded-xl border border-gray-200 text-lg outline-none focus:border-[#C9A961] !text-gray-900 bg-white"
              />
            </div>

            <div>
              <label className="text-sm font-bold text-[#1E3A5F] mb-2 block">پیام هدیه (اختیاری)</label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={3}
                maxLength={500}
                placeholder="مثلاً: تولدت مبارک عزیزم! امیدوارم این هدیه کوچیک لبخند به لبت بیاره 🎂"
                className="w-full p-4 rounded-xl border border-gray-200 text-sm outline-none focus:border-[#C9A961] resize-none !text-gray-900 bg-white"
              />
              <p className="text-[10px] text-gray-400 mt-1">{message.length}/۵۰۰</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-bold text-[#1E3A5F] mb-2 block">نام گیرنده (اختیاری)</label>
                <input
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="مثلاً سارا"
                  className="w-full h-11 px-4 rounded-xl border border-gray-200 text-sm outline-none focus:border-[#C9A961] !text-gray-900 bg-white"
                />
              </div>
              <div>
                <label className="text-sm font-bold text-[#1E3A5F] mb-2 block">موبایل گیرنده (اختیاری)</label>
                <input
                  value={recipientPhone}
                  onChange={(e) => setRecipientPhone(e.target.value.replace(/\D/g, '').slice(0, 11))}
                  placeholder="09xxxxxxxxx"
                  className="w-full h-11 px-4 rounded-xl border border-gray-200 text-sm outline-none focus:border-[#C9A961] !text-gray-900 bg-white"
                  dir="ltr"
                />
              </div>
            </div>
            <p className="text-[11px] text-gray-500 bg-blue-50 p-3 rounded-lg border border-blue-100">
              💡 اگر شماره موبایل گیرنده را وارد کنید، کارت به‌طور خودکار در پنل او نمایش داده می‌شود. در غیر این صورت، لینک کارت را برایش بفرستید.
            </p>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-12 bg-[#C9A961] text-white rounded-xl font-bold hover:bg-[#B89851] transition-colors disabled:opacity-50"
          >
            {submitting ? 'در حال خرید...' : `خرید کارت هدیه ${amount ? `(${amount} تومان)` : ''}`}
          </button>
        </form>
      )}

      {/* تب خریداری‌شده */}
      {tab === 'purchased' && (
        <div className="space-y-3">
          {purchased.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-3xl border border-gray-200">
              <Send size={48} className="mx-auto text-gray-200 mb-4" />
              <p className="text-sm text-gray-500">هنوز کارت هدیه‌ای نخریده‌اید</p>
            </div>
          ) : (
            purchased.map((c) => (
              <GiftCardRow key={c.id} card={c} mode="buyer" onCopy={handleCopy} />
            ))
          )}
        </div>
      )}

      {/* تب دریافت‌شده */}
      {tab === 'received' && (
        <div className="space-y-4">
          {/* فرم ورود کد */}
          <div className="bg-white rounded-3xl border border-gray-200 p-5">
            <h3 className="font-bold text-[#1E3A5F] mb-3 text-sm">کد هدیه دارید؟</h3>
            <p className="text-xs text-gray-500 mb-3">
              کد ۱۲ رقمی کارت هدیه را وارد کنید تا به هدایای شما اضافه شود
            </p>
            <div className="flex gap-2">
              <input
                value={giftCode}
                onChange={(e) => setGiftCode(e.target.value.replace(/\D/g, '').slice(0, 12))}
                placeholder="مثلاً 123456789012"
                className="flex-1 h-12 px-4 rounded-xl border border-gray-200 text-sm outline-none focus:border-[#C9A961] !text-gray-900 bg-white font-mono tracking-widest"
                dir="ltr"
                maxLength={12}
              />
              <button
                onClick={handleClaimByCode}
                disabled={giftCode.length !== 12 || claimingCode}
                className="px-6 h-12 bg-[#C9A961] text-white rounded-xl text-sm font-bold hover:bg-[#B89851] disabled:opacity-50"
              >
                {claimingCode ? '...' : 'دریافت هدیه'}
              </button>
            </div>
          </div>

          {/* لیست کارت‌های دریافت‌شده */}
          <div className="space-y-3">
            {received.length === 0 ? (
              <div className="text-center py-16 bg-white rounded-3xl border border-gray-200">
                <Inbox size={48} className="mx-auto text-gray-200 mb-4" />
                <p className="text-sm text-gray-500">هنوز هدیه‌ای دریافت نکرده‌اید</p>
              </div>
            ) : (
              received.map((c) => (
                <GiftCardRow
                  key={c.id}
                  card={c}
                  mode="receiver"
                  onCopy={handleCopy}
                  onUpdate={fetchAll}
                />
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function GiftCardVisual({ theme, amount, message, recipientName }) {
  const Icon = theme.icon;
  const titleColor = theme.darkText ? 'text-[#5A431F]' : 'text-white';
  const subColor = theme.darkText ? 'text-[#7A5B2A]' : 'text-white/80';

  return (
    <div
      className={`relative w-full aspect-[16/9] rounded-2xl bg-gradient-to-br ${theme.gradient} p-6 flex flex-col justify-between overflow-hidden shadow-lg`}
    >
      <div className="absolute -top-8 -right-8 w-32 h-32 rounded-full bg-white/10 blur-2xl" />
      <div className="absolute -bottom-8 -left-8 w-24 h-24 rounded-full bg-white/10 blur-2xl" />

      <div className="relative flex justify-between items-start">
        <div
          className={`w-14 h-14 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center ${theme.accent}`}
        >
          <Icon size={30} strokeWidth={1.5} />
        </div>
        <p className="text-xs font-bold text-white/80 bg-black/20 backdrop-blur px-2 py-1 rounded-lg">
          کارت هدیه
        </p>
      </div>

      <div className="relative">
        {recipientName && (
          <p className={`text-sm mb-1 ${subColor}`}>برای {recipientName}</p>
        )}
        <p className={`text-3xl font-bold mb-1 ${titleColor}`} dir="ltr">
          {amount || '۰'} <span className="text-base font-normal">تومان</span>
        </p>
        {message && (
          <p className={`text-xs line-clamp-2 mt-2 ${subColor}`}>{message}</p>
        )}
      </div>

      <div className="relative flex items-center justify-between">
        <span className={`text-[10px] font-bold ${subColor}`}>{theme.name}</span>
      </div>
    </div>
  );
}

function GiftCardRow({ card, mode, onCopy, onUpdate }) {
  const theme = getTheme(card.theme);
  const Icon = theme.icon;
  const [redeeming, setRedeeming] = useState(false);
  const isUsed = card.status === 'used';

  const handleRedeem = async () => {
    if (!confirm('مبلغ کارت به کیف پول شما اضافه شود؟')) return;
    setRedeeming(true);
    try {
      await api.post(`/finance/gift-cards/${card.code}/redeem/`);
      onUpdate?.();
    } catch (e) {
      alert(e.response?.data?.detail || 'خطا');
    } finally {
      setRedeeming(false);
    }
  };

  const link = `${window.location.origin}/gift/${card.code}`;

  return (
    <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
      <div className="flex flex-col sm:flex-row">
        <div
          className={`sm:w-48 aspect-[16/9] sm:aspect-auto bg-gradient-to-br ${theme.gradient} flex items-center justify-center relative overflow-hidden`}
        >
          <div className="absolute inset-0 bg-white/5 backdrop-blur-[1px]" />
          <Icon size={48} className={`relative ${theme.accent}`} strokeWidth={1.5} />

          {isUsed && (
            <div className="absolute inset-0 bg-black/40 flex items-center justify-center z-10">
              <span className="border-4 border-white/90 text-white font-bold text-lg px-4 py-1 rounded-lg rotate-[-12deg]">
                استفاده شده
              </span>
            </div>
          )}
        </div>

        <div className="flex-1 p-4">
          <div className="flex justify-between items-start mb-2">
            <div>
              <p className="text-xs text-gray-500">{theme.name}</p>
              <p className="font-bold text-[#1E3A5F] text-lg" dir="ltr">
                {formatPrice(card.amount)}{' '}
                <span className="text-xs font-normal">تومان</span>
              </p>
            </div>
            <span
              className={`text-[10px] px-2 py-0.5 rounded-md font-bold ${
                isUsed ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'
              }`}
            >
              {isUsed ? 'استفاده شده' : 'فعال'}
            </span>
          </div>

          {card.message && (
            <p className="text-xs text-gray-600 mb-2 line-clamp-2">{card.message}</p>
          )}

          <div className="flex items-center gap-2 text-[10px] text-gray-400 mb-3">
            <span>
              کد: <span className="font-mono text-gray-700">{card.code}</span>
            </span>
            <button
              onClick={() => onCopy(card.code)}
              className="hover:text-[#1E3A5F]"
            >
              <Copy size={12} />
            </button>
          </div>

          {mode === 'buyer' && (
            <div className="w-full mb-3">
              <p className="text-[10px] text-gray-400 mb-1">
                لینک هدیه (برای ارسال به گیرنده):
              </p>
              <div className="flex gap-2 items-center bg-gray-50 border border-gray-200 rounded-lg p-2">
                <input
                  readOnly
                  value={link}
                  className="flex-1 text-[10px] text-gray-600 bg-transparent outline-none"
                  dir="ltr"
                />
                <button
                  onClick={() => onCopy(link)}
                  className="flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-700 rounded text-[10px] font-bold hover:bg-blue-200 transition-colors"
                >
                  <Copy size={12} /> کپی
                </button>
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-2 mt-2">
            <Link
              to={`/gift/${card.code}`}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 text-gray-700 rounded-lg text-xs font-bold hover:bg-gray-200"
            >
              <Eye size={14} /> مشاهده
            </Link>

            {mode === 'receiver' && !isUsed && (
              <button
                onClick={handleRedeem}
                disabled={redeeming}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#C9A961] text-white rounded-lg text-xs font-bold hover:bg-[#B89851] disabled:opacity-50"
              >
                <ShoppingBag size={14} /> {redeeming ? '...' : 'افزودن به کیف پول'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}