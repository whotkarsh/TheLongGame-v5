// ── Number formatters ──────────────────────────────────────────────────────
export function fmtShort(n) {
  n = Math.round(n);
  if (isNaN(n) || n === 0) return '₹0';
  if (n < 0) return '-' + fmtShort(-n);
  if (n >= 10000000) return '₹' + (n / 10000000).toFixed(2) + 'Cr';
  if (n >= 100000)   return '₹' + (n / 100000).toFixed(2) + 'L';
  if (n >= 1000)     return '₹' + (n / 1000).toFixed(1) + 'K';
  return '₹' + n.toLocaleString('en-IN');
}

export function fmtFull(n) {
  return '₹' + Math.round(Math.max(0, n)).toLocaleString('en-IN');
}

export function fmtMonths(m) {
  const y = Math.floor(m / 12), mo = m % 12;
  if (y === 0) return mo + 'mo';
  if (mo === 0) return y + 'yr';
  return y + 'yr ' + mo + 'mo';
}

// ── Financial math ─────────────────────────────────────────────────────────
export function sipFV(monthlyAmount, annualRate, years) {
  if (monthlyAmount <= 0 || years <= 0) return 0;
  if (annualRate <= 0) return monthlyAmount * years * 12;
  const r = annualRate / 12;
  const n = years * 12;
  return monthlyAmount * ((Math.pow(1 + r, n) - 1) / r) * (1 + r);
}

export function lumpFV(principal, annualRate, years) {
  return principal * Math.pow(1 + annualRate, years);
}

export function calcEMI(principal, annualRatePct, years) {
  if (principal <= 0 || years <= 0) return 0;
  if (annualRatePct <= 0) return principal / (years * 12);
  const r = annualRatePct / 12 / 100;
  const n = years * 12;
  return principal * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1);
}

export function stepUpSipFV(monthlySIP, annualStepUpRate, annualReturnRate, years) {
  let corpus = 0;
  let currentSIP = monthlySIP;
  const monthlyRate = annualReturnRate / 12;
  for (let y = 0; y < years; y++) {
    for (let m = 0; m < 12; m++) {
      corpus = (corpus + currentSIP) * (1 + monthlyRate);
    }
    currentSIP *= (1 + annualStepUpRate);
  }
  return corpus;
}

// ── localStorage helpers ───────────────────────────────────────────────────
export function lsGet(key, fallback = null) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch { return fallback; }
}

export function lsSet(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { if (process.env.NODE_ENV === 'development') console.warn(`[localStorage] Failed to set ${key}:`, e.message); }
}

// ── XIRR (Newton-Raphson) ───────────────────────────────────────────────────
export function xirrNR(cashflows, guess = 0.12) {
  let r = guess;
  for (let i = 0; i < 120; i++) {
    let f = 0, df = 0;
    cashflows.forEach(cf => {
      const d = Math.pow(1 + r, cf.t);
      f  += cf.amt / d;
      df -= cf.t * cf.amt / (d * (1 + r));
    });
    if (Math.abs(df) < 1e-14) break;
    const nr = r - f / df;
    if (Math.abs(nr - r) < 1e-9) { r = nr; break; }
    r = (r + nr) / 2;
    if (r < -0.999) r = 0.01;
  }
  return r;
}

export function computeSipXIRR(monthlySIP, cagrDecimal, years, stepRate = 0) {
  const flows = [];
  let curSIP = monthlySIP;
  for (let y = 1; y <= years; y++) {
    for (let m = 1; m <= 12; m++) {
      flows.push({ t: ((y - 1) * 12 + (m - 1)) / 12, amt: -curSIP });
    }
    if (y < years) curSIP *= (1 + stepRate);
  }
  const fv = stepRate > 0
    ? (() => { let c = 0, s = monthlySIP, mr = cagrDecimal / 12; for (let y2 = 0; y2 < years; y2++) { for (let m2 = 0; m2 < 12; m2++) c = (c + s) * (1 + mr); s *= (1 + stepRate); } return c; })()
    : monthlySIP * ((Math.pow(1 + cagrDecimal / 12, years * 12) - 1) / (cagrDecimal / 12)) * (1 + cagrDecimal / 12);
  flows.push({ t: years, amt: fv });
  return xirrNR(flows, cagrDecimal);
}

// ── Tax Regime Utilities ───────────────────────────────────────────────────

// New regime slabs FY 2025-26 (post Budget 2025)
const NEW_SLABS = [
  { limit: 400000,  rate: 0 },
  { limit: 800000,  rate: 0.05 },
  { limit: 1200000, rate: 0.10 },
  { limit: 1600000, rate: 0.15 },
  { limit: 2000000, rate: 0.20 },
  { limit: 2400000, rate: 0.25 },
  { limit: Infinity, rate: 0.30 },
];

// Old regime slabs
const OLD_SLABS = [
  { limit: 250000,  rate: 0 },
  { limit: 500000,  rate: 0.05 },
  { limit: 1000000, rate: 0.20 },
  { limit: Infinity, rate: 0.30 },
];

// Calculate tax for a given income and regime
export function calcTax(income, regime = 'new') {
  const slabs = regime === 'new' ? NEW_SLABS : OLD_SLABS;
  let tax = 0, prev = 0;
  for (const slab of slabs) {
    if (income <= prev) break;
    const taxable = Math.min(income, slab.limit) - prev;
    tax += taxable * slab.rate;
    prev = slab.limit;
    if (slab.limit === Infinity) break;
  }
  // 87A rebate
  if (regime === 'new' && income <= 1200000) tax = 0;
  if (regime === 'old' && income <= 500000)  tax = 0;
  // Marginal relief — tax must not exceed income above rebate threshold
  if (regime === 'new' && income > 1200000) tax = Math.min(tax, income - 1200000);
  if (regime === 'old' && income > 500000)  tax = Math.min(tax, income - 500000);
  // 4% cess
  return Math.round(tax * 1.04);
}

// Get marginal slab rate for a given income and regime
export function getMarginalSlab(income, regime = 'new') {
  if (!income || income <= 0) return 0;
  const slabs = regime === 'new' ? NEW_SLABS : OLD_SLABS;
  let prev = 0;
  for (const slab of slabs) {
    if (income <= slab.limit) {
      // Edge case: if 87A rebate applies, effective rate is 0
      if (regime === 'new' && income <= 1200000) return 0;
      if (regime === 'old' && income <= 500000)  return 0;
      return slab.rate;
    }
    prev = slab.limit;
  }
  return 0.30;
}

// Get slab label for display
export function getSlabLabel(income, regime = 'new') {
  const rate = getMarginalSlab(income, regime);
  if (rate === 0) return { rate: 0, label: 'No tax (87A rebate applies)' };
  return { rate, label: `${Math.round(rate * 100)}% slab` };
}

// ── Misc ───────────────────────────────────────────────────────────────────
export function clamp(val, min, max) {
  return Math.min(Math.max(val, min), max);
}

export const CURRENT_FY = 'FY 2025–26';
