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

  // ✅ هر وقت ids عوض شد، localStorage را آپدیت و event را dispatch کن
  // اما اگر localStorage از قبل همان مقدار است، کاری نکن (جلوگیری از حلقه)
  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('wishlist') || '[]');
      if (JSON.stringify(stored) === JSON.stringify(ids)) return;
      localStorage.setItem('wishlist', JSON.stringify(ids));
      window.dispatchEvent(new Event('wishlistUpdated'));
    } catch {}
  }, [ids]);

  const toggleWishlist = (id) => {
    setIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const isInWishlist = (id) => ids.includes(id);

  // ✅ اگر ProductCard مستقیم localStorage را عوض کرد، اینجا sync شو
  useEffect(() => {
    const sync = () => {
      try {
        const stored = JSON.parse(localStorage.getItem('wishlist') || '[]');
        setIds((prev) =>
          JSON.stringify(prev) === JSON.stringify(stored) ? prev : stored
        );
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