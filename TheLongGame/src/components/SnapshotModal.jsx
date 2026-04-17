import React, { useState, useRef } from 'react';
import { useApp } from '../hooks/useAppState';
import { fmtShort, sipFV, stepUpSipFV, lsGet } from '../utils/finance';

// ── Mini helpers ──────────────────────────────────────────────────────────
function Stat({ label, value, color }) {
  return (
    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'baseline', padding:'5px 0' }}>
      <span style={{ fontSize:11.5, color:'var(--text3)' }}>{label}</span>
      <span style={{ fontFamily:"var(--font-mono)", fontSize:13, fontWeight:500, color: color || 'var(--text)' }}>{value}</span>
    </div>
  );
}

function Divider() {
  return <div style={{ height:'0.5px', background:'var(--border-light)', margin:'12px 0' }} />;
}

function CardShell({ accent, title, children, date }) {
  return (
    <div style={{ fontFamily:"var(--font-body)", background:'var(--surface)', width:400, borderRadius:16, overflow:'hidden', boxShadow:'0 4px 24px rgba(0,0,0,0.12)', display:'flex', flexDirection:'column', flexShrink:0 }}>
      <div style={{ height:5, background:accent }} />
      <div style={{ padding:'22px 22px 16px', flex:1 }}>{children}</div>
      <div style={{ borderTop:'0.5px solid var(--border-light)', padding:'10px 22px', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
        <span style={{ fontSize:9.5, color:'var(--text3)', letterSpacing:'0.3px' }}>{date} · FY 2025–26</span>
        <span style={{ fontSize:9.5, color:'var(--text3)', letterSpacing:'0.3px' }}>The Long Game ∞</span>
      </div>
    </div>
  );
}

function Hero({ value, color, sub }) {
  return (
    <div style={{ marginBottom:14 }}>
      <div style={{ fontFamily:"var(--font-mono)", fontSize:34, fontWeight:500, color: color||'var(--navy)', lineHeight:1, margin:'4px 0 3px' }}>{value}</div>
      <div style={{ fontSize:11, color:'var(--text3)' }}>{sub}</div>
    </div>
  );
}

function Tag({ text, bg, color }) {
  return (
    <div style={{ display:'inline-block', fontSize:9.5, fontWeight:500, textTransform:'uppercase', letterSpacing:'0.5px', padding:'4px 10px', borderRadius:5, background:bg, color, marginBottom:14 }}>
      {text}
    </div>
  );
}

function AllocBar({ label, pct, color }) {
  return (
    <div style={{ marginBottom:10 }}>
      <div style={{ display:'flex', justifyContent:'space-between', fontSize:10.5, color:'var(--text2)', marginBottom:4 }}>
        <span>{label}</span>
        <span style={{ fontFamily:"var(--font-mono)" }}>{pct}%</span>
      </div>
      <div style={{ background:'var(--border-light)', borderRadius:2, height:4 }}>
        <div style={{ width:pct+'%', height:4, borderRadius:2, background:color }} />
      </div>
    </div>
  );
}

// ── Card builders ──────────────────────────────────────────────────────────

function CardPortfolio({ allocs, date }) {
  const mf       = lsGet('tlg_mf_v2', {});
  const sip      = mf.sip      || 100000;
  const cagr     = (mf.cagr    || 12) / 100;
  const yrs      = mf.horizon  || 12;
  const stepUpOn = mf.stepUpOn !== false;
  const stepUp   = (mf.stepUp  || 10) / 100;
  const corpus   = stepUpOn ? stepUpSipFV(sip, stepUp, cagr, yrs) : sipFV(sip, cagr, yrs);
  let invested   = 0;
  if (stepUpOn) { let s = sip; for (let y=0;y<yrs;y++){invested+=s*12;s*=(1+stepUp);} } else { invested = sip*12*yrs; }
  const mult     = corpus / invested;
  const realC    = corpus / Math.pow(1.06, yrs);

  const groups = [
    { label:'Equity',        color:'var(--navy)' },
    { label:'Precious Metals', color:'var(--gold)' },
    { label:'Debt / Quasi-Debt', color:'var(--green)' },
  ];

  return (
    <CardShell accent="var(--navy)" date={date}>
      <div style={{ fontSize:11, fontWeight:500, textTransform:'uppercase', letterSpacing:'0.8px', color:'var(--text3)', marginBottom:5 }}>Here's where you land</div>
      <Hero value={fmtShort(corpus)} color="var(--navy)" sub={`projected corpus · ${yrs} years`} />
      <Tag text={`${fmtShort(sip)} / month · ${(cagr*100).toFixed(1)}% CAGR`} bg="var(--navy-light)" color="var(--navy)" />

      {groups.map(g => {
        const pct = allocs.filter(f => f.group === g.label).reduce((s,f) => s+f.pct, 0);
        return <AllocBar key={g.label} label={g.label} pct={pct} color={g.color} />;
      })}

      <Divider />
      <Stat label="Total invested"        value={fmtShort(invested)} />
      <Stat label="Wealth multiple"       value={mult.toFixed(2)+'×'}       color="var(--gold)" />
      <Stat label="Nominal CAGR"          value={(cagr*100).toFixed(1)+'%'} color="var(--green)" />
      <Stat label="Real corpus (6% infl)" value={fmtShort(realC)}           color="var(--text3)" />
    </CardShell>
  );
}

function CardNPS({ date }) {
  const nps     = lsGet('tlg_nps_v2', {});
  const age     = nps.age    || 30;
  const retire  = nps.retire || 60;
  const yrs     = Math.max(1, retire - age);
  const contrib = nps.contrib || 50000;
  const empOn   = nps.employer || false;
  const empPct  = nps.empPct || 10;
  const basic   = nps.basic  || 50000;
  const ret     = (nps.ret   || 10) / 100;
  const empAmt  = empOn ? Math.round(basic * empPct / 100) : 0;
  const total   = contrib + empAmt;
  const r       = ret / 12;
  const n       = yrs * 12;
  const corpus  = total > 0 && r > 0 ? total*((Math.pow(1+r,n)-1)/r)*(1+r) : total*n;
  const lump    = corpus > 1200000 ? corpus*0.60 : corpus <= 800000 ? corpus : Math.min(600000, corpus);
  const annuity = corpus > 1200000 ? corpus*0.20 : corpus > 800000 ? corpus-lump : 0;
  const pension = annuity > 0 ? Math.round(annuity * (nps.annRate||6) / 100 / 12) : 0;
  const taxSave = Math.round(Math.min(basic*(nps.newRegime?0.14:0.10)*12, 500000) * 0.30);

  return (
    <CardShell accent="var(--green)" date={date}>
      <div style={{ fontSize:11, fontWeight:500, textTransform:'uppercase', letterSpacing:'0.8px', color:'var(--text3)', marginBottom:5 }}>Life after the last salary</div>
      <Hero value={fmtShort(corpus)} color="var(--green)" sub={`NPS corpus at age ${retire} · ${yrs} yrs`} />
      <Tag text="80CCD(2) · Employer contribution" bg="var(--green-dim)" color="var(--green)" />

      {corpus > 1200000 && (
        <>
          <AllocBar label="Tax-free lump (60%)"      pct={60} color="var(--green)" />
          <AllocBar label="Taxable lump (20%)"       pct={20} color="var(--red)" />
          <AllocBar label="Annuity — lifelong pension" pct={20} color="var(--gold)" />
        </>
      )}

      <Divider />
      <Stat label="Tax-free lump sum"         value={fmtShort(lump)}         color="var(--green)" />
      <Stat label="Monthly pension (lifelong)" value={pension>0?fmtShort(pension)+'/mo':'—'} color="var(--gold)" />
      <Stat label="Your NPS contribution"      value={fmtShort(contrib)+'/mo'} />
      <Stat label="Annual tax saving 80CCD"    value={fmtShort(taxSave)+'/yr'} color="var(--green)" />
      <Stat label="Career tax saved"           value={fmtShort(taxSave*yrs)}   color="var(--green)" />
    </CardShell>
  );
}

function CardFIRE({ date }) {
  const f       = lsGet('tlg_fire_age', 30);
  const age     = lsGet('tlg_fire_age', 30);
  const exp     = lsGet('tlg_fire_exp', 60000);
  const corpus  = lsGet('tlg_fire_corpus', 1000000);
  const sip     = lsGet('tlg_fire_sip',    50000);
  const ret     = 12;
  const swr     = 3.5;
  const annExp  = exp * 12;
  const target  = annExp / (swr/100);

  function monthsToFIRE(c, s, r, t) {
    if (c >= t) return 0;
    const mr = r/12/100; let bal = c;
    for (let m=1;m<=1200;m++) { bal = bal*(1+mr)+s; if(bal>=t) return m; }
    return null;
  }
  const months  = monthsToFIRE(corpus, sip, ret, target);
  const fireAge = months !== null ? age + Math.floor(months/12) : null;
  const fireYr  = fireAge !== null ? new Date().getFullYear()+(fireAge-age) : null;
  const leanT   = annExp*0.7/(swr/100);
  const fatT    = annExp*1.5/(swr/100);
  const mLean   = monthsToFIRE(corpus, sip, ret, leanT);
  const mFat    = monthsToFIRE(corpus, sip, ret, fatT);

  return (
    <CardShell accent="var(--gold)" date={date}>
      <div style={{ fontSize:11, fontWeight:500, textTransform:'uppercase', letterSpacing:'0.8px', color:'var(--text3)', marginBottom:5 }}>Financial Independence</div>
      {fireAge ? (
        <>
          <div style={{ fontFamily:"var(--font-mono)", fontSize:52, fontWeight:700, color:'var(--gold)', lineHeight:1, margin:'4px 0 3px' }}>{fireAge}</div>
          <div style={{ fontSize:11, color:'var(--text3)', marginBottom:14 }}>FIRE age · {fireYr} · in {Math.floor((months||0)/12)}yr {(months||0)%12}mo</div>
        </>
      ) : (
        <Hero value=">40yr" color="var(--gold)" sub="FIRE not reached at current SIP/return" />
      )}
      <Tag text={`${swr}% SWR · ${fmtShort(target)} target`} bg="var(--gold-dim)" color="var(--gold)" />

      <Divider />
      <Stat label="Monthly expenses"  value={fmtShort(exp)+'/mo'} />
      <Stat label="FIRE target"       value={fmtShort(target)} color="var(--gold)" />
      <Stat label="Current corpus"    value={fmtShort(corpus)} />
      <Stat label="Monthly SIP"       value={fmtShort(sip)+'/mo'} />
      <Divider />
      <Stat label="Lean FIRE (70%)"    value={mLean!==null?`Age ${age+Math.floor(mLean/12)}`:'>40yr'} />
      <Stat label="Regular FIRE"       value={fireAge?`Age ${fireAge}`:'>40yr'} color="var(--gold)" />
      <Stat label="Fat FIRE (150%)"    value={mFat!==null?`Age ${age+Math.floor(mFat/12)}`:'>40yr'} />
    </CardShell>
  );
}

function CardGoal({ date }) {
  const g      = lsGet('tlg_goal_v2', {});
  const target = g.target  || 5000000;
  const years  = g.years   || 15;
  const cagr   = (g.cagr   || 12) / 100;
  const inflAdj = g.inflAdj !== false;
  const inflated = inflAdj ? target * Math.pow(1+(g.inflRate||6)/100, years) : target;
  const r = cagr/12, n=years*12;
  const reqSIP = r > 0 ? inflated / (((Math.pow(1+r,n)-1)/r)*(1+r)) : inflated/(n);

  return (
    <CardShell accent="var(--indigo)" date={date}>
      <div style={{ fontSize:11, fontWeight:500, textTransform:'uppercase', letterSpacing:'0.8px', color:'var(--text3)', marginBottom:5 }}>Goal-based planning</div>
      <Hero value={fmtShort(inflated)} color="var(--indigo)" sub={`inflation-adjusted target · ${years} years`} />
      <Tag text={`${(cagr*100).toFixed(1)}% CAGR · ${years}yr horizon`} bg="var(--indigo-dim)" color="var(--indigo)" />
      <Divider />
      <Stat label="Goal target (nominal)"   value={fmtShort(target)} />
      <Stat label="Inflation-adjusted"      value={fmtShort(inflated)} color="var(--indigo)" />
      <Stat label="Required SIP"            value={fmtShort(reqSIP)+'/mo'} color="var(--indigo)" />
      <Stat label="Total to invest"         value={fmtShort(reqSIP*12*years)} />
      <Stat label="Corpus at maturity"      value={fmtShort(sipFV(reqSIP,cagr,years))} />
    </CardShell>
  );
}

function CardDebt({ date }) {
  const debts  = lsGet('tlg_dsb_debts', []);
  const total  = debts.reduce((s,d)=>s+(d.balance||0), 0);
  const minSum = debts.reduce((s,d)=>s+(d.min||0), 0);

  // Simple avalanche payoff estimate
  function simPayoff(extra) {
    if (!debts.length||total<=0) return { months:0, totalInt:0 };
    let state = debts.map(d=>({...d,monthlyRate:(d.rate||10)/100/12}));
    let totalInt=0,month=0;
    while(month<480){
      month++;
      const active=state.filter(d=>d.balance>0.01);
      if(!active.length)break;
      active.sort((a,b)=>b.monthlyRate-a.monthlyRate);
      let pool=extra;
      active.forEach(d=>{const i=d.balance*d.monthlyRate;d.balance+=i;totalInt+=i;});
      active.forEach(d=>{const p=Math.min(d.balance,d.min||0);d.balance-=p;});
      for(let i=0;i<active.length&&pool>0.01;i++){const t=active[i];if(t.balance<=0.01)continue;const p=Math.min(t.balance,pool);t.balance-=p;pool-=p;}
    }
    return { months:month, totalInt:Math.round(totalInt) };
  }
  const { months, totalInt } = simPayoff(5000);
  const avgRate = total>0 ? debts.reduce((s,d)=>s+(d.rate||0)*(d.balance||0),0)/total : 0;

  if (!debts.length||total<=0) return (
    <CardShell accent="var(--red)" date={date}>
      <div style={{ fontSize:11,fontWeight:500,textTransform:'uppercase',letterSpacing:'0.8px',color:'var(--text3)',marginBottom:5 }}>Debt strategies</div>
      <div style={{ fontSize:14,color:'var(--text3)',padding:'20px 0' }}>No debts entered yet.</div>
    </CardShell>
  );

  return (
    <CardShell accent="var(--red)" date={date}>
      <div style={{ fontSize:11, fontWeight:500, textTransform:'uppercase', letterSpacing:'0.8px', color:'var(--text3)', marginBottom:5 }}>Debt strategy — Avalanche</div>
      <Hero value={fmtShort(total)} color="var(--red)" sub={`total outstanding · ${debts.length} account${debts.length===1?'':'s'}`} />
      <Tag text={`avg ${avgRate.toFixed(1)}% rate · avalanche method`} bg="var(--red-dim)" color="var(--red)" />
      <Divider />
      {debts.slice(0,4).map((d,i)=>(
        <Stat key={i} label={d.name} value={fmtShort(d.balance||0)+` @ ${d.rate||0}%`} />
      ))}
      <Divider />
      <Stat label="Min monthly payments" value={fmtShort(minSum)+'/mo'} />
      <Stat label="Debt-free in"         value={months?`${Math.floor(months/12)}yr ${months%12}mo`:'—'} color="var(--red)" />
      <Stat label="Total interest"       value={fmtShort(totalInt)} color="var(--red)" />
    </CardShell>
  );
}

// ── Main modal component ───────────────────────────────────────────────────
const SHEETS = [
  { id:'portfolio', label:'Portfolio',  icon:'◈' },
  { id:'nps',       label:'NPS',        icon:'◉' },
  { id:'fire',      label:'FIRE',       icon:'∞' },
  { id:'goal',      label:'Goal',       icon:'◆' },
  { id:'debt',      label:'Debt',       icon:'▼' },
];

export default function SnapshotModal({ onClose }) {
  const { allocs } = useApp();
  const [active, setActive] = useState('portfolio');
  const [copied, setCopied] = useState(false);
  const cardRef = useRef(null);
  const today   = new Date().toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'});

  async function downloadPNG() {
    if (!cardRef.current) return;
    try {
      const { default: html2canvas } = await import('html2canvas');
      const canvas = await html2canvas(cardRef.current, { scale:2, backgroundColor:null, useCORS:true });
      const link   = document.createElement('a');
      link.download = `TheLongGame-${active}.png`;
      link.href = canvas.toDataURL();
      link.click();
    } catch {
      alert('PNG download requires html2canvas — run: npm install html2canvas');
    }
  }

  const renderCard = () => {
    switch (active) {
      case 'portfolio': return <CardPortfolio allocs={allocs} date={today} />;
      case 'nps':       return <CardNPS  date={today} />;
      case 'fire':      return <CardFIRE date={today} />;
      case 'goal':      return <CardGoal date={today} />;
      case 'debt':      return <CardDebt date={today} />;
      default:          return <CardPortfolio allocs={allocs} date={today} />;
    }
  };

  return (
    <div className="modal-backdrop" onClick={e=>{ if(e.target===e.currentTarget) onClose(); }}>
      <div className="modal-box" style={{ maxWidth:560 }}>
        {/* Header */}
        <div style={{ padding:'20px 24px 0', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
          <div>
            <div style={{ fontFamily:"var(--font-display)", fontSize:16, fontWeight:800 }}>Show Me The Money ✦</div>
            <div style={{ fontSize:11, color:'var(--text3)', marginTop:2 }}>Shareable snapshot cards for each planner</div>
          </div>
          <button onClick={onClose} style={{ background:'none', border:'none', fontSize:20, cursor:'pointer', color:'var(--text3)', lineHeight:1, padding:'0 4px' }}>×</button>
        </div>

        {/* Sheet selector */}
        <div style={{ padding:'14px 24px 0', display:'flex', gap:6, flexWrap:'wrap' }}>
          {SHEETS.map(s => (
            <button key={s.id} onClick={()=>setActive(s.id)}
              style={{ fontFamily:"var(--font-body)", fontSize:13, fontWeight:500, padding:'6px 14px', borderRadius:20, border:`1px solid ${active===s.id?'var(--navy-border)':'var(--border)'}`, background:active===s.id?'var(--navy-light)':'var(--surface2)', color:active===s.id?'var(--navy)':'var(--text2)', cursor:'pointer', transition:'all .15s', display:'flex', alignItems:'center', gap:5 }}>
              <span style={{ fontSize:11 }}>{s.icon}</span>{s.label}
            </button>
          ))}
        </div>

        {/* Card preview */}
        <div style={{ padding:'16px 24px', overflowX:'auto' }}>
          <div ref={cardRef} style={{ display:'inline-block' }}>
            {renderCard()}
          </div>
        </div>

        {/* Actions */}
        <div style={{ padding:'0 24px 20px', display:'flex', gap:10 }}>
          <button onClick={downloadPNG}
            style={{ flex:1, fontFamily:"var(--font-body)", fontSize:13, fontWeight:600, padding:'10px 20px', borderRadius:9, border:'none', background:'var(--navy)', color:'var(--navy-text)', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:7 }}>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M7 1v8M7 9l-3-3M7 9l3-3M1 11v1a1 1 0 001 1h10a1 1 0 001-1v-1" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/></svg>
            Download PNG
          </button>
        </div>
      </div>
    </div>
  );
}
