import React, { useState, useRef } from 'react';
import { GUIDE_LESSONS } from '../utils/constants';

export default function GuideModal({ onClose }) {
  const [idx, setIdx] = useState(0);
  const contentRef = useRef(null);
  const lesson = GUIDE_LESSONS[idx];
  const progress = ((idx + 1) / GUIDE_LESSONS.length) * 100;

  function goTo(i) {
    setIdx(i);
    // Scroll content area back to top
    if (contentRef.current) contentRef.current.scrollTop = 0;
  }

  return (
    <div className="modal-backdrop guide-backdrop" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-box guide-sheet" style={{ maxWidth: 720, display:'flex', flexDirection:'column', maxHeight:'88dvh' }}>

        {/* Drag handle — visible on mobile only */}
        <div className="guide-sheet-handle" aria-hidden="true">
          <div style={{ width:36, height:4, borderRadius:2, background:'var(--border)', margin:'0 auto' }} />
        </div>

        {/* Header */}
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', padding:'20px 22px 16px', borderBottom:'1px solid var(--border)', flexShrink:0 }}>
          <div>
            <div style={{ fontFamily:"var(--font-display)", fontSize:18, fontWeight:800, color:'var(--text)' }}>What They Should've Taught You ✦</div>
            <div style={{ fontSize:11.5, color:'var(--text3)', marginTop:3 }}>Personal finance, explained like your smartest friend who actually reads the gazette.</div>
          </div>
          <button onClick={onClose} className="guide-close-btn" style={{ background:'none', border:'none', fontSize:20, color:'var(--text3)', cursor:'pointer', padding:'2px 6px', lineHeight:1, flexShrink:0, marginTop:2 }}>✕</button>
        </div>

        {/* Chapter pills */}
        <div style={{ padding:'12px 22px', borderBottom:'1px solid var(--border)', background:'var(--surface2)', flexShrink:0 }}>
          <div className="guide-pills-row" style={{ display:'flex', flexWrap:'wrap', gap:6 }}>
            {GUIDE_LESSONS.map((l, i) => (
              <button key={i} onClick={() => goTo(i)} className="guide-pill" data-active={i === idx ? 'true' : 'false'}
                style={{
                  fontFamily: "var(--font-body)", fontSize: '11px', fontWeight: 500,
                  padding: '5px 11px', borderRadius: 20,
                  border: `1px solid ${i === idx ? l.color + '80' : 'var(--border)'}`,
                  background: i === idx ? l.color + '22' : 'var(--surface)',
                  color: i === idx ? l.color : 'var(--text2)',
                  cursor: 'pointer', transition: 'all .2s',
                  display: 'inline-flex', alignItems: 'center', gap: 5,
                }}>
                <span style={{ fontSize: 10 }}>{l.icon}</span>
                <span>{l.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Progress bar */}
        <div style={{ height:3, background:'var(--border)', flexShrink:0 }}>
          <div style={{ height:3, background:'var(--navy)', width:progress+'%', transition:'width .4s cubic-bezier(.4,0,.2,1)' }} />
        </div>

        {/* Content — scrollable, takes remaining space */}
        <div ref={contentRef} style={{ padding:'22px 22px 20px', overflowY:'auto', flex:1, WebkitOverflowScrolling:'touch' }}>
          <div style={{ fontFamily:"var(--font-display)", fontSize:17, fontWeight:800, color:'var(--text)', marginBottom:4, lineHeight:1.3 }}>
            {lesson.title}
          </div>
          <div style={{ fontSize:12, color:'var(--text3)', marginBottom:18, fontStyle:'italic' }}>{lesson.tagline}</div>
          <div className="guide-body-text" style={{ fontSize:13.5, color:'var(--text2)', lineHeight:1.85 }}
            dangerouslySetInnerHTML={{ __html: lesson.content }} />
        </div>

        {/* Footer nav — stacks on mobile */}
        <div style={{ padding:'14px 22px 18px', borderTop:'1px solid var(--border)', flexShrink:0 }}>
          {/* Page counter */}
          <div style={{ fontSize:11, color:'var(--text3)', marginBottom:10, textAlign:'center' }}>
            {idx + 1} / {GUIDE_LESSONS.length}
          </div>
          {/* Buttons */}
          <div style={{ display:'flex', gap:8, justifyContent:'center', flexWrap:'wrap' }}>
            {idx > 0 && (
              <button onClick={() => goTo(idx - 1)} className="guide-nav-secondary"
                style={{ fontFamily:"var(--font-body)", fontSize:12.5, fontWeight:500, padding:'9px 18px', borderRadius:'var(--rs)', border:'1px solid var(--border)', background:'var(--surface2)', color:'var(--text2)', cursor:'pointer', flex:'1 1 auto', maxWidth:220 }}>
                ← {GUIDE_LESSONS[idx-1].label}
              </button>
            )}
            {idx < GUIDE_LESSONS.length - 1 ? (
              <button onClick={() => goTo(idx + 1)} className="guide-nav-primary"
                style={{ fontFamily:"var(--font-body)", fontSize:12.5, fontWeight:500, padding:'9px 18px', borderRadius:'var(--rs)', border:'none', background:'var(--navy)', color:'var(--surface)', cursor:'pointer', flex:'1 1 auto', maxWidth:220 }}>
                {GUIDE_LESSONS[idx+1].label} →
              </button>
            ) : (
              <button onClick={onClose} className="guide-nav-primary"
                style={{ fontFamily:"var(--font-body)", fontSize:12.5, fontWeight:500, padding:'9px 18px', borderRadius:'var(--rs)', border:'none', background:'var(--navy)', color:'var(--surface)', cursor:'pointer', flex:'1 1 auto', maxWidth:220 }}>
                Done ✓
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}

