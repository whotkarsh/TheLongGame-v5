import React, { useState, useEffect } from 'react';
import ResetButton from '../../components/ResetButton';
import ModulePDFExport from '../../components/ModulePDFExport';
import { Line } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip } from 'chart.js';
import SliderControl from '../../components/SliderControl';
import ConceptCard from '../../components/ConceptCard';
import AnimatedNumber from '../../components/AnimatedNumber';
import { fmtShort, fmtFull, lsGet, lsSet } from '../../utils/finance';
import { useApp } from '../../hooks/useAppState';
import { chartOpts, cssVar } from '../../utils/chartHelpers';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip);

export default function CreditCardTrap() {
  const [resetKey, setResetKey] = React.useState(0);
  const { theme } = useApp();
  const isDark = theme === 'dark';
  const [bal,    setBal]    = useState(lsGet('tlg_cc_bal',  50000));
  const [rate,   setRate]   = useState(lsGet('tlg_cc_rate', 36));
  const [minPct, setMinPct] = useState(5);
  const [fixed,  setFixed]  = useState(5000);

  useEffect(() => { setBal(lsGet('tlg_cc_bal', 50000)); setRate(lsGet('tlg_cc_rate', 36)); setMinPct(5); setFixed(5000); }, [resetKey]);

  const monthlyRate = rate / 12 / 100;

  function simulate(paymentFn) {
    if (bal <= 0) return { months: 0, totalInterest: 0, schedule: [] };
    let b = bal, totalInt = 0, months = 0;
    const sch = [];
    while (b > 0.01 && months < 600) {
      const interest = b * monthlyRate;
      b += interest; totalInt += interest;
      const pmt = Math.min(b, paymentFn(b));
      b -= pmt; months++;
      if (months <= 36) sch.push({ month: months, balance: Math.max(0, Math.round(b)) });
    }
    return { months, totalInterest: Math.round(totalInt), schedule: sch };
  }

  const minSim   = simulate(b => Math.max(200, Math.round(b * minPct / 100)));
  const fixedSim = simulate(() => fixed);
  const totalPaidMin = bal + minSim.totalInterest;
  const principalPct = totalPaidMin > 0 ? (bal / totalPaidMin * 100) : 50;

  const maxMo = Math.max(minSim.schedule.length, fixedSim.schedule.length);
  const decayData = {
    labels: Array.from({ length: maxMo }, (_, i) => 'Mo ' + (i+1)),
    datasets: [
      { label:'Min payment balance', data: minSim.schedule.map(s=>s.balance), borderColor:cssVar('--red'), backgroundColor:cssVar('--red-dim'), borderWidth:2, fill:true, tension:0.3, pointRadius:0 },
      { label:`Fixed ${fmtShort(fixed)}/mo`, data: fixedSim.schedule.map(s=>s.balance), borderColor:cssVar('--navy'), backgroundColor:'transparent', borderWidth:2, fill:false, tension:0.3, pointRadius:0 },
    ],
  };

  return (
    <div key={resetKey}>
      <ConceptCard
        title="The minimum payment is a product feature designed to keep you in debt as long as possible."
        rules={[
          '<strong>The real APR</strong> — Indian credit cards charge <em>3–3.5% per month</em>, which compounds to <em>36–42% per annum</em>. No investment consistently beats this. Carrying a balance is financial self-harm.',
          '<strong>The minimum trap</strong> — the minimum payment (typically 5% of balance) is carefully calculated to barely cover interest. Most of it goes to the bank, almost none reduces what you owe. The balance shrinks at a glacial pace.',
          '<strong>The only right answer</strong> — pay the full statement balance every month. If you can\'t, pay the highest fixed amount you can sustain. Stop spending on the card until the balance is zero.',
          '<strong>The opportunity cost</strong> — every rupee in credit card interest is a rupee that could have compounded in equity. At <em>12% CAGR</em>, money doubles every 6 years. At <em>36% APR</em>, your debt doubles every 2.',
        ]}
        footer="Enter your balance and interest rate to see the true cost, how long minimum payments take, and how much a fixed payment saves."
      />
      <div style={{ display:'flex', justifyContent:'flex-end', gap:8, marginBottom:8 }}>
        <ModulePDFExport
          moduleName="CreditCardTrap"
          accentColor="var(--red)"
          heroValue={fmtShort(minSim.totalInterest)}
          heroLabel="Total Interest (Min Payment)"
          inputs={[
            { label: 'Credit Card Balance', value: fmtShort(bal) },
            { label: 'Annual Interest Rate', value: rate + '%' },
            { label: 'Min Payment Strategy', value: minPct + '%' },
          ]}
          results={[
            { label: 'Months to Clear (Min Pay)', value: minSim.months, badge: 'Avoid!', badgeBg: 'rgba(192,57,43,0.15)', badgeColor: '#c0392b' },
            { label: 'Interest Wasted', value: fmtShort(minSim.totalInterest - fixedSim.totalInterest), color: '#c0392b' },
          ]}
        />
        <ResetButton
          keys={['tlg_cc_bal', 'tlg_cc_rate', 'tlg_cc_min']}
          onReset={() => setResetKey(k => k + 1)}
        />
      </div>
      <div className="share-btn-row"><div className="section-label" style={{ marginBottom: 0 }}>Three Paths to Zero ✦</div></div>

      <div className="grid2" style={{ marginBottom:18 }}>
        <div className="card">
          <div className="card-title"><span>◈ Card Details</span></div>
          <SliderControl label="Outstanding Balance (₹)" min={1000} max={1000000} step={1000} value={bal} onChange={v=>{setBal(v);lsSet('tlg_cc_bal',v);}} unit="₹" />
          <SliderControl label="Annual Interest Rate (%)" min={12} max={48} step={0.5} value={rate} onChange={v=>{setRate(v);lsSet('tlg_cc_rate',v);}} suffix="%" sliderClass="red-slider"
            hint="Industry range: 2.5–4%/mo · Most cards: 3–3.5%/mo" />
          <SliderControl label="Minimum Payment (%)" min={2} max={10} step={0.5} value={minPct} onChange={setMinPct} suffix="%"
            hint="Most Indian cards: 5% or ₹200, whichever is higher" />
          <SliderControl label="Fixed Monthly Payment (₹)" min={500} max={200000} step={500} value={fixed} onChange={setFixed} unit="₹"
            hint="What you can commit to paying each month" />
          <div style={{ marginTop:16,display:'flex',gap:8,alignItems:'center',background:'var(--red-dim)',border:'1px solid var(--red-border)',borderRadius:'var(--rs)',padding:'8px 12px' }}>
            <div style={{ width:9,height:9,borderRadius:'50%',background:'var(--red)',flexShrink:0 }} />
            <span style={{ fontSize:12,color:'var(--red)',fontWeight:500 }}>{rate}% p.a. = {(rate/12).toFixed(2)}% per month, compounded</span>
          </div>
        </div>

        <div className="card">
          {/* First month breakdown */}
          {(() => {
            const firstInterest = Math.round(bal * monthlyRate);
            const firstMinPmt   = Math.max(200, Math.round(bal * minPct / 100));
            const firstPrincipal = Math.max(0, firstMinPmt - firstInterest);
            const prinPct = firstMinPmt > 0 ? Math.round(firstPrincipal / firstMinPmt * 100) : 0;
            return (
              <div style={{ marginBottom: 16, paddingBottom: 14, borderBottom: '1px solid var(--border-light)' }}>
                <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.6px', color: 'var(--text3)', marginBottom: 8 }}>First month breakdown</div>
                <div style={{ display: 'flex', height: 20, borderRadius: 6, overflow: 'hidden', marginBottom: 6 }}>
                  <div style={{ width: prinPct + '%', background: 'var(--navy)', opacity: 0.65 }} />
                  <div style={{ flex: 1, background: 'var(--red)', opacity: 0.55 }} />
                </div>
                <div style={{ display: 'flex', gap: 14, fontSize: 11, color: 'var(--text2)', marginBottom: 6 }}>
                  <span><span style={{ display:'inline-block',width:9,height:9,borderRadius:2,background:'var(--navy)',marginRight:4,verticalAlign:'middle' }}/>Principal: {fmtFull(firstPrincipal)}</span>
                  <span><span style={{ display:'inline-block',width:9,height:9,borderRadius:2,background:'var(--red)',marginRight:4,verticalAlign:'middle' }}/>Interest: {fmtFull(firstInterest)}</span>
                </div>
                <div style={{ fontSize: '11.5px', color: 'var(--text2)', lineHeight: 1.6 }}>
                  Of your {fmtFull(firstMinPmt)} minimum payment, only <strong style={{ color: 'var(--navy)' }}>{fmtFull(firstPrincipal)}</strong> reduces the balance. <strong style={{ color: 'var(--red)' }}>{fmtFull(firstInterest)}</strong> goes straight to the bank.
                  {prinPct <= 25 && <span style={{ color: 'var(--red)' }}> Only {prinPct}% is working for you.</span>}
                </div>
              </div>
            );
          })()}
          <div style={{ textAlign:'center',padding:'20px 16px 18px',borderRadius:'var(--r)',marginBottom:16,border:'1.5px solid var(--red-border)',background:'var(--red-dim)' }}>
            <div style={{ fontSize:'10.5px',fontWeight:600,textTransform:'uppercase',letterSpacing:'0.8px',color:'var(--red)',opacity:0.7,marginBottom:6 }}>Total you'll pay (minimum payments only)</div>
            <div style={{ fontFamily:"var(--font-mono)",fontSize:34,fontWeight:700,color:'var(--red)',lineHeight:1,marginBottom:6 }}>{fmtShort(totalPaidMin)}</div>
            <div style={{ fontSize:12,color:'var(--text2)' }}>Borrowed {fmtShort(bal)} · repaying {((totalPaidMin/bal-1)*100).toFixed(0)}% more</div>
          </div>

          <div style={{ marginBottom:16 }}>
            <div style={{ display:'flex',height:20,borderRadius:6,overflow:'hidden',marginBottom:6 }}>
              <div style={{ width:principalPct+'%',background:'var(--navy)',opacity:0.65 }} />
              <div style={{ flex:1,background:'var(--red)',opacity:0.55 }} />
            </div>
            <div style={{ display:'flex',gap:14,fontSize:11,color:'var(--text2)' }}>
              <span><span style={{ display:'inline-block',width:9,height:9,borderRadius:2,background:'var(--navy)',marginRight:4,verticalAlign:'middle' }}/>Principal: {fmtShort(bal)}</span>
              <span><span style={{ display:'inline-block',width:9,height:9,borderRadius:2,background:'var(--red)',marginRight:4,verticalAlign:'middle' }}/>Interest: {fmtShort(minSim.totalInterest)}</span>
            </div>
          </div>

          <div style={{ display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:10 }}>
            {[
              { title:'Min Only', label:'Worst', months:minSim.months, interest:minSim.totalInterest, color:'var(--red)' },
              { title:`Fixed ${fmtShort(fixed)}/mo`, label:'Better', months:fixedSim.months, interest:fixedSim.totalInterest, color:'var(--gold)' },
              { title:'Pay in Full', label:'Best', months:1, interest:0, color:'var(--green)' },
            ].map((sc,i)=>(
              <div key={i} style={{ borderRadius:'var(--r)',padding:'12px',border:`1.5px solid ${sc.color}40`,background:`${sc.color}15`,position:'relative',overflow:'hidden' }}>
                <div style={{ position:'absolute',top:0,left:0,right:0,height:3,background:sc.color }} />
                <div style={{ fontSize:10,fontWeight:700,textTransform:'uppercase',letterSpacing:'0.8px',color:sc.color,marginBottom:4 }}>{sc.label}</div>
                <div style={{ fontSize:13,fontWeight:700,color:'var(--text)',marginBottom:8,lineHeight:1.2 }}>{sc.title}</div>
                <div style={{ display:'flex',justifyContent:'space-between',padding:'4px 0',borderBottom:'1px solid var(--border-light)' }}>
                  <span style={{ fontSize:'11.5px',color:'var(--text2)' }}>Months</span>
                  <span style={{ fontFamily:"var(--font-mono)",fontSize:13 }}>{sc.months??'—'}</span>
                </div>
                <div style={{ display:'flex',justifyContent:'space-between',padding:'4px 0' }}>
                  <span style={{ fontSize:'11.5px',color:'var(--text2)' }}>Interest</span>
                  <span style={{ fontFamily:"var(--font-mono)",fontSize:13 }}>{fmtShort(sc.interest)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* KPI strip */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:12, marginBottom:18 }}>
        <div className="metric"><div className="lbl">Outstanding</div><div className="val"><AnimatedNumber value={bal} formatter={v=>fmtShort(v)} /></div></div>
        <div className="metric"><div className="lbl">Annual Rate</div><div className="val" style={{ color:'var(--red)' }}>{rate}%</div></div>
        <div className="metric accent"><div className="lbl">Min Payment</div><div className="val"><AnimatedNumber value={Math.max(200, bal*minPct/100)} formatter={v=>fmtShort(v)} /></div><div className="sub">this month</div></div>
        <div className="metric"><div className="lbl">Interest / Month</div><div className="val" style={{ color:'var(--red)' }}><AnimatedNumber value={bal*monthlyRate} formatter={v=>fmtShort(v)} /></div><div className="sub">at current balance</div></div>
      </div>

      <div className="card" style={{ marginBottom:18 }}>
        <div className="card-title"><span>▲ Balance Over Time</span></div>
        <div style={{ display:'flex',gap:16,flexWrap:'wrap',marginBottom:12,fontSize:'11.5px',color:'var(--text2)' }}>
          <span><span style={{ display:'inline-block',width:10,height:10,borderRadius:2,background:'var(--red)',marginRight:4,verticalAlign:'middle' }}/>Minimum payment</span>
          <span><span style={{ display:'inline-block',width:10,height:10,borderRadius:2,background:'var(--navy)',marginRight:4,verticalAlign:'middle' }}/>Fixed {fmtShort(fixed)}/mo</span>
        </div>
        <div style={{ height:220, width:'100%', overflow:'hidden' }}><Line data={decayData} options={chartOpts(isDark)} /></div>
      </div>

      {/* What the Bank Doesn't Tell You */}
      {(() => {
        const firstMinPmt  = Math.max(200, Math.round(bal * minPct / 100));
        const firstInterest = Math.round(bal * monthlyRate);
        const prinPct = firstMinPmt > 0 ? Math.round(Math.max(0, firstMinPmt - firstInterest) / firstMinPmt * 100) : 0;
        const insights = [];

        insights.push({ cls:'red', icon:'▲',
          body:`Your card charges <strong>${rate}% per annum</strong> (${(rate/12).toFixed(2)}% per month). For comparison: a home loan costs ~8.5%, an FD earns ~7%. Credit card revolving debt is the most expensive money in the Indian financial system.`
        });

        if (!minSim.months) {
          insights.push({ cls:'red', icon:'◆',
            body:`<strong>Your minimum payments don't even cover the interest.</strong> Every month the balance grows. There is no scenario where paying minimums only clears this debt — it is a permanent trap at this rate.`
          });
        } else if (minSim.months > 36) {
          insights.push({ cls:'red', icon:'◆',
            body:`Paying only the minimum takes <strong>${minSim.months} months</strong> to clear a balance you probably accumulated in months. The bank earns <strong>${fmtShort(minSim.totalInterest)} in interest</strong> — more than <strong>${Math.round(minSim.totalInterest/bal*100)}% of your original balance.</strong>`
          });
        }

        if (prinPct <= 25) {
          insights.push({ cls:'gold', icon:'◈',
            body:`Your first payment is <strong>${prinPct}% principal, ${100-prinPct}% interest.</strong> Most of your money is going straight to the bank, not reducing what you owe. This is the design of revolving credit — it is not an accident.`
          });
        }

        if (fixed > firstMinPmt && fixedSim.months && minSim.months) {
          const saved  = Math.max(0, minSim.totalInterest - fixedSim.totalInterest);
          const faster = minSim.months - fixedSim.months;
          insights.push({ cls:'navy', icon:'▲',
            body:`Paying <strong>${fmtFull(fixed)}/month</strong> instead of the minimum gets you debt-free <strong>${faster} months sooner</strong> and saves <strong>${fmtShort(saved)} in interest.</strong> Every extra rupee above the minimum is doing real work.`
          });
        } else if (fixed <= firstMinPmt) {
          insights.push({ cls:'gold', icon:'◈',
            body:`Your fixed payment is at or below the minimum. Set it <strong>higher than ${fmtFull(firstMinPmt)}/month</strong> to see how much faster you can escape.`
          });
        }

        if (minSim.totalInterest > 10000) {
          const oppGrowth = Math.round(minSim.totalInterest * Math.pow(1.12, minSim.months / 12));
          insights.push({ cls:'navy', icon:'◈',
            body:`The <strong>${fmtShort(minSim.totalInterest)} in interest</strong> you'd pay on minimums is money that could have compounded in a mutual fund. At 12% CAGR over ${Math.round(minSim.months/12)} years, that same amount would have grown to <strong>${fmtShort(oppGrowth)}.</strong>`
          });
        }

        insights.push({ cls:'green', icon:'◆',
          body:`The only winning move with credit card debt: <strong>pay it in full, right now.</strong> If you can't, set the highest fixed payment you can sustain and never miss a month. Then cut the card until the balance is zero.`
        });

        return (
          <div style={{ marginBottom: 18 }}>
            <div className="section-label">What the Bank Doesn't Tell You</div>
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
