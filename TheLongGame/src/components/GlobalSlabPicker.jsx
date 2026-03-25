import React from 'react';
import { useApp } from '../hooks/useAppState';

const SLABS = [5, 10, 15, 20, 25, 30];

export default function GlobalSlabPicker() {
  const { globalSlabRate, setGlobalSlabRate } = useApp();
  const active = Math.round(globalSlabRate * 100);

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20, flexWrap: 'wrap',
    }}>
      <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--text2)', flexShrink: 0 }}>
        Income tax slab:
      </span>
      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
        {SLABS.map(s => {
          const isActive = s === active;
          return (
            <button
              key={s}
              onClick={() => setGlobalSlabRate(s / 100)}
              style={{
                fontFamily: "'DM Sans',sans-serif",
                fontSize: '11.5px',
                fontWeight: 500,
                padding: '4px 12px',
                borderRadius: 20,
                border: `1px solid ${isActive ? 'var(--navy-border)' : 'var(--border)'}`,
                background: isActive ? 'var(--navy-light)' : 'var(--surface2)',
                color: isActive ? 'var(--navy)' : 'var(--text2)',
                cursor: 'pointer',
                transition: 'all .15s',
              }}>
              {s}%
            </button>
          );
        })}
      </div>
      <span style={{ fontSize: 11, color: 'var(--text3)' }}>
        Used in harvest calculator, NPS savings &amp; debt fund notes
      </span>
    </div>
  );
}
