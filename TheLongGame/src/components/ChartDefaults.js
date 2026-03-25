import React, { useEffect, useRef } from 'react';
import { useApp } from '../hooks/useAppState';

// Re-export chart.js registration helper
export { default as ChartJS } from 'chart.js/auto';

// Chart default options factory — respects dark mode
export function useChartDefaults() {
  const { theme } = useApp();
  const isDark = theme === 'dark';
  const grid   = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)';
  const tick   = isDark ? '#5A5870' : '#9E9890';

  return {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    animation: { duration: 400 },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: isDark ? '#1A1D27' : '#fff',
        titleColor: isDark ? '#E8E6E0' : '#1A1714',
        bodyColor: isDark ? '#9A97A0' : '#6B6560',
        borderColor: isDark ? '#2E3348' : '#E0DBD0',
        borderWidth: 1,
        padding: 10,
        cornerRadius: 8,
      },
    },
    scales: {
      x: {
        grid: { color: grid },
        ticks: { color: tick, font: { size: 11 } },
      },
      y: {
        grid: { color: grid },
        ticks: {
          color: tick,
          font: { size: 11 },
          callback: v => fmtShortRaw(v),
        },
      },
    },
  };
}

function fmtShortRaw(n) {
  if (n >= 10000000) return '₹' + (n / 10000000).toFixed(1) + 'Cr';
  if (n >= 100000)   return '₹' + (n / 100000).toFixed(0) + 'L';
  if (n >= 1000)     return '₹' + (n / 1000).toFixed(0) + 'K';
  return n === 0 ? '₹0' : String(n);
}
