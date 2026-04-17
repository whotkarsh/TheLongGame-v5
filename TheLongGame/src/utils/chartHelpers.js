// Resolve a CSS custom property to its computed value (for Chart.js which can't parse var())
export function cssVar(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

// Shared chart options factory — respects dark mode
export function chartOpts(isDark) {
  const grid = isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)';
  return {
    responsive: true, maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    animation: { duration: 300 },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: cssVar('--surface'),
        titleColor: cssVar('--text'),
        bodyColor:  cssVar('--text2'),
        borderColor:cssVar('--border'),
        borderWidth: 1, padding: 10, cornerRadius: 8,
        callbacks: { label: ctx => ' ' + ctx.dataset.label + ': ' + fmtShortAxis(ctx.raw) },
      },
    },
    scales: {
      x: { grid: { color: grid }, ticks: { color: cssVar('--text3'), font: { size: 11 } } },
      y: { grid: { color: grid }, ticks: { color: cssVar('--text3'), font: { size: 11 }, callback: v => fmtShortAxis(v) } },
    },
  };
}

export function fmtShortAxis(n) {
  if (n >= 10000000) return '₹' + (n / 10000000).toFixed(1) + 'Cr';
  if (n >= 100000)   return '₹' + (n / 100000).toFixed(0) + 'L';
  if (n >= 1000)     return '₹' + (n / 1000).toFixed(0) + 'K';
  return n === 0 ? '0' : String(Math.round(n));
}
