import React, { useEffect, useRef, useState } from 'react';

const formatFa = (n) => Math.floor(n).toLocaleString('fa-IR');

export default function AnimatedCounter({ end, duration = 2000, suffix = '' }) {
  const [hasStarted, setHasStarted] = useState(false);
  const [minWidth, setMinWidth] = useState(null);
  const elementRef = useRef(null);
  const spanRef = useRef(null);
  const measureRef = useRef(null);
  const displayRef = useRef(0);

  const target = Math.round(Number(end) || 0);
  const finalText = formatFa(target) + suffix;

  // ۱. اندازه‌گیری عرض واقعی متن نهایی (بدون tabular-nums، با همون فونت طبیعی)
  useEffect(() => {
    const measure = () => {
      if (measureRef.current) {
        const w = measureRef.current.getBoundingClientRect().width;
        if (w > 0) setMinWidth(w);
      }
    };
    measure();
    if (typeof document !== 'undefined' && document.fonts) {
      document.fonts.ready.then(measure);
    }
  }, [target, suffix]);

  // ۲. شروع انیمیشن وقتی وارد دید کاربر شد
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !hasStarted) {
          setHasStarted(true);
        }
      },
      { threshold: 0.1 }
    );
    if (elementRef.current) observer.observe(elementRef.current);
    return () => observer.disconnect();
  }, [hasStarted]);

  // ۳. انیمیشن ۶۰fps با DOM مستقیم (بدون React re-render)
  useEffect(() => {
    if (!hasStarted || !spanRef.current) return;

    let startTime = null;
    let rafId = null;

    const animate = (timestamp) => {
      if (startTime === null) startTime = timestamp;
      const progress = Math.min(timestamp - startTime, duration);
      const t = progress / duration;
      const eased = 1 - Math.pow(1 - t, 4);
      const current = Math.floor(eased * target);

      displayRef.current = current;
      spanRef.current.textContent = formatFa(current) + suffix;

      if (t < 1) {
        rafId = requestAnimationFrame(animate);
      } else {
        displayRef.current = target;
        spanRef.current.textContent = formatFa(target) + suffix;
      }
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [hasStarted, target, duration, suffix]);

  return (
    <span
      ref={elementRef}
      dir="rtl"
      style={{
        position: 'relative',
        display: 'inline-block',
        whiteSpace: 'nowrap',
      }}
    >
      {/* span مخفی برای اندازه‌گیری عرض نهایی */}
      <span
        ref={measureRef}
        aria-hidden="true"
        style={{
          position: 'absolute',
          visibility: 'hidden',
          pointerEvents: 'none',
          whiteSpace: 'nowrap',
          top: 0,
          right: 0,
        }}
      >
        {finalText}
      </span>

      {/* span اصلی که انیمیشن می‌شه */}
      <span
        ref={spanRef}
        style={{
          display: 'inline-block',
          minWidth: minWidth ? `${minWidth}px` : undefined,
          verticalAlign: 'baseline',
        }}
      >
        {formatFa(displayRef.current) + suffix}
      </span>
    </span>
  );
}