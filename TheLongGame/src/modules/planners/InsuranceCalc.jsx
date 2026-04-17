import React, { useState, useEffect } from 'react';
import ResetButton from '../../components/ResetButton';
import ModulePDFExport from '../../components/ModulePDFExport';
import { useIsMobile } from '../../hooks/useIsMobile';
import { Line, Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS, CategoryScale, LinearScale,
  PointElement, LineElement, BarElement, Filler, Tooltip
} from 'chart.js';
import SliderControl from '../../components/SliderControl';
import ConceptCard from '../../components/ConceptCard';
import AnimatedNumber from '../../components/AnimatedNumber';
import { fmtShort, fmtFull, lsGet, lsSet, clamp } from '../../utils/finance';
import { useApp } from '../../hooks/useAppState';
import { chartOpts, cssVar } from '../../utils/chartHelpers';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Filler, Tooltip);

const LS = 'tlg_ins_calc_v1';
const DEFAULTS = {
  age: 30, retireAge: 60, annualExpenses: 600000,
  homeLoan: 0, carLoan: 0, otherDebt: 0,
  dependents: 2, existingTermCover: 0, inflation: 6,
  childEdFund: 2500000, spouseAge: 28, spouseLifeExp: 80,
  hAge: 30, familySize: 'self_spouse', cityTier: 'metro',
  preExisting: false, employerCover: 500000, personalCover: 0,
};

function load() { return lsGet(LS, DEFAULTS); }

// ── Premium rate per ₹1L cover per year (approximate, for pure term plans) ──
const PREMIUM_RATES = [
  [25, 500], [30, 700], [35, 1000], [40, 1500], [45, 2500], [50, 4000],
];
function premiumPerLakh(age) {
  for (let i = PREMIUM_RATES.length - 1; i >= 0; i--) {
    if (age >= PREMIUM_RATES[i][0]) return PREMIUM_RATES[i][1];
  }
  return PREMIUM_RATES[0][1];
}

// ── PV of annuity (present value of future stream) ──
function pvAnnuity(annual, rate, years) {
  if (rate <= 0 || years <= 0) return annual * Math.max(0, years);
  const r = rate / 100;
  return annual * ((1 - Math.pow(1 + r, -years)) / r);
}

// ── Family size options ──
const FAMILY_OPTIONS = [
  { id: 'self', label: 'Self' },
  { id: 'self_spouse', label: '+Spouse' },
  { id: 'self_spouse_1kid', label: '+1 Kid' },
  { id: 'self_spouse_2kids', label: '+2 Kids' },
  { id: 'self_spouse_kids_parents', label: '+Parents' },
];
const CITY_OPTIONS = [
  { id: 'metro', label: 'Metro' },
  { id: 'tier1', label: 'Tier-1' },
  { id: 'tier2', label: 'Tier-2' },
];

const FAMILY_BASE = {
  self: 1000000, self_spouse: 1500000, self_spouse_1kid: 2000000,
  self_spouse_2kids: 2500000, self_spouse_kids_parents: 3500000,
};
const CITY_MULT = { metro: 1.5, tier1: 1.2, tier2: 1.0 };

const HEALTH_PREMIUM_BASE = [
  [25, 6000], [30, 8000], [35, 12000], [40, 18000], [45, 25000], [50, 35000], [55, 45000],
];
const FAMILY_PREM_MULT = {
  self: 1, self_spouse: 1.6, self_spouse_1kid: 1.9,
  self_spouse_2kids: 2.1, self_spouse_kids_parents: 2.8,
};

function healthPremBase(age) {
  for (let i = HEALTH_PREMIUM_BASE.length - 1; i >= 0; i--) {
    if (age >= HEALTH_PREMIUM_BASE[i][0]) return HEALTH_PREMIUM_BASE[i][1];
  }
  return HEALTH_PREMIUM_BASE[0][1];
}

// ── Hospitalization cost data (metro average, ₹) ──
const HOSP_COSTS = [
  { item: 'ICU (per day)', cost: 35000 },
  { item: 'Cardiac bypass', cost: 400000 },
  { item: 'Knee replacement', cost: 350000 },
  { item: 'Cancer treatment (1yr)', cost: 1500000 },
  { item: 'Normal delivery', cost: 80000 },
  { item: 'C-section delivery', cost: 200000 },
];

export default function InsuranceCalc() {
  const [resetKey, setResetKey] = useState(0);
  const isMobile = useIsMobile();
  const { theme, annualIncome } = useApp();
  const isDark = ['dark', 'black', 'batman-dark'].includes(theme);
  const [tab, setTab] = useState('term');
  const [p, setP] = useState(load);

  const set = (k, v) => setP(prev => { const n = { ...prev, [k]: v }; lsSet(LS, n); return n; });

  useEffect(() => { setP(load()); }, [resetKey]);

  // Pre-fill income from global state on first load if not yet set
  useEffect(() => {
    if (annualIncome > 0 && p.annualExpenses === DEFAULTS.annualExpenses) {
      // Don't override if user has customized
    }
  }, [annualIncome]);

  const income = annualIncome > 0 ? annualIncome : 800000;

  // ═══════════════════════════════════════════════════════════════════════════
  // TAB 1: TERM LIFE CALCULATIONS
  // ═══════════════════════════════════════════════════════════════════════════
  const yearsToRetire = Math.max(1, p.retireAge - p.age);

  // Method 1: Human Life Value
  const hlv = pvAnnuity(income, p.inflation, yearsToRetire);

  // Method 2: Income Replacement
  const irMult = yearsToRetire > 25 ? 20 : yearsToRetire > 20 ? 15 : yearsToRetire > 15 ? 12 : yearsToRetire > 10 ? 10 : 8;
  const incomeReplacement = p.annualExpenses * irMult;

  // Method 3: Needs-Based (Expense + Liability)
  const totalDebt = p.homeLoan + p.carLoan + p.otherDebt;
  const childEd = p.dependents * p.childEdFund;
  const spouseYears = Math.max(0, p.spouseLifeExp - p.spouseAge);
  const spouseLiving = pvAnnuity(p.annualExpenses * 0.7, p.inflation, spouseYears);
  const needsBased = totalDebt + childEd + spouseLiving;

  const recommended = Math.max(hlv, incomeReplacement, needsBased);
  const termGap = Math.max(0, recommended - p.existingTermCover);
  const termVerdict = p.existingTermCover >= recommended ? 'Adequate'
    : p.existingTermCover >= recommended * 0.6 ? 'Underinsured' : 'Critically Underinsured';
  const termColor = termVerdict === 'Adequate' ? 'var(--green)'
    : termVerdict === 'Underinsured' ? 'var(--gold)' : 'var(--red)';

  const ratePerLakh = premiumPerLakh(p.age);
  const annualPremium = Math.round((recommended / 100000) * ratePerLakh);

  // ═══════════════════════════════════════════════════════════════════════════
  // TAB 2: HEALTH INSURANCE CALCULATIONS
  // ═══════════════════════════════════════════════════════════════════════════
  const minIndividual = Math.max(1000000, income * 0.5);
  const recFloater = Math.max(
    FAMILY_BASE[p.familySize] * CITY_MULT[p.cityTier],
    p.familySize === 'self' ? 1000000 : 2500000
  );
  const totalHealthCover = p.employerCover + p.personalCover;
  const healthGap = Math.max(0, recFloater - totalHealthCover);

  // Super top-up
  const needsSuperTopUp = totalHealthCover >= 300000 && totalHealthCover < recFloater;
  const superTopUpAmount = needsSuperTopUp ? recFloater - totalHealthCover : 0;
  const superTopUpDeductible = needsSuperTopUp ? Math.min(totalHealthCover, 500000) : 0;

  // Medical inflation projections (14% p.a.)
  const MED_INFL = 0.14;
  const avgHospCost = p.cityTier === 'metro' ? 500000 : p.cityTier === 'tier1' ? 350000 : 250000;
  const projYears = [5, 10, 15, 20, 25, 30];
  const projCosts = projYears.map(y => Math.round(avgHospCost * Math.pow(1 + MED_INFL, y)));
  const coverRealValue = projYears.map(y => totalHealthCover > 0 ? Math.round(totalHealthCover / Math.pow(1 + MED_INFL, y)) : 0);

  // Premium estimate
  const hpBase = healthPremBase(p.hAge);
  const hpMult = FAMILY_PREM_MULT[p.familySize] || 1;
  const hpPreEx = p.preExisting ? 1.3 : 1.0;
  const estPremium = Math.round(hpBase * hpMult * hpPreEx);

  // ═══════════════════════════════════════════════════════════════════════════
  // CHARTS
  // ═══════════════════════════════════════════════════════════════════════════

  // Term: method comparison bar chart
  const termBarData = {
    labels: ['Human Life Value', 'Income Replacement', 'Needs-Based'],
    datasets: [{
      data: [hlv, incomeReplacement, needsBased],
      backgroundColor: [cssVar('--navy'), cssVar('--gold'), cssVar('--green')],
      borderRadius: 6, barThickness: 28,
    }],
  };
  const termBarOpts = {
    ...chartOpts(isDark), indexAxis: 'y',
    scales: {
      ...chartOpts(isDark).scales,
      x: { ...chartOpts(isDark).scales.x },
      y: { ...chartOpts(isDark).scales.y, ticks: { ...chartOpts(isDark).scales.y.ticks, callback: undefined } },
    },
  };

  // Health: medical inflation line chart
  const medInflChartData = {
    labels: projYears.map(y => y + 'yr'),
    datasets: [
      {
        label: 'Avg Hospitalisation Cost',
        data: projCosts,
        borderColor: cssVar('--red'),
        backgroundColor: 'rgba(192,57,43,0.08)',
        fill: true, tension: 0.35, pointRadius: 4,
      },
      ...(totalHealthCover > 0 ? [{
        label: 'Real Value of Your Cover',
        data: coverRealValue,
        borderColor: cssVar('--navy'),
        borderDash: [6, 4],
        backgroundColor: 'transparent',
        fill: false, tension: 0.35, pointRadius: 4,
      }] : []),
    ],
  };

  // Myths: premium vs age chart
  const premAgeData = {
    labels: ['25', '30', '35', '40', '45', '50'],
    datasets: [{
      label: 'Annual Premium (₹1Cr cover)',
      data: [5000, 7000, 10000, 15000, 25000, 40000],
      borderColor: cssVar('--red'),
      backgroundColor: 'rgba(192,57,43,0.08)',
      fill: true, tension: 0.35, pointRadius: 5,
    }],
  };

  // Myths: ULIP vs Term+MF comparison
  const ulipYears = [10, 15, 20, 25];
  const ulipCorpus = ulipYears.map(y => {
    // ULIP: ₹1L/yr, ~7% after charges
    let c = 0; for (let i = 0; i < y; i++) c = (c + 100000) * 1.07;
    return Math.round(c);
  });
  const termMfCorpus = ulipYears.map(y => {
    // Term: ₹10K/yr, remaining ₹90K in MF at 12%
    let c = 0; for (let i = 0; i < y; i++) c = (c + 90000) * 1.12;
    return Math.round(c);
  });
  const ulipBarData = {
    labels: ulipYears.map(y => y + ' yrs'),
    datasets: [
      { label: 'ULIP (₹1L/yr)', data: ulipCorpus, backgroundColor: cssVar('--red'), borderRadius: 4, barThickness: 22 },
      { label: 'Term + MF (₹1L/yr)', data: termMfCorpus, backgroundColor: cssVar('--green'), borderRadius: 4, barThickness: 22 },
    ],
  };

  // ═══════════════════════════════════════════════════════════════════════════
  // PDF EXPORT
  // ═══════════════════════════════════════════════════════════════════════════
  const heroVal = tab === 'term' ? (termGap > 0 ? fmtShort(termGap) : 'Adequate')
    : tab === 'health' ? (healthGap > 0 ? fmtShort(healthGap) : 'Adequate') : '—';
  const heroLabel = tab === 'term' ? 'Term Cover Gap' : tab === 'health' ? 'Health Cover Gap' : 'Insurance Myths';

  // ═══════════════════════════════════════════════════════════════════════════
  // PILL SELECTOR HELPER
  // ═══════════════════════════════════════════════════════════════════════════
  const PillGroup = ({ options, value, onChange }) => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
      {options.map(o => (
        <button key={o.id} onClick={() => onChange(o.id)}
          style={{
            padding: '6px 14px', borderRadius: 20, fontSize: 12, fontWeight: 500,
            border: `1px solid ${value === o.id ? 'var(--navy)' : 'var(--border)'}`,
            background: value === o.id ? 'var(--navy-dim)' : 'var(--surface)',
            color: value === o.id ? 'var(--navy)' : 'var(--text2)',
            cursor: 'pointer', transition: 'all .15s ease',
          }}>
          {o.label}
        </button>
      ))}
    </div>
  );

  // ═══════════════════════════════════════════════════════════════════════════
  // RENDER
  // ═══════════════════════════════════════════════════════════════════════════
  return (
    <div key={resetKey}>
      <ConceptCard
        title="Insurance is not an investment. It is a non-negotiable shield that protects everything else you've built."
        rules={[
          '<strong>Term Life tab</strong> — uses three independent methods (Human Life Value, Income Replacement, Needs-Based) to calculate how much cover you actually need. The recommendation is the highest of the three.',
          '<strong>Health Insurance tab</strong> — recommends base cover + family floater based on your city, family size, and income. Shows how medical inflation erodes your cover over time.',
          '<strong>Myth Buster tab</strong> — data-backed answers to the four most dangerous insurance misconceptions that cost Indian families lakhs.',
          '<strong>This is not the basic check in Emergency Fund.</strong> That module does a quick 10× income rule-of-thumb. This calculator runs the full analysis with all three methods.',
        ]}
        footer="Term Life → Health Insurance → Myth Buster. Run each tab and understand the gap before buying anything."
      />

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginBottom: 8 }}>
        <ModulePDFExport
          moduleName="InsuranceCalc"
          accentColor="var(--navy)"
          heroValue={heroVal}
          heroLabel={heroLabel}
          inputs={tab === 'term' ? [
            { label: 'Age', value: p.age },
            { label: 'Retirement Age', value: p.retireAge },
            { label: 'Annual Income', value: fmtShort(income) },
            { label: 'Existing Cover', value: fmtShort(p.existingTermCover) },
          ] : [
            { label: 'Age', value: p.hAge },
            { label: 'Family', value: FAMILY_OPTIONS.find(f => f.id === p.familySize)?.label },
            { label: 'City', value: CITY_OPTIONS.find(c => c.id === p.cityTier)?.label },
            { label: 'Current Cover', value: fmtShort(totalHealthCover) },
          ]}
          results={tab === 'term' ? [
            { label: 'Recommended Cover', value: fmtShort(recommended), badge: termVerdict, badgeBg: termVerdict === 'Adequate' ? 'rgba(42,140,122,0.15)' : 'rgba(192,57,43,0.15)', badgeColor: termVerdict === 'Adequate' ? '#2a8c7a' : '#c0392b' },
            { label: 'Coverage Gap', value: termGap > 0 ? fmtShort(termGap) : 'None', color: termGap > 0 ? '#c0392b' : '#2a8c7a' },
            { label: 'Est. Annual Premium', value: fmtShort(annualPremium), color: '#6b6560' },
          ] : [
            { label: 'Recommended Cover', value: fmtShort(recFloater), badge: healthGap > 0 ? 'Gap' : 'OK', badgeBg: healthGap > 0 ? 'rgba(192,57,43,0.15)' : 'rgba(42,140,122,0.15)', badgeColor: healthGap > 0 ? '#c0392b' : '#2a8c7a' },
            { label: 'Coverage Gap', value: healthGap > 0 ? fmtShort(healthGap) : 'None', color: healthGap > 0 ? '#c0392b' : '#2a8c7a' },
          ]}
        />
        <ResetButton keys={[LS]} onReset={() => setResetKey(k => k + 1)} />
      </div>

      {/* ── Tab row ── */}
      <div className="tab-row">
        {[['term', 'Term Life'], ['health', 'Health Insurance'], ['myths', 'Myth Buster']].map(([id, label]) => (
          <button key={id} className={`tab-btn${tab === id ? ' active' : ''}`} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </div>

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* TAB 1: TERM LIFE */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      {tab === 'term' && (<>
        <div className="section-label">Term Life Insurance Calculator</div>
        <div className="info-strip">
          Three independent methods calculate how much term cover you need. The recommendation is the highest value — because underinsurance means the calculation that matters most is the one you missed.
        </div>

        <div className="grid2" style={{ marginBottom: 18 }}>
          {/* Left: Inputs */}
          <div className="card">
            <div className="card-title">Your Profile</div>
            <SliderControl label="Your Age" min={20} max={60} step={1} value={p.age} onChange={v => set('age', v)} />
            <SliderControl label="Retirement Age" min={40} max={70} step={1} value={p.retireAge} onChange={v => set('retireAge', v)} />
            <SliderControl label="Annual Expenses (₹)" min={100000} max={5000000} step={50000} value={p.annualExpenses} onChange={v => set('annualExpenses', v)} unit="₹" />
            <SliderControl label="Home Loan Outstanding (₹)" min={0} max={30000000} step={100000} value={p.homeLoan} onChange={v => set('homeLoan', v)} unit="₹" />
            <SliderControl label="Car Loan Outstanding (₹)" min={0} max={5000000} step={50000} value={p.carLoan} onChange={v => set('carLoan', v)} unit="₹" />
            <SliderControl label="Other Debts (₹)" min={0} max={10000000} step={50000} value={p.otherDebt} onChange={v => set('otherDebt', v)} unit="₹" />
            <SliderControl label="Number of Dependents" min={0} max={6} step={1} value={p.dependents} onChange={v => set('dependents', v)} />
            <SliderControl label="Child Education Fund / Child (₹)" min={500000} max={10000000} step={500000} value={p.childEdFund} onChange={v => set('childEdFund', v)} unit="₹"
              hint="Target corpus for each child's higher education" />
            <SliderControl label="Spouse Age" min={20} max={70} step={1} value={p.spouseAge} onChange={v => set('spouseAge', v)} />
            <SliderControl label="Spouse Life Expectancy" min={60} max={95} step={1} value={p.spouseLifeExp} onChange={v => set('spouseLifeExp', v)} />
            <SliderControl label="Existing Term Cover (₹)" min={0} max={100000000} step={500000} value={p.existingTermCover} onChange={v => set('existingTermCover', v)} unit="₹" />
            <SliderControl label="Assumed Inflation (%)" min={3} max={10} step={0.5} value={p.inflation} onChange={v => set('inflation', v)} suffix="%" />
          </div>

          {/* Right: Results */}
          <div className="card">
            <div className="card-title">Recommended Cover</div>

            {/* Hero metric */}
            <div style={{ background: 'var(--navy-dim)', border: '1px solid var(--navy-border)', borderRadius: 'var(--rs)', padding: '16px 18px', marginBottom: 16 }}>
              <div style={{ fontSize: 11, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.6px', color: 'var(--navy)', marginBottom: 6 }}>Recommended Term Cover</div>
              <div style={{ fontFamily: "var(--font-mono)", fontSize: 34, fontWeight: 500, color: 'var(--navy)', lineHeight: 1 }}>
                <AnimatedNumber value={recommended} formatter={fmtShort} />
              </div>
              <div style={{ fontSize: 12, color: 'var(--text2)', marginTop: 6 }}>Highest of the three valuation methods</div>
            </div>

            {/* Three method cards */}
            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr 1fr', gap: 10, marginBottom: 16 }}>
              {[
                { label: 'Human Life Value', val: hlv, col: 'var(--navy)', sub: 'PV of future income' },
                { label: 'Income Replacement', val: incomeReplacement, col: 'var(--gold)', sub: p.annualExpenses > 0 ? irMult + '× annual expenses' : '' },
                { label: 'Needs-Based', val: needsBased, col: 'var(--green)', sub: 'Debts + education + spouse' },
              ].map((m, i) => (
                <div key={i} className="h-card" style={{ borderTop: `3px solid ${m.col}` }}>
                  <div className="hl">{m.label}</div>
                  <div className="hv" style={{ color: m.col }}>{fmtShort(m.val)}</div>
                  <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 3 }}>{m.sub}</div>
                </div>
              ))}
            </div>

            {/* Bar chart */}
            <div style={{ height: 160, marginBottom: 16 }}>
              <Bar data={termBarData} options={termBarOpts} />
            </div>

            {/* Verdict strip */}
            {termGap > 0 ? (
              <div style={{
                background: termVerdict === 'Underinsured' ? 'var(--gold-dim)' : 'var(--red-dim)',
                border: `1px solid ${termVerdict === 'Underinsured' ? 'var(--gold-border-soft)' : 'var(--red-border)'}`,
                borderRadius: 'var(--rs)', padding: '12px 14px', marginBottom: 14,
              }}>
                <div style={{ fontSize: 12, color: 'var(--text2)', lineHeight: 1.6 }}>
                  Coverage gap: <strong style={{ color: 'var(--text)' }}>{fmtShort(termGap)}</strong>
                  <span style={{ margin: '0 6px', color: 'var(--text3)' }}>·</span>
                  Status: <strong style={{ color: termColor }}>{termVerdict}</strong>
                </div>
              </div>
            ) : (
              <div style={{ background: 'var(--green-dim)', border: '1px solid var(--green-border)', borderRadius: 'var(--rs)', padding: '10px 14px', marginBottom: 14 }}>
                <div style={{ fontSize: 12, color: 'var(--green)' }}>
                  ✓ Your existing cover of {fmtShort(p.existingTermCover)} meets the recommended amount. Review every 3–5 years.
                </div>
              </div>
            )}

            {/* Premium estimate */}
            <div className="h-card">
              <div className="hl">Estimated Annual Premium</div>
              <div className="hv">{fmtShort(annualPremium)}<span style={{ fontSize: 12, color: 'var(--text3)', fontFamily: 'inherit' }}>/yr</span></div>
              <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 3 }}>
                ~₹{ratePerLakh}/lakh/yr for age {p.age} · Pure online term plan
              </div>
            </div>

            {/* Insights */}
            <div style={{ marginTop: 16 }}>
              {p.existingTermCover === 0 && p.dependents > 0 && (
                <div className="insight red" style={{ marginBottom: 10 }}>
                  <span className="insight-icon">◆</span>
                  <div className="insight-body"><strong>You have dependents but zero term cover.</strong> This is the single most critical gap in your financial plan. A pure term policy at age {p.age} costs less than {fmtShort(Math.round(annualPremium / 12))}/month.</div>
                </div>
              )}
              <div className="insight navy" style={{ marginBottom: 10 }}>
                <span className="insight-icon">◈</span>
                <div className="insight-body"><strong>Never mix insurance with investment.</strong> Buy a pure term plan for protection and invest separately in mutual funds. ULIPs, endowment plans, and money-back policies are almost always a worse deal.</div>
              </div>
            </div>
          </div>
        </div>
      </>)}

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* TAB 2: HEALTH INSURANCE */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      {tab === 'health' && (<>
        <div className="section-label">Health Insurance Calculator</div>
        <div className="info-strip">
          Healthcare inflation in India runs at ~14% per year. A ₹10L cover today will buy you only ₹2.6L of care in 10 years. The goal is to cover the gap before a medical event forces you to liquidate your investments.
        </div>

        <div className="grid2" style={{ marginBottom: 18 }}>
          {/* Left: Inputs */}
          <div className="card">
            <div className="card-title">Your Profile</div>
            <SliderControl label="Your Age" min={18} max={65} step={1} value={p.hAge} onChange={v => set('hAge', v)} />

            <div style={{ marginBottom: 6 }}>
              <span className="ctrl-label">Family Size</span>
            </div>
            <PillGroup options={FAMILY_OPTIONS} value={p.familySize} onChange={v => set('familySize', v)} />

            <div style={{ marginBottom: 6 }}>
              <span className="ctrl-label">City Tier</span>
            </div>
            <PillGroup options={CITY_OPTIONS} value={p.cityTier} onChange={v => set('cityTier', v)} />

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
              <span className="ctrl-label" style={{ flex: 1 }}>Pre-existing Conditions</span>
              <button onClick={() => set('preExisting', !p.preExisting)}
                style={{
                  padding: '5px 14px', borderRadius: 16, fontSize: 12, fontWeight: 500,
                  border: `1px solid ${p.preExisting ? 'var(--red)' : 'var(--border)'}`,
                  background: p.preExisting ? 'var(--red-dim)' : 'var(--surface)',
                  color: p.preExisting ? 'var(--red)' : 'var(--text3)',
                  cursor: 'pointer',
                }}>
                {p.preExisting ? 'Yes' : 'No'}
              </button>
            </div>

            <SliderControl label="Employer Health Cover (₹)" min={0} max={5000000} step={100000} value={p.employerCover} onChange={v => set('employerCover', v)} unit="₹"
              hint="Company group mediclaim — do not rely on this alone" />
            <SliderControl label="Personal Health Cover (₹)" min={0} max={10000000} step={100000} value={p.personalCover} onChange={v => set('personalCover', v)} unit="₹"
              hint="Your own policy — base + top-up if any" />
          </div>

          {/* Right: Results */}
          <div className="card">
            <div className="card-title">Recommendations</div>

            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: 10, marginBottom: 16 }}>
              <div className="h-card">
                <div className="hl">Recommended Cover</div>
                <div className="hv" style={{ color: 'var(--navy)' }}>{fmtShort(recFloater)}</div>
                <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 3 }}>
                  {FAMILY_OPTIONS.find(f => f.id === p.familySize)?.label} · {CITY_OPTIONS.find(c => c.id === p.cityTier)?.label}
                </div>
              </div>
              <div className="h-card">
                <div className="hl">Your Current Cover</div>
                <div className="hv" style={{ color: totalHealthCover > 0 ? 'var(--text)' : 'var(--text3)' }}>
                  {totalHealthCover > 0 ? fmtShort(totalHealthCover) : '—'}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 3 }}>
                  {p.employerCover > 0 ? `Employer ${fmtShort(p.employerCover)}` : ''}
                  {p.employerCover > 0 && p.personalCover > 0 ? ' + ' : ''}
                  {p.personalCover > 0 ? `Personal ${fmtShort(p.personalCover)}` : ''}
                  {totalHealthCover === 0 ? 'No cover entered' : ''}
                </div>
              </div>
              <div className="h-card">
                <div className="hl">Coverage Gap</div>
                <div className="hv" style={{ color: healthGap > 0 ? 'var(--red)' : 'var(--green)' }}>
                  {healthGap > 0 ? fmtShort(healthGap) : '✓ Covered'}
                </div>
              </div>
              <div className="h-card">
                <div className="hl">Est. Annual Premium</div>
                <div className="hv">{fmtShort(estPremium)}<span style={{ fontSize: 12, color: 'var(--text3)', fontFamily: 'inherit' }}>/yr</span></div>
                <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 3 }}>Approximate · varies by insurer</div>
              </div>
            </div>

            {/* Super top-up strip */}
            {needsSuperTopUp && (
              <div style={{ background: 'var(--gold-dim)', border: '1px solid var(--gold-border-soft)', borderRadius: 'var(--rs)', padding: '12px 14px', marginBottom: 14 }}>
                <div style={{ fontSize: 12, color: 'var(--text2)', lineHeight: 1.6 }}>
                  Consider a <strong style={{ color: 'var(--text)' }}>super top-up</strong> of {fmtShort(superTopUpAmount)} with a {fmtShort(superTopUpDeductible)} deductible. Costs ₹3,000–8,000/year for significant additional cover.
                </div>
              </div>
            )}

            {/* Employer cover warning */}
            {p.employerCover > 0 && p.personalCover === 0 && (
              <div className="insight red" style={{ marginBottom: 14 }}>
                <span className="insight-icon">◆</span>
                <div className="insight-body"><strong>You only have employer cover.</strong> It disappears the day your employment ends — often exactly when a health event makes switching jobs difficult. Get a personal policy immediately while you are healthy and premiums are low.</div>
              </div>
            )}

            {/* Medical inflation chart */}
            <div className="card-title" style={{ marginTop: 8 }}>Medical Inflation Impact</div>
            <div style={{ fontSize: 12, color: 'var(--text3)', marginBottom: 12 }}>
              Average hospitalisation cost vs. real purchasing power of your current cover — at 14% annual healthcare inflation.
            </div>
            <div style={{ height: 220, marginBottom: 14 }}>
              <Line data={medInflChartData} options={chartOpts(isDark)} />
            </div>

            {/* Projection strip */}
            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr 1fr' : '1fr 1fr 1fr', gap: 8 }}>
              {[10, 20, 30].map(y => {
                const idx = projYears.indexOf(y);
                return (
                  <div key={y} className="h-card">
                    <div className="hl">In {y} years</div>
                    <div className="hv" style={{ color: 'var(--red)', fontSize: 16 }}>{fmtShort(projCosts[idx])}</div>
                    <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 3 }}>
                      avg hospitalisation
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </>)}

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* TAB 3: MYTH BUSTER */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      {tab === 'myths' && (<>
        <div className="section-label">Insurance Myth Buster</div>
        <div className="info-strip">
          Four data-backed answers to the most expensive misconceptions about insurance in India.
        </div>

        {/* Myth 1: Employer cover */}
        <div className="card" style={{ marginBottom: 14 }}>
          <div className="card-title" style={{ color: 'var(--red)' }}>Myth #1: "My employer covers me"</div>
          <div style={{ fontSize: 12.5, color: 'var(--text2)', lineHeight: 1.7, marginBottom: 14 }}>
            Employer group health insurance ends when your employment ends. If you develop a health condition at 42 and switch jobs, you lose coverage exactly when you need it most — and buying a new personal policy with pre-existing conditions costs 30–50% more, if the insurer accepts you at all.
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr 1fr', gap: 10 }}>
            {[
              { label: 'Personal policy at age 30', val: '₹8K–12K/yr', col: 'var(--green)', sub: 'No loading, full portability' },
              { label: 'Personal policy at age 45', val: '₹25K–40K/yr', col: 'var(--gold)', sub: '3× the cost, possible exclusions' },
              { label: 'With pre-existing at 45', val: '₹35K–55K/yr', col: 'var(--red)', sub: '+ 2–4yr waiting period on claims' },
            ].map((c, i) => (
              <div key={i} className="h-card" style={{ borderTop: `3px solid ${c.col}` }}>
                <div className="hl">{c.label}</div>
                <div className="hv" style={{ color: c.col }}>{c.val}</div>
                <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 3 }}>{c.sub}</div>
              </div>
            ))}
          </div>
          <div className="insight green" style={{ marginTop: 12 }}>
            <span className="insight-icon">✓</span>
            <div className="insight-body"><strong>Buy a personal policy now while you're healthy.</strong> Use employer cover as a bonus layer, not your primary shield.</div>
          </div>
        </div>

        {/* Myth 2: I'll buy later */}
        <div className="card" style={{ marginBottom: 14 }}>
          <div className="card-title" style={{ color: 'var(--red)' }}>Myth #2: "I'll buy insurance later"</div>
          <div style={{ fontSize: 12.5, color: 'var(--text2)', lineHeight: 1.7, marginBottom: 14 }}>
            Term insurance premiums rise exponentially with age. A 30-year-old pays ₹7,000/yr for ₹1Cr cover. A 45-year-old pays ₹25,000/yr — 3.5× more for the same cover. And that assumes no health issues develop in those 15 years.
          </div>
          <div style={{ height: 220, marginBottom: 14 }}>
            <Line data={premAgeData} options={{
              ...chartOpts(isDark),
              scales: {
                ...chartOpts(isDark).scales,
                x: { ...chartOpts(isDark).scales.x, title: { display: true, text: 'Age at Purchase', color: cssVar('--text3'), font: { size: 11 } } },
              }
            }} />
          </div>
          <div className="insight navy">
            <span className="insight-icon">◈</span>
            <div className="insight-body"><strong>Every year you delay costs you money — permanently.</strong> Term premiums lock in at purchase age. Buy at 30 and you pay the 30-year-old rate for life.</div>
          </div>
        </div>

        {/* Myth 3: ULIPs */}
        <div className="card" style={{ marginBottom: 14 }}>
          <div className="card-title" style={{ color: 'var(--red)' }}>Myth #3: "ULIPs are good investments"</div>
          <div style={{ fontSize: 12.5, color: 'var(--text2)', lineHeight: 1.7, marginBottom: 14 }}>
            ULIPs charge 2–4% in fees (premium allocation, fund management, mortality charges), leaving 6–7% net returns. A pure term plan costs ~₹10K/yr for ₹1Cr cover. Invest the difference in a diversified mutual fund at 12% CAGR and the gap is staggering.
          </div>
          <div style={{ fontSize: 12, color: 'var(--text3)', marginBottom: 10 }}>
            Comparison: ₹1L/yr · ULIP (7% net) vs Term (₹10K) + MF (₹90K at 12%)
          </div>
          <div style={{ height: 220, marginBottom: 14 }}>
            <Bar data={ulipBarData} options={chartOpts(isDark)} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr 1fr' : 'repeat(4, 1fr)', gap: 8, marginBottom: 12 }}>
            {ulipYears.map((y, i) => (
              <div key={y} className="h-card">
                <div className="hl">{y} years</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 6 }}>
                  <div><span style={{ fontSize: 10, color: 'var(--red)' }}>ULIP</span> <span className="hv" style={{ fontSize: 14 }}>{fmtShort(ulipCorpus[i])}</span></div>
                  <div><span style={{ fontSize: 10, color: 'var(--green)' }}>Term+MF</span> <span className="hv" style={{ fontSize: 14, color: 'var(--green)' }}>{fmtShort(termMfCorpus[i])}</span></div>
                </div>
              </div>
            ))}
          </div>
          <div className="insight green">
            <span className="insight-icon">✓</span>
            <div className="insight-body"><strong>Keep insurance and investment separate.</strong> Term plan for protection. Mutual funds for wealth. The math is unambiguous at every time horizon.</div>
          </div>
        </div>

        {/* Myth 4: I'm young */}
        <div className="card" style={{ marginBottom: 14 }}>
          <div className="card-title" style={{ color: 'var(--red)' }}>Myth #4: "I'm young, I don't need health insurance"</div>
          <div style={{ fontSize: 12.5, color: 'var(--text2)', lineHeight: 1.7, marginBottom: 14 }}>
            Medical emergencies don't wait for old age. Accidents, dengue, appendicitis, and pregnancies happen to people in their 20s and 30s. One hospitalisation without insurance can wipe out years of savings.
          </div>
          <div style={{ fontSize: 12, color: 'var(--text3)', marginBottom: 10 }}>Current metro hospitalisation costs (₹):</div>
          <div style={{ overflowX: 'auto' }}>
            <table className="proj-table">
              <thead>
                <tr>
                  <th style={{ textAlign: 'left' }}>Procedure</th>
                  <th style={{ textAlign: 'right' }}>Typical Cost</th>
                </tr>
              </thead>
              <tbody>
                {HOSP_COSTS.map((h, i) => (
                  <tr key={i}>
                    <td style={{ color: 'var(--text2)' }}>{h.item}</td>
                    <td style={{ textAlign: 'right', fontFamily: "var(--font-mono)", fontSize: 13, color: 'var(--red)' }}>{fmtFull(h.cost)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="insight navy" style={{ marginTop: 12 }}>
            <span className="insight-icon">◈</span>
            <div className="insight-body"><strong>A ₹10L health policy at age 25 costs under ₹6,000/yr.</strong> That is less than ₹500/month for peace of mind against a ₹4L cardiac emergency or a ₹15L cancer treatment. The question is not whether you can afford insurance — it is whether you can afford not having it.</div>
          </div>
        </div>
      </>)}
    </div>
  );
}
