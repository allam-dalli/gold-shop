import { createContext, useContext, useState, useEffect } from 'react';

const WishlistContext = createContext();

export function WishlistProvider({ children }) {
  const [ids, setIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('wishlist') || '[]');
    } catch {
      return [];
    }
  });

  // هر تغییر، localStorage را آپدیت و رویداد را dispatch می‌کند
  const persist = (next) => {
    try {
      localStorage.setItem('wishlist', JSON.stringify(next));
      window.dispatchEvent(new Event('wishlistUpdated'));
    } catch {}
  };

  const toggleWishlist = (id) => {
    setIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      persist(next);
      return next;
    });
  };

  const isInWishlist = (id) => ids.includes(id);

  // اگر ProductCard یا جای دیگر localStorage را عوض کرد، اینجا sync شود
  useEffect(() => {
    const sync = () => {
      try {
        const stored = JSON.parse(localStorage.getItem('wishlist') || '[]');
        setIds((prev) => (JSON.stringify(prev) === JSON.stringify(stored) ? prev : stored));
      } catch {}
    };
    window.addEventListener('wishlistUpdated', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('wishlistUpdated', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return (
    <WishlistContext.Provider value={{ ids, toggleWishlist, isInWishlist }}>
      {children}
    </WishlistContext.Provider>
  );
}

export const useWishlist = () => useContext(WishlistContext);