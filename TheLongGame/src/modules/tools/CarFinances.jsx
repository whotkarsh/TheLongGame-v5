import React, { useState, useMemo, useEffect } from 'react';
import ResetButton from '../../components/ResetButton';
import ModulePDFExport from '../../components/ModulePDFExport';
import { useIsMobile } from '../../hooks/useIsMobile';
import { Bar } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Tooltip } from 'chart.js';
import SliderControl from '../../components/SliderControl';
import ConceptCard from '../../components/ConceptCard';
import AmortTable, { buildAmortSchedule } from '../../components/AmortTable';
import OnRoadCalc from '../../components/OnRoadCalc';
import AnimatedNumber from '../../components/AnimatedNumber';
import { fmtShort, fmtFull, calcEMI, lsGet, lsSet } from '../../utils/finance';
import { useApp } from '../../hooks/useAppState';
import { chartOpts, cssVar } from '../../utils/chartHelpers';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip);

export default function CarFinances() {
  const [resetKey, setResetKey] = React.useState(0);
  const isMobile = useIsMobile();
  const { theme } = useApp();
  const isDark = theme === 'dark';
  const [income, setIncome] = useState(lsGet('tlg_cf_income', 100000));
  const [price,  setPrice]  = useState(lsGet('tlg_cf_price',  1000000));
  const [rawIncome, setRawIncome] = useState(String(lsGet('tlg_cf_income', 100000)));
  const [rawPrice,  setRawPrice]  = useState(String(lsGet('tlg_cf_price',  1000000)));
  const [down,   setDown]   = useState(20);
  const [tenure, setTenure] = useState(4);
  const [rate,   setRate]   = useState(9);
  const [fuel,   setFuel]   = useState(5000);
  const [ins,    setIns]    = useState(1000);
  const [maint,  setMaint]  = useState(1500);

  useEffect(() => setRawIncome(String(income)), [income]);
  useEffect(() => setRawPrice(String(price)),   [price]);
  useEffect(() => { setIncome(lsGet('tlg_cf_income', 100000)); setPrice(lsGet('tlg_cf_price', 1000000)); setDown(20); setTenure(4); setRate(9); setFuel(5000); setIns(1000); setMaint(1500); }, [resetKey]);

  const downAmt      = price * down / 100;
  const loanAmt      = Math.max(0, price - downAmt);
  const emi          = calcEMI(loanAmt, rate, tenure);
  const running      = fuel + ins + maint;
  const totalMonthly = emi + running;
  const budget10pct  = income * 0.10;
  const rule10pct    = income > 0 ? totalMonthly / income * 100 : 0;
  const totalInterest = Math.max(0, emi * tenure * 12 - loanAmt);

  const r1pass = down >= 20;
  const r2pass = tenure <= 4;
  const r3pass = totalMonthly <= budget10pct;
  const r3warn = !r3pass && totalMonthly <= budget10pct * 1.15;

  const amortRows = useMemo(() => buildAmortSchedule(loanAmt, rate, tenure, emi), [loanAmt, rate, tenure, emi]);

  const costChartData = {
    labels: ['EMI', 'Fuel', 'Insurance', 'Maintenance'],
    datasets: [{
      label: 'Monthly Cost', data: [emi, fuel, ins, maint],
      backgroundColor: [cssVar('--navy'),cssVar('--gold'),cssVar('--green'),cssVar('--text2')],
      borderWidth: 0,
    }],
  };

  return (
    <div key={resetKey}>
      <ConceptCard
        title="A car is the second-biggest financial decision most people make — and the least thought through."
        rules={[
          '<strong>20% down</strong> — put at least <em>20%</em> of the on-road price as down payment. Less than this means a bigger loan, higher EMI, and you\'re underwater if prices dip.',
          '<strong>4-year max tenure</strong> — finance for no more than <em>4 years</em>. Longer tenures stretch cost and mean the car depreciates faster than you pay it off.',
          '<strong>10% of take-home</strong> — total monthly car costs (EMI + insurance + fuel + maintenance) should stay under <em>10%</em> of your monthly take-home income. Using take-home is stricter and more honest — it\'s the money you actually have.',
          '<strong>The hidden number</strong> — depreciation. Indian cars lose <em>~50% of value</em> in 5 years. This never appears in your EMI statement but is the biggest real cost of car ownership.',
        ]}
        footer="Enter your income and the on-road price. Adjust loan parameters to see the scorecard, monthly burden, and what you can actually afford."
      />
      <div className="section-label">Your Numbers</div>
      <OnRoadCalc onResult={v => { setPrice(v); lsSet('tlg_cf_price', v); }} />
      <div style={{ display:'flex', justifyContent:'flex-end', gap:8, marginBottom:8 }}>
        <ModulePDFExport
          moduleName="CarFinances"
          accentColor="var(--gold)"
          heroValue={fmtShort(emi)}
          heroLabel="Monthly EMI"
          inputs={[
            { label: 'On-Road Price', value: fmtShort(price) },
            { label: 'Down Payment', value: down + '%' },
            { label: 'Loan Tenure', value: tenure + ' yrs' },
            { label: 'Interest Rate', value: rate.toFixed(2) + '%' },
          ]}
          results={[
            { label: 'Total Monthly Cost', value: fmtShort(totalMonthly), badge: r3pass ? '✓ Safe' : r3warn ? '⚠ High' : '✗ Over', badgeBg: r3pass ? 'rgba(42,140,122,0.15)' : r3warn ? 'rgba(184,134,11,0.15)' : 'rgba(192,57,43,0.15)', badgeColor: r3pass ? '#2a8c7a' : r3warn ? '#b8860b' : '#c0392b' },
            { label: 'Total Interest Cost', value: fmtShort(totalInterest), color: '#6b6560' },
          ]}
        />
        <ResetButton
          keys={['tlg_cf_income', 'tlg_cf_price']}
          onReset={() => setResetKey(k => k + 1)}
        />
      </div>

      <div className="grid2" style={{ marginBottom: 18 }}>
        <div className="card">
          <div className="card-title">◈ Monthly Take-Home Income</div>
          <div style={{ position:'relative',marginBottom:8 }}>
            <span style={{ position:'absolute',left:12,top:'50%',transform:'translateY(-50%)',fontFamily:"var(--font-mono)",fontSize:14,color:'var(--text3)',pointerEvents:'none' }}>₹</span>
            <input type="number" value={rawIncome}
              onChange={e => setRawIncome(e.target.value)}
              onBlur={() => { const v=parseFloat(rawIncome); const val=isNaN(v)||v<0?income:v; setRawIncome(String(val)); setIncome(val); lsSet('tlg_cf_income',val); }}
              onKeyDown={e => { if(e.key==='Enter') e.target.blur(); }}
              inputMode="decimal"
              style={{ width:'100%',fontFamily:"var(--font-mono)",fontSize:20,fontWeight:700,color:'var(--text)',background:'var(--surface2)',border:'1.5px solid var(--border)',borderRadius:'var(--r)',padding:'9px 14px 9px 32px',outline:'none',MozAppearance:'textfield' }} />
          </div>
          <div style={{ fontSize:11, color:'var(--text3)', marginBottom:8 }}>What lands in your account after tax, PF and NPS deductions.</div>
          <div style={{ display:'flex',gap:6,flexWrap:'wrap' }}>
            {[50000,75000,100000,150000,200000,300000].map(v=>(
              <button key={v} onClick={()=>{setIncome(v);lsSet('tlg_cf_income',v);}} style={{ fontFamily:"var(--font-mono)",fontSize:'10.5px',padding:'4px 10px',borderRadius:20,border:`1px solid ${income===v?'var(--navy-border)':'var(--border)'}`,background:income===v?'var(--navy-light)':'var(--surface2)',color:income===v?'var(--navy)':'var(--text2)',cursor:'pointer' }}>{fmtShort(v)}</button>
            ))}
          </div>
        </div>
        <div className="card">
          <div className="card-title">◇ Car Price (On-Road)</div>
          <div style={{ position:'relative',marginBottom:8 }}>
            <span style={{ position:'absolute',left:12,top:'50%',transform:'translateY(-50%)',fontFamily:"var(--font-mono)",fontSize:14,color:'var(--text3)',pointerEvents:'none' }}>₹</span>
            <input type="number" value={rawPrice}
              onChange={e => setRawPrice(e.target.value)}
              onBlur={() => { const v=parseFloat(rawPrice); const val=isNaN(v)||v<0?price:v; setRawPrice(String(val)); setPrice(val); lsSet('tlg_cf_price',val); }}
              onKeyDown={e => { if(e.key==='Enter') e.target.blur(); }}
              inputMode="decimal"
              style={{ width:'100%',fontFamily:"var(--font-mono)",fontSize:20,fontWeight:700,color:'var(--text)',background:'var(--surface2)',border:'1.5px solid var(--border)',borderRadius:'var(--r)',padding:'9px 14px 9px 32px',outline:'none',MozAppearance:'textfield' }} />
          </div>
          <div style={{ fontSize:11, color:'var(--text3)', marginBottom:8 }}>On-road price including registration, insurance &amp; accessories.</div>
          <div style={{ display:'flex',gap:6,flexWrap:'wrap' }}>
            {[500000,800000,1200000,2000000,3000000,5000000].map(v=>(
              <button key={v} onClick={()=>setPrice(v)} style={{ fontFamily:"var(--font-mono)",fontSize:'10.5px',padding:'4px 10px',borderRadius:20,border:`1px solid ${price===v?'var(--navy-border)':'var(--border)'}`,background:price===v?'var(--navy-light)':'var(--surface2)',color:price===v?'var(--navy)':'var(--text2)',cursor:'pointer' }}>{fmtShort(v)}</button>
            ))}
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom:18 }}>
        <div className="card-title">◆ Loan Parameters</div>
        <div className="grid3" style={{ marginBottom:0 }}>
          <SliderControl label={`Down Payment — ${fmtShort(downAmt)}`} min={0} max={100} step={1} value={down} onChange={setDown} suffix="%" />
          <SliderControl label="Loan Tenure (years)" min={1} max={7} step={1} value={tenure} onChange={setTenure} suffix=" yrs" sliderClass="gold-slider" />
          <SliderControl label="Interest Rate (% p.a.)" min={6} max={20} step={0.5} value={rate} onChange={setRate} suffix="%" sliderClass="red-slider" />
        </div>
        <div style={{ fontSize:11,color:'var(--text3)',marginTop:4 }}>Loan: {fmtShort(loanAmt)} · EMI: {fmtShort(emi)}/mo · Total interest: {fmtShort(totalInterest)}</div>
      </div>

      <div className="grid2" style={{ marginBottom:18 }}>
        <div className="card">
          <div className="card-title"><span>◈ Monthly Cost Breakdown</span></div>
          {[
            { label:'EMI (loan repayment)', amt:emi,   color:'#1B3A6B' },
            { label:'Fuel / Charging',      amt:fuel,  color:'#B8860B' },
            { label:'Insurance',            amt:ins,   color:'#2A8C7A' },
            { label:'Maintenance & Misc',   amt:maint, color:'#8B5E3C' },
          ].map((item,i)=>{
            const pct=totalMonthly>0?Math.min(100,item.amt/totalMonthly*100):0;
            return(<div key={i} style={{ marginBottom:10 }}>
              <div style={{ display:'flex',alignItems:'center',gap:10,marginBottom:4 }}>
                <div style={{ width:9,height:9,borderRadius:2,background:item.color,flexShrink:0 }} />
                <span style={{ fontSize:12.5,color:'var(--text2)',flex:1 }}>{item.label}</span>
                <span style={{ fontFamily:"var(--font-mono)",fontSize:11,color:'var(--text3)' }}>{pct.toFixed(0)}%</span>
                <span style={{ fontFamily:"var(--font-mono)",fontSize:13,color:'var(--text)' }}>{fmtFull(item.amt)}</span>
              </div>
              <div style={{ background:'var(--surface2)',borderRadius:3,height:5 }}>
                <div style={{ height:5,borderRadius:3,background:item.color,width:pct+'%',transition:'width .4s' }} />
              </div>
            </div>);
          })}
          <div style={{ display:'flex',justifyContent:'space-between',marginTop:14,paddingTop:12,borderTop:'1px solid var(--border)',fontSize:13,fontWeight:500 }}>
            <span style={{ color:'var(--text2)' }}>Total Monthly</span>
            <span style={{ fontFamily:"var(--font-mono)",fontSize:16,fontWeight:500,color:r3pass?'var(--green)':'var(--red)' }}>{fmtFull(totalMonthly)}/mo</span>
          </div>
          <div style={{ background:'var(--surface2)',borderRadius:3,height:6,overflow:'hidden',marginTop:8 }}>
            <div style={{ height:6,borderRadius:3,background:r3pass?'var(--green)':'var(--red)',width:Math.min(110,rule10pct)+'%',opacity:0.65,transition:'width .4s' }} />
          </div>
          <div style={{ fontSize:11,color:r3pass?'var(--green)':'var(--red)',marginTop:4 }}>{rule10pct.toFixed(0)}% of {fmtShort(budget10pct)} budget</div>
        </div>
        <div className="card">
          <div className="card-title"><span>◆ Running Costs (Monthly)</span></div>
          <SliderControl label="Fuel / Charging" min={0} max={30000} step={500} value={fuel} onChange={setFuel} unit="₹" />
          <SliderControl label="Insurance (monthly)" min={0} max={10000} step={100} value={ins} onChange={setIns} unit="₹" />
          <SliderControl label="Maintenance & Misc" min={0} max={10000} step={100} value={maint} onChange={setMaint} unit="₹" />
          <div style={{ marginTop:18, height:160, width:'100%', overflow:'hidden' }}>
            <Bar data={costChartData} options={{ ...chartOpts(isDark), scales: { x: chartOpts(isDark).scales.x, y: { ...chartOpts(isDark).scales.y, ticks: { ...chartOpts(isDark).scales.y.ticks, callback: v => fmtShort(v) } } } }} />
          </div>
        </div>
      </div>

      {/* Scorecard */}
      <div className="section-label" style={{ marginBottom:14 }}>The 20-4-10 Verdict ✦</div>
      <div style={{ display:'grid',gridTemplateColumns:isMobile?'1fr':'repeat(3,1fr)',gap:14,marginBottom:18 }}>
        {[
          { rule:'20% Down',       state:r1pass?'pass':'fail',         verdict:r1pass?'Passes ✓':'Fails ✗',          actual:`${down}% down payment`,              target:'Minimum: 20% of car price' },
          { rule:'4-Year Max',     state:r2pass?'pass':'fail',         verdict:r2pass?'Passes ✓':'Fails ✗',          actual:`${tenure} year${tenure===1?'':'s'}`,   target:'Maximum: 4 years (48 EMIs)' },
          { rule:'10% of Income',  state:r3pass?'pass':r3warn?'warn':'fail', verdict:r3pass?'Passes ✓':r3warn?'Close ≈':'Fails ✗', actual:`${rule10pct.toFixed(0)}% of take-home`, target:`Max: 10% (${fmtShort(budget10pct)}/mo)` },
        ].map((r,i)=>{
          const c={pass:'var(--green)',warn:'var(--gold)',fail:'var(--red)'};
          const bg={pass:'var(--green-dim)',warn:'var(--gold-dim)',fail:'var(--red-dim)'};
          const br={pass:'var(--green-border)',warn:'var(--gold-border-soft)',fail:'var(--red-border)'};
          return(<div key={i} style={{ borderRadius:'var(--r)',padding:'18px 16px 16px',border:`1.5px solid ${br[r.state]}`,background:bg[r.state],position:'relative',overflow:'hidden' }}>
            <div style={{ position:'absolute',top:0,left:0,right:0,height:3,background:c[r.state] }} />
            <div style={{ fontSize:11,fontWeight:700,textTransform:'uppercase',letterSpacing:'0.5px',color:c[r.state],marginBottom:6 }}>{r.rule}</div>
            <div style={{ fontFamily:"var(--font-display)",fontSize:18,fontWeight:800,color:'var(--text)',marginBottom:6 }}>{r.verdict}</div>
            <div style={{ fontFamily:"var(--font-mono)",fontSize:13,color:'var(--text2)',marginBottom:4 }}>{r.actual}</div>
            <div style={{ fontSize:11,color:'var(--text3)' }}>{r.target}</div>
          </div>);
        })}
      </div>

      {loanAmt > 0 && (
        <div className="card" style={{ marginBottom:18 }}>
          <div className="card-title">Loan Amortisation Schedule</div>
          <AmortTable rows={amortRows} maxRows={5} />
        </div>
      )}

      {/* What Can You Actually Afford? */}
      {income > 0 && (() => {
        const emiBudget  = Math.max(0, budget10pct - running);
        const maxLoan    = emiBudget > 0 && rate > 0
          ? emiBudget * (Math.pow(1 + rate/12/100, tenure*12) - 1) / ((rate/12/100) * Math.pow(1 + rate/12/100, tenure*12))
          : emiBudget * tenure * 12;
        const maxPrice2010 = maxLoan / 0.80;
        return (
          <div style={{ marginBottom:18 }}>
            <div className="section-label">What Can You Actually Afford?</div>
            <div style={{ borderRadius:'var(--r)', padding:'16px 18px', border:'1.5px solid var(--navy-border)', background:'var(--navy-dim)' }}>
              <div style={{ fontSize:10, fontWeight:600, textTransform:'uppercase', letterSpacing:'0.8px', color:'var(--navy)', marginBottom:6 }}>20-4-10 Rule — Max Car Price</div>
              <div style={{ fontFamily:"var(--font-mono)", fontSize:22, fontWeight:700, color:'var(--navy)', lineHeight:1, marginBottom:6 }}>{fmtShort(maxPrice2010)}</div>
              <div style={{ fontSize:'11.5px', color:'var(--text2)', lineHeight:1.5 }}>Based on 10% income budget, 20% down, {tenure}-yr loan at {rate}%. Running costs of {fmtShort(running)}/mo assumed.</div>
            </div>
          </div>
        );
      })()}

      {/* Read the Fine Print — dynamic insights */}
      {(() => {
        const passes       = r1pass && r2pass && r3pass;
        const interestSaved = tenure > 4 ? Math.max(0, emi * tenure * 12 - calcEMI(loanAmt, rate, 4) * 48) : 0;
        const insights = [];
        if (passes) {
          insights.push({ cls:'green', icon:'✦', body:'<strong>All three rules pass.</strong> This purchase fits the 20-4-10 framework. Consider putting any extra monthly capacity into an SIP rather than upgrading the car.' });
        }
        if (!r1pass) {
          insights.push({ cls:'red', icon:'◆', body:`Down payment is under 20%. You're short by <strong>${fmtShort(price * 0.2 - downAmt)}</strong>. A higher down payment reduces the loan, lowers your EMI, and saves significant interest.` });
        }
        if (!r2pass) {
          insights.push({ cls:'gold', icon:'◉', body:`Tenure exceeds 4 years. Stretching to ${tenure} years costs approx <strong>${fmtShort(interestSaved)} extra in interest</strong>. The car also depreciates faster than you're paying it off — a losing position.` });
        }
        if (!r3pass) {
          insights.push({ cls:'red', icon:'▲', body:`Total monthly car costs exceed 10% of take-home by <strong>${fmtShort(totalMonthly - budget10pct)}</strong>. Either choose a less expensive car, increase the down payment, or wait for income growth.` });
        }
        if (totalInterest > 0) {
          insights.push({ cls:'navy', icon:'₹', body:`Over the loan tenure you'll pay <strong>${fmtShort(totalInterest)} in interest</strong>. This is the real cost of financing — it never appears on the sticker price.` });
        }
        insights.push({ cls:'navy', icon:'▼', body:`Indian cars typically lose <strong>~50% of their value in 5 years</strong>. Your ${fmtShort(price)} car may be worth ~${fmtShort(price * 0.5)} by then. Depreciation is the biggest hidden cost of car ownership.` });
        return insights.length > 0 ? (
          <div style={{ marginBottom:18 }}>
            <div className="section-label">Read the Fine Print</div>
            {insights.map((ins, i) => (
              <div key={i} className={`insight ${ins.cls}`} style={{ marginBottom:10 }}>
                <span className="insight-icon">{ins.icon}</span>
                <div className="insight-body" dangerouslySetInnerHTML={{ __html: ins.body }} />
              </div>
            ))}
          </div>
        ) : null;
      })()}

      {/* 5-Year Total Cost of Ownership */}
      {price > 0 && (() => {
        const tcoYears      = 5;
        const loanMonths    = tenure * 12;
        const totalEMI      = emi * loanMonths;
        const runningTotal  = running * 12 * tcoYears;
        const depreciation  = price * 0.50; // ~50% value lost in 5 yrs
        const resaleValue   = price - depreciation;
        const tco           = totalEMI + runningTotal + depreciation;
        const tcoPerMonth   = Math.round(tco / (tcoYears * 12));
        const tcoPerKm      = Math.round(tco / 60000); // ~12,000 km/yr avg

        // Year-by-year breakdown
        const depRate = 1 - Math.pow(0.50, 1 / tcoYears); // annual depreciation rate ~13%
        const tcoRows = Array.from({ length: tcoYears }, (_, i) => {
          const y          = i + 1;
          const emiThis    = y <= tenure ? emi * 12 : 0;
          const runThis    = running * 12;
          const bookValue  = price * Math.pow(1 - depRate, y);
          const deprThis   = price * Math.pow(1 - depRate, y - 1) - bookValue;
          return { y, emiThis, runThis, deprThis, bookValue, total: emiThis + runThis + deprThis };
        });

        return (
          <div style={{ marginBottom: 18 }}>
            <div className="section-label">5-Year Total Cost of Ownership</div>
            <div className="info-strip" style={{ marginBottom: 14 }}>
              The sticker price is just the beginning. This is every rupee this car will actually cost you over 5 years — EMIs, running costs, and the depreciation that never shows up in your statement.
            </div>

            {/* Hero TCO strip */}
            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(2,1fr)' : 'repeat(4, 1fr)', gap: 12, marginBottom: 18 }}>
              {[
                { lbl: '5-Year TCO',       val: fmtShort(tco),         sub: 'total cost of ownership',       color: 'var(--red)',   accent: true },
                { lbl: 'Cost Per Month',   val: fmtShort(tcoPerMonth), sub: 'true monthly cost (all-in)',    color: 'var(--navy)',  accent: false },
                { lbl: 'Cost Per KM',      val: `₹${tcoPerKm}`,        sub: 'at 12,000 km/yr average',       color: 'var(--gold)',  accent: false },
                { lbl: 'Resale Value',     val: fmtShort(resaleValue), sub: 'est. after 5 years (~50% lost)', color: 'var(--text2)', accent: false },
              ].map((k, i) => (
                <div key={i} className="metric" style={k.accent ? { borderLeft: '3px solid var(--red-border)', background: 'var(--red-dim)' } : {}}>
                  <div className="lbl">{k.lbl}</div>
                  <div className="val" style={{ color: k.color }}>{k.val}</div>
                  <div className="sub">{k.sub}</div>
                </div>
              ))}
            </div>

            {/* Year-by-year table */}
            <div className="card">
              <div className="card-title">Year-by-Year Cost Breakdown</div>
              <div style={{ overflowX: 'auto' }}>
                <table className="proj-table">
                  <thead>
                    <tr>
                      <th style={{ textAlign: 'left' }}>Year</th>
                      <th>EMI Paid</th>
                      <th>Running Costs</th>
                      <th>Depreciation</th>
                      <th>Year Total</th>
                      <th>Book Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tcoRows.map((row, i) => (
                      <tr key={i}>
                        <td style={{ color: 'var(--text2)' }}>Year {row.y}</td>
                        <td style={{ color: row.emiThis > 0 ? 'var(--text)' : 'var(--text3)' }}>{row.emiThis > 0 ? fmtShort(row.emiThis) : '—'}</td>
                        <td>{fmtShort(Math.round(row.runThis))}</td>
                        <td style={{ color: 'var(--red)' }}>−{fmtShort(Math.round(row.deprThis))}</td>
                        <td className="highlight">{fmtShort(Math.round(row.total))}</td>
                        <td style={{ color: 'var(--text2)' }}>{fmtShort(Math.round(row.bookValue))}</td>
                      </tr>
                    ))}
                    <tr style={{ fontWeight: 600, borderTop: '2px solid var(--border)' }}>
                      <td>Total</td>
                      <td>{fmtShort(totalEMI)}</td>
                      <td>{fmtShort(runningTotal)}</td>
                      <td style={{ color: 'var(--red)' }}>−{fmtShort(Math.round(depreciation))}</td>
                      <td style={{ color: 'var(--red)' }}>{fmtShort(Math.round(tco))}</td>
                      <td style={{ color: 'var(--green)' }}>{fmtShort(Math.round(resaleValue))}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div style={{ marginTop: 12, fontSize: 11, color: 'var(--text3)', lineHeight: 1.6 }}>
                Depreciation modelled at ~{(depRate * 100).toFixed(0)}%/year compound (50% total over 5 years, consistent with Indian market averages for petrol/diesel cars). Running costs held flat. Actual figures vary by model, usage, and city.
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
