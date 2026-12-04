import { useEffect, useRef, useState } from 'react';

const formatFa = (num) => {
  if (num == null || isNaN(num)) return '۰';
  return Math.round(Number(num)).toLocaleString('fa-IR');
};

/**
 * end      : عدد نهایی
 * duration : مدت انیمیشن (ثانیه)
 * className: کلاس‌های tailwind
 */
export default function CountUp({ end = 0, duration = 1, className = '' }) {
  const target = Math.round(Number(end) || 0);
  const [display, setDisplay] = useState(0);
  const frameRef = useRef(null);
  const startRef = useRef(null);
  const fromRef = useRef(0);

  useEffect(() => {
    // اگر مقدار عوض شد، از عدد فعلی تا عدد جدید انیمیت کن
    const from = fromRef.current;
    const to = target;
    const durationMs = Math.max(0.2, Number(duration) || 1) * 1000;

    if (frameRef.current) cancelAnimationFrame(frameRef.current);
    startRef.current = null;

    // اگر اختلاف خیلی کم است، مستقیم بگذار
    if (from === to) {
      setDisplay(to);
      fromRef.current = to;
      return;
    }

    const tick = (now) => {
      if (startRef.current == null) startRef.current = now;
      const elapsed = now - startRef.current;
      const t = Math.min(1, elapsed / durationMs);
      // easeOutCubic
      const eased = 1 - Math.pow(1 - t, 3);
      const current = Math.round(from + (to - from) * eased);
      setDisplay(current);

      if (t < 1) {
        frameRef.current = requestAnimationFrame(tick);
      } else {
        fromRef.current = to;
      }
    };

    frameRef.current = requestAnimationFrame(tick);

    return () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
    };
  }, [target, duration]);

  return (
    <span className={className} dir="ltr">
      {formatFa(display)}
    </span>
  );
}