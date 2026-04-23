import React, { useState, useEffect } from 'react';

const LS_KEY = 'tlg_welcome_seen_v2';

export default function WelcomeCard() {
  const [visible,    setVisible]    = useState(false);
  const [collapsing, setCollapsing] = useState(false);

  useEffect(() => {
    try { if (!localStorage.getItem(LS_KEY)) setVisible(true); } catch {}
  }, []);

  function dismiss() {
    setCollapsing(true);
    setTimeout(() => {
      setVisible(false);
      try { localStorage.setItem(LS_KEY, '1'); } catch {}
    }, 400);
  }

  if (!visible) return null;

  return (
    <div className="modal-backdrop" style={{ display: collapsing ? 'none' : undefined }}>
      <div className="modal-box" style={{ maxWidth: 640 }}>
        {/* Gradient bar */}
        <div style={{ height: 4, background: 'linear-gradient(to right, var(--navy), var(--indigo), var(--green))', opacity: 0.8 }} />

        {/* Header */}
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', padding:'22px 26px 16px', borderBottom:'1px solid var(--border)' }}>
          <div>
            <div style={{ fontSize:11, fontWeight:600, textTransform:'uppercase', letterSpacing:'1.5px', color:'var(--text3)', marginBottom:6 }}>A note before you begin</div>
            <div style={{ fontFamily:"var(--font-display)", fontSize:14, fontWeight:700, color:'var(--text)', lineHeight:1.4, maxWidth:480 }}>
              I built this because nobody taught me any of this.
            </div>
          </div>
          <button onClick={dismiss} style={{ background:'none', border:'none', fontSize:20, color:'var(--text3)', cursor:'pointer', padding:'2px 6px', lineHeight:1, flexShrink:0, marginTop:2 }}>✕</button>
        </div>

        {/* Body */}
        <div style={{ padding:'22px 26px 0', fontSize:13.5, color:'var(--text2)', lineHeight:1.85 }}>
          <p style={{ marginBottom:14 }}>
            Not in school. Not at home. Not when I got my first salary at 21 and had absolutely no idea what to do with it — save it, spend it, invest it, all of the above, none of the above. I figured it out the hard way. One bad decision, one missed opportunity, one <span style={{ color:'var(--text)', fontWeight:500 }}>"I wish I'd known this earlier"</span> at a time.
          </p>
          <p style={{ marginBottom:14 }}>
            This app is everything I wish someone had handed me then. Not just calculators — a whole way of thinking about money. The <span style={{ color:'var(--navy)', fontWeight:500 }}>planners</span> help you build toward something: a retirement that doesn't feel like a myth, a goal that actually has a number attached to it, a portfolio that isn't just vibes. The <span style={{ color:'var(--indigo)', fontWeight:500 }}>tools</span> help you make the big decisions without getting ambushed by the ones you didn't see coming — the EMI that quietly swallows your income, the credit card minimum that was designed to never end, the home loan that looks affordable until you run the real numbers.
          </p>
          <p style={{ marginBottom:14, padding:'12px 14px', background:'var(--surface2)', borderRadius:'var(--rs)', borderLeft:'3px solid var(--gold)' }}>
            It will feel like a lot the first time. That's okay. You don't need all of it today. Some of this will mean nothing to you right now — and everything to you the moment you actually need it. <span style={{ color:'var(--text)', fontWeight:500 }}>Keep it close.</span>
          </p>
          <p style={{ marginBottom:14 }}>
            This is also a living thing. It gets better when you use it, push back on it, and tell me what's missing. Every tool here started as a question someone asked. If something doesn't add up, if there's a calculator you desperately need, if anything feels off — <span style={{ color:'var(--green)', fontWeight:500 }}>you know where to find me.</span>
          </p>
        </div>

        {/* Footer */}
        <div style={{ padding:'16px 26px 22px', display:'flex', justifyContent:'space-between', alignItems:'flex-end', flexWrap:'wrap', gap:14 }}>
          <div style={{ fontSize:12.5, color:'var(--text3)', fontStyle:'italic', lineHeight:1.6, maxWidth:380 }}>
            For everyone who had no one to explain this.<br />Consider this that conversation.
          </div>
          <button onClick={dismiss}
            style={{ fontFamily:"var(--font-body)", fontSize:13, fontWeight:600, padding:'10px 22px', borderRadius:9, border:'none', background:'var(--navy)', color:'var(--navy-text)', cursor:'pointer', whiteSpace:'nowrap' }}>
            Begin →
          </button>
        </div>
      </div>
    </div>
  );
}
