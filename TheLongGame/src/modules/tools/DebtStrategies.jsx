import React, { useState, useCallback, useEffect } from 'react';
import ResetButton from '../../components/ResetButton';
import ModulePDFExport from '../../components/ModulePDFExport';
import { useIsMobile } from '../../hooks/useIsMobile';
import { Line } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip } from 'chart.js';
import SliderControl from '../../components/SliderControl';
import ConceptCard from '../../components/ConceptCard';
import { fmtShort, fmtFull, lsGet, lsSet } from '../../utils/finance';
import { useApp } from '../../hooks/useAppState';
import { chartOpts, cssVar } from '../../utils/chartHelpers';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip);

const PALETTE = ['#1B3A6B','#B8860B','#2A8C7A','#C0392B','#6B48A0','#2E86AB','#8B5E3C','#3D5A80'];
function fmtMo(m) { const y=Math.floor(m/12),mo=m%12; return y>0?(y+'yr'+(mo>0?' '+mo+'mo':'')):(mo+'mo'); }

function simulate(debts, extra, strategy) {
  if (!debts.length) return { months:0, totalInterest:0, payoffOrder:[], schedule:[] };
  let state = debts.map((d,i) => ({
    idx: i, name: d.name,
    balance: Math.max(0, d.balance||0),
    monthlyRate: (d.rate||0)/100/12,
    fixedMin: Math.max(1, d.min||0),
    isCC: d.type === 'cc',
    color: PALETTE[i % PALETTE.length],
    cleared: false, clearedMonth: null,
  }));
  let totalInterest=0, month=0;
  const schedule=[], payoffOrder=[];
  while (month < 600) {
    month++;
    const active = state.filter(d => !d.cleared);
    if (!active.length) break;
    const freedMins = state.filter(d => d.cleared)
      .reduce((s,d) => s + (d.isCC ? Math.max(200, Math.round(d.balance*0.05)) : d.fixedMin), 0);
    let pool = extra + freedMins;
    const priority = active.slice().sort((a,b) =>
      strategy === 'avalanche' ? b.monthlyRate - a.monthlyRate : a.balance - b.balance);
    let mInt=0, mPrin=0;
    active.forEach(d => { const i=d.balance*d.monthlyRate; d.balance+=i; totalInterest+=i; mInt+=i; });
    active.forEach(d => { const minDue=d.isCC?Math.max(200,Math.round(d.balance*0.05)):d.fixedMin; const p=Math.min(d.balance,minDue); d.balance-=p; mPrin+=p; });
    for (let i=0; i<priority.length && pool>0.01; i++) {
      const t=priority[i]; if(t.balance<=0.01) continue;
      const p=Math.min(t.balance,pool); t.balance-=p; pool-=p; mPrin+=p;
    }
    active.forEach(d => { if(d.balance<=0.01&&!d.cleared){ d.balance=0; d.cleared=true; d.clearedMonth=month; payoffOrder.push({idx:d.idx,name:d.name,month,color:d.color}); }});
    const snap={}; state.forEach(d => { snap[d.idx]=d.balance; });
    schedule.push({month, interest:Math.round(mInt), principal:Math.round(mPrin), balances:{...snap}});
  }
  return { months:month, totalInterest:Math.round(totalInterest), payoffOrder, schedule };
}

export default function DebtStrategies() {
  const [resetKey, setResetKey] = React.useState(0);
  const isMobile = useIsMobile();
  const { theme } = useApp();
  const isDark = theme === 'dark';
  const [schedTab,    setSchedTab]    = useState('avalanche');
  const [schedOpen,   setSchedOpen]   = useState(false);

  useEffect(() => { setSchedTab('avalanche'); setSchedOpen(false); }, [resetKey]);

  const [debts, setDebts] = useState(lsGet('tlg_dsb_debts', [
    { name:'Small Personal Loan', balance:50000,  rate:14, min:1500,  type:'loan' },
    { name:'Credit Card',         balance:300000, rate:36, min:9000,  type:'cc'   },
    { name:'Car Loan',            balance:500000, rate:9,  min:10500, type:'loan' },
  ]));
  const [extra, setExtra] = useState(5000);

  const save = useCallback((d) => { setDebts(d); lsSet('tlg_dsb_debts', d); }, []);
  const updateDebt = (i, field, val) => {
    const n = [...debts]; n[i] = { ...n[i], [field]: field==='name'||field==='type' ? val : Math.max(0,+val||0) };
    save(n);
  };
  const addDebt  = () => { if (debts.length<8) save([...debts,{name:'New Debt',balance:100000,rate:12,min:2000,type:'loan'}]); };
  const delDebt  = (i) => save(debts.filter((_,j)=>j!==i));
  const toggleType = (i) => updateDebt(i, 'type', debts[i].type==='cc'?'loan':'cc');

  const valid  = debts.filter(d => d.balance > 0);
  const av     = simulate(valid, extra, 'avalanche');
  const sb     = simulate(valid, extra, 'snowball');
  const avWins = av.totalInterest <= sb.totalInterest;
  const intDiff  = Math.abs(av.totalInterest - sb.totalInterest);
  const moDiff   = Math.abs(av.months - sb.months);
  const total    = valid.reduce((s,d) => s+d.balance, 0);
  const minSum   = valid.reduce((s,d) => s + (d.type==='cc' ? Math.max(200,Math.round(d.balance*0.05)) : (d.min||0)), 0);
  const best     = avWins ? av : sb;
  const bestName = avWins ? 'Avalanche' : 'Snowball';

  // Recommendation text
  let recBody = '';
  if (intDiff < 500 && moDiff <= 1) {
    recBody = 'Both strategies give <strong>nearly identical results</strong> for your debt mix. Pick Snowball — the early wins keep motivation high.';
  } else if (avWins && av.months <= sb.months) {
    recBody = `<strong>Pick Avalanche.</strong> It clears your debt <strong>${fmtMo(moDiff)} faster</strong> and saves <strong>${fmtShort(intDiff)}</strong> in interest. The math wins on every measure.`;
  } else if (avWins) {
    recBody = `<strong>It depends on you.</strong> Avalanche saves <strong>${fmtShort(intDiff)}</strong> in interest. Snowball finishes <strong>${fmtMo(moDiff)} sooner</strong>. If discipline is easy, choose Avalanche. If you need momentum, choose Snowball.`;
  } else {
    recBody = `<strong>Pick Snowball.</strong> It clears your debt <strong>${fmtMo(moDiff)} faster</strong>. The extra interest cost of <strong>${fmtShort(intDiff)}</strong> is worth the motivational edge.`;
  }

  // Insights
  const insights = [];
  const worst = [...valid].sort((a,b) => (b.rate||0)-(a.rate||0))[0];
  if (worst && worst.rate >= 24)
    insights.push({ cls:'red',  icon:'▲', body:`<strong>${worst.name} at ${worst.rate}% p.a.</strong> is your most expensive debt — adding <strong>${fmtFull(Math.round(worst.balance*(worst.rate/100/12)))}</strong> to your balance every single month. This is the primary target under Avalanche.` });
  if (extra === 0)
    insights.push({ cls:'gold', icon:'◆', body:`You have <strong>₹0 extra payment set.</strong> Even <strong>${fmtFull(Math.round(minSum*0.1))}</strong> extra per month would meaningfully shorten your payoff. Try moving the slider.` });
  else {
    const zeroInt = simulate(valid, 0, 'snowball').totalInterest;
    insights.push({ cls:'green', icon:'▲', body:`Your extra <strong>${fmtFull(extra)}/month</strong> saves approximately <strong>${fmtShort(Math.abs(Math.min(av.totalInterest,sb.totalInterest)-zeroInt))}</strong> in interest versus paying minimums only.` });
  }
  if (intDiff > 1000 && avWins)
    insights.push({ cls:'navy', icon:'◈', body:`<strong>Avalanche saves ${fmtShort(intDiff)}</strong> over Snowball for your debt mix. If you can maintain discipline without needing early wins, Avalanche is the rational choice.` });
  if (moDiff >= 2 && !avWins)
    insights.push({ cls:'navy', icon:'◈', body:`Snowball gets you debt-free <strong>${fmtMo(moDiff)} sooner</strong> than Avalanche. Psychological momentum can be more valuable than the math suggests.` });
  if (valid.some(d => d.rate >= 30))
    insights.push({ cls:'red',  icon:'◆', body:`Credit card debt at 36–42% p.a. is the most expensive money in India. <strong>Stop using the card the moment you start this plan.</strong> Paying down revolving credit while continuing to spend on it is a treadmill.` });
  const betterInt = Math.min(av.totalInterest, sb.totalInterest);
  if (betterInt > total * 0.15)
    insights.push({ cls:'gold', icon:'◈', body:`You'll pay <strong>${fmtShort(betterInt)} in interest</strong> — that's <strong>${Math.round(betterInt/total*100)}% of your total debt.</strong> Increasing your extra monthly payment is the single most powerful lever you have.` });

  // Chart data
  const maxM = Math.max(av.months, sb.months, 1);
  const step  = Math.max(1, Math.floor(maxM/40));
  const cLabels=[], avData=[], sbData=[];
  const initTotal = valid.reduce((s,d)=>s+d.balance,0);
  for (let m=0; m<=maxM; m+=step) {
    cLabels.push(m===0?'Now':fmtMo(m));
    const avS = m===0 ? initTotal : (av.schedule[m-1] ? Object.values(av.schedule[m-1].balances).reduce((s,v)=>s+v,0) : 0);
    const sbS = m===0 ? initTotal : (sb.schedule[m-1] ? Object.values(sb.schedule[m-1].balances).reduce((s,v)=>s+v,0) : 0);
    avData.push(Math.round(avS)); sbData.push(Math.round(sbS));
  }
  const balChartData = {
    labels: cLabels,
    datasets: [
      { label:'Avalanche', data:avData, borderColor:cssVar('--navy'), backgroundColor:cssVar('--navy-dim'), borderWidth:2, fill:true,  tension:0.3, pointRadius:0 },
      { label:'Snowball',  data:sbData, borderColor:cssVar('--gold'), backgroundColor:'transparent',        borderWidth:2, fill:false, tension:0.3, pointRadius:0 },
    ],
  };

  // Schedule table source
  const schedRes = schedTab === 'avalanche' ? av : sb;
  const keyMonths = new Set(schedRes.payoffOrder.map(p=>p.month));
  const schedRows = schedRes.schedule
    .filter((r,i) => i===0 || i===schedRes.schedule.length-1 || (i+1)%3===0 || keyMonths.has(r.month))
    .slice(0, 60);

  const inputStyle = { fontFamily:"var(--font-mono)", fontSize:13, color:'var(--text)', background:'var(--surface2)', border:'1px solid var(--border)', borderRadius:5, padding:'5px 8px', width:'100%', outline:'none', MozAppearance:'textfield', textAlign:'right' };

  return (
    <div key={resetKey}>
      <ConceptCard
        title="Two strategies. One mathematical winner. One psychological winner. They're rarely the same."
        rules={[
          '<strong>What this tool does</strong> — you enter your debts, set how much extra you can pay each month, and it calculates exactly when you\'ll be debt-free and how much interest you\'ll pay. Then it shows you two strategies for getting there faster.',
          '<strong>Avalanche — highest rate first.</strong> Every extra rupee attacks whichever debt charges the most interest. Mathematically optimal — saves the most money.',
          '<strong>Snowball — smallest balance first.</strong> Clear the smallest debt as fast as possible, then move to the next. Costs a little more but keeps many people on track when Avalanche feels hopeless.',
          '<strong>The cascade is the magic.</strong> When a debt clears, its monthly payment joins the attack on the next target. This is why both strategies dramatically beat paying minimums alone.',
          '<strong>LOAN vs CC matters.</strong> Loans have a fixed EMI. Credit cards have a minimum that\'s 5% of balance — it shrinks every month, which is why CC debt can take decades on minimums. Toggle each debt\'s type for an accurate simulation.',
        ]}
        footer="Enter each debt with its balance, rate, and monthly payment. Set the extra amount you can commit each month."
      />
      <div style={{ display:'flex', justifyContent:'flex-end', gap:8, marginBottom:8 }}>
        <ModulePDFExport
          moduleName="DebtStrategies"
          accentColor="var(--red)"
          heroValue={best.months ? fmtMo(best.months) : 'No debts'}
          heroLabel={best.months ? 'Time to Debt-Free' : 'Status'}
          inputs={[
            { label: 'Total Debts', value: debts.length },
            { label: 'Monthly Paydown', value: fmtShort(extra) },
            { label: 'Strategy', value: schedTab === 'avalanche' ? 'Avalanche' : 'Snowball' },
          ]}
          results={[
            { label: 'Total Interest Cost', value: fmtShort(best.totalInterest), color: '#c0392b' },
          ]}
        />
        <ResetButton
          keys={['tlg_dsb_debts']}
          onReset={() => setResetKey(k => k + 1)}
        />
      </div>

      <div className="share-btn-row"><div className="section-label" style={{ marginBottom:0 }}>The Two Strategies</div></div>

      {/* KPI strip */}
      <div style={{ display:'grid', gridTemplateColumns:isMobile?'repeat(2,1fr)':'repeat(4,1fr)', gap:12, marginBottom:18 }}>
        {[
          { lbl:'Total Debt',    val:fmtShort(total) },
          { lbl:'Min Payments',  val:fmtShort(minSum), sub:'per month' },
          { lbl:'Monthly Thrown', val:fmtShort(minSum+extra), sub:'min + extra', accent:true },
          { lbl:'No. of Debts',  val:valid.length },
        ].map((k,i) => (
          <div key={i} className={`metric${k.accent?' accent':''}`}>
            <div className="lbl">{k.lbl}</div>
            <div className="val">{k.val}</div>
            {k.sub && <div className="sub">{k.sub}</div>}
          </div>
        ))}
      </div>

      {/* Debt list */}
      <div className="card" style={{ marginBottom:18 }}>
        <div className="card-title">
          <span>◈ Your Debts</span>
          <span style={{ fontSize:11, fontWeight:400, color:'var(--text3)', fontFamily:"var(--font-mono)" }}>Total: {fmtShort(total)}</span>
        </div>

        {/* Desktop header */}
        <div style={{ display:'grid', gridTemplateColumns:'1fr 110px 70px 90px 60px 28px', gap:8, marginBottom:8, paddingBottom:6, borderBottom:'1px solid var(--border-light)' }}
          className="debt-desktop-header">
          {['Debt Name','Balance (₹)','Rate %','Payment','Type',''].map((h,i) => (
            <div key={i} style={{ fontSize:11, fontWeight:500, textTransform:'uppercase', letterSpacing:'0.5px', color:'var(--text3)', textAlign:i>0&&i<5?'right':undefined }}>{h}</div>
          ))}
        </div>

        {debts.map((d, i) => {
          const color = PALETTE[i % PALETTE.length];
          const isCC  = d.type === 'cc';
          const autoMin = isCC ? Math.max(200, Math.round((d.balance||0)*0.05)) : null;
          return (
            <div key={i}>
              {/* Desktop row */}
              <div style={{ display:'grid', gridTemplateColumns:'1fr 110px 70px 90px 60px 28px', gap:8, marginBottom:10, alignItems:'center' }}
                className="debt-desktop-row">
                <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                  <div style={{ width:9, height:9, borderRadius:2, background:color, flexShrink:0 }} />
                  <input value={d.name} onChange={e=>updateDebt(i,'name',e.target.value)}
                    style={{ fontFamily:"var(--font-body)", fontSize:12.5, color:'var(--text)', background:'var(--surface2)', border:'1px solid var(--border)', borderRadius:5, padding:'5px 8px', width:'100%', outline:'none' }} />
                </div>
                <input type="number" defaultValue={d.balance} onBlur={e=>updateDebt(i,'balance',e.target.value)} inputMode="decimal" style={inputStyle} />
                <input type="number" defaultValue={d.rate}    onBlur={e=>updateDebt(i,'rate',e.target.value)}    inputMode="decimal" style={inputStyle} />
                {isCC
                  ? <div style={{ textAlign:'right', fontSize:11, color:'var(--text3)', fontFamily:"var(--font-mono)" }}>{fmtShort(autoMin)}<br/><span style={{fontSize:9}}>5% auto</span></div>
                  : <input type="number" defaultValue={d.min} onBlur={e=>updateDebt(i,'min',e.target.value)} inputMode="decimal" style={inputStyle} />
                }
                <button onClick={() => toggleType(i)}
                  style={{ fontFamily:"var(--font-mono)", fontSize:10, fontWeight:700, padding:'4px 8px', borderRadius:20, border:`1px solid ${isCC?'var(--red-border)':'var(--navy-border)'}`, background:isCC?'var(--red-dim)':'var(--navy-dim)', color:isCC?'var(--red)':'var(--navy)', cursor:'pointer', whiteSpace:'nowrap', textAlign:'center' }}>
                  {isCC ? 'CC' : 'LOAN'}
                </button>
                {debts.length > 1
                  ? <button onClick={()=>delDebt(i)} style={{ background:'none', border:'1px solid var(--border)', borderRadius:5, padding:'4px 6px', cursor:'pointer', color:'var(--text3)', fontSize:11 }}>✕</button>
                  : <div />}
              </div>

              {/* Mobile card — shown instead of row on small screens */}
              <div className="debt-mobile-card" style={{ background:'var(--surface2)', borderRadius:'var(--rs)', padding:'12px 14px', marginBottom:10, borderLeft:`3px solid ${color}`, display:'none' }}>
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:8 }}>
                  <input value={d.name} onChange={e=>updateDebt(i,'name',e.target.value)}
                    style={{ fontFamily:"var(--font-body)", fontSize:13, fontWeight:500, color:'var(--text)', background:'transparent', border:'none', outline:'none', flex:1 }} />
                  <div style={{ display:'flex', gap:6 }}>
                    <button onClick={() => toggleType(i)}
                      style={{ fontFamily:"var(--font-mono)", fontSize:10, fontWeight:700, padding:'3px 8px', borderRadius:20, border:`1px solid ${isCC?'var(--red-border)':'var(--navy-border)'}`, background:isCC?'var(--red-dim)':'var(--navy-dim)', color:isCC?'var(--red)':'var(--navy)', cursor:'pointer' }}>
                      {isCC ? 'CC' : 'LOAN'}
                    </button>
                    {debts.length > 1 && <button onClick={()=>delDebt(i)} style={{ background:'none', border:'1px solid var(--border)', borderRadius:5, padding:'3px 6px', cursor:'pointer', color:'var(--text3)', fontSize:11 }}>✕</button>}
                  </div>
                </div>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8 }}>
                  {[['Balance (₹)', 'balance'], ['Rate (%)', 'rate']].map(([lbl, field]) => (
                    <div key={field}>
                      <div style={{ fontSize:11, color:'var(--text3)', marginBottom:3, textTransform:'uppercase', letterSpacing:'0.4px' }}>{lbl}</div>
                      <input type="number" defaultValue={d[field]} onBlur={e=>updateDebt(i,field,e.target.value)} inputMode="decimal"
                        style={{ ...inputStyle, width:'100%', textAlign:'left' }} />
                    </div>
                  ))}
                  <div>
                    <div style={{ fontSize:11, color:'var(--text3)', marginBottom:3, textTransform:'uppercase', letterSpacing:'0.4px' }}>Payment (₹)</div>
                    {isCC
                      ? <div style={{ fontSize:13, color:'var(--text3)', fontFamily:"var(--font-mono)", padding:'5px 0' }}>{fmtShort(autoMin)} (5% auto)</div>
                      : <input type="number" defaultValue={d.min} onBlur={e=>updateDebt(i,'min',e.target.value)} inputMode="decimal" style={{ ...inputStyle, textAlign:'left' }} />
                    }
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {debts.length < 8 && (
          <button onClick={addDebt}
            style={{ display:'flex', alignItems:'center', gap:6, fontFamily:"var(--font-body)", fontSize:13, fontWeight:500, padding:'8px 16px', borderRadius:'var(--rs)', border:'1.5px dashed var(--border)', background:'transparent', color:'var(--text3)', cursor:'pointer', marginTop:4, marginBottom:14 }}>
            + Add Debt
          </button>
        )}

        <SliderControl label="Extra monthly payment (₹)" min={0} max={50000} step={500} value={extra} onChange={setExtra} unit="₹"
          hint="The single most powerful variable — every extra rupee you throw at debt accelerates freedom." />
      </div>

      {valid.length > 0 && (<>
        {/* Hero — fastest path */}
        <div style={{ background:'var(--navy-dim)', border:'1px solid var(--navy-border)', borderRadius:'var(--r)', padding:'20px 24px', marginBottom:18, display:'flex', alignItems:'center', gap:20, flexWrap:'wrap' }}>
          <div style={{ fontFamily:"var(--font-mono)", fontSize:48, fontWeight:700, color:'var(--navy)', lineHeight:1, flexShrink:0 }}>{fmtMo(best.months)}</div>
          <div>
            <div style={{ fontSize:12, color:'var(--text3)', textTransform:'uppercase', letterSpacing:'0.5px', marginBottom:4 }}>Fastest path to debt-free</div>
            <div style={{ fontSize:16, fontWeight:600, color:'var(--navy)', marginBottom:6 }}>{bestName} strategy</div>
            <div style={{ fontSize:12.5, color:'var(--text2)', lineHeight:1.6 }}>
              Pay <strong>{fmtFull(extra)}</strong> extra/month. Total interest: <strong>{fmtShort(best.totalInterest)}</strong>.
              {intDiff > 500 && <span> Saves <strong>{fmtShort(intDiff)}</strong> vs the other strategy.</span>}
            </div>
          </div>
        </div>

        {/* Recommendation */}
        <div className={`insight ${avWins?'navy':'gold'}`} style={{ marginBottom:18 }}>
          <span className="insight-icon">◆</span>
          <div className="insight-body" dangerouslySetInnerHTML={{ __html: recBody }} />
        </div>

        {/* Strategy cards */}
        <div style={{ display:'grid', gridTemplateColumns:isMobile?'1fr':'1fr 1fr', gap:14, marginBottom:18 }}>
          {[
            { label:'Avalanche', sub:'Highest rate first',    res:av, winner:avWins,  color:'var(--navy)' },
            { label:'Snowball',  sub:'Smallest balance first', res:sb, winner:!avWins, color:'var(--gold)' },
          ].map((s, i) => (
            <div key={i} style={{ background:'var(--surface)', border:`1.5px solid ${s.winner?s.color+'60':'var(--border)'}`, borderRadius:'var(--r)', padding:18, position:'relative', overflow:'hidden' }}>
              {s.winner && <div style={{ position:'absolute', top:10, right:12, fontSize:10, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.5px', color:s.color, background:s.color+'20', padding:'2px 8px', borderRadius:20 }}>Recommended</div>}
              <div style={{ position:'absolute', top:0, left:0, right:0, height:3, background:s.winner?s.color:'var(--border)' }} />
              <div style={{ fontSize:11, color:'var(--text3)', textTransform:'uppercase', letterSpacing:'0.5px', marginBottom:4 }}>{s.sub}</div>
              <div style={{ fontFamily:"var(--font-display)", fontSize:20, fontWeight:800, color:s.winner?s.color:'var(--text)', marginBottom:14 }}>{s.label}</div>
              {[
                ['Debt-free in',  fmtMo(s.res.months)],
                ['Total interest', fmtShort(s.res.totalInterest)],
                ['Payoff order',  s.res.payoffOrder.map(p=>p.name).join(' → ')],
              ].map(([lbl, val], j) => (
                <div key={j} style={{ display:'flex', justifyContent:'space-between', padding:'7px 0', borderBottom:'1px solid var(--border-light)' }}>
                  <span style={{ fontSize:'11.5px', color:'var(--text2)' }}>{lbl}</span>
                  <span style={{ fontFamily:"var(--font-mono)", fontSize:j===2?11:13, color:'var(--text)', textAlign:'right', maxWidth:200 }}>{val}</span>
                </div>
              ))}
            </div>
          ))}
        </div>

        {/* When each debt clears — timeline */}
        <div className="card" style={{ marginBottom:18 }}>
          <div className="card-title">
            <span>▲ When Each Debt Clears</span>
            <div style={{ display:'flex', gap:14, fontSize:'11.5px', color:'var(--text2)' }}>
              <span><span style={{ display:'inline-block', width:10, height:10, borderRadius:2, background:'var(--navy)', opacity:0.6, verticalAlign:'middle', marginRight:4 }}/>Avalanche</span>
              <span><span style={{ display:'inline-block', width:10, height:10, borderRadius:2, background:'var(--gold)', opacity:0.6, verticalAlign:'middle', marginRight:4 }}/>Snowball</span>
            </div>
          </div>
          {valid.map((d, i) => {
            const color  = PALETTE[i % PALETTE.length];
            const avD    = av.payoffOrder.find(p => p.idx===i);
            const sbD    = sb.payoffOrder.find(p => p.idx===i);
            const avM    = avD ? avD.month : av.months;
            const sbM    = sbD ? sbD.month : sb.months;
            const maxMo  = Math.max(av.months, sb.months, 1);
            const avPct  = (avM/maxMo*100).toFixed(1);
            const sbPct  = (sbM/maxMo*100).toFixed(1);
            return (
              <div key={i} style={{ marginBottom:14 }}>
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:4 }}>
                  <span style={{ display:'flex', alignItems:'center', gap:7, fontSize:12.5, color:'var(--text)' }}>
                    <span style={{ width:9, height:9, borderRadius:2, background:color, display:'inline-block', flexShrink:0 }} />{d.name}
                  </span>
                  <span style={{ fontSize:11, color:'var(--text2)' }}>
                    <span style={{ color:'var(--navy)', marginRight:10 }}>▲ {fmtMo(avM)}</span>
                    <span style={{ color:'var(--gold)' }}>● {fmtMo(sbM)}</span>
                  </span>
                </div>
                <div style={{ background:'var(--border)', borderRadius:3, height:6, overflow:'hidden', marginBottom:2 }}>
                  <div style={{ height:6, borderRadius:3, background:'var(--navy)', width:avPct+'%', opacity:0.7, transition:'width .4s' }} />
                </div>
                <div style={{ background:'var(--border)', borderRadius:3, height:6, overflow:'hidden' }}>
                  <div style={{ height:6, borderRadius:3, background:'var(--gold)', width:sbPct+'%', opacity:0.65, transition:'width .4s' }} />
                </div>
              </div>
            );
          })}
        </div>

        {/* Chart */}
        <div className="card" style={{ marginBottom:18 }}>
          <div className="card-title"><span>◆ Total Debt Remaining Over Time</span></div>
          <div style={{ display:'flex', gap:16, marginBottom:12, fontSize:'11.5px', color:'var(--text2)' }}>
            <span><span style={{ display:'inline-block', width:10, height:10, borderRadius:2, background:'var(--navy)', marginRight:4, verticalAlign:'middle' }}/>Avalanche</span>
            <span><span style={{ display:'inline-block', width:10, height:10, borderRadius:2, background:'var(--gold)', marginRight:4, verticalAlign:'middle' }}/>Snowball</span>
          </div>
          <div style={{ height:220, width:'100%', overflow:'hidden' }}>
            <Line data={balChartData} options={chartOpts(isDark)} />
          </div>
        </div>

        {/* Full Payment Schedule — collapsible with tabs */}
        <div className="card" style={{ marginBottom:18 }}>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', cursor:'pointer' }} onClick={() => setSchedOpen(!schedOpen)}>
            <div className="card-title" style={{ margin:0 }}>◈ Full Payment Schedule</div>
            <span style={{ fontFamily:"var(--font-body)", fontSize:12, color:'var(--text3)', userSelect:'none' }}>{schedOpen?'Hide ▲':'Show ▼'}</span>
          </div>
          {schedOpen && (
            <div style={{ marginTop:14 }}>
              <div style={{ display:'flex', gap:6, marginBottom:14 }}>
                {[['avalanche','Avalanche'],['snowball','Snowball']].map(([id,lbl]) => (
                  <button key={id} onClick={() => setSchedTab(id)}
                    style={{ fontFamily:"var(--font-body)", fontSize:11, fontWeight:500, padding:'4px 14px', borderRadius:20,
                      border:`1px solid ${schedTab===id?'var(--navy-border)':'var(--border)'}`,
                      background:schedTab===id?'var(--navy-light)':'var(--surface2)',
                      color:schedTab===id?'var(--navy)':'var(--text2)', cursor:'pointer' }}>
                    {lbl}
                  </button>
                ))}
              </div>
              <div style={{ overflowX:'auto' }}>
                <table className="proj-table">
                  <thead>
                    <tr>
                      <th style={{ textAlign:'left' }}>Month</th>
                      <th>Interest</th>
                      <th>Principal</th>
                      {valid.map((d,i) => <th key={i}>{d.name}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {schedRows.map((row, ri) => {
                      const cleared = schedRes.payoffOrder.filter(p => p.month===row.month);
                      return (
                        <tr key={ri}>
                          <td>
                            Mo {row.month}
                            {cleared.length > 0 && <span style={{ color:'var(--green)', fontSize:10, marginLeft:6 }}>✓ {cleared.map(p=>p.name).join(', ')}</span>}
                          </td>
                          <td style={{ color:'var(--red)' }}>{fmtFull(row.interest)}</td>
                          <td style={{ color:'var(--green)' }}>{fmtFull(row.principal)}</td>
                          {valid.map((_,di) => {
                            const b = row.balances[di] || 0;
                            return <td key={di} style={{ color:b<=0?'var(--green)':undefined }}>{b<=0?'✓':fmtFull(b)}</td>;
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* The Honest Read — insights */}
        {insights.length > 0 && (
          <div style={{ marginBottom:18 }}>
            <div className="section-label">The Honest Read</div>
            {insights.map((ins, i) => (
              <div key={i} className={`insight ${ins.cls}`} style={{ marginBottom:10 }}>
                <span className="insight-icon">{ins.icon}</span>
                <div className="insight-body" dangerouslySetInnerHTML={{ __html: ins.body }} />
              </div>
            ))}
          </div>
        )}
      </>)}
    </div>
  );
}
