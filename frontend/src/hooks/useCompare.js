import { useState, useEffect, useCallback, useMemo } from 'react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';

const LOCAL_KEY = 'compare';        // کلید اصلی (هم‌نام با هوک قبلی)
const LEGACY_KEY = 'compare_list';  // کلید قدیمی که ProductCard/Product استفاده می‌کردند
const MAX_COMPARE = 4;

const fireUpdate = () => {
  window.dispatchEvent(new Event('compareUpdated'));
};

const readLocalIds = () => {
  try {
    // ۱. کلید اصلی
    const raw = localStorage.getItem(LOCAL_KEY);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr) && arr.length) {
        return arr.map(Number).filter((n) => !isNaN(n));
      }
    }
    // ۲. مهاجرت از کلید قدیمی (یک‌بار)
    const legacy = localStorage.getItem(LEGACY_KEY);
    if (legacy) {
      const arr = JSON.parse(legacy);
      if (Array.isArray(arr) && arr.length) {
        localStorage.setItem(LOCAL_KEY, JSON.stringify(arr));
        localStorage.removeItem(LEGACY_KEY);
        return arr.map(Number).filter((n) => !isNaN(n));
      }
    }
    return [];
  } catch {
    return [];
  }
};

const writeLocalIds = (ids) => {
  localStorage.setItem(LOCAL_KEY, JSON.stringify(ids));
  fireUpdate();
};

const extractId = (item) => {
  if (typeof item === 'number') return item;
  if (typeof item === 'string') return Number(item);
  return Number(item?.product_id ?? item?.product?.id ?? item?.product);
};

const extractProduct = (item) => {
  // اگر محصول کامل جاسازی شده
  if (item?.product && typeof item.product === 'object') {
    return { ...item.product, id: item.product.id ?? item.product_id };
  }
  // اگر فیلدهای تخت برگردانده شده
  if (item?.product_id && (item.product_slug || item.product_name)) {
    return {
      id: item.product_id,
      slug: item.product_slug,
      name: item.product_name,
      main_image: item.product_image,
    };
  }
  return null;
};

export default function useCompare() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);       // آیتم‌های خام (از API یا آرایه‌ی ID برای مهمان)
  const [products, setProducts] = useState([]); // محصولات کامل برای CompareDrawer
  const [loading, setLoading] = useState(true);

  // استخراج IDهای یکتا
  const compareList = useMemo(() => {
    const out = [];
    for (const it of items) {
      const id = extractId(it);
      if (id && !isNaN(id) && !out.includes(id)) out.push(id);
    }
    return out;
  }, [items]);

  // ۱. دریافت لیست
  const fetchItems = useCallback(async () => {
    setLoading(true);
    try {
      if (user) {
        const res = await api.get('/accounts/compare/');
        const data = Array.isArray(res.data) ? res.data : res.data?.results || [];
        setItems(data);
      } else {
        setItems(readLocalIds());
      }
    } catch {
      setItems(user ? [] : readLocalIds());
    } finally {
      setLoading(false);
    }
  }, [user]);

  // سینک با رویدادها
  useEffect(() => {
    fetchItems();
    const sync = () => fetchItems();
    window.addEventListener('compareUpdated', sync);
    window.addEventListener('storage', sync);
    window.addEventListener('focus', sync);
    return () => {
      window.removeEventListener('compareUpdated', sync);
      window.removeEventListener('storage', sync);
      window.removeEventListener('focus', sync);
    };
  }, [fetchItems]);

  // ۲. آماده‌سازی محصولات کامل
  useEffect(() => {
    if (!compareList.length) {
      setProducts([]);
      return;
    }

    // اول تلاش با محصولات جاسازی‌شده
    const embedded = items.map(extractProduct).filter(Boolean);
    const embeddedIds = embedded.map((p) => p.id);
    const missing = compareList.filter((id) => !embeddedIds.includes(id));

    if (!missing.length) {
      setProducts(embedded);
      return;
    }

    // fallback: گرفتن همه‌ی محصولات و فیلتر (برای مهمان که فقط ID داریم، یا API که product کامل نمی‌دهد)
    let cancelled = false;
    (async () => {
      try {
        const res = await api.get('/products/');
        const all = res.data.results || res.data || [];
        if (!cancelled) {
          setProducts([
            ...embedded,
            ...all.filter((p) => missing.includes(Number(p.id))),
          ]);
        }
      } catch {
        if (!cancelled) setProducts(embedded);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [compareList, items]);

  const isInCompare = useCallback(
    (productId) => compareList.includes(Number(productId)),
    [compareList]
  );

  // ۳. افزودن
  const add = useCallback(
    async (productOrId) => {
      const productId =
        typeof productOrId === 'object' ? productOrId.id : Number(productOrId);
      if (!productId || isNaN(productId)) return false;
      if (compareList.includes(productId)) return true;
      if (compareList.length >= MAX_COMPARE) return false;

      if (user) {
        try {
          // 🔧 اگر بک‌اندت product_id را در URL می‌خواهد:
          //    await api.post(`/accounts/compare/${productId}/`);
          await api.post('/accounts/compare/', { product_id: productId });
          fireUpdate();
          return true;
        } catch {
          return false;
        }
      }

      // مهمان: فقط localStorage
      writeLocalIds([...compareList, productId]);
      return true;
    },
    [user, compareList]
  );

  // ۴. حذف
  const remove = useCallback(
    async (productOrId) => {
      const productId =
        typeof productOrId === 'object' ? productOrId.id : Number(productOrId);
      if (!productId || isNaN(productId)) return;

      if (user) {
        // 🔧 اگر بک‌اندت فقط با product_id در URL حذف می‌کند:
        //    await api.delete(`/accounts/compare/${productId}/`);
        const item = items.find((it) => extractId(it) === productId);
        const pk = item?.id ?? item?.pk;
        try {
          if (pk != null) await api.delete(`/accounts/compare/${pk}/`);
          else await api.delete(`/accounts/compare/${productId}/`);
          fireUpdate();
        } catch {}
      } else {
        writeLocalIds(compareList.filter((id) => id !== productId));
      }
    },
    [user, items, compareList]
  );

  // ۵. toggle — سازگار با امضای قبلی (true اگر موفق)
  const toggleCompare = useCallback(
    async (productOrId) => {
      const productId =
        typeof productOrId === 'object' ? productOrId.id : Number(productOrId);
      if (compareList.includes(productId)) {
        await remove(productOrId);
        return true;
      }
      return await add(productOrId);
    },
    [compareList, add, remove]
  );

  // ۶. پاک کردن همه
  const clearCompare = useCallback(async () => {
    if (user) {
      try {
        await api.delete('/accounts/compare/clear/');
        fireUpdate();
      } catch {
        // fallback: حذف تکی
        for (const it of items) {
          const pk = it?.id ?? it?.pk;
          const pid = extractId(it);
          try {
            if (pk != null) await api.delete(`/accounts/compare/${pk}/`);
            else if (pid) await api.delete(`/accounts/compare/${pid}/`);
          } catch {}
        }
        fireUpdate();
      }
    } else {
      writeLocalIds([]);
    }
  }, [user, items]);

  return {
    compareList,   // آرایه‌ی IDها (سازگار با امضای قبلی)
    ids: compareList,
    products,      // محصولات کامل برای CompareDrawer
    loading,
    isInCompare,
    add,
    remove,
    toggleCompare, // سازگار با امضای قبلی
    clearCompare,  // سازگار با امضای قبلی
    refetch: fetchItems,
  };
}