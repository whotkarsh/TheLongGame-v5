import React from 'react';

export default function Toggle({ label, sub, checked, onChange }) {
  return (
    <div className="toggle-row">
      <div>
        <div className="toggle-label">{label}</div>
        {sub && <div className="toggle-sub">{sub}</div>}
      </div>
      <label className="tog">
        <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} />
        <span className="tog-slider"></span>
      </label>
    </div>
  );
}
