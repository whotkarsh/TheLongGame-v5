import React, { useState, useEffect } from 'react';
import ResetButton from '../../components/ResetButton';
import ModulePDFExport from '../../components/ModulePDFExport';
import { useIsMobile } from '../../hooks/useIsMobile';
import SliderControl from '../../components/SliderControl';
import ConceptCard from '../../components/ConceptCard';
import { fmtShort, fmtFull, lsGet, lsSet } from '../../utils/finance';

const LS = 'tlg_ef_v2';
function load() {
  return lsGet(LS, { expense:50000, months:6, saved:0, monthly:10000 });
}

const LS_INS = 'tlg_ins_v1';
function loadIns() {
  return lsGet(LS_INS, { annualIncome:600000, termCover:0, healthInd:0, healthFam:0 });
}

const EF_INSTRUMENTS = [
  { name:'Savings Account', ret:0.035, liquidity:'Instant', tax:'Slab rate', risk:'None', verdict:'skip', note:'Too low a return. Fine as a temporary holding pen only.' },
  { name:'Liquid Fund',     ret:0.068, liquidity:'T+1',     tax:'Slab rate', risk:'Near zero', verdict:'good', note:'Best default. Redeems in 1 business day, SEBI-capped overnight risk.' },
  { name:'Arbitrage Fund',  ret:0.075, liquidity:'T+2',     tax:'12.5% after 1yr', risk:'Near zero', verdict:'best', note:'Best for 30% slab investors. Equity taxation after 1 year makes it significantly more efficient.' },
];

export default function EmergencyFund() {
  const [resetKey, setResetKey] = React.useState(0);
  const isMobile = useIsMobile();
  const [p,    setP]    = useState(load);
  const [ins,  setIns]  = useState(loadIns);

  const set    = (k, v) => setP(prev    => { const n = {...prev, [k]:v};    lsSet(LS,    n); return n; });
  const setI   = (k, v) => setIns(prev => { const n = {...prev, [k]:v};    lsSet(LS_INS, n); return n; });

  useEffect(() => { setP(load()); }, [resetKey]);
  useEffect(() => { setIns(loadIns()); }, [resetKey]);

  const target       = p.expense * p.months;
  const gap          = Math.max(0, target - p.saved);
  const monthsToFill = gap > 0 && p.monthly > 0 ? Math.ceil(gap / p.monthly) : 0;
  const progress     = target > 0 ? Math.min(100, (p.saved / target) * 100) : 0;
  const isFunded     = p.saved >= target;

  // Insurance calcs
  const minTermCover = ins.annualIncome * 10;
  const recTermCover = ins.annualIncome * 12;
  const termGap      = Math.max(0, recTermCover - ins.termCover);
  const termOk       = ins.termCover >= minTermCover;
  const termGood     = ins.termCover >= recTermCover;
  const termStatus   = termGood ? 'Adequate' : termOk ? 'Borderline' : 'Underinsured';
  const termColor    = termGood ? 'var(--green)' : termOk ? 'var(--gold)' : 'var(--red)';

  const MIN_HEALTH_IND = 1000000;
  const MIN_HEALTH_FAM = 2500000;
  const totalHealth  = ins.healthInd + ins.healthFam;
  const isIndOk      = ins.healthInd >= MIN_HEALTH_IND || ins.healthFam >= MIN_HEALTH_IND;
  const isFamOk      = ins.healthFam >= MIN_HEALTH_FAM;
  const realIn5      = totalHealth > 0 ? Math.round(totalHealth / Math.pow(1.12, 5)) : 0;

  // Insights
  const insInsights = [];
  if (ins.annualIncome > 0 && ins.termCover < ins.annualIncome * 10) {
    insInsights.push({ cls:'red', icon:'◆', body:'<strong>Term insurance gap is critical.</strong> If you have dependents, this is the most urgent financial fix. A ₹1Cr term cover for a 30-year-old costs less than ₹700/month. No investment return can substitute for this.' });
  }
  if (ins.healthInd > 0 || ins.healthFam > 0) {
    insInsights.push({ cls:'navy', icon:'◈', body:"<strong>Don't rely on employer health cover alone.</strong> It ends the day your employment does — often exactly when a health event makes switching jobs impossible. A personal policy is non-negotiable." });
  }
  insInsights.push({ cls:'gold', icon:'▲', body:'<strong>Review insurance every 3 years.</strong> Salary increases mean your term cover needs revisiting. Healthcare inflation at 12%/yr means your health cover needs upgrading regularly.' });

  return (
    <div key={resetKey}>
      <ConceptCard
        title="An emergency fund is not an investment. It is insurance against being forced to sell your investments at the worst possible moment."
        rules={[
          '<strong>Enter essential expenses only</strong> — the monthly expense field should include rent, EMIs, food, utilities, and insurance. Not discretionary spending. The target is calculated as this number multiplied by your coverage months — so accuracy here matters.',
          '<strong>Set coverage months</strong> — 3–6 months is the standard range. Salaried with stable income: 3–4 months. Single income household or variable pay: 6 months. Self-employed or freelance: 9–12 months. Adjust the slider and watch the target update.',
          '<strong>Enter what you have and what you can set aside</strong> — Already Saved reduces the gap. Monthly Contribution shows how many months it takes to close it. The planner also shows the opportunity cost of keeping this money in a savings account vs a liquid fund.',
          '<strong>The progress bar is your north star</strong> — it shows how far along you are toward the target. Once you hit 100%, the emergency fund is fully funded. From that point, redirect the monthly contribution to your SIP or investments.',
        ]}
        footer="Monthly essentials → coverage months → already saved → monthly contribution → read the timeline and progress bar."
      />
      <div style={{ display:'flex', justifyContent:'flex-end', gap:8, marginBottom:8 }}>
        <ModulePDFExport
          moduleName="EmergencyFund"
          accentColor="var(--red)"
          heroValue={isFunded ? '100%' : Math.round(progress) + '%'}
          heroLabel="Funding Progress"
          inputs={[
            { label: 'Monthly Expense', value: fmtShort(p.expense) },
            { label: 'Coverage Months', value: p.months },
            { label: 'Target Fund', value: fmtShort(target) },
            { label: 'Already Saved', value: fmtShort(p.saved) },
          ]}
          results={[
            { label: isFunded ? 'Status: Funded!' : 'Gap to Close', value: isFunded ? 'Complete' : fmtShort(gap), badge: isFunded ? 'Ready' : monthsToFill + ' mos', badgeBg: isFunded ? 'rgba(42,140,122,0.15)' : 'rgba(192,57,43,0.15)', badgeColor: isFunded ? '#2a8c7a' : '#c0392b' },
            { label: 'Monthly Contribution', value: fmtShort(p.monthly), color: '#6b6560' },
          ]}
        />
        <ResetButton
          keys={['tlg_ef_v2']}
          onReset={() => setResetKey(k => k + 1)}
        />
      </div>

      <div className="section-label">Emergency Fund Planner</div>
      <div className="info-strip">
        Your emergency fund is separate from your investments — it is not counted in any corpus projections. It exists to absorb job loss, medical emergencies, or unexpected expenses without forcing you to redeem your SIPs at the wrong time.
      </div>

      <div className="grid2" style={{ marginBottom:18 }}>
        <div className="card">
          <div className="card-title">Your Numbers</div>
          <SliderControl label="Monthly Essential Expenses (₹)" min={500} max={500000} step={5000} value={p.expense} onChange={v=>set('expense',v)} unit="₹"
            hint="Essential only — rent, EMIs, food, utilities, insurance. Exclude discretionary spending." />
          <SliderControl label="Target Coverage (months)" min={3} max={12} step={1} value={p.months} onChange={v=>set('months',v)} suffix=" mo" />
          <SliderControl label="Already Saved (₹)" min={0} max={Math.max(target*2,1000000)} step={5000} value={p.saved} onChange={v=>set('saved',v)} unit="₹" />
          <SliderControl label="Monthly Contribution (₹)" min={0} max={200000} step={1000} value={p.monthly} onChange={v=>set('monthly',v)} unit="₹" />
        </div>

        <div className="card">
          <div className="card-title">Your Emergency Fund Target</div>
          <div style={{ background:'var(--navy-dim)', border:'1px solid var(--navy-border)', borderRadius:'var(--rs)', padding:'16px 18px', marginBottom:16 }}>
            <div style={{ fontSize:11, fontWeight:500, textTransform:'uppercase', letterSpacing:'0.6px', color:'var(--navy)', marginBottom:6 }}>Emergency Fund Target</div>
            <div style={{ fontFamily:"var(--font-mono)", fontSize:34, fontWeight:500, color:'var(--navy)', lineHeight:1 }}>{fmtShort(target)}</div>
            <div style={{ fontSize:12, color:'var(--text2)', marginTop:6 }}>{p.months} months × {fmtShort(p.expense)}/mo</div>
          </div>

          {/* Progress bar */}
          <div style={{ marginBottom:16 }}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:6 }}>
              <span style={{ fontSize:12, color:'var(--text2)' }}>Funded</span>
              <span style={{ fontFamily:"var(--font-mono)", fontSize:14, fontWeight:500, color:isFunded?'var(--green)':'var(--navy)' }}>{progress.toFixed(0)}%</span>
            </div>
            <div style={{ background:'var(--surface2)', borderRadius:6, height:12, overflow:'hidden' }}>
              <div style={{ height:12, borderRadius:6, background:isFunded?'var(--green)':'var(--navy)', width:progress+'%', transition:'width .5s cubic-bezier(.4,0,.2,1)', opacity:0.8 }} />
            </div>
          </div>

          <div style={{ display:'grid', gridTemplateColumns:isMobile?'1fr':'1fr 1fr', gap:12 }}>
            <div className="h-card"><div className="hl">Already Saved</div><div className="hv" style={{ color:'var(--green)' }}>{fmtShort(p.saved)}</div></div>
            <div className="h-card"><div className="hl">Gap Remaining</div><div className="hv" style={{ color:gap>0?'var(--red)':'var(--green)' }}>{gap>0?fmtShort(gap):'✓ Funded'}</div></div>
            {!isFunded && (<>
              <div className="h-card"><div className="hl">Monthly Contribution</div><div className="hv">{fmtShort(p.monthly)}</div></div>
              <div className="h-card"><div className="hl">Months to Fill</div><div className="hv" style={{ color:'var(--navy)' }}>{monthsToFill>0?monthsToFill+' mo':'—'}</div></div>
            </>)}
          </div>

          {isFunded && (
            <div className="insight green" style={{ marginTop:16 }}>
              <span className="insight-icon">✓</span>
              <div className="insight-body"><strong>Fully funded!</strong> Redirect {fmtShort(p.monthly)}/mo to your SIP from today.</div>
            </div>
          )}
        </div>
      </div>

      {/* Where to park it */}
      <div className="card" style={{ marginBottom:18 }}>
        <div className="card-title">Where Should You Keep It?</div>
        <div className="info-strip" style={{ marginBottom:16 }}>Your emergency fund must be in an instrument that is liquid within 24–48 hours, carries near-zero capital loss risk, and earns more than a savings account. Not an FD — breaking it early attracts penalty and slows access.</div>
        <div style={{ display:'grid', gridTemplateColumns:isMobile?'1fr':'repeat(3,1fr)', gap:12 }}>
          {EF_INSTRUMENTS.map((ins, i) => {
            const growth3yr = target * (Math.pow(1 + ins.ret, 3) - 1);
            const colors = { skip:'var(--red)', good:'var(--navy)', best:'var(--green)' };
            const bgs = { skip:'var(--red-dim)', good:'var(--navy-dim)', best:'var(--green-dim)' };
            const bords = { skip:'var(--red-border)', good:'var(--navy-border)', best:'var(--green-border)' };
            const c = colors[ins.verdict], bg = bgs[ins.verdict], b = bords[ins.verdict];
            return (
              <div key={i} style={{ borderRadius:'var(--r)', padding:'14px', border:`1px solid ${b}`, background:bg, borderTop:`3px solid ${c}` }}>
                <div style={{ fontSize:11, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.5px', color:c, marginBottom:4 }}>{ins.name}</div>
                <div style={{ fontFamily:"var(--font-mono)", fontSize:16, fontWeight:500, color:'var(--text)', marginBottom:4 }}>+{fmtShort(growth3yr)}</div>
                <div style={{ fontSize:11, color:'var(--text3)', marginBottom:6 }}>over 3 yrs at {(ins.ret*100).toFixed(1)}%</div>
                <div style={{ display:'grid', gap:2 }}>
                  {[['Liquidity', ins.liquidity],['Tax', ins.tax],['Risk', ins.risk]].map(([l,v],j)=>(
                    <div key={j} style={{ display:'flex', justifyContent:'space-between', fontSize:10.5, color:'var(--text2)' }}>
                      <span>{l}</span><span style={{ fontWeight:500 }}>{v}</span>
                    </div>
                  ))}
                </div>
                <div style={{ marginTop:8, fontSize:11, color:'var(--text3)', lineHeight:1.45 }}>{ins.note}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Opportunity Cost */}
      <div className="card" style={{ marginBottom:18 }}>
        <div className="card-title">Opportunity Cost of Idle Cash</div>
        <div className="info-strip" style={{ marginBottom:14 }}>The difference between parking your emergency fund in a savings account vs a liquid/arbitrage fund, compounded over 10 years.</div>
        {(() => {
          const slab         = 0.30; // use 30% as default illustration
          const years        = 10;
          const netSavings   = 0.035 * (1 - slab);
          const netLiquid    = 0.068 * (1 - slab);
          const arbGrossC    = target > 0 ? target * Math.pow(1.075, years) : 0;
          const arbGain      = arbGrossC - target;
          const corpusArb    = target > 0 ? arbGrossC - arbGain * 0.125 : 0;
          const corpusSav    = target > 0 ? target * Math.pow(1 + netSavings, years) : 0;
          const corpusLiq    = target > 0 ? target * Math.pow(1 + netLiquid,  years) : 0;
          const cards = [
            { label:`Savings account (${(netSavings*100).toFixed(1)}% post-tax)`, val:fmtShort(corpusSav), sub:'At 30% slab · after 10 years — baseline',    col:null },
            { label:`Liquid fund (${(netLiquid*100).toFixed(1)}% post-tax)`,       val:fmtShort(corpusLiq), sub:'+'+fmtShort(Math.round(corpusLiq-corpusSav))+' vs savings account', col:'var(--navy)' },
            { label:'Arbitrage fund (12.5% LTCG on exit)',                          val:fmtShort(corpusArb), sub:'+'+fmtShort(Math.round(corpusArb-corpusSav))+' vs savings account', col:'var(--green)' },
          ];
          return (
            <div style={{ display:'grid', gridTemplateColumns:isMobile?'1fr':'repeat(3,1fr)', gap:12 }}>
              {cards.map((c,i) => (
                <div key={i} className="h-card">
                  <div className="hl">{c.label}</div>
                  <div className="hv" style={{ color:c.col||'var(--text)' }}>{c.val}</div>
                  <div style={{ fontSize:11, color:'var(--text3)', marginTop:3 }}>{c.sub}</div>
                </div>
              ))}
            </div>
          );
        })()}
      </div>

      {/* Build-Up Timeline */}
      <div className="card" style={{ marginBottom:18 }}>
        <div className="card-title">Build-Up Timeline</div>
        {gap <= 0 ? (
          <div style={{ fontSize:12.5, color:'var(--green)', padding:'8px 0' }}>✓ Emergency fund is already fully funded.</div>
        ) : p.monthly <= 0 ? (
          <div style={{ fontSize:12.5, color:'var(--text3)', padding:'8px 0' }}>Set a monthly saving amount above to see the build-up plan.</div>
        ) : (() => {
          const totalMonths = Math.ceil(gap / p.monthly);
          const step = Math.max(1, Math.floor(totalMonths / 8));
          const milestones = [];
          for (let m = step; m < totalMonths; m += step) milestones.push(m);
          milestones.push(totalMonths);
          return (
            <div style={{ overflowX:'auto' }}>
              <table className="proj-table">
                <thead>
                  <tr><th style={{ textAlign:'left' }}>Month</th><th>Saved so far</th><th>Gap remaining</th><th style={{ textAlign:'right' }}>% Complete</th></tr>
                </thead>
                <tbody>
                  {milestones.map((m, i) => {
                    const accumulated = Math.min(target, p.saved + p.monthly * m);
                    const remaining   = Math.max(0, target - accumulated);
                    const pct         = Math.min(100, (accumulated / target) * 100);
                    const isLast      = i === milestones.length - 1;
                    return (
                      <tr key={m} style={isLast ? { background:'var(--surface2)', fontWeight:500 } : {}}>
                        <td style={{ color:'var(--text2)' }}>Month {m}</td>
                        <td style={{ fontFamily:"var(--font-mono)", fontSize:13, color:isLast?'var(--green)':undefined }}>{fmtShort(accumulated)}</td>
                        <td style={{ fontFamily:"var(--font-mono)", fontSize:13, color:remaining===0?'var(--green)':'var(--red)' }}>{remaining===0?'✓ Done':fmtShort(remaining)}</td>
                        <td style={{ textAlign:'right', fontFamily:"var(--font-mono)", fontSize:13 }}>{pct.toFixed(0)}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          );
        })()}
      </div>

      {/* ── Insurance Coverage Check ── */}
      <div className="section-label">Insurance Coverage Check</div>

      <div className="grid2" style={{ marginBottom:18 }}>
        {/* Term Life */}
        <div className="card">
          <div className="card-title">◆ Term Life Insurance</div>
          <div style={{ fontSize:12, color:'var(--text2)', marginBottom:14, lineHeight:1.6 }}>
            Rule of thumb: cover should be <strong>10–15× your annual income</strong>. Enough to replace your income for your family if you're gone.
          </div>
          <SliderControl label="Annual Income (₹)" min={100000} max={20000000} step={100000} value={ins.annualIncome} onChange={v=>setI('annualIncome',v)} unit="₹" />
          <SliderControl label="Existing Term Cover (₹)" min={0} max={100000000} step={500000} value={ins.termCover} onChange={v=>setI('termCover',v)} unit="₹" />

          {ins.annualIncome > 0 && (
            <div style={{ marginTop:14 }}>
              <div style={{ display:'grid', gridTemplateColumns:isMobile?'1fr':'1fr 1fr', gap:10, marginBottom:termGap>0?12:0 }}>
                <div className="h-card">
                  <div className="hl">Recommended cover</div>
                  <div className="hv">{fmtShort(recTermCover)}</div>
                  <div style={{ fontSize:11, color:'var(--text3)', marginTop:3 }}>12× annual income</div>
                </div>
                <div className="h-card">
                  <div className="hl">Status</div>
                  <div className="hv" style={{ color:termColor }}>{termStatus}</div>
                  <div style={{ fontSize:11, color:'var(--text3)', marginTop:3 }}>{ins.termCover>0?`Cover: ${fmtShort(ins.termCover)}`:'No cover entered'}</div>
                </div>
              </div>
              {termGap > 0 ? (
                <div style={{ background:termOk?'var(--gold-dim)':'var(--red-dim)', border:`1px solid ${termOk?'var(--gold-border-soft)':'var(--red-border)'}`, borderRadius:'var(--rs)', padding:'11px 13px', fontSize:12, color:'var(--text2)', lineHeight:1.6 }}>
                  Cover gap: <strong style={{ color:'var(--text)' }}>{fmtShort(termGap)}</strong>. Get quotes from PolicyBazaar or Ditto Insurance — a pure term plan at your age and health profile is cheaper than most people expect.
                </div>
              ) : (
                <div style={{ background:'var(--green-dim)', border:'1px solid var(--green-border)', borderRadius:'var(--rs)', padding:'10px 13px', fontSize:12, color:'var(--green)' }}>
                  ✓ Cover is adequate. Review every 3–5 years or after a major life event.
                </div>
              )}
            </div>
          )}
        </div>

        {/* Health Insurance */}
        <div className="card">
          <div className="card-title">◈ Health Insurance</div>
          <div style={{ fontSize:12, color:'var(--text2)', marginBottom:14, lineHeight:1.6 }}>
            Rule of thumb: <strong>₹10L minimum individual, ₹25L minimum family floater</strong>. Healthcare inflation runs ~12% p.a. — your cover erodes every year you don't review it.
          </div>
          <SliderControl label="Individual / Base Cover (₹)" min={0} max={5000000} step={100000} value={ins.healthInd} onChange={v=>setI('healthInd',v)} unit="₹"
            hint="Include employer cover + personal policy" />
          <SliderControl label="Family Floater Cover (₹)" min={0} max={10000000} step={100000} value={ins.healthFam} onChange={v=>setI('healthFam',v)} unit="₹" />

          <div style={{ display:'grid', gridTemplateColumns:isMobile?'1fr':'1fr 1fr', gap:10, marginTop:14, marginBottom:10 }}>
            <div className="h-card">
              <div className="hl">Individual cover</div>
              <div className="hv" style={{ color:ins.healthInd===0?'var(--text3)':isIndOk?'var(--green)':'var(--red)' }}>{ins.healthInd>0?fmtShort(ins.healthInd):'—'}</div>
              <div style={{ fontSize:11, color:'var(--text3)', marginTop:3 }}>{isIndOk?'✓ Meets ₹10L minimum':'✗ Below ₹10L minimum'}</div>
            </div>
            <div className="h-card">
              <div className="hl">Real value in 5yr</div>
              <div className="hv" style={{ color:totalHealth>0?'var(--red)':'var(--text3)' }}>{totalHealth>0?fmtShort(realIn5):'—'}</div>
              <div style={{ fontSize:11, color:'var(--text3)', marginTop:3 }}>At 12% healthcare inflation</div>
            </div>
          </div>

          {!totalHealth ? (
            <div style={{ background:'var(--red-dim)', border:'1px solid var(--red-border)', borderRadius:'var(--rs)', padding:'11px 13px', fontSize:12, color:'var(--text2)', lineHeight:1.6 }}>
              No health cover entered. A single hospitalisation without insurance can wipe out an entire emergency fund.
            </div>
          ) : !isIndOk ? (
            <div style={{ background:'var(--red-dim)', border:'1px solid var(--red-border)', borderRadius:'var(--rs)', padding:'11px 13px', fontSize:12, color:'var(--text2)', lineHeight:1.6 }}>
              Cover is below the ₹10L minimum. A tier-1 city hospitalisation easily crosses ₹5–8L. Increase your base cover immediately.
            </div>
          ) : isFamOk ? (
            <div style={{ background:'var(--green-dim)', border:'1px solid var(--green-border)', borderRadius:'var(--rs)', padding:'10px 13px', fontSize:12, color:'var(--green)' }}>
              ✓ Family cover meets the ₹25L guideline. Review annually — healthcare inflation erodes real cover fast.
            </div>
          ) : (
            <>
              <div style={{ background:'var(--gold-dim)', border:'1px solid var(--gold-border-soft)', borderRadius:'var(--rs)', padding:'11px 13px', fontSize:12, color:'var(--text2)', lineHeight:1.6 }}>
                Individual cover is adequate but family floater is below ₹25L. Consider upgrading your floater.
              </div>
              <div style={{ marginTop:10, background:'var(--gold-dim)', border:'1px solid var(--gold-border-soft)', borderRadius:'var(--rs)', padding:'11px 13px', fontSize:12, color:'var(--text2)', lineHeight:1.6 }}>
                Consider a <strong style={{ color:'var(--text)' }}>super top-up plan</strong> to bridge the gap. Super top-ups cover hospitalisation above a deductible (usually ₹3–5L) and cost ₹3,000–8,000/year for ₹20–25L additional cover.
              </div>
            </>
          )}
        </div>
      </div>

      {/* Insurance insights */}
      {insInsights.map((ins, i) => (
        <div key={i} className={`insight ${ins.cls}`} style={{ marginBottom:10 }}>
          <span className="insight-icon">{ins.icon}</span>
          <div className="insight-body" dangerouslySetInnerHTML={{ __html:ins.body }} />
        </div>
      ))}
    </div>
  );
}
