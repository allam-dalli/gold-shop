import api from '../services/api';

const WISHLIST_KEY = 'wishlist';
const COMPARE_KEY = 'compare';
const COMPARE_LEGACY_KEY = 'compare_list';
const PRICE_ALERT_PREFIX = 'price_alert_';
const MAX_COMPARE = 4;

const fireUpdate = (name) => {
  window.dispatchEvent(new Event(name));
};

const safeReadArray = (key) => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
};

const safeReadPriceAlerts = () => {
  const alerts = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key || !key.startsWith(PRICE_ALERT_PREFIX)) continue;
    const productId = Number(key.slice(PRICE_ALERT_PREFIX.length));
    if (!productId || isNaN(productId)) continue;
    try {
      const parsed = JSON.parse(localStorage.getItem(key) || '{}');
      alerts.push({
        product_id: Number(parsed.product_id ?? productId),
        target_price: Number(parsed.target_price ?? parsed.price ?? 0),
        key,
      });
    } catch {
      alerts.push({ product_id: productId, target_price: 0, key });
    }
  }
  return alerts;
};

const extractId = (item) => {
  if (typeof item === 'number') return item;
  if (typeof item === 'string') return Number(item);
  if (item && typeof item === 'object') {
    return Number(item.product_id ?? item.product?.id ?? item.product ?? item.id);
  }
  return NaN;
};

export async function mergeGuestData() {
  const result = {
    wishlist: { added: 0, skipped: 0, failed: 0 },
    compare: { added: 0, skipped: 0, failed: 0, capped: false },
    priceAlerts: { added: 0, skipped: 0, failed: 0 },
  };

  // ==================== WISHLIST ====================
  const localWishlist = safeReadArray(WISHLIST_KEY)
    .map(Number)
    .filter((n) => !isNaN(n) && n > 0);

  if (localWishlist.length) {
    let serverIds = [];
    try {
      const res = await api.get('/accounts/wishlist/');
      const data = Array.isArray(res.data) ? res.data : res.data?.results || [];
      serverIds = data.map(extractId).filter((n) => !isNaN(n));
    } catch {
      // اگر GET خطا داد، سرور را خالی فرض می‌کنیم و POSTها را امتحان می‌کنیم
    }

    for (const pid of localWishlist) {
      if (serverIds.includes(pid)) {
        result.wishlist.skipped++;
        continue;
      }
      try {
        await api.post(`/accounts/wishlist/${pid}/`);
        result.wishlist.added++;
        serverIds.push(pid);
      } catch {
        result.wishlist.failed++;
      }
    }

    localStorage.removeItem(WISHLIST_KEY);
    fireUpdate('wishlistUpdated');
  }

  // ==================== COMPARE ====================
  const compareMain = safeReadArray(COMPARE_KEY);
  const compareLegacy = safeReadArray(COMPARE_LEGACY_KEY);
  const localCompare = Array.from(new Set([...compareMain, ...compareLegacy]))
    .map(Number)
    .filter((n) => !isNaN(n) && n > 0);

  if (localCompare.length) {
    let serverIds = [];
    try {
      const res = await api.get('/accounts/compare/');
      const data = Array.isArray(res.data) ? res.data : res.data?.results || [];
      serverIds = data.map(extractId).filter((n) => !isNaN(n));
    } catch {}

    for (const pid of localCompare) {
      if (serverIds.includes(pid)) {
        result.compare.skipped++;
        continue;
      }
      if (serverIds.length >= MAX_COMPARE) {
        result.compare.capped = true;
        break;
      }
      try {
        await api.post(`/accounts/compare/${pid}/`);
        result.compare.added++;
        serverIds.push(pid);
      } catch {
        result.compare.failed++;
      }
    }

    localStorage.removeItem(COMPARE_KEY);
    localStorage.removeItem(COMPARE_LEGACY_KEY);
    fireUpdate('compareUpdated');
  }

  // ==================== PRICE ALERTS ====================
  const localAlerts = safeReadPriceAlerts();

  if (localAlerts.length) {
    let serverProductIds = [];
    try {
      const res = await api.get('/accounts/price-alerts/');
      const data = Array.isArray(res.data) ? res.data : res.data?.results || [];
      serverProductIds = data
        .map((a) => Number(a.product_id ?? a.product?.id ?? a.product))
        .filter((n) => !isNaN(n));
    } catch {}

    for (const alert of localAlerts) {
      if (serverProductIds.includes(alert.product_id)) {
        result.priceAlerts.skipped++;
        localStorage.removeItem(alert.key);
        continue;
      }
      try {
        await api.post('/accounts/price-alerts/', {
          product_id: alert.product_id,
          target_price: alert.target_price,
        });
        result.priceAlerts.added++;
        serverProductIds.push(alert.product_id);
      } catch {
        result.priceAlerts.failed++;
      }
      localStorage.removeItem(alert.key);
    }

    fireUpdate('priceAlertsUpdated');
  }

  return result;
}