import React, { useState, useEffect, useCallback } from 'react';

const TOUR_STEPS = [
  {
    target:   null,
    title:    'Hello, overachiever. ✦',
    body:     "Congratulations. You've found the spreadsheet that replaced your CA's opinion. Don't tell them.",
  },
  {
    target:   '[data-tour="tax-slab"]',
    title:    'Set your tax slab first.',
    body:     "The government's cut. Set it once, cry about it once, then let the tool silently optimise around it.",
  },
  {
    target:   '[data-tour="mode-mf"]',
    title:    'Make It Grow ✦',
    body:     "SIPs. Step-ups. Lumpsum. LTCG harvesting. Basically a gym membership your money will actually use.",
  },
  {
    target:   '[data-tour="mode-nps"]',
    title:    "When I'm 60 ✦",
    body:     "Future you is going to want chai money. This tab makes sure they have it — modelled off the actual PFRDA gazette, not vibes.",
  },
  {
    target:   '[data-tour="mode-goal"]',
    title:    'I Have a Dream ✦',
    body:     "House. Kid's MBA. Early retirement. Type in the dream, get back a number. No motivational poster required.",
  },
  {
    target:   '[data-tour="mode-health"]',
    title:    'Is It Healthy? ✦',
    body:     "Pick a risk profile. Get a health score. Try not to take the diagnosis personally.",
  },
  {
    target:   '[data-tour="mode-ef"]',
    title:    'Productive Paranoia ✦',
    body:     "This one's for the 3am 'what if I lose my job' thoughts. Fund it well and sleep like someone who has their life together.",
  },
  {
    target:   '[data-tour="tier-tools"]',
    title:    'The Toolkit ✦',
    body:     "A growing collection of standalone calculators and sandboxes. Separate from the planners so they stay out of each other's way.",
  },
  {
    target:   '[data-tour="btn-guide"]',
    title:    "What They Should've Taught You ✦",
    body:     "13 chapters of personal finance explained like your smartest friend who actually reads the gazette. No jargon, no judgement.",
  },
  {
    target:   '[data-tour="btn-snapshot"]',
    title:    'Show me the money ✦',
    body:     "Six gorgeous cards. Your money, looking better than it has any right to. Screenshot worthy.",
  },
];

const PAD = 10;

export default function TourOverlay({ onEnd }) {
  const [step,      setStep]      = useState(0);
  const [spotlight, setSpotlight] = useState(null);
  const [ttTop,     setTtTop]     = useState(null); // null = vertically centred

  const current = TOUR_STEPS[step];
  const total   = TOUR_STEPS.length;

  const computeLayout = useCallback((s) => {
    const st = TOUR_STEPS[s];

    if (!st.target) {
      setSpotlight(null);
      setTtTop(null);
      return;
    }

    const el = document.querySelector(st.target);
    if (!el) {
      setSpotlight(null);
      setTtTop(null);
      return;
    }

    el.scrollIntoView({ block: 'center', behavior: 'smooth' });

    const delay = /iPhone|iPad|iPod/.test(navigator.userAgent) ? 700 : 400;
    setTimeout(() => {
      const r  = el.getBoundingClientRect();
      const vh = window.innerHeight;

      setSpotlight({
        top:    r.top    - PAD,
        left:   r.left   - PAD,
        width:  r.width  + PAD * 2,
        height: r.height + PAD * 2,
      });

      // Tooltip height estimate
      const ttH = 290;
      const spaceBelow = vh - r.bottom - PAD - 16;
      const spaceAbove = r.top - PAD - 16;

      let top;
      if (spaceBelow >= ttH) {
        top = r.bottom + PAD + 16;
      } else if (spaceAbove >= ttH) {
        top = r.top - PAD - 16 - ttH;
      } else {
        // Not enough room either side — centre vertically
        top = Math.max(16, (vh - ttH) / 2);
      }

      // Hard clamp
      top = Math.max(8, Math.min(top, vh - ttH - 8));
      setTtTop(top);
    }, delay);
  }, []);

  useEffect(() => { computeLayout(step); }, [step, computeLayout]);

  // Keyboard nav
  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'ArrowRight' || e.key === 'Enter') next();
      if (e.key === 'ArrowLeft') prev();
      if (e.key === 'Escape') onEnd();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [step]);

  // Lock scroll
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  function next() { if (step + 1 >= total) { onEnd(); return; } setStep(s => s + 1); }
  function prev() { if (step > 0) setStep(s => s - 1); }

  // Tooltip position — always inset 16px left+right, never pixel-left
  const tooltipStyle = {
    position:   'fixed',
    zIndex:     20001,
    left:       16,
    right:      16,
    // vertical: centred if no target, otherwise computed
    ...(ttTop === null
      ? { top: '50%', transform: 'translateY(-50%)' }
      : { top: ttTop }
    ),
    background:    'var(--surface)',
    borderRadius:  'var(--r)',
    boxShadow:     '0 24px 64px rgba(0,0,0,0.28)',
    padding:       '22px 22px 16px',
    pointerEvents: 'all',
    animation:     'popIn .3s cubic-bezier(.34,1.56,.64,1) forwards',
    boxSizing:     'border-box',
  };

  const vw = window.innerWidth;
  const vh = window.innerHeight;

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 20000, pointerEvents: 'none' }}>

      {/* Overlay */}
      <svg width={vw} height={vh} viewBox={`0 0 ${vw} ${vh}`}
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        xmlns="http://www.w3.org/2000/svg">
        <defs>
          <mask id="tour-mask">
            <rect width="100%" height="100%" fill="white" />
            {spotlight && (
              <rect x={spotlight.left} y={spotlight.top}
                width={spotlight.width} height={spotlight.height}
                rx={10} fill="black" />
            )}
          </mask>
        </defs>
        <rect width="100%" height="100%" fill="var(--overlay-dark)" mask="url(#tour-mask)" />
      </svg>

      {/* Spotlight border */}
      {spotlight && (
        <div style={{
          position: 'absolute',
          top: spotlight.top, left: spotlight.left,
          width: spotlight.width, height: spotlight.height,
          borderRadius: 10,
          border: '2px solid var(--gold)',
          boxShadow: '0 0 0 4px var(--gold-dim)',
          pointerEvents: 'none',
          transition: 'all .4s cubic-bezier(.4,0,.2,1)',
        }} />
      )}

      {/* Tooltip — always stays within left:16 right:16 */}
      <div style={tooltipStyle}>

        {/* Counter + close */}
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:10 }}>
          <span style={{ fontFamily:"var(--font-mono)", fontSize:11, color:'var(--text3)' }}>
            {String(step+1).padStart(2,'0')} / {String(total).padStart(2,'0')}
          </span>
          <button onClick={onEnd} className="tour-close-btn"
            style={{ background:'none', border:'none', cursor:'pointer', color:'var(--text3)', fontSize:18, lineHeight:1, padding:'0 2px' }}>✕</button>
        </div>

        {/* Title */}
        <div style={{ fontFamily:"var(--font-display)", fontSize:16, fontWeight:700, color:'var(--text)', marginBottom:8, lineHeight:1.3 }}>
          {current.title}
        </div>

        {/* Body */}
        <div style={{ fontSize:13, color:'var(--text2)', lineHeight:1.65, marginBottom:18 }}>
          {current.body}
        </div>

        {/* Dots */}
        <div style={{ display:'flex', gap:5, marginBottom:16 }}>
          {Array.from({ length: total }, (_, i) => (
            <div key={i} onClick={() => setStep(i)} className="tour-dot" style={{
              width:  i === step ? 18 : 6, height: 6,
              borderRadius: 3, cursor: 'pointer',
              background: i === step ? 'var(--navy)' : i < step ? 'var(--navy-border)' : 'var(--border)',
              transition: 'all .25s',
            }} />
          ))}
        </div>

        {/* Buttons */}
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
          <button onClick={onEnd} className="tour-skip-btn"
            style={{ fontFamily:"var(--font-body)", fontSize:13, color:'var(--text3)', background:'none', border:'none', cursor:'pointer', padding:0 }}>
            Skip tour
          </button>
          <div style={{ display:'flex', gap:8 }}>
            {step > 0 && (
              <button onClick={prev} className="tour-back-btn"
                style={{ fontFamily:"var(--font-body)", fontSize:13, fontWeight:500, padding:'8px 16px', borderRadius:9, border:'1px solid var(--border)', background:'transparent', color:'var(--text2)', cursor:'pointer' }}>
                ← Back
              </button>
            )}
            <button onClick={next} className="tour-next-btn"
              style={{ fontFamily:"var(--font-body)", fontSize:13, fontWeight:600, padding:'8px 20px', borderRadius:9, border:'none', background:'var(--navy)', color:'var(--surface)', cursor:'pointer' }}>
              {step + 1 >= total ? 'Done ✓' : 'Next →'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
