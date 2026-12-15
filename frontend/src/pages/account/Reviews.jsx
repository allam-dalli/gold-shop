import { useState, useEffect } from 'react';
import { Star, Package, Loader2, CheckCircle2, Clock, Trash2, Edit2, X } from 'lucide-react';
import api from '../../services/api';

const reviewCache = {};

export default function Reviews() {
  const [reviews, setReviews] = useState(reviewCache.list || null);
  const [loading, setLoading] = useState(!reviewCache.list);
  
  // استیت‌های ویرایش
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState('');
  const [editRating, setEditRating] = useState(5);
  const [submitting, setSubmitting] = useState(false);

  const fetchReviews = async () => {
    try {
      const res = await api.get('/accounts/my-reviews/');
      reviewCache.list = res.data.results || res.data;
      setReviews(reviewCache.list);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    if (reviewCache.list) setLoading(false);
    fetchReviews();
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm('آیا از حذف این نظر مطمئن هستید؟')) return;
    try {
      await api.delete(`/accounts/my-reviews/${id}/`);
      fetchReviews(); // رفرش لیست
    } catch (err) { alert('خطا در حذف نظر'); }
  };

  const handleStartEdit = (review) => {
    setEditingId(review.id);
    setEditText(review.text);
    setEditRating(review.rating);
  };

  const handleSaveEdit = async (id) => {
    setSubmitting(true);
    try {
      await api.patch(`/accounts/my-reviews/${id}/`, { text: editText, rating: editRating });
      setEditingId(null);
      fetchReviews(); // رفرش لیست
    } catch (err) { alert('خطا در ویرایش نظر'); }
    finally { setSubmitting(false); }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[#1E3A5F] flex items-center gap-2">
          <Star size={22} className="text-[#C9A961]" /> دیدگاه‌های من
        </h1>
        <p className="text-xs text-gray-500 mt-1">نظراتی که برای محصولات ثبت کرده‌اید</p>
      </div>

      {loading ? <div className="text-center py-20"><Loader2 className="w-8 h-8 text-[#C9A961] animate-spin mx-auto" /></div> : 
       reviews?.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-3xl border border-gray-200">
          <Star size={48} className="mx-auto text-gray-200 mb-4" />
          <h3 className="text-lg font-bold text-[#1E3A5F] mb-2">هنوز دیدگاهی ثبت نکرده‌اید</h3>
        </div>
      ) : (
        <div className="space-y-4">
          {reviews?.map(r => (
            <div key={r.id} className="bg-white rounded-2xl border border-gray-200 p-4 flex flex-col gap-4">
              
              {/* هدر کارت */}
              <div className="flex gap-4">
                <div className="w-16 h-16 rounded-xl bg-gray-50 shrink-0 overflow-hidden">
                  {r.product_image ? <img src={r.product_image} alt="" className="w-full h-full object-cover" /> : <Package className="m-auto mt-4 text-gray-300" />}
                </div>
                <div className="flex-1">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="font-bold text-sm text-[#1E3A5F]">{r.product_name}</h3>
                    <span className={`text-[10px] px-2 py-0.5 rounded-md font-bold flex items-center gap-1 ${r.is_approved ? 'bg-green-50 text-green-700' : 'bg-yellow-50 text-yellow-700'}`}>
                      {r.is_approved ? <CheckCircle2 size={10}/> : <Clock size={10}/>}
                      {r.is_approved ? 'تایید شده' : 'در انتظار تایید'}
                    </span>
                  </div>
                  
                  {editingId !== r.id && (
                    <>
                      <div className="flex gap-0.5 mb-2">
                        {[1,2,3,4,5].map(i => <Star key={i} size={12} className={i <= r.rating ? 'fill-[#C9A961] text-[#C9A961]' : 'text-gray-200'} />)}
                      </div>
                      <p className="text-sm text-gray-600 leading-relaxed">{r.text}</p>
                    </>
                  )}
                </div>
              </div>

              {/* فرم ویرایش */}
              {editingId === r.id && (
                <div className="bg-gray-50 p-3 rounded-xl border border-gray-200 mt-2">
                  <div className="flex items-center gap-1 mb-2">
                    {[1,2,3,4,5].map(n => (
                      <button key={n} onClick={() => setEditRating(n)}>
                        <Star size={18} className={n <= editRating ? 'fill-[#C9A961] text-[#C9A961]' : 'text-gray-300'} />
                      </button>
                    ))}
                  </div>
                  <textarea value={editText} onChange={e => setEditText(e.target.value)} className="w-full p-3 rounded-lg border border-gray-200 text-sm !text-gray-900 bg-white outline-none mb-2" rows={2} />
                  <div className="flex gap-2">
                    <button onClick={() => handleSaveEdit(r.id)} disabled={submitting} className="px-4 py-1.5 bg-[#C9A961] text-white text-xs font-bold rounded-lg">ذخیره</button>
                    <button onClick={() => setEditingId(null)} className="px-4 py-1.5 bg-gray-200 text-gray-700 text-xs font-bold rounded-lg">انصراف</button>
                  </div>
                </div>
              )}

              {/* دکمه‌های عملیات */}
              {editingId !== r.id && (
                <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
                  <button onClick={() => handleStartEdit(r)} className="flex items-center gap-1 text-xs text-blue-600 hover:bg-blue-50 px-2 py-1 rounded-lg transition-colors">
                    <Edit2 size={14} /> ویرایش
                  </button>
                  <button onClick={() => handleDelete(r.id)} className="flex items-center gap-1 text-xs text-red-600 hover:bg-red-50 px-2 py-1 rounded-lg transition-colors">
                    <Trash2 size={14} /> حذف
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}