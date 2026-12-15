import { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowRight, Send, Loader2, AlertCircle } from 'lucide-react';
import api from '../../services/api';

const detailCache = {};

export default function TicketDetail() {
  const { id } = useParams();
  const [ticket, setTicket] = useState(detailCache[id] || null);
  const [loading, setLoading] = useState(!detailCache[id]);
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);
  const chatEndRef = useRef(null);

  const fetchTicket = async () => {
    try {
      const res = await api.get(`/support/tickets/${id}/`);
      detailCache[id] = res.data;
      setTicket(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (detailCache[id]) setLoading(false);
    fetchTicket();
  }, [id]);

  useEffect(() => {
    // اسکرول خودکار به آخرین پیام
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [ticket?.messages]);

  const handleReply = async (e) => {
    e.preventDefault();
    if (!reply.trim() || sending) return;
    setSending(true);
    try {
      await api.post(`/support/tickets/${id}/reply/`, { body: reply });
      setReply('');
      await fetchTicket(); // بروزرسانی لیست پیام‌ها
    } catch (err) {
      alert('خطا در ارسال پیام');
    } finally {
      setSending(false);
    }
  };

  if (loading || !ticket) return (
    <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 text-[#C9A961] animate-spin" /></div>
  );

  return (
    <div className="max-w-3xl mx-auto space-y-4 h-[calc(100vh-140px)] flex flex-col">
      {/* هدر */}
      <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-gray-200 shrink-0">
        <div className="flex items-center gap-3">
          <Link to="/account/support" className="w-10 h-10 bg-gray-50 rounded-full flex items-center justify-center hover:bg-gray-100 transition-colors">
            <ArrowRight size={18} className="text-gray-600" />
          </Link>
          <div>
            <h1 className="text-sm md:text-base font-bold text-[#1E3A5F]">{ticket.subject}</h1>
            <p className="text-[10px] text-gray-500">شماره تیکت: {ticket.id}</p>
          </div>
        </div>
        <span className="text-xs px-3 py-1 bg-gray-100 text-gray-600 rounded-lg font-bold">{ticket.status_label}</span>
      </div>

      {/* چت‌روم */}
      <div className="bg-white rounded-3xl border border-gray-200 overflow-hidden flex flex-col flex-1 shadow-sm">
        
        {/* پیام‌ها */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6 custom-scrollbar bg-[#FAFAF8]">
          {ticket.messages?.length === 0 ? (
             <div className="text-center text-gray-400 mt-10"><AlertCircle className="mx-auto mb-2"/>پیامی یافت نشد.</div>
          ) : (
            ticket.messages?.map((msg) => {
              const isAdmin = msg.sender === 'admin';
              return (
                <div key={msg.id} className={`flex ${isAdmin ? 'justify-start' : 'justify-end'}`}>
                  <div className={`max-w-[85%] md:max-w-[75%] flex flex-col ${isAdmin ? 'items-start' : 'items-end'}`}>
                    <div className={`flex items-center gap-2 mb-1 ${isAdmin ? 'flex-row' : 'flex-row-reverse'}`}>
                      <span className="text-[10px] font-bold text-gray-500">
                        {isAdmin ? 'پشتیبانی' : 'شما'}
                      </span>
                      <span className="text-[9px] text-gray-400" dir="ltr">{msg.created_at_jalali}</span>
                    </div>
                    <div className={`p-3 md:p-4 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
                      isAdmin 
                        ? 'bg-white border border-gray-200 text-gray-800 rounded-tr-none' 
                        : 'bg-[#1E3A5F] text-white rounded-tl-none'
                    }`}>
                      {msg.body}
                    </div>
                  </div>
                </div>
              );
            })
          )}
          <div ref={chatEndRef} />
        </div>

        {/* فرم پاسخ */}
        <div className="p-4 border-t border-gray-100 bg-white shrink-0">
          <form onSubmit={handleReply} className="flex gap-2">
            {/* 👇 [color-scheme:light] و !text-gray-900 برای رفع مشکل متن سفید */}
            <input
              value={reply}
              onChange={e => setReply(e.target.value)}
              placeholder="پاسخ خود را بنویسید..."
              className="flex-1 h-12 px-4 rounded-xl border border-gray-200 focus:border-[#C9A961] outline-none text-sm !text-gray-900 bg-white placeholder:text-gray-400 [color-scheme:light]"
            />
            <button 
              type="submit" 
              disabled={sending || !reply.trim()}
              className="w-12 h-12 bg-[#C9A961] text-white rounded-xl flex items-center justify-center hover:bg-[#B89851] transition-colors disabled:opacity-50 shrink-0"
            >
              {sending ? <Loader2 className="animate-spin" size={18}/> : <Send size={18} className="-ml-1" />}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}