import React, { useState, useMemo, useEffect } from 'react';
import ResetButton from '../../components/ResetButton';
import ModulePDFExport from '../../components/ModulePDFExport';
import { useIsMobile } from '../../hooks/useIsMobile';
import { Line } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip } from 'chart.js';
import SliderControl from '../../components/SliderControl';
import ConceptCard from '../../components/ConceptCard';
import AmortTable, { buildAmortSchedule } from '../../components/AmortTable';
import AnimatedNumber from '../../components/AnimatedNumber';
import { fmtShort, fmtFull, calcEMI, lsGet, lsSet } from '../../utils/finance';
import { useApp } from '../../hooks/useAppState';
import { chartOpts, cssVar } from '../../utils/chartHelpers';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip);

export default function HomeBuying() {
  const [resetKey, setResetKey] = React.useState(0);
  const isMobile = useIsMobile();
  const { theme, regime, globalSlabRate } = useApp();
  const isDark = theme === 'dark';

  const [price,  setPrice]  = useState(lsGet('tlg_hb_price',  10000000));
  const [income, setIncome] = useState(lsGet('tlg_hb_income', 100000));
  const [rent,   setRent]   = useState(lsGet('tlg_hb_rent',   25000));
  const [rawPrice, setRawPrice] = useState(String(lsGet('tlg_hb_price', 10000000)));
  const [down,   setDown]   = useState(20);
  const [rate,   setRate]   = useState(8.75);
  const [tenure, setTenure] = useState(20);
  const [appr,   setAppr]   = useState(5);
  const [ri,     setRi]     = useState(6);

  useEffect(() => setRawPrice(String(price)), [price]);
  useEffect(() => { setPrice(lsGet('tlg_hb_price', 10000000)); setIncome(lsGet('tlg_hb_income', 100000)); setRent(lsGet('tlg_hb_rent', 25000)); setDown(20); setRate(8.75); setTenure(20); setAppr(5); setRi(6); }, [resetKey]);

  const downAmt   = price * down / 100;
  const loanAmt   = Math.max(0, price - downAmt);
  const emi       = calcEMI(loanAmt, rate, tenure);
  const totalPaid = emi * tenure * 12;
  const totalInt  = Math.max(0, totalPaid - loanAmt);
  const piRatio   = income * 12 > 0 ? price / (income * 12) : 0;
  const emiPct    = income > 0 ? emi / income * 100 : 0;

  // Scorecard
  const r1pass = emiPct <= 35; const r1warn = !r1pass && emiPct <= 43;
  const r2pass = emiPct <= 50;
  const r3pass = piRatio <= 5; const r3warn = !r3pass && piRatio <= 7;

  // True cost of purchase
  const stampDuty  = price * 0.06;
  const regFee     = price * 0.01;
  const processFee = Math.min(loanAmt * 0.005, 15000);
  const moveIn     = 50000;
  const upfront    = downAmt + stampDuty + regFee + processFee + moveIn;
  const maintenance = price * 0.01;

  // Affordability
  const emiBudget35 = income * 0.35;
  const maxLoan35   = emiBudget35 > 0 && rate > 0
    ? emiBudget35 * (Math.pow(1 + rate/12/100, tenure*12) - 1) / ((rate/12/100) * Math.pow(1 + rate/12/100, tenure*12))
    : emiBudget35 * tenure * 12;
  const maxPrice35  = maxLoan35 / 0.80;
  const maxPrice5x  = income * 12 * 5;

  // Rent vs Buy — correct crossover chart (cumulative cost comparison)
  const opp    = 0.12;
  const years  = Math.min(tenure, 30);
  const rvbLabels = [], buyData = [], rentData = [];
  let crossYear = null;
  for (let y = 1; y <= years; y++) {
    const propValue   = price * Math.pow(1 + appr / 100, y);
    const propGain    = propValue - price;
    const oppCostDown = downAmt * (Math.pow(1 + opp, y) - 1);
    const annualMaint = price * 0.01;
    const cumBuyCost  = (emi * 12 + annualMaint) * y + oppCostDown - propGain;

    let rentSum = 0, r = rent;
    for (let i = 0; i < y; i++) { rentSum += r * 12; r *= (1 + ri / 100); }

    rvbLabels.push('Yr ' + y);
    buyData.push(Math.round(cumBuyCost));
    rentData.push(Math.round(rentSum));
    if (crossYear === null && cumBuyCost <= rentSum) crossYear = y;
  }

  const crossoverLabel = crossYear
    ? `Buying becomes cheaper than renting at <strong>Year ${crossYear}</strong> — if property appreciates at ${appr}% and rent grows at ${ri}% p.a.`
    : `With these assumptions, buying does not break even against renting within ${years} years. Consider a higher appreciation rate or lower purchase price.`;

  const rvbData = {
    labels: rvbLabels,
    datasets: [
      { label: 'Buy (net cost)',    data: buyData,  borderColor: cssVar('--navy'), backgroundColor: cssVar('--navy-dim'), borderWidth: 2, fill: true,  tension: 0.3, pointRadius: 0 },
      { label: 'Rent (cumulative)', data: rentData, borderColor: cssVar('--gold'), backgroundColor: cssVar('--gold-dim'), borderWidth: 2, fill: true,  tension: 0.3, pointRadius: 0 },
    ],
  };

  const amortRows = useMemo(() => buildAmortSchedule(loanAmt, rate, tenure, emi), [loanAmt, rate, tenure, emi]);

  // Insights
  const insights = [];
  if (emiPct > 40) {
    insights.push({ cls: 'red', icon: '▲', body: `Your EMI is <strong>${emiPct.toFixed(1)}% of take-home income</strong>. At this level, a job disruption, medical emergency, or rate hike can make the EMI unserviceable. Most banks won't sanction this loan — and they're right not to.` });
  } else if (emiPct > 28) {
    insights.push({ cls: 'gold', icon: '◆', body: `EMI at <strong>${emiPct.toFixed(1)}% of take-home income</strong> is above the 28% guideline but technically serviceable. Leave very little room for other EMIs, emergencies, or lifestyle. One rate hike adds years.` });
  }
  if (piRatio > 6) {
    insights.push({ cls: 'red', icon: '◈', body: `Home price at <strong>${piRatio.toFixed(1)}× annual income</strong> is severe by any standard. Indian metros have normalised high price-to-income ratios — that doesn't make them sustainable. A realistic 3–4× is where financial stability lives.` });
  } else if (piRatio > 3) {
    insights.push({ cls: 'gold', icon: '◈', body: `Price-to-income of <strong>${piRatio.toFixed(1)}×</strong> is stretched but common in Indian cities. Build a larger emergency fund before buying and keep all other EMIs minimal.` });
  }
  if (down < 20) {
    insights.push({ cls: 'gold', icon: '◆', body: `Down payment under 20% means a larger loan, higher EMI, and no buffer on the asset value. If property prices dip by ${20 - down}%, you're underwater. Save more before buying if possible.` });
  }
  if (totalInt > price * 0.5) {
    insights.push({ cls: 'navy', icon: '◈', body: `Over the loan tenure you'll pay <strong>${fmtShort(totalInt)} in interest</strong> — that's <strong>${Math.round(totalInt / price * 100)}% of the property's sticker price.</strong> The real cost of this home is ${fmtShort(price)} + ${fmtShort(totalInt)} = ${fmtShort(price + totalInt)}.` });
  }
  if (regime === 'old') {
    const saving = Math.min(200000, totalInt) * globalSlabRate;
    insights.push({ cls: 'green', icon: '▲', body: `Under Section 24(b) of the Income Tax Act (old regime), you can deduct up to <strong>₹2 lakh/year in home loan interest</strong> from taxable income. At ${Math.round(globalSlabRate*100)}% slab that's <strong>${fmtShort(saving)}/yr</strong> in tax savings — factor it into your real cost of ownership.` });
  } else {
    insights.push({ cls: 'navy', icon: '▲', body: `Under the <strong>new tax regime, Section 24(b) is not available</strong> — your home loan interest gives no tax deduction. The full interest cost is your real cost of borrowing. Consider this when comparing rent vs buy.` });
  }
  if (rent > 0 && emi > rent * 1.5) {
    insights.push({ cls: 'navy', icon: '◆', body: `Your EMI (<strong>${fmtFull(emi)}</strong>) is ${(emi / rent).toFixed(1)}× your current rent (<strong>${fmtFull(rent)}</strong>). Check the Rent vs Buy chart — buying may not break even for many years depending on appreciation.` });
  }

  return (
    <div key={resetKey}>
      <ConceptCard
        title="Buying a home is an emotional decision. This tool makes sure the numbers agree."
        rules={[
          '<strong>The 35% rule</strong> — your monthly home loan EMI should not exceed <em>35% of monthly take-home income</em>. Using take-home is more honest than gross — at a 30% slab, gross and take-home differ by 35–40%.',
          '<strong>The 50% FOIR rule</strong> — all EMIs combined should stay under <em>50% of monthly take-home</em>. This is the Fixed Obligation to Income Ratio (FOIR) that Indian banks actually use to sanction home loans.',
          '<strong>The 5× income rule</strong> — home price should ideally not exceed <em>5× your annual take-home income</em>. Above 7× is stretched; above 10× is extreme. Indian metros routinely breach this — that makes them expensive, not sensible.',
          '<strong>Rent vs Buy</strong> — buying isn\'t automatically better than renting. The crossover point (when buying becomes cheaper) depends on price appreciation, rent inflation, and the opportunity cost of your down payment. This tool calculates the exact year.',
        ]}
        footer="Enter your home price, income, and loan details. The tool scores your purchase, shows the true upfront cost, and tells you when buying beats renting."
      />
      <div style={{ display:'flex', justifyContent:'flex-end', gap:8, marginBottom:8 }}>
        <ModulePDFExport
          moduleName="HomeBuying"
          accentColor="var(--green)"
          heroValue={fmtShort(emi)}
          heroLabel="Monthly EMI"
          inputs={[
            { label: 'Property Price', value: fmtShort(price) },
            { label: 'Down Payment', value: down + '%' },
            { label: 'Loan Tenure', value: tenure + ' yrs' },
            { label: 'Interest Rate', value: rate.toFixed(2) + '%' },
          ]}
          results={[
            { label: 'EMI % of Income', value: emiPct.toFixed(1) + '%', badge: r1pass ? '✓ Safe' : r1warn ? '⚠ Tight' : '✗ Heavy', badgeBg: r1pass ? 'rgba(42,140,122,0.15)' : r1warn ? 'rgba(184,134,11,0.15)' : 'rgba(192,57,43,0.15)', badgeColor: r1pass ? '#2a8c7a' : r1warn ? '#b8860b' : '#c0392b' },
            { label: 'Price / Annual Income', value: piRatio.toFixed(1) + 'x', color: '#6b6560' },
          ]}
        />
        <ResetButton
          keys={['tlg_hb_price', 'tlg_hb_income', 'tlg_hb_rent']}
          onReset={() => setResetKey(k => k + 1)}
        />
      </div>

      <div className="share-btn-row"><div className="section-label" style={{ marginBottom: 0 }}>The Rules of Thumb ✦</div></div>

      {/* Inputs */}
      <div className="grid2" style={{ marginBottom: 18 }}>
        <div className="card">
          <div className="card-title">◈ Property & Income</div>
          <div style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 11, color: 'var(--text3)', marginBottom: 4, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.6px' }}>Home Price (₹)</div>
            <div style={{ position: 'relative', marginBottom: 6 }}>
              <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', fontFamily: "var(--font-mono)", fontSize: 14, color: 'var(--text3)', pointerEvents: 'none' }}>₹</span>
              <input type="number" value={rawPrice}
                onChange={e => setRawPrice(e.target.value)}
                onBlur={() => { const v = parseFloat(rawPrice); const val = isNaN(v) || v < 0 ? price : v; setRawPrice(String(val)); setPrice(val); lsSet('tlg_hb_price', val); }}
                onKeyDown={e => { if (e.key === 'Enter') e.target.blur(); }}
                inputMode="decimal"
                style={{ width: '100%', fontFamily: "var(--font-mono)", fontSize: 18, fontWeight: 700, color: 'var(--text)', background: 'var(--surface2)', border: '1.5px solid var(--border)', borderRadius: 'var(--r)', padding: '9px 14px 9px 32px', outline: 'none', MozAppearance: 'textfield' }} />
            </div>
            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
              {[3000000,5000000,7500000,10000000,15000000,20000000].map(v => (
                <button key={v} onClick={() => { setPrice(v); lsSet('tlg_hb_price', v); }}
                  style={{ fontFamily: "var(--font-mono)", fontSize: '10.5px', padding: '4px 8px', borderRadius: 20, border: `1px solid ${price === v ? 'var(--navy-border)' : 'var(--border)'}`, background: price === v ? 'var(--navy-light)' : 'var(--surface2)', color: price === v ? 'var(--navy)' : 'var(--text2)', cursor: 'pointer' }}>{fmtShort(v)}</button>
              ))}
            </div>
          </div>
          <SliderControl label="Monthly Take-Home (₹)" min={20000} max={1000000} step={5000} value={income} onChange={v => { setIncome(v); lsSet('tlg_hb_income', v); }} unit="₹" />
          <SliderControl label="Your Current Monthly Rent (₹)" min={0} max={200000} step={1000} value={rent} onChange={v => { setRent(v); lsSet('tlg_hb_rent', v); }} unit="₹"
            hint="What you're paying as a tenant right now — used to calculate the Rent vs Buy crossover year below." />
        </div>

        <div className="card">
          <div className="card-title">◆ Loan Parameters</div>
          <SliderControl label={`Down Payment — ${down}% = ${fmtShort(downAmt)}`} min={5} max={80} step={1} value={down} onChange={setDown} suffix="%" />
          <SliderControl label="Interest Rate (% p.a.)" min={6} max={15} step={0.25} value={rate} onChange={setRate} suffix="%" sliderClass="red-slider"
            hint="Current SBI home loan: ~8.5–9.15% (FY 25–26)" />
          <SliderControl label="Loan Tenure (years)" min={5} max={30} step={1} value={tenure} onChange={setTenure} suffix=" yrs"
            hint={`EMI: ${fmtFull(emi)}/mo · Loan: ${fmtShort(loanAmt)}`} />
        </div>
      </div>

      {/* KPI strip */}
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(2,1fr)' : 'repeat(4,1fr)', gap: 12, marginBottom: 18 }}>
        <div className="metric accent"><div className="lbl">Monthly EMI</div><div className="val"><AnimatedNumber value={emi} formatter={v=>fmtShort(v)} /></div></div>
        <div className="metric"><div className="lbl">Total Interest</div><div className="val" style={{ color: 'var(--red)' }}><AnimatedNumber value={totalInt} formatter={v=>fmtShort(v)} /></div></div>
        <div className="metric"><div className="lbl">Total Paid</div><div className="val"><AnimatedNumber value={totalPaid} formatter={v=>fmtShort(v)} /></div><div className="sub">over loan tenure</div></div>
        <div className="metric"><div className="lbl">Price / Income</div><div className="val" style={{ color: piRatio <= 5 ? 'var(--green)' : piRatio <= 7 ? 'var(--gold)' : 'var(--red)' }}>{piRatio.toFixed(1)}×</div><div className="sub">× annual take-home</div></div>
      </div>

      {/* Scorecard */}
      <div className="section-label" style={{ marginBottom: 14 }}>Affordability Verdict ✦</div>
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(3,1fr)', gap: 14, marginBottom: 18 }}>
        {[
          { rule: '35% EMI Rule',   state: r1pass ? 'pass' : r1warn ? 'warn' : 'fail', verdict: r1pass ? 'Passes ✓' : r1warn ? 'Caution ≈' : 'Fails ✗', actual: `${emiPct.toFixed(0)}% of income`, target: 'EMI ≤ 35% take-home' },
          { rule: '50% FOIR (RBI)', state: r2pass ? 'pass' : 'fail',                   verdict: r2pass ? 'Passes ✓' : 'Fails ✗',                          actual: `${emiPct.toFixed(0)}% FOIR`,      target: 'All EMIs ≤ 50% income' },
          { rule: 'Price/Income',   state: r3pass ? 'pass' : r3warn ? 'warn' : 'fail', verdict: r3pass ? 'Passes ✓' : r3warn ? 'Caution ≈' : 'Fails ✗', actual: `${piRatio.toFixed(1)}× annual`,   target: 'Target: 4–5× take-home' },
        ].map((r, i) => {
          const c  = { pass: 'var(--green)', warn: 'var(--gold)', fail: 'var(--red)' };
          const bg = { pass: 'var(--green-dim)', warn: 'var(--gold-dim)', fail: 'var(--red-dim)' };
          const br = { pass: 'var(--green-border)', warn: 'var(--gold-border-soft)', fail: 'var(--red-border)' };
          return (
            <div key={i} style={{ borderRadius: 'var(--r)', padding: '18px 16px', border: `1.5px solid ${br[r.state]}`, background: bg[r.state], position: 'relative', overflow: 'hidden' }}>
              <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: c[r.state] }} />
              <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: c[r.state], marginBottom: 6 }}>{r.rule}</div>
              <div style={{ fontFamily: "var(--font-display)", fontSize: 18, fontWeight: 800, color: 'var(--text)', marginBottom: 6 }}>{r.verdict}</div>
              <div style={{ fontFamily: "var(--font-mono)", fontSize: 13, color: 'var(--text2)', marginBottom: 4 }}>{r.actual}</div>
              <div style={{ fontSize: 11, color: 'var(--text3)' }}>{r.target}</div>
            </div>
          );
        })}
      </div>

      {/* True Cost + Affordability */}
      <div className="grid2" style={{ marginBottom: 18 }}>
        <div className="card">
          <div className="card-title"><span>▲ True Cost of Purchase</span></div>
          {[
            { lbl: 'Down payment',         val: fmtFull(downAmt),    note: '' },
            { lbl: 'Stamp duty (est. 6%)', val: fmtFull(stampDuty),  note: 'Varies by state' },
            { lbl: 'Registration (~1%)',   val: fmtFull(regFee),     note: '' },
            { lbl: 'Loan processing fee',  val: fmtFull(processFee), note: '≤ ₹15,000' },
            { lbl: 'Move-in costs (est.)', val: fmtFull(moveIn),     note: 'Interior, shifting' },
          ].map((row, i) => (
            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '6px 0', borderBottom: '0.5px solid var(--border-light)' }}>
              <span style={{ fontSize: 12.5, color: 'var(--text2)' }}>
                {row.lbl}{row.note && <span style={{ fontSize: 11, color: 'var(--text3)', marginLeft: 6 }}>{row.note}</span>}
              </span>
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 13, color: 'var(--text)' }}>{row.val}</span>
            </div>
          ))}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', paddingTop: 10, marginTop: 4, borderTop: '2px solid var(--border)' }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>Cash needed on Day 1</span>
            <span style={{ fontFamily: "var(--font-mono)", fontSize: 16, fontWeight: 700, color: 'var(--navy)' }}>{fmtShort(upfront)}</span>
          </div>
          <div style={{ marginTop: 12, padding: '10px 12px', background: 'var(--surface2)', borderRadius: 'var(--rs)', fontSize: '11.5px', color: 'var(--text2)' }}>
            Annual running cost: <strong>{fmtFull(maintenance)}</strong> maintenance (1% of value) + property tax + society charges. Ownership costs ~1.5–2% of property value every year beyond the EMI.
          </div>
        </div>

        <div className="card">
          <div className="card-title"><span>◈ What Can You Afford?</span></div>
          <div style={{ marginBottom: 14 }}>
            <div style={{ borderRadius: 'var(--r)', padding: '16px 18px', border: '1.5px solid var(--navy-border)', background: 'var(--navy-dim)', marginBottom: 10 }}>
              <div style={{ fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.8px', color: 'var(--navy)', marginBottom: 6 }}>35% EMI Rule — Max Home Price</div>
              <div style={{ fontFamily: "var(--font-mono)", fontSize: 22, fontWeight: 700, color: 'var(--navy)', lineHeight: 1, marginBottom: 6 }}>{fmtShort(maxPrice35)}</div>
              <div style={{ fontSize: '11.5px', color: 'var(--text2)', lineHeight: 1.5 }}>EMI budget: {fmtFull(emiBudget35)}/mo at {rate}% for {tenure} yrs, 20% down. Based on 35% of monthly take-home.</div>
            </div>
            <div style={{ borderRadius: 'var(--r)', padding: '16px 18px', border: '1.5px solid var(--border)', background: 'var(--surface)' }}>
              <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.8px', color: 'var(--text3)', marginBottom: 6 }}>5× Income Rule — Max Price</div>
              <div style={{ fontFamily: "var(--font-mono)", fontSize: 22, fontWeight: 700, color: 'var(--text)', lineHeight: 1, marginBottom: 6 }}>{fmtShort(maxPrice5x)}</div>
              <div style={{ fontSize: '11.5px', color: 'var(--text2)', lineHeight: 1.5 }}>Simpler ceiling: home price ≤ 5× annual take-home ({fmtShort(income * 12)}/yr). Above 7× is stretched; above 10× is extreme.</div>
            </div>
          </div>
        </div>
      </div>

      {/* Rent vs Buy chart — correct crossover */}
      <div className="card" style={{ marginBottom: 18 }}>
        <div className="card-title">
          <span>◆ Rent vs Buy — Break-Even Crossover</span>
          <div style={{ display: 'flex', gap: 14, fontSize: '11.5px', color: 'var(--text2)' }}>
            <span><span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 2, background: 'var(--navy)', marginRight: 4, verticalAlign: 'middle' }} />Buy (net cost)</span>
            <span><span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 2, background: 'var(--gold)', marginRight: 4, verticalAlign: 'middle' }} />Rent (cumulative)</span>
          </div>
        </div>
        <div style={{ display:'grid', gridTemplateColumns:isMobile?'1fr':'1fr 1fr', gap:18, marginBottom:14 }}>
          <SliderControl label="Property appreciation (%/yr)" min={0} max={15} step={0.5} value={appr} onChange={setAppr} suffix="%" sliderClass="gold-slider" />
          <SliderControl label="Rent inflation (%/yr)" min={0} max={15} step={0.5} value={ri} onChange={setRi} suffix="%" />
        </div>
        <div style={{ fontSize: 12, color: 'var(--text2)', marginBottom: 10 }} dangerouslySetInnerHTML={{ __html: crossoverLabel }} />
        <div style={{ height: 240, width: '100%', overflow: 'hidden' }}>
          <Line data={rvbData} options={chartOpts(isDark)} />
        </div>
      </div>

      {/* Amortisation */}
      {loanAmt > 0 && (
        <div className="card" style={{ marginBottom: 18 }}>
          <div className="card-title">
            <span>◈ Loan Amortisation</span>
            <span style={{ fontSize: 13, fontFamily: "var(--font-mono)", fontWeight: 400, color: 'var(--text3)' }}>EMI: {fmtFull(emi)} · Total interest: {fmtShort(totalInt)}</span>
          </div>
          <AmortTable rows={amortRows} maxRows={8} />
        </div>
      )}

      {/* Before You Sign Anything — insights */}
      {insights.length > 0 && (
        <div style={{ marginBottom: 18 }}>
          <div className="section-label">Before You Sign Anything</div>
          {insights.map((ins, i) => (
            <div key={i} className={`insight ${ins.cls}`} style={{ marginBottom: 10 }}>
              <span className="insight-icon">{ins.icon}</span>
              <div className="insight-body" dangerouslySetInnerHTML={{ __html: ins.body }} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
