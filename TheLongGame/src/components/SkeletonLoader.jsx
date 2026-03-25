import React, { useState, useEffect } from 'react';

// A single shimmering block
function SkeletonBlock({ width = '100%', height = 16, radius = 6, style = {} }) {
  return (
    <div className="skeleton-block" style={{ width, height, borderRadius: radius, ...style }} />
  );
}

// Mimics the rough shape of any module: concept card + two input cards + a chart card
function SkeletonLayout() {
  return (
    <div className="skeleton-wrap">

      {/* Concept card */}
      <div className="skeleton-card" style={{ marginBottom: 18 }}>
        <SkeletonBlock height={13} width="60%" />
        <SkeletonBlock height={10} width="85%" style={{ marginTop: 10 }} />
        <SkeletonBlock height={10} width="70%" style={{ marginTop: 8 }} />
      </div>

      {/* Two input cards side by side */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18, marginBottom: 18 }}>
        {[0, 1].map(i => (
          <div key={i} className="skeleton-card">
            <SkeletonBlock height={12} width="50%" style={{ marginBottom: 16 }} />
            {[80, 65, 75, 55].map((w, j) => (
              <div key={j} style={{ marginBottom: 14 }}>
                <SkeletonBlock height={9} width={`${w}%`} style={{ marginBottom: 6 }} />
                <SkeletonBlock height={5} radius={3} />
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* KPI strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12, marginBottom: 18 }}>
        {[0,1,2,3].map(i => (
          <div key={i} className="skeleton-card" style={{ padding: '14px 16px' }}>
            <SkeletonBlock height={9} width="60%" style={{ marginBottom: 8 }} />
            <SkeletonBlock height={20} width="80%" />
          </div>
        ))}
      </div>

      {/* Chart card */}
      <div className="skeleton-card">
        <SkeletonBlock height={12} width="40%" style={{ marginBottom: 16 }} />
        <SkeletonBlock height={200} radius={8} />
      </div>

    </div>
  );
}

// Wraps children — shows skeleton for `delay` ms, then fades in real content
export default function SkeletonLoader({ children, delay = 600 }) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setReady(true), delay);
    return () => clearTimeout(t);
  }, [delay]);

  return (
    <>
      {!ready && <SkeletonLayout />}
      <div style={{
        opacity:    ready ? 1 : 0,
        transition: ready ? 'opacity .25s ease' : 'none',
        display:    ready ? 'block' : 'none',
      }}>
        {children}
      </div>
    </>
  );
}
