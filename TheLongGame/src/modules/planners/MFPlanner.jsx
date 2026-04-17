import React, { useState, useEffect, useRef, useCallback } from 'react';
import ResetButton from '../../components/ResetButton';
import ModulePDFExport from '../../components/ModulePDFExport';
import { useIsMobile } from '../../hooks/useIsMobile';
import { Line, Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement,
  LineElement, BarElement, Title, Tooltip, Legend, Filler
} from 'chart.js';
import SliderControl from '../../components/SliderControl';
import Toggle from '../../components/Toggle';
import ConceptCard from '../../components/ConceptCard';
import { useApp } from '../../hooks/useAppState';
import AnimatedNumber from '../../components/AnimatedNumber';
import { fmtShort, fmtFull, sipFV, stepUpSipFV, lsGet, lsSet, computeSipXIRR } from '../../utils/finance';
import { cssVar } from '../../utils/chartHelpers';
import { DEFAULT_ALLOCS } from '../../utils/constants';

const ALLOC_RATES = Object.fromEntries(DEFAULT_ALLOCS.map(a => [a.id, a.rate]));

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend, Filler);

const LS = 'tlg_mf_v2';

function loadSaved() {
  return lsGet(LS, {
    sip: 100000, horizon: 12, cagr: 12, stepUp: 10,
    stepUpOn: true, harvestOn: true, inflationOn: false,
    activeTab: 'growth',
    // lumpsum
    lsAmt: 1000000, lsCagr: 12, lsHorizon: 12, lsSipOn: false, lsInflOn: false,
    // gain / slab for tax
    gain: 100000, slab: 30,
  });
}

export default function MFPlanner() {
  const [resetKey, setResetKey] = React.useState(0);
  const isMobile = useIsMobile();
  const { allocs, updateAlloc, globalSlabRate, setGlobalSlabRate, regime, theme } = useApp();
  const isDark = theme === 'dark';
  const [p, setP] = useState(loadSaved);
  const [activeTab, setActiveTab] = useState(p.activeTab || 'growth');

  useEffect(() => { setP(loadSaved()); setActiveTab('growth'); }, [resetKey]);

  const set = useCallback((key, val) => {
    setP(prev => {
      const next = { ...prev, [key]: val };
      lsSet(LS, next);
      return next;
    });
  }, []);

  // ── Calculations ──────────────────────────────────────────────────────────
  const sipAmt   = p.sip;
  const horizon  = p.horizon;
  const cagr     = p.cagr / 100;
  const stepUpR  = p.stepUp / 100;

  const flatCorpus   = sipFV(sipAmt, cagr, horizon);
  const stepUpCorpus = p.stepUpOn ? stepUpSipFV(sipAmt, stepUpR, cagr, horizon) : flatCorpus;
  const totalCorpus  = p.stepUpOn ? stepUpCorpus : flatCorpus;

  const totalInvestedFlat   = sipAmt * 12 * horizon;
  let   totalInvestedStepUp = 0;
  if (p.stepUpOn) {
    let s = sipAmt;
    for (let y = 0; y < horizon; y++) { totalInvestedStepUp += s * 12; s *= (1 + stepUpR); }
  } else {
    totalInvestedStepUp = totalInvestedFlat;
  }
  const totalInvested = p.stepUpOn ? totalInvestedStepUp : totalInvestedFlat;

  const wealthMult  = totalInvested > 0 ? totalCorpus / totalInvested : 0;
  const realCorpus  = totalCorpus / Math.pow(1.06, horizon);
  const inflGap     = totalCorpus - realCorpus;
  const realMult    = totalInvested > 0 ? realCorpus / totalInvested : 0;

  // Real XIRR (Newton-Raphson on monthly cashflows)
  const xirr    = computeSipXIRR(sipAmt, cagr, horizon, p.stepUpOn ? stepUpR : 0);
  const xirrPct = (xirr * 100).toFixed(2);

  // LTCG harvest
  const harvestGain = 125000;
  const taxSaved    = p.harvestOn ? harvestGain * 0.125 : 0;

  // Lumpsum
  const lsCorpus    = p.lsAmt * Math.pow(1 + p.lsCagr / 100, p.lsHorizon);
  const lsGain      = lsCorpus - p.lsAmt;
  const lsMult      = p.lsAmt > 0 ? lsCorpus / p.lsAmt : 0;
  const lsTax       = Math.max(0, lsGain - 125000) * 0.125;
  const lsPostTax   = lsCorpus - lsTax;
  const lsReal      = lsCorpus / Math.pow(1.06, p.lsHorizon);
  const lsSipCorpus = sipFV(sipAmt, p.lsCagr / 100, p.lsHorizon);
  const lsCombo     = lsCorpus + (p.lsSipOn ? lsSipCorpus : 0);

  // Combined XIRR for lump+SIP
  const lsComboXIRR = p.lsSipOn ? (() => {
    const flows = [{ t: 0, amt: -p.lsAmt }];
    for (let m = 1; m <= p.lsHorizon * 12; m++) flows.push({ t: m / 12, amt: -sipAmt });
    flows.push({ t: p.lsHorizon, amt: lsCombo });
    let r = p.lsCagr / 100;
    for (let i = 0; i < 120; i++) {
      let f = 0, df = 0;
      flows.forEach(cf => { const d = Math.pow(1 + r, cf.t); f += cf.amt / d; df -= cf.t * cf.amt / (d * (1 + r)); });
      if (Math.abs(df) < 1e-14) break;
      const nr = r - f / df;
      if (Math.abs(nr - r) < 1e-9) { r = nr; break; }
      r = (r + nr) / 2;
      if (r < -0.999) r = 0.01;
    }
    return (r * 100).toFixed(2);
  })() : null;

  // ── Growth chart data ─────────────────────────────────────────────────────
  const growthLabels = Array.from({ length: horizon + 1 }, (_, i) => i === 0 ? 'Now' : 'Yr ' + i);
  const investedData = [], flatData = [], stepUpData = [], realData = [];
  let cumFlat = 0, cumSU = 0, curSip = sipAmt;
  investedData.push(0); flatData.push(0); stepUpData.push(0); realData.push(0);
  for (let y = 1; y <= horizon; y++) {
    cumFlat = sipFV(sipAmt, cagr, y);
    cumSU   = p.stepUpOn ? stepUpSipFV(sipAmt, stepUpR, cagr, y) : cumFlat;
    investedData.push(sipAmt * 12 * y);
    flatData.push(Math.round(cumFlat));
    stepUpData.push(Math.round(cumSU));
    realData.push(Math.round(cumSU / Math.pow(1.06, y)));
  }

  const growthChartData = {
    labels: growthLabels,
    datasets: [
      { label: 'Amount Invested', data: investedData, borderColor: cssVar('--navy'), backgroundColor: cssVar('--navy-dim'), borderWidth: 2, fill: true, tension: 0.3, pointRadius: 0 },
      { label: 'Flat SIP Corpus', data: flatData, borderColor: cssVar('--indigo'), backgroundColor: 'transparent', borderWidth: 2, fill: false, tension: 0.3, pointRadius: 0 },
      { label: 'Step-Up Corpus', data: stepUpData, borderColor: cssVar('--gold'), backgroundColor: 'transparent', borderWidth: 2.5, fill: false, tension: 0.3, pointRadius: 0 },
      ...(p.inflationOn ? [{ label: 'Real Value', data: realData, borderColor: cssVar('--green'), borderWidth: 2, borderDash: [5, 4], fill: false, tension: 0.3, pointRadius: 0 }] : []),
    ],
  };

  const grid = isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)';
  const chartOptions = {
    responsive: true, maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: { legend: { display: false }, tooltip: { backgroundColor: cssVar('--surface'), titleColor: cssVar('--text'), bodyColor: cssVar('--text2'), borderColor: cssVar('--border'), borderWidth: 1, padding: 10, cornerRadius: 8, callbacks: { label: ctx => ' ' + ctx.dataset.label + ': ' + fmtShort(ctx.raw) } } },
    scales: {
      x: { grid: { color: grid }, ticks: { color: cssVar('--text3'), font: { size: 11 } } },
      y: { grid: { color: grid }, ticks: { color: cssVar('--text3'), font: { size: 11 }, callback: v => fmtShort(v) } },
    },
  };

  // ── Step-up chart ─────────────────────────────────────────────────────────
  const stepUpLabels = Array.from({ length: horizon }, (_, i) => 'Yr ' + (i + 1));
  const stepUpAmounts = Array.from({ length: horizon }, (_, i) => Math.round(sipAmt * Math.pow(1 + stepUpR, i)));
  const stepUpChartData = {
    labels: stepUpLabels,
    datasets: [{ label: 'Monthly SIP', data: stepUpAmounts, backgroundColor: cssVar('--navy'), borderColor: cssVar('--navy'), borderWidth: 1 }],
  };

  // ── Year-by-year table ────────────────────────────────────────────────────
  const tableRows = Array.from({ length: horizon }, (_, i) => {
    const y = i + 1;
    const corpus = p.stepUpOn ? stepUpSipFV(sipAmt, stepUpR, cagr, y) : sipFV(sipAmt, cagr, y);
    let invested = 0;
    if (p.stepUpOn) {
      let s = sipAmt;
      for (let j = 0; j < y; j++) { invested += s * 12; s *= (1 + stepUpR); }
    } else {
      invested = sipAmt * 12 * y;
    }
    const gains = corpus - invested;
    const ltcg  = Math.max(0, gains - 125000) * 0.125;
    return { y, corpus, invested, gains, ltcg };
  });

  // ── Allocation info toggle ────────────────────────────────────────────────
  const [openInfo, setOpenInfo] = useState(() => new Set());
  const toggleInfo = useCallback((id) => {
    setOpenInfo(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  }, []);

  // ── Allocation panel ──────────────────────────────────────────────────────
  const totalAllocPct = allocs.reduce((s, a) => s + a.pct, 0);
  const totalAllocAmt = allocs.reduce((s, a) => s + Math.round(sipAmt * a.pct / 100), 0);
  const allocOk = Math.abs(totalAllocPct - 100) < 0.01;
  const blendedCagr   = parseFloat((allocs.reduce((s, a) => s + a.pct * (ALLOC_RATES[a.id] || 0), 0) / 100).toFixed(1));
  const cagrMatchesBlend = Math.abs(p.cagr - blendedCagr) < 0.05;

  // ── Tax panel ─────────────────────────────────────────────────────────────
  const annualGains = p.gain;
  const ltcgTax     = Math.max(0, annualGains - 125000) * 0.125;
  const harvested   = p.harvestOn ? Math.min(annualGains, 125000) : 0;
  const taxableGain = p.harvestOn ? Math.max(0, annualGains - 125000) : annualGains;

  return (
    <div key={resetKey}>
      <ConceptCard
        title="Compounding is just time doing arithmetic. The longer you leave it alone, the more violent the math gets."
        rules={[
          '<strong>Set your SIP and horizon</strong> — enter your monthly investment, how many years you\'ll run it, and the expected annual return. The KPI strip at the top updates instantly with your projected corpus, total invested, and XIRR.',
          '<strong>Allocate across fund types</strong> — the right card lets you split your SIP across equity, debt, gold, and international funds. The total must equal 100%. This allocation feeds directly into the Is It Healthy? planner.',
          '<strong>Use the toggles</strong> — <em>Step-Up SIP</em> models an annual increase to your SIP. <em>LTCG Harvesting</em> shows how redeeming ₹1.25L of gains each year reduces your eventual tax bill. <em>Inflation toggle</em> reveals the real purchasing power of your projected corpus.',
          '<strong>Switch tabs for more</strong> — the <em>Lumpsum</em> tab runs a one-time investment projection and compares it against your SIP. The <em>Allocation</em> tab shows your asset mix. The <em>Tax</em> tab calculates fund-wise tax treatment and your LTCG harvest opportunity.',
        ]}
        footer="Your projection updates live as you adjust. Scroll down to set your Investment Parameters and Fund Allocation."
      />

      {/* ── Controls ── */}
      <div style={{ display:'flex', justifyContent:'flex-end', gap:8, marginBottom:8 }}>
        <ModulePDFExport
          moduleName="MFPlanner"
          accentColor="var(--navy)"
          heroValue={fmtShort(totalCorpus)}
          heroLabel="Total Corpus"
          inputs={[
            { label: 'Monthly SIP', value: fmtShort(sipAmt) },
            { label: 'Horizon', value: horizon + ' yrs' },
            { label: 'Expected CAGR', value: (p.cagr).toFixed(1) + '%' },
            { label: 'Step-Up', value: p.stepUpOn ? (p.stepUp).toFixed(1) + '%' : 'Off' },
          ]}
          results={[
            { label: 'Wealth Multiplier', value: wealthMult.toFixed(2) + 'x', badge: wealthMult > 1.5 ? 'Strong' : 'Fair', badgeBg: wealthMult > 1.5 ? 'rgba(42,140,122,0.15)' : 'rgba(184,134,11,0.15)', badgeColor: wealthMult > 1.5 ? '#2a8c7a' : '#b8860b' },
            { label: 'Real Corpus (6% inflation)', value: fmtShort(realCorpus), color: '#6b6560' },
            { label: 'LTCG Tax Savings', value: fmtShort(taxSaved), badge: 'Each Year', badgeBg: 'rgba(27,58,107,0.1)', badgeColor: '#1b3a6b' },
            { label: 'Real XIRR', value: xirrPct + '%', color: '#2a8c7a' },
          ]}
        />
        <ResetButton
          keys={['tlg_mf_v2']}
          onReset={() => setResetKey(k => k + 1)}
        />
      </div>
      {/* ── KPI strip ── */}
      <div className="share-btn-row">
        <div className="section-label" style={{ marginBottom: 0 }}>Your Projection</div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(2,1fr)' : 'repeat(5,1fr)', gap: 12, marginBottom: 18 }}>
        <div className="metric accent">
          <div className="lbl">Monthly SIP</div>
          <div className="val"><AnimatedNumber value={sipAmt} formatter={v=>fmtShort(v)} /></div>
          <div className="sub">{fmtShort(sipAmt * 12)} / year</div>
        </div>
        <div className="metric">
          <div className="lbl">Total Invested</div>
          <div className="val"><AnimatedNumber value={totalInvested} formatter={v=>fmtShort(v)} /></div>
          <div className="sub">over {horizon} years</div>
        </div>
        <div className="metric highlight">
          <div className="lbl">Projected Corpus</div>
          <div className="val"><AnimatedNumber value={totalCorpus} formatter={v=>fmtShort(v)} /></div>
          <div className="sub">at {p.cagr}% CAGR</div>
        </div>
        <div className="metric">
          <div className="lbl">Wealth Multiple</div>
          <div className="val">{wealthMult.toFixed(2)}×</div>
          <div className="sub">on total invested</div>
        </div>
        <div className="metric">
          <div className="lbl">XIRR (est.)</div>
          <div className="val" style={{ color: 'var(--green)' }}>{xirrPct}%</div>
          <div className="sub">{p.stepUpOn ? 'step-up adjusted' : 'annualised return'}</div>
        </div>
      </div>

      {/* Inflation row */}
      {p.inflationOn && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr 1fr', gap: 12, marginBottom: 12 }}>
            <div className="metric" style={{ borderLeft: '3px solid var(--green-border)' }}>
              <div className="lbl">Real Corpus (today's ₹)</div>
              <div className="val" style={{ color: 'var(--green)' }}><AnimatedNumber value={realCorpus} formatter={v=>fmtShort(v)} /></div>
              <div className="sub">at 6% inflation</div>
            </div>
            <div className="metric" style={{ borderLeft: '3px solid var(--red-border)' }}>
              <div className="lbl">Purchasing Power Lost</div>
              <div className="val" style={{ color: 'var(--red)' }}><AnimatedNumber value={inflGap} formatter={v=>fmtShort(v)} /></div>
              <div className="sub">nominal minus real</div>
            </div>
            <div className="metric" style={{ borderLeft: '3px solid var(--gold-border-soft)' }}>
              <div className="lbl">Inflation-Adjusted Multiple</div>
              <div className="val" style={{ color: 'var(--gold)' }}>{realMult.toFixed(2)}×</div>
              <div className="sub">real corpus ÷ invested</div>
            </div>
          </div>
          <div style={{ background: 'var(--green-dim)', border: '1px solid var(--green-border)', borderRadius: 'var(--rs)', padding: '13px 16px', marginBottom: 18, fontSize: '12.5px', color: 'var(--green)', lineHeight: 1.7 }}>
            <span style={{ fontWeight: 500 }}>Inflation impact: </span>
            Your projected corpus of {fmtShort(totalCorpus)} in {horizon} years is worth {fmtShort(realCorpus)} in today's purchasing power at 6% inflation — a real multiple of {realMult.toFixed(2)}× on your investment.
          </div>
        </>
      )}

      {/* ── Inputs ── */}
      <div className="section-label">Your Numbers</div>
      <div className="grid2">
        {/* Left: SIP params */}
        <div className="card">
          <div className="card-title">Investment Parameters</div>

          <SliderControl label="Monthly SIP Amount (₹)" min={500} max={500000} step={500} value={p.sip} onChange={v => set('sip', v)} unit="₹" />
          <SliderControl label="Investment Horizon (years)" min={5} max={30} step={1} value={p.horizon} onChange={v => set('horizon', v)} suffix=" yrs" />
          <SliderControl label="Expected CAGR (%)" min={8} max={20} step={0.5} value={p.cagr} onChange={v => set('cagr', v)} suffix="%" sliderClass="gold-slider" />

          <div style={{ marginTop: 18 }}>
            <Toggle label="Step-Up SIP" sub="Increase SIP annually" checked={p.stepUpOn} onChange={v => set('stepUpOn', v)} />
            {p.stepUpOn && (
              <div style={{ marginTop: 14 }}>
                <SliderControl label="Annual Step-Up Rate (%)" min={1} max={20} step={1} value={p.stepUp} onChange={v => set('stepUp', v)} suffix="%" sliderClass="green-slider" />
              </div>
            )}
            <Toggle label="LTCG Harvesting" sub="₹1.25L exempt annually" checked={p.harvestOn} onChange={v => set('harvestOn', v)} />
            <Toggle label="Show Inflation-Adjusted Value" sub="Real corpus at 6% inflation" checked={p.inflationOn} onChange={v => set('inflationOn', v)} />
          </div>
        </div>

        {/* Right: allocation */}
        <div className="card">
          <div className="card-title">
            <span>Fund Allocation</span>
            <span style={{ fontFamily: "var(--font-mono)", fontSize: 13, fontWeight: 500, color: allocOk ? 'var(--green)' : 'var(--red)' }}>
              {totalAllocPct}%
            </span>
          </div>
          <div style={{ fontSize: 11, color: 'var(--text3)', marginBottom: 12, lineHeight: 1.5 }}>
            Enter % or ₹/month freely. The total must match your monthly SIP. Status shown below.
          </div>
          {allocs.map(fund => {
            const infoOpen = openInfo.has(fund.id);
            return (
              <div className="alloc-item" key={fund.id}>
                <div className="alloc-top">
                  <div className="alloc-dot" style={{ background: fund.color }} />
                  <span className="alloc-name">{fund.name}</span>
                  <span className="alloc-pct">{fund.pct}%</span>
                  <span className="alloc-amt">{fmtShort(Math.round(sipAmt * fund.pct / 100))}/mo</span>
                  <button
                    onClick={() => toggleInfo(fund.id)}
                    title={infoOpen ? 'Hide info' : 'About this fund'}
                    style={{
                      width: 16, height: 16, borderRadius: '50%', flexShrink: 0, padding: 0,
                      border: `1px solid ${infoOpen ? fund.color : 'var(--border)'}`,
                      background: infoOpen ? fund.color : 'transparent',
                      color: infoOpen ? '#fff' : 'var(--text3)',
                      fontSize: 9, fontWeight: 700, cursor: 'pointer',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      lineHeight: 1, transition: 'all .15s',
                    }}
                  >i</button>
                </div>
                {infoOpen && (
                  <div style={{
                    background: 'var(--surface2)', borderRadius: 'var(--rs)',
                    padding: '8px 10px', marginBottom: 6,
                    borderLeft: `2px solid ${fund.color}`,
                  }}>
                    <div style={{ fontSize: 11, color: 'var(--text2)', lineHeight: 1.55, marginBottom: 4 }}>
                      {fund.desc}
                    </div>
                    <div style={{ fontSize: 10, color: 'var(--text3)', fontFamily: 'var(--font-mono)' }}>
                      ≈{fund.rate}% p.a. &nbsp;·&nbsp; {fund.rateNote}
                    </div>
                  </div>
                )}
                <input
                  type="range"
                  min={0} max={100} step={1}
                  value={fund.pct}
                  onChange={e => updateAlloc(fund.id, parseFloat(e.target.value))}
                />
                <div className="alloc-bar-bg">
                  <div className="alloc-bar-fill" style={{ width: fund.pct + '%', background: fund.color }} />
                </div>
              </div>
            );
          })}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--text2)', fontSize: 13 }}>Total allocated</span>
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 13, fontWeight: 500, color: allocOk ? 'var(--green)' : 'var(--red)' }}>
                {fmtShort(totalAllocAmt)}/mo
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--text2)', fontSize: 13 }}>{totalAllocPct > 100 ? 'Over by' : 'Remaining'}</span>
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 13, fontWeight: 500, color: allocOk ? 'var(--green)' : 'var(--gold)' }}>
                {fmtShort(Math.abs(sipAmt - totalAllocAmt))}
              </span>
            </div>
            <div style={{ background: 'var(--surface2)', borderRadius: 3, height: 4, overflow: 'hidden', marginTop: 2 }}>
              <div style={{ height: 4, borderRadius: 3, background: allocOk ? 'var(--green)' : 'var(--red)', width: Math.min(100, totalAllocPct) + '%', transition: 'width .2s' }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--border-light)' }}>
              <div>
                <div style={{ fontSize: 12, color: 'var(--text2)' }}>Blended return</div>
                <div style={{ fontSize: 10, color: 'var(--text3)', marginTop: 1 }}>weighted avg of your allocation</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 16, fontWeight: 500, color: 'var(--navy)' }}>{blendedCagr}%</span>
                {cagrMatchesBlend
                  ? <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--green)', fontFamily: 'var(--font-mono)' }}>✓ in use</span>
                  : <button onClick={() => set('cagr', blendedCagr)}
                      style={{ fontSize: 10, fontWeight: 600, padding: '3px 10px', borderRadius: 20, border: '1px solid var(--navy-border)', background: 'var(--navy-dim)', color: 'var(--navy)', cursor: 'pointer', fontFamily: 'var(--font-mono)', letterSpacing: '0.3px' }}>
                      Use this
                    </button>
                }
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Tabs ── */}
      <div className="tab-row">
        {[['growth','Growth Curve'],['table','Year-by-Year'],['stepup','Step-Up Impact'],['lumpsum','Lumpsum'],['alloc','Allocation'],['tax','Tax']].map(([id, label]) => (
          <button key={id} className={`tab-btn${activeTab === id ? ' active' : ''}`} onClick={() => setActiveTab(id)}>
            {label} <span className="tab-arrow">▼</span>
          </button>
        ))}
      </div>

      {/* Growth curve */}
      {activeTab === 'growth' && (
        <div className="card" style={{ marginBottom: 18 }}>
          <div className="card-title">Portfolio Growth Over Time</div>
          <div className="compare-strip" style={{ gridTemplateColumns: '1fr 1fr' }}>
            <div className="cmp-card">
              <div className="cmp-lbl">Flat SIP Corpus</div>
              <div className="cmp-val">{fmtShort(flatCorpus)}</div>
              <div className="cmp-sub">Invested {fmtShort(totalInvestedFlat)}</div>
            </div>
            <div className="cmp-card gold-cmp">
              <div className="cmp-lbl">Step-Up Corpus</div>
              <div className="cmp-val">{fmtShort(stepUpCorpus)}</div>
              <div className="cmp-sub">+{fmtShort(stepUpCorpus - flatCorpus)} vs flat</div>
            </div>
          </div>
          <div className="legend-row">
            <span><span className="legend-sq" style={{ background: 'var(--navy)' }} />Amount Invested</span>
            <span><span className="legend-sq" style={{ background: 'var(--indigo)' }} />Flat SIP Corpus</span>
            <span><span className="legend-sq" style={{ background: 'var(--gold)' }} />Step-Up Corpus</span>
            {p.inflationOn && <span><span className="legend-sq" style={{ background: 'var(--green)' }} />Real Value</span>}
          </div>
          <div className="chart-wrap2">
            <Line data={growthChartData} options={chartOptions} />
          </div>
        </div>
      )}

      {/* Year-by-year */}
      {activeTab === 'table' && (
        <div className="card" style={{ marginBottom: 18 }}>
          <div className="card-title">Year-by-Year Projection</div>
          <div style={{ overflowX: 'auto' }}>
            <table className="proj-table">
              <thead>
                <tr>
                  <th>Year</th>
                  <th>Corpus</th>
                  <th>Total Invested</th>
                  <th>Total Gains</th>
                  <th>Est. LTCG Tax</th>
                </tr>
              </thead>
              <tbody>
                {tableRows.map(row => (
                  <tr key={row.y}>
                    <td>Year {row.y}</td>
                    <td className="highlight">{fmtShort(row.corpus)}</td>
                    <td>{fmtShort(row.invested)}</td>
                    <td>{fmtShort(row.gains)}</td>
                    <td style={{ color: 'var(--red)' }}>{fmtShort(row.ltcg)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Step-up impact */}
      {activeTab === 'stepup' && (
        <div className="card" style={{ marginBottom: 18 }}>
          <div className="card-title">Step-Up SIP — Monthly SIP Trajectory</div>
          {p.stepUpOn ? (
            <div className="chart-wrap">
              <Bar data={stepUpChartData} options={{ ...chartOptions, scales: { ...chartOptions.scales, y: { ...chartOptions.scales.y, ticks: { ...chartOptions.scales.y.ticks, callback: v => fmtShort(v) } } } }} />
            </div>
          ) : (
            <div style={{ color: 'var(--text3)', fontSize: 13, padding: '24px 0' }}>Enable Step-Up SIP toggle above to see the trajectory.</div>
          )}
        </div>
      )}

      {/* Lumpsum */}
      {activeTab === 'lumpsum' && (() => {
        // Lumpsum chart data
        const lsLabels = Array.from({ length: p.lsHorizon + 1 }, (_, i) => i === 0 ? 'Now' : 'Yr ' + i);
        const lsGrowthData  = lsLabels.map((_, i) => Math.round(p.lsAmt * Math.pow(1 + p.lsCagr / 100, i)));
        const lsSIPData     = lsLabels.map((_, i) => Math.round(sipFV(sipAmt, p.lsCagr / 100, i)));
        const lsComboData   = lsLabels.map((_, i) => Math.round(p.lsAmt * Math.pow(1 + p.lsCagr / 100, i) + sipFV(sipAmt, p.lsCagr / 100, i)));
        const lsRealData    = lsLabels.map((_, i) => Math.round((p.lsAmt * Math.pow(1 + p.lsCagr / 100, i)) / Math.pow(1.06, i)));

        const lsChartDatasets = [
          { label: 'Lumpsum Growth', data: lsGrowthData, borderColor: cssVar('--navy'), backgroundColor: cssVar('--navy-dim'), borderWidth: 2, fill: true, tension: 0.3, pointRadius: 0 },
          { label: 'SIP Growth', data: lsSIPData, borderColor: cssVar('--green'), backgroundColor: 'transparent', borderWidth: 2, fill: false, tension: 0.3, pointRadius: 0 },
          ...(p.lsSipOn ? [{ label: 'Lumpsum + SIP', data: lsComboData, borderColor: cssVar('--gold'), backgroundColor: 'transparent', borderWidth: 2.5, fill: false, tension: 0.3, pointRadius: 0 }] : []),
          ...(p.lsInflOn ? [{ label: 'Real Value', data: lsRealData, borderColor: cssVar('--text3'), backgroundColor: 'transparent', borderWidth: 1.5, borderDash: [4, 3], fill: false, tension: 0.3, pointRadius: 0 }] : []),
        ];

        // Year-by-year lumpsum table
        const lsTableRows = lsLabels.slice(1).map((_, i) => {
          const y = i + 1;
          const val = Math.round(p.lsAmt * Math.pow(1 + p.lsCagr / 100, y));
          const gain = val - p.lsAmt;
          const tax = Math.max(0, gain - 125000) * 0.125;
          return { y, val, gain, tax };
        });

        return (
          <div>
            <div className="grid2" style={{ marginBottom: 18 }}>
              <div className="card">
                <div className="card-title">Lumpsum Parameters</div>
                <SliderControl label="Lumpsum Amount (₹)" min={500} max={50000000} step={10000} value={p.lsAmt} onChange={v => set('lsAmt', v)} unit="₹" />
                <SliderControl label="Expected CAGR (%)" min={6} max={20} step={0.5} value={p.lsCagr} onChange={v => set('lsCagr', v)} suffix="%" sliderClass="gold-slider" />
                <SliderControl label="Investment Horizon (years)" min={1} max={30} step={1} value={p.lsHorizon} onChange={v => set('lsHorizon', v)} suffix=" yrs" />
                <Toggle label="Combine with Monthly SIP" sub="Lumpsum at start + ongoing SIP" checked={p.lsSipOn} onChange={v => set('lsSipOn', v)} />
                <Toggle label="Show Inflation-Adjusted Corpus" sub="Real value at 6% inflation" checked={p.lsInflOn} onChange={v => set('lsInflOn', v)} />
              </div>
              <div className="card">
                <div className="card-title">Lumpsum Projection Summary</div>
                <div style={{ display: 'grid', gridTemplateColumns: isMobile?'1fr':'1fr 1fr', gap: 12, marginBottom: 16 }}>
                  <div className="h-card"><div className="hl">Amount Invested</div><div className="hv">{fmtShort(p.lsAmt)}</div></div>
                  <div className="h-card"><div className="hl">Final Corpus</div><div className="hv" style={{ color: 'var(--gold)' }}>{fmtShort(lsCorpus)}</div></div>
                  <div className="h-card"><div className="hl">Total Gain</div><div className="hv green">{fmtShort(lsGain)}</div></div>
                  <div className="h-card"><div className="hl">Wealth Multiple</div><div className="hv">{lsMult.toFixed(2)}×</div></div>
                  <div className="h-card"><div className="hl">Absolute Return</div><div className="hv">{((lsMult - 1) * 100).toFixed(1)}%</div></div>
                  {p.lsInflOn && <div className="h-card"><div className="hl">Real Corpus (6% infl.)</div><div className="hv" style={{ color: 'var(--text2)' }}>{fmtShort(lsReal)}</div></div>}
                </div>
                <div style={{ background: 'var(--navy-dim)', border: '1px solid var(--navy-border)', borderRadius: 'var(--rs)', padding: '12px 14px', marginBottom: p.lsSipOn ? 12 : 0 }}>
                  <div style={{ fontSize: 11, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text3)', marginBottom: 8 }}>Post-Tax Corpus (Equity LTCG · 12.5%)</div>
                  <div style={{ display: 'grid', gridTemplateColumns: isMobile?'1fr':'1fr 1fr 1fr', gap: 10 }}>
                    <div><div style={{ fontSize: 11, color: 'var(--text3)' }}>Taxable Gain</div><div style={{ fontFamily: "var(--font-mono)", fontSize: 13, fontWeight: 500 }}>{fmtShort(Math.max(0, lsGain - 125000))}</div></div>
                    <div><div style={{ fontSize: 11, color: 'var(--text3)' }}>Tax @12.5%</div><div style={{ fontFamily: "var(--font-mono)", fontSize: 13, fontWeight: 500, color: 'var(--red)' }}>{fmtShort(lsTax)}</div></div>
                    <div><div style={{ fontSize: 11, color: 'var(--text3)' }}>Net Corpus</div><div style={{ fontFamily: "var(--font-mono)", fontSize: 13, fontWeight: 500, color: 'var(--green)' }}>{fmtShort(lsPostTax)}</div></div>
                  </div>
                </div>
                {p.lsSipOn && (
                  <div style={{ background: 'var(--gold-dim)', border: '1px solid var(--gold-border-soft)', borderRadius: 'var(--rs)', padding: '12px 14px' }}>
                    <div style={{ fontSize: 11, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--gold)', marginBottom: 8 }}>Lumpsum + SIP Combined</div>
                    <div style={{ display: 'grid', gridTemplateColumns: isMobile?'1fr':'1fr 1fr', gap: 10 }}>
                      <div><div style={{ fontSize: 11, color: 'var(--text3)' }}>Combined Corpus</div><div style={{ fontFamily: "var(--font-mono)", fontSize: 14, fontWeight: 500, color: 'var(--gold)' }}>{fmtShort(lsCombo)}</div></div>
                      <div><div style={{ fontSize: 11, color: 'var(--text3)' }}>Combined XIRR</div><div style={{ fontFamily: "var(--font-mono)", fontSize: 14, fontWeight: 500, color: 'var(--navy)' }}>{lsComboXIRR}%</div></div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Growth chart */}
            <div className="card" style={{ marginBottom: 18 }}>
              <div className="card-title">Lumpsum Growth vs SIP Comparison</div>
              <div className="compare-strip" style={{ gridTemplateColumns: p.lsSipOn ? '1fr 1fr 1fr 1fr' : '1fr 1fr' }}>
                <div className="cmp-card"><div className="cmp-lbl">Lumpsum Corpus</div><div className="cmp-val">{fmtShort(lsCorpus)}</div><div className="cmp-sub">From {fmtShort(p.lsAmt)} one-time</div></div>
                <div className="cmp-card" style={{ borderLeftColor: 'var(--green-border)' }}><div className="cmp-lbl">Equivalent SIP Corpus</div><div className="cmp-val">{fmtShort(lsSipCorpus)}</div><div className="cmp-sub">SIP using same parameters</div></div>
                {p.lsSipOn && <>
                  <div className="cmp-card gold-cmp"><div className="cmp-lbl">Lumpsum + SIP Combined</div><div className="cmp-val">{fmtShort(lsCombo)}</div><div className="cmp-sub">Best of both</div></div>
                  <div className="cmp-card" style={{ borderLeftColor: 'var(--navy-border)' }}><div className="cmp-lbl">Combined XIRR</div><div className="cmp-val" style={{ color: 'var(--navy)' }}>{lsComboXIRR}%</div><div className="cmp-sub">blended annualised return</div></div>
                </>}
              </div>
              <div className="legend-row">
                <span><span className="legend-sq" style={{ background: 'var(--navy)' }} />Lumpsum Growth</span>
                <span><span className="legend-sq" style={{ background: 'var(--green)' }} />SIP Growth</span>
                {p.lsSipOn && <span><span className="legend-sq" style={{ background: 'var(--gold)' }} />Lumpsum + SIP</span>}
                {p.lsInflOn && <span><span className="legend-sq" style={{ background: 'var(--text3)' }} />Real Value</span>}
              </div>
              <div className="chart-wrap2">
                <Line data={{ labels: lsLabels, datasets: lsChartDatasets }} options={chartOptions} />
              </div>
            </div>

            {/* Year-by-year lumpsum table */}
            <div className="card" style={{ marginBottom: 18 }}>
              <div className="card-title">Year-by-Year Lumpsum Breakdown</div>
              <div style={{ overflowX: 'auto' }}>
                <table className="proj-table">
                  <thead>
                    <tr><th>Year</th><th>Corpus Value</th><th>Total Gain</th><th>Est. LTCG Tax</th><th>Post-Tax</th></tr>
                  </thead>
                  <tbody>
                    {lsTableRows.map(row => (
                      <tr key={row.y}>
                        <td>Year {row.y}</td>
                        <td className="highlight">{fmtShort(row.val)}</td>
                        <td>{fmtShort(row.gain)}</td>
                        <td style={{ color: 'var(--red)' }}>{fmtShort(row.tax)}</td>
                        <td style={{ color: 'var(--green)' }}>{fmtShort(row.val - row.tax)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Lumpsum vs SIP decision card */}
            <div className="card" style={{ marginBottom: 18 }}>
              <div className="card-title">Lumpsum vs SIP — When to Choose Which</div>
              <div style={{ display: 'grid', gridTemplateColumns: isMobile?'1fr':'1fr 1fr', gap: 16 }}>
                <div style={{ background: 'var(--navy-dim)', border: '1px solid var(--navy-border)', borderRadius: 'var(--rs)', padding: 14 }}>
                  <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--navy)', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.4px' }}>Choose Lumpsum when</div>
                  <div style={{ fontSize: 12.5, color: 'var(--text2)', lineHeight: 1.8 }}>
                    • You have a windfall (bonus, inheritance, asset sale)<br />
                    • Markets have corrected significantly<br />
                    • You have a fixed investment horizon<br />
                    • You want to maximise time in the market immediately
                  </div>
                </div>
                <div style={{ background: 'var(--green-dim)', border: '1px solid var(--green-border)', borderRadius: 'var(--rs)', padding: 14 }}>
                  <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--green)', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.4px' }}>Choose SIP when</div>
                  <div style={{ fontSize: 12.5, color: 'var(--text2)', lineHeight: 1.8 }}>
                    • You have regular monthly income to invest<br />
                    • Markets are at or near all-time highs<br />
                    • You want to average out entry price over time<br />
                    • You're building the investing habit from scratch
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Allocation */}
      {activeTab === 'alloc' && (
        <div className="card" style={{ marginBottom: 18 }}>
          <div className="card-title">Portfolio Mix</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 12 }}>
            {allocs.map(fund => (
              <div key={fund.id} style={{ background: 'var(--surface2)', borderRadius: 'var(--rs)', padding: '12px 14px', borderLeft: `3px solid ${fund.color}` }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <span style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--text)' }}>{fund.name}</span>
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: 14, fontWeight: 500, color: fund.color }}>{fund.pct}%</span>
                </div>
                <div style={{ fontSize: 11, color: 'var(--text3)', marginBottom: 4 }}>{fund.cat}</div>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: 13, color: 'var(--text2)' }}>{fmtShort(Math.round(sipAmt * fund.pct / 100))}/mo</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tax */}
      {activeTab === 'tax' && (
        <div>
          {/* Regime banner */}
          <div style={{ marginBottom:14, padding:'10px 14px', borderRadius:'var(--rs)', background: regime==='new'?'var(--navy-dim)':'var(--gold-dim)', border:`1px solid ${regime==='new'?'var(--navy-border)':'var(--gold-border-soft)'}`, fontSize:12, color: regime==='new'?'var(--navy)':'var(--gold)', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
            <span><strong>{regime === 'new' ? 'New Tax Regime' : 'Old Tax Regime'}</strong> — {regime==='new' ? 'No 80C/80D deductions. LTCG harvesting still applies.' : '80C (₹1.5L), 80CCD(1B) NPS (₹50K), and LTCG harvesting all available.'}</span>
          </div>
          <div className="grid2">
            <div className="card">
              <div className="card-title">Fund Tax Treatment</div>
              <div>
                {[
                  { name: 'Equity LTCG', rate: '12.5%', cls: 'eq', note: 'Gains above ₹1.25L/yr taxed at 12.5%. Below ₹1.25L: exempt. Held > 1 year.' },
                  { name: 'Equity STCG', rate: '20%', cls: 'eq', note: 'Gains on equity/equity MF sold within 1 year. Flat 20%.' },
                  { name: 'Debt Fund Gains', rate: 'Slab', cls: 'db', note: 'Gains from debt MFs taxed at your income slab rate. No indexation.' },
                  { name: 'Gold ETF / Fund Gains', rate: '12.5%', cls: 'gd', note: 'LTCG on gold ETF/funds (held >1 yr): 12.5%. STCG: slab rate.' },
                ].map((item, i) => (
                  <div className="tax-item" key={i}>
                    <div className="tax-top">
                      <span className="tax-name">{item.name}</span>
                      <span className={`tax-rate ${item.cls}`}>{item.rate}</span>
                    </div>
                    <div className="tax-note">{item.note}</div>
                  </div>
                ))}
              </div>
            </div>
            <div className="card">
              <div className="card-title">LTCG Harvest Calculator</div>
              <div className="info-strip" style={{ marginBottom: 14 }}>
                Redeem up to ₹1.25L of equity gains each year before March 31 and reinvest — this resets your cost basis and avoids future tax on those gains. Works under both regimes.
              </div>
              <SliderControl label="Estimated Annual Equity Gains (₹)" min={0} max={5000000} step={10000} value={p.gain} onChange={v => set('gain', v)} unit="₹" />
              <SliderControl label="Income Tax Bracket (%)" min={5} max={30} step={5} value={p.slab} onChange={v => set('slab', v)} suffix="%" />
              <div className="harvest-grid">
                <div className="h-card"><div className="hl">Exempt (₹1.25L limit)</div><div className="hv green">{fmtShort(Math.min(p.gain, 125000))}</div></div>
                <div className="h-card"><div className="hl">Taxable Gains</div><div className="hv">{fmtShort(Math.max(0, p.gain - 125000))}</div></div>
                <div className="h-card"><div className="hl">Tax Without Harvest</div><div className="hv" style={{ color: 'var(--red)' }}>{fmtShort(Math.max(0, p.gain - 125000) * 0.125)}</div></div>
                <div className="h-card"><div className="hl">Annual Tax Saved</div><div className="hv green">{fmtShort(taxSaved)}</div></div>
              </div>
              <div style={{ marginTop: 12, fontSize: 11.5, color: 'var(--text3)', lineHeight: 1.6 }}>
                Harvest strategy: Redeem exactly ₹1.25L in LTCG gains each March and reinvest immediately. The savings compound over 15+ years into a meaningful tax-free buffer.
              </div>
            </div>
          </div>

          {/* Old regime deductions card — only shown in old regime */}
          {regime === 'old' && (
            <div className="card" style={{ marginTop:14 }}>
              <div className="card-title">Old Regime Deductions</div>
              <div style={{ display:'grid', gridTemplateColumns:isMobile?'1fr':'1fr 1fr 1fr', gap:12 }}>
                {[
                  { section:'80C', limit:'₹1,50,000', items:'ELSS, PPF, EPF, LIC, home loan principal', saving: fmtShort(150000 * globalSlabRate) },
                  { section:'80CCD(1B)', limit:'₹50,000', items:'NPS own contribution (over 80C limit)', saving: fmtShort(50000 * globalSlabRate) },
                  { section:'80D', limit:'₹25,000–₹50,000', items:'Health insurance premium', saving: fmtShort(25000 * globalSlabRate) },
                ].map((d,i) => (
                  <div key={i} style={{ padding:'14px', background:'var(--surface2)', borderRadius:'var(--rs)', border:'1px solid var(--border)' }}>
                    <div style={{ fontSize:11, fontWeight:700, color:'var(--navy)', marginBottom:4 }}>Section {d.section}</div>
                    <div style={{ fontFamily:"var(--font-mono)", fontSize:14, fontWeight:600, color:'var(--text)', marginBottom:4 }}>Limit: {d.limit}</div>
                    <div style={{ fontSize:11, color:'var(--text3)', marginBottom:8, lineHeight:1.5 }}>{d.items}</div>
                    <div style={{ fontSize:11.5, color:'var(--green)', fontWeight:500 }}>Saves ~{d.saving}/yr at {Math.round(globalSlabRate*100)}% slab</div>
                  </div>
                ))}
              </div>
              <div style={{ marginTop:12, fontSize:11.5, color:'var(--text3)', lineHeight:1.6 }}>
                Max combined saving under 80C + 80CCD(1B): <strong>{fmtShort((150000+50000)*globalSlabRate)}/yr</strong> at {Math.round(globalSlabRate*100)}% slab. ELSS locks in for 3 years; NPS until retirement.
              </div>
            </div>
          )}
        </div>
      )}

    </div>
  );
}
