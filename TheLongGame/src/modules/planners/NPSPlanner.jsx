import React, { useState, useMemo, useEffect } from 'react';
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
import { fmtShort, sipFV, lsGet, lsSet } from '../../utils/finance';
import { chartOpts, cssVar } from '../../utils/chartHelpers';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend, Filler);

const LS = 'tlg_nps_v2';

function load() {
  return lsGet(LS, {
    age: 30, retire: 60, empPct: 10, basic: 50000,
    contrib: 0, ret: 10, annRate: 6,
    mfSip: 50000, mfRet: 12,
    newRegime: true, employer: false,
  });
}

function calcCorpus(monthlyTotal, annualRate, years) {
  const r = annualRate / 12 / 100;
  const n = years * 12;
  if (r <= 0) return monthlyTotal * n;
  return monthlyTotal * ((Math.pow(1 + r, n) - 1) / r) * (1 + r);
}

export default function NPSPlanner() {
  const [resetKey, setResetKey] = React.useState(0);
  const isMobile = useIsMobile();
  const { theme, allocs, globalSlabRate, regime } = useApp();
  const isDark = theme === 'dark';
  const [p, setP] = useState(() => { const l = load(); return { ...l, newRegime: regime === 'new' }; });
  const [tab, setTab] = useState('compare');
  const set = (k, v) => setP(prev => { const n = { ...prev, [k]: v }; lsSet(LS, n); return n; });

  useEffect(() => { setP(() => { const l = load(); return { ...l, newRegime: regime === 'new' }; }); setTab('compare'); }, [resetKey]);

  // Keep local newRegime in sync with global regime setting
  React.useEffect(() => { set('newRegime', regime === 'new'); }, [regime, set]);

  const yrs         = Math.max(1, p.retire - p.age);
  const empMonthly  = p.employer ? Math.round(p.basic * p.empPct / 100) : 0;
  const eeMonthly   = p.contrib;
  const totalMonthly = eeMonthly + empMonthly;
  const corpus      = calcCorpus(totalMonthly, p.ret, yrs);

  // Exit rules (PFRDA Gazette Dec 2025)
  let lumpCorpus, taxFreeLump, taxableLump, taxOnLump, annuityCorpus, exitRuleText;
  if (corpus <= 800000) {
    lumpCorpus   = corpus;
    taxFreeLump  = corpus;
    taxableLump  = 0;
    taxOnLump    = 0;
    annuityCorpus = 0;
    exitRuleText = `Corpus ≤ ₹8L — entire ${fmtShort(corpus)} is fully tax-free. No annuity required.`;
  } else if (corpus <= 1200000) {
    lumpCorpus   = Math.min(corpus, 600000);
    taxFreeLump  = lumpCorpus;
    taxableLump  = 0;
    taxOnLump    = 0;
    annuityCorpus = corpus - lumpCorpus;
    exitRuleText = `Corpus ₹8L–₹12L — up to ₹6L tax-free lump sum. Balance of ${fmtShort(annuityCorpus)} via Systematic Unit Redemption (≥6 yrs) or annuity.`;
  } else {
    lumpCorpus   = corpus * 0.80;
    taxFreeLump  = corpus * 0.60;
    taxableLump  = corpus * 0.20;
    taxOnLump    = taxableLump * globalSlabRate;
    annuityCorpus = corpus * 0.20;
    exitRuleText = `Corpus > ₹12L — 80% lump (${fmtShort(lumpCorpus)}): ${fmtShort(taxFreeLump)} tax-free (60%) + ${fmtShort(taxableLump)} taxable (20%, ~${fmtShort(taxOnLump)} tax). 20% annuity corpus: ${fmtShort(annuityCorpus)}.`;
  }

  const pension         = annuityCorpus > 0 ? Math.round(annuityCorpus * (p.annRate / 100) / 12) : 0;
  const deductionCap    = p.newRegime ? 0.14 : 0.10;
  const effectiveDeduct = p.employer ? Math.round(p.basic * deductionCap * 12) : Math.min(50000, eeMonthly * 12);
  const annualTaxSaving = Math.round(effectiveDeduct * globalSlabRate);
  const lifetimeTaxSaving = annualTaxSaving * yrs;

  // Dynamic advantage callout text
  let lumpDesc;
  if (corpus <= 800000) {
    lumpDesc = `<strong>${fmtShort(corpus)}</strong> fully tax-free lump sum (corpus ≤ ₹8L — no annuity required)`;
  } else if (corpus <= 1200000) {
    lumpDesc = `up to <strong>₹6L tax-free lump sum</strong>, balance of ${fmtShort(annuityCorpus)} via SUR/annuity`;
  } else {
    lumpDesc = `<strong>${fmtShort(taxFreeLump)}</strong> tax-free lump (60%) + ${fmtShort(taxableLump)} taxable (20%) + <strong>${fmtShort(pension)}/month</strong> lifelong pension from 20% annuity`;
  }
  const advantageCallout = `<strong>NPS exit (PFRDA Gazette, Dec 2025):</strong> At retirement your ${fmtShort(corpus)} corpus gives you ${lumpDesc}. Over ${yrs} years, employer NPS contributions save approx. <strong>${fmtShort(lifetimeTaxSaving)}</strong> in income tax under Section 80CCD(2).`;

  // Detailed exit rule text per bracket
  let exitRuleDetailed;
  if (corpus <= 800000) {
    exitRuleDetailed = `<strong>PFRDA exit rule (Gazette Dec 2025):</strong> Corpus of ${fmtShort(corpus)} is ≤ ₹8 lakh. Under Table 2 (Non-Govt Sector), the entire accumulated pension wealth may be withdrawn as a lump sum — fully tax-free. No annuity purchase is required.`;
  } else if (corpus <= 1200000) {
    exitRuleDetailed = `<strong>PFRDA exit rule (Gazette Dec 2025) — corpus ₹8L–₹12L:</strong> Up to ₹6 lakh (${fmtShort(lumpCorpus)}) may be withdrawn as a lump sum (tax-free). The balance of ${fmtShort(annuityCorpus)} must be used to avail periodic payouts via Systematic Unit Redemption for at least 6 years, or purchase an annuity. No fixed annuity % is mandated — the subscriber has flexibility in timing.`;
  } else {
    exitRuleDetailed = `<strong>PFRDA exit rule (Gazette Dec 2025) — corpus > ₹12L:</strong> Up to 80% (${fmtShort(lumpCorpus)}) available as lump sum — of which 60% (${fmtShort(taxFreeLump)}) is fully tax-free under Sec 10(12A) and 20% (${fmtShort(taxableLump)}) is taxable at your income slab. The remaining 20% (${fmtShort(annuityCorpus)}) must be used to purchase a lifelong annuity — generating ${fmtShort(pension)}/month, fully taxable as income.`;
  }

  // MF parallel
  const mfR      = p.mfRet / 12 / 100;
  const mfN      = yrs * 12;
  const mfCorpus = p.mfSip > 0 && mfR > 0
    ? p.mfSip * ((Math.pow(1 + mfR, mfN) - 1) / mfR) * (1 + mfR)
    : p.mfSip * mfN;
  const combined = corpus + mfCorpus;

  // ── Comparison chart: MF vs NPS vs Combined ──────────────────────────────
  const compareLabels = Array.from({ length: yrs }, (_, i) => 'Yr ' + (i + 1));
  const mfLine  = compareLabels.map((_, i) => {
    const r = p.mfRet / 12 / 100, n = (i + 1) * 12;
    return p.mfSip > 0 && r > 0 ? Math.round(p.mfSip * ((Math.pow(1+r,n)-1)/r)*(1+r)) : p.mfSip*(i+1)*12;
  });
  const npsLine = compareLabels.map((_, i) => Math.round(calcCorpus(totalMonthly, p.ret, i + 1)));
  const comboLine = compareLabels.map((_, i) => mfLine[i] + npsLine[i]);

  const compareChartData = {
    labels: compareLabels,
    datasets: [
      { label:'MF corpus',  data:mfLine,    borderColor:cssVar('--navy'),  backgroundColor:'transparent',        borderWidth:2,   fill:false, tension:0.3, pointRadius:0 },
      { label:'NPS corpus', data:npsLine,   borderColor:cssVar('--green'), backgroundColor:'transparent',        borderWidth:2,   fill:false, tension:0.3, pointRadius:0 },
      { label:'Combined',   data:comboLine, borderColor:cssVar('--gold'),  backgroundColor:cssVar('--gold-dim'), borderWidth:2.5, fill:true,  tension:0.3, pointRadius:0 },
    ],
  };

  // ── Tax savings bar chart ─────────────────────────────────────────────────
  const taxLabels = Array.from({ length: yrs }, (_, i) => 'Yr ' + (i + 1));
  const cumTaxData = taxLabels.map((_, i) => Math.round(annualTaxSaving * (i + 1)));
  const taxChartData = {
    labels: taxLabels,
    datasets: [{ label:'Cumulative tax saved', data:cumTaxData, backgroundColor:cssVar('--navy'), borderColor:cssVar('--navy'), borderWidth:1 }],
  };

  // ── Monthly checklist ─────────────────────────────────────────────────────
  const checkItems = [];
  if (empMonthly > 0) checkItems.push({ label:'Employer NPS Tier 1 (auto)', amt:empMonthly, note:'Flows in automatically', color:'var(--green)' });
  checkItems.push({ label:'Your NPS Tier 1 contribution', amt:eeMonthly, note:'Set up auto-debit via NPS CRA (Protean / KFintech)', color:'var(--navy)' });
  allocs.forEach(f => {
    if (f.pct > 0) checkItems.push({ label:f.name, amt:Math.round(p.mfSip * f.pct / 100), note:f.cat + ' · direct growth plan', color:f.color });
  });
  const checkTotal = checkItems.reduce((s, i) => s + i.amt, 0);

  // ── Breakdown cards ───────────────────────────────────────────────────────
  let breakdownCards;
  if (corpus <= 800000) {
    breakdownCards = [
      { label:'Total NPS corpus',       val:fmtShort(corpus),     sub:'Full amount available on exit', color:null },
      { label:'Tax-free lump sum (100%)', val:fmtShort(corpus),   sub:'Corpus ≤ ₹8L — no annuity',   color:'var(--green)' },
      { label:'Monthly pension',         val:'—',                  sub:'No annuity at this level',     color:null },
    ];
  } else if (corpus <= 1200000) {
    breakdownCards = [
      { label:'Total NPS corpus',      val:fmtShort(corpus),        sub:`Over ${yrs} years`,           color:null },
      { label:'Lump sum (up to ₹6L)',  val:fmtShort(lumpCorpus),    sub:'Tax-free on withdrawal',      color:'var(--green)' },
      { label:'Balance → SUR/annuity', val:fmtShort(annuityCorpus), sub:'SUR ≥6 yrs or annuity',       color:'var(--gold)' },
      { label:'Monthly income',        val:fmtShort(pension)+'/mo', sub:`At ${p.annRate}% · taxable`,   color:'var(--gold)' },
    ];
  } else {
    breakdownCards = [
      { label:'Total NPS corpus',           val:fmtShort(corpus),        sub:`Over ${yrs} years`,               color:null },
      { label:'Lump sum — 80%',             val:fmtShort(lumpCorpus),    sub:'Available at exit',                color:'var(--navy)' },
      { label:'  Tax-free (60% of total)',  val:fmtShort(taxFreeLump),   sub:'Exempt under Sec 10(12A)',         color:'var(--green)' },
      { label:'  Taxable (20% of total)',   val:fmtShort(taxableLump),   sub:`~${fmtShort(taxOnLump)} tax at ${Math.round(globalSlabRate*100)}%`, color:'var(--red)' },
      { label:'Mandatory annuity — 20%',    val:fmtShort(annuityCorpus), sub:'Lifelong pension corpus',          color:'var(--gold)' },
      { label:'Monthly pension (lifelong)', val:fmtShort(pension)+'/mo', sub:`At ${p.annRate}% · fully taxable`, color:'var(--gold)' },
    ];
  }

  const NPS_RULES = [
    { rule:'100% equity allowed', detail:'NPS 3.0 MSF allows full equity for aggressive investors under 45' },
    { rule:'Partial withdrawals', detail:'Up to 4 withdrawals for education, medical, home, disability — after 3 yrs' },
    { rule:'Stay till age 85', detail:'Defer annuity and stay invested via SUR until 85' },
    { rule:'SUR withdrawals', detail:'Withdraw monthly like an SWP without buying annuity immediately' },
    { rule:'Section 80CCD(2)', detail:`Employer NPS deductible up to ${p.newRegime?'14':'10'}% of basic in ${p.newRegime?'New':'Old'} Regime — no ₹ cap` },
    { rule:'Annuity taxation', detail:'Monthly pension from annuity is fully taxable as salary income in retirement' },
  ];

  const TABS = [
    { id:'compare',   label:'MF vs NPS Comparison' },
    { id:'breakdown', label:'Corpus Breakdown' },
    { id:'checklist', label:'Monthly Checklist' },
  ];

  return (
    <div key={resetKey}>
      <ConceptCard
        title="NPS is not just a tax hack. Used properly, it is the only instrument that gives you an employer match and a pension in the same vehicle."
        rules={[
          '<strong>Enter your profile</strong> — current age, retirement age, and monthly salary (basic). The planner uses basic salary to calculate the 80CCD(2) employer deduction, which is the primary tax lever this tool models.',
          '<strong>Set contribution rates</strong> — enter your own NPS contribution and your employer\'s contribution as a percentage of basic. The employer contribution (up to 14%) is the deductible amount under 80CCD(2). If your employer doesn\'t offer this, set it to 0.',
          '<strong>Read the output</strong> — the planner shows your projected NPS corpus, the tax-free lump sum at exit, estimated monthly pension from the annuity portion, and total 80CCD(2) tax saved over your career. The comparison tab shows the same corpus invested entirely in mutual funds.',
          '<strong>Exit rules (Dec 2025)</strong> — exit is possible after 15 years of contribution or age 60, whichever is earlier. For corpus above ₹12L: up to 80% as lump sum, 20% to annuity. ₹8L–₹12L: ₹6L lump sum, balance via phased withdrawal or annuity. Below ₹8L: full withdrawal, no annuity required. Only 60% is currently tax-free under the IT Act.',
        ]}
        footer="The comparison tab is illustrative — NPS and mutual funds serve different roles. Use this to size your NPS contribution, not to choose between them."
      />
      <div style={{ display:'flex', justifyContent:'flex-end', gap:8, marginBottom:8 }}>
        <ModulePDFExport
          moduleName="NPSPlanner"
          accentColor="var(--navy)"
          heroValue={fmtShort(corpus)}
          heroLabel="Retirement Corpus"
          inputs={[
            { label: 'Current Age', value: p.age },
            { label: 'Retirement Age', value: p.retire },
            { label: 'Monthly Contribution', value: fmtShort(eeMonthly) },
            { label: 'Expected Return', value: (p.ret).toFixed(1) + '%' },
          ]}
          results={[
            { label: pension > 0 ? 'Monthly Pension (20% annuity)' : 'Full Lump Sum', value: fmtShort(pension || lumpCorpus), badge: corpus <= 800000 ? 'Fully Tax-Free' : corpus <= 1200000 ? '₹6L Tax-Free' : '60% Tax-Free', badgeBg: 'rgba(99,102,241,0.15)', badgeColor: '#6366f1' },
            { label: 'Lifetime Tax Saving', value: fmtShort(lifetimeTaxSaving), color: '#2a8c7a' },
            { label: 'Post-Retirement Return', value: (p.annRate).toFixed(1) + '%', color: '#6b6560' },
          ]}
        />
        <ResetButton
          keys={['tlg_nps_v2']}
          onReset={() => setResetKey(k => k + 1)}
        />
      </div>

      <div className="share-btn-row">
        <div className="section-label" style={{ marginBottom: 0 }}>NPS 3.0 Retirement Planner</div>
      </div>
      <div className="info-strip">
        Employer contributions up to 14% of basic salary are deductible under Section 80CCD(2) — even in the New Tax Regime. You can exit after 15 years of contribution or age 60, stay invested until 85, and withdraw up to 80% as a lump sum. This simulator shows your retirement corpus, monthly pension, and how the NPS path compares to investing the same amount in mutual funds.
      </div>

      <div className="grid2">
        {/* Inputs */}
        <div className="card">
          <div className="card-title">Your Profile</div>
          <SliderControl label="Current Age"       min={18} max={55} step={1}     value={p.age}    onChange={v=>set('age',v)}    suffix=" yrs" />
          <SliderControl label="Retirement Age"    min={p.age+5} max={70} step={1} value={p.retire} onChange={v=>set('retire',v)} suffix=" yrs" />
          <SliderControl label="Your Own Monthly Contribution (₹)" min={0} max={200000} step={500} value={p.contrib} onChange={v=>set('contrib',v)} unit="₹"
            hint={p.newRegime ? "In New Tax Regime, own contributions don't get an additional deduction — you can set this to 0 and rely entirely on employer contributions." : "Deductible under 80CCD(1B) up to ₹50,000/yr in Old Regime."} />
          <SliderControl label="Expected NPS Return (%)" min={6} max={15} step={0.5} value={p.ret} onChange={v=>set('ret',v)} suffix="%" sliderClass="gold-slider" />

          <div style={{ marginTop:18 }}>
            <Toggle label="New Tax Regime" sub={p.newRegime ? '14% employer deduction; no 80CCD(1B)' : 'Old Regime — 10% employer deduction'} checked={p.newRegime} onChange={v=>set('newRegime',v)} />
            <Toggle label="Employer NPS Contribution" sub="Section 80CCD(2) — up to 14% of basic" checked={p.employer} onChange={v=>set('employer',v)} />
          </div>

          {p.employer && (
            <div style={{ marginTop:14 }}>
              <SliderControl label="Monthly Basic Salary (₹)" min={10000} max={500000} step={5000} value={p.basic} onChange={v=>set('basic',v)} unit="₹" />
              <SliderControl label="Employer Contribution (%)" min={1} max={14} step={1} value={p.empPct} onChange={v=>set('empPct',v)} suffix="%"
                hint={`Max ${p.newRegime ? '14' : '10'}% of basic in ${p.newRegime ? 'New' : 'Old'} Regime. Deductible under 80CCD(2) — no upper ₹ cap.`} />
            </div>
          )}
        </div>

        {/* KPI panel */}
        <div className="card">
          <div className="card-title">NPS Investment Parameters</div>

          {/* From Your Profile — live derived panel */}
          <div style={{ background:'var(--navy-dim)', border:'1px solid var(--navy-border)', borderRadius:'var(--rs)', padding:'12px 14px', marginBottom:16 }}>
            <div style={{ fontSize:10, fontWeight:500, textTransform:'uppercase', letterSpacing:'0.6px', color:'var(--navy)', marginBottom:10 }}>From Your Profile</div>
            {[
              ['Monthly Basic Salary', fmtShort(p.basic)],
              ['Employer NPS monthly', p.employer ? fmtShort(empMonthly) : '₹0 (disabled)'],
              ['Your NPS monthly', fmtShort(eeMonthly)],
            ].map(([l, v], i, arr) => (
              <div key={l} style={{ display:'flex', justifyContent:'space-between', alignItems:'baseline', padding:'4px 0', borderBottom: i < arr.length - 1 ? '0.5px solid var(--navy-border)' : 'none' }}>
                <span style={{ fontSize:12, color:'var(--text2)' }}>{l}</span>
                <span style={{ fontFamily:"var(--font-mono)", fontSize:13, fontWeight:500, color:'var(--navy)' }}>{v}</span>
              </div>
            ))}
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'baseline', paddingTop:6, marginTop:4, borderTop:'1px solid var(--navy-border)' }}>
              <span style={{ fontSize:12.5, fontWeight:500, color:'var(--navy)' }}>Total NPS monthly</span>
              <span style={{ fontFamily:"var(--font-mono)", fontSize:14, fontWeight:700, color:'var(--navy)' }}>{fmtShort(totalMonthly)}</span>
            </div>
          </div>

          {/* Main corpus */}
          <div style={{ background:'var(--navy-dim)', border:'1px solid var(--navy-border)', borderRadius:'var(--rs)', padding:'18px 20px', marginBottom:14 }}>
            <div style={{ fontSize:11, fontWeight:500, textTransform:'uppercase', letterSpacing:'0.6px', color:'var(--navy)', marginBottom:6 }}>NPS Corpus at retirement</div>
            <div style={{ fontFamily:"var(--font-mono)", fontSize:38, fontWeight:700, color:'var(--navy)', lineHeight:1 }}>{fmtShort(corpus)}</div>
            <div style={{ fontSize:12, color:'var(--text2)', marginTop:6 }}>{yrs} yrs · {fmtShort(totalMonthly)}/mo total</div>
          </div>

          <div style={{ display:'grid', gridTemplateColumns:isMobile?'1fr':'1fr 1fr', gap:10, marginBottom:14 }}>
            <div className="h-card">
              <div className="hl">Tax-free lump sum</div>
              <div className="hv" style={{ color:'var(--green)' }}>{fmtShort(taxFreeLump)}</div>
              <div style={{ fontSize:11, color:'var(--text3)', marginTop:3 }}>Sec 10(12A)</div>
            </div>
            <div className="h-card">
              <div className="hl">Monthly pension</div>
              <div className="hv" style={{ color:'var(--gold)' }}>{pension > 0 ? fmtShort(pension)+'/mo' : '—'}</div>
              <div style={{ fontSize:11, color:'var(--text3)', marginTop:3 }}>{p.annRate}% annuity · taxable</div>
            </div>
            <div className="h-card">
              <div className="hl">Annual tax saving</div>
              <div className="hv" style={{ color:'var(--navy)' }}>{fmtShort(annualTaxSaving)}/yr</div>
              <div style={{ fontSize:11, color:'var(--text3)', marginTop:3 }}>80CCD(2) · {Math.round(globalSlabRate*100)}% slab</div>
            </div>
            <div className="h-card">
              <div className="hl">Career tax saving</div>
              <div className="hv">{fmtShort(annualTaxSaving * yrs)}</div>
              <div style={{ fontSize:11, color:'var(--text3)', marginTop:3 }}>over {yrs} years</div>
            </div>
          </div>

          {/* Annuity rate slider */}
          <SliderControl label="Annuity Rate (%)" min={4} max={9} step={0.25} value={p.annRate} onChange={v=>set('annRate',v)} suffix="%" />

          {/* Exit rule callout */}
          <div style={{ marginTop:14, background:'var(--gold-dim)', border:'1px solid var(--gold-border-soft)', borderRadius:'var(--rs)', padding:'11px 13px', fontSize:12, color:'var(--text2)', lineHeight:1.65 }}>
            <strong style={{ color:'var(--text)' }}>PFRDA exit rule (Dec 2025):</strong> {exitRuleText}
          </div>
        </div>
      </div>

      {/* MF comparison params */}
      <div className="card" style={{ marginTop:18, marginBottom:18 }}>
        <div className="card-title">Parallel MF SIP — for comparison</div>
        <div className="grid2" style={{ marginBottom:0 }}>
          <SliderControl label="MF SIP (₹/mo)" min={500} max={200000} step={500} value={p.mfSip} onChange={v=>set('mfSip',v)} unit="₹" />
          <SliderControl label="MF Expected Return (%)" min={8} max={20} step={0.5} value={p.mfRet} onChange={v=>set('mfRet',v)} suffix="%" sliderClass="gold-slider" />
        </div>
        <div style={{ display:'grid', gridTemplateColumns:isMobile?'1fr':'repeat(3,1fr)', gap:12, marginTop:4 }}>
          {[
            { lbl:'MF corpus', val:fmtShort(mfCorpus), color:'var(--navy)', sub:`${yrs} yrs · ${p.mfRet}% CAGR` },
            { lbl:'NPS corpus', val:fmtShort(corpus),   color:'var(--green)', sub:`${p.ret}% return · ${yrs} yrs` },
            { lbl:'Combined',   val:fmtShort(combined), color:'var(--gold)',  sub:'MF + NPS at retirement' },
          ].map((k,i)=>(
            <div key={i} style={{ background:'var(--surface2)', borderRadius:'var(--rs)', padding:'12px 14px', borderTop:`2px solid ${k.color}` }}>
              <div style={{ fontSize:10, fontWeight:600, textTransform:'uppercase', letterSpacing:'0.8px', color:k.color, marginBottom:4 }}>{k.lbl}</div>
              <div style={{ fontFamily:"var(--font-mono)", fontSize:18, fontWeight:700, color:k.color }}>{k.val}</div>
              <div style={{ fontSize:11, color:'var(--text3)', marginTop:3 }}>{k.sub}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div className="tab-row">
        {TABS.map(t => (
          <button key={t.id} className={`tab-btn${tab===t.id?' active':''}`} onClick={()=>setTab(t.id)}>
            {t.label} <span className="tab-arrow">▼</span>
          </button>
        ))}
      </div>

      {/* ── Tab: MF vs NPS comparison chart ── */}
      {tab==='compare' && (
        <div className="card" style={{ marginBottom:18 }}>
          <div className="card-title">Pure MF Path vs MF + NPS 3.0 Path</div>
          <div style={{ display:'flex', gap:16, marginBottom:12, flexWrap:'wrap', fontSize:'11.5px', color:'var(--text2)' }}>
            <span><span style={{ display:'inline-block', width:10, height:10, borderRadius:2, background:'var(--navy)',  marginRight:4, verticalAlign:'middle' }}/>MF corpus</span>
            <span><span style={{ display:'inline-block', width:10, height:10, borderRadius:2, background:'var(--green)', marginRight:4, verticalAlign:'middle' }}/>NPS corpus</span>
            <span><span style={{ display:'inline-block', width:10, height:10, borderRadius:2, background:'var(--gold)',  marginRight:4, verticalAlign:'middle' }}/>Combined</span>
          </div>
          <div style={{ height:260, width:'100%', overflow:'hidden' }}>
            <Line data={compareChartData} options={chartOpts(isDark)} />
          </div>

          {/* Path A vs Path B cards */}
          <div className="grid2" style={{ marginTop:18 }}>
            {[
              {
                title:'Path A: Pure MF',
                corpus:fmtShort(mfCorpus),
                sub:`${fmtShort(p.mfSip)}/mo for ${yrs} yrs`,
                color:'var(--navy)',
                items:[
                  ['Monthly SIP', fmtShort(p.mfSip)],
                  ['CAGR', p.mfRet+'%'],
                  ['Total invested', fmtShort(p.mfSip*12*yrs)],
                  ['Final corpus', fmtShort(mfCorpus)],
                  ['LTCG tax', '12.5% on gains > ₹1.25L/yr'],
                  ['Pension', 'None — self-managed SWP'],
                ],
              },
              {
                title:'Path B: MF + NPS 3.0',
                corpus:fmtShort(combined),
                sub:`Combined corpus at retirement`,
                color:'var(--green)',
                items:[
                  ['Your NPS monthly',       fmtShort(eeMonthly)],
                  ['Employer NPS monthly',   fmtShort(empMonthly)],
                  ['MF SIP monthly',         fmtShort(p.mfSip)],
                  ['NPS corpus',             fmtShort(corpus)],
                  ...(corpus > 1200000 ? [['  Lump (80%)',        fmtShort(lumpCorpus)]]   : []),
                  ...(corpus > 800000  ? [['  Tax-free (60%)',    fmtShort(taxFreeLump)]]  : []),
                  ...(corpus > 1200000 ? [['  Taxable (20%)',     fmtShort(taxableLump)]]  : []),
                  ...(corpus > 800000  ? [['  Annuity/SUR',       fmtShort(annuityCorpus)]]: []),
                  ['Monthly pension',        pension > 0 ? fmtShort(pension)+'/mo' : '—'],
                  ['MF corpus',             fmtShort(mfCorpus)],
                  ['Career tax saving',     fmtShort(lifetimeTaxSaving)],
                ],
              },
            ].map((path,i) => (
              <div key={i} style={{ background:'var(--surface2)', borderRadius:'var(--r)', padding:'16px', borderTop:`3px solid ${path.color}` }}>
                <div style={{ fontSize:10, fontWeight:600, textTransform:'uppercase', letterSpacing:'0.8px', color:path.color, marginBottom:4 }}>{path.title}</div>
                <div style={{ fontFamily:"var(--font-mono)", fontSize:22, fontWeight:700, color:path.color, marginBottom:4 }}>{path.corpus}</div>
                <div style={{ fontSize:11, color:'var(--text3)', marginBottom:12 }}>{path.sub}</div>
                {path.items.map(([l,v],j) => (
                  <div key={j} style={{ display:'flex', justifyContent:'space-between', padding:'4px 0', borderBottom:'0.5px solid var(--border-light)', fontSize:'11.5px' }}>
                    <span style={{ color:'var(--text2)' }}>{l}</span>
                    <span style={{ fontFamily:"var(--font-mono)", fontSize:11, color: i===1 ? path.color : 'var(--text)' }}>{v}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>

          <div className="insight navy" style={{ marginTop:18 }}>
            <span className="insight-icon">◈</span>
            <div className="insight-body" dangerouslySetInnerHTML={{ __html: advantageCallout }} />
          </div>
        </div>
      )}

      {/* ── Tab: Corpus Breakdown ── */}
      {tab==='breakdown' && (
        <div className="card" style={{ marginBottom:18 }}>
          <div className="card-title">NPS Retirement Corpus Breakdown</div>

          <div style={{ display:'grid', gridTemplateColumns:isMobile?'1fr 1fr':'repeat(3,1fr)', gap:12, marginBottom:18 }}>
            {breakdownCards.map((c,i) => (
              <div key={i} style={{ background:'var(--surface2)', borderRadius:'var(--rs)', padding:'14px 16px', borderLeft:`3px solid ${c.color?c.color.replace('var(--navy)','var(--navy-border)').replace('var(--green)','var(--green-border)').replace('var(--red)','var(--red-border)').replace('var(--gold)','var(--gold-border-soft)'):'var(--border)'}` }}>
                <div style={{ fontSize:11, fontWeight:500, textTransform:'uppercase', letterSpacing:'0.5px', color:'var(--text3)', marginBottom:5 }}>{c.label}</div>
                <div style={{ fontFamily:"var(--font-mono)", fontSize:c.color?19:16, fontWeight:500, color:c.color||'var(--text)' }}>{c.val}</div>
                <div style={{ fontSize:11, color:'var(--text2)', marginTop:3 }}>{c.sub}</div>
              </div>
            ))}
          </div>

          <div style={{ background:'var(--gold-dim)', border:'1px solid var(--gold-border-soft)', borderRadius:'var(--rs)', padding:'13px 16px', fontSize:12.5, color:'var(--text2)', lineHeight:1.7, marginBottom:18 }}
            dangerouslySetInnerHTML={{ __html: exitRuleDetailed }} />

          {/* Tax savings chart */}
          <div className="card-title" style={{ marginTop:8, marginBottom:10 }}>Cumulative Tax Saved via 80CCD(2)</div>
          <div style={{ height:200, width:'100%', overflow:'hidden' }}>
            <Bar data={taxChartData} options={{ ...chartOpts(isDark), scales: { x: { ...chartOpts(isDark).scales.x, ticks: { ...chartOpts(isDark).scales.x.ticks, maxTicksLimit:10 } }, y: chartOpts(isDark).scales.y } }} />
          </div>

          {/* NPS rules grid */}
          <div style={{ display:'grid', gridTemplateColumns:isMobile?'1fr':'1fr 1fr', gap:10, marginTop:18 }}>
            {NPS_RULES.map((r,i) => (
              <div key={i} style={{ background:'var(--surface2)', borderRadius:'var(--rs)', padding:'11px 13px' }}>
                <div style={{ fontSize:'11.5px', fontWeight:500, color:'var(--text)', marginBottom:3 }}>{r.rule}</div>
                <div style={{ fontSize:11, color:'var(--text3)', lineHeight:1.5 }}>{r.detail}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Tab: Monthly Checklist ── */}
      {tab==='checklist' && (
        <div className="card" style={{ marginBottom:18 }}>
          <div className="card-title">Monthly Investment Checklist</div>
          <div style={{ fontSize:12, color:'var(--text2)', marginBottom:16, lineHeight:1.6, background:'var(--surface2)', borderRadius:'var(--rs)', padding:'10px 12px' }}>
            ◆ The MF SIP breakdown is derived from your fund allocations in <strong>Make It Grow</strong>. Change your allocations there and this checklist updates automatically.
          </div>

          {/* Header */}
          <div style={{ display:'grid', gridTemplateColumns:'1fr auto auto', gap:0, marginBottom:4, paddingBottom:8, borderBottom:'1px solid var(--border)' }}>
            {['Where to put the money','Monthly','%'].map((h,i)=>(
              <div key={i} style={{ fontSize:11, fontWeight:500, textTransform:'uppercase', letterSpacing:'0.5px', color:'var(--text3)', textAlign:i>0?'right':undefined, minWidth:i===1?90:i===2?60:undefined }}>{h}</div>
            ))}
          </div>

          {checkItems.map((c,i) => (
            <div key={i} style={{ display:'grid', gridTemplateColumns:'1fr auto auto', gap:0, padding:'11px 0', borderBottom:'0.5px solid var(--border-light)', alignItems:'center' }}>
              <div>
                <div style={{ display:'flex', alignItems:'center', gap:8, fontSize:13, fontWeight:500, color:'var(--text)' }}>
                  <span style={{ width:9, height:9, borderRadius:2, background:c.color, flexShrink:0, display:'inline-block' }} />
                  {c.label}
                </div>
                <div style={{ fontSize:11, color:'var(--text3)', marginTop:2, paddingLeft:17 }}>{c.note}</div>
              </div>
              <div style={{ fontFamily:"var(--font-mono)", fontSize:13, fontWeight:500, color:'var(--text)', textAlign:'right', minWidth:90 }}>{fmtShort(c.amt)}</div>
              <div style={{ fontFamily:"var(--font-mono)", fontSize:13, color:'var(--text2)', textAlign:'right', minWidth:60 }}>
                {checkTotal > 0 ? Math.round(c.amt / checkTotal * 100) : 0}%
              </div>
            </div>
          ))}

          {/* Total */}
          <div style={{ display:'grid', gridTemplateColumns:'1fr auto auto', gap:0, padding:'12px 0 0', borderTop:'2px solid var(--text)', marginTop:4 }}>
            <div style={{ fontSize:13, fontWeight:500, color:'var(--text)' }}>Total monthly outflow</div>
            <div style={{ fontFamily:"var(--font-mono)", fontSize:14, fontWeight:500, color:'var(--text)', textAlign:'right', minWidth:90 }}>{fmtShort(checkTotal)}</div>
            <div style={{ fontFamily:"var(--font-mono)", fontSize:13, color:'var(--text2)', textAlign:'right', minWidth:60 }}>100%</div>
          </div>
        </div>
      )}
    </div>
  );
}
