import React, { useEffect, useRef } from 'react';

const formatFa = (n) => Math.floor(n).toLocaleString('fa-IR');

export default function AnimatedCounter({ end, duration = 2000, suffix = '' }) {
  const elementRef = useRef(null);
  const spanRef = useRef(null);

  const target = Math.round(Number(end) || 0);
  const finalText = formatFa(target) + suffix;

  useEffect(() => {
    const element = elementRef.current;
    const output = spanRef.current;
    if (!element || !output) return;

    // احترام به تنظیم کاهش حرکت سیستم‌عامل
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion || duration <= 0) {
      output.textContent = finalText;
      return;
    }

    let rafId = null;
    let observer = null;
    let startTime = null;
    let lastUpdateTime = 0;
    let lastValue = -1;
    let cancelled = false;

    const animate = (timestamp) => {
      if (cancelled) return;
      if (startTime === null) startTime = timestamp;

      const elapsed = Math.min(timestamp - startTime, duration);
      const progress = elapsed / duration;

      // حداکثر حدود 30 به‌روزرسانی در ثانیه؛ انیمیشن روان با محاسبه و Layout کمتر
      const shouldUpdate = timestamp - lastUpdateTime >= 33 || progress >= 1;
      if (shouldUpdate) {
        const eased = 1 - Math.pow(1 - progress, 4);
        const value = progress >= 1 ? target : Math.floor(eased * target);

        if (value !== lastValue) {
          output.textContent = formatFa(value) + suffix;
          lastValue = value;
        }

        lastUpdateTime = timestamp;
      }

      if (progress < 1) {
        rafId = requestAnimationFrame(animate);
      } else if (output.textContent !== finalText) {
        output.textContent = finalText;
      }
    };

    observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer?.disconnect();
          rafId = requestAnimationFrame(animate);
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(element);

    return () => {
      cancelled = true;
      observer?.disconnect();
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [duration, finalText, suffix, target]);

  return (
    <span
      ref={elementRef}
      dir="ltr"
      style={{
        position: 'relative',
        display: 'inline-grid',
        whiteSpace: 'nowrap',
        fontVariantNumeric: 'tabular-nums',
      }}
    >
      <span
        aria-hidden="true"
        style={{
          gridArea: '1 / 1',
          direction: 'ltr',
          unicodeBidi: 'isolate',
          visibility: 'hidden',
          pointerEvents: 'none',
          whiteSpace: 'nowrap',
        }}
      >
        {finalText}
      </span>

      <span
        ref={spanRef}
        style={{
          gridArea: '1 / 1',
          direction: 'ltr',
          unicodeBidi: 'isolate',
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
