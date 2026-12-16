import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';

const WishlistContext = createContext();

export function WishlistProvider({ children }) {
  const { user } = useAuth();
  const [ids, setIds] = useState([]);
  const [loading, setLoading] = useState(false);

  // دریافت علاقه‌مندی‌ها از API (اگر لاگین) یا localStorage (اگر مهمان)
  useEffect(() => {
    let cancelled = false;
    if (user) {
      setLoading(true);
      api.get('/accounts/wishlist/')
        .then(res => {
          if (cancelled) return;
          const productIds = res.data.map(w => w.product_id);
          setIds(productIds);
          try { localStorage.setItem('wishlist', JSON.stringify(productIds)); } catch {}
        })
        .catch(err => {
          console.error('خطا در دریافت علاقه‌مندی‌ها:', err);
          try { setIds(JSON.parse(localStorage.getItem('wishlist') || '[]')); }
          catch { setIds([]); }
        })
        .finally(() => { if (!cancelled) setLoading(false); });
    } else {
      try { setIds(JSON.parse(localStorage.getItem('wishlist') || '[]')); }
      catch { setIds([]); }
    }
    return () => { cancelled = true; };
  }, [user]);

  // افزودن/حذف
  const toggleWishlist = useCallback(async (id) => {
    const isIn = ids.includes(id);

    if (user) {
      // کاربر لاگین: API
      try {
        if (isIn) {
          await api.delete(`/accounts/wishlist/${id}/`);
        } else {
          await api.post(`/accounts/wishlist/${id}/`);
        }
        setIds(prev => isIn ? prev.filter(x => x !== id) : [...prev, id]);
      } catch (err) {
        console.error('خطا در تغییر علاقه‌مندی:', err);
        alert(err.response?.data?.detail || 'خطا در ثبت علاقه‌مندی');
      }
    } else {
      // مهمان: localStorage
      setIds(prev => {
        const next = isIn ? prev.filter(x => x !== id) : [...prev, id];
        try { localStorage.setItem('wishlist', JSON.stringify(next)); } catch {}
        window.dispatchEvent(new Event('wishlistUpdated'));
        return next;
      });
    }
  }, [ids, user]);

  const isInWishlist = useCallback((id) => ids.includes(id), [ids]);

  return (
    <WishlistContext.Provider value={{ ids, toggleWishlist, isInWishlist, loading }}>
      {children}
    </WishlistContext.Provider>
  );
}

export const useWishlist = () => useContext(WishlistContext);