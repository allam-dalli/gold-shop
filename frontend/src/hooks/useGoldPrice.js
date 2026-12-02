import { useState, useEffect } from 'react';
import api from '../services/api';

export default function useGoldPrice() {
  const [goldRate, setGoldRate] = useState(24906000); // مقدار پیش‌فرض
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRate = async () => {
      try {
        const res = await api.get('/blog/proxy-prices/');
        if (res.data?.gold?.gold18) {
          setGoldRate(res.data.gold.gold18);
        }
      } catch (err) {
        console.error('خطا در دریافت نرخ:', err);
      } finally {
        setLoading(false);
      }
    };
    
    fetchRate();
    const interval = setInterval(fetchRate, 60000); // هر دقیقه آپدیت
    return () => clearInterval(interval);
  }, []);

  return { goldRate, loading };
}