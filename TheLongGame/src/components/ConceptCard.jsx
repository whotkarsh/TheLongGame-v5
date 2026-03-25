import React, { useState } from 'react';

export default function ConceptCard({ eyebrow = 'How this works', title, rules, footer }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="concept-card">
      <div className="concept-card-header" onClick={() => setOpen(o => !o)}>
        <div>
          <div className="concept-card-eyebrow">{eyebrow}</div>
          <div className="concept-card-title">{title}</div>
        </div>
        <span className={`concept-toggle${open ? ' open' : ''}`}>▼</span>
      </div>
      <div className={`concept-body${open ? ' open' : ''}`}>
        <div className="concept-inner">
          {rules.map((r, i) => (
            <div className="concept-rule" key={i}>
              <span className="concept-rule-icon">{i + 1}</span>
              <div className="concept-rule-text" dangerouslySetInnerHTML={{ __html: r }} />
            </div>
          ))}
          {footer && <div className="concept-footer">{footer}</div>}
        </div>
      </div>
    </div>
  );
}
