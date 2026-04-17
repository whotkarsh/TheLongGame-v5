import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { DEFAULT_ALLOCS } from '../utils/constants';
import { lsGet, lsSet, getMarginalSlab } from '../utils/finance';

const LS_KEY = 'tlg_state_v3';

// Five color modes
export const COLOR_MODES = ['light','dark','black','batman-dark','batman-light'];

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [colorMode,    setColorMode]    = useState(() => lsGet('tlg_color_mode', 'light'));
  const [currentTier,  setCurrentTier]  = useState('planners');
  const [currentMode,  setCurrentMode]  = useState('mf');
  const [allocs, setAllocs] = useState(() => {
    const saved = lsGet(LS_KEY + '_allocs');
    if (saved) {
      const savedPct = Object.fromEntries(saved.map(a => [a.id, a.pct]));
      // Always rebuild from DEFAULT_ALLOCS so new funds and updated metadata appear;
      // only preserve the user's saved pct values.
      return DEFAULT_ALLOCS.map(def => ({ ...def, pct: savedPct[def.id] ?? def.pct }));
    }
    return DEFAULT_ALLOCS.map(a => ({ ...a }));
  });
  const [globalSlabRate, setGlobalSlabRate] = useState(0.30);
  const [regime,       setRegime]       = useState(() => lsGet('tlg_regime', 'new'));
  const [annualIncome, setAnnualIncome] = useState(() => lsGet('tlg_annual_income', 0));
  const [goalType,     setGoalType]     = useState('retirement');

  // Apply color mode to root element
  useEffect(() => {
    const root = document.documentElement;
    // Remove all mode attrs
    root.removeAttribute('data-theme');
    root.removeAttribute('data-batman');
    // Apply new mode
    if (colorMode === 'dark')         root.setAttribute('data-theme', 'dark');
    else if (colorMode === 'black')   root.setAttribute('data-theme', 'black');
    else if (colorMode === 'batman-dark')  { root.setAttribute('data-theme', 'batman-dark'); }
    else if (colorMode === 'batman-light') { root.setAttribute('data-theme', 'batman-light'); }
    // else: light = no attribute (default :root vars)
    lsSet('tlg_color_mode', colorMode);
  }, [colorMode]);

  // Auto-calculate global slab rate from income and regime
  useEffect(() => {
    if (annualIncome > 0) {
      const rate = getMarginalSlab(annualIncome, regime);
      setGlobalSlabRate(rate || 0.30);
    }
  }, [annualIncome, regime]);

  // Convenience: is this a dark-background mode?
  const isDark = ['dark','black','batman-dark'].includes(colorMode);

  const updateAlloc = useCallback((id, pct) => {
    setAllocs(prev => {
      const next = prev.map(a => a.id === id ? { ...a, pct } : a);
      lsSet(LS_KEY + '_allocs', next);
      return next;
    });
  }, []);

  const resetAllocs = useCallback(() => {
    const fresh = DEFAULT_ALLOCS.map(a => ({ ...a }));
    setAllocs(fresh);
    lsSet(LS_KEY + '_allocs', fresh);
  }, []);

  useEffect(() => { lsSet('tlg_regime', regime); }, [regime]);
  useEffect(() => { lsSet('tlg_annual_income', annualIncome); }, [annualIncome]);

  return (
    <AppContext.Provider value={{
      colorMode, setColorMode, isDark,
      // Legacy compat — some modules read `theme`
      theme: isDark ? 'dark' : 'light',
      currentTier, setCurrentTier,
      currentMode, setCurrentMode,
      allocs, updateAlloc, resetAllocs,
      globalSlabRate, setGlobalSlabRate,
      regime, setRegime,
      annualIncome, setAnnualIncome,
      goalType, setGoalType,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
