import { useState, useEffect, useMemo } from 'react';
import { Landmark, ArrowDownToLine, ArrowUpFromLine, Package, Wallet, Clock, PlusCircle } from 'lucide-react';
import api from '../../services/api';
import { formatWithCommas } from '../../utils/format';

const formatPrice = (num) => {
  if (!num || isNaN(num)) return '۰';
  return Math.round(Number(num)).toLocaleString('fa-IR');
};

export default function GoldFund() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  
  const [buyAmount, setBuyAmount] = useState('');
  const [withdrawGrams, setWithdrawGrams] = useState('');
  const [bankAccounts, setBankAccounts] = useState([]);
  const [selectedBank, setSelectedBank] = useState('');
  const [walletCharge, setWalletCharge] = useState('');
  
  const [products, setProducts] = useState([]);
  const [filterMinGrams, setFilterMinGrams] = useState('');
  const [filterMaxGrams, setFilterMaxGrams] = useState('');
  const [filterMinToman, setFilterMinToman] = useState('');
  const [filterMaxToman, setFilterMaxToman] = useState('');

  const fetchData = async () => {
    try {
      const [fundRes, bankRes, prodRes] = await Promise.all([
        api.get('/finance/gold-fund/'),
        api.get('/accounts/bank-accounts/'),
        api.get('/finance/gold-fund/affordable-products/')
      ]);
      setData(fundRes.data);
      setBankAccounts(bankRes.data.filter(b => b.is_verified));
      setProducts(prodRes.data.products || []);
      if (bankRes.data.length > 0) setSelectedBank(bankRes.data[0].id);
    } catch (err) { console.error(err); } 
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  const handleWalletCharge = async () => {
    const amount = walletCharge.replace(/,/g, '');
    if (!amount) return;
    try {
      await api.post('/accounts/wallet/deposit/', { amount });
      setWalletCharge('');
      fetchData();
      alert('کیف پول شارژ شد');
    } catch { alert('خطا در شارژ'); }
  };

  const handleBuy = async () => {
    const amount = buyAmount.replace(/,/g, '');
    if (!amount || amount < 500000) return alert('حداقل مبلغ ۵۰۰,۰۰۰ تومان است');
    try {
      await api.post('/finance/gold-fund/buy/', { amount });
      setBuyAmount(''); fetchData(); alert('طلا خریداری شد');
    } catch (err) { alert(err.response?.data?.detail || 'خطا'); }
  };

  const handleWithdraw = async () => {
    if (!withdrawGrams || !selectedBank) return alert('اطلاعات را کامل کنید');
    try {
      await api.post('/finance/gold-fund/withdraw/', { grams: withdrawGrams, bank_account_id: selectedBank });
      setWithdrawGrams(''); fetchData(); alert('درخواست ثبت شد');
    } catch (err) { alert(err.response?.data?.detail || 'خطا'); }
  };

  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const w = p.min_weight;
      const price = p.total_price;
      const minG = parseFloat(filterMinGrams) || 0;
      const maxG = parseFloat(filterMaxGrams) || 9999;
      const minT = parseFloat(filterMinToman.replace(/,/g, '')) || 0;
      const maxT = parseFloat(filterMaxToman.replace(/,/g, '')) || 999999999999;
      return w >= minG && w <= maxG && price >= minT && price <= maxT;
    });
  }, [products, filterMinGrams, filterMaxGrams, filterMinToman, filterMaxToman]);

  if (loading || !data) return <div className="p-10 text-center animate-pulse">در حال بارگذاری...</div>;

  // محاسبه مبلغ خالص با کارمزد برای پیش‌نمایش
  const feePercent = data.withdraw_fee_percent ?? 2;
  const grossToman = parseFloat(withdrawGrams) * data.current_rate || 0;
  const netToman = grossToman * (1 - feePercent / 100);

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* کارت‌های بالا */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-[#1E3A5F] to-[#2A4D7A] text-white p-6 rounded-3xl shadow-lg relative overflow-hidden">
          <Landmark className="absolute -bottom-4 -left-4 w-24 h-24 text-white/5" />
          <p className="text-sm text-gray-300">موجودی صندوق طلای شما</p>
          <p className="text-3xl font-bold mt-2" dir="ltr">{data.grams} <span className="text-lg">گرم</span></p>
          <p className="text-xs text-[#C9A961] mt-2">معادل {formatPrice(data.toman_equivalent)} تومان</p>
        </div>
        
        <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-sm flex flex-col justify-center">
          <div className="flex items-center gap-2 mb-1"><Wallet size={16} className="text-[#C9A961]" /><p className="text-sm text-gray-500">کیف پول تومانی</p></div>
          <p className="text-2xl font-bold text-[#1E3A5F]" dir="ltr">{formatPrice(data.wallet_balance)} <span className="text-sm font-normal">تومان</span></p>
          {/* شارژ کیف پول */}
          <div className="flex gap-2 mt-3">
            <input value={walletCharge} onChange={e => setWalletCharge(formatWithCommas(e.target.value.replace(/,/g, '')))} placeholder="مبلغ شارژ..." className="flex-1 h-9 px-3 rounded-lg border border-gray-200 text-xs outline-none  !text-gray-900 bg-white" />
            <button onClick={handleWalletCharge} className="px-3 h-9 bg-green-50 text-green-600 rounded-lg text-xs font-bold"><PlusCircle size={14}/></button>
          </div>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-sm flex flex-col justify-center">
          <p className="text-sm text-gray-500">نرخ لحظه‌ای خرید هر گرم</p>
          <p className="text-2xl font-bold text-[#1E3A5F] mt-1" dir="ltr">{formatPrice(data.current_rate)} <span className="text-sm font-normal">تومان</span></p>
        </div>
      </div>

      {/* خرید و برداشت */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-sm space-y-4">
          <h3 className="font-bold text-[#1E3A5F] flex items-center gap-2"><ArrowDownToLine size={18} className="text-[#C9A961]"/> خرید طلا</h3>
          <input value={buyAmount} onChange={e => setBuyAmount(formatWithCommas(e.target.value.replace(/,/g, '')))} placeholder="مبلغ به تومان" className="w-full h-12 px-4 rounded-xl border border-gray-200 text-lg outline-none !text-gray-900" />
          <button onClick={handleBuy} className="w-full h-12 bg-[#C9A961] text-white font-bold rounded-xl">خرید</button>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-sm space-y-4">
          <h3 className="font-bold text-[#1E3A5F] flex items-center gap-2"><ArrowUpFromLine size={18} className="text-[#C9A961]"/> برداشت</h3>
          <input type="number" value={withdrawGrams} onChange={e => setWithdrawGrams(e.target.value)} placeholder="مقدار به گرم" className="w-full h-12 px-4 rounded-xl border border-gray-200 text-lg outline-none !text-gray-900" dir="ltr" />
          {withdrawGrams > 0 && (
            <p className="text-xs text-amber-600 bg-amber-50 p-2 rounded-lg">
              با کسر {feePercent}٪ کارمزد، مبلغ واریزی: {formatPrice(netToman)} تومان
            </p>
          )}
          <select value={selectedBank} onChange={e => setSelectedBank(e.target.value)} className="w-full h-12 px-4 rounded-xl border border-gray-200 text-sm outline-none !text-gray-900">
            <option value="">انتخاب حساب بانکی تایید شده...</option>
            {bankAccounts.map(b => <option key={b.id} value={b.id}>{b.title} - {b.sheba}</option>)}
          </select>
          <button onClick={handleWithdraw} className="w-full h-12 bg-gray-100 text-gray-700 font-bold rounded-xl">ثبت درخواست</button>
        </div>
      </div>

      {/* تاریخچه‌ها (اسکرول‌دار) */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl border border-gray-200 p-6 shadow-sm">
          <h3 className="font-bold text-[#1E3A5F] mb-4">آخرین تراکنش‌ها</h3>
          <div className="space-y-3 max-h-[250px] overflow-y-auto custom-scrollbar pr-2"> {/* 👈 اسکرول */}
            {data.transactions.map(tx => (
              <div key={tx.id} className="flex justify-between items-center p-3 rounded-xl bg-gray-50 border border-gray-100">
                <div><p className="font-bold text-sm text-[#1E3A5F]">{tx.type}</p><p className="text-xs text-gray-500">{tx.date}</p></div>
                <p className={`font-bold text-sm ${tx.type_key === 'buy' ? 'text-green-600' : 'text-red-600'}`}>{tx.type_key === 'buy' ? '+' : '-'}{tx.gram_amount} گرم</p>
              </div>
            ))}
          </div>
        </div>
        
        <div className="bg-white rounded-3xl border border-gray-200 p-6 shadow-sm">
          <h3 className="font-bold text-[#1E3A5F] mb-4 flex items-center gap-2"><Clock size={16}/> وضعیت برداشت‌ها</h3>
          <div className="space-y-3 max-h-[250px] overflow-y-auto custom-scrollbar pr-2"> {/* 👈 اسکرول */}
            {data.withdrawals?.map(w => (
              <div key={w.id} className="flex justify-between items-center p-3 rounded-xl bg-gray-50 border border-gray-100">
                <div><p className="font-bold text-sm text-[#1E3A5F]">{w.grams} گرم</p><p className="text-xs text-gray-500">{formatPrice(w.toman_amount)} تومان</p></div>
                <span className={`text-[10px] font-bold px-2 py-1 rounded-lg ${
  w.status_key === 'paid'
    ? 'bg-green-50 text-green-600'
    : w.status_key === 'rejected'
    ? 'bg-red-50 text-red-600'
    : 'bg-yellow-50 text-yellow-600'
}`}>{w.status}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* محصولات */}
      <div className="bg-white rounded-3xl border border-gray-200 p-6 shadow-sm">
        <h3 className="font-bold text-[#1E3A5F] mb-4 flex items-center gap-2"><Package size={18} className="text-[#C9A961]"/> خرید محصول با موجودی طلا</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6 bg-gray-50 p-4 rounded-xl">
          <input type="number" placeholder="از گرم" value={filterMinGrams} onChange={e => setFilterMinGrams(e.target.value)} className="h-10 px-3 text-sm rounded-lg border border-gray-200 !text-gray-900" />
          <input type="number" placeholder="تا گرم" value={filterMaxGrams} onChange={e => setFilterMaxGrams(e.target.value)} className="h-10 px-3 text-sm rounded-lg border border-gray-200 !text-gray-900" />
          <input placeholder="از تومان" value={filterMinToman} onChange={e => setFilterMinToman(formatWithCommas(e.target.value.replace(/,/g, '')))} className="h-10 px-3 text-sm rounded-lg border border-gray-200 !text-gray-900" />
          <input placeholder="تا تومان" value={filterMaxToman} onChange={e => setFilterMaxToman(formatWithCommas(e.target.value.replace(/,/g, '')))} className="h-10 px-3 text-sm rounded-lg border border-gray-200 !text-gray-900" />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {filteredProducts.map(p => (
            <div key={p.id} className="border border-gray-100 rounded-2xl overflow-hidden bg-gray-50">
              <img src={p.main_image || '/placeholder.jpg'} alt={p.name} className="w-full aspect-square object-cover" />
              <div className="p-3">
                <p className="text-xs font-bold text-[#1E3A5F] truncate">{p.name}</p>
                <p className="text-[10px] text-gray-500 mt-1">{p.min_weight} گرم - {p.kat}</p>
                <p className="text-xs font-bold text-[#C9A961] mt-1">{formatPrice(p.total_price)} تومان</p>
                <a href={`/product/${p.slug}`} className="mt-2 block text-center w-full py-1.5 bg-white border border-gray-200 text-[#1E3A5F] rounded-lg text-xs font-bold">مشاهده</a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}