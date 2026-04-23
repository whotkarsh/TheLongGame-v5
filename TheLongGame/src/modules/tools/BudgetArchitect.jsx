import React, { useState, useEffect } from 'react';
import ResetButton from '../../components/ResetButton';
import ModulePDFExport from '../../components/ModulePDFExport';
import { Doughnut } from 'react-chartjs-2';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import ConceptCard from '../../components/ConceptCard';
import AnimatedNumber from '../../components/AnimatedNumber';
import { fmtShort, sipFV, lsGet, lsSet } from '../../utils/finance';
import { useApp } from '../../hooks/useAppState';
import { cssVar } from '../../utils/chartHelpers';

ChartJS.register(ArcElement, Tooltip, Legend);

const SB_PALETTE = ['#1B3A6B','#B8860B','#2A8C7A','#6B48A0','#C0392B','#2E86AB','#A23B72','#E67F22'];

const FRAMEWORKS = {
  '503020': {
    name:'50/30/20', icon:'◈', sub:'Balanced Life',
    mini:[[50,'var(--navy)'],[30,'var(--gold)'],[20,'var(--green)']],
    strip:'<strong>50/30/20 — The Balanced Life.</strong> Popularised by Senator Elizabeth Warren. Half covers necessities, 30% funds your lifestyle, and 20% builds your future. The universal starting point.',
    buckets:[
      { id:'needs', emoji:'◈', name:'Needs',               pct:50, color:'var(--navy)',  bg:'var(--navy-dim)',  pills:['Rent / Home Loan EMI','Groceries','Transport','Utilities','Insurance'],   insight:"Your Needs envelope covers non-negotiables. If this exceeds 50%, rent is usually the culprit — that's the first lever to examine." },
      { id:'wants', emoji:'◆', name:'Wants',               pct:30, color:'var(--gold)',  bg:'var(--gold-dim)',  pills:['Dining Out','Entertainment','Shopping','Travel','Hobbies'],              insight:'Wants are discretionary — things that make life enjoyable, not just liveable. The 30% ceiling is guilt-free permission to spend within it.' },
      { id:'save',  emoji:'▲', name:'Savings',             pct:20, color:'var(--green)', bg:'var(--green-dim)', pills:['SIP / Investments','Emergency Fund Top-up'],                           insight:'Set aside 20% before spending. Automate it on salary day so the decision is never in doubt.' },
    ],
  },
  '702010': {
    name:'70/20/10', icon:'◉', sub:'Wealth Builder',
    mini:[[70,'var(--navy)'],[20,'var(--gold)'],[10,'var(--green)']],
    strip:'<strong>70/20/10 — The Wealth Builder.</strong> Keep your entire lifestyle within 70%, build a savings fortress at 20%, and deploy 10% as your growth engine. Intense but transformative.',
    buckets:[
      { id:'exp',  emoji:'◈', name:'All Expenses',  pct:70, color:'var(--navy)',  bg:'var(--navy-dim)',  pills:['All Needs','All Wants','Bills','Insurance','Loan EMIs'], insight:"The 70% bucket merges Needs and Wants into one tight envelope. This forces honest prioritisation: what genuinely stays, what quietly disappears." },
      { id:'save', emoji:'◉', name:'Savings',       pct:20, color:'var(--gold)',  bg:'var(--gold-dim)',  pills:['SIP','Emergency Fund'],                                  insight:'A 20% savings rate is the bedrock. Automate this on salary-credit day before you see the money.' },
      { id:'inv',  emoji:'▲', name:'Wealth Engine', pct:10, color:'var(--green)', bg:'var(--green-dim)', pills:['Direct Equities','ELSS','REITs / InvITs','Smallcase'],   insight:'This 10% is your growth accelerator — higher-risk, higher-reward assets outside mainstream savings.' },
    ],
  },
  '302050': {
    name:'30/20/50', icon:'∞', sub:'FIRE Mode',
    mini:[[30,'var(--navy)'],[20,'var(--gold)'],[50,'var(--green)']],
    strip:'<strong>30/20/50 — FIRE Mode.</strong> Compress expenses to the bone, keep 20% for lifestyle maintenance, and funnel a full 50% into your investment engine. For those who want to buy back time.',
    buckets:[
      { id:'needs', emoji:'◈', name:'Lean Expenses', pct:30, color:'var(--navy)',  bg:'var(--navy-dim)',  pills:['Rent','Food','Utilities','Transport','Insurance'], insight:'30% is tight. That means optimised rent (shared, remote, smaller), home cooking, and no lifestyle debt.' },
      { id:'wants', emoji:'◆', name:'Maintenance',   pct:20, color:'var(--gold)',  bg:'var(--gold-dim)',  pills:['Selective Dining','Travel','Subscriptions'],      insight:'20% for selective enjoyment. FIRE is not deprivation — it is intentional spending aligned with your values.' },
      { id:'save',  emoji:'▲', name:'FIRE Engine',   pct:50, color:'var(--green)', bg:'var(--green-dim)', pills:['Equity SIP','Index Funds','NPS'],                  insight:"Fifty percent savings rate compresses your working years dramatically. At 50%, you work for freedom, not survival." },
    ],
  },
};

const DEFAULT_SB = [
  { name:'Essentials',  pct:40, color:SB_PALETTE[0] },
  { name:'Lifestyle',   pct:25, color:SB_PALETTE[1] },
  { name:'Savings',     pct:20, color:SB_PALETTE[2] },
  { name:'Investments', pct:10, color:SB_PALETTE[3] },
  { name:'Emergency',   pct:5,  color:SB_PALETTE[4] },
];

const QF = [30000,50000,75000,100000,150000,200000,300000,500000];

export default function BudgetArchitect() {
  const [resetKey, setResetKey] = React.useState(0);
  const { theme } = useApp();
  const [income,  setIncome]  = useState(lsGet('tlg_budget_income', 100000));
  const [rawIncome, setRawIncome] = useState(String(lsGet('tlg_budget_income', 100000)));
  const [fwKey,   setFwKey]   = useState(lsGet('tlg_budget_fw', '503020'));
  const [sbCats,  setSbCats]  = useState(lsGet('tlg_budget_sb', DEFAULT_SB));

  useEffect(() => { setRawIncome(String(income)); }, [income]);
  useEffect(() => { setIncome(lsGet('tlg_budget_income', 100000)); setFwKey(lsGet('tlg_budget_fw', '503020')); setSbCats(lsGet('tlg_budget_sb', DEFAULT_SB)); }, [resetKey]);

  const isSandbox = fwKey === 'sandbox';
  const fw        = !isSandbox ? FRAMEWORKS[fwKey] : null;

  // Save
  const saveIncome = (v) => { setIncome(v); lsSet('tlg_budget_income', v); };
  const saveFw     = (k) => { setFwKey(k);  lsSet('tlg_budget_fw',  k);   };
  const saveSb     = (cats) => { setSbCats(cats); lsSet('tlg_budget_sb', cats); };

  // ── Sandbox ops ──────────────────────────────────────────────────────────
  const sbAdd = () => {
    const used   = sbCats.map(c => c.color);
    const color  = SB_PALETTE.find(c => !used.includes(c)) || SB_PALETTE[sbCats.length % SB_PALETTE.length];
    saveSb([...sbCats, { name:'New Category', pct:0, color }]);
  };
  const sbDel    = (i) => saveSb(sbCats.filter((_, j) => j !== i));
  const sbRename = (i, v) => { const n = [...sbCats]; n[i] = { ...n[i], name:v }; saveSb(n); };
  const sbSetPct = (i, v) => { const n = [...sbCats]; n[i] = { ...n[i], pct: parseFloat(v)||0 }; saveSb(n); };

  const sbTotal  = sbCats.reduce((s, c) => s + (parseFloat(c.pct)||0), 0);
  const sbOk     = Math.abs(sbTotal - 100) < 0.1;

  // ── Chart data ────────────────────────────────────────────────────────────
  const displayCats = isSandbox
    ? sbCats.filter(c => c.pct > 0)
    : fw.buckets;

  const resolveColor = (c) => { const m = c.match(/^var\((--[^)]+)\)$/); return m ? cssVar(m[1]) : c; };
  const donutData = {
    labels: displayCats.map(c => c.name),
    datasets: [{
      data: displayCats.map(c => c.pct),
      backgroundColor: displayCats.map(c => resolveColor(c.color)),
      borderWidth: 4,
      borderColor: cssVar('--surface'),
      hoverBorderWidth: 5,
    }],
  };

  const [period, setPeriod] = useState('monthly'); // 'monthly' | 'annual'

  const monthlyIncome = period === 'annual' ? income / 12 : income;
  const annualIncome  = period === 'annual' ? income : income * 12;
  const dailyRate     = monthlyIncome / 30.44;

  const savBucket = isSandbox
    ? sbCats.slice().sort((a,b) => {
        const s = n => (n.toLowerCase().includes('sav')||n.toLowerCase().includes('inv')||n.toLowerCase().includes('emerg'))?1:0;
        return s(b.name)-s(a.name)||b.pct-a.pct;
      })[0]
    : fw.buckets.find(b => b.id === 'save') || fw.buckets[fw.buckets.length-1];

  const savAmt   = savBucket ? Math.round(monthlyIncome * savBucket.pct / 100) : 0;
  const fv20     = sipFV(savAmt, 0.12, 20);
  const daily    = dailyRate;

  const ALL_FW_KEYS = ['503020','702010','302050','sandbox'];

  return (
    <div key={resetKey}>
      <ConceptCard
        title="Budgeting is just deciding what your money does before it decides for you."
        rules={[
          '<strong>The 50/30/20 rule</strong> — split take-home into <em>50%</em> needs (rent, food, EMIs), <em>30%</em> wants (lifestyle, eating out), and <em>20%</em> savings. It\'s a starting point, not a law.',
          '<strong>The 70/20/10 rule</strong> — more aggressive: <em>70%</em> living expenses, <em>20%</em> savings, <em>10%</em> debt or giving. Better if you\'re in your early earning years.',
          '<strong>Sandbox mode</strong> — ignore the frameworks entirely. Define your own categories and percentages. Useful when your life doesn\'t fit a textbook split.',
          '<strong>Use gross or net?</strong> Always use your <em>take-home</em> (post-tax, post-PF, post-NPS) number. The framework ratios are designed for what actually lands in your account.',
        ]}
        footer="Enter your monthly take-home, pick a framework, and see where you stand. The sandbox lets you redesign your budget from scratch."
      />
      <div style={{ display:'flex', justifyContent:'flex-end', gap:8, marginBottom:8 }}>
        <ModulePDFExport
          moduleName="BudgetArchitect"
          accentColor="var(--navy)"
          heroValue={fmtShort(income)}
          heroLabel="Monthly Income"
          inputs={[
            { label: 'Framework', value: fw ? fw.name : 'Sandbox' },
            isSandbox ? { label: 'Categories', value: sbCats.length } : { label: 'Needs %', value: fw?.buckets[0]?.pct + '%' },
          ]}
          results={[
            fw ? { label: fw.buckets[0].name || 'Allocation 1', value: fmtShort(income * fw.buckets[0].pct / 100), color: '#1a1714' } : { label: 'Custom Budget', value: 'Configured', color: '#1a1714' },
          ]}
        />
        <ResetButton
          keys={['tlg_budget_income', 'tlg_budget_fw', 'tlg_budget_sb']}
          onReset={() => setResetKey(k => k + 1)}
        />
      </div>

      <div className="share-btn-row">
        <div className="section-label" style={{ marginBottom: 0 }}>Your Take-Home Income</div>
      </div>

      {/* Income */}
      <div style={{ marginBottom:18 }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:6 }}>
          <div style={{ fontSize:11,color:'var(--text3)',fontWeight:500,textTransform:'uppercase',letterSpacing:'0.6px' }}>
            {period === 'monthly' ? 'Monthly' : 'Annual'} Take-Home Income
          </div>
          <div style={{ display:'flex', gap:4 }}>
            {['monthly','annual'].map(p => (
              <button key={p} onClick={() => {
                if (p === period) return;
                // convert current value to new period
                const converted = p === 'annual' ? income * 12 : Math.round(income / 12);
                setPeriod(p);
                setRawIncome(String(converted));
                saveIncome(converted);
              }}
                style={{ fontFamily:"var(--font-body)", fontSize:11, fontWeight:500, padding:'3px 10px', borderRadius:20,
                  border:`1px solid ${period===p?'var(--navy-border)':'var(--border)'}`,
                  background:period===p?'var(--navy-light)':'var(--surface2)',
                  color:period===p?'var(--navy)':'var(--text2)', cursor:'pointer', textTransform:'capitalize' }}>
                {p}
              </button>
            ))}
          </div>
        </div>
        <div style={{ position:'relative',marginBottom:8 }}>
          <span style={{ position:'absolute',left:14,top:'50%',transform:'translateY(-50%)',fontFamily:"var(--font-mono)",fontSize:18,color:'var(--text3)',pointerEvents:'none',zIndex:1 }}>₹</span>
          <input type="number" value={rawIncome}
            onChange={e => setRawIncome(e.target.value)}
            onBlur={() => {
              const v = parseFloat(rawIncome);
              const val = isNaN(v) || v < 0 ? income : v;
              setRawIncome(String(val));
              saveIncome(val);
            }}
            onKeyDown={e => { if (e.key === 'Enter') e.target.blur(); }}
            inputMode="decimal"
            style={{ width:'100%',fontFamily:"var(--font-mono)",fontSize:28,fontWeight:700,color:'var(--text)',background:'var(--surface2)',border:'1.5px solid var(--border)',borderRadius:'var(--r)',padding:'10px 14px 10px 44px',outline:'none',MozAppearance:'textfield' }} />
        </div>
        <div style={{ fontSize:11, color:'var(--text3)', marginBottom:10 }}>
          {period === 'monthly' ? 'Monthly take-home after tax. The exact figure that lands in your account.' : 'Annual take-home after tax, PF, and NPS deductions.'}
        </div>
        <div style={{ display:'flex', gap:10, flexWrap:'wrap', marginBottom:12 }}>
          {QF.map(v => {
            const qv = period === 'annual' ? v * 12 : v;
            return (
              <button key={v} onClick={() => { saveIncome(qv); setRawIncome(String(qv)); }}
                style={{ fontFamily:"var(--font-mono)",fontSize:'10.5px',padding:'4px 10px',borderRadius:20,border:`1px solid ${income===qv?'var(--navy-border)':'var(--border)'}`,background:income===qv?'var(--navy-light)':'var(--surface2)',color:income===qv?'var(--navy)':'var(--text2)',cursor:'pointer',transition:'all .15s' }}>
                {fmtShort(v)}
              </button>
            );
          })}
        </div>
        {/* Derived metrics strip */}
        <div style={{ display:'flex', gap:10, flexWrap:'wrap' }}>
          <div className="metric" style={{ flex:1, minWidth:120 }}>
            <div className="lbl">Monthly</div>
            <div className="val"><AnimatedNumber value={monthlyIncome} formatter={v=>fmtShort(v)} /></div>
          </div>
          <div className="metric" style={{ flex:1, minWidth:120 }}>
            <div className="lbl">Annual</div>
            <div className="val"><AnimatedNumber value={annualIncome} formatter={v=>fmtShort(v)} /></div>
          </div>
          <div className="metric accent" style={{ flex:1, minWidth:120 }}>
            <div className="lbl">Daily Rate</div>
            <div className="val"><AnimatedNumber value={dailyRate} formatter={v=>fmtShort(v)} /></div>
            <div className="sub">per calendar day</div>
          </div>
        </div>
      </div>

      <div className="section-label">Choose Your Framework ✦</div>
      <div style={{ display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:8,marginBottom:20 }}>
        {ALL_FW_KEYS.map(k => {
          const info = FRAMEWORKS[k];
          const isActive = fwKey === k;
          const isSb = k === 'sandbox';
          return (
            <button key={k} onClick={()=>saveFw(k)}
              style={{ fontFamily:"var(--font-body)",padding:'12px 10px',borderRadius:'var(--r)',border:`1.5px solid ${isActive?'var(--navy-border)':'var(--border)'}`,background:isActive?'var(--navy-light)':'var(--surface)',cursor:'pointer',transition:'all .2s',textAlign:'center',display:'flex',flexDirection:'column',alignItems:'center',gap:4 }}>
              <span style={{ fontSize:20,lineHeight:1 }}>{isSb?'◎':info.icon}</span>
              <span style={{ fontFamily:"var(--font-mono)",fontSize:13,fontWeight:700,color:isActive?'var(--navy)':'var(--text)',letterSpacing:'-0.3px',lineHeight:1.2 }}>{isSb?'Sandbox':info.name}</span>
              <span style={{ fontSize:9.5,textTransform:'uppercase',letterSpacing:'0.7px',color:isActive?'var(--navy)':'var(--text3)',opacity:isActive?0.65:1 }}>{isSb?'Custom Split':info.sub}</span>
              {/* Mini bar */}
              {!isSb && info.mini && (
                <div style={{ display:'flex',width:'100%',height:5,borderRadius:3,overflow:'hidden',gap:1,marginTop:4 }}>
                  {info.mini.map(([pct,color],i)=>(
                    <div key={i} style={{ height:'100%',borderRadius:1,background:color,width:pct+'%',transition:'width .4s cubic-bezier(.4,0,.2,1)' }} />
                  ))}
                </div>
              )}
              {isSb && (
                <div style={{ display:'flex',width:'100%',height:5,borderRadius:3,overflow:'hidden',gap:1,marginTop:4 }}>
                  {sbCats.filter(c=>c.pct>0).map((c,i)=>(
                    <div key={i} style={{ height:'100%',borderRadius:1,background:c.color,width:c.pct+'%' }} />
                  ))}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Info strip */}
      <div className="info-strip" style={{ marginBottom:18 }} dangerouslySetInnerHTML={{ __html:
        isSandbox
          ? '<strong>Sandbox Mode.</strong> Build your own budget architecture. Name each bucket, set the %, and see exactly what your income looks like under your custom design.'
          : fw.strip
      }} />

      {/* Main 2-col layout */}
      <div className="grid2" style={{ marginBottom:18 }}>
        {/* Donut */}
        <div className="card" style={{ display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center' }}>
          <div className="card-title" style={{ alignSelf:'flex-start' }}>Split Overview</div>
          <div style={{ width:200,height:200 }}>
            <Doughnut data={donutData} options={{ responsive:true,maintainAspectRatio:true,cutout:'68%',plugins:{legend:{display:false},tooltip:{callbacks:{label:ctx=>` ${ctx.label}: ${ctx.raw}% — ${fmtShort(Math.round(monthlyIncome*ctx.raw/100))}/mo`}}} }} />
          </div>
          <div style={{ display:'flex',flexWrap:'wrap',gap:8,marginTop:14,justifyContent:'center' }}>
            {displayCats.map((c,i)=>(
              <span key={i} style={{ display:'flex',alignItems:'center',gap:5,fontSize:'11.5px',color:'var(--text2)' }}>
                <span style={{ width:10,height:10,borderRadius:2,background:c.color,display:'inline-block' }} />
                {c.name}
              </span>
            ))}
          </div>
        </div>

        {/* Bars */}
        <div className="card">
          <div className="card-title">Monthly Breakdown</div>
          {displayCats.map((b,i)=>{
            const amt = Math.round(monthlyIncome * b.pct / 100);
            return(
              <div key={i} style={{ marginBottom:12 }}>
                <div style={{ display:'flex',alignItems:'center',gap:10,marginBottom:4 }}>
                  <div style={{ width:9,height:9,borderRadius:2,background:b.color,flexShrink:0 }} />
                  <span style={{ fontSize:12.5,color:'var(--text)',flex:1 }}>{b.name}</span>
                  <span style={{ fontFamily:"var(--font-mono)",fontSize:11,color:'var(--text3)',minWidth:28 }}>{b.pct}%</span>
                  <span style={{ fontFamily:"var(--font-mono)",fontSize:13,color:'var(--text)',minWidth:76,textAlign:'right' }}>{fmtShort(amt)}</span>
                </div>
                <div style={{ background:'var(--surface2)',borderRadius:3,height:6,overflow:'hidden' }}>
                  <div style={{ height:6,borderRadius:3,background:b.color,width:Math.min(100,b.pct)+'%',opacity:0.75,transition:'width .4s' }} />
                </div>
              </div>
            );
          })}
          <div style={{ display:'flex',justifyContent:'space-between',marginTop:14,paddingTop:12,borderTop:'1px solid var(--border)',fontSize:12,color:'var(--text2)' }}>
            <span>Daily budget</span>
            <span style={{ fontFamily:"var(--font-mono)",fontSize:13,color:'var(--text)' }}>{fmtShort(daily)}/day</span>
          </div>
        </div>
      </div>

      {/* ── Sandbox editor ── */}
      {isSandbox && (
        <div className="card" style={{ marginBottom:18 }}>
          <div className="card-title">
            <span>◎ Design Your Own Split</span>
            <span style={{ fontSize:11,fontFamily:"var(--font-mono)",fontWeight:400,color:sbOk?'var(--green)':'var(--red)' }}>Must total 100%</span>
          </div>

          {sbCats.map((cat,i)=>(
            <div key={i} style={{ marginBottom:14,paddingBottom:14,borderBottom:'1px solid var(--border-light)' }}>
              <div style={{ display:'flex',alignItems:'center',gap:8,marginBottom:5 }}>
                <div style={{ width:10,height:10,borderRadius:3,background:cat.color,flexShrink:0 }} />
                <input type="text" value={cat.name} onChange={e=>sbRename(i,e.target.value)} placeholder="Category name"
                  style={{ fontFamily:"var(--font-body)",fontSize:12.5,color:'var(--text)',background:'transparent',border:'none',borderBottom:'1.5px solid var(--border)',outline:'none',flex:1,paddingBottom:2,transition:'border-color .15s',minWidth:0 }} />
                <input type="number" defaultValue={cat.pct} min={0} max={100} step={1} onBlur={e=>sbSetPct(i,e.target.value)} inputMode="decimal"
                  style={{ fontFamily:"var(--font-mono)",fontSize:13,fontWeight:500,color:'var(--text)',background:'var(--surface2)',border:'1px solid var(--border)',borderRadius:5,padding:'3px 8px',width:54,textAlign:'right',outline:'none',MozAppearance:'textfield',flexShrink:0 }} />
                <span style={{ fontFamily:"var(--font-mono)",fontSize:11,color:'var(--text3)',minWidth:72,textAlign:'right' }}>{fmtShort(Math.round(monthlyIncome*cat.pct/100))}</span>
                {sbCats.length > 2 && (
                  <button onClick={()=>sbDel(i)} style={{ fontSize:13,border:'none',background:'none',color:'var(--text3)',cursor:'pointer',padding:'2px 4px',flexShrink:0,transition:'color .15s' }}>✕</button>
                )}
              </div>
              <div style={{ background:'var(--surface2)',borderRadius:3,height:4,overflow:'hidden' }}>
                <div style={{ height:4,borderRadius:3,background:cat.color,width:Math.min(100,cat.pct)+'%',transition:'width .3s' }} />
              </div>
            </div>
          ))}

          <button onClick={sbAdd}
            style={{ display:'flex',alignItems:'center',justifyContent:'center',gap:6,width:'100%',fontFamily:"var(--font-body)",fontSize:13,fontWeight:500,padding:'8px 14px',borderRadius:'var(--rs)',border:'1.5px dashed var(--border)',background:'transparent',color:'var(--text3)',cursor:'pointer',transition:'all .15s',minHeight:36,marginTop:4 }}>
            ＋ Add Category
          </button>

          <div style={{ display:'flex',justifyContent:'space-between',alignItems:'center',marginTop:14,paddingTop:12,borderTop:'2px solid var(--border)' }}>
            <span style={{ fontSize:13,color:'var(--text2)',fontWeight:500 }}>Total Allocated</span>
            <span style={{ fontFamily:"var(--font-mono)",fontSize:16,fontWeight:500,color:sbOk?'var(--green)':'var(--red)' }}>
              {Math.round(sbTotal * 10) / 10}%
            </span>
          </div>
          {!sbOk && (
            <div style={{ fontSize:'11.5px',marginTop:8,padding:'8px 12px',borderRadius:'var(--rs)',background:'var(--red-dim)',border:'1px solid var(--red-border)',color:'var(--red)' }}>
              Allocations must total 100%. Currently at <strong>{Math.round(sbTotal*10)/10}%</strong>.
            </div>
          )}
        </div>
      )}

      {/* ── Bucket deep-dive (preset modes only) ── */}
      {!isSandbox && (
        <>
          <div className="section-label">Bucket Deep-Dive</div>
          {fw.buckets.map((b,i)=>{
            const amt = Math.round(monthlyIncome * b.pct / 100);
            return (
              <div key={i} style={{ background:b.bg, border:`1px solid ${b.color}30`, borderRadius:'var(--r)', padding:'18px 20px', marginBottom:14, borderLeft:`4px solid ${b.color}` }}>
                <div style={{ display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:12,flexWrap:'wrap',gap:8 }}>
                  <div style={{ display:'flex',alignItems:'center',gap:10 }}>
                    <span style={{ fontFamily:"var(--font-mono)",fontSize:16,color:b.color }}>{b.emoji}</span>
                    <span style={{ fontFamily:"var(--font-body)",fontSize:14,fontWeight:600,color:'var(--text)' }}>{b.name}</span>
                  </div>
                  <div style={{ textAlign:'right' }}>
                    <div style={{ fontFamily:"var(--font-mono)",fontSize:20,fontWeight:700,color:b.color,lineHeight:1 }}>{b.pct}%</div>
                    <div style={{ fontFamily:"var(--font-mono)",fontSize:13,color:'var(--text2)',marginTop:2 }}>{fmtShort(amt)}/mo</div>
                  </div>
                </div>
                <div style={{ display:'flex',flexWrap:'wrap',gap:6,marginBottom:12 }}>
                  {b.pills.map((p,j)=>(
                    <span key={j} style={{ fontFamily:"var(--font-body)",fontSize:11,fontWeight:500,padding:'4px 10px',borderRadius:20,background:b.color+'22',color:b.color,border:`1px solid ${b.color}44` }}>{p}</span>
                  ))}
                </div>
                <div style={{ fontSize:12.5,color:'var(--text2)',lineHeight:1.65 }}>{b.insight}</div>
              </div>
            );
          })}
        </>
      )}

      <div className="section-label">What This Means For You</div>
      {savBucket && (
        <div className="insight green" style={{ marginBottom:10 }}>
          <span className="insight-icon">▲</span>
          <div className="insight-body">
            Putting aside <strong>{fmtShort(savAmt)}/month</strong> ({savBucket.pct}% of take-home) adds up to <strong>{fmtShort(savAmt*12)} per year</strong>. At 12% CAGR over 20 years, that becomes <strong>{fmtShort(fv20)}</strong>.
          </div>
        </div>
      )}
      <div className="insight navy">
        <span className="insight-icon">◆</span>
        <div className="insight-body">
          Your daily expense allowance is roughly <strong>{fmtShort(Math.round(daily))}</strong> — a useful gut-check before any unplanned purchase.
        </div>
      </div>
    </div>
  );
}
