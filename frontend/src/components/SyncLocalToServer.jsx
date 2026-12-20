import { useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';

const WISHLIST_KEY = 'wishlist';
const COMPARE_KEY = 'compare';
const COMPARE_LEGACY_KEY = 'compare_list';
const MAX_COMPARE = 4;

const readLocalArray = (key) => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr.map((x) => Number(x)).filter((n) => !isNaN(n) && n > 0);
  } catch {
    return [];
  }
};

const dedupe = (ids) => {
  const seen = new Set();
  const out = [];
  for (const id of ids) {
    if (!seen.has(id)) {
      seen.add(id);
      out.push(id);
    }
  }
  return out;
};

const extractId = (item) => {
  if (typeof item === 'number') return item;
  if (typeof item === 'string') return Number(item);
  if (item && typeof item === 'object') {
    return Number(
      item.product_id ?? item.product?.id ?? item.product ?? item.id
    );
  }
  return NaN;
};

export default function SyncLocalToServer() {
  const { user } = useAuth();
  const ranRef = useRef(false);

  useEffect(() => {
    // خروج از حساب: پرچم را ریست کن تا لاگین بعدی دوباره sync کند
    if (!user) {
      ranRef.current = false;
      return;
    }

    // قبلاً در همین login session اجرا شده
    if (ranRef.current) return;

    // ورودی‌های لوکال
    const wishlistIds = readLocalArray(WISHLIST_KEY);
    const compareIds = dedupe([
      ...readLocalArray(COMPARE_KEY),
      ...readLocalArray(COMPARE_LEGACY_KEY),
    ]);

    // اگر چیزی برای merge نیست، اصلاً GET/event نزن (رفرش صفحه‌ی کاربر لاگین را ارزان کن)
    if (!wishlistIds.length && !compareIds.length) {
      ranRef.current = true;
      return;
    }

    ranRef.current = true;

    (async () => {
      const api = (await import('../services/api')).default;

      // ---------- WISHLIST ----------
      if (wishlistIds.length) {
        let serverIds = [];
        try {
          const res = await api.get('/accounts/wishlist/');
          const data = Array.isArray(res.data) ? res.data : res.data?.results || [];
          serverIds = data.map(extractId).filter((n) => !isNaN(n) && n > 0);
        } catch {
          // اگر GET خطا داد، POSTها را باز امتحان می‌کنیم
        }

        for (const pid of wishlistIds) {
          if (serverIds.includes(pid)) continue; // از قبل روی سرور بود
          try {
            await api.post(`/accounts/wishlist/${pid}/`);
            serverIds.push(pid);
          } catch {
            // خطای تک‌تک POST را ignore کن، کل فلو نشکند
          }
        }

        localStorage.removeItem(WISHLIST_KEY);
        window.dispatchEvent(new Event('wishlistUpdated'));
      }

      // ---------- COMPARE ----------
      if (compareIds.length) {
        let serverIds = [];
        try {
          const res = await api.get('/accounts/compare/');
          const data = Array.isArray(res.data) ? res.data : res.data?.results || [];
          serverIds = data.map(extractId).filter((n) => !isNaN(n) && n > 0);
        } catch {}

        for (const pid of compareIds) {
          if (serverIds.includes(pid)) continue;
          if (serverIds.length >= MAX_COMPARE) break; // سقف ۴ — اضافه‌ها رد می‌شوند
          try {
            await api.post(`/accounts/compare/${pid}/`);
            serverIds.push(pid);
          } catch {}
        }

        localStorage.removeItem(COMPARE_KEY);
        localStorage.removeItem(COMPARE_LEGACY_KEY);
        window.dispatchEvent(new Event('compareUpdated'));
      }
    })();
  }, [user]);

  return null; // این کامپوننت هیچ UI ندارد
}