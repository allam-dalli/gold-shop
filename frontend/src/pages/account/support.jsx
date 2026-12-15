import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MessageCircle, Plus, ChevronLeft, X, Loader2 } from 'lucide-react';
import { m, AnimatePresence } from 'framer-motion';
import api from '../../services/api';

const supportCache = {}; 

export default function Support() {
  const [tickets, setTickets] = useState(supportCache.list || null);
  const [loading, setLoading] = useState(!supportCache.list);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  
  const navigate = useNavigate();

  const fetchTickets = async () => {
    try {
      const res = await api.get('/support/tickets/');
      const data = res.data.results || res.data || [];
      supportCache.list = data;
      setTickets(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (supportCache.list) setLoading(false);
    fetchTickets();
  }, []);

  const handleCreateTicket = async (e) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;
    setSubmitting(true);
    try {
      const res = await api.post('/support/tickets/', { subject, message });
      navigate(`/account/support/${res.data.id}`);
    } catch (err) {
      alert('خطا در ارسال تیکت');
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusColor = (status) => {
    if (status === 'open') return 'bg-yellow-50 text-yellow-700 border-yellow-200';
    if (status === 'answered') return 'bg-green-50 text-green-700 border-green-200';
    return 'bg-gray-50 text-gray-700 border-gray-200';
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#1E3A5F] flex items-center gap-2">
            <MessageCircle size={22} className="text-[#C9A961]" />
            پشتیبانی
          </h1>
          <p className="text-xs text-gray-500 mt-1">سوالات و مشکلات خود را با ما در میان بگذارید</p>
        </div>
        <button 
          onClick={() => setIsDrawerOpen(true)}
          className="flex items-center gap-2 px-4 py-2 bg-[#1E3A5F] text-white rounded-xl text-sm font-bold hover:bg-[#152A45] transition-colors"
        >
          <Plus size={16} />
          تیکت جدید
        </button>
      </div>

      {loading && !tickets ? (
        <div className="text-center py-20"><Loader2 className="w-8 h-8 text-[#C9A961] animate-spin mx-auto" /></div>
      ) : tickets?.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-3xl border border-gray-200">
          <MessageCircle size={48} className="mx-auto text-gray-200 mb-4" />
          <h3 className="text-lg font-bold text-[#1E3A5F] mb-2">تیکتی ندارید</h3>
          <p className="text-sm text-gray-500">اگر سوالی دارید، یک تیکت جدید ثبت کنید.</p>
        </div>
      ) : (
        <div className="grid gap-3">
          {tickets?.map((ticket) => (
            <Link 
              key={ticket.id} 
              to={`/account/support/${ticket.id}`}
              className="bg-white rounded-2xl border border-gray-200 p-4 hover:shadow-lg transition-all flex items-center gap-4 group"
            >
              <div className="w-12 h-12 rounded-full bg-[#C9A961]/10 flex items-center justify-center shrink-0">
                <MessageCircle size={20} className="text-[#C9A961]" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1">
                  <h3 className="text-sm font-bold text-[#1E3A5F] truncate group-hover:text-[#C9A961] transition-colors">{ticket.subject}</h3>
                  <ChevronLeft size={16} className="text-gray-300" />
                </div>
                <p className="text-xs text-gray-500 truncate mb-2">{ticket.last_message}</p>
                <div className="flex items-center justify-between">
                  <span className={`text-[10px] px-2 py-0.5 rounded-md border font-bold ${getStatusColor(ticket.status)}`}>
                    {ticket.status_label}
                  </span>
                  <span className="text-[10px] text-gray-400">{ticket.updated_at_jalali}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      <AnimatePresence>
        {isDrawerOpen && (
          <>
            <m.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onClick={() => setIsDrawerOpen(false)} className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50" />
            <m.div 
              initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="fixed bottom-0 left-0 right-0 z-50 bg-white rounded-t-3xl p-6 md:max-w-lg md:mx-auto"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-bold text-[#1E3A5F] text-lg">ثبت تیکت جدید</h3>
                <button 
                  onClick={() => setIsDrawerOpen(false)} 
                  className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center hover:bg-gray-200 transition-colors"
                >
                  {/* 👇 !text-gray-700 باعث میشه ضربدر با زور هم که شده تیره بشه */}
                  <X size={18} className="!text-gray-700" />
                </button>
              </div>
              <form onSubmit={handleCreateTicket} className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1 block">موضوع</label>
                  {/* 👇 [color-scheme:light] ترفند مرورگر برای مجبور کردن به نمایش متن تیره */}
                  <input 
                    required 
                    value={subject} 
                    onChange={e => setSubject(e.target.value)} 
                    className="w-full h-11 px-4 rounded-xl border border-gray-200 focus:border-[#C9A961] outline-none text-sm !text-gray-900 bg-white placeholder:text-gray-400 [color-scheme:light]" 
                    placeholder="مثلا: سوال درباره ارسال" 
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1 block">متن پیام</label>
                  <textarea 
                    required 
                    value={message} 
                    onChange={e => setMessage(e.target.value)} 
                    rows={4} 
                    className="w-full p-4 rounded-xl border border-gray-200 focus:border-[#C9A961] outline-none text-sm resize-none !text-gray-900 bg-white placeholder:text-gray-400 [color-scheme:light]" 
                    placeholder="مشکل خود را توضیح دهید..." 
                  />
                </div>
                <button type="submit" disabled={submitting} className="w-full h-12 bg-[#C9A961] text-white rounded-xl font-bold hover:bg-[#B89851] transition-colors flex items-center justify-center gap-2">
                  {submitting ? <Loader2 className="animate-spin" size={18}/> : 'ارسال تیکت'}
                </button>
              </form>
            </m.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}