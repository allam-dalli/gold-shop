import { useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { mergeGuestData } from '../utils/mergeGuestData';

const MERGE_FLAG_KEY = 'guest_merge_done';

export default function useGuestMerge() {
  const { user } = useAuth();
  const runningRef = useRef(false);
  const lastUserIdRef = useRef(null);

  useEffect(() => {
    // خروج از حساب → پرچم را پاک کن تا لاگین بعدی دوباره merge کند
    if (!user) {
      sessionStorage.removeItem(MERGE_FLAG_KEY);
      lastUserIdRef.current = null;
      return;
    }

    const userId = String(user.id ?? user.pk ?? user.username ?? 'user');

    // قبلاً برای همین کاربر در همین mount پردازش شده
    if (lastUserIdRef.current === userId) return;

    // قبلاً در همین تب/session merge شده (بعد از reload)
    if (sessionStorage.getItem(MERGE_FLAG_KEY) === userId) {
      lastUserIdRef.current = userId;
      return;
    }

    if (runningRef.current) return;

    runningRef.current = true;
    lastUserIdRef.current = userId;

    (async () => {
      try {
        await mergeGuestData();
        sessionStorage.setItem(MERGE_FLAG_KEY, userId);
      } catch (err) {
        console.error('[useGuestMerge] خطا در همگام‌سازی داده‌های مهمان:', err);
      } finally {
        runningRef.current = false;
      }
    })();
  }, [user]);
}