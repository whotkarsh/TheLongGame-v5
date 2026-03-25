import React, { useState } from 'react';
import ResetButton from '../../components/ResetButton';
import { useIsMobile } from '../../hooks/useIsMobile';
import { useApp } from '../../hooks/useAppState';
import { fmtShort, lsGet, lsSet, sipFV } from '../../utils/finance';
import { HEALTH_PROFILES } from '../../utils/constants';
import ConceptCard from '../../components/ConceptCard';

const ER_DEFAULTS = {
  nifty:  { rate: 0.15, benchmark: 0.20, label: 'Index / passive' },
  midcap: { rate: 1.20, benchmark: 1.50, label: 'Active equity' },
  sc1:    { rate: 1.50, benchmark: 1.50, label: 'Active equity' },
  flexi:  { rate: 1.20, benchmark: 1.50, label: 'Active equity' },
  gold:   { rate: 0.50, benchmark: 0.60, label: 'Gold ETF / SGB' },
  credit: { rate: 0.80, benchmark: 1.00, label: 'Active debt' },
  liquid: { rate: 0.20, benchmark: 0.30, label: 'Liquid / arbitrage' },
};

const OVERLAP_MATRIX = {
  nifty:  { nifty:100, midcap:5,  sc1:2,  flexi:45, gold:0, credit:0, liquid:0 },
  midcap: { nifty:5,  midcap:100, sc1:15, flexi:35, gold:0, credit:0, liquid:0 },
  sc1:    { nifty:2,  midcap:15, sc1:100, flexi:20, gold:0, credit:0, liquid:0 },
  flexi:  { nifty:45, midcap:35, sc1:20, flexi:100, gold:0, credit:0, liquid:0 },
  gold:   { nifty:0,  midcap:0,  sc1:0,  flexi:0,  gold:100, credit:0, liquid:0 },
  credit: { nifty:0,  midcap:0,  sc1:0,  flexi:0,  gold:0, credit:100, liquid:10 },
  liquid: { nifty:0,  midcap:0,  sc1:0,  flexi:0,  gold:0, credit:10, liquid:100 },
};

export default function HealthCheck() {
  const [resetKey, setResetKey] = React.useState(0);
  const isMobile = useIsMobile();
  const { allocs, healthProfile, setHealthProfile } = useApp();
  const prof = HEALTH_PROFILES[healthProfile];

  // ── Per-fund ER state ────────────────────────────────────────────────────
  const [erRates, setErRates] = useState(() => {
    const saved = lsGet('tlg_health_er', null);
    if (saved) return saved;
    const init = {};
    allocs.forEach(f => { init[f.id] = ER_DEFAULTS[f.id]?.rate ?? 1.00; });
    return init;
  });

  const setEr = (id, val) => {
    const next = { ...erRates, [id]: val };
    setErRates(next);
    lsSet('tlg_health_er', next);
  };

  // ── Scoring ──────────────────────────────────────────────────────────────
  const equityPct = allocs.filter(f => f.group === 'Equity').reduce((s, f) => s + f.pct, 0);
  const metalPct  = allocs.filter(f => f.group === 'Precious Metals').reduce((s, f) => s + f.pct, 0);
  const debtPct   = allocs.filter(f => f.group === 'Debt / Quasi-Debt').reduce((s, f) => s + f.pct, 0);
  const maxSingle = Math.max(...allocs.map(f => f.pct));
  const topFund   = allocs.reduce((a, b) => a.pct > b.pct ? a : b);
  const total     = allocs.reduce((s, a) => s + a.pct, 0);
  const { equity: eq, metals: met, debt: dbt } = prof;

  const scores = [
    {
      label: 'Diversification', max: 20,
      score: total === 100 ? 20 : total >= 95 ? 16 : total >= 85 ? 10 : 4,
      note: total === 100 ? 'Portfolio fully allocated.' : `Total is ${total}% — ${Math.abs(100 - total)}% is ${total < 100 ? 'undeployed' : 'over-allocated'}.`,
    },
    {
      label: 'Concentration risk', max: 20,
      score: maxSingle <= prof.maxSingle - 10 ? 20 : maxSingle <= prof.maxSingle ? 14 : maxSingle <= prof.maxSingle + 15 ? 7 : 2,
      note: maxSingle <= prof.maxSingle
        ? `Largest fund is ${topFund.name} at ${maxSingle}% — within ${prof.label} limits.`
        : `${topFund.name} at ${maxSingle}% exceeds ${prof.label} cap of ${prof.maxSingle}%.`,
    },
    {
      label: 'Equity balance', max: 20,
      score: equityPct >= eq.min && equityPct <= eq.max ? 20 : Math.abs(equityPct - (eq.min+eq.max)/2) < 15 ? 14 : 7,
      note: equityPct >= eq.min && equityPct <= eq.max
        ? `Equity at ${equityPct}% — on target for ${prof.label} (${eq.min}–${eq.max}%).`
        : equityPct < eq.min ? `Equity at ${equityPct}% — below target ${eq.min}–${eq.max}%.`
        : `Equity at ${equityPct}% — above target ${eq.min}–${eq.max}%.`,
    },
    {
      label: 'Inflation hedge', max: 20,
      score: metalPct >= met.min && metalPct <= met.max ? 20 : metalPct > 0 ? 10 : 3,
      note: metalPct === 0 ? 'No gold/silver — no inflation hedge in portfolio.'
        : `Gold/silver at ${metalPct}% — target is ${met.min}–${met.max}%.`,
    },
    {
      label: 'Liquidity buffer', max: 20,
      score: debtPct >= dbt.min && debtPct <= dbt.max ? 20 : debtPct > 0 ? 10 : 4,
      note: debtPct >= dbt.min && debtPct <= dbt.max
        ? `Debt at ${debtPct}% — healthy buffer.`
        : `Debt at ${debtPct}% — target is ${dbt.min}–${dbt.max}%.`,
    },
  ];

  const totalScore = scores.reduce((s, sc) => s + sc.score, 0);
  const ringColor  = totalScore >= 85 ? 'var(--green)' : totalScore >= 65 ? 'var(--navy)' : totalScore >= 45 ? 'var(--gold)' : 'var(--red)';
  const scoreLabel = totalScore >= 85 ? '◉ Excellent' : totalScore >= 65 ? '◉ Good' : totalScore >= 45 ? '◉ Needs Work' : '◉ Poor';
  const circumference = 289;
  const dashOffset = circumference - (totalScore / 100) * circumference;

  // ── Expense Ratio ─────────────────────────────────────────────────────────
  const active = allocs.filter(f => f.pct > 0);
  let weightedTER = 0;
  active.forEach(f => { weightedTER += (erRates[f.id] ?? 1.0) * f.pct / 100; });
  weightedTER = Math.round(weightedTER * 100) / 100;

  // Fee drag vs 0.15% index
  const sipApprox = 100000; // illustrative
  const cagr = 12;
  function corpusAt(r, yrs) {
    const mr = r / 12 / 100;
    const n = yrs * 12;
    return sipApprox * ((Math.pow(1 + mr, n) - 1) / mr) * (1 + mr);
  }
  const drag10 = Math.round(corpusAt(cagr, 10) - corpusAt(cagr - weightedTER + 0.15, 10));
  const drag20 = Math.round(corpusAt(cagr, 20) - corpusAt(cagr - weightedTER + 0.15, 20));
  const terColor = weightedTER <= 0.5 ? 'var(--green)' : weightedTER <= 1.0 ? 'var(--gold)' : 'var(--red)';
  const terLabel = weightedTER <= 0.5 ? 'Excellent' : weightedTER <= 1.0 ? 'Acceptable' : 'High — review';

  // ── Fund Overlap ──────────────────────────────────────────────────────────
  const equityFunds = allocs.filter(f => f.group === 'Equity' && f.pct > 0);
  const pairs = [];
  for (let i = 0; i < equityFunds.length; i++) {
    for (let j = i + 1; j < equityFunds.length; j++) {
      const a = equityFunds[i], b = equityFunds[j];
      const pct = (OVERLAP_MATRIX[a.id]?.[b.id]) || 0;
      if (pct > 0) pairs.push({ a: a.name, b: b.name, pct, wa: a.pct, wb: b.pct });
    }
  }
  const totalEqPct = equityFunds.reduce((s, f) => s + f.pct, 0);
  let overlapScore = 0;
  pairs.forEach(p => { overlapScore += (p.pct / 100) * (p.wa / (totalEqPct || 1)) * (p.wb / (totalEqPct || 1)) * 100; });
  overlapScore = Math.min(100, Math.round(overlapScore * 10));
  const overlapColor = overlapScore < 10 ? 'var(--green)' : overlapScore < 25 ? 'var(--gold)' : 'var(--red)';
  const overlapLabel = overlapScore < 10 ? 'Low overlap — well diversified' : overlapScore < 25 ? 'Moderate — review pairs below' : 'High — consider consolidating';

  // ── Profile colors ────────────────────────────────────────────────────────
  const profileColors = { conservative: '#2A8C7A', moderate: '#1B3A6B', aggressive: '#C0392B' };

  return (
    <div key={resetKey}>
      <ConceptCard
        title="Your portfolio scores itself in real time. Allocation drift, fee drag, overlap, and tax — all in one place."
        rules={[
          '<strong>Pick your investor profile</strong> — Conservative, Moderate, or Aggressive. Each has a target allocation range for equity, debt, and gold. The score and rebalancing table are calculated against your chosen profile\'s target, so pick the one that matches your actual risk tolerance.',
          '<strong>Your allocation comes from Make It Grow</strong> — the fund mix you set there feeds directly into this check. To change the allocation being analysed, go back to Make It Grow and adjust the Fund Allocation card. Changes reflect here instantly.',
          '<strong>Read the score breakdown</strong> — the score flags specific issues: overweight equity, missing gold, high single-category concentration. Each flag tells you what to fix and by how much. The rebalancing table shows the exact shift needed to bring your allocation back to target.',
          '<strong>Check the LTCG harvest card</strong> — this shows how much of your current allocation has matured into harvestable gains territory and the estimated annual tax saving from redeeming and reinvesting up to ₹1.25L. Act on this once a year before March 31.',
        ]}
        footer="Profile selector → score and flags → rebalancing table → LTCG harvest opportunity."
      />
      <div style={{ display:'flex', justifyContent:'flex-end', marginBottom:8 }}>
        <ResetButton
          keys={['tlg_health_er']}
          onReset={() => setResetKey(k => k + 1)}
        />
      </div>

      <div className="section-label">Is It Healthy?</div>
      <div className="info-strip">
        A live diagnostic of your current portfolio. Flags concentration risk, rebalancing needs, tax harvest opportunities, and gives an overall health score. Updates instantly as you change your allocation in Make It Grow.
      </div>

      {/* Profile selector */}
      <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:18, flexWrap:'wrap' }}>
        <span style={{ fontSize:12, fontWeight:500, color:'var(--text2)' }}>Investor profile:</span>
        <div style={{ display:'flex', gap:6 }}>
          {['conservative','moderate','aggressive'].map(p => {
            const col = profileColors[p];
            const isActive = healthProfile === p;
            return (
              <button key={p} onClick={() => setHealthProfile(p)}
                style={{ fontFamily:"'DM Sans',sans-serif", fontSize:12, fontWeight:500, padding:'6px 18px', borderRadius:20, border:`1px solid ${isActive?col+'70':'var(--border)'}`, background:isActive?col+'33':'var(--surface2)', color:isActive?col:'var(--text2)', cursor:'pointer', transition:'all .15s', textTransform:'capitalize' }}>
                {p}
              </button>
            );
          })}
        </div>
        <span style={{ fontSize:'11.5px', color:'var(--text2)', fontWeight:500, background:'var(--surface2)', padding:'4px 10px', borderRadius:6, border:'1px solid var(--border)' }}>
          {prof.desc}
        </span>
      </div>

      {/* Score ring + breakdown */}
      <div style={{ display:'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 3fr', gap:18, marginBottom:18 }}>
        <div className="card" style={{ display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', padding:24 }}>
          <div style={{ position:'relative', width:'100%', maxWidth:110, aspectRatio:'1' }}>
            <svg width="100%" height="100%" viewBox="0 0 110 110" style={{ display:'block', maxWidth:110 }}>
              <circle cx="55" cy="55" r="46" fill="none" stroke="var(--border)" strokeWidth="10" />
              <circle cx="55" cy="55" r="46" fill="none" stroke={ringColor} strokeWidth="10"
                strokeDasharray={`${circumference} ${circumference}`}
                strokeDashoffset={dashOffset}
                strokeLinecap="round"
                transform="rotate(-90 55 55)"
                style={{ transition:'stroke-dashoffset .6s, stroke .4s' }} />
            </svg>
            <div style={{ position:'absolute', inset:0, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center' }}>
              <div style={{ fontFamily:"'Space Mono',monospace", fontSize:28, fontWeight:500, lineHeight:1 }}>{totalScore}</div>
              <div style={{ fontSize:'9.5px', color:'var(--text3)', textTransform:'uppercase', letterSpacing:'0.5px' }}>/100</div>
            </div>
          </div>
          <div style={{ fontSize:13, fontWeight:500, marginTop:10, color:'var(--text)' }}>{scoreLabel}</div>
          <div style={{ fontSize:11, color:'var(--text3)', marginTop:2, textAlign:'center' }}>for {prof.label} profile</div>
        </div>

        <div className="card">
          <div className="card-title">Score Breakdown</div>
          <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
            {scores.map((sc,i) => {
              const pct = sc.score / sc.max * 100;
              const color = pct >= 80 ? 'var(--green)' : pct >= 50 ? 'var(--gold)' : 'var(--red)';
              return (
                <div key={i}>
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:4 }}>
                    <span style={{ fontSize:12.5, color:'var(--text)' }}>{sc.label}</span>
                    <span style={{ fontFamily:"'Space Mono',monospace", fontSize:12, color }}>{sc.score}/{sc.max}</span>
                  </div>
                  <div style={{ background:'var(--surface2)', borderRadius:3, height:5 }}>
                    <div style={{ height:5, borderRadius:3, background:color, width:pct+'%', transition:'width .4s' }} />
                  </div>
                  <div style={{ fontSize:11, color:'var(--text3)', marginTop:3 }}>{sc.note}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Rebalancing table */}
      <div className="card" style={{ marginBottom:18 }}>
        <div className="card-title">Suggested Allocation vs Current</div>
        <div style={{ overflowX:'auto' }}>
          <table className="proj-table">
            <thead>
              <tr><th>Fund</th><th>Current %</th><th>Suggested %</th><th>Difference</th><th>Action</th></tr>
            </thead>
            <tbody>
              {allocs.map(fund => {
                const suggested = prof.suggested[fund.id] ?? 0;
                const diff = suggested - fund.pct;
                return (
                  <tr key={fund.id}>
                    <td><span style={{ display:'inline-flex', alignItems:'center', gap:6 }}><span style={{ width:8, height:8, borderRadius:2, background:fund.color, display:'inline-block' }}/>{fund.name}</span></td>
                    <td>{fund.pct}%</td>
                    <td>{suggested}%</td>
                    <td style={{ color:diff>0?'var(--green)':diff<0?'var(--red)':'var(--text3)' }}>{diff>0?'+':''}{diff}%</td>
                    <td style={{ fontSize:11, color:Math.abs(diff)<1?'var(--text3)':diff>0?'var(--green)':'var(--red)' }}>
                      {Math.abs(diff)<1 ? 'On target' : diff>0 ? 'Increase' : 'Reduce'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* LTCG harvest cards */}
      <div className="card" style={{ marginBottom:18 }}>
        <div className="card-title">Annual LTCG Harvest Opportunity</div>
        <div style={{ fontSize:12, color:'var(--text2)', marginBottom:14, lineHeight:1.6 }}>
          Based on current allocation and a ₹1L/mo SIP — assumes 1 year of contributions have matured into LTCG territory.
        </div>
        <div style={{ display:'grid', gridTemplateColumns:isMobile?'repeat(2,1fr)':'repeat(3,1fr)', gap:12 }}>
          {allocs.filter(f => f.group === 'Equity' && f.pct > 0).slice(0, 3).map(fund => {
            const monthlyAmt = 100000 * fund.pct / 100;
            const annualGain = monthlyAmt * 12 * 0.12; // 12% est gain
            const harvestable = Math.min(annualGain, 125000 * fund.pct / equityPct);
            const taxSaved = harvestable * 0.125;
            return (
              <div key={fund.id} style={{ background:'var(--surface2)', borderRadius:'var(--rs)', padding:'12px 14px', borderLeft:`3px solid ${fund.color}` }}>
                <div style={{ fontSize:10, fontWeight:600, textTransform:'uppercase', letterSpacing:'0.5px', color:fund.color, marginBottom:4 }}>{fund.name}</div>
                <div style={{ fontFamily:"'Space Mono',monospace", fontSize:16, fontWeight:500, color:'var(--green)' }}>{fmtShort(taxSaved)}</div>
                <div style={{ fontSize:11, color:'var(--text3)', marginTop:3 }}>est. tax saved on {fmtShort(harvestable)} gains</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Expense Ratio Audit */}
      <div className="card" style={{ marginBottom:18 }}>
        <div className="card-title">
          <span>◈ Expense Ratio Audit</span>
          <span style={{ fontFamily:"'Space Mono',monospace", fontSize:12, fontWeight:400, color:terColor }}>TER: {weightedTER.toFixed(2)}%</span>
        </div>
        <div style={{ fontSize:12, color:'var(--text2)', marginBottom:14, lineHeight:1.6 }}>
          Enter each fund's expense ratio. The weighted average TER is calculated against your allocation. Even 0.5% extra in fees compounds into lakhs over 20 years.
        </div>

        {active.length === 0 ? (
          <div style={{ fontSize:12, color:'var(--text3)' }}>Set your allocation in Make It Grow first.</div>
        ) : (
          <>
            {active.map(f => {
              const def = ER_DEFAULTS[f.id] || { rate:1.00, label:'Active' };
              return (
                <div key={f.id} style={{ display:'flex', alignItems:'center', gap:10, padding:'7px 0', borderBottom:'1px solid var(--border-light)' }}>
                  <span style={{ display:'inline-block', width:8, height:8, borderRadius:2, background:f.color, flexShrink:0 }} />
                  <span style={{ fontSize:12.5, color:'var(--text2)', flex:1, minWidth:0 }}>{f.name}</span>
                  <span style={{ fontSize:10, color:'var(--text3)', whiteSpace:'nowrap' }}>{f.pct}% · {def.label}</span>
                  <div style={{ display:'flex', alignItems:'center', gap:4 }}>
                    <input type="number" value={erRates[f.id] ?? def.rate} min={0} max={5} step={0.01}
                      onChange={e => setEr(f.id, parseFloat(e.target.value)||0)}
                      inputMode="decimal"
                      style={{ width:58, fontFamily:"'Space Mono',monospace", fontSize:12, padding:'3px 6px', border:'1px solid var(--border)', borderRadius:5, background:'var(--surface2)', color:'var(--text)', textAlign:'right', MozAppearance:'textfield' }} />
                    <span style={{ fontSize:11, color:'var(--text3)' }}>%</span>
                  </div>
                </div>
              );
            })}

            <div style={{ display:'grid', gridTemplateColumns:isMobile?'repeat(2,1fr)':'repeat(3,1fr)', gap:12, marginTop:16 }}>
              <div className="h-card">
                <div className="hl">Weighted TER</div>
                <div className="hv" style={{ color:terColor }}>{weightedTER.toFixed(2)}%</div>
                <div style={{ fontSize:'10.5px', color:'var(--text3)', marginTop:3 }}>{terLabel}</div>
              </div>
              <div className="h-card">
                <div className="hl">Fee drag — 10yr</div>
                <div className="hv" style={{ color:weightedTER>1?'var(--red)':'var(--text)' }}>{fmtShort(drag10)}</div>
                <div style={{ fontSize:'10.5px', color:'var(--text3)', marginTop:3 }}>vs all-index at 0.15%</div>
              </div>
              <div className="h-card">
                <div className="hl">Fee drag — 20yr</div>
                <div className="hv" style={{ color:weightedTER>1?'var(--red)':'var(--text)' }}>{fmtShort(drag20)}</div>
                <div style={{ fontSize:'10.5px', color:'var(--text3)', marginTop:3 }}>vs all-index at 0.15%</div>
              </div>
            </div>

            {weightedTER > 1.0 && (
              <div style={{ marginTop:14, background:'var(--red-dim)', border:'1px solid var(--red-border)', borderRadius:'var(--rs)', padding:'11px 14px', fontSize:12, color:'var(--text2)', lineHeight:1.6 }}>
                <strong style={{ color:'var(--text)' }}>High fee drag detected.</strong> Your weighted TER of {weightedTER.toFixed(2)}% costs an estimated <strong>{fmtShort(drag20)} more</strong> over 20 years vs a low-cost index portfolio. Check whether active funds are delivering sufficient alpha to justify this cost.
              </div>
            )}
          </>
        )}
      </div>

      {/* Fund Overlap */}
      <div className="card" style={{ marginBottom:18 }}>
        <div className="card-title">◆ Fund Overlap Indicator</div>
        <div style={{ fontSize:12, color:'var(--text2)', marginBottom:14, lineHeight:1.6 }}>
          Overlap estimates how much of your equity allocation is likely invested in the same underlying stocks across different funds.
        </div>

        {equityFunds.length < 2 ? (
          <div style={{ fontSize:12, color:'var(--text3)' }}>Hold at least two equity funds to see overlap analysis.</div>
        ) : (
          <>
            <div style={{ display:'flex', alignItems:'center', gap:16, marginBottom:pairs.filter(p=>p.pct>=15).length?14:0 }}>
              <div style={{ textAlign:'center', flexShrink:0 }}>
                <div style={{ fontFamily:"'Space Mono',monospace", fontSize:28, fontWeight:700, color:overlapColor, lineHeight:1 }}>{overlapScore}</div>
                <div style={{ fontSize:'9.5px', color:'var(--text3)', textTransform:'uppercase', letterSpacing:'0.5px' }}>/100</div>
              </div>
              <div>
                <div style={{ fontSize:13, fontWeight:500, color:overlapColor, marginBottom:3 }}>{overlapLabel}</div>
                <div style={{ fontSize:'11.5px', color:'var(--text2)', lineHeight:1.5 }}>Based on typical stock-level overlap for these fund categories. Lower score = better diversification.</div>
              </div>
            </div>

            {pairs.filter(p => p.pct >= 15).map((p, i) => (
              <div key={i} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'7px 0', borderBottom:'1px solid var(--border-light)', fontSize:12 }}>
                <span style={{ color:'var(--text2)' }}>{p.a} ↔ {p.b}</span>
                <span style={{ fontFamily:"'Space Mono',monospace", fontWeight:500, color:p.pct>=40?'var(--red)':'var(--gold)' }}>~{p.pct}% overlap</span>
              </div>
            ))}

            {pairs.filter(p => p.pct >= 15).length > 0 && (
              <div style={{ marginTop:10, fontSize:11, color:'var(--text3)', lineHeight:1.5 }}>
                Overlap estimates are category-based heuristics. Actual overlap varies by fund manager. Use AMFI portfolio disclosures for precise analysis.
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
