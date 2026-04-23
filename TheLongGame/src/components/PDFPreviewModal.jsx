import React, { useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, Download } from 'lucide-react';

/**
 * PDFPreviewModal — Shows PDF content in a modal before downloading
 * Usage: <PDFPreviewModal open={true} onClose={() => {}} pdfContent={<div>...</div>} />
 */
export default function PDFPreviewModal({ open, onClose, pdfContent, moduleName, accentColor }) {
  const previewRef = useRef(null);

  async function handleDownload() {
    if (!previewRef.current) return;
    try {
      const { default: html2pdf } = await import('html2pdf.js');
      const element = previewRef.current;
      const opt = {
        margin: 10,
        filename: `${moduleName}-${new Date().toLocaleDateString('en-IN', { year: 'numeric', month: '2-digit', day: '2-digit' }).replace(/\//g, '-')}.pdf`,
        image: { type: 'png', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { orientation: 'portrait', unit: 'mm', format: 'a4' },
      };
      html2pdf().set(opt).from(element).save();
      onClose();
    } catch (err) {
      alert('Download failed. Please try again.');
    }
  }

  if (!open) return null;

  return createPortal(
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      background: 'var(--backdrop)', display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 99999, padding: '20px', fontFamily: "var(--font-body)", overflow: 'hidden'
    }}>
      <div style={{
        background: 'var(--surface)', borderRadius: 16, boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
        maxWidth: '800px', width: '100%', maxHeight: '85vh', display: 'flex', flexDirection: 'column', overflow: 'hidden'
      }}>
        {/* Header */}
        <div style={{
          padding: '16px 22px', borderBottom: '1px solid var(--border-light)', display: 'flex',
          justifyContent: 'space-between', alignItems: 'center'
        }}>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: accentColor }}>
            {moduleName} Report
          </h2>
          <button onClick={onClose} style={{
            background: 'none', border: 'none', cursor: 'pointer', padding: 0, color: 'var(--text3)',
            display: 'flex', alignItems: 'center', justifyContent: 'center'
          }}>
            <X size={20} strokeWidth={2} />
          </button>
        </div>

        {/* Preview Content */}
        <div style={{
          flex: 1, overflow: 'auto', padding: '20px', background: '#fff'
        }}>
          <div ref={previewRef} style={{ fontFamily: "var(--font-body)", color: '#1a1714' }}>
            {pdfContent}
          </div>
        </div>

        {/* Footer Actions */}
        <div style={{
          padding: '14px 22px', borderTop: '1px solid var(--border-light)', display: 'flex', gap: 10,
          justifyContent: 'flex-end'
        }}>
          <button onClick={onClose} style={{
            fontFamily: "var(--font-body)", fontSize: 13, fontWeight: 500, padding: '8px 16px',
            borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface2)',
            color: 'var(--text)', cursor: 'pointer', transition: 'all .15s'
          }}>
            Cancel
          </button>
          <button onClick={handleDownload} style={{
            fontFamily: "var(--font-body)", fontSize: 13, fontWeight: 600, padding: '8px 16px',
            borderRadius: 8, border: 'none', background: accentColor, color: 'var(--navy-text)',
            cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, transition: 'all .15s'
          }}>
            <Download size={13} strokeWidth={2} />
            Download PDF
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
