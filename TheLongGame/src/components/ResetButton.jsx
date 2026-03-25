import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';

/**
 * ResetButton — shows a small reset icon, confirms, then clears the given
 * localStorage keys and reloads the module by calling onReset().
 */
export default function ResetButton({ keys = [], onReset, label = 'Reset' }) {
  const [confirming, setConfirming] = useState(false);

  function handleClick() {
    if (!confirming) { setConfirming(true); return; }
    // Clear keys
    keys.forEach(k => { try { localStorage.removeItem(k); } catch {} });
    setConfirming(false);
    onReset?.();
  }

  return (
    <button
      onClick={handleClick}
      onBlur={() => setTimeout(() => setConfirming(false), 200)}
      title={confirming ? 'Click again to confirm reset' : label}
      style={{
        display:      'flex',
        alignItems:   'center',
        gap:          5,
        fontFamily:   "'DM Sans',sans-serif",
        fontSize:     11,
        fontWeight:   500,
        padding:      '4px 10px',
        borderRadius: 20,
        border:       `1px solid ${confirming ? 'var(--red-border)' : 'var(--border)'}`,
        background:   confirming ? 'var(--red-dim)' : 'transparent',
        color:        confirming ? 'var(--red)' : 'var(--text3)',
        cursor:       'pointer',
        transition:   'all .15s',
        whiteSpace:   'nowrap',
      }}>
      <RotateCcw size={11} strokeWidth={2} />
      {confirming ? 'Confirm?' : label}
    </button>
  );
}
