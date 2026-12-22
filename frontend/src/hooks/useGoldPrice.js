import { useState, useEffect } from 'react';
import { getGoldPrices } from '../services/goldPrices';

export default function useGoldPrice() {
  const [goldRate, setGoldRate] = useState(24906000);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const fetchRate = async () => {
      try {
        const data = await getGoldPrices();
        if (!cancelled && data?.gold?.gold18) {
          setGoldRate(data.gold.gold18);
        }
      } catch (err) {
        if (!cancelled) console.error('خطا در دریافت نرخ:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchRate();
    const interval = setInterval(fetchRate, 60000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  return { goldRate, loading };
}
