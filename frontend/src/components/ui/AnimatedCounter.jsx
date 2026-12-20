import React, { useEffect, useRef, useState } from 'react';

const formatFa = (n) => Math.floor(n).toLocaleString('fa-IR');

export default function AnimatedCounter({ end, duration = 2000, suffix = '' }) {
  const [hasStarted, setHasStarted] = useState(false);
  const elementRef = useRef(null);
  const spanRef = useRef(null);

  const target = Math.round(Number(end) || 0);
  const finalText = formatFa(target) + suffix;

  // شروع شمارش وقتی کامپوننت وارد محدوده دید کاربر شد
  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setHasStarted(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // انیمیشن با requestAnimationFrame و بدون re-render در هر فریم
  useEffect(() => {
    if (!hasStarted || !spanRef.current) return;

    let startTime = null;
    let rafId = null;

    const animate = (timestamp) => {
      if (startTime === null) startTime = timestamp;

      const progress = Math.min(timestamp - startTime, duration);
      const t = duration > 0 ? progress / duration : 1;
      const eased = 1 - Math.pow(1 - t, 4);
      const current = Math.floor(eased * target);
      const nextText = formatFa(current) + suffix;

      // فقط وقتی متن واقعاً تغییر کرده باشد، DOM را به‌روزرسانی کن
      if (spanRef.current.textContent !== nextText) {
        spanRef.current.textContent = nextText;
      }

      if (t < 1) {
        rafId = requestAnimationFrame(animate);
      } else if (spanRef.current.textContent !== finalText) {
        spanRef.current.textContent = finalText;
      }
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [hasStarted, target, duration, suffix, finalText]);

  return (
    <span
      ref={elementRef}
      dir="rtl"
      style={{
        position: 'relative',
        display: 'inline-grid',
        whiteSpace: 'nowrap',
      }}
    >
      {/* متن نامرئی فقط فضای عدد نهایی را رزرو می‌کند؛ بدون اندازه‌گیری JS */}
      <span
        aria-hidden="true"
        style={{
          gridArea: '1 / 1',
          visibility: 'hidden',
          pointerEvents: 'none',
          whiteSpace: 'nowrap',
        }}
      >
        {finalText}
      </span>

      {/* عدد متحرک دقیقاً روی فضای رزروشده نمایش داده می‌شود */}
      <span
        ref={spanRef}
        style={{
          gridArea: '1 / 1',
          display: 'inline-block',
          whiteSpace: 'nowrap',
          verticalAlign: 'baseline',
        }}
      >
        {formatFa(0) + suffix}
      </span>
    </span>
  );
}
