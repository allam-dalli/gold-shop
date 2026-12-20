import React from 'react';

const formatFa = (n) => Math.floor(n).toLocaleString('fa-IR');

export default function AnimatedCounter({ end, suffix = '' }) {
  const target = Math.round(Number(end) || 0);
  const finalText = formatFa(target) + suffix;

  // نسخه آزمایشی: ساختار و فضای رزروشده حفظ شده، فقط انیمیشن حذف شده است.
  return (
    <span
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
          display: 'inline-block',
          whiteSpace: 'nowrap',
          verticalAlign: 'baseline',
        }}
      >
        {finalText}
      </span>
    </span>
  );
}
