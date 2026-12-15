import { useState, useEffect } from 'react';
import { MapPin, Plus, Trash2, Edit2, X, Loader2, CheckCircle2 } from 'lucide-react';
import { m, AnimatePresence } from 'framer-motion';
import api from '../../services/api';

const addrCache = {};

export default function Addresses() {
  const [addresses, setAddresses] = useState(addrCache.list || null);
  const [loading, setLoading] = useState(!addrCache.list);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  
  // 👇 استیت‌های جدید برای ویرایش
  const [editId, setEditId] = useState(null);
  
  const [form, setForm] = useState({ title: '', province: '', city: '', postal_code: '', address_line: '', receiver_name: '', receiver_phone: '', is_default: false });
  const [submitting, setSubmitting] = useState(false);

  const fetchAddresses = async () => {
    try {
      const res = await api.get('/accounts/addresses/');
      addrCache.list = res.data.results || res.data;
      setAddresses(addrCache.list);
    } catch (err) { console.error(err); } 
    finally { setLoading(false); }
  };

  useEffect(() => {
    if (addrCache.list) setLoading(false);
    fetchAddresses();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editId) {
        await api.patch(`/accounts/addresses/${editId}/`, form); // ویرایش
      } else {
        await api.post('/accounts/addresses/', form); // جدید
      }
      setIsDrawerOpen(false);
      setForm({ title: '', province: '', city: '', postal_code: '', address_line: '', receiver_name: '', receiver_phone: '', is_default: false });
      setEditId(null);
      fetchAddresses();
    } catch (err) { alert('خطا در ذخیره آدرس'); } 
    finally { setSubmitting(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('حذف شود؟')) return;
    try {
      await api.delete(`/accounts/addresses/${id}/`);
      fetchAddresses();
    } catch (err) { alert('خطا در حذف'); }
  };

  const handleSetDefault = async (id) => {
    try {
      await api.patch(`/accounts/addresses/${id}/`, { is_default: true });
      fetchAddresses();
    } catch (err) { alert('خطا در تنظیم پیش‌فرض'); }
  };

  const openEdit = (addr) => {
    setForm(addr);
    setEditId(addr.id);
    setIsDrawerOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#1E3A5F] flex items-center gap-2">
            <MapPin size={22} className="text-[#C9A961]" /> آدرس‌های من
          </h1>
          <p className="text-xs text-gray-500 mt-1">آدرس‌های خود را برای ارسال سریع‌تر مدیریت کنید</p>
        </div>
        <button onClick={() => { setEditId(null); setForm({ title: '', province: '', city: '', postal_code: '', address_line: '', receiver_name: '', receiver_phone: '', is_default: false }); setIsDrawerOpen(true); }} className="flex items-center gap-2 px-4 py-2 bg-[#1E3A5F] text-white rounded-xl text-sm font-bold hover:bg-[#152A45]">
          <Plus size={16} /> آدرس جدید
        </button>
      </div>

      {loading ? <div className="text-center py-20"><Loader2 className="w-8 h-8 text-[#C9A961] animate-spin mx-auto" /></div> : 
       addresses?.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-3xl border border-gray-200">
          <MapPin size={48} className="mx-auto text-gray-200 mb-4" />
          <h3 className="text-lg font-bold text-[#1E3A5F] mb-2">آدرسی ثبت نکرده‌اید</h3>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {addresses?.map(addr => (
            <div key={addr.id} className={`bg-white rounded-2xl border p-5 relative transition-all ${addr.is_default ? 'border-[#C9A961] ring-1 ring-[#C9A961]' : 'border-gray-200'}`}>
              {addr.is_default && <span className="absolute top-4 left-4 text-[10px] bg-[#C9A961] text-white px-2 py-0.5 rounded-full font-bold">پیش‌فرض</span>}
              <h3 className="font-bold text-[#1E3A5F] mb-2">{addr.title} - {addr.receiver_name}</h3>
              <p className="text-sm text-gray-600 mb-1">{addr.province}، {addr.city}، {addr.address_line}</p>
              <p className="text-xs text-gray-500 mb-4" dir="ltr">{addr.receiver_phone} | کدپستی: {addr.postal_code}</p>
              
              <div className="flex gap-2 pt-3 border-t border-gray-100">
                {!addr.is_default && (
                  <button onClick={() => handleSetDefault(addr.id)} className="text-xs font-bold text-[#1E3A5F] hover:text-[#C9A961] flex items-center gap-1">
                    <CheckCircle2 size={14} /> انتخاب پیش‌فرض
                  </button>
                )}
                <div className="flex-1" />
                <button onClick={() => openEdit(addr)} className="text-blue-500 hover:bg-blue-50 p-1.5 rounded-lg transition-colors"><Edit2 size={16}/></button>
                <button onClick={() => handleDelete(addr.id)} className="text-red-500 hover:bg-red-50 p-1.5 rounded-lg transition-colors"><Trash2 size={16}/></button>
              </div>
            </div>
          ))}
        </div>
      )}

      <AnimatePresence>
        {isDrawerOpen && (
          <>
            <m.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onClick={() => setIsDrawerOpen(false)} className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50" />
            <m.div initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} className="fixed bottom-0 left-0 right-0 z-50 bg-white rounded-t-3xl p-6 md:max-w-lg md:mx-auto max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-bold text-[#1E3A5F] text-lg">{editId ? 'ویرایش آدرس' : 'ثبت آدرس جدید'}</h3>
                <button onClick={() => setIsDrawerOpen(false)} className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center"><X size={18} className="!text-gray-700"/></button>
              </div>
              <form onSubmit={handleSave} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <Input label="عنوان (خانه/محل کار)" value={form.title} onChange={v => setForm({...form, title:v})} />
                  <Input label="نام گیرنده" value={form.receiver_name} onChange={v => setForm({...form, receiver_name:v})} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Input label="شماره تماس" value={form.receiver_phone} onChange={v => setForm({...form, receiver_phone:v})} />
                  <Input label="کد پستی" value={form.postal_code} onChange={v => setForm({...form, postal_code:v})} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Input label="استان" value={form.province} onChange={v => setForm({...form, province:v})} />
                  <Input label="شهر" value={form.city} onChange={v => setForm({...form, city:v})} />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1 block">آدرس کامل</label>
                  <textarea required value={form.address_line} onChange={e => setForm({...form, address_line:e.target.value})} rows={3} className="w-full p-4 rounded-xl border border-gray-200 outline-none text-sm resize-none !text-gray-900 bg-white [color-scheme:light]" />
                </div>
                <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                  <input type="checkbox" checked={form.is_default} onChange={e => setForm({...form, is_default:e.target.checked})} className="w-4 h-4 accent-[#C9A961]" />
                  این آدرس پیش‌فرض من باشد
                </label>
                <button type="submit" disabled={submitting} className="w-full h-12 bg-[#C9A961] text-white rounded-xl font-bold flex items-center justify-center">
                  {submitting ? <Loader2 className="animate-spin" size={18}/> : 'ذخیره آدرس'}
                </button>
              </form>
            </m.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

function Input({ label, value, onChange }) {
  return (
    <div>
      <label className="text-sm font-medium text-gray-700 mb-1 block">{label}</label>
      <input required value={value} onChange={e => onChange(e.target.value)} className="w-full h-11 px-4 rounded-xl border border-gray-200 outline-none text-sm !text-gray-900 bg-white [color-scheme:light]" />
    </div>
  );
}