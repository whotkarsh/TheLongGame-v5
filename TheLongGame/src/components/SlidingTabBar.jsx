import React, { useRef, useEffect, useState } from 'react';

/**
 * SlidingTabBar — renders a tab bar where the active indicator
 * slides smoothly to the active tab instead of jumping.
 */
export default function SlidingTabBar({ tabs, activeId, onSelect, className = '', renderTab }) {
  const containerRef = useRef(null);
  const btnRefs      = useRef({});
  const [pill, setPill] = useState({ left: 0, width: 0, top: 0, height: 0, ready: false });

  useEffect(() => {
    const btn = btnRefs.current[activeId];
    const container = containerRef.current;
    if (!btn || !container) return;

    const bRect = btn.getBoundingClientRect();
    const cRect = container.getBoundingClientRect();

    setPill({
      left:   bRect.left - cRect.left + container.scrollLeft,
      top:    bRect.top  - cRect.top,
      width:  bRect.width,
      height: bRect.height,
      ready:  true,
    });

    // Scroll active pill into centre of the strip (mobile horizontal scroll)
    const scrollTarget = btn.offsetLeft - container.offsetWidth / 2 + btn.offsetWidth / 2;
    container.scrollTo({ left: scrollTarget, behavior: 'smooth' });
  }, [activeId, tabs]);

  return (
    <div
      ref={containerRef}
      className={className}
      style={{ position: 'relative' }}
    >
      {/* Sliding background pill */}
      {pill.ready && (
        <div style={{
          position:     'absolute',
          left:         pill.left,
          top:          pill.top,
          width:        pill.width,
          height:       pill.height,
          borderRadius: 9,
          background:   'var(--surface)',
          boxShadow:    '0 1px 4px rgba(0,0,0,0.1)',
          transition:   'left .22s cubic-bezier(.4,0,.2,1), top .22s cubic-bezier(.4,0,.2,1), width .22s cubic-bezier(.4,0,.2,1)',
          pointerEvents: 'none',
          zIndex:       0,
        }} />
      )}

      {/* Tab buttons */}
      {tabs.map(tab => (
        <button
          key={tab.id}
          ref={el => { btnRefs.current[tab.id] = el; }}
          data-tour={tab.tourId || `mode-${tab.id}`}
          className={`mode-btn${activeId === tab.id ? ' active' : ''}`}
          onClick={() => onSelect(tab.id)}
          style={{ position: 'relative', zIndex: 1, background: 'transparent', boxShadow: 'none' }}
        >
          {renderTab(tab, activeId === tab.id)}
        </button>
      ))}
    </div>
  );
}
