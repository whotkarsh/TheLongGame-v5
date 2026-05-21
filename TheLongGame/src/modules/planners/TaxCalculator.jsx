import React, { useState, useMemo, useEffect } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import ResetButton from '../../components/ResetButton';
import ConceptCard from '../../components/ConceptCard';
import AnimatedNumber from '../../components/AnimatedNumber';
import { lsGet, lsSet, fmtShort, fmtFull } from '../../utils/finance';
import { useApp } from '../../hooks/useAppState';

const LS = 'tlg_tax_v1';
const LTCG_EQ_EXEMPT = 125000; // ₹1.25L/yr exempt on equity LTCG

// ── Slab tables ───────────────────────────────────────────────────────────────
// New regime: identical for FY 2025-26 (IT Act 1961 + FA 2025) and FY 2026-27 (IT Act 2025)
const NEW_SLABS = [
  { from: 0,       to: 400000,   rate: 0,    label: '₹0 – ₹4L'    },
  { from: 400000,  to: 800000,   rate: 0.05, label: '₹4L – ₹8L'   },
  { from: 800000,  to: 1200000,  rate: 0.10, label: '₹8L – ₹12L'  },
  { from: 1200000, to: 1600000,  rate: 0.15, label: '₹12L – ₹16L' },
  { from: 1600000, to: 2000000,  rate: 0.20, label: '₹16L – ₹20L' },
  { from: 2000000, to: 2400000,  rate: 0.25, label: '₹20L – ₹24L' },
  { from: 2400000, to: Infinity, rate: 0.30, label: 'Above ₹24L'  },
];
const OLD_SLABS_GEN = [ // Below 60
  { from: 0,       to: 250000,   rate: 0,    label: '₹0 – ₹2.5L'  },
  { from: 250000,  to: 500000,   rate: 0.05, label: '₹2.5L – ₹5L' },
  { from: 500000,  to: 1000000,  rate: 0.20, label: '₹5L – ₹10L'  },
  { from: 1000000, to: Infinity, rate: 0.30, label: 'Above ₹10L'  },
];
const OLD_SLABS_SR = [ // 60–79 Senior citizen
  { from: 0,       to: 300000,   rate: 0,    label: '₹0 – ₹3L'    },
  { from: 300000,  to: 500000,   rate: 0.05, label: '₹3L – ₹5L'   },
  { from: 500000,  to: 1000000,  rate: 0.20, label: '₹5L – ₹10L'  },
  { from: 1000000, to: Infinity, rate: 0.30, label: 'Above ₹10L'  },
];
const OLD_SLABS_SSR = [ // 80+ Super senior citizen
  { from: 0,       to: 500000,   rate: 0,    label: '₹0 – ₹5L'    },
  { from: 500000,  to: 1000000,  rate: 0.20, label: '₹5L – ₹10L'  },
  { from: 1000000, to: Infinity, rate: 0.30, label: 'Above ₹10L'  },
];

function getOldSlabs(cat) {
  if (cat === 'ssr') return OLD_SLABS_SSR;
  if (cat === 'sr')  return OLD_SLABS_SR;
  return OLD_SLABS_GEN;
}

// Basic exemption limit (nil slab threshold) — used for CG adjustments
function basicExemptLimit(regime, category) {
  if (regime === 'new') return 400000; // ₹4L nil slab
  if (category === 'ssr') return 500000;
  if (category === 'sr')  return 300000;
  return 250000;
}

// Marginal slab rate at a given income level
function getMarginalRate(income, slabs) {
  for (let i = slabs.length - 1; i >= 0; i--) {
    if (income > slabs[i].from) return slabs[i].rate;
  }
  return 0;
}

// ── Tax engine ─────────────────────────────────────────────────────────────────
function runSlabs(income, slabs) {
  let tax = 0;
  const rows = [];
  for (const s of slabs) {
    if (income <= s.from) break;
    const amt = Math.min(income, s.to) - s.from;
    const t   = amt * s.rate;
    if (amt > 0) rows.push({ label: s.label, amt, rate: s.rate, tax: t });
    tax += t;
  }
  return { tax, rows };
}

// Surcharge — REGIME-DEPENDENT caps:
//   New regime: capped at 25% (for income > ₹2Cr)
//   Old regime: up to 37% (for income > ₹5Cr)
//   CG (both regimes): surcharge capped at 15% on special-rate CG tax
function computeSurcharge(slabTax, cgTax, totalIncome, regime) {
  const NEW_BRACKETS = [
    { above: 20000000, rate: 0.25 }, // ₹2Cr+ → 25% (hard cap for new regime)
    { above: 10000000, rate: 0.15 }, // ₹1–2Cr → 15%
    { above:  5000000, rate: 0.10 }, // ₹50L–1Cr → 10%
  ];
  const OLD_BRACKETS = [
    { above: 50000000, rate: 0.37 }, // ₹5Cr+ → 37%
    { above: 20000000, rate: 0.25 }, // ₹2–5Cr → 25%
    { above: 10000000, rate: 0.15 }, // ₹1–2Cr → 15%
    { above:  5000000, rate: 0.10 }, // ₹50L–1Cr → 10%
  ];
  const brackets = regime === 'new' ? NEW_BRACKETS : OLD_BRACKETS;
  for (const b of brackets) {
    if (totalIncome > b.above) {
      const cgRate = Math.min(b.rate, 0.15); // CG surcharge capped at 15% under both regimes
      return Math.round(slabTax * b.rate + cgTax * cgRate);
    }
  }
  return 0;
}

function computeTax(p, regime) {
  const {
    category, grossSalary, profTax, npsEmployer, otherIncome,
    ltcgEquity, stcgEquity, ltcgOther,
    ded80C, ded80D, nps1B, hlInterest, hraExempt, otherDed,
  } = p;

  const salary = Math.max(0, grossSalary);
  const other  = Math.max(0, otherIncome  || 0);
  const stdDed = regime === 'new' ? 75000 : 50000;
  const npsEmp = Math.max(0, npsEmployer || 0);
  // Professional tax: deductible under both regimes (max ₹2,500/yr)
  const profTaxAmt = Math.max(0, Math.min(profTax || 0, 2500));

  // Salary head: gross − standard deduction − professional tax − NPS employer
  const salaryHead = Math.max(0, salary - stdDed - profTaxAmt - npsEmp);

  // House property loss: self-occ home loan interest, max ₹2L set-off
  // Under new regime: HP loss cannot be set off against other heads
  const hpLoss = regime === 'old' ? Math.min(Math.max(0, hlInterest || 0), 200000) : 0;

  // Chapter VI-A deductions — old regime only
  const c80C  = regime === 'old' ? Math.min(Math.max(0, ded80C    || 0), 150000) : 0;
  const c80D  = regime === 'old' ? Math.min(Math.max(0, ded80D    || 0), 100000) : 0;
  const cNPS1 = regime === 'old' ? Math.min(Math.max(0, nps1B     || 0),  50000) : 0;
  const cHRA  = regime === 'old' ? Math.max(0, hraExempt || 0) : 0;
  const cOth  = regime === 'old' ? Math.max(0, otherDed  || 0) : 0;
  const chVI  = c80C + c80D + cNPS1 + cHRA + cOth;

  // Net taxable income (regular slab income)
  const taxableIncome = Math.max(0, salaryHead + other - hpLoss - chVI);

  // Capital gains — gross amounts
  const lgEqGross = Math.max(0, ltcgEquity || 0);
  const sgEqGross = Math.max(0, stcgEquity || 0);
  const lgOtGross = Math.max(0, ltcgOther  || 0);

  // CG adjustment for unused basic exemption:
  // If regular taxable income < basic exemption limit, the shortfall first absorbs
  // special-rate CG before those are taxed at flat rates.
  const basicEx = basicExemptLimit(regime, category);
  let unusedEx  = Math.max(0, basicEx - taxableIncome);

  // Apply to STCG equity first, then LTCG equity, then LTCG other
  const effectiveSgEq = Math.max(0, sgEqGross - unusedEx);
  unusedEx = Math.max(0, unusedEx - sgEqGross);

  const lgEqTaxable0 = Math.max(0, lgEqGross - LTCG_EQ_EXEMPT); // ₹1.25L exempt first
  const effectiveLgEqTaxable = Math.max(0, lgEqTaxable0 - unusedEx);
  unusedEx = Math.max(0, unusedEx - lgEqTaxable0);

  const effectiveLgOt = Math.max(0, lgOtGross - unusedEx);

  // CG tax at special rates
  const lgEqTax = effectiveLgEqTaxable * 0.125; // 12.5% on equity LTCG
  const sgEqTax = effectiveSgEq * 0.20;          // 20%   on equity STCG
  const lgOtTax = effectiveLgOt * 0.125;          // 12.5% on other LTCG
  const cgTax   = lgEqTax + sgEqTax + lgOtTax;

  // Total income (for surcharge + rebate eligibility)
  const totalIncome = taxableIncome + lgEqGross + sgEqGross + lgOtGross;

  // Slab tax on regular income
  const slabs = regime === 'new' ? NEW_SLABS : getOldSlabs(category);
  const { tax: rawSlab, rows: slabRows } = runSlabs(taxableIncome, slabs);

  // 87A Rebate — applies to slab tax only, not to special-rate capital gains
  // New regime: total income ≤ ₹12L → full rebate (zero slab tax, up to ₹60,000)
  // Old regime: total income ≤ ₹5L  → full rebate (up to ₹12,500)
  // Marginal relief (new regime): when totalIncome just exceeds ₹12L, the combined
  // tax (slab + CG) is capped at (totalIncome − ₹12L) so adding ₹1 of income
  // never costs more than ₹1 in tax. Applied via a partial rebate on slab tax.
  let rebate = 0;
  if (regime === 'new') {
    if (totalIncome <= 1200000) {
      rebate = Math.min(rawSlab, 60000);
    } else {
      // Marginal relief: (slabAfterRebate + cgTax) ≤ (totalIncome − 12L)
      const excessOverThreshold = totalIncome - 1200000;
      const maxSlabTax = Math.max(0, excessOverThreshold - cgTax);
      if (rawSlab > maxSlabTax) rebate = rawSlab - maxSlabTax;
    }
  } else if (regime === 'old' && totalIncome <= 500000) {
    rebate = Math.min(rawSlab, 12500);
  }
  const slabAfterRebate = Math.max(0, rawSlab - rebate);

  const taxBeforeSC = slabAfterRebate + cgTax;
  const sc   = computeSurcharge(slabAfterRebate, cgTax, totalIncome, regime);
  const cess = Math.round((taxBeforeSC + sc) * 0.04); // 4% H&E cess
  const total = Math.round(taxBeforeSC + sc + cess);

  const grossIncome = salary + other;
  // Effective exempt for LTCG equity = ₹1.25L exemption + any unused basic exemption absorbed
  const lgEqExempt = lgEqGross - effectiveLgEqTaxable;
  return {
    grossIncome, stdDed, profTaxAmt, npsEmp, hpLoss,
    c80C, c80D, cNPS1, cHRA, cOth, chVI,
    taxableIncome, slabRows, rawSlab, rebate, slabAfterRebate,
    lgEqGross, lgEqTaxable: effectiveLgEqTaxable, lgEqExempt, lgEqTax,
    sgEqGross, sgEqTaxable: effectiveSgEq, sgEqTax,
    lgOtGross, lgOtTaxable: effectiveLgOt, lgOtTax,
    cgTax, taxBeforeSC, sc, cess, total, totalIncome,
    // Effective rate over gross total income (salary + other + CG) — includes CG in denominator
    effectiveRate: totalIncome > 0 ? total / (grossIncome + lgEqGross + sgEqGross + lgOtGross) : 0,
  };
}

// ── UI atoms ───────────────────────────────────────────────────────────────────
function RsInput({ label, value, onChange, hint, note }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 4 }}>
        <label style={{ fontSize: 12, fontWeight: 500, color: 'var(--text2)', lineHeight: 1.3 }}>{label}</label>
        {note && <span style={{ fontSize: 10, color: 'var(--indigo)', fontWeight: 600, flexShrink: 0, marginLeft: 6 }}>{note}</span>}
      </div>
      <div style={{ position: 'relative' }}>
        <span style={{
          position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)',
          fontFamily: 'var(--font-mono)', fontSize: 13, color: 'var(--text3)',
          pointerEvents: 'none', userSelect: 'none',
        }}>₹</span>
        <input
          type="number" min={0} value={value || ''}
          onChange={e => onChange(Math.max(0, parseFloat(e.target.value) || 0))}
          placeholder="0"
          style={{
            width: '100%', boxSizing: 'border-box',
            fontFamily: 'var(--font-mono)', fontSize: 14, color: 'var(--text)',
            background: 'var(--surface2)', border: '1px solid var(--border)',
            borderRadius: 'var(--rs)', padding: '9px 10px 9px 26px', outline: 'none',
            transition: 'border-color .15s',
          }}
          onFocus={e => e.target.style.borderColor = 'var(--navy-border)'}
          onBlur={e  => e.target.style.borderColor  = 'var(--border)'}
        />
      </div>
      {hint && <div style={{ marginTop: 4, fontSize: 11, color: 'var(--text3)', lineHeight: 1.45 }}>{hint}</div>}
    </div>
  );
}

function SecHead({ title, subtitle, collapsible, open, onToggle }) {
  return (
    <div
      onClick={collapsible ? onToggle : undefined}
      style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        marginBottom: open !== false ? 14 : 0, marginTop: 22,
        cursor: collapsible ? 'pointer' : 'default',
        paddingBottom: 8, borderBottom: '1px solid var(--border-light)',
        userSelect: 'none',
      }}>
      <div>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.7px', textTransform: 'uppercase', color: 'var(--text2)' }}>{title}</div>
        {subtitle && <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 1, lineHeight: 1.3 }}>{subtitle}</div>}
      </div>
      {collapsible && (open
        ? <ChevronUp   size={14} strokeWidth={2} color="var(--text3)" />
        : <ChevronDown size={14} strokeWidth={2} color="var(--text3)" />
      )}
    </div>
  );
}

// Comparison table row
function CRow({ label, newVal, oldVal, isDeduction, bold, isDivider, format }) {
  if (isDivider) return (
    <tr><td colSpan={3} style={{ padding: '3px 0', borderTop: '1px solid var(--border-light)' }} /></tr>
  );
  const fmt = v => format === 'pct' ? (v * 100).toFixed(1) + '%' : fmtShort(Math.abs(v));
  const cell = (color, weight) => ({
    padding: '5px 0 5px 10px', fontSize: 12, textAlign: 'right', whiteSpace: 'nowrap',
    fontFamily: bold ? 'var(--font-body)' : 'var(--font-mono)',
    color, fontWeight: weight,
  });
  const renderVal = v => {
    if (v === null || v === undefined) return <span style={{ color: 'var(--text3)' }}>—</span>;
    if (isDeduction && v === 0) return <span style={{ color: 'var(--text3)' }}>—</span>;
    if (!isDeduction && v === 0 && !bold) return <span style={{ color: 'var(--text3)' }}>—</span>;
    return (isDeduction && v > 0 ? '−' : '') + fmt(v);
  };
  const textColor = bold ? 'var(--text)' : isDeduction ? 'var(--green)' : 'var(--text2)';
  const weight = bold ? 700 : 400;
  return (
    <tr>
      <td style={{ padding: '5px 0', fontSize: 12, color: bold ? 'var(--text)' : 'var(--text2)', fontWeight: weight, lineHeight: 1.3 }}>{label}</td>
      <td style={cell(textColor, weight)}>{renderVal(newVal)}</td>
      <td style={cell(textColor, weight)}>{renderVal(oldVal)}</td>
    </tr>
  );
}

// Slab breakdown (single regime)
function SlabTable({ rows, rawSlab, rebate, slabAfterRebate, taxableIncome, title }) {
  if (!rows || rows.length === 0) return (
    <div style={{ fontSize: 12, color: 'var(--text3)', padding: '12px 0' }}>No taxable slab income under this regime.</div>
  );
  return (
    <div>
      <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.6px', textTransform: 'uppercase', color: 'var(--text3)', marginBottom: 10 }}>
        {title} · Taxable income {fmtFull(taxableIncome)}
      </div>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ borderBottom: '1px solid var(--border)' }}>
            {['Slab', 'Amount taxed', 'Rate', 'Tax'].map(h => (
              <th key={h} style={{ padding: '5px 6px 7px 0', fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text3)', textAlign: h === 'Slab' ? 'left' : 'right' }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} style={{ borderBottom: '1px solid var(--border-light)' }}>
              <td style={{ padding: '6px 6px 6px 0', fontSize: 12, color: 'var(--text2)' }}>{r.label}</td>
              <td style={{ padding: '6px 0', fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text2)', textAlign: 'right' }}>{fmtShort(r.amt)}</td>
              <td style={{ padding: '6px 0 6px 6px', fontSize: 12, fontFamily: 'var(--font-mono)', textAlign: 'right' }}>
                {r.rate === 0 ? <span style={{ color: 'var(--green)', fontWeight: 600 }}>0%</span> : `${(r.rate * 100).toFixed(0)}%`}
              </td>
              <td style={{ padding: '6px 0 6px 6px', fontSize: 12, fontFamily: 'var(--font-mono)', color: r.tax === 0 ? 'var(--text3)' : 'var(--text)', textAlign: 'right' }}>
                {r.tax === 0 ? '—' : fmtShort(r.tax)}
              </td>
            </tr>
          ))}
          {rebate > 0 && (
            <tr style={{ borderBottom: '1px solid var(--border-light)' }}>
              <td colSpan={3} style={{ padding: '6px 6px 6px 0', fontSize: 12, color: 'var(--green)' }}>87A Rebate</td>
              <td style={{ padding: '6px 0 6px 6px', fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--green)', textAlign: 'right' }}>−{fmtShort(rebate)}</td>
            </tr>
          )}
          <tr style={{ borderTop: '1.5px solid var(--border)' }}>
            <td colSpan={3} style={{ padding: '8px 0', fontSize: 12, fontWeight: 700, color: 'var(--text)' }}>Slab tax</td>
            <td style={{ padding: '8px 0 8px 6px', fontSize: 12, fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--text)', textAlign: 'right' }}>{fmtShort(slabAfterRebate)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

// ── FY metadata ───────────────────────────────────────────────────────────────
const FY_INFO = {
  '2025-26': {
    label: 'FY 2025–26',
    ay: 'AY 2026–27',
    law: 'IT Act 1961 + Finance Act 2025',
    deadline: 'ITR deadline: 31 July 2026',
    note: 'New regime is preferred by most salaried taxpayers. You can switch freely between regimes each year at filing.',
    badge: 'Filing Now',
    badgeColor: 'var(--green)',
  },
  '2026-27': {
    label: 'FY 2026–27',
    ay: 'AY 2027–28',
    law: 'IT Act 2025 + Finance Act 2026',
    deadline: 'ITR deadline: 31 July 2027',
    note: 'New regime is now the legal default under the Income Tax Act 2025 — you must actively opt out at filing to use the old regime. All familiar rules remain; section numbers have been renumbered throughout the new act. Buyback proceeds are now treated as dividends and taxed at your slab rate.',
    badge: 'Current Year',
    badgeColor: 'var(--navy)',
  },
};

// ── Main component ─────────────────────────────────────────────────────────────
export default function TaxCalculator() {
  useApp(); // for theme context
  const [resetKey, setResetKey] = useState(0);

  // ── Inputs ────────────────────────────────────────────────────────────────────
  const [fy,          setFy]          = useState(() => lsGet(LS, {}).fy          ?? '2025-26');
  const [category,    setCategory]    = useState(() => lsGet(LS, {}).category    ?? 'gen');
  const [grossSalary, setGrossSalary] = useState(() => lsGet(LS, {}).grossSalary ?? 1200000);
  const [profTax,     setProfTax]     = useState(() => lsGet(LS, {}).profTax     ?? 2400);
  const [npsEmployer, setNpsEmployer] = useState(() => lsGet(LS, {}).npsEmployer ?? 0);
  const [otherIncome, setOtherIncome] = useState(() => lsGet(LS, {}).otherIncome ?? 0);
  const [showCG,      setShowCG]      = useState(() => lsGet(LS, {}).showCG      ?? false);
  const [ltcgEquity,  setLtcgEquity]  = useState(() => lsGet(LS, {}).ltcgEquity  ?? 0);
  const [stcgEquity,  setStcgEquity]  = useState(() => lsGet(LS, {}).stcgEquity  ?? 0);
  const [ltcgOther,   setLtcgOther]   = useState(() => lsGet(LS, {}).ltcgOther   ?? 0);
  const [showDeds,    setShowDeds]    = useState(() => lsGet(LS, {}).showDeds    ?? true);
  const [ded80C,      setDed80C]      = useState(() => lsGet(LS, {}).ded80C      ?? 0);
  const [ded80D,      setDed80D]      = useState(() => lsGet(LS, {}).ded80D      ?? 0);
  const [nps1B,       setNps1B]       = useState(() => lsGet(LS, {}).nps1B       ?? 0);
  const [hlInterest,  setHlInterest]  = useState(() => lsGet(LS, {}).hlInterest  ?? 0);
  const [hraExempt,   setHraExempt]   = useState(() => lsGet(LS, {}).hraExempt   ?? 0);
  const [otherDed,    setOtherDed]    = useState(() => lsGet(LS, {}).otherDed    ?? 0);
  const [bdTab,       setBdTab]       = useState('new');

  // ── Reset ─────────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (resetKey === 0) return;
    setFy('2025-26'); setCategory('gen');
    setGrossSalary(1200000); setProfTax(2400); setNpsEmployer(0); setOtherIncome(0);
    setShowCG(false); setLtcgEquity(0); setStcgEquity(0); setLtcgOther(0);
    setShowDeds(true); setDed80C(0); setDed80D(0); setNps1B(0);
    setHlInterest(0); setHraExempt(0); setOtherDed(0);
    setBdTab('new');
  }, [resetKey]);

  // ── Persist ───────────────────────────────────────────────────────────────────
  useEffect(() => {
    lsSet(LS, {
      fy, category, grossSalary, profTax, npsEmployer, otherIncome,
      showCG, ltcgEquity, stcgEquity, ltcgOther,
      showDeds, ded80C, ded80D, nps1B, hlInterest, hraExempt, otherDed,
    });
  }, [fy, category, grossSalary, profTax, npsEmployer, otherIncome,
      showCG, ltcgEquity, stcgEquity, ltcgOther,
      showDeds, ded80C, ded80D, nps1B, hlInterest, hraExempt, otherDed]);

  // ── Compute ───────────────────────────────────────────────────────────────────
  const nr = useMemo(() => computeTax({
    category, grossSalary, profTax, npsEmployer, otherIncome,
    ltcgEquity, stcgEquity, ltcgOther,
    ded80C, ded80D, nps1B, hlInterest, hraExempt, otherDed,
  }, 'new'), [category, grossSalary, profTax, npsEmployer, otherIncome,
              ltcgEquity, stcgEquity, ltcgOther,
              ded80C, ded80D, nps1B, hlInterest, hraExempt, otherDed]);

  const or = useMemo(() => computeTax({
    category, grossSalary, profTax, npsEmployer, otherIncome,
    ltcgEquity, stcgEquity, ltcgOther,
    ded80C, ded80D, nps1B, hlInterest, hraExempt, otherDed,
  }, 'old'), [category, grossSalary, profTax, npsEmployer, otherIncome,
              ltcgEquity, stcgEquity, ltcgOther,
              ded80C, ded80D, nps1B, hlInterest, hraExempt, otherDed]);

  const savings     = or.total - nr.total;
  const better      = savings >= 0 ? 'new' : 'old';
  const savedAmount = Math.abs(savings);
  const hasCG       = (ltcgEquity || stcgEquity || ltcgOther) > 0;
  const fyInfo      = FY_INFO[fy];

  // Breakeven: how many more old-regime deductions to make old regime win
  const oldSlabs    = getOldSlabs(category);
  const marginalOld = getMarginalRate(or.taxableIncome, oldSlabs);
  const breakevenDeds = (better === 'new' && savedAmount > 0 && marginalOld > 0)
    ? Math.ceil(savedAmount / (marginalOld * 1.04)) : 0;

  // ── Pill style ─────────────────────────────────────────────────────────────
  const pill = (active, color = 'navy') => ({
    fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 500,
    padding: '7px 14px', borderRadius: 20, cursor: 'pointer', transition: 'all .15s',
    border: `1px solid ${active ? `var(--${color}-border)` : 'var(--border)'}`,
    background: active ? `var(--${color}-light)` : 'var(--surface2)',
    color: active ? `var(--${color})` : 'var(--text2)',
  });

  return (
    <div>
      <ConceptCard
        title="Two regimes, one number"
        eyebrow={`Income Tax · ${fyInfo.label} · ${fyInfo.ay}`}
        rules={[
          `<strong>New regime (default from FY 2026-27):</strong> Standard deduction ₹75,000 + professional tax + NPS employer contribution. Zero tax up to ₹12.75L effective (₹12L taxable + ₹75K std deduction). No other deductions. Simple, and for most salaried people — better.`,
          `<strong>Old regime (opt-in only):</strong> Standard deduction ₹50,000 + 80C (₹1.5L) + 80D health premium + HRA + home loan interest (₹2L) + NPS self (₹50K). More deductions = lower tax, but only if you have enough of them. Run the numbers below.`,
          `<strong>Capital gains are regime-agnostic:</strong> LTCG on equity/MF at 12.5% above ₹1.25L/yr, STCG at 20% — same regardless of which regime you pick. Debt MF units bought after April 2023 are taxed at slab rate. SGB maturity proceeds are fully exempt.`,
        ]}
      />

      {/* FY + Age selectors */}
      <div className="card" style={{ padding: '14px 18px', marginBottom: 4 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'flex-start' }}>
          {/* FY selector */}
          <div>
            <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.6px', color: 'var(--text3)', marginBottom: 7 }}>Tax year</div>
            <div style={{ display: 'flex', gap: 6 }}>
              {Object.entries(FY_INFO).map(([k, v]) => (
                <button key={k} style={pill(fy === k)} onClick={() => setFy(k)}>
                  {v.label}
                  {fy === k && (
                    <span style={{ marginLeft: 5, fontSize: 9, fontWeight: 700, color: v.badgeColor, textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                      {v.badge}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
          {/* Age category (old regime only) */}
          <div>
            <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.6px', color: 'var(--text3)', marginBottom: 7 }}>Age (affects old regime only)</div>
            <div style={{ display: 'flex', gap: 6 }}>
              {[
                { id: 'gen', label: 'Below 60' },
                { id: 'sr',  label: '60–79' },
                { id: 'ssr', label: '80+' },
              ].map(c => (
                <button key={c.id} style={pill(category === c.id)} onClick={() => setCategory(c.id)}>{c.label}</button>
              ))}
            </div>
          </div>
        </div>

        {/* FY context note */}
        <div style={{ marginTop: 12, padding: '8px 12px', borderRadius: 'var(--rs)', background: 'var(--surface2)', fontSize: 11, color: 'var(--text3)', lineHeight: 1.5 }}>
          <span style={{ fontWeight: 600, color: 'var(--text2)' }}>{fyInfo.law}</span>
          {' · '}{fyInfo.deadline}
          {' · '}{fyInfo.note}
        </div>
      </div>

      {/* ── Main grid ── */}
      <div className="grid2" style={{ alignItems: 'start', gap: 18, marginTop: 18 }}>

        {/* ── LEFT: Inputs ── */}
        <div>
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 15, fontWeight: 700, color: 'var(--text)' }}>Your Income</div>
              <ResetButton onReset={() => setResetKey(k => k + 1)} />
            </div>

            <SecHead title="Salary & Employment" />
            <RsInput
              label="Gross annual salary"
              value={grossSalary}
              onChange={setGrossSalary}
              hint="Your total salary package — basic + HRA + all allowances + bonus. Standard deduction is applied automatically (₹75K new / ₹50K old)."
            />
            <RsInput
              label="Professional tax paid"
              value={profTax}
              onChange={setProfTax}
              note="Both regimes · Max ₹2,500"
              hint="Typically ₹200/month = ₹2,400/year. Deductible under both regimes. Check your payslip — employer usually deducts it."
            />
            <RsInput
              label="Employer NPS contribution (80CCD(2))"
              value={npsEmployer}
              onChange={setNpsEmployer}
              note="Both regimes"
              hint="Your employer's Tier I NPS contribution. Max: 14% of basic+DA under new regime, or 10% under old regime. Deductible under both. Powerful tax saver at high salaries."
            />
            <RsInput
              label="Other income (interest, rent, dividends, freelance)"
              value={otherIncome}
              onChange={setOtherIncome}
              hint={`Savings/FD interest, rental income (enter net after 30% standard deduction), dividends, side income. Also include: STCG from debt MF / gold ETF (held <2yr, taxed at slab rate), and${fy === '2026-27' ? ' buyback proceeds (FY 2026-27: now treated as dividends, taxed at slab rate),' : ''} any other income taxed at your slab rate.`}
            />

            {/* Capital Gains */}
            <SecHead
              title="Capital Gains"
              subtitle={hasCG ? `CG tax: ${fmtShort(nr.cgTax)} (same in both regimes)` : 'Tap to add — sold equity, MF, gold, or property?'}
              collapsible open={showCG} onToggle={() => setShowCG(v => !v)}
            />
            {showCG && <>
              <RsInput
                label="LTCG — equity shares / equity MF (held > 1 year)"
                value={ltcgEquity}
                onChange={setLtcgEquity}
                note="12.5% above ₹1.25L"
                hint={`First ₹1.25L of equity LTCG per year is tax-free. On the rest: 12.5%. Your taxable LTCG: ${fmtShort(Math.max(0, (ltcgEquity||0) - LTCG_EQ_EXEMPT))}. Harvest ₹1.25L every March — it's free money.`}
              />
              <RsInput
                label="STCG — equity shares / equity MF (held ≤ 1 year)"
                value={stcgEquity}
                onChange={setStcgEquity}
                note="Flat 20%"
                hint="Gains on equity / equity-oriented MF sold within 12 months. Taxed at 20% regardless of income."
              />
              <RsInput
                label="LTCG — gold ETF / property / unlisted shares (held > 2 years)"
                value={ltcgOther}
                onChange={setLtcgOther}
                note="12.5%"
                hint="Long-term gains on non-equity assets. Taxed at 12.5% — no ₹1.25L exemption. Note: Debt MF units bought AFTER 1 April 2023 are taxed at slab rate — put those in 'Other income' above, not here. SGB maturity proceeds are fully exempt."
              />
            </>}

            {/* Old Regime Deductions */}
            <SecHead
              title="Old Regime Deductions"
              subtitle="Ignored in new regime — enter to compare"
              collapsible open={showDeds} onToggle={() => setShowDeds(v => !v)}
            />
            {showDeds && <>
              <div style={{ padding: '8px 12px', background: 'var(--indigo-light)', border: '1px solid var(--indigo-border)', borderRadius: 'var(--rs)', marginBottom: 14, fontSize: 11, color: 'var(--indigo)', lineHeight: 1.5 }}>
                These apply <strong>only in the old regime</strong>. The calculator uses them to compute your old regime tax and show you which is better.
              </div>
              <RsInput
                label="HRA exemption (net exempt amount)"
                value={hraExempt}
                onChange={setHraExempt}
                hint="Enter the exempt HRA from your Form 16. It's the minimum of: (1) actual HRA received, (2) actual rent − 10% of basic, (3) 50% of basic+DA if metro / 40% if non-metro."
              />
              <RsInput
                label="80C — ELSS, PPF, EPF, LIC, home loan principal, tuition"
                value={ded80C}
                onChange={setDed80C}
                note="Max ₹1.5L"
                hint="Combined cap ₹1,50,000. Includes EPF employee contribution, ELSS SIP, PPF, LIC premium, home loan principal repayment, Sukanya Samriddhi, NSC, children's tuition."
              />
              <RsInput
                label="80D — Health insurance premiums"
                value={ded80D}
                onChange={setDed80D}
                note="Max ₹25K/₹50K sr."
                hint="Self+family: ₹25,000 (₹50,000 if you're a senior citizen). Parents: ₹25,000 (₹50,000 if parents are senior). Total cap: ₹1,00,000. Preventive check-up (up to ₹5,000) counts within limits."
              />
              <RsInput
                label="NPS self-contribution — 80CCD(1B)"
                value={nps1B}
                onChange={setNps1B}
                note="Max ₹50K (old only)"
                hint="Your own NPS Tier I contributions, over and above the ₹1.5L 80C limit. Deductible up to ₹50,000 — old regime only. Enter ₹0 if on new regime."
              />
              <RsInput
                label="Home loan interest — self-occupied property"
                value={hlInterest}
                onChange={setHlInterest}
                note="Max ₹2L set-off"
                hint="Interest on home loan for self-occupied property. Creates a house property loss, set off against salary up to ₹2L/year in old regime. Zero benefit in new regime — HP loss is ring-fenced."
              />
              <RsInput
                label="Other deductions (80G donations, 80E education loan interest, etc.)"
                value={otherDed}
                onChange={setOtherDed}
                hint="80G donations (100% or 50% deductible depending on the fund), 80E education loan interest (no cap, up to 8 years), 80TTA savings interest (up to ₹10K), 80TTB FD interest for seniors (up to ₹50K)."
              />
            </>}
          </div>
        </div>

        {/* ── RIGHT: Results ── */}
        <div>

          {/* Winner badge */}
          <div className="card" style={{
            marginBottom: 12,
            background: better === 'new' ? 'var(--navy-light)' : 'var(--indigo-light)',
            border: `1.5px solid ${better === 'new' ? 'var(--navy-border)' : 'var(--indigo-border)'}`,
          }}>
            {savedAmount === 0 ? (
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 15, fontWeight: 800, color: 'var(--text)' }}>
                ⚖️ Both regimes are identical for your inputs.
              </div>
            ) : (
              <>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 800, color: better === 'new' ? 'var(--navy)' : 'var(--indigo)', lineHeight: 1.3 }}>
                  {better === 'new' ? '✦ New regime' : '◈ Old regime'} saves {fmtShort(savedAmount)} / year
                </div>
                <div style={{ fontSize: 12, color: 'var(--text2)', marginTop: 5, lineHeight: 1.6 }}>
                  {fmtShort(Math.round(savedAmount / 12))} / month extra in your account.
                  {' '}Tax: {fmtFull(better === 'new' ? nr.total : or.total)} vs {fmtFull(better === 'new' ? or.total : nr.total)}.
                </div>
              </>
            )}
          </div>

          {/* Visual comparison bar */}
          <div className="card" style={{ padding: '14px 18px', marginBottom: 12 }}>
            <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.6px', color: 'var(--text3)', marginBottom: 12 }}>Tax at a glance</div>
            {[
              { label: 'New Regime', value: nr.total, rate: nr.effectiveRate, hi: better === 'new' },
              { label: 'Old Regime', value: or.total, rate: or.effectiveRate, hi: better === 'old' },
            ].map(({ label, value, rate, hi }) => {
              const maxV = Math.max(nr.total, or.total, 1);
              const pct  = Math.round((value / maxV) * 100);
              return (
                <div key={label} style={{ marginBottom: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 5 }}>
                    <span style={{ fontSize: 11, fontWeight: hi ? 700 : 400, color: hi ? 'var(--text)' : 'var(--text2)' }}>
                      {hi && savedAmount > 0 && <span style={{ color: 'var(--green)', marginRight: 4 }}>✦</span>}
                      {label}
                    </span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text2)' }}>
                      {fmtShort(value)} <span style={{ color: 'var(--text3)' }}>({(rate * 100).toFixed(1)}%)</span>
                    </span>
                  </div>
                  <div style={{ height: 7, borderRadius: 4, background: 'var(--surface2)' }}>
                    <div style={{
                      height: '100%', borderRadius: 4,
                      width: `${pct}%`,
                      background: hi && savedAmount > 0 ? 'var(--navy)' : 'var(--border)',
                      transition: 'width .3s ease',
                    }} />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Metric cards */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
            {[
              { label: 'New Regime', value: nr.total, rate: nr.effectiveRate, hi: better === 'new' },
              { label: 'Old Regime', value: or.total, rate: or.effectiveRate, hi: better === 'old' },
            ].map(({ label, value, rate, hi }) => (
              <div key={label} className="card" style={{
                padding: '14px 16px', textAlign: 'center',
                border: hi && savedAmount > 0 ? '1.5px solid var(--navy-border)' : '1px solid var(--border)',
                background: hi && savedAmount > 0 ? 'var(--navy-light)' : 'var(--surface)',
              }}>
                {hi && savedAmount > 0
                  ? <div style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.8px', color: 'var(--navy)', marginBottom: 5 }}>✦ Better choice</div>
                  : <div style={{ fontSize: 9, marginBottom: 5, opacity: 0 }}>·</div>
                }
                <div style={{ fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.7px', color: 'var(--text3)', marginBottom: 4 }}>{label}</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 20, fontWeight: 400, color: 'var(--text)', lineHeight: 1.1 }}>
                  <AnimatedNumber value={value} format={v => fmtShort(Math.round(v))} />
                </div>
                <div style={{ fontSize: 10, color: 'var(--text3)', marginTop: 5 }}>
                  {fmtShort(Math.round(value / 12))}/mo · {(rate * 100).toFixed(1)}% effective
                </div>
              </div>
            ))}
          </div>

          {/* Breakeven insight */}
          {breakevenDeds > 0 && (
            <div className="card" style={{ padding: '12px 16px', marginBottom: 12, background: 'var(--surface2)', border: '1px solid var(--border-light)' }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text2)', marginBottom: 3 }}>How to make old regime win</div>
              <div style={{ fontSize: 11, color: 'var(--text3)', lineHeight: 1.6 }}>
                You need approximately <strong style={{ color: 'var(--text)' }}>{fmtShort(breakevenDeds)}</strong> more in old regime deductions (80C, 80D, HRA, home loan interest) to break even. Your current marginal slab rate in old regime is {(marginalOld * 100).toFixed(0)}%.
              </div>
            </div>
          )}

          {/* Full comparison table */}
          <div className="card" style={{ padding: '16px 18px' }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 13, fontWeight: 700, marginBottom: 14, color: 'var(--text)' }}>Line-by-line breakdown</div>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)' }}>
                  <th style={{ padding: '0 0 8px', fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text3)', textAlign: 'left' }}>Item</th>
                  <th style={{ padding: '0 0 8px 10px', fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--navy)', textAlign: 'right' }}>New</th>
                  <th style={{ padding: '0 0 8px 10px', fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--indigo)', textAlign: 'right' }}>Old</th>
                </tr>
              </thead>
              <tbody>
                <CRow label="Gross income" newVal={nr.grossIncome} oldVal={or.grossIncome} bold />
                <CRow label="Standard deduction" newVal={nr.stdDed} oldVal={or.stdDed} isDeduction />
                {(nr.profTaxAmt > 0 || or.profTaxAmt > 0) &&
                  <CRow label="Professional tax" newVal={nr.profTaxAmt} oldVal={or.profTaxAmt} isDeduction />}
                {(nr.npsEmp > 0 || or.npsEmp > 0) &&
                  <CRow label="Employer NPS (80CCD(2))" newVal={nr.npsEmp} oldVal={or.npsEmp} isDeduction />}
                {or.hpLoss > 0 &&
                  <CRow label="Home loan interest loss" newVal={0} oldVal={or.hpLoss} isDeduction />}
                {or.c80C > 0 &&
                  <CRow label="80C investments" newVal={0} oldVal={or.c80C} isDeduction />}
                {or.c80D > 0 &&
                  <CRow label="80D health insurance" newVal={0} oldVal={or.c80D} isDeduction />}
                {or.cNPS1 > 0 &&
                  <CRow label="NPS self-contribution 80CCD(1B)" newVal={0} oldVal={or.cNPS1} isDeduction />}
                {or.cHRA > 0 &&
                  <CRow label="HRA exemption" newVal={0} oldVal={or.cHRA} isDeduction />}
                {or.cOth > 0 &&
                  <CRow label="Other deductions" newVal={0} oldVal={or.cOth} isDeduction />}
                <CRow isDivider />
                <CRow label="Net taxable income" newVal={nr.taxableIncome} oldVal={or.taxableIncome} bold />
                <CRow isDivider />
                <CRow label="Slab tax (before rebate)" newVal={nr.rawSlab} oldVal={or.rawSlab} />
                {(nr.rebate > 0 || or.rebate > 0) &&
                  <CRow label="87A rebate" newVal={nr.rebate} oldVal={or.rebate} isDeduction />}
                {(nr.lgEqTax > 0 || or.lgEqTax > 0) &&
                  <CRow label="LTCG equity 12.5%" newVal={nr.lgEqTax} oldVal={or.lgEqTax} />}
                {(nr.sgEqTax > 0 || or.sgEqTax > 0) &&
                  <CRow label="STCG equity 20%" newVal={nr.sgEqTax} oldVal={or.sgEqTax} />}
                {(nr.lgOtTax > 0 || or.lgOtTax > 0) &&
                  <CRow label="LTCG other 12.5%" newVal={nr.lgOtTax} oldVal={or.lgOtTax} />}
                {(nr.sc > 0 || or.sc > 0) &&
                  <CRow label="Surcharge" newVal={nr.sc} oldVal={or.sc} />}
                <CRow label="4% H&E cess" newVal={nr.cess} oldVal={or.cess} />
                <CRow isDivider />
                <CRow label="Total tax payable" newVal={nr.total} oldVal={or.total} bold />
                <CRow label="Effective rate" newVal={nr.effectiveRate} oldVal={or.effectiveRate} format="pct" />
              </tbody>
            </table>

            {/* Surcharge regime note */}
            {(nr.sc > 0 || or.sc > 0) && (
              <div style={{ marginTop: 12, padding: '9px 12px', background: 'var(--surface2)', borderRadius: 'var(--rs)', fontSize: 11, color: 'var(--text2)', lineHeight: 1.6 }}>
                <strong>Surcharge applies.</strong> New regime: 10% (₹50L–₹1Cr), 15% (₹1–2Cr), 25% (above ₹2Cr — capped). Old regime: same up to ₹2Cr, then 25% (₹2–5Cr), 37% (above ₹5Cr). Capital gains surcharge capped at 15% under both regimes.
              </div>
            )}
          </div>

          {/* ── Slab breakdown ── */}
          <div className="card" style={{ marginTop: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, flexWrap: 'wrap', gap: 10 }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 15, fontWeight: 700, color: 'var(--text)' }}>Slab-by-Slab Breakdown</div>
          <div style={{ display: 'flex', gap: 6 }}>
            {[{ id: 'new', label: 'New regime' }, { id: 'old', label: 'Old regime' }].map(t => (
              <button key={t.id} onClick={() => setBdTab(t.id)} style={pill(bdTab === t.id)}>{t.label}</button>
            ))}
          </div>
        </div>

        {bdTab === 'new'
          ? <SlabTable rows={nr.slabRows} rawSlab={nr.rawSlab} rebate={nr.rebate} slabAfterRebate={nr.slabAfterRebate} taxableIncome={nr.taxableIncome} title="New Regime" />
          : <SlabTable rows={or.slabRows} rawSlab={or.rawSlab} rebate={or.rebate} slabAfterRebate={or.slabAfterRebate} taxableIncome={or.taxableIncome} title={`Old Regime${category === 'sr' ? ' · Senior Citizen' : category === 'ssr' ? ' · Super Senior Citizen' : ''}`} />
        }

        {/* CG summary */}
        {hasCG && (
          <div style={{ marginTop: 20, paddingTop: 18, borderTop: '1px solid var(--border-light)' }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.6px', textTransform: 'uppercase', color: 'var(--text3)', marginBottom: 12 }}>Capital Gains Tax — same in both regimes</div>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)' }}>
                  {['Type', 'Gains', 'Exempt', 'Taxable', 'Rate', 'Tax'].map(h => (
                    <th key={h} style={{ padding: '5px 6px 7px 0', fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text3)', textAlign: h === 'Type' ? 'left' : 'right' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {nr.lgEqGross > 0 && (
                  <tr style={{ borderBottom: '1px solid var(--border-light)' }}>
                    <td style={{ padding: '6px 6px 6px 0', fontSize: 12, color: 'var(--text2)' }}>LTCG — Equity</td>
                    <td style={{ padding: '6px 0', fontSize: 12, fontFamily: 'var(--font-mono)', textAlign: 'right', color: 'var(--text2)' }}>{fmtShort(nr.lgEqGross)}</td>
                    <td style={{ padding: '6px 0 6px 6px', fontSize: 12, fontFamily: 'var(--font-mono)', textAlign: 'right', color: 'var(--green)' }}>−{fmtShort(nr.lgEqExempt)}</td>
                    <td style={{ padding: '6px 0 6px 6px', fontSize: 12, fontFamily: 'var(--font-mono)', textAlign: 'right', color: 'var(--text2)' }}>{fmtShort(nr.lgEqTaxable)}</td>
                    <td style={{ padding: '6px 0 6px 6px', fontSize: 12, fontFamily: 'var(--font-mono)', textAlign: 'right', color: 'var(--text2)' }}>12.5%</td>
                    <td style={{ padding: '6px 0 6px 6px', fontSize: 12, fontFamily: 'var(--font-mono)', textAlign: 'right', color: 'var(--text)', fontWeight: 600 }}>{fmtShort(nr.lgEqTax)}</td>
                  </tr>
                )}
                {nr.sgEqGross > 0 && (
                  <tr style={{ borderBottom: '1px solid var(--border-light)' }}>
                    <td style={{ padding: '6px 6px 6px 0', fontSize: 12, color: 'var(--text2)' }}>STCG — Equity</td>
                    <td style={{ padding: '6px 0', fontSize: 12, fontFamily: 'var(--font-mono)', textAlign: 'right', color: 'var(--text2)' }}>{fmtShort(nr.sgEqGross)}</td>
                    <td style={{ padding: '6px 0 6px 6px', fontSize: 12, fontFamily: 'var(--font-mono)', textAlign: 'right', color: nr.sgEqTaxable < nr.sgEqGross ? 'var(--green)' : 'var(--text3)' }}>
                      {nr.sgEqTaxable < nr.sgEqGross ? `−${fmtShort(nr.sgEqGross - nr.sgEqTaxable)}` : '—'}
                    </td>
                    <td style={{ padding: '6px 0 6px 6px', fontSize: 12, fontFamily: 'var(--font-mono)', textAlign: 'right', color: 'var(--text2)' }}>{fmtShort(nr.sgEqTaxable)}</td>
                    <td style={{ padding: '6px 0 6px 6px', fontSize: 12, fontFamily: 'var(--font-mono)', textAlign: 'right', color: 'var(--text2)' }}>20%</td>
                    <td style={{ padding: '6px 0 6px 6px', fontSize: 12, fontFamily: 'var(--font-mono)', textAlign: 'right', color: 'var(--text)', fontWeight: 600 }}>{fmtShort(nr.sgEqTax)}</td>
                  </tr>
                )}
                {nr.lgOtGross > 0 && (
                  <tr style={{ borderBottom: '1px solid var(--border-light)' }}>
                    <td style={{ padding: '6px 6px 6px 0', fontSize: 12, color: 'var(--text2)' }}>LTCG — Other</td>
                    <td style={{ padding: '6px 0', fontSize: 12, fontFamily: 'var(--font-mono)', textAlign: 'right', color: 'var(--text2)' }}>{fmtShort(nr.lgOtGross)}</td>
                    <td style={{ padding: '6px 0 6px 6px', fontSize: 12, fontFamily: 'var(--font-mono)', textAlign: 'right', color: nr.lgOtTaxable < nr.lgOtGross ? 'var(--green)' : 'var(--text3)' }}>
                      {nr.lgOtTaxable < nr.lgOtGross ? `−${fmtShort(nr.lgOtGross - nr.lgOtTaxable)}` : '—'}
                    </td>
                    <td style={{ padding: '6px 0 6px 6px', fontSize: 12, fontFamily: 'var(--font-mono)', textAlign: 'right', color: 'var(--text2)' }}>{fmtShort(nr.lgOtTaxable)}</td>
                    <td style={{ padding: '6px 0 6px 6px', fontSize: 12, fontFamily: 'var(--font-mono)', textAlign: 'right', color: 'var(--text2)' }}>12.5%</td>
                    <td style={{ padding: '6px 0 6px 6px', fontSize: 12, fontFamily: 'var(--font-mono)', textAlign: 'right', color: 'var(--text)', fontWeight: 600 }}>{fmtShort(nr.lgOtTax)}</td>
                  </tr>
                )}
                <tr style={{ borderTop: '1.5px solid var(--border)' }}>
                  <td colSpan={5} style={{ padding: '8px 0', fontSize: 12, fontWeight: 700, color: 'var(--text)' }}>Total CG tax</td>
                  <td style={{ padding: '8px 0 8px 6px', fontSize: 12, fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--text)', textAlign: 'right' }}>{fmtShort(nr.cgTax)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

          {/* Footer note */}
          <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--border-light)', fontSize: 11, color: 'var(--text3)', lineHeight: 1.7 }}>
            <strong style={{ color: 'var(--text2)' }}>{fyInfo.label} · {fyInfo.law}.</strong> Slab tax on regular income; capital gains taxed separately at special rates; 87A rebate applies to slab tax only, not capital gains; 4% health &amp; education cess on total. New regime surcharge capped at 25%; old regime up to 37%. Capital gains surcharge capped at 15% under both regimes. Marginal relief on rebate applied at ₹12L threshold. For business income, F&amp;O, or presumptive taxation — consult a CA.
          </div>
          </div>
        </div>
      </div>
    </div>
  );
}
