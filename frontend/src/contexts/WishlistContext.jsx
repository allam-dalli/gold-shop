import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';

const WishlistContext = createContext(null);

const LOCAL_KEY = 'wishlist';

const readLocalIds = () => {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(arr)) return [];
    return arr.map((x) => Number(x)).filter((n) => !isNaN(n) && n > 0);
  } catch {
    return [];
  }
};

const writeLocalIds = (ids) => {
  localStorage.setItem(LOCAL_KEY, JSON.stringify(ids));
  window.dispatchEvent(new Event('wishlistUpdated'));
};

const extractId = (item) => {
  if (typeof item === 'number') return item;
  if (typeof item === 'string') return Number(item);
  if (item && typeof item === 'object') {
    return Number(item.product_id ?? item.product?.id ?? item.product ?? item.id);
  }
  return NaN;
};

export function WishlistProvider({ children }) {
  const { user } = useAuth();
  const [ids, setIds] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchIds = useCallback(async () => {
    setLoading(true);
    try {
      if (user) {
        const res = await api.get('/accounts/wishlist/');
        const data = Array.isArray(res.data) ? res.data : res.data?.results || [];
        setIds(data.map(extractId).filter((n) => !isNaN(n)));
      } else {
        setIds(readLocalIds());
      }
    } catch {
      setIds(user ? [] : readLocalIds());
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchIds();
    const sync = () => fetchIds();
    window.addEventListener('wishlistUpdated', sync);
    window.addEventListener('storage', sync);
    window.addEventListener('focus', sync);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener('focus', sync);
      window.removeEventListener('wishlistUpdated', sync);

    };
  }, [fetchIds]);

  const isInWishlist = useCallback(
    (productId) => ids.includes(Number(productId)),
    [ids]
  );

  const toggleWishlist = useCallback(
    async (productId) => {
      const pid = Number(productId);
      if (!pid || isNaN(pid)) return false;

      if (user) {
        try {
          if (ids.includes(pid)) {
            await api.delete(`/accounts/wishlist/${pid}/`);
          } else {
            await api.post(`/accounts/wishlist/${pid}/`);
          }
          window.dispatchEvent(new Event('wishlistUpdated'));
          return true;
        } catch {
          return false;
        }
      }

      // مهمان
      const next = ids.includes(pid)
        ? ids.filter((id) => id !== pid)
        : [...ids, pid];
      writeLocalIds(next);
      return true;
    },
    [ids, user]
  );

  const value = useMemo(
    () => ({
      ids,
      loading,
      isInWishlist,
      toggleWishlist,
      refetch: fetchIds,
    }),
    [ids, loading, isInWishlist, toggleWishlist, fetchIds]
  );

  return (
    <WishlistContext.Provider value={value}>
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used within WishlistProvider');
  return ctx;
}