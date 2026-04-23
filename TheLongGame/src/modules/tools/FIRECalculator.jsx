import React, { useState, useEffect } from 'react';
import ResetButton from '../../components/ResetButton';
import ModulePDFExport from '../../components/ModulePDFExport';
import { useIsMobile } from '../../hooks/useIsMobile';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS, CategoryScale, LinearScale,
  PointElement, LineElement, Filler, Tooltip
} from 'chart.js';
import SliderControl from '../../components/SliderControl';
import ConceptCard from '../../components/ConceptCard';
import AnimatedNumber from '../../components/AnimatedNumber';
import { fmtShort, lsGet, lsSet } from '../../utils/finance';
import { useApp } from '../../hooks/useAppState';
import { chartOpts, cssVar } from '../../utils/chartHelpers';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip);

function monthsToFIRE(corpus, sip, annualReturn, annualExp, swr, inflPct) {
  // Target grows with inflation each year — recalculate as we project forward
  if (corpus <= 0 && sip <= 0) return null;
  const r = annualReturn / 12 / 100;
  let bal = corpus;
  for (let m = 1; m <= 1200; m++) {
    bal = bal * (1 + r) + sip;
    // Inflation-adjusted target at month m
    const yearsElapsed = m / 12;
    const inflatedExp  = annualExp * Math.pow(1 + inflPct / 100, yearsElapsed);
    const target       = inflatedExp / (swr / 100);
    if (bal >= target) return m;
  }
  return null;
}

function surviveCorpus(start, annualWithdrawal, returnPct, inflPct, years = 50) {
  const data = [];
  let bal = start, wd = annualWithdrawal;
  for (let y = 1; y <= years; y++) {
    bal = bal * (1 + returnPct / 100) - wd;
    wd *= (1 + inflPct / 100);
    data.push(Math.max(0, Math.round(bal)));
    if (bal <= 0) { for (let j = y + 1; j <= years; j++) data.push(0); break; }
  }
  return data;
}

export default function FIRECalculator() {
  const [resetKey, setResetKey] = React.useState(0);
  const isMobile = useIsMobile();
  const { theme } = useApp();
  const isDark = theme === 'dark';

  const [age,     setAge]     = useState(lsGet('tlg_fire_age',    30));
  const [exp,     setExp]     = useState(lsGet('tlg_fire_exp',    60000));
  const [corpus,  setCorpus]  = useState(lsGet('tlg_fire_corpus', 1000000));
  const [sip,     setSip]     = useState(lsGet('tlg_fire_sip',    50000));
  const [ret,     setRet]     = useState(12);
  const [infl,    setInfl]    = useState(6);
  const [swr,     setSwr]     = useState(3.5);
  const [postRet, setPostRet] = useState(8);

  useEffect(() => { setAge(lsGet('tlg_fire_age', 30)); setExp(lsGet('tlg_fire_exp', 60000)); setCorpus(lsGet('tlg_fire_corpus', 1000000)); setSip(lsGet('tlg_fire_sip', 50000)); setRet(12); setInfl(6); setSwr(3.5); setPostRet(8); }, [resetKey]);

  const annualExp  = exp * 12;

  // Today's FIRE target (today's expenses) — used as baseline
  const fiTargetToday   = annualExp / (swr / 100);
  const leanTargetToday = annualExp * 0.7 / (swr / 100);
  const fatTargetToday  = annualExp * 1.5 / (swr / 100);

  // Months to FIRE — now accounts for inflation-growing target
  const months   = monthsToFIRE(corpus, sip, ret, annualExp,        swr, infl);
  const leanMos  = monthsToFIRE(corpus, sip, ret, annualExp * 0.7,  swr, infl);
  const fatMos   = monthsToFIRE(corpus, sip, ret, annualExp * 1.5,  swr, infl);

  const fireAge  = months !== null ? age + Math.floor(months / 12) : null;
  const fireYear = fireAge !== null ? new Date().getFullYear() + (fireAge - age) : null;
  const curYear  = new Date().getFullYear();

  // Inflation-adjusted FIRE target at retirement
  const yearsToFIRE    = months !== null ? months / 12 : 0;
  const inflatedAnnExp = annualExp * Math.pow(1 + infl / 100, yearsToFIRE);
  const fiTarget       = inflatedAnnExp / (swr / 100); // what corpus needs to be AT retirement

  // ── Coast FIRE ──────────────────────────────────────────────────────────
  const coastTarget = fiTarget / Math.pow(1 + ret / 100, Math.max(1, yearsToFIRE || (60 - age)));
  const isCoastFIRE = corpus >= coastTarget;

  // ── Accumulation chart — FIRE target line grows with inflation each year ──
  const accYrs    = Math.min(months !== null ? Math.ceil(months / 12) + 1 : 40, 41);
  const accLabels = Array.from({ length: accYrs }, (_, i) => i === 0 ? 'Now' : 'Yr ' + i);
  const r         = ret / 12 / 100;
  const accData   = accLabels.map((_, i) => {
    const n = i * 12;
    return Math.round(
      corpus * Math.pow(1 + r, n) +
      (sip > 0 && r > 0 ? sip * ((Math.pow(1 + r, n) - 1) / r) * (1 + r) : sip * n)
    );
  });
  // Target line grows with inflation year by year
  const accTargetLine = accLabels.map((_, i) => {
    const inflAdj = annualExp * Math.pow(1 + infl / 100, i);
    return Math.round(inflAdj / (swr / 100));
  });

  const accChart = {
    labels: accLabels,
    datasets: [
      { label: 'Portfolio value', data: accData,       borderColor: cssVar('--navy'),  backgroundColor: cssVar('--navy-dim'), borderWidth: 2,   fill: true,  tension: 0.3, pointRadius: 0 },
      { label: 'FIRE target',     data: accTargetLine, borderColor: cssVar('--green'), backgroundColor: 'transparent',        borderWidth: 1.5, borderDash: [5, 4], fill: false, pointRadius: 0 },
    ],
  };

  // ── Survival chart — 3 SWR scenarios ──────────────────────────────────────
  const surv3 = surviveCorpus(fiTarget, inflatedAnnExp * 0.75, postRet, infl); // 3% SWR
  const surv4 = surviveCorpus(fiTarget, inflatedAnnExp,        postRet, infl); // ~swr% SWR
  const surv5 = surviveCorpus(fiTarget, inflatedAnnExp * 1.25, postRet, infl); // 5% SWR
  const baseAge   = fireAge ?? (age + 30);
  const survLabels = Array.from({ length: 50 }, (_, i) => 'Age ' + (baseAge + i));
  while (surv3.length < 50) surv3.push(0);
  while (surv4.length < 50) surv4.push(0);
  while (surv5.length < 50) surv5.push(0);

  const survChart = {
    labels: survLabels,
    datasets: [
      { label: '3% SWR', data: surv3, borderColor: cssVar('--green'), backgroundColor: cssVar('--green-dim'), borderWidth: 2, fill: true,  tension: 0.3, pointRadius: 0 },
      { label: '4% SWR', data: surv4, borderColor: cssVar('--navy'),  backgroundColor: cssVar('--navy-dim'),  borderWidth: 2, fill: true,  tension: 0.3, pointRadius: 0 },
      { label: '5% SWR', data: surv5, borderColor: cssVar('--red'),   backgroundColor: cssVar('--red-dim'),   borderWidth: 2, fill: true,  tension: 0.3, pointRadius: 0 },
    ],
  };

  const survSummary = (data) =>
    data[data.length - 1] > 0
      ? `survives 50 years (${fmtShort(data[data.length - 1])} remaining)`
      : `depletes in ${data.findIndex(v => v === 0)} years`;

  // Savings-rate sensitivity table
  const sensRates = [10, 20, 30, 40, 50, 60];

  const variants = [
    { key: 'lean',    label: 'Lean FIRE',    pct: 70,  months: leanMos, color: '#8B5E3C' },
    { key: 'regular', label: 'Regular FIRE', pct: 100, months: months,  color: 'var(--navy)' },
    { key: 'fat',     label: 'Fat FIRE',     pct: 150, months: fatMos,  color: 'var(--gold)' },
  ];

  // Hero & KPI derived
  const sr          = (sip + exp) > 0 ? Math.round(sip / (sip + exp) * 100) : 0;
  const realReturn  = (((1 + ret / 100) / (1 + infl / 100)) - 1) * 100;
  const yearsToFire = months !== null ? months / 12 : null;
  const heroYrs     = yearsToFire !== null ? Math.floor(yearsToFire) : null;
  const heroMo      = yearsToFire !== null ? Math.round((yearsToFire - heroYrs) * 12) : null;
  const heroDisplay = heroYrs !== null ? (heroYrs > 0 ? heroYrs + 'yr' + (heroMo > 0 ? ' ' + heroMo + 'mo' : '') : heroMo + 'mo') : null;

  return (
    <div key={resetKey}>
      <ConceptCard
        title="FIRE is a number, not a lifestyle. When your corpus generates more than you spend, work becomes optional."
        rules={[
          '<strong>The FIRE number</strong> — at 3.5% SWR you need <em>~29× your annual expenses</em>. Spend ₹10L/year? Target ₹2.9Cr. The US default of 25× (4% SWR) underestimates the Indian reality of higher inflation and no pension.',
          '<strong>Safe Withdrawal Rate — India</strong> — withdraw <em>3.5% of corpus per year</em> (inflation-adjusted). The US 4% rule was backtested on American data. India has higher inflation (~6–7%), no Social Security, and healthcare inflation at 12–15% p.a. — 3.5% is the sensible Indian default.',
          '<strong>Coast FIRE</strong> — a milestone before full FIRE. When your current corpus is large enough to grow to your FIRE target on its own — even if you stop investing today. At Coast FIRE, every rupee you save is now optional.',
          '<strong>Savings rate is king</strong> — investment returns matter, but your savings rate is the most powerful variable. Going from 20% to 40% savings rate can cut a decade off your timeline. The sensitivity table shows exactly this.',
        ]}
        footer="Enter your age, monthly expenses, current corpus, and savings. The tool tells you when you hit FIRE, whether you've already crossed Coast FIRE, and how long the corpus survives in retirement."
      />
      <div style={{ display:'flex', justifyContent:'flex-end', gap:8, marginBottom:8 }}>
        <ModulePDFExport
          moduleName="FIRECalculator"
          accentColor="var(--green)"
          heroValue={fireAge ? fireAge : '—'}
          heroLabel="Potential FIRE Age"
          inputs={[
            { label: 'Current Age', value: age },
            { label: 'Annual Expense', value: fmtShort(annualExp) },
            { label: 'Monthly SIP', value: fmtShort(sip) },
            { label: 'Expected Return', value: ret + '%' },
          ]}
          results={[
            { label: 'FIRE Corpus Needed', value: fmtShort(fiTarget), badge: isCoastFIRE ? 'Coast Ready' : 'In Progress', badgeBg: isCoastFIRE ? 'rgba(42,140,122,0.15)' : 'rgba(184,134,11,0.15)', badgeColor: isCoastFIRE ? '#2a8c7a' : '#b8860b' },
            { label: 'Safe Withdrawal Rate (SWR)', value: swr + '%', color: '#6b6560' },
          ]}
        />
        <ResetButton
          keys={['tlg_fire_age', 'tlg_fire_exp', 'tlg_fire_corpus', 'tlg_fire_sip']}
          onReset={() => setResetKey(k => k + 1)}
        />
      </div>

      <div className="share-btn-row"><div className="section-label" style={{ marginBottom: 0 }}>Your FIRE Numbers ✦</div></div>
      <div className="info-strip">
        <strong>FIRE — Financial Independence, Retire Early.</strong> When your investment corpus generates enough returns to cover your annual expenses indefinitely, work becomes optional. The tool finds exactly when you get there — and whether you've already crossed Coast FIRE, the point where your corpus can grow to the target on its own even if you stop investing today.
      </div>

      {/* Hero arrival block */}
      {corpus >= fiTarget ? (
        <div style={{ borderRadius: 'var(--r)', padding: '20px 22px', marginBottom: 18, display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap', border: '1.5px solid var(--green-border)', background: 'var(--green-dim)' }}>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 48, fontWeight: 700, color: 'var(--green)', lineHeight: 1, flexShrink: 0 }}>NOW</div>
          <div>
            <div style={{ fontSize: '10.5px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.8px', color: 'var(--green)', opacity: 0.8, marginBottom: 4 }}>You are already FI</div>
            <div style={{ fontFamily: "var(--font-display)", fontSize: 18, fontWeight: 800, color: 'var(--green)', marginBottom: 4 }}>Financial independence achieved</div>
            <div style={{ fontSize: 12, color: 'var(--text2)', lineHeight: 1.5 }}>Your corpus already exceeds your FIRE target. The only question now is whether you want to keep working — and for how long.</div>
          </div>
        </div>
      ) : heroDisplay !== null ? (
        <div style={{ borderRadius: 'var(--r)', padding: '20px 22px', marginBottom: 18, display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap', border: '1.5px solid var(--navy-border)', background: 'var(--navy-dim)' }}>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 48, fontWeight: 700, color: 'var(--navy)', lineHeight: 1, flexShrink: 0 }}>{heroDisplay}</div>
          <div>
            <div style={{ fontSize: '10.5px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.8px', color: 'var(--navy)', opacity: 0.8, marginBottom: 4 }}>Years to Financial Independence</div>
            <div style={{ fontFamily: "var(--font-display)", fontSize: 18, fontWeight: 800, color: 'var(--navy)', marginBottom: 4 }}>Age {fireAge} · {fireYear}</div>
            <div style={{ fontSize: 12, color: 'var(--text2)', lineHeight: 1.5 }}>At {ret}% return, saving {fmtShort(sip)}/month. Your corpus reaches {fmtShort(fiTarget)} in {heroDisplay}.</div>
          </div>
        </div>
      ) : (
        <div style={{ borderRadius: 'var(--r)', padding: '20px 22px', marginBottom: 18, display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap', border: '1.5px solid var(--red-border)', background: 'var(--red-dim)' }}>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 48, fontWeight: 700, color: 'var(--red)', lineHeight: 1, flexShrink: 0 }}>∞</div>
          <div>
            <div style={{ fontSize: '10.5px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.8px', color: 'var(--red)', marginBottom: 4 }}>FIRE unreachable at current savings</div>
            <div style={{ fontFamily: "var(--font-display)", fontSize: 18, fontWeight: 800, color: 'var(--red)', marginBottom: 4 }}>Increase your monthly savings</div>
            <div style={{ fontSize: 12, color: 'var(--text2)', lineHeight: 1.5 }}>The corpus never reaches the FIRE target within 100 years. You need to save more, spend less, or target a lower number.</div>
          </div>
        </div>
      )}

      {/* KPI strip */}
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(2,1fr)' : 'repeat(4,1fr)', gap: 12, marginBottom: 18 }}>
        <div className="metric accent"><div className="lbl">FIRE Target</div><div className="val"><AnimatedNumber value={fiTargetToday} formatter={v=>fmtShort(v)} /></div><div className="sub">at {swr}% SWR</div></div>
        <div className="metric"><div className="lbl">Annual Withdrawal</div><div className="val"><AnimatedNumber value={annualExp} formatter={v=>fmtShort(v)} /></div><div className="sub">today's ₹</div></div>
        <div className="metric"><div className="lbl">Retirement Income</div><div className="val"><AnimatedNumber value={exp} formatter={v=>fmtShort(v)} /></div><div className="sub">monthly · today's ₹</div></div>
        <div className="metric"><div className="lbl">Savings Rate</div><div className="val" style={{ color: sr >= 50 ? 'var(--green)' : sr >= 20 ? 'var(--navy)' : 'var(--red)' }}><AnimatedNumber value={sr} formatter={v=>Math.round(v)+'%'} /></div><div className="sub">approx.</div></div>
      </div>

      <div className="grid2" style={{ marginBottom: 18 }}>
        {/* Inputs */}
        <div className="card">
          <div className="card-title">◈ Your Situation Today</div>
          <SliderControl label="Current Age"              min={18}  max={55}      step={1}    value={age}     onChange={v=>{setAge(v);lsSet('tlg_fire_age',v);}}    suffix=" yrs" />
          <SliderControl label="Monthly Expenses (₹)"    min={10000} max={500000} step={2000} value={exp}     onChange={v=>{setExp(v);lsSet('tlg_fire_exp',v);}}    unit="₹"
            hint="All expenses: rent, food, travel, EMIs, everything" />
          <SliderControl label="Current Corpus (₹)"      min={0}   max={50000000} step={100000} value={corpus} onChange={v=>{setCorpus(v);lsSet('tlg_fire_corpus',v);}} unit="₹"
            hint="All investments: MF, PF, NPS, stocks, FD — everything" />
          <SliderControl label="Monthly SIP (₹)"         min={0}   max={500000}  step={1000}  value={sip}     onChange={v=>{setSip(v);lsSet('tlg_fire_sip',v);}}    unit="₹" />
          <SliderControl label="Expected Return (% p.a.)"min={6}   max={20}      step={0.5}   value={ret}     onChange={setRet}     suffix="%" sliderClass="gold-slider"
            hint="Pre-retirement portfolio return (equity-heavy)" />
          <SliderControl label="Safe Withdrawal Rate (%)"min={2}   max={6}       step={0.25}  value={swr}     onChange={setSwr}     suffix="%"
            hint={`3.5% recommended for India (no pension, higher inflation). US default is 4%. → ${(1/(swr/100)).toFixed(0)}× expenses = ${fmtShort(fiTargetToday)}`} />
          <SliderControl label="Post-FIRE Return (% p.a.)" min={4} max={12}      step={0.5}   value={postRet} onChange={setPostRet} suffix="%"
            hint="Conservative: balanced portfolio in retirement" />
          <SliderControl label="Inflation Rate (%)"      min={3}   max={10}      step={0.5}   value={infl}    onChange={setInfl}    suffix="%" />
        </div>

        {/* FIRE date + variants */}
        <div className="card">
          <div className="card-title">◆ Assumptions</div>

          {fireAge !== null ? (
            <div style={{ background: 'var(--navy-dim)', border: '1px solid var(--navy-border)', borderRadius: 'var(--rs)', padding: '20px 22px', marginBottom: 18, display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
              <div style={{ fontFamily: "var(--font-mono)", fontSize: 54, fontWeight: 700, color: 'var(--navy)', lineHeight: 1, flexShrink: 0 }}>{fireAge}</div>
              <div>
                <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.8px', color: 'var(--navy)', opacity: 0.7, marginBottom: 4 }}>Financial Independence Age</div>
                <div style={{ fontFamily: "var(--font-display)", fontSize: 20, fontWeight: 800, color: 'var(--navy)', marginBottom: 4 }}>{fireYear}</div>
                <div style={{ fontSize: 12, color: 'var(--text2)' }}>
                  in {Math.floor((months || 0) / 12)}yr {(months || 0) % 12}mo · corpus: {fmtShort(fiTarget)}
                </div>
              </div>
            </div>
          ) : (
            <div style={{ background: 'var(--gold-dim)', border: '1px solid var(--gold-border-soft)', borderRadius: 'var(--rs)', padding: '14px 16px', marginBottom: 18 }}>
              <div style={{ fontSize: 13, color: 'var(--gold)', fontWeight: 500 }}>At current SIP and returns, FIRE corpus won't be reached within 100 years. Increase your SIP or return assumption.</div>
            </div>
          )}

          {/* Variants */}
          {/* Coast FIRE banner */}
          {isCoastFIRE && (
            <div style={{ display:'flex', alignItems:'center', gap:12, borderRadius:'var(--r)', padding:'14px 18px', marginBottom:18, border:'1.5px solid var(--green-border)', background:'var(--green-dim)' }}>
              <div style={{ fontFamily:"var(--font-mono)", fontSize:20, color:'var(--green)', flexShrink:0 }}>∞</div>
              <div style={{ fontSize:13, color:'var(--text2)', lineHeight:1.6 }}>
                <strong style={{ color:'var(--text)' }}>You've crossed Coast FIRE.</strong> Your current corpus of {fmtShort(corpus)} is large enough to grow to {fmtShort(fiTarget)} on its own — even if you stop investing today. Every rupee you save from here is now optional.
              </div>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, 1fr)', gap: 10, marginBottom: 18 }}>
            {variants.map(v => {
              const a = v.months !== null ? age + Math.floor(v.months / 12) : null;
              const inflAdj = v.months !== null
                ? annualExp * v.pct / 100 * Math.pow(1 + infl / 100, v.months / 12) / (swr / 100)
                : null;
              return (
                <div key={v.key} style={{ background: 'var(--surface2)', borderRadius: 'var(--rs)', padding: '12px 10px', borderTop: `2px solid ${v.color}` }}>
                  <div style={{ fontSize: 9.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.8px', color: v.color, marginBottom: 4 }}>{v.label}</div>
                  <div style={{ fontFamily: "var(--font-mono)", fontSize: 20, fontWeight: 700, color: 'var(--text)', lineHeight: 1, marginBottom: 4 }}>
                    {a !== null ? 'Age ' + a : '>100yr'}
                  </div>
                  <div style={{ fontSize: '10.5px', color: 'var(--text2)', marginBottom: 2 }}>{inflAdj ? fmtShort(inflAdj) : '—'}</div>
                  <div style={{ fontSize: 11, color: 'var(--text3)' }}>{v.pct}% of expenses · infl-adj</div>
                </div>
              );
            })}
          </div>

          {/* FIRE corpus box */}
          <div style={{ background: 'var(--surface2)', borderRadius: 'var(--rs)', padding: '13px 14px', marginBottom: 14 }}>
            <div style={{ fontSize: 11, color: 'var(--text3)', marginBottom: 4 }}>
              Inflation-adjusted FIRE corpus at {swr}% SWR
              {yearsToFIRE > 0 && <span> · in {Math.round(yearsToFIRE)} yrs at {infl}% inflation</span>}
            </div>
            <div style={{ fontFamily: "var(--font-mono)", fontSize: 24, fontWeight: 500, color: 'var(--text)', lineHeight: 1 }}>{fmtShort(fiTarget)}</div>
            <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 4 }}>
              Today's expenses {fmtShort(annualExp)}/yr → {fmtShort(Math.round(inflatedAnnExp))}/yr at retirement ÷ {swr}%
            </div>
            <div style={{ marginTop: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text3)', marginBottom: 4 }}>
                <span>Progress to FIRE</span>
                <span>{corpus > 0 ? Math.min(100, (corpus / fiTarget * 100)).toFixed(0) : 0}%</span>
              </div>
              <div style={{ background: 'var(--border)', borderRadius: 4, height: 7, overflow: 'hidden' }}>
                <div style={{ height: 7, background: 'var(--navy)', borderRadius: 4, width: Math.min(100, corpus / fiTarget * 100) + '%', transition: 'width .5s cubic-bezier(.4,0,.2,1)' }} />
              </div>
            </div>
          </div>

          <div className="insight navy">
            <span className="insight-icon">∞</span>
            <div className="insight-body">
              For Indian investors, a <strong>3.5% SWR (28.5× corpus)</strong> is safer than the US-derived 4% rule — accounting for longer retirements, India-specific inflation, and market cycles.
            </div>
          </div>
        </div>
      </div>

      {/* Accumulation chart */}
      <div className="card" style={{ marginBottom: 18 }}>
        <div className="card-title"><span>▲ Path to FIRE</span></div>
        <div style={{ display: 'flex', gap: 16, marginBottom: 12, fontSize: '11.5px', color: 'var(--text2)' }}>
          <span><span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 2, background: 'var(--navy)', marginRight: 4, verticalAlign: 'middle' }} />Portfolio growth</span>
          <span><span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 2, background: 'var(--green)', marginRight: 4, verticalAlign: 'middle' }} />FIRE target ({fmtShort(fiTarget)})</span>
        </div>
        <div style={{ height:240, width:'100%', overflow:'hidden' }}>
          <Line data={accChart} options={chartOpts(isDark)} />
        </div>
        {fireAge && (
          <div style={{ marginTop: 10, fontSize: 11, color: 'var(--text2)' }}>
            Your portfolio crosses the FIRE line at age <strong>{fireAge}</strong> ({fireYear}).
          </div>
        )}
      </div>

      {/* Survival chart — 3 SWR scenarios */}
      <div className="card" style={{ marginBottom: 18 }}>
        <div className="card-title"><span>◆ Retirement Corpus Survival</span></div>
        <div style={{ display: 'flex', gap: 16, marginBottom: 12, flexWrap: 'wrap', fontSize: '11.5px', color: 'var(--text2)' }}>
          <span><span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 2, background: 'var(--green)', marginRight: 4, verticalAlign: 'middle' }} />3% SWR (conservative)</span>
          <span><span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 2, background: 'var(--navy)', marginRight: 4, verticalAlign: 'middle' }} />4% SWR (moderate)</span>
          <span><span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 2, background: 'var(--red)',   marginRight: 4, verticalAlign: 'middle' }} />5% SWR (aggressive)</span>
        </div>
        <div style={{ height: 240, width: '100%', overflow: 'hidden' }}>
          <Line data={survChart} options={chartOpts(isDark)} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(3,1fr)', gap: 10, marginTop: 14 }}>
          {[
            { label: '3% SWR', data: surv3, color: 'var(--green)', bg: 'var(--green-dim)', border: 'var(--green-border)' },
            { label: '4% SWR', data: surv4, color: 'var(--navy)',  bg: 'var(--navy-dim)',  border: 'var(--navy-border)' },
            { label: '5% SWR', data: surv5, color: 'var(--red)',   bg: 'var(--red-dim)',   border: 'var(--red-border)' },
          ].map((s, i) => (
            <div key={i} style={{ background: s.bg, border: `1px solid ${s.border}`, borderRadius: 'var(--rs)', padding: '10px 12px', fontSize: 11, color: s.color }}>
              <strong>{s.label}:</strong> {survSummary(s.data)}
            </div>
          ))}
        </div>
      </div>

      {/* Savings-rate sensitivity */}
      <div className="card" style={{ marginBottom: 18 }}>
        <div className="card-title"><span>◈ Savings Rate Sensitivity</span></div>
        <div style={{ overflowX: 'auto' }}>
          <table className="proj-table">
            <thead>
              <tr>
                <th>Savings Rate</th>
                <th>Assumed Monthly SIP</th>
                <th>Years to FIRE</th>
                <th>FIRE Age</th>
                <th>FIRE Year</th>
              </tr>
            </thead>
            <tbody>
              {sensRates.map(s => {
                const implied = Math.round(exp / (1 - s / 100) * s / 100);
                const m       = monthsToFIRE(corpus, implied, ret, annualExp, swr, infl);
                const yrs     = m !== null ? Math.floor(m / 12) : null;
                const fireA   = yrs !== null ? age + yrs : null;
                const isBase  = implied === sip || Math.abs(implied - sip) < 3000;
                return (
                  <tr key={s} style={isBase ? { fontWeight: 600, color: 'var(--navy)' } : {}}>
                    <td>{s}%</td>
                    <td className={isBase ? 'highlight' : ''}>{fmtShort(implied)}/mo</td>
                    <td>{yrs !== null ? yrs + ' yrs' : '>100 yrs'}</td>
                    <td>{fireA !== null ? 'Age ' + fireA : '—'}</td>
                    <td>{fireA !== null ? curYear + (fireA - age) : '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* The Honest Map — insights */}
      {(() => {
        const insights = [];
        if (sr < 20) {
          insights.push({ cls: 'red', icon: '▲', body: `Your savings rate is <strong>${sr}%</strong>. At this rate, FIRE is a very long journey. The most powerful lever in FIRE is not investment returns — it's how much of your income you save. Every 5% increase in savings rate cuts years off your timeline.` });
        } else if (sr >= 50) {
          insights.push({ cls: 'green', icon: '▲', body: `Savings rate of <strong>${sr}%</strong> is exceptional. You are running one of the most efficient accumulation machines possible. At this rate, the market just needs to cooperate — not perform heroics.` });
        }
        if (realReturn < 4) {
          insights.push({ cls: 'gold', icon: '◈', body: `Your real return (after ${infl}% inflation) is only <strong>${realReturn.toFixed(1)}%</strong>. The 25× rule assumes purchasing power is preserved. At low real returns, you may need a higher corpus multiple — consider 30× or 33× to be safe.` });
        }
        insights.push({ cls: 'navy', icon: '◆', body: `Unlike the US (Social Security) or Europe (state pensions), <strong>India has no universal pension safety net.</strong> Your FIRE corpus is 100% of your retirement income. Build in a larger buffer — 30× or 33× expenses — and include healthcare inflation at 12–15% p.a. in your planning.` });
        if (swr > 3.5) {
          insights.push({ cls: 'gold', icon: '◈', body: `You're using a <strong>${swr}% SWR</strong>. The 4% rule was calibrated on US data. India has higher average inflation (~6–7%), no Social Security, and healthcare inflation running 12–15% p.a. Most Indian FIRE practitioners use <strong>3–3.5%</strong>. Your survival chart shows the difference.` });
        }
        if (corpus >= coastTarget * 0.8 && corpus < fiTarget) {
          insights.push({ cls: 'green', icon: '▲', body: `You're within 20% of <strong>Coast FIRE</strong> (${fmtShort(coastTarget)}). When you hit it, you can theoretically stop investing — the corpus grows to your FIRE target on autopilot. This unlocks the option to take lower-paying, more meaningful work without derailing retirement.` });
        }
        insights.push({ cls: 'navy', icon: '◈', body: `<strong>Sequence-of-returns risk</strong> is the biggest threat to early retirees. If markets crash in your first 5 years of retirement, you'll be selling at lows to fund expenses — permanently impairing the corpus. Keep 2–3 years of expenses in liquid assets (arbitrage funds or short-duration debt) as a buffer.` });
        return (
          <div style={{ marginBottom: 18 }}>
            <div className="section-label">The Honest Map</div>
            {insights.map((ins, i) => (
              <div key={i} className={`insight ${ins.cls}`} style={{ marginBottom: 10 }}>
                <span className="insight-icon">{ins.icon}</span>
                <div className="insight-body" dangerouslySetInnerHTML={{ __html: ins.body }} />
              </div>
            ))}
          </div>
        );
      })()}
    </div>
  );
}
