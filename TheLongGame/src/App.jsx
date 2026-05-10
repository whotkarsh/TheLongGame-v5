import React, { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { TrendingUp, Hourglass, Flag, Umbrella, Shield, PieChart, Home, Car, Scissors, CreditCard, ArrowUpRight, Rocket, Calculator, Compass, RotateCcw, BookOpen, Download, Settings, Sun, Moon, Layers, Wrench } from 'lucide-react';
import { AppProvider, useApp } from './hooks/useAppState';

const LUCIDE_MAP = { TrendingUp, Hourglass, Flag, Umbrella, Shield, PieChart, Home, Car, Scissors, CreditCard, ArrowUpRight, Rocket, Calculator };
function ModeIcon({ name, size = 16, ...props }) {
  const Comp = LUCIDE_MAP[name];
  return Comp ? <Comp size={size} strokeWidth={1.75} {...props} /> : null;
}
import WelcomeCard from './components/WelcomeCard';
import GuideModal from './components/GuideModal';
import SkeletonLoader, { SkeletonLayout } from './components/SkeletonLoader';
import TourOverlay from './components/TourOverlay';
import SlidingTabBar from './components/SlidingTabBar';
import FeedbackWidget from './components/FeedbackWidget';
import GlobalSlabPicker from './components/GlobalSlabPicker';
const MFPlanner     = lazy(() => import('./modules/planners/MFPlanner'));
const NPSPlanner    = lazy(() => import('./modules/planners/NPSPlanner'));
const GoalPlanner   = lazy(() => import('./modules/planners/GoalPlanner'));
const EmergencyFund = lazy(() => import('./modules/planners/EmergencyFund'));
const InsuranceCalc = lazy(() => import('./modules/planners/InsuranceCalc'));
const BudgetArchitect = lazy(() => import('./modules/tools/BudgetArchitect'));
const CarFinances     = lazy(() => import('./modules/tools/CarFinances'));
const CreditCardTrap  = lazy(() => import('./modules/tools/CreditCardTrap'));
const DebtStrategies  = lazy(() => import('./modules/tools/DebtStrategies'));
const HomeBuying      = lazy(() => import('./modules/tools/HomeBuying'));
const LoanPrepay      = lazy(() => import('./modules/tools/LoanPrepay'));
const FIRECalculator  = lazy(() => import('./modules/tools/FIRECalculator'));
const TaxCalculator   = lazy(() => import('./modules/planners/TaxCalculator'));
import { PLANNER_MODES, TOOLS_MODES, CURRENT_FY } from './utils/constants';

const MODULE_MAP = {
  mf:     { component: MFPlanner,       tier: 'planners', subtitle: 'Moneyball · SIP & Lumpsum Planner · FY 2025–26' },
  nps:    { component: NPSPlanner,      tier: 'planners', subtitle: 'Succession · NPS Retirement Planner · FY 2025–26' },
  goal:   { component: GoalPlanner,     tier: 'planners', subtitle: 'The Bucket List · Goal-Based SIP Planner · FY 2025–26' },
  ef:     { component: EmergencyFund,   tier: 'planners', subtitle: 'The Martian · Emergency Fund Calculator · FY 2025–26' },
  ins:    { component: InsuranceCalc,   tier: 'planners', subtitle: 'The Umbrella Academy · Insurance Calculator · FY 2025–26' },
  budget: { component: BudgetArchitect, tier: 'tools',    subtitle: 'Confessions of a Shopaholic · Salary Sandbox · FY 2025–26' },
  home:   { component: HomeBuying,      tier: 'tools',    subtitle: 'The Money Pit · Home Buying Planner · FY 2025–26' },
  car:    { component: CarFinances,     tier: 'tools',    subtitle: 'Fast & Furious · 20-4-10 Rule · FY 2025–26' },
  loan:   { component: LoanPrepay,      tier: 'tools',    subtitle: 'Kill Bill · Prepay vs Invest · FY 2025–26' },
  cc:     { component: CreditCardTrap,  tier: 'tools',    subtitle: 'Liar Liar · Credit Card True Cost · FY 2025–26' },
  debt:   { component: DebtStrategies,  tier: 'tools',    subtitle: 'Prison Break · Avalanche vs Snowball · FY 2025–26' },
  fire:   { component: FIRECalculator,  tier: 'tools',    subtitle: 'Office Space · FIRE Calculator · FY 2025–26' },
  tax:    { component: TaxCalculator,   tier: 'planners', subtitle: 'The Accountant · New vs Old Regime · FY 2025–26 & 2026–27' },
};

import { getMarginalSlab, getSlabLabel } from './utils/finance';

const SLABS = [5, 10, 15, 20, 25, 30];
function SlabPicker() {
  const { globalSlabRate, setGlobalSlabRate, regime, setRegime, annualIncome, setAnnualIncome } = useApp();
  const active = Math.round(globalSlabRate * 100);
  const [incomeRaw, setIncomeRaw] = React.useState(annualIncome > 0 ? String(annualIncome) : '');

  // Auto-update slab when income changes
  const handleIncome = (val) => {
    setIncomeRaw(val);
    const n = parseFloat(val);
    if (!isNaN(n) && n > 0) {
      setAnnualIncome(n);
      const rate = getMarginalSlab(n, regime);
      setGlobalSlabRate(rate || 0.30);
    }
  };

  const slabInfo = annualIncome > 0 ? getSlabLabel(annualIncome, regime) : null;

  return (
    <div>
      {/* Regime toggle */}
      <div style={{ display:'flex', gap:6, marginBottom:16 }}>
        {[['new','New Regime'],['old','Old Regime']].map(([id,lbl]) => (
          <button key={id} onClick={() => {
            setRegime(id);
            if (annualIncome > 0) {
              const rate = getMarginalSlab(annualIncome, id);
              setGlobalSlabRate(rate || 0.30);
            }
          }}
            className="regime-btn"
            data-active={regime===id?'true':'false'}
            style={{
              flex:1, fontFamily:"var(--font-body)", fontSize:13, fontWeight:500,
              padding:'9px', borderRadius:'var(--rs)', cursor:'pointer', transition:'all .15s',
              border:`1.5px solid ${regime===id?'var(--navy-border)':'var(--border)'}`,
              background:regime===id?'var(--navy-light)':'var(--surface2)',
              color:regime===id?'var(--navy)':'var(--text2)',
            }}>{lbl}</button>
        ))}
      </div>

      {/* Income input */}
      <div style={{ marginBottom:14 }}>
        <div style={{ fontSize:11, color:'var(--text3)', marginBottom:6 }}>Annual income (optional — auto-selects your slab)</div>
        <div style={{ position:'relative' }}>
          <span style={{ position:'absolute', left:10, top:'50%', transform:'translateY(-50%)', fontFamily:"var(--font-mono)", fontSize:13, color:'var(--text3)' }}>₹</span>
          <input type="number" value={incomeRaw} onChange={e => handleIncome(e.target.value)}
            placeholder="e.g. 1200000"
            inputMode="decimal"
            style={{ width:'100%', boxSizing:'border-box', fontFamily:"var(--font-body)", fontSize:13, color:'var(--text)', background:'var(--surface2)', border:'1px solid var(--border)', borderRadius:'var(--rs)', padding:'8px 10px 8px 28px', outline:'none' }}
            onFocus={e => e.target.style.borderColor='var(--navy-border)'}
            onBlur={e  => e.target.style.borderColor='var(--border)'} />
        </div>
        {slabInfo && (
          <div style={{ marginTop:8, padding:'8px 12px', borderRadius:'var(--rs)', background: slabInfo.rate === 0 ? 'var(--green-dim)' : 'var(--navy-dim)', border:`1px solid ${slabInfo.rate===0?'var(--green-border)':'var(--navy-border)'}`, fontSize:12, color: slabInfo.rate===0?'var(--green)':'var(--navy)', fontWeight:500 }}>
            → {slabInfo.label} under {regime === 'new' ? 'new' : 'old'} regime
          </div>
        )}
      </div>

      {/* Manual slab pills */}
      <div style={{ fontSize:11, color:'var(--text3)', marginBottom:8 }}>Or select manually:</div>
      <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
        {SLABS.map(s => (
          <button key={s} onClick={() => setGlobalSlabRate(s/100)}
            style={{
              fontFamily:"var(--font-body)", fontSize:13, fontWeight:500,
              padding:'7px 16px', borderRadius:20, cursor:'pointer', transition:'all .15s',
              border:`1px solid ${s===active?'var(--navy-border)':'var(--border)'}`,
              background:s===active?'var(--navy-light)':'var(--surface2)',
              color:s===active?'var(--navy)':'var(--text2)',
            }}>{s}%</button>
        ))}
      </div>
    </div>
  );
}

function AppInner() {
  const { colorMode, setColorMode, isDark, theme, currentTier, setCurrentTier, currentMode, setCurrentMode } = useApp();
  const [showGuide,    setShowGuide]    = useState(false);
  const [showReset,    setShowReset]    = useState(false);
  const [showTour,     setShowTour]     = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [slideDir,     setSlideDir]     = useState('right'); // 'left' | 'right'

  const info     = MODULE_MAP[currentMode] || MODULE_MAP.mf;
  const ModComp  = info.component;
  const allModes = currentTier === 'planners' ? PLANNER_MODES : TOOLS_MODES;
  const modeIdx  = allModes.findIndex(m => m.id === currentMode);
  const progress = allModes.length > 0 ? ((modeIdx + 1) / allModes.length) * 100 : 0;

  // All modes in order for direction calculation
  const ALL_MODES = [...PLANNER_MODES, ...TOOLS_MODES];
  const globalIdx = (id) => ALL_MODES.findIndex(m => m.id === id);

  const switchMode = (id) => {
    const dir = globalIdx(id) >= globalIdx(currentMode) ? 'left' : 'right';
    setSlideDir(dir);
    const m = MODULE_MAP[id];
    if (m && m.tier !== currentTier) setCurrentTier(m.tier);
    setCurrentMode(id);
  };

  const switchTier = (tier) => {
    const dir = tier === 'tools' ? 'left' : 'right';
    setSlideDir(dir);
    setCurrentTier(tier);
    setCurrentMode(tier === 'planners' ? 'mf' : 'budget');
  };

  const handleReset = () => {
    try { localStorage.clear(); } catch {}
    window.location.reload();
  };

  // Parse subtitle once — used in header and mobile app bar
  const subtitleParts = info.subtitle.split(' · ');
  const movieName = subtitleParts[0];
  const funcDesc  = subtitleParts.slice(1, -1).join(' · ');
  const fyLabel   = subtitleParts[subtitleParts.length - 1];

  // Current mode icon (for active bottom tab)
  const ALL_MODES_FLAT = [...PLANNER_MODES, ...TOOLS_MODES];
  const currentModeIcon = ALL_MODES_FLAT.find(m => m.id === currentMode)?.icon || 'TrendingUp';

  // Sync browser theme-color with active colour mode
  const THEME_COLORS = { light:'#F4F4F1', dark:'#0F1117', black:'#000000', 'batman-dark':'#0D0D0D', 'batman-light':'#F5F5F5' };
  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', THEME_COLORS[colorMode] || '#1B3A6B');
  }, [colorMode]);

  // Screen title fade on module change
  const [titleVisible, setTitleVisible] = useState(true);
  const prevMode = useRef(currentMode);
  useEffect(() => {
    if (prevMode.current === currentMode) return;
    prevMode.current = currentMode;
    setTitleVisible(false);
    const t = setTimeout(() => setTitleVisible(true), 80);
    return () => clearTimeout(t);
  }, [currentMode]);

  // Swipe gesture
  const touchStart = useRef(null);
  const handleTouchStart = (e) => {
    // Don't hijack range slider drags
    if (e.target.tagName === 'INPUT' && e.target.type === 'range') return;
    touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };
  const handleTouchEnd = (e) => {
    if (touchStart.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStart.current.x;
    const dy = e.changedTouches[0].clientY - touchStart.current.y;
    touchStart.current = null;
    if (Math.abs(dx) < 50) return; // too short
    if (Math.abs(dy) > Math.abs(dx) * 0.6) return; // more vertical than horizontal — ignore
    if (dx < 0) {
      // Swipe left → go to next tab
      const next = allModes[modeIdx + 1];
      if (next) switchMode(next.id);
      else if (currentTier === 'planners') switchTier('tools');
    } else {
      // Swipe right → go to previous tab
      const prev = allModes[modeIdx - 1];
      if (prev) switchMode(prev.id);
      else if (currentTier === 'tools') switchTier('planners');
    }
  };

  return (
    <div>
      {/* ── Mobile app bar — native-style sticky top bar (hidden on desktop) ── */}
      <div className="mobile-app-bar">
        <div className="mobile-app-bar__left">
          <span className="mobile-app-bar__wordmark">The Long Game</span>
          <span className={`mobile-app-bar__title${titleVisible ? '' : ' mobile-app-bar__title--out'}`}>
            {funcDesc}
          </span>
          <span className="mobile-app-bar__movie">{movieName}</span>
        </div>
        <div className="mobile-app-bar__actions">
          <button className="mobile-app-bar__icon-btn" onClick={() => setShowGuide(true)}
            aria-label="Open guide" data-tour="btn-guide">
            <BookOpen size={18} strokeWidth={1.75} />
          </button>
          <button className="mobile-app-bar__icon-btn" onClick={() => setShowSettings(true)}
            aria-label="Settings" data-tour="tax-slab">
            <Settings size={18} strokeWidth={1.75} />
          </button>
        </div>
      </div>

      {/* Page progress bar */}
      <div id="page-progress" style={{ width: progress + '%' }} />

      <div className="page">

        {/* ── Header ── */}
        <div className="hdr">
          <div>
            <h1>The Long Game, <span className="title-accent">Engineered</span></h1>
            <div style={{ marginTop: 7 }}>
              <div style={{ display:'flex', alignItems:'baseline', gap:10, flexWrap:'wrap' }}>
                <span style={{ fontFamily:'var(--font-display)', fontSize:14, fontWeight:700, color:'var(--text)', letterSpacing:'-0.2px', lineHeight:1.3 }}>{funcDesc}</span>
                <span style={{ fontFamily:'var(--font-mono)', fontSize:10, color:'var(--text3)', letterSpacing:'0.5px' }}>{fyLabel}</span>
              </div>
              <div style={{ marginTop:3, fontSize:10, color:'var(--text3)', textTransform:'uppercase', letterSpacing:'1.6px', fontWeight:500 }}>{movieName}</div>
            </div>
          </div>
          <div style={{ display:'flex', gap:8, alignItems:'center', flexWrap:'wrap' }}>
            <button onClick={() => setShowTour(true)} className="hdr-btn" title="Take the tour">
              <Compass size={14} strokeWidth={1.75} /> Tour
            </button>
            <button onClick={() => setShowGuide(true)} className="hdr-btn hdr-btn-gold"
              data-tour="btn-guide">
              <BookOpen size={13} strokeWidth={1.75} /> What They Should've Taught You ✦
            </button>
            <button onClick={() => setShowSettings(true)} className="hdr-btn"
              data-tour="tax-slab"
              title="Settings" aria-label="Settings"
              style={{ width:36, height:36, padding:0, justifyContent:'center' }}>
              <Settings size={15} strokeWidth={1.75} />
            </button>
          </div>
        </div>

        {/* ── Welcome card ── */}
        <WelcomeCard />

        {/* ── Tier nav — desktop only, hidden on mobile ── */}
        <div className="tier1-wrap tier1-desktop">
          <SlidingTabBar
            tabs={[{id:'planners',name:'Planners'},{id:'tools',name:'Tools',tourId:'tier-tools'}]}
            activeId={currentTier}
            onSelect={switchTier}
            className="tier1-seg"
            renderTab={(tab) => <span style={{ fontFamily:"var(--font-display)", fontSize:13, fontWeight:700, letterSpacing:'-0.2px' }}>{tab.name}</span>}
          />
          {currentTier==='planners' && <span className="tools-tier-badge">Investment · Retirement · Goals</span>}
          {currentTier==='tools'    && <span className="tools-tier-badge">Financial Decision Calculators</span>}
        </div>

        {/* ── Mode pills ── */}
        <div className="mode-switcher-wrap">
          <SlidingTabBar
            tabs={allModes}
            activeId={currentMode}
            onSelect={switchMode}
            className={`mode-switcher-pill${currentTier==='planners'?' planners-pill':''}`}
            renderTab={(mode, isActive) => (<>
              <span className="tab-icon"><ModeIcon name={mode.icon} size={15} /></span>
              <span className="tab-label">
                <span className="tab-name">{mode.name}</span>
                <span className="tab-sub">{mode.sub}</span>
              </span>
            </>)}
          />
        </div>

        {/* ── Active module — with swipe gesture ── */}
        <div
          key={currentMode}
          className={`module-enter module-slide-${slideDir}`}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          style={{ overflowX: 'hidden' }}
        >
          <Suspense fallback={<SkeletonLayout />}>
            <SkeletonLoader delay={350}>
              <ModComp />
            </SkeletonLoader>
          </Suspense>
        </div>

        {/* ── Footer ── */}
        <div className="footer">
          <div className="footer-note">
            For informational purposes only. Not SEBI-registered investment advice. Returns are illustrative and not guaranteed. Equity markets are subject to risk. Consult a registered advisor before investing.
            {' · '}
            <button
              onClick={() => { try { localStorage.removeItem('tlg_welcome_seen_v2'); } catch {} window.location.reload(); }}
              style={{ background:'none', border:'none', padding:0, fontSize:'inherit', color:'var(--text3)', cursor:'pointer', textDecoration:'underline', fontFamily:'inherit' }}>
              Read intro
            </button>
          </div>
          <div className="footer-right">
            <span className="footer-date">FY 2025–26 · Post Budget 2024</span>
            <span className="footer-craft">Crafted by Utkarsh</span>
          </div>
        </div>

      </div>{/* /page */}

      {/* ── Bottom tab bar — mobile only ── */}
      <div className="bottom-tab-bar">
        {[
          { tier:'planners', label:'Planners', defaultMode:'mf',    TierIcon: Layers  },
          { tier:'tools',    label:'Tools',    defaultMode:'budget', TierIcon: Wrench, tourId:'tier-tools' },
        ].map(tab => {
          const isActive = currentTier === tab.tier;
          const modeName = isActive ? (MODULE_MAP[currentMode]?.subtitle?.split('·')[0]?.trim() || '') : '';
          return (
            <button
              key={tab.tier}
              data-tour={tab.tourId}
              className={`bottom-tab${isActive ? ' active' : ''}`}
              onClick={() => { switchTier(tab.tier); }}>
              <span className="bottom-tab-icon">
                {isActive
                  ? <ModeIcon name={currentModeIcon} size={16} />
                  : <tab.TierIcon size={16} strokeWidth={1.75} />}
              </span>
              <span className="bottom-tab-label">{tab.label}</span>
              <span className="bottom-tab-sub">{isActive ? modeName : (tab.tier === 'planners' ? 'Investment · Goals' : 'Calculators')}</span>
            </button>
          );
        })}
        {/* Feedback speech bubble */}
        <button
          className="bottom-tab bottom-tab-feedback"
          onClick={() => setShowFeedback(true)}
          title="Send feedback">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
          </svg>
        </button>
      </div>

      {/* ── Settings sheet ── */}
      {showSettings && (
        <>
          <div onClick={() => setShowSettings(false)}
            style={{ position:'fixed', inset:0, zIndex:15000, background:'var(--backdrop)', backdropFilter:'blur(3px)' }} />
          <div style={{
            position:'fixed', bottom:0, left:0, right:0, zIndex:15001,
            // On desktop: constrain width and centre
            maxWidth: 480,
            margin: '0 auto',
            background:'var(--surface)', borderRadius:'16px 16px 0 0',
            boxShadow:'0 -8px 40px rgba(0,0,0,0.15)',
            padding:'0 0 max(24px, env(safe-area-inset-bottom))',
            maxHeight:'90vh', overflowY:'auto',
            animation:'sheetUp .3s cubic-bezier(.25,.46,.45,.94) forwards',
          }}>
            {/* Handle */}
            <div style={{ display:'flex', justifyContent:'center', padding:'12px 0 4px' }}>
              <div style={{ width:36, height:4, borderRadius:2, background:'var(--border)' }} />
            </div>

            {/* Header */}
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'8px 24px 20px' }}>
              <div style={{ fontFamily:"var(--font-display)", fontSize:17, fontWeight:700, color:'var(--text)' }}>Settings</div>
              <button onClick={() => setShowSettings(false)} aria-label="Close settings"
                style={{ background:'none', border:'none', cursor:'pointer', color:'var(--text3)', fontSize:18, padding:'2px 4px' }}>✕</button>
            </div>

            {/* Tax slab */}
            <div style={{ padding:'0 24px 24px', borderBottom:'1px solid var(--border-light)' }}>
              <div style={{ fontSize:11, fontWeight:600, textTransform:'uppercase', letterSpacing:'0.8px', color:'var(--text3)', marginBottom:12 }}>Income Tax Slab</div>
              <SlabPicker />
              <div style={{ fontSize:11, color:'var(--text3)', marginTop:10, lineHeight:1.5 }}>Used in harvest calculator, NPS savings &amp; debt fund notes.</div>
            </div>

            {/* Appearance */}
            <div style={{ padding:'20px 24px' }}>
              <div style={{ fontSize:11, fontWeight:600, textTransform:'uppercase', letterSpacing:'0.8px', color:'var(--text3)', marginBottom:14 }}>Appearance</div>

              {/* Standard modes */}
              <div style={{ fontSize:11, color:'var(--text3)', marginBottom:8, letterSpacing:'0.3px' }}>Standard</div>
              <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:8, marginBottom:18 }}>
                {[
                  { id:'light', label:'Light', preview:['#F4F4F1','#1B3A6B','#B8860B'] },
                  { id:'dark',  label:'Dark',  preview:['#0F1117','#4A7FD4','#D4A030'] },
                  { id:'black', label:'Black', preview:['#000000','#5B8FE8','#C8901A'] },
                ].map(m => {
                  const isActive = colorMode === m.id;
                  return (
                    <button key={m.id} onClick={() => setColorMode(m.id)}
                      style={{
                        display:'flex', flexDirection:'column', alignItems:'center', gap:8,
                        padding:'12px 8px', borderRadius:'var(--rs)', cursor:'pointer',
                        border:`1.5px solid ${isActive?'var(--navy-border)':'var(--border)'}`,
                        background: isActive?'var(--navy-light)':'var(--surface2)',
                        transition:'all .15s',
                      }}>
                      <div style={{ display:'flex', gap:4 }}>
                        {m.preview.map((c,i) => (
                          <div key={i} style={{ width:12, height:12, borderRadius:'50%', background:c, border:'1px solid var(--border)' }} />
                        ))}
                      </div>
                      <span style={{ fontFamily:"var(--font-body)", fontSize:11, fontWeight:500, color:isActive?'var(--navy)':'var(--text2)' }}>
                        {m.label}{isActive ? ' ✓' : ''}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Batman modes */}
              <div style={{ fontSize:11, color:'var(--text3)', marginBottom:8, letterSpacing:'0.3px', display:'flex', alignItems:'center', gap:5 }}>
                <span>🦇</span> Batman
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8 }}>
                {[
                  { id:'batman-light', label:'Light',  preview:['#F5F5F5','#111111','#555555'] },
                  { id:'batman-dark',  label:'Dark',   preview:['#0D0D0D','#EFEFEF','#888888'] },
                ].map(m => {
                  const isActive = colorMode === m.id;
                  return (
                    <button key={m.id} onClick={() => setColorMode(m.id)}
                      style={{
                        display:'flex', flexDirection:'column', alignItems:'center', gap:8,
                        padding:'12px 8px', borderRadius:'var(--rs)', cursor:'pointer',
                        border:`1.5px solid ${isActive?'var(--navy-border)':'var(--border)'}`,
                        background: isActive?'var(--navy-light)':'var(--surface2)',
                        transition:'all .15s',
                      }}>
                      <div style={{ display:'flex', gap:4 }}>
                        {m.preview.map((c,i) => (
                          <div key={i} style={{ width:12, height:12, borderRadius:'50%', background:c, border:'1px solid var(--border)' }} />
                        ))}
                      </div>
                      <span style={{ fontFamily:"var(--font-body)", fontSize:11, fontWeight:500, color:isActive?'var(--navy)':'var(--text2)' }}>
                        {m.label}{isActive ? ' ✓' : ''}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </>
      )}
      {showGuide    && <GuideModal    onClose={() => setShowGuide(false)} />}
      {showTour     && <TourOverlay   onEnd={() => setShowTour(false)} />}
      <FeedbackWidget
        currentTool={MODULE_MAP[currentMode]?.subtitle?.split('·')[0]?.trim() || 'General'}
        externalOpen={showFeedback}
        onExternalOpen={() => setShowFeedback(true)}
        onExternalClose={() => setShowFeedback(false)}
      />

      {/* ── Reset modal ── */}
      {showReset && (
        <div className="modal-backdrop" onClick={e=>{ if(e.target===e.currentTarget) setShowReset(false); }}>
          <div className="modal-box" style={{ maxWidth:420, padding:32, textAlign:'center' }}>
            <div style={{ fontSize:38, marginBottom:16 }}>↺</div>
            <div style={{ fontFamily:"var(--font-display)", fontSize:20, fontWeight:800, marginBottom:8, color:'var(--text)' }}>
              Reset Everything?
            </div>
            <div style={{ fontSize:13, color:'var(--text2)', marginBottom:28, lineHeight:1.7 }}>
              This will clear all saved inputs, allocations, and preferences across all planners and tools. This cannot be undone.
            </div>
            <div style={{ display:'flex', gap:10, justifyContent:'center' }}>
              <button onClick={() => setShowReset(false)}
                style={{ fontFamily:"var(--font-body)", fontSize:13, fontWeight:600, padding:'10px 24px', borderRadius:9, border:'1.5px solid var(--border)', background:'transparent', color:'var(--text2)', cursor:'pointer' }}>
                Cancel
              </button>
              <button onClick={handleReset}
                style={{ fontFamily:"var(--font-body)", fontSize:13, fontWeight:600, padding:'10px 24px', borderRadius:9, border:'none', background:'var(--red)', color:'var(--navy-text)', cursor:'pointer' }}>
                Yes, Reset All
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppInner />
    </AppProvider>
  );
}
