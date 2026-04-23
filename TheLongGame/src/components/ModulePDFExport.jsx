import React, { useState } from 'react';
import { Download } from 'lucide-react';
import PDFPreviewModal from './PDFPreviewModal';

/**
 * ModulePDFExport — "Lock It Down" button that shows PDF preview before downloading
 * Usage: <ModulePDFExport moduleName="MFPlanner" accentColor="var(--navy)" inputs={[...]} results={[...]} />
 */
export default function ModulePDFExport({ moduleName, accentColor, inputs = [], results = [], heroValue, heroLabel }) {
  const [showPreview, setShowPreview] = useState(false);
  const today = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

  const pdfContent = (
    <div style={{ fontFamily: "var(--font-body)", color: '#1a1714', lineHeight: 1.6 }}>
      {/* Header */}
      <div style={{ marginBottom: 24, paddingBottom: 12, borderBottom: '2px solid ' + accentColor }}>
        <h1 style={{ fontFamily: "var(--font-display)", fontSize: 28, fontWeight: 800, margin: '0 0 4px', color: accentColor }}>
          {moduleName}
        </h1>
        <p style={{ margin: 0, fontSize: 11, color: '#6b6560', letterSpacing: '0.5px' }}>
          {today} · FY 2025–26
        </p>
      </div>

      {/* Hero Value */}
      {heroValue && (
        <div style={{ marginBottom: 24 }}>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 48, fontWeight: 700, color: accentColor, lineHeight: 1, marginBottom: 4 }}>
            {heroValue}
          </div>
          <p style={{ margin: 0, fontSize: 13, color: '#6b6560' }}>{heroLabel}</p>
        </div>
      )}

      {/* Inputs Section */}
      {inputs.length > 0 && (
        <div style={{ marginBottom: 24 }}>
          <h2 style={{ fontSize: 13, fontWeight: 600, textTransform: 'uppercase', color: '#1a1714', margin: '0 0 12px', letterSpacing: '0.5px' }}>
            Your Inputs
          </h2>
          <div style={{ borderTop: '1px solid #e0e0e0', paddingTop: 10 }}>
            {inputs.map((inp, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: i < inputs.length - 1 ? '1px solid #f0f0f0' : 'none' }}>
                <span style={{ fontSize: 12, color: '#6b6560' }}>{inp.label}</span>
                <span style={{ fontFamily: "var(--font-mono)", fontSize: 12, fontWeight: 500, color: '#1a1714' }}>{inp.value}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Results Section */}
      {results.length > 0 && (
        <div style={{ marginBottom: 20 }}>
          <h2 style={{ fontSize: 13, fontWeight: 600, textTransform: 'uppercase', color: '#1a1714', margin: '0 0 12px', letterSpacing: '0.5px' }}>
            Key Results
          </h2>
          <div style={{ borderTop: '1px solid #e0e0e0', paddingTop: 10 }}>
            {results.map((res, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: i < results.length - 1 ? '1px solid #f0f0f0' : 'none' }}>
                <span style={{ fontSize: 12, color: '#6b6560' }}>{res.label}</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: 12, fontWeight: 600, color: res.color || '#1a1714' }}>
                    {res.value}
                  </span>
                  {res.badge && (
                    <span style={{ fontSize: 9, fontWeight: 600, textTransform: 'uppercase', padding: '2px 8px', borderRadius: 3, background: res.badgeBg || '#f0f0f0', color: res.badgeColor || '#6b6560', letterSpacing: '0.3px' }}>
                      {res.badge}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Footer */}
      <div style={{ marginTop: 28, paddingTop: 12, borderTop: '1px solid #e0e0e0', display: 'flex', justifyContent: 'space-between', fontSize: 9, color: '#9e9890', letterSpacing: '0.3px' }}>
        <span>The Long Game ∞</span>
        <span>Locked {new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span>
      </div>
    </div>
  );

  return (
    <>
      <button
        onClick={() => setShowPreview(true)}
        title="Lock it down as a PDF"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          fontFamily: "var(--font-body)",
          fontSize: 11,
          fontWeight: 500,
          padding: '4px 10px',
          borderRadius: 20,
          border: '1px solid var(--border)',
          background: 'transparent',
          color: 'var(--text3)',
          cursor: 'pointer',
          transition: 'all .15s',
          whiteSpace: 'nowrap',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.borderColor = accentColor;
          e.currentTarget.style.color = accentColor;
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.borderColor = 'var(--border)';
          e.currentTarget.style.color = 'var(--text3)';
        }}
      >
        <Download size={11} strokeWidth={2} />
        Lock It Down
      </button>

      <PDFPreviewModal
        open={showPreview}
        onClose={() => setShowPreview(false)}
        pdfContent={pdfContent}
        moduleName={moduleName}
        accentColor={accentColor}
      />
    </>
  );
}
