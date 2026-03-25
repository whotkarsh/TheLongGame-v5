import React, { useState } from 'react';
import { fmtShort, fmtFull } from '../utils/finance';

export function buildAmortSchedule(principal, annualRatePct, years, emi) {
  const r = annualRatePct / 12 / 100;
  const n = years * 12;
  const rows = [];
  let balance = principal;
  let cumInterest = 0;
  let cumPrincipal = 0;

  for (let m = 1; m <= n && balance > 0.01; m++) {
    const interest  = balance * r;
    const principal_ = Math.min(balance, emi - interest);
    balance -= principal_;
    cumInterest  += interest;
    cumPrincipal += principal_;

    if (m % 12 === 0 || m === n) {
      rows.push({
        year: Math.ceil(m / 12),
        emi: Math.round(emi),
        interest: Math.round(interest * 12 > cumInterest ? interest : cumInterest / (m / 12)),
        cumInterest: Math.round(cumInterest),
        cumPrincipal: Math.round(cumPrincipal),
        balance: Math.max(0, Math.round(balance)),
      });
    }
  }
  return rows;
}

export default function AmortTable({ rows, tableClass = 'proj-table', maxRows = 10 }) {
  const [expanded, setExpanded] = useState(false);
  const display = expanded ? rows : rows.slice(0, maxRows);

  return (
    <div>
      <div style={{ overflowX: 'auto' }}>
        <table className={tableClass}>
          <thead>
            <tr>
              <th>Year</th>
              <th>EMI</th>
              <th>Interest (cum.)</th>
              <th>Principal (cum.)</th>
              <th>Outstanding</th>
            </tr>
          </thead>
          <tbody>
            {display.map(row => (
              <tr key={row.year}>
                <td>Year {row.year}</td>
                <td>{fmtShort(row.emi)}/mo</td>
                <td style={{ color: 'var(--red)' }}>{fmtShort(row.cumInterest)}</td>
                <td style={{ color: 'var(--navy)' }}>{fmtShort(row.cumPrincipal)}</td>
                <td style={{ color: row.balance === 0 ? 'var(--green)' : 'var(--text)' }}>
                  {row.balance === 0 ? '✓ Cleared' : fmtShort(row.balance)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > maxRows && (
        <button onClick={() => setExpanded(e => !e)}
          style={{ marginTop: 10, fontFamily: "'DM Sans',sans-serif", fontSize: 12, fontWeight: 500, padding: '6px 14px', borderRadius: 6, border: '1px solid var(--border)', background: 'var(--surface2)', color: 'var(--text2)', cursor: 'pointer' }}>
          {expanded ? '▲ Show less' : `▼ Show all ${rows.length} years`}
        </button>
      )}
    </div>
  );
}
