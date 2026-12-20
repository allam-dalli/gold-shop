import React, { useEffect, useRef } from 'react';

const formatFa = (n) => Math.floor(n).toLocaleString('fa-IR');

export default function AnimatedCounter({ end, duration = 2000, suffix = '' }) {
  const elementRef = useRef(null);
  const spanRef = useRef(null);

  const target = Math.round(Number(end) || 0);
  const finalDigits = formatFa(target);
  const finalText = finalDigits + suffix;

  useEffect(() => {
    const element = elementRef.current;
    const output = spanRef.current;
    if (!element || !output) return;

    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion || duration <= 0) {
      output.textContent = finalDigits;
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
      const shouldUpdate = timestamp - lastUpdateTime >= 33 || progress >= 1;

      if (shouldUpdate) {
        const eased = 1 - Math.pow(1 - progress, 4);
        const value = progress >= 1 ? target : Math.floor(eased * target);

        if (value !== lastValue) {
          output.textContent = formatFa(value);
          lastValue = value;
        }

        lastUpdateTime = timestamp;
      }

      if (progress < 1) {
        rafId = requestAnimationFrame(animate);
      } else if (output.textContent !== finalDigits) {
        output.textContent = finalDigits;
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
  }, [duration, finalDigits, target]);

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

      <span
        style={{
          gridArea: '1 / 1',
          display: 'inline-flex',
          direction: 'rtl',
          alignItems: 'baseline',
          whiteSpace: 'nowrap',
        }}
      >
        <span
          ref={spanRef}
          style={{
            display: 'inline-block',
            whiteSpace: 'nowrap',
            letterSpacing: '-0.02em',
          }}
        >
          {formatFa(0)}
        </span>
        {suffix && <span>{suffix}</span>}
      </span>
    </span>
  );
}
