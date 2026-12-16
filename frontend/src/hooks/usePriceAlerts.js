import { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';

const LOCAL_PREFIX = 'price_alert_';

const firePriceAlertsUpdated = () => {
  window.dispatchEvent(new Event('priceAlertsUpdated'));
};

const extractFirstImage = (images) => {
  if (!Array.isArray(images) || !images.length) return '';
  const first = images[0];
  if (typeof first === 'string') return first;
  return first?.image_url || first?.url || first?.image || first?.src || '';
};

const readLocalAlerts = () => {
  const list = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key || !key.startsWith(LOCAL_PREFIX)) continue;

    const productId = Number(key.slice(LOCAL_PREFIX.length));
    try {
      const raw = localStorage.getItem(key);
      const parsed = raw ? JSON.parse(raw) : {};
      list.push({
        id: key,
        product_id: parsed.product_id ?? productId,
        product_slug: parsed.product_slug || '',
        product_name: parsed.product_name || `محصول #${productId}`,
        product_image: parsed.product_image || '',
        target_price: parsed.target_price ?? parsed.price ?? 0,
        created_at: parsed.created_at || null,
        _local: true,
      });
    } catch {
      list.push({
        id: key,
        product_id: productId,
        product_slug: '',
        product_name: `محصول #${productId}`,
        product_image: '',
        target_price: 0,
        created_at: null,
        _local: true,
      });
    }
  }
  return list;
};

export default function usePriceAlerts() {
  const { user } = useAuth();
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchAlerts = useCallback(async () => {
    if (user) {
      setLoading(true);
      try {
        const res = await api.get('/accounts/price-alerts/');
        const data = Array.isArray(res.data) ? res.data : res.data?.results || [];
        setAlerts(data);
      } catch {
        setAlerts([]);
      } finally {
        setLoading(false);
      }
    } else {
      setAlerts(readLocalAlerts());
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchAlerts();

    const sync = () => fetchAlerts();
    window.addEventListener('priceAlertsUpdated', sync);
    window.addEventListener('storage', sync);
    window.addEventListener('focus', sync);

    return () => {
      window.removeEventListener('priceAlertsUpdated', sync);
      window.removeEventListener('storage', sync);
      window.removeEventListener('focus', sync);
    };
  }, [fetchAlerts]);

  const addAlert = useCallback(
    async (productOrId, targetPrice) => {
      const isObj = productOrId && typeof productOrId === 'object';
      const productId = isObj ? productOrId.id : productOrId;

      // کاربر لاگین: فقط API — هیچ localStorage
      if (user) {
        const res = await api.post('/accounts/price-alerts/', {
          product_id: productId,
          target_price: Number(targetPrice),
        });
        firePriceAlertsUpdated();
        return res.data;
      }

      // مهمان: فقط localStorage
      const key = `${LOCAL_PREFIX}${productId}`;
      const payload = {
        product_id: productId,
        product_slug: isObj ? productOrId.slug || '' : '',
        product_name: isObj ? productOrId.name || `محصول #${productId}` : `محصول #${productId}`,
        product_image: isObj ? extractFirstImage(productOrId.images) : '',
        target_price: Number(targetPrice),
        created_at: new Date().toISOString(),
      };
      localStorage.setItem(key, JSON.stringify(payload));
      firePriceAlertsUpdated();
      return { id: key, ...payload, _local: true };
    },
    [user]
  );

  const removeAlert = useCallback(
    async (alert) => {
      if (!alert) return;

      // کاربر لاگین: فقط DELETE به API — هیچ دست‌زدنی به localStorage
      if (user) {
        const id = typeof alert === 'object' ? alert.id : alert;
        await api.delete(`/accounts/price-alerts/${id}/`);
        firePriceAlertsUpdated();
        return;
      }

      // مهمان: حذف از localStorage
      let key;
      if (typeof alert === 'string') {
        key = alert.startsWith(LOCAL_PREFIX) ? alert : `${LOCAL_PREFIX}${alert}`;
      } else {
        const productId = alert.product_id ?? alert.product;
        key =
          alert._local && typeof alert.id === 'string'
            ? alert.id
            : `${LOCAL_PREFIX}${productId}`;
      }
      localStorage.removeItem(key);
      firePriceAlertsUpdated();
    },
    [user]
  );

  const findAlertForProduct = useCallback(
    (productId) => {
      if (productId == null) return null;
      return (
        alerts.find((a) => {
          const pid = a.product_id ?? a.product?.id ?? a.product;
          return Number(pid) === Number(productId);
        }) || null
      );
    },
    [alerts]
  );

  return {
    alerts,
    loading,
    addAlert,
    removeAlert,
    findAlertForProduct,
    refetch: fetchAlerts,
  };
}