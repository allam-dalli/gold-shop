import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { LazyMotion, domAnimation, m } from 'framer-motion';
import { Gift, Sparkles, User as UserIcon, LogIn, CheckCircle2 } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { getTheme } from '../utils/giftThemes';

const formatPrice = (num) => {
  if (!num || isNaN(num)) return '۰';
  return Math.round(Number(num)).toLocaleString('fa-IR');
};

function Balloon({ color, left, delay, duration }) {
  return (
    <m.div
      className="absolute pointer-events-none"
      style={{ left: `${left}%` }}
      initial={{ y: '110vh', opacity: 0 }}
      animate={{ y: '-25vh', opacity: [0, 1, 1, 0] }}
      transition={{ duration, delay, repeat: Infinity, ease: 'easeOut' }}
    >
      <div
        className="w-12 h-16 rounded-[50%] relative"
        style={{ backgroundColor: color, boxShadow: 'inset -6px -6px 12px rgba(0,0,0,0.15)' }}
      >
        <div className="absolute bottom-[-18px] left-1/2 -translate-x-1/2 w-0.5 h-5 bg-white/50" />
      </div>
    </m.div>
  );
}

function Confetti({ left, delay, color }) {
  return (
    <m.div
      className="absolute w-2 h-2 rounded-sm pointer-events-none"
      style={{ left: `${left}%`, backgroundColor: color }}
      initial={{ y: '-10vh', rotate: 0, opacity: 0 }}
      animate={{ y: '110vh', rotate: 360, opacity: [0, 1, 1, 0] }}
      transition={{ duration: 4 + Math.random() * 3, delay, repeat: Infinity, ease: 'linear' }}
    />
  );
}

export default function GiftCardView() {
  const { code } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [card, setCard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [claiming, setClaiming] = useState(false);
  const [claimed, setClaimed] = useState(false);

  useEffect(() => {
    const fetchCard = async () => {
      try {
        const res = await api.get(`/finance/gift-cards/${code}/`);
        setCard(res.data);
      } catch (e) {
        setError('کارت هدیه پیدا نشد یا حذف شده');
      } finally {
        setLoading(false);
      }
    };
    fetchCard();
  }, [code]);

  const handleClaim = async () => {
    if (!user) {
      navigate(`/login?redirect=/gift/${code}`);
      return;
    }
    setClaiming(true);
    try {
      await api.post(`/finance/gift-cards/${code}/claim/`);
      setClaimed(true);
      setTimeout(() => navigate('/account/gift-cards'), 2000);
    } catch (e) {
      alert(e.response?.data?.detail || 'خطا');
    } finally {
      setClaiming(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-[#C9A961]">
        در حال باز کردن هدیه...
      </div>
    );
  }

  if (error || !card) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <Gift size={56} className="mx-auto text-gray-300 mb-4" />
          <h1 className="text-xl font-bold text-[#1E3A5F] mb-2">کارت پیدا نشد</h1>
          <p className="text-sm text-gray-500 mb-6">{error}</p>
          <Link to="/" className="px-6 py-3 bg-[#1E3A5F] text-white rounded-xl font-bold">
            بازگشت به سایت
          </Link>
        </div>
      </div>
    );
  }

  const theme = getTheme(card.theme);
  const Icon = theme.icon;
  const isUsed = card.status === 'used';

  return (
    // 👇 مهم‌ترین تغییر: LazyMotion درون خود کامپوننت
    <LazyMotion features={domAnimation}>
      <div
        className={`min-h-screen relative overflow-hidden bg-gradient-to-br ${theme.gradient} flex items-center justify-center p-6`}
      >
        {/* بادکنک‌ها */}
        {[...Array(8)].map((_, i) => (
          <Balloon
            key={i}
            color={theme.balloons[i % theme.balloons.length]}
            left={6 + i * 11}
            delay={i * 0.6}
            duration={9 + Math.random() * 4}
          />
        ))}

        {/* کانفتی */}
        {[...Array(14)].map((_, i) => (
          <Confetti
            key={`c-${i}`}
            left={Math.random() * 100}
            delay={Math.random() * 3}
            color={theme.balloons[i % theme.balloons.length]}
          />
        ))}

        {/* کارت */}
        <m.div
          initial={{ scale: 0.6, opacity: 0, rotateY: 180 }}
          animate={{ scale: 1, opacity: 1, rotateY: 0 }}
          transition={{ type: 'spring', stiffness: 100, damping: 20, delay: 0.2 }}
          className="relative z-10 w-full max-w-md"
        >
          <div className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl p-8 text-center relative overflow-hidden">
            <div className="absolute -top-16 -right-16 w-40 h-40 rounded-full bg-[#C9A961]/20 blur-2xl" />
            <div className="absolute -bottom-16 -left-16 w-40 h-40 rounded-full bg-[#C9A961]/20 blur-2xl" />

            {isUsed && (
              <div className="absolute inset-0 z-20 bg-white/60 flex items-center justify-center">
                <span className="border-4 border-red-500 text-red-500 font-bold text-2xl px-6 py-2 rounded-xl rotate-[-12deg]">
                  استفاده شده
                </span>
              </div>
            )}

            <m.div
              initial={{ scale: 0 }}
              animate={{ scale: [0, 1.25, 1] }}
              transition={{ delay: 0.5, duration: 0.6 }}
              className={`relative w-20 h-20 mx-auto rounded-2xl bg-gradient-to-br ${theme.gradient} flex items-center justify-center mb-4 shadow-lg`}
            >
              <Icon size={42} className={theme.accent} strokeWidth={1.5} />
            </m.div>

            <m.p
              initial={{ y: 10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.7 }}
              className="text-xs font-bold text-[#C9A961] mb-2 flex items-center justify-center gap-1"
            >
              <Sparkles size={12} /> کارت هدیه <Sparkles size={12} />
            </m.p>

            {card.recipient_name && (
              <p className="text-sm text-gray-600 mb-2">
                برای <span className="font-bold text-[#1E3A5F]">{card.recipient_name}</span>
              </p>
            )}

            <m.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.9 }}
              className="my-4 py-4 border-y border-dashed border-gray-300"
            >
              <p className="text-4xl font-bold text-[#1E3A5F]" dir="ltr">
                {formatPrice(card.amount)}
              </p>
              <p className="text-xs text-gray-500 mt-1">تومان</p>
            </m.div>

            {card.message && (
              <m.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 1.1 }}
                className="bg-amber-50 border border-amber-200 rounded-2xl p-4 mb-4"
              >
                <p className="text-sm text-gray-700 leading-relaxed italic">
                  "{card.message}"
                </p>
              </m.div>
            )}

            <m.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.3 }}
              className="flex items-center justify-center gap-2 text-xs text-gray-500 mb-6"
            >
              <UserIcon size={14} />
              <span>
                از طرف <span className="font-bold text-[#1E3A5F]">{card.buyer_name}</span>
              </span>
            </m.div>

            <p className="font-mono text-2xl font-bold text-[#1E3A5F] tracking-widest mb-6">
              {card.code}
            </p>

            {isUsed ? (
              <div className="py-3 bg-gray-100 text-gray-600 rounded-xl text-sm font-bold">
                این کارت قبلاً استفاده شده
              </div>
            ) : card.is_claimed ? (
              <div className="py-3 bg-green-50 text-green-700 rounded-xl text-sm font-bold flex items-center justify-center gap-2">
                <CheckCircle2 size={16} /> این کارت دریافت شده است
              </div>
            ) : claimed ? (
              <div className="py-3 bg-green-50 text-green-700 rounded-xl text-sm font-bold">
                🎉 کارت به حساب شما اضافه شد
              </div>
            ) : (
              <button
                onClick={handleClaim}
                disabled={claiming}
                className="w-full h-12 bg-[#C9A961] text-white rounded-xl font-bold hover:bg-[#B89851] transition-colors flex items-center justify-center gap-2"
              >
                {claiming ? '...' : !user ? (
                  <>
                    <LogIn size={18} /> ورود برای دریافت
                  </>
                ) : (
                  <>
                    <Gift size={18} /> دریافت هدیه
                  </>
                )}
              </button>
            )}
          </div>
        </m.div>
      </div>
    </LazyMotion>
  );
}