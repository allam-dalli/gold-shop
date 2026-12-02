import React, { useEffect, useRef } from 'react';
import { createChart, CandlestickSeries } from 'lightweight-charts';

export default function CandlestickChart({ data }) {
  const chartContainerRef = useRef();

  useEffect(() => {
    if (!chartContainerRef.current || !data || data.length === 0) return;

    try {
      const chart = createChart(chartContainerRef.current, {
        width: chartContainerRef.current.clientWidth,
        height: 380,
        layout: { background: { color: '#FFFFFF' }, textColor: '#6B7280' },
        grid: { vertLines: { color: '#F3F4F6' }, horzLines: { color: '#F3F4F6' } },
        rightPriceScale: { borderColor: '#E5E7EB' },
        timeScale: { borderColor: '#E5E7EB', timeVisible: true },
      });

      const candlestickSeries = chart.addSeries(CandlestickSeries, {
        upColor: '#2E7D5B', downColor: '#B91C1C',
        borderDownColor: '#B91C1C', borderUpColor: '#2E7D5B',
        wickDownColor: '#B91C1C', wickUpColor: '#2E7D5B',
      });

      const cleanData = data.filter(d => d.time && d.open && d.high && d.low && d.close);
      if (cleanData.length > 0) {
        candlestickSeries.setData(cleanData);
        chart.timeScale().fitContent();
      }

      const handleResize = () => {
        if (chartContainerRef.current) chart.applyOptions({ width: chartContainerRef.current.clientWidth });
      };
      window.addEventListener('resize', handleResize);

      return () => {
        window.removeEventListener('resize', handleResize);
        chart.remove();
      };
    } catch (err) {
      console.error("Chart error:", err);
    }
  }, [data]);

  return <div ref={chartContainerRef} className="w-full" />;
}