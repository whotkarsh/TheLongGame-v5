import React, { useState } from 'react';
import { fmtShort, fmtFull } from '../utils/finance';

const STATE_RATES = {
  'Delhi':          { petrol: 0.06, diesel: 0.065, cng: 0.04, ev: 0, hybrid: 0.065 },
  'Maharashtra':    { petrol: 0.11, diesel: 0.13,  cng: 0.07, ev: 0, hybrid: 0.06  },
  'Karnataka':      { petrol: 0.13, diesel: 0.14,  cng: 0.14, ev: 0, hybrid: 0.14  },
  'Tamil Nadu':     { petrol: 0.10, diesel: 0.10,  cng: 0.10, ev: 0, hybrid: 0.10  },
  'Telangana':      { petrol: 0.09, diesel: 0.09,  cng: 0.09, ev: 0, hybrid: 0.09  },
  'Gujarat':        { petrol: 0.06, diesel: 0.06,  cng: 0.06, ev: 0, hybrid: 0.06  },
  'Uttar Pradesh':  { petrol: 0.08, diesel: 0.09,  cng: 0.08, ev: 0, hybrid: 0.08  },
  'Rajasthan':      { petrol: 0.10, diesel: 0.10,  cng: 0.10, ev: 0, hybrid: 0.10  },
  'Madhya Pradesh': { petrol: 0.08, diesel: 0.08,  cng: 0.08, ev: 0, hybrid: 0.08  },
  'Andhra Pradesh': { petrol: 0.09, diesel: 0.09,  cng: 0.09, ev: 0, hybrid: 0.09  },
  'Haryana':        { petrol: 0.05, diesel: 0.055, cng: 0.05, ev: 0, hybrid: 0.055 },
  'West Bengal':    { petrol: 0.07, diesel: 0.075, cng: 0.07, ev: 0, hybrid: 0.07  },
  'Punjab':         { petrol: 0.06, diesel: 0.065, cng: 0.06, ev: 0, hybrid: 0.06  },
  'Kerala':         { petrol: 0.08, diesel: 0.09,  cng: 0.08, ev: 0, hybrid: 0.08  },
};

const FUELS = ['petrol','diesel','cng','ev','hybrid'];
const FUEL_LABELS = { petrol: 'Petrol', diesel: 'Diesel', cng: 'CNG', ev: 'Electric', hybrid: 'Hybrid' };

const QF = [
  { label: '₹5L',   val: 500000   },
  { label: '₹8L',   val: 800000   },
  { label: '₹12L',  val: 1200000  },
  { label: '₹20L',  val: 2000000  },
  { label: '₹35L',  val: 3500000  },
  { label: '₹50L',  val: 5000000  },
];

export default function OnRoadCalc({ onResult }) {
  const [open, setOpen]  = useState(false);
  const [state, setState] = useState('Maharashtra');
  const [fuel,  setFuel]  = useState('petrol');
  const [exShow, setExShow] = useState(800000);

  const rates  = STATE_RATES[state] || STATE_RATES['Maharashtra'];
  const rtax   = rates[fuel];
  const roadTax = Math.round(exShow * rtax);
  const gst     = Math.round(exShow * (exShow <= 1000000 ? 0.18 : exShow <= 2000000 ? 0.28 : 0.28));
  const cess    = exShow > 1500000 ? Math.round(exShow * 0.20) : exShow > 1000000 ? Math.round(exShow * 0.17) : Math.round(exShow * 0.01);
  const tcs     = exShow > 1000000 ? Math.round(exShow * 0.01) : 0;
  const insurance = Math.round(exShow * 0.022);
  const dealer    = Math.round(exShow * 0.015 + 5000);
  const onRoad  = exShow + roadTax + insurance + tcs + dealer;

  // Call parent with on-road value when computed
  React.useEffect(() => {
    if (open && onResult) onResult(onRoad);
  }, [open, onRoad]);

  return (
    <div style={{ border: '1px solid var(--border)', borderRadius: 'var(--r)', overflow: 'hidden', marginBottom: 18 }}>
      <div
        onClick={() => setOpen(o => !o)}
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', cursor: 'pointer', background: 'var(--surface2)', userSelect: 'none' }}>
        <div>
          <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text)' }}>◎ On-Road Price Calculator</div>
          <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 2 }}>Don't know the on-road price? Start from ex-showroom.</div>
        </div>
        <span style={{ fontSize: 9, color: 'var(--text3)', transform: open ? 'rotate(180deg)' : 'none', display: 'inline-block', transition: 'transform .2s' }}>▼</span>
      </div>

      {open && (
        <div style={{ padding: '16px' }}>
          {/* State + fuel */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.6px', color: 'var(--text3)', marginBottom: 5 }}>Registration State</div>
              <select value={state} onChange={e => setState(e.target.value)}
                style={{ width: '100%', fontFamily: "var(--font-body)", fontSize: 13, color: 'var(--text)', background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 8, padding: '7px 10px', outline: 'none', cursor: 'pointer' }}>
                {Object.keys(STATE_RATES).map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.6px', color: 'var(--text3)', marginBottom: 5 }}>Fuel Type</div>
              <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                {FUELS.map(f => (
                  <button key={f} onClick={() => setFuel(f)}
                    style={{ fontSize: 11, fontWeight: 500, padding: '5px 10px', borderRadius: 6, border: `1px solid ${fuel === f ? 'var(--navy-border)' : 'var(--border)'}`, background: fuel === f ? 'var(--navy-light)' : 'var(--surface2)', color: fuel === f ? 'var(--navy)' : 'var(--text2)', cursor: 'pointer' }}>
                    {FUEL_LABELS[f]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Ex-showroom input */}
          <div style={{ marginBottom: 12 }}>
            <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.6px', color: 'var(--text3)', marginBottom: 5 }}>Ex-Showroom Price</div>
            <div style={{ position: 'relative', marginBottom: 6 }}>
              <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', fontFamily: "var(--font-mono)", fontSize: 13, color: 'var(--text3)', pointerEvents: 'none' }}>₹</span>
              <input type="number" defaultValue={exShow}
                onBlur={e => { const v = +e.target.value; if (!isNaN(v) && v >= 0) setExShow(v); }}
                inputMode="decimal"
                style={{ width: '100%', fontFamily: "var(--font-mono)", fontSize: 16, fontWeight: 700, color: 'var(--text)', background: 'var(--surface2)', border: '1.5px solid var(--border)', borderRadius: 8, padding: '8px 14px 8px 30px', outline: 'none', MozAppearance: 'textfield' }} />
            </div>
            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
              {QF.map(q => (
                <button key={q.val} onClick={() => setExShow(q.val)}
                  style={{ fontFamily: "var(--font-mono)", fontSize: '10.5px', padding: '3px 9px', borderRadius: 20, border: '1px solid var(--border)', background: 'var(--surface2)', color: 'var(--text2)', cursor: 'pointer' }}>
                  {q.label}
                </button>
              ))}
            </div>
          </div>

          {/* Breakdown */}
          {exShow > 0 && (
            <div style={{ background: 'var(--surface2)', borderRadius: 8, padding: '12px 14px' }}>
              {[
                { label: 'Ex-Showroom Price', val: exShow, color: 'var(--text)' },
                { label: `Road Tax (${state} · ${(rtax * 100).toFixed(0)}%)`, val: roadTax, color: 'var(--text2)' },
                { label: 'Insurance (est.)', val: insurance, color: 'var(--text2)' },
                ...(tcs > 0 ? [{ label: 'TCS (1% above ₹10L)', val: tcs, color: 'var(--text2)' }] : []),
                { label: 'Dealer / Handling / Accessories (est.)', val: dealer, color: 'var(--text2)' },
              ].map((item, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', borderBottom: '1px solid var(--border-light)', fontSize: 12.5 }}>
                  <span style={{ color: item.color }}>{item.label}</span>
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: 13, color: item.color }}>{fmtFull(item.val)}</span>
                </div>
              ))}
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, paddingTop: 8, borderTop: '2px solid var(--text)' }}>
                <span style={{ fontWeight: 600, fontSize: 13 }}>On-Road Total</span>
                <span style={{ fontFamily: "var(--font-mono)", fontSize: 16, fontWeight: 700, color: 'var(--navy)' }}>{fmtFull(onRoad)}</span>
              </div>
              {onResult && (
                <button onClick={() => onResult(onRoad)}
                  style={{ width: '100%', marginTop: 10, fontFamily: "var(--font-body)", fontSize: 13, fontWeight: 600, padding: '8px', borderRadius: 7, border: 'none', background: 'var(--navy)', color: 'var(--surface)', cursor: 'pointer' }}>
                  Use {fmtFull(onRoad)} as Car Price ↑
                </button>
              )}
              {fuel === 'ev' && (
                <div style={{ marginTop: 8, fontSize: 11, color: 'var(--green)', background: 'var(--green-dim)', border: '1px solid var(--green-border)', borderRadius: 6, padding: '6px 10px' }}>
                  ✓ EVs are exempt from road tax in most states. FAME-II subsidy may apply.
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
