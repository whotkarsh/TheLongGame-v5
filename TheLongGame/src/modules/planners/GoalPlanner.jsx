import React, { useState, useEffect } from 'react';
import ResetButton from '../../components/ResetButton';
import ModulePDFExport from '../../components/ModulePDFExport';
import { useIsMobile } from '../../hooks/useIsMobile';
import SliderControl from '../../components/SliderControl';
import Toggle from '../../components/Toggle';
import ConceptCard from '../../components/ConceptCard';
import { fmtShort, sipFV, lsGet, lsSet } from '../../utils/finance';

const LS = 'tlg_goal_v2';
const GOAL_TYPES = [
  { id: 'retirement', label: '🏖 Retirement',       target: 50000000, years: 25 },
  { id: 'house',      label: '🏠 House Down Payment', target: 3000000,  years: 7  },
  { id: 'education',  label: '🎓 Child\'s Education', target: 5000000,  years: 15 },
  { id: 'wedding',    label: '💍 Wedding',            target: 2000000,  years: 5  },
  { id: 'custom',     label: '⭐ Custom Goal',        target: 5000000,  years: 10 },
];

function load() {
  return lsGet(LS, {
    goalType: 'retirement',
    target: 5000000, years: 15, cagr: 12,
    inflAdj: true, inflRate: 6,
    existing: 0, existingOn: false,
    reverseSip: 50000, stepupRate: 10,
  });
}

function calcRequiredSIP(target, annualRate, years) {
  if (annualRate <= 0) return target / (years * 12);
  const r = annualRate / 12;
  const n = years * 12;
  return target / (((Math.pow(1 + r, n) - 1) / r) * (1 + r));
}

export default function GoalPlanner() {
  const [resetKey, setResetKey] = React.useState(0);
  const isMobile = useIsMobile();
  const [p, setP] = useState(load);
  const set = (k, v) => setP(prev => { const n = { ...prev, [k]: v }; lsSet(LS, n); return n; });

  useEffect(() => { setP(load()); }, [resetKey]);

  const inflatedTarget = p.inflAdj ? p.target * Math.pow(1 + p.inflRate / 100, p.years) : p.target;
  const existingFV     = p.existingOn && p.existing > 0 ? p.existing * Math.pow(1 + p.cagr / 100, p.years) : 0;
  const netTarget      = Math.max(0, inflatedTarget - existingFV);

  const requiredSIP   = calcRequiredSIP(netTarget, p.cagr / 100, p.years);
  const totalInvested = requiredSIP * 12 * p.years;
  const corpus        = sipFV(requiredSIP, p.cagr / 100, p.years) + existingFV;
  const surplus       = corpus - inflatedTarget;

  // Step-up alternative
  function calcStepUpSIP(target, annualRate, stepUpRate, years) {
    let lo = 0, hi = target, best = target;
    for (let i = 0; i < 60; i++) {
      const mid = (lo + hi) / 2;
      let bal = 0, sip = mid;
      const r = annualRate / 12;
      for (let y = 0; y < years; y++) {
        for (let m = 0; m < 12; m++) bal = (bal + sip) * (1 + r);
        sip *= (1 + stepUpRate);
      }
      if (bal >= target) { best = mid; hi = mid; }
      else lo = mid;
    }
    return best;
  }
  const stepupSIP     = calcStepUpSIP(netTarget, p.cagr / 100, p.stepupRate / 100, p.years);
  const stepupSaving  = (requiredSIP - stepupSIP) * p.years * 12;

  // Reverse: time to reach goal at given SIP
  function yearsToReach(sip, rate, target) {
    if (sip <= 0) return null;
    const r = rate / 12;
    for (let m = 1; m <= 480; m++) {
      const fv = sip * ((Math.pow(1 + r, m) - 1) / r) * (1 + r);
      if (fv >= target) return m;
    }
    return null;
  }

  const scenarios = [
    { label: 'Conservative', rate: Math.max(6, p.cagr - 3) },
    { label: 'Base case',    rate: p.cagr },
    { label: 'Optimistic',   rate: Math.min(20, p.cagr + 3) },
  ];

  const reverseMonths = scenarios.map(s => yearsToReach(p.reverseSip, s.rate / 100, netTarget));

  return (
    <div key={resetKey}>
      <ConceptCard
        title="Every financial goal has a number. This planner finds it — and tells you exactly how much to invest each month to get there."
        rules={[
          '<strong>Pick a goal type</strong> — Retirement Corpus, House Down Payment, Child\'s Education, or Custom. Each pre-fills a sensible target and timeline. You can override both. The inflation rate field adjusts the target to its future cost automatically.',
          '<strong>Read the required SIP</strong> — the large number in the result card is your required monthly investment to hit this goal. If it\'s too high, extend the timeline or increase the return assumption — the sensitivity table below shows the SIP at different returns side by side.',
          '<strong>Use reverse mode</strong> — if your monthly investment is fixed, scroll to the Reverse Calculator. Enter what you can invest each month and the planner tells you how long it takes to reach the goal.',
          '<strong>This is a single-goal planner</strong> — run it once per goal. If you have multiple goals (house, education, retirement), note the required SIP for each and sum them to understand your total investment commitment.',
        ]}
        footer="Set goal type → enter target and timeline → read the required SIP → check sensitivity table → use reverse mode if your budget is fixed."
      />
      <div style={{ display:'flex', justifyContent:'flex-end', gap:8, marginBottom:8 }}>
        <ModulePDFExport
          moduleName="GoalPlanner"
          accentColor="var(--green)"
          heroValue={fmtShort(requiredSIP)}
          heroLabel="Required Monthly SIP"
          inputs={[
            { label: 'Goal', value: p.goalType },
            { label: 'Target Amount', value: fmtShort(p.target) },
            { label: 'Time Horizon', value: p.years + ' yrs' },
            { label: 'Expected CAGR', value: (p.cagr).toFixed(1) + '%' },
          ]}
          results={[
            { label: 'Corpus at Goal', value: fmtShort(corpus), badge: surplus > 0 ? 'Surplus' : 'On Target', badgeBg: 'rgba(42,140,122,0.15)', badgeColor: '#2a8c7a' },
            { label: 'Total Invested', value: fmtShort(totalInvested), color: '#6b6560' },
            { label: 'Wealth Gain', value: fmtShort(corpus - totalInvested), color: '#2a8c7a' },
          ]}
        />
        <ResetButton
          keys={['tlg_goal_v2']}
          onReset={() => setResetKey(k => k + 1)}
        />
      </div>

      <div className="share-btn-row">
        <div className="section-label" style={{ marginBottom: 0 }}>Goal-Based Planner</div>
      </div>
      <div className="info-strip">
        Set a financial goal — retirement corpus, house down payment, child's education, or custom. The tool back-calculates exactly how much you need to invest every month (SIP) to reach it, and how long it takes at different return assumptions.
      </div>

      {/* Goal type selector */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 18 }}>
        {GOAL_TYPES.map(g => (
          <button key={g.id}
            onClick={() => setP(prev => {
              const n = { ...prev, goalType: g.id, target: g.target, years: g.years };
              lsSet(LS, n); return n;
            })}
            style={{
              fontFamily: "var(--font-body)", fontSize: 13, fontWeight: 500,
              padding: '8px 14px', borderRadius: 'var(--rs)',
              border: `1px solid ${p.goalType === g.id ? 'var(--navy-border)' : 'var(--border)'}`,
              background: p.goalType === g.id ? 'var(--navy-light)' : 'var(--surface2)',
              color: p.goalType === g.id ? 'var(--navy)' : 'var(--text2)',
              cursor: 'pointer', transition: 'all .15s',
            }}>
            {g.label}
          </button>
        ))}
      </div>

      <div className="grid2">
        <div className="card">
          <div className="card-title">Define Your Goal</div>
          <SliderControl label="Goal Target (₹)" min={100000} max={50000000} step={100000} value={p.target} onChange={v => set('target', v)} unit="₹" />
          <SliderControl label="Time Horizon (years)" min={1} max={30} step={1} value={p.years} onChange={v => set('years', v)} suffix=" yrs" />
          <SliderControl label="Expected CAGR (%)" min={6} max={20} step={0.5} value={p.cagr} onChange={v => set('cagr', v)} suffix="%" sliderClass="gold-slider" />
          <div style={{ marginTop: 18 }}>
            <Toggle label="Inflation-adjust target" sub={`At ${p.inflRate}% inflation`} checked={p.inflAdj} onChange={v => set('inflAdj', v)} />
            {p.inflAdj && (
              <div style={{ marginTop: 14 }}>
                <SliderControl label="Inflation Rate (%)" min={3} max={10} step={0.5} value={p.inflRate} onChange={v => set('inflRate', v)} suffix="%" />
              </div>
            )}
            <Toggle label="I already have some savings" sub="Existing corpus earmarked for this goal" checked={p.existingOn} onChange={v => set('existingOn', v)} />
            {p.existingOn && (
              <div style={{ marginTop: 14 }}>
                <SliderControl label="Existing Corpus (₹)" min={0} max={20000000} step={10000} value={p.existing} onChange={v => set('existing', v)} unit="₹" />
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-title">Required Monthly SIP</div>
          <div style={{ background: 'var(--navy-dim)', border: '1px solid var(--navy-border)', borderRadius: 'var(--rs)', padding: '20px 18px', marginBottom: 16, textAlign: 'center' }}>
            <div style={{ fontSize: 11, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.6px', color: 'var(--navy)', marginBottom: 8 }}>To reach your goal</div>
            <div style={{ fontFamily: "var(--font-mono)", fontSize: 42, fontWeight: 500, color: 'var(--navy)', lineHeight: 1 }}>{fmtShort(requiredSIP)}</div>
            <div style={{ fontSize: 12, color: 'var(--text2)', marginTop: 6 }}>per month for {p.years} years</div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: isMobile?'1fr':'1fr 1fr', gap: 10, marginBottom: 16 }}>
            <div className="h-card"><div className="hl">Inflation-adj. target</div><div className="hv">{fmtShort(inflatedTarget)}</div></div>
            <div className="h-card"><div className="hl">Total you invest</div><div className="hv">{fmtShort(totalInvested)}</div></div>
            <div className="h-card"><div className="hl">Corpus at maturity</div><div className="hv" style={{ color: 'var(--gold)' }}>{fmtShort(corpus)}</div></div>
            <div className="h-card"><div className="hl">Surplus over goal</div><div className="hv" style={{ color: 'var(--green)' }}>{fmtShort(Math.max(0, surplus))}</div></div>
          </div>

          {/* Step-up alternative */}
          <div style={{ background: 'var(--navy-dim)', borderRadius: 'var(--rs)', padding: '13px 14px', border: '1px solid var(--navy-border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <div style={{ fontSize: '10.5px', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--navy)' }}>With annual step-up instead</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <input type="number" className="ctrl-num" min={1} max={30} step={1} value={p.stepupRate}
                  onChange={e => set('stepupRate', Math.min(30, Math.max(1, +e.target.value)))}
                  style={{ width: 54, fontSize: 12, padding: '2px 6px', minWidth: 0 }} inputMode="decimal" />
                <span style={{ fontSize: 11, color: 'var(--navy)' }}>% / yr</span>
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 6 }}>
              <span style={{ fontSize: 12, color: 'var(--text2)' }}>Starting SIP</span>
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 14, fontWeight: 500, color: 'var(--navy)' }}>{fmtShort(stepupSIP)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <span style={{ fontSize: 12, color: 'var(--text2)' }}>Saved vs flat SIP</span>
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 14, fontWeight: 500, color: 'var(--green)' }}>{fmtShort(Math.max(0, stepupSaving))}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Scenario table */}
      <div className="card" style={{ marginBottom: 18 }}>
        <div className="card-title">Sensitivity: Required SIP at Different Return Scenarios</div>
        <div style={{ overflowX: 'auto' }}>
          <table className="proj-table">
            <thead>
              <tr>
                <th>Scenario</th>
                <th>CAGR</th>
                <th>Required SIP</th>
                <th>Total Invested</th>
                <th>Corpus</th>
              </tr>
            </thead>
            <tbody>
              {[...Array(5)].map((_, i) => {
                const rate = Math.max(6, p.cagr - 4 + i * 2);
                const sip  = calcRequiredSIP(netTarget, rate / 100, p.years);
                const corp = sipFV(sip, rate / 100, p.years) + existingFV;
                const isBase = rate === p.cagr;
                return (
                  <tr key={i} style={isBase ? { fontWeight: 600, color: 'var(--navy)' } : {}}>
                    <td>{isBase ? '★ Base case' : rate < p.cagr ? 'Conservative' : 'Optimistic'}</td>
                    <td>{rate}%</td>
                    <td className={isBase ? 'highlight' : ''}>{fmtShort(sip)}</td>
                    <td>{fmtShort(sip * 12 * p.years)}</td>
                    <td>{fmtShort(corp)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Reverse: how long at given SIP */}
      <div className="card" style={{ marginBottom: 18 }}>
        <div className="card-title">Reverse: How Long to Reach Your Goal at a Given SIP?</div>
        <SliderControl label="Your available monthly SIP (₹)" min={500} max={500000} step={500} value={p.reverseSip} onChange={v => set('reverseSip', v)} unit="₹" />
        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(3,1fr)', gap: 12, marginTop: 4 }}>
          {scenarios.map((s, i) => {
            const months = reverseMonths[i];
            const label  = months ? (months >= 480 ? '>40 yrs' : Math.floor(months / 12) + 'yr ' + (months % 12) + 'mo') : '>40 yrs';
            const colors = ['var(--gold)', 'var(--navy)', 'var(--green)'];
            return (
              <div key={i} style={{ background: 'var(--surface2)', borderRadius: 'var(--rs)', padding: '14px 16px', borderLeft: `3px solid ${colors[i]}` }}>
                <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text3)', marginBottom: 4 }}>{s.label} ({s.rate}%)</div>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: 22, fontWeight: 500, color: colors[i] }}>{label}</div>
                <div style={{ fontSize: 11, color: 'var(--text2)', marginTop: 3 }}>at {fmtShort(p.reverseSip)}/mo SIP</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
