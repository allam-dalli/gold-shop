import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';
import { Phone, Lock, User, Loader2, ArrowRight, ShieldCheck, AlertCircle, CheckCircle2 } from 'lucide-react';
import FadeIn from '../components/ui/FadeIn';

export default function Auth() {
  const [step, setStep] = useState(1);
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [otp, setOtp] = useState('');
  
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  const [direction, setDirection] = useState('forward');
  const [hasNavigated, setHasNavigated] = useState(false);
  
  const { login, loginWithOtp, register } = useAuth();
  const navigate = useNavigate();

  const goToStep = (newStep) => {
    if (newStep === step) return;
    setDirection(newStep > step ? 'forward' : 'backward');
    setHasNavigated(true);
    setError('');
    if (newStep < step) {
      setPassword('');
      setOtp('');
    }
    setStep(newStep);
  };

  // اعتبارسنجی‌ها
  const phoneValid = /^09\d{9}$/.test(phone);
  const phoneError = phone.length > 0 && !phoneValid
    ? (phone.length !== 11
        ? `${11 - phone.length} رقم دیگر وارد کنید`
        : 'شماره باید با ۰۹ شروع شود')
    : '';

  const passwordValid = password.length >= 6;
  const passwordError = step === 2 && password.length > 0 && !passwordValid
    ? `${6 - password.length} کاراکتر دیگر وارد کنید`
    : '';

  const fullNameValid = fullName.trim().length >= 3;
  const fullNameError = step === 2 && fullName.length > 0 && !fullNameValid
    ? 'نام باید حداقل ۳ کاراکتر باشد'
    : '';

  const handlePhoneChange = (e) => {
    setPhone(e.target.value.replace(/[^\d]/g, ''));
  };

  const handleCheckPhone = async (e) => {
    e.preventDefault();
    if (!phoneValid) return;
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/accounts/check-phone/', { phone });
      goToStep(res.data.exists ? 3 : 2);
    } catch {
      setError('ارتباط با سرور برقرار نشد.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!passwordValid || !fullNameValid) return;
    setError('');
    setLoading(true);
    try {
      await register(phone, fullName, password);
      navigate('/');
    } catch (err) {
      const d = err.response?.data;
      setError(d?.phone?.[0] || d?.password?.[0] || 'خطایی رخ داد. دوباره تلاش کنید.');
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async () => {
    setError('');
    setLoading(true);
    try {
      await api.post('/accounts/send-otp/', { phone });
      goToStep(5);
    } catch {
      setError('ارسال پیامک ناموفق بود.');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(phone, password);
      navigate('/');
    } catch (err) {
      setError(err.response?.status === 401 ? 'رمز عبور اشتباه است.' : 'خطایی رخ داد.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await loginWithOtp(phone, otp);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'کد وارد شده صحیح نیست.');
    } finally {
      setLoading(false);
    }
  };

  const stepAnimClass = hasNavigated
    ? (direction === 'forward' ? 'step-in-forward' : 'step-in-backward')
    : '';

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAF8]">
      
      {/* نوار برند موبایل */}
      <div className="lg:hidden bg-[#0A1628] py-8 text-center">
        <div className="w-16 h-16 mx-auto bg-gradient-to-br from-[#E5C158] to-[#C9A961] rounded-full flex items-center justify-center text-white font-bold text-2xl shadow-lg mb-3">ط</div>
        <h1 className="text-lg font-bold text-white">گالری طلا</h1>
        <p className="text-xs text-gray-400 mt-1">اصالت در هر گرم</p>
      </div>

      <div className="flex-1 flex">
        {/* فرم */}
        <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-12">
          <FadeIn className="w-full max-w-md">
            
            <div key={step} className={stepAnimClass}>
              
              <div className="text-center mb-8">
                <h2 className="text-2xl sm:text-3xl font-bold text-[#1E3A5F] mb-2">
                  {step === 1 && 'ورود / ثبت‌نام'}
                  {step === 2 && 'تکمیل ثبت‌نام'}
                  {step === 3 && 'خوش آمدید'}
                  {step === 4 && 'ورود با رمز عبور'}
                  {step === 5 && 'ورود با پیامک'}
                </h2>
                <p className="text-sm sm:text-base text-gray-500">
                  {step === 1 && 'برای شروع، شماره موبایل خود را وارد کنید.'}
                  {step === 2 && 'لطفاً مشخصات خود را وارد کنید.'}
                  {step === 3 && 'حساب کاربری با این شماره وجود دارد. چطور وارد شوید؟'}
                  {step === 4 && 'رمز عبور خود را وارد کنید.'}
                  {step === 5 && `کد ۶ رقمی به ${phone} ارسال شد.`}
                </p>
              </div>

              {error && (
                <div className="flex items-start gap-2 bg-red-50 text-red-700 p-3 rounded-lg text-sm mb-6 border border-red-100">
                  <AlertCircle size={18} className="shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* ---------------- مرحله ۱: شماره ---------------- */}
              {step === 1 && (
                <form onSubmit={handleCheckPhone} className="space-y-5">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">شماره موبایل</label>
                    <div className="relative">
                      <Phone className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                      <input
                        type="tel"
                        value={phone}
                        onChange={handlePhoneChange}
                        className={`w-full h-12 pr-10 pl-10 rounded-xl border text-gray-900 focus:outline-none focus:ring-1 transition-colors ${
                          phone.length === 0
                            ? 'border-gray-300 focus:border-[#1E3A5F] focus:ring-[#1E3A5F]'
                            : phoneValid
                              ? 'border-green-400 focus:border-green-500 focus:ring-green-200'
                              : 'border-red-400 focus:border-red-500 focus:ring-red-200'
                        }`}
                        placeholder="09121234567"
                        dir="ltr"
                        maxLength={11}
                        autoFocus
                      />
                      <div className={`absolute left-3 top-1/2 -translate-y-1/2 transition-all duration-300 ${phone.length > 0 && !phoneValid ? 'opacity-100 scale-100' : 'opacity-0 scale-50 pointer-events-none'}`}>
                        <AlertCircle size={20} className="text-red-500" />
                      </div>
                      <div className={`absolute left-3 top-1/2 -translate-y-1/2 transition-all duration-300 ${phoneValid && phone.length > 0 ? 'opacity-100 scale-100' : 'opacity-0 scale-50 pointer-events-none'}`}>
                        <CheckCircle2 size={20} className="text-green-500" />
                      </div>
                    </div>
                    <div className={`overflow-hidden transition-all duration-300 ${phoneError ? 'max-h-8 mt-1.5 opacity-100' : 'max-h-0 opacity-0'}`}>
                      <p className="text-xs text-red-600 flex items-center gap-1"><AlertCircle size={12} />{phoneError}</p>
                    </div>
                  </div>

                  <button type="submit" disabled={loading || !phoneValid}
                    className="w-full h-12 mt-4 bg-[#1E3A5F] text-white rounded-xl font-medium hover:bg-[#152A45] transition-all flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed">
                    {loading ? (
                      <>
                        <Loader2 className="animate-spin" size={20} />
                        <span>در حال بررسی...</span>
                      </>
                    ) : (
                      <>
                        ادامه
                        <ArrowRight size={18} />
                      </>
                    )}
                  </button>
                </form>
              )}

              {/* ---------------- مرحله ۲: ثبت‌نام ---------------- */}
              {step === 2 && (
                <form onSubmit={handleRegister} className="space-y-5">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">نام و نام خانوادگی</label>
                    <div className="relative">
                      <User className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className={`w-full h-12 pr-10 pl-10 rounded-xl border text-gray-900 focus:outline-none focus:ring-1 transition-colors ${
                          fullName.length === 0
                            ? 'border-gray-300 focus:border-[#1E3A5F] focus:ring-[#1E3A5F]'
                            : fullNameValid
                              ? 'border-green-400 focus:border-green-500 focus:ring-green-200'
                              : 'border-red-400 focus:border-red-500 focus:ring-red-200'
                        }`}
                        placeholder="مثلاً علی رضایی"
                      />
                      <div className={`absolute left-3 top-1/2 -translate-y-1/2 transition-all duration-300 ${fullName.length > 0 && !fullNameValid ? 'opacity-100 scale-100' : 'opacity-0 scale-50 pointer-events-none'}`}>
                        <AlertCircle size={20} className="text-red-500" />
                      </div>
                      <div className={`absolute left-3 top-1/2 -translate-y-1/2 transition-all duration-300 ${fullNameValid && fullName.length > 0 ? 'opacity-100 scale-100' : 'opacity-0 scale-50 pointer-events-none'}`}>
                        <CheckCircle2 size={20} className="text-green-500" />
                      </div>
                    </div>
                    <div className={`overflow-hidden transition-all duration-300 ${fullNameError ? 'max-h-8 mt-1.5 opacity-100' : 'max-h-0 opacity-0'}`}>
                      <p className="text-xs text-red-600 flex items-center gap-1"><AlertCircle size={12} />{fullNameError}</p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">یک رمز عبور بسازید</label>
                    <div className="relative">
                      <Lock className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                      <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className={`w-full h-12 pr-10 pl-10 rounded-xl border text-gray-900 focus:outline-none focus:ring-1 transition-colors ${
                          password.length === 0
                            ? 'border-gray-300 focus:border-[#1E3A5F] focus:ring-[#1E3A5F]'
                            : passwordValid
                              ? 'border-green-400 focus:border-green-500 focus:ring-green-200'
                              : 'border-red-400 focus:border-red-500 focus:ring-red-200'
                        }`}
                        placeholder="••••••••"
                        dir="ltr"
                      />
                      <div className={`absolute left-3 top-1/2 -translate-y-1/2 transition-all duration-300 ${password.length > 0 && !passwordValid ? 'opacity-100 scale-100' : 'opacity-0 scale-50 pointer-events-none'}`}>
                        <AlertCircle size={20} className="text-red-500" />
                      </div>
                      <div className={`absolute left-3 top-1/2 -translate-y-1/2 transition-all duration-300 ${passwordValid && password.length > 0 ? 'opacity-100 scale-100' : 'opacity-0 scale-50 pointer-events-none'}`}>
                        <CheckCircle2 size={20} className="text-green-500" />
                      </div>
                    </div>
                    <div className={`overflow-hidden transition-all duration-300 ${passwordError ? 'max-h-8 mt-1.5 opacity-100' : 'max-h-0 opacity-0'}`}>
                      <p className="text-xs text-red-600 flex items-center gap-1"><AlertCircle size={12} />{passwordError}</p>
                    </div>
                  </div>

                  <button type="submit" disabled={loading || !passwordValid || !fullNameValid}
                    className="w-full h-12 mt-4 bg-[#1E3A5F] text-white rounded-xl font-medium hover:bg-[#152A45] transition-all flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed">
                    {loading ? (
                      <>
                        <Loader2 className="animate-spin" size={20} />
                        <span>در حال ایجاد حساب...</span>
                      </>
                    ) : 'ثبت‌نام و ورود'}
                  </button>
                  <button type="button" onClick={() => goToStep(1)} className="w-full text-sm text-gray-500 mt-2 hover:text-gray-800">
                    ویرایش شماره موبایل
                  </button>
                </form>
              )}

              {/* ---------------- مرحله ۳: انتخاب روش ---------------- */}
              {step === 3 && (
                <div className="space-y-4">
                  <button onClick={() => goToStep(4)}
                    className="w-full h-14 bg-white border border-gray-300 text-gray-800 rounded-xl font-medium hover:bg-gray-50 transition-colors flex items-center justify-start px-6 gap-3">
                    <Lock size={20} className="text-[#1E3A5F]" />
                    ورود با رمز عبور
                  </button>
                  <button onClick={handleSendOtp} disabled={loading}
                    className="w-full h-14 bg-white border border-gray-300 text-gray-800 rounded-xl font-medium hover:bg-gray-50 transition-colors flex items-center justify-start px-6 gap-3 disabled:opacity-50">
                    {loading ? <Loader2 className="animate-spin text-[#1E3A5F]" size={20} /> : <ShieldCheck size={20} className="text-green-600" />}
                    {loading ? 'در حال ارسال...' : 'ورود با رمز یکبار مصرف (پیامک)'}
                  </button>
                  <button type="button" onClick={() => goToStep(1)} className="w-full text-sm text-gray-500 mt-4 hover:text-gray-800">
                    ویرایش شماره موبایل
                  </button>
                </div>
              )}

              {/* ---------------- مرحله ۴: رمز ---------------- */}
              {step === 4 && (
                <form onSubmit={handlePasswordLogin} className="space-y-5">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">رمز عبور</label>
                    <div className="relative">
                      <Lock className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                      <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                        className="w-full h-12 pr-10 pl-4 rounded-xl border border-gray-300 text-gray-900 focus:outline-none focus:border-[#1E3A5F] focus:ring-1 focus:ring-[#1E3A5F]"
                        placeholder="••••••••" dir="ltr" autoFocus />
                    </div>
                  </div>
                  <button type="submit" disabled={loading || password.length === 0}
                    className="w-full h-12 mt-4 bg-[#1E3A5F] text-white rounded-xl font-medium hover:bg-[#152A45] transition-all flex items-center justify-center gap-2 disabled:opacity-40">
                    {loading ? (
                      <>
                        <Loader2 className="animate-spin" size={20} />
                        <span>در حال بررسی...</span>
                      </>
                    ) : 'ورود به حساب'}
                  </button>
                  <button type="button" onClick={() => goToStep(3)} className="w-full text-sm text-gray-500 mt-2 hover:text-gray-800">
                    بازگشت
                  </button>
                </form>
              )}

              {/* ---------------- مرحله ۵: OTP ---------------- */}
              {step === 5 && (
                <form onSubmit={handleVerifyOtp} className="space-y-5">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">کد ۶ رقمی پیامک شده</label>
                    <input type="text" value={otp} onChange={(e) => setOtp(e.target.value.replace(/[^\d]/g, ''))}
                      className="w-full h-12 text-center tracking-[0.5em] text-2xl font-bold rounded-xl border border-gray-300 text-gray-900 focus:outline-none focus:border-[#1E3A5F] focus:ring-1 focus:ring-[#1E3A5F]"
                      placeholder="------" dir="ltr" maxLength={6} autoFocus />
                    <div className={`overflow-hidden transition-all duration-300 ${otp.length > 0 && otp.length < 6 ? 'max-h-8 mt-1.5 opacity-100' : 'max-h-0 opacity-0'}`}>
                      <p className="text-xs text-red-600 flex items-center gap-1"><AlertCircle size={12} />{6 - otp.length} رقم دیگر</p>
                    </div>
                  </div>
                  <button type="submit" disabled={loading || otp.length !== 6}
                    className="w-full h-12 mt-4 bg-[#1E3A5F] text-white rounded-xl font-medium hover:bg-[#152A45] transition-all flex items-center justify-center gap-2 disabled:opacity-40">
                    {loading ? (
                      <>
                        <Loader2 className="animate-spin" size={20} />
                        <span>در حال تایید...</span>
                      </>
                    ) : 'تایید و ورود'}
                  </button>
                  <button type="button" onClick={() => goToStep(3)} className="w-full text-sm text-gray-500 mt-2 hover:text-gray-800">
                    بازگشت
                  </button>
                </form>
              )}
              
            </div>
          </FadeIn>
        </div>

        {/* تصویر دسکتاپ */}
        <div className="hidden lg:flex w-1/2 bg-[#0A1628] relative overflow-hidden items-center justify-center">
          <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1599643477877-530eb83abc8e?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80')] bg-cover bg-center opacity-40 mix-blend-luminosity"></div>
          <div className="absolute inset-0 bg-gradient-to-t from-[#0A1628] via-[#0A1628]/80 to-transparent"></div>
          <FadeIn delay={200} className="relative z-10 text-center px-12">
            <div className="w-20 h-20 mx-auto bg-gradient-to-br from-[#E5C158] to-[#C9A961] rounded-full flex items-center justify-center text-white font-bold text-3xl shadow-2xl mb-8">ط</div>
            <h1 className="text-4xl font-bold text-white mb-6 leading-tight">به دنیای اصالت <br /> و زیبایی خوش آمدید</h1>
            <p className="text-gray-300 leading-relaxed text-lg max-w-md mx-auto">با عضویت در گالری طلا، به جدیدترین طرح‌ها دسترسی پیدا کنید و خریدی امن و شفاف را تجربه کنید.</p>
          </FadeIn>
        </div>
      </div>

      {/* 🎬 انیمیشن ورود بین مراحل - نسخه نرم و آرام */}
      <style>{`
        @media (min-width: 1024px) {
          .step-in-forward {
            animation: slideInFromLeft 0.6s cubic-bezier(0.22, 1, 0.36, 1);
          }
          .step-in-backward {
            animation: slideInFromRight 0.6s cubic-bezier(0.22, 1, 0.36, 1);
          }
          @keyframes slideInFromLeft {
            0% { opacity: 0; transform: translateX(-30px) scale(0.98); }
            100% { opacity: 1; transform: translateX(0) scale(1); }
          }
          @keyframes slideInFromRight {
            0% { opacity: 0; transform: translateX(30px) scale(0.98); }
            100% { opacity: 1; transform: translateX(0) scale(1); }
          }
        }

        @media (max-width: 1023px) {
          .step-in-forward {
            animation: slideInFromTop 0.5s cubic-bezier(0.22, 1, 0.36, 1);
          }
          .step-in-backward {
            animation: slideInFromBottom 0.5s cubic-bezier(0.22, 1, 0.36, 1);
          }
          @keyframes slideInFromTop {
            0% { opacity: 0; transform: translateY(-15px) scale(0.99); }
            100% { opacity: 1; transform: translateY(0) scale(1); }
          }
          @keyframes slideInFromBottom {
            0% { opacity: 0; transform: translateY(15px) scale(0.99); }
            100% { opacity: 1; transform: translateY(0) scale(1); }
          }
        }
      `}</style>
    </div>
  );
}