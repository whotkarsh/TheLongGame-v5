import React, { useState, useMemo } from 'react';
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
import { fmtShort, calcEMI, lsGet, lsSet } from '../../utils/finance';
import { useApp } from '../../hooks/useAppState';
import { chartOpts, cssVar } from '../../utils/chartHelpers';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip);

function fullAmort(principal, annualRate, emi) {
  const r = annualRate / 12 / 100;
  let bal = principal, totalInt = 0, month = 0;
  const schedule = [];
  while (bal > 0.5 && month < 600) {
    month++;
    const ip = bal * r;
    const pp = Math.min(bal, emi - ip);
    bal -= pp; totalInt += ip;
    schedule.push({ month, interest: Math.round(ip), principal: Math.round(pp), balance: Math.max(0, bal) });
  }
  return { months: month, totalInterest: Math.round(totalInt), schedule };
}

function fmtDuration(m) {
  const y = Math.floor(m / 12), mo = m % 12;
  return y > 0 ? (y + 'yr' + (mo > 0 ? ' ' + mo + 'mo' : '')) : mo + 'mo';
}

function rollupYearly(schedule) {
  const years = Math.ceil(schedule.length / 12);
  return Array.from({ length: years }, (_, i) => {
    const slice = schedule.slice(i * 12, (i + 1) * 12);
    return {
      year: i + 1,
      interest:  slice.reduce((s, r) => s + r.interest,  0),
      principal: slice.reduce((s, r) => s + r.principal, 0),
      balance:   slice[slice.length - 1]?.balance ?? 0,
    };
  });
}

export default function LoanPrepay() {
  const [resetKey, setResetKey] = React.useState(0);
  const isMobile = useIsMobile();
  const { theme, regime } = useApp();
  const isDark = theme === 'dark';
  const [amortTab, setAmortTab] = useState('base');

  const [bal, setBal] = useState(lsGet('tlg_lp_bal', 3000000));
  const [tenureMonths, setTenure] = useState(() => {
    const saved = lsGet('tlg_lp_tenure', 180);
    return saved <= 30 ? saved * 12 : saved;
  });
  const [rate, setRate] = useState(lsGet('tlg_lp_rate', 8.5));
  const [lump, setLump] = useState(lsGet('tlg_lp_lump', 500000));
  const [inv,  setInv]  = useState(lsGet('tlg_lp_inv',  12));
  const [slab, setSlab] = useState(30);

  const tenureYears = tenureMonths / 12;
  const emi         = calcEMI(bal, rate, tenureYears);

  const base = useMemo(() => fullAmort(bal, rate, emi), [bal, rate, emi]);

  const tenureRes = useMemo(() => {
    if (lump <= 0 || lump >= bal) return null;
    return fullAmort(bal - lump, rate, emi);
  }, [bal, lump, rate, emi]);

  const emiRes = useMemo(() => {
    if (lump <= 0 || lump >= bal) return null;
    const newBal = bal - lump;
    const newEMI = calcEMI(newBal, rate, tenureYears);
    const result = fullAmort(newBal, rate, newEMI);
    result.newEMI = newEMI;
    return result;
  }, [bal, lump, rate, tenureYears]);

  const intSaved    = tenureRes ? Math.max(0, base.totalInterest - tenureRes.totalInterest) : 0;
  const moSaved     = tenureRes ? Math.max(0, base.months - tenureRes.months) : 0;
  const emiIntSaved = emiRes    ? Math.max(0, base.totalInterest - emiRes.totalInterest)    : 0;
  const emiReduced  = emiRes    ? Math.max(0, emi - emiRes.newEMI)                          : 0;

  const investFV   = lump * Math.pow(1 + inv / 100, tenureYears);
  const rawGain    = investFV - lump;
  const ltcgTax    = Math.max(0, rawGain - 125000) * 0.125;
  const postTaxFV  = investFV - ltcgTax;
  const netGain    = postTaxFV - lump;
  const investWins = postTaxFV > (lump + intSaved);

  const annualInt     = bal * rate / 100;
  // Section 24b deduction only available under old regime
  const effectiveRate = regime === 'old' && slab > 0
    ? rate * (1 - Math.min(1, 200000 / Math.max(1, annualInt)) * slab / 100)
    : rate;

  const beRate = lump > 0 && intSaved > 0
    ? (Math.pow(1 + intSaved / lump, 1 / tenureYears) - 1) * 100
    : null;

  // Balance chart — all 3 paths
  const maxM = base.months;
  const step = Math.max(1, Math.floor(maxM / 40));
  const cLabels = [], baseD = [], tenureD = [], emiD = [];
  for (let m = 0; m <= maxM; m += step) {
    cLabels.push(m === 0 ? 'Now' : fmtDuration(m));
    baseD.push(m === 0 ? bal : (base.schedule[m - 1]?.balance ?? 0));
    tenureD.push(tenureRes ? (m === 0 ? bal - lump : (tenureRes.schedule[m - 1]?.balance ?? 0)) : null);
    emiD.push(emiRes ? (m === 0 ? bal - lump : (emiRes.schedule[m - 1]?.balance ?? 0)) : null);
  }

  const balanceChart = {
    labels: cLabels,
    datasets: [
      { label: 'No prepay',     data: baseD,   borderColor: cssVar('--border'), backgroundColor: 'transparent',        borderWidth: 1.5, fill: true,  tension: 0.3, pointRadius: 0 },
      ...(tenureRes ? [{ label: 'Reduce tenure', data: tenureD, borderColor: cssVar('--navy'), backgroundColor: cssVar('--navy-dim'), borderWidth: 2, fill: true,  tension: 0.3, pointRadius: 0 }] : []),
      ...(emiRes    ? [{ label: 'Reduce EMI',    data: emiD,    borderColor: cssVar('--gold'), backgroundColor: 'transparent',        borderWidth: 2, fill: false, tension: 0.3, pointRadius: 0 }] : []),
    ],
  };

  const amortSource = amortTab === 'tenure' ? tenureRes : amortTab === 'emi' ? emiRes : base;
  const amortYearly = amortSource ? rollupYearly(amortSource.schedule) : [];

  return (
    <div key={resetKey}>
      <ConceptCard
        title="You have a windfall. The question is: does it work harder killing the loan or building the corpus?"
        rules={[
          '<strong>Reduce tenure</strong> — prepay and keep your EMI the same. The loan ends earlier, saving a large amount in interest. Best if you want to be debt-free sooner and can afford the current EMI comfortably.',
          '<strong>Reduce EMI</strong> — prepay and reduce the monthly payment instead. Same tenure, lower burden. Best if you need more monthly cash flow — for SIPs, expenses, or other goals.',
          '<strong>Invest instead</strong> — skip the prepayment and invest the lump sum. This wins mathematically if your expected investment return exceeds the <em>effective post-tax loan rate</em>. The break-even return is the key number.',
          regime === 'old'
            ? '<strong>Section 24 matters</strong> — under the old tax regime, you can deduct up to <em>₹2L/year in home loan interest</em>. This reduces the effective cost of the loan and shifts the math toward investing.'
            : '<strong>New regime note</strong> — Section 24(b) home loan interest deduction is <em>not available</em> under the new tax regime. Your effective loan rate equals the nominal rate — no tax benefit to staying invested.',
        ]}
        footer="Enter your outstanding balance, rate, and lump sum. The tool calculates the break-even investment return and tells you which option wins — with the actual rupee difference."
      />
      <div style={{ display:'flex', justifyContent:'flex-end', gap:8, marginBottom:8 }}>
        <ModulePDFExport
          moduleName="LoanPrepay"
          accentColor="var(--navy)"
          heroValue={fmtShort(emi)}
          heroLabel="Current Monthly EMI"
          inputs={[
            { label: 'Loan Balance', value: fmtShort(bal) },
            { label: 'Interest Rate', value: rate.toFixed(2) + '%' },
            { label: 'Remaining Tenure', value: fmtDuration(tenureMonths) },
          ]}
          results={[
            { label: 'Total Interest (Base)', value: fmtShort(base.totalInterest), color: '#c0392b' },
            { label: 'Months Saved (Prepay)', value: moSaved + ' mos', color: '#2a8c7a' },
          ]}
        />
        <ResetButton
          keys={['tlg_lp_bal', 'tlg_lp_tenure', 'tlg_lp_rate', 'tlg_lp_lump', 'tlg_lp_inv', 'tlg_lp_slab']}
          onReset={() => setResetKey(k => k + 1)}
        />
      </div>

      <div className="section-label">Three Paths ✦</div>

      <div className="grid2" style={{ marginBottom: 18 }}>
        <div className="card">
          <div className="card-title">◈ Your Loan</div>
          <SliderControl label="Outstanding Balance (₹)" min={100000} max={50000000} step={50000}
            value={bal} onChange={v => { setBal(v); lsSet('tlg_lp_bal', v); }} unit="₹" />
          <SliderControl label={`Remaining Tenure — ${fmtDuration(tenureMonths)}`}
            min={1} max={360} step={1} value={tenureMonths}
            onChange={v => { setTenure(v); lsSet('tlg_lp_tenure', v); }}
            suffix=" mo" hint={`${tenureMonths} EMIs remaining`} />
          <SliderControl label="Interest Rate (% p.a.)" min={6} max={15} step={0.25}
            value={rate} onChange={v => { setRate(v); lsSet('tlg_lp_rate', v); }} suffix="%" sliderClass="red-slider" />
          <SliderControl label="Lump Sum to Prepay / Invest (₹)" min={0} max={5000000} step={10000}
            value={lump} onChange={v => { setLump(v); lsSet('tlg_lp_lump', v); }} unit="₹"
            hint="Your bonus, windfall, or saved corpus available today" />
          <SliderControl label="Expected Investment Return (%)" min={6} max={20} step={0.5}
            value={inv} onChange={v => { setInv(v); lsSet('tlg_lp_inv', v); }} suffix="%" sliderClass="gold-slider"
            hint="Equity mutual fund: 10–13% historical CAGR" />
          <SliderControl label="Income Tax Slab (for Sec 24b)" min={0} max={30} step={5}
            value={slab} onChange={setSlab} suffix="%"
            hint="Used to calculate post-tax effective loan cost" />
        </div>

        <div className="card">
          <div className="card-title">◆ Key Numbers</div>

          {/* KPI strip */}
          <div style={{ display: 'grid', gridTemplateColumns: isMobile?'1fr':'1fr 1fr', gap: 10, marginBottom: 16 }}>
            <div className="h-card">
              <div className="hl">Current EMI</div>
              <div className="hv"><AnimatedNumber value={emi} formatter={v=>fmtShort(v)} />/mo</div>
            </div>
            <div className="h-card">
              <div className="hl">Total Interest (base)</div>
              <div className="hv" style={{ color: 'var(--red)' }}><AnimatedNumber value={base.totalInterest} formatter={v=>fmtShort(v)} /></div>
              <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 3 }}>if no prepayment</div>
            </div>
            <div className="h-card">
              <div className="hl">Effective Rate</div>
              <div className="hv" style={{ color: regime==='old' && slab > 0 ? 'var(--gold)' : 'var(--text)' }}>{effectiveRate.toFixed(2)}%</div>
              <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 3 }}>{regime==='old' ? 'post-tax (Sec 24b)' : 'nominal (new regime)'}</div>
            </div>
            <div className="h-card">
              <div className="hl">Break-Even Return</div>
              <div className="hv" style={{ color: beRate !== null ? (inv >= beRate ? 'var(--green)' : 'var(--navy)') : 'var(--text3)' }}>
                {beRate !== null ? beRate.toFixed(1) + '%' : '—'}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 3 }}>invest vs prepay</div>
            </div>
          </div>

          {/* Verdict */}
          {lump > 0 && (
            <div style={{
              borderRadius: 'var(--r)', padding: '14px 16px', marginBottom: 14,
              display: 'flex', alignItems: 'flex-start', gap: 12, border: '1.5px solid',
              borderColor: investWins ? 'var(--green-border)' : 'var(--navy-border)',
              background: investWins ? 'var(--green-dim)' : 'var(--navy-dim)',
            }}>
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 20, flexShrink: 0, marginTop: 2, color: investWins ? 'var(--green)' : 'var(--navy)' }}>
                {investWins ? '▲' : '◆'}
              </span>
              <div style={{ fontSize: 13, color: 'var(--text2)', lineHeight: 1.65 }}>
                {investWins
                  ? <span>At <strong>{inv}% CAGR</strong>, investing grows the lump to <strong>{fmtShort(postTaxFV)}</strong> over {fmtDuration(tenureMonths)}. Prepaying only saves <strong>{fmtShort(intSaved)}</strong> in interest. <strong>Investing wins by {fmtShort(postTaxFV - lump - intSaved)}.</strong></span>
                  : <span>Prepaying saves <strong>{fmtShort(intSaved)}</strong> in guaranteed interest. At {inv}%, investing only grows the lump to <strong>{fmtShort(postTaxFV)}</strong> — a gain of {fmtShort(Math.max(0, netGain))}. <strong>Prepaying wins by {fmtShort(intSaved - Math.max(0, netGain))}.</strong></span>
                }
              </div>
            </div>
          )}

          {/* Break-even strip */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', borderRadius: 'var(--rs)', background: 'var(--surface2)', border: '1px solid var(--border)', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
            <span style={{ fontSize: 12, color: 'var(--text2)' }}>Break-even investment return</span>
            {beRate !== null ? (
              <>
                <span style={{ fontFamily: "var(--font-mono)", fontSize: 16, fontWeight: 700, color: inv >= beRate ? 'var(--green)' : 'var(--navy)' }}>
                  {beRate.toFixed(1)}% p.a.
                </span>
                <span style={{ fontSize: 12, color: 'var(--text2)' }}>
                  Your expected return is <strong>{inv}%</strong> —{' '}
                  {inv >= beRate
                    ? <strong style={{ color: 'var(--green)' }}>above break-even. Investing wins mathematically.</strong>
                    : <strong style={{ color: 'var(--red)' }}>below break-even. Prepaying is the safer guaranteed return.</strong>
                  }
                </span>
              </>
            ) : (
              <span style={{ fontSize: 12, color: 'var(--text3)' }}>Set a lump sum above to see the break-even return.</span>
            )}
          </div>

          {/* Three scenarios at a glance */}
          <div style={{ background: 'var(--surface2)', borderRadius: 'var(--rs)', padding: '12px 14px' }}>
            <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text3)', marginBottom: 10 }}>All three scenarios at a glance</div>
            {[
              { lbl: 'Prepay immediately',        val: fmtShort(lump + intSaved), note: 'Net benefit (principal + interest saved)',                     color: 'var(--navy)' },
              { lbl: 'Invest in equity',          val: fmtShort(postTaxFV),       note: `Post-LTCG at ${inv}% CAGR over ${fmtDuration(tenureMonths)}`, color: 'var(--gold)' },
              { lbl: 'Do nothing (savings acct)', val: fmtShort(lump * Math.pow(1.035, tenureYears)), note: '3.5% savings account (taxed)',             color: 'var(--text3)' },
            ].map((s, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '5px 0', borderBottom: i < 2 ? '1px solid var(--border-light)' : 'none' }}>
                <div>
                  <div style={{ fontSize: 12, color: s.color, fontWeight: 500 }}>{s.lbl}</div>
                  <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 1 }}>{s.note}</div>
                </div>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: 14, color: s.color, fontWeight: 500 }}>{s.val}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Three scenario cards */}
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, 1fr)', gap: 14, marginBottom: 18 }}>
        {[
          {
            label: 'Option A', name: 'No Prepayment', color: 'var(--text3)',
            rows: [
              ['Monthly EMI',    fmtShort(emi) + '/mo', false],
              ['Loan duration',  fmtDuration(base.months), false],
              ['Total interest', fmtShort(base.totalInterest), true],
              ['Total paid',     fmtShort(base.totalInterest + bal), false],
            ],
          },
          {
            label: 'Option B', name: 'Reduce Tenure', color: 'var(--navy)',
            rows: tenureRes ? [
              ['Monthly EMI',    fmtShort(emi) + '/mo (same)', false],
              ['New duration',   fmtDuration(tenureRes.months), false],
              ['Interest saved', fmtShort(intSaved), false],
              ['Free earlier',   fmtDuration(moSaved), false],
            ] : [['', 'Set a lump sum above', false]],
          },
          {
            label: 'Option C', name: 'Reduce EMI', color: 'var(--gold)',
            rows: emiRes ? [
              ['New EMI',        fmtShort(emiRes.newEMI) + '/mo', false],
              ['EMI reduction',  '−' + fmtShort(emiReduced) + '/mo', false],
              ['Same tenure',    fmtDuration(base.months), false],
              ['Interest saved', fmtShort(emiIntSaved), false],
            ] : [['', 'Set a lump sum above', false]],
          },
        ].map((card, i) => (
          <div key={i} style={{ background: 'var(--surface2)', borderRadius: 'var(--r)', padding: '16px 18px', borderTop: `3px solid ${card.color}` }}>
            <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.8px', color: card.color, marginBottom: 4 }}>{card.label}</div>
            <div style={{ fontFamily: "var(--font-display)", fontSize: 15, fontWeight: 700, color: 'var(--text)', marginBottom: 12 }}>{card.name}</div>
            {card.rows.map(([l, v, cost], j) => (
              <div key={j} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '0.5px solid var(--border-light)', fontSize: '11.5px' }}>
                <span style={{ color: 'var(--text2)' }}>{l}</span>
                <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: cost ? 'var(--red)' : card.color }}>{v}</span>
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* Loan balance chart */}
      <div className="card" style={{ marginBottom: 18 }}>
        <div className="card-title">
          <span>▲ Loan Balance Over Time</span>
          <div style={{ display: 'flex', gap: 14, fontSize: '11.5px', color: 'var(--text2)', flexWrap: 'wrap' }}>
            <span><span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 2, background: 'rgba(158,152,144,0.7)', marginRight: 4, verticalAlign: 'middle' }} />No prepay</span>
            {tenureRes && <span><span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 2, background: 'var(--navy)', marginRight: 4, verticalAlign: 'middle' }} />Reduce tenure</span>}
            {emiRes    && <span><span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 2, background: 'var(--gold)', marginRight: 4, verticalAlign: 'middle' }} />Reduce EMI</span>}
          </div>
        </div>
        <div style={{ height: 240, width: '100%', overflow: 'hidden' }}>
          <Line data={balanceChart} options={chartOpts(isDark)} />
        </div>
      </div>

      {/* Year-by-Year with 3 tabs */}
      {bal > 0 && (
        <div className="card" style={{ marginBottom: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
            <div className="card-title" style={{ margin: 0 }}>◈ Year-by-Year Schedule</div>
            <div style={{ display: 'flex', gap: 6 }}>
              {[['base', 'No Prepay'], ['tenure', 'Reduce Tenure'], ['emi', 'Reduce EMI']].map(([id, label]) => (
                <button key={id} onClick={() => setAmortTab(id)}
                  style={{ fontFamily: "var(--font-body)", fontSize: 11, fontWeight: 500, padding: '4px 12px', borderRadius: 20,
                    border: `1px solid ${amortTab === id ? 'var(--navy-border)' : 'var(--border)'}`,
                    background: amortTab === id ? 'var(--navy-light)' : 'var(--surface2)',
                    color: amortTab === id ? 'var(--navy)' : 'var(--text2)', cursor: 'pointer' }}>
                  {label}
                </button>
              ))}
            </div>
          </div>
          {amortSource && amortYearly.length > 0 ? (
            <div style={{ overflowX: 'auto' }}>
              <table className="proj-table">
                <thead>
                  <tr><th style={{ textAlign: 'left' }}>Year</th><th>Principal</th><th>Interest</th><th>Balance</th></tr>
                </thead>
                <tbody>
                  {amortYearly.map((row, i) => (
                    <tr key={i} style={i === amortYearly.length - 1 ? { color: 'var(--green)' } : {}}>
                      <td style={{ color: 'var(--text2)' }}>Year {row.year}</td>
                      <td>{fmtShort(row.principal)}</td>
                      <td style={{ color: 'var(--red)' }}>{fmtShort(row.interest)}</td>
                      <td>{row.balance < 100 ? '✓ Cleared' : fmtShort(row.balance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div style={{ fontSize: 12.5, color: 'var(--text3)', padding: '16px 0', textAlign: 'center' }}>
              Set a lump sum above to see this scenario.
            </div>
          )}
        </div>
      )}

      {/* The Real Calculation — insights */}
      {bal > 0 && (() => {
        const insights = [];
        if (lump > 0 && tenureRes) {
          if (investWins) {
            insights.push({ cls: 'green', icon: '▲', body: `At ${inv}% expected return, <strong>investing beats prepaying</strong> by ${fmtShort(postTaxFV - lump - intSaved)}. This assumes consistent returns — equity markets are volatile, while prepaying offers a guaranteed, risk-free saving of ${fmtShort(intSaved)}.` });
          } else {
            insights.push({ cls: 'navy', icon: '◆', body: `<strong>Prepaying wins</strong> at your expected ${inv}% return. The loan rate of ${rate}% is a guaranteed cost; investment returns are not. You need ${beRate?.toFixed(1)}% p.a. consistently to beat prepaying.` });
          }
        }
        if (regime === 'old' && slab > 0) {
          insights.push({ cls: 'gold', icon: '◈', body: `Under the old tax regime, Section 24(b) lets you deduct <strong>up to ₹2L/year in home loan interest</strong>. At ${slab}% slab, your effective post-tax loan rate is <strong>${effectiveRate.toFixed(2)}%</strong> instead of ${rate}%. This changes the invest-vs-prepay calculus significantly.` });
        } else if (regime === 'new') {
          insights.push({ cls: 'navy', icon: '◈', body: `Under the <strong>new tax regime, Section 24(b) is not available</strong> — your home loan interest gives you no tax deduction. Your effective loan rate is the nominal rate: ${rate}%. This makes the invest-vs-prepay decision purely mathematical.` });
        }
        if (tenureRes && emiRes) {
          insights.push({ cls: 'navy', icon: '◈', body: `<strong>Reduce tenure</strong> (Option B) saves <strong>${fmtShort(intSaved)} in interest</strong> and frees you ${fmtDuration(moSaved)} earlier — same EMI burden, shorter sentence. <strong>Reduce EMI</strong> (Option C) saves <strong>${fmtShort(emiIntSaved)}</strong> — less monthly pressure, same tenure. If cash flow is tight, Option C. If you want to be free sooner, Option B.` });
        }
        if (lump > 0 && lump < bal * 0.1) {
          insights.push({ cls: 'gold', icon: '◆', body: `Your lump sum is ${Math.round(lump / bal * 100)}% of the outstanding balance. Even small prepayments compound — if you can do this annually from your bonus, the cumulative interest saved is far greater than a one-time prepayment.` });
        }
        insights.push({ cls: 'green', icon: '▲', body: `The mathematical answer is rarely the complete answer. Being debt-free early has psychological value that doesn't appear in a spreadsheet. If carrying a loan causes you anxiety, the peace of mind from prepaying is worth something — factor it in.` });

        return (
          <div style={{ marginBottom: 18 }}>
            <div className="section-label">The Real Calculation</div>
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
