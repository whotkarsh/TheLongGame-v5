import React, { useState } from 'react';
import { useIsMobile } from '../hooks/useIsMobile';

const WEB3FORMS_KEY = '35b7c160-eb37-4a0a-ae79-048f62b333d6';

const CATEGORIES = [
  { id: 'bug',        label: '🐛 Bug',       placeholder: "What went wrong? What did you expect to happen?" },
  { id: 'suggestion', label: '💡 Suggestion', placeholder: "Tell me what's on your mind — what tool, what situation, what you wished it did differently. Write like you're explaining it over coffee. The more specific, the more useful." },
  { id: 'question',   label: '❓ Question',   placeholder: "What are you trying to figure out?" },
  { id: 'other',      label: '✦ Other',       placeholder: "What's on your mind?" },
];

const BubbleIcon = ({ size = 16, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
  </svg>
);

export default function FeedbackWidget({ currentTool, externalOpen, onExternalOpen, onExternalClose }) {
  const [internalOpen, setInternalOpen] = useState(false);
  const [category, setCategory] = useState('suggestion');
  const [message,  setMessage]  = useState('');
  const [email,    setEmail]    = useState('');
  const [status,   setStatus]   = useState('idle');
  const isMobile = useIsMobile(768);

  const open = externalOpen !== undefined ? externalOpen : internalOpen;

  function handleOpen() {
    if (onExternalOpen) onExternalOpen();
    else setInternalOpen(true);
  }

  function handleClose() {
    onExternalClose?.();
    setInternalOpen(false);
    setTimeout(() => { setStatus('idle'); setMessage(''); setEmail(''); setCategory('suggestion'); }, 300);
  }

  async function handleSubmit() {
    if (!message.trim()) return;
    setStatus('sending');
    try {
      const cat = CATEGORIES.find(c => c.id === category);
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          access_key: WEB3FORMS_KEY,
          subject: `[The Long Game] ${cat.label} — ${currentTool}`,
          from_name: 'The Long Game App',
          email: 'utkarshh.gautam@gmail.com',
          reply_to: email.trim() || 'noreply@thelongame.com',
          tool: currentTool,
          category: cat.label,
          message: message.trim(),
          user_email: email.trim() || 'anonymous',
        }),
      });
      const data = await res.json();
      setStatus(data.success ? 'sent' : 'error');
    } catch (err) {
      setStatus('error');
    }
  }

  const cat = CATEGORIES.find(c => c.id === category);

  // Input base — 11px on mobile, 12px on desktop
  const inputBase = {
    width: '100%', boxSizing: 'border-box', outline: 'none',
    fontFamily: "var(--font-body)",
    fontSize: isMobile ? 11 : 12,
    lineHeight: 1.5,
    color: 'var(--text)', background: 'var(--surface2)',
    border: '1px solid var(--border)', borderRadius: 'var(--rs)',
    transition: 'border-color .15s',
  };

  return (
    <>
      {/* Desktop-only floating pill */}
      <button
        onClick={() => handleOpen()}
        className="feedback-fab"
        title="Send feedback"
        style={{
          position: 'fixed', bottom: 24, right: 24, zIndex: 9000,
          display: 'flex', alignItems: 'center', gap: 6,
          padding: '7px 14px', borderRadius: 24,
          border: '1px solid var(--navy-border)',
          background: 'var(--navy-dim)', color: 'var(--navy)',
          fontSize: 11.5, fontFamily: "var(--font-body)", fontWeight: 500,
          cursor: 'pointer', boxShadow: '0 4px 16px rgba(0,0,0,0.10)',
          transition: 'all .2s', whiteSpace: 'nowrap',
        }}
        onMouseEnter={e => { e.currentTarget.style.background='var(--navy)'; e.currentTarget.style.color='var(--navy-text)'; }}
        onMouseLeave={e => { e.currentTarget.style.background='var(--navy-dim)'; e.currentTarget.style.color='var(--navy)'; }}
      >
        <BubbleIcon size={12} /> Feedback
      </button>

      {/* Backdrop */}
      {open && (
        <div onClick={handleClose}
          style={{ position:'fixed', inset:0, zIndex:9001, background:'var(--backdrop)', backdropFilter:'blur(3px)' }} />
      )}

      {/* Modal */}
      {open && (
        <div style={{
          position: 'fixed', zIndex: 9002,
          ...(isMobile
            ? { left: 12, right: 12, bottom: 'max(76px, calc(68px + env(safe-area-inset-bottom,0px)))' }
            : { bottom: 76, right: 24, width: 340 }
          ),
          background: 'var(--surface)',
          borderRadius: 'var(--r)',
          boxShadow: '0 8px 32px rgba(0,0,0,0.12), 0 24px 64px rgba(0,0,0,0.14)',
          border: '1px solid var(--border-light)',
          padding: isMobile ? '14px 14px 12px' : '18px 18px 14px',
          animation: 'feedbackIn .3s cubic-bezier(.34,1.26,.64,1) forwards',
        }}>

          {status === 'sent' ? (
            /* ── Success ── */
            <div style={{ textAlign:'center', padding:'8px 0' }}>
              <div style={{ fontSize:28, marginBottom:8, color:'var(--green)' }}>✓</div>
              <div style={{ fontFamily:"var(--font-display)", fontSize:14, fontWeight:700, color:'var(--text)', marginBottom:5 }}>
                Sent. Thank you.
              </div>
              <div style={{ fontSize:11, color:'var(--text2)', marginBottom:16, lineHeight:1.6 }}>
                Your feedback helps make this better for everyone.
              </div>
              <button onClick={handleClose}
                style={{ fontFamily:"var(--font-body)", fontSize:11.5, fontWeight:600, padding:'7px 20px', borderRadius:9, border:'none', background:'var(--navy)', color:'var(--navy-text)', cursor:'pointer' }}>
                Close
              </button>
            </div>

          ) : (<>
            {/* ── Header ── */}
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:10 }}>
              <div>
                <div style={{ display:'flex', alignItems:'center', gap:6, marginBottom:2 }}>
                  <BubbleIcon size={13} color="var(--navy)" />
                  <span style={{ fontFamily:"var(--font-display)", fontSize:13, fontWeight:700, color:'var(--text)' }}>
                    Help make this better
                  </span>
                </div>
                <div style={{ fontSize:9.5, color:'var(--text3)', paddingLeft:19 }}>
                  {currentTool} · goes directly to Utkarsh
                </div>
              </div>
              <button onClick={handleClose}
                style={{ background:'none', border:'none', cursor:'pointer', color:'var(--text3)', fontSize:15, lineHeight:1, padding:'1px 3px', marginTop:1 }}>
                ✕
              </button>
            </div>

            {/* ── Divider ── */}
            <div style={{ height:1, background:'var(--border-light)', marginBottom:10 }} />

            {/* ── Category pills ── */}
            <div style={{ display:'flex', gap:4, flexWrap:'wrap', marginBottom:10 }}>
              {CATEGORIES.map(c => (
                <button key={c.id} onClick={() => setCategory(c.id)}
                  style={{
                    fontFamily: "var(--font-body)", fontSize: 10, fontWeight: 500,
                    padding: '3px 8px', borderRadius: 20, cursor: 'pointer', transition: 'all .15s',
                    border: `1px solid ${category===c.id ? 'var(--navy-border)' : 'var(--border)'}`,
                    background: category===c.id ? 'var(--navy-light)' : 'transparent',
                    color: category===c.id ? 'var(--navy)' : 'var(--text3)',
                  }}>
                  {c.label}
                </button>
              ))}
            </div>

            {/* ── Textarea ── */}
            <textarea
              value={message}
              onChange={e => setMessage(e.target.value)}
              placeholder={cat.placeholder}
              rows={isMobile ? 3 : 4}
              style={{ ...inputBase, padding: '7px 9px', resize: 'none', marginBottom: 6 }}
              onFocus={e => e.target.style.borderColor = 'var(--navy-border)'}
              onBlur={e  => e.target.style.borderColor = 'var(--border)'}
            />

            {/* ── Email ── */}
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="Email (optional)"
              style={{ ...inputBase, padding: '6px 9px', marginBottom: 10 }}
              onFocus={e => e.target.style.borderColor = 'var(--navy-border)'}
              onBlur={e  => e.target.style.borderColor = 'var(--border)'}
            />

            {status === 'error' && (
              <div style={{ fontSize: 10.5, color: 'var(--red)', marginBottom: 7 }}>
                Something went wrong. Try again.
              </div>
            )}

            {/* ── Send ── */}
            <button
              onClick={handleSubmit}
              disabled={!message.trim() || status === 'sending'}
              style={{
                width: '100%',
                fontFamily: "var(--font-body)", fontSize: 13, fontWeight: 600,
                padding: '8px', borderRadius: 8, border: 'none', transition: 'all .15s',
                background: !message.trim() || status==='sending' ? 'var(--surface2)' : 'var(--navy)',
                color: !message.trim() || status==='sending' ? 'var(--text3)' : 'var(--navy-text)',
                cursor: !message.trim() || status==='sending' ? 'default' : 'pointer',
              }}>
              {status === 'sending' ? 'Sending…' : 'Send ✦'}
            </button>
          </>)}
        </div>
      )}
    </>
  );
}
