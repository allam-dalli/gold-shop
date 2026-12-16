import { useState, useEffect, useCallback, useMemo } from 'react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';

const LOCAL_KEY = 'compare';        // کلید اصلی برای مهمان
const LEGACY_KEY = 'compare_list';  // کلید قدیمی برای مهاجرت
const MAX_COMPARE = 4;

const fireUpdate = () => {
  window.dispatchEvent(new Event('compareUpdated'));
};

// خواندن IDها از localStorage برای مهمان (با مهاجرت از کلید قدیمی)
const readLocalIds = () => {
  try {
    let raw = localStorage.getItem(LOCAL_KEY);
    if (!raw) {
      const legacy = localStorage.getItem(LEGACY_KEY);
      if (legacy) {
        raw = legacy;
        localStorage.setItem(LOCAL_KEY, legacy);
        localStorage.removeItem(LEGACY_KEY);
      }
    }
    if (!raw) return [];
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr
      .map((x) => Number(x))
      .filter((n) => !isNaN(n) && n > 0);
  } catch {
    return [];
  }
};

const writeLocalIds = (ids) => {
  localStorage.setItem(LOCAL_KEY, JSON.stringify(ids));
  fireUpdate();
};

// استخراج product_id از شکل‌های مختلف پاسخ API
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

// استخراج آبجکت محصول جاسازی‌شده (اگر API آن را برگردانده باشد)
const extractEmbeddedProduct = (item) => {
  if (
    item &&
    typeof item === 'object' &&
    item.product &&
    typeof item.product === 'object'
  ) {
    return { ...item.product, id: item.product.id ?? item.product_id };
  }
  if (
    item &&
    typeof item === 'object' &&
    item.product_id &&
    (item.product_slug || item.product_name)
  ) {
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
  const [items, setItems] = useState([]);       // داده‌ی خام (از API یا آرایه‌ی ID برای مهمان)
  const [products, setProducts] = useState([]); // آبجکت کامل محصول برای CompareDrawer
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
        const data = Array.isArray(res.data)
          ? res.data
          : res.data?.results || [];
        setItems(data);
      } else {
        // مهمان: فقط localStorage — به‌صورت آرایه‌ی ID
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

  // ۲. ساخت آرایه‌ی محصولات کامل برای CompareDrawer
  useEffect(() => {
    if (!compareList.length) {
      setProducts([]);
      return;
    }

    // اول محصولات جاسازی‌شده در پاسخ API
    const embedded = items.map(extractEmbeddedProduct).filter(Boolean);
    const embeddedIds = embedded.map((p) => Number(p.id));
    const missing = compareList.filter((id) => !embeddedIds.includes(id));

    if (!missing.length) {
      setProducts(embedded);
      return;
    }

    // fallback: گرفتن از /products/ و فیلتر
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

  // ۳. افزودن — POST /accounts/compare/${productId}/ (بدون body)
  const add = useCallback(
    async (productOrId) => {
      const productId =
        typeof productOrId === 'object'
          ? Number(productOrId.id)
          : Number(productOrId);
      if (!productId || isNaN(productId)) return false;
      if (compareList.includes(productId)) return true;
      if (compareList.length >= MAX_COMPARE) return false;

      if (user) {
        try {
          await api.post(`/accounts/compare/${productId}/`);
          fireUpdate();
          return true;
        } catch {
          return false;
        }
      }

      // مهمان: localStorage
      writeLocalIds([...compareList, productId]);
      return true;
    },
    [user, compareList]
  );

  // ۴. حذف — DELETE /accounts/compare/${productId}/
  const remove = useCallback(
    async (productOrId) => {
      const productId =
        typeof productOrId === 'object'
          ? Number(productOrId.id)
          : Number(productOrId);
      if (!productId || isNaN(productId)) return false;

      if (user) {
        try {
          await api.delete(`/accounts/compare/${productId}/`);
          fireUpdate();
          return true;
        } catch {
          return false;
        }
      }

      writeLocalIds(compareList.filter((id) => id !== productId));
      return true;
    },
    [user, compareList]
  );

  // ۵. toggle
  const toggleCompare = useCallback(
    async (productOrId) => {
      const productId =
        typeof productOrId === 'object'
          ? Number(productOrId.id)
          : Number(productOrId);
      if (compareList.includes(productId)) {
        return await remove(productOrId);
      }
      return await add(productOrId);
    },
    [compareList, add, remove]
  );

  // ۶. پاک کردن همه — حلقه‌ی DELETE روی هر product_id (بدون endpoint /clear/)
  const clearCompare = useCallback(async () => {
    if (user) {
      const ids = [...compareList];
      await Promise.all(
        ids.map(async (id) => {
          try {
            await api.delete(`/accounts/compare/${id}/`);
          } catch {
            // ignore individual errors
          }
        })
      );
      fireUpdate();
    } else {
      writeLocalIds([]);
    }
  }, [user, compareList]);

  return {
    compareList,
    ids: compareList,
    products,
    loading,
    isInCompare,
    add,
    remove,
    toggleCompare,
    clearCompare,
    refetch: fetchItems,
  };
}