import React, { useState, useEffect } from 'react';

export default function SliderControl({
  label, min, max, step, value, onChange,
  sliderClass = '', unit = '', suffix = '',
  hint,
}) {
  // Local string state so user can type freely without clamping mid-input
  const [raw, setRaw] = useState(String(value));

  // Keep raw in sync when parent value changes (e.g. reset)
  useEffect(() => {
    setRaw(String(value));
  }, [value]);

  // Slider always clamped to min/max
  const sliderValue = Math.min(max, Math.max(min, parseFloat(raw) || min));

  function handleSlider(e) {
    const v = parseFloat(e.target.value);
    setRaw(String(v));
    onChange(v);
  }

  function handleNumChange(e) {
    // Allow free typing — just update the local string
    setRaw(e.target.value);
  }

  function handleNumBlur() {
    const v = parseFloat(raw);
    if (isNaN(v) || raw.trim() === '') {
      // Reset to current value if empty/invalid
      setRaw(String(value));
    } else {
      setRaw(String(v));
      onChange(v); // Pass the actual typed number, no clamping
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter') e.target.blur();
  }

  return (
    <div className="ctrl-row">
      <div className="ctrl-top">
        <span className="ctrl-label">{label}</span>
        <input
          type="number"
          className="ctrl-num"
          step={step}
          value={raw}
          onChange={handleNumChange}
          onBlur={handleNumBlur}
          onKeyDown={handleKeyDown}
          inputMode="decimal"
        />
      </div>
      <input
        type="range"
        className={sliderClass}
        min={min} max={max} step={step}
        value={sliderValue}
        onChange={handleSlider}
      />
      {hint && <div style={{ fontSize:'10.5px', color:'var(--text3)', marginTop:3 }}>{hint}</div>}
    </div>
  );
}
