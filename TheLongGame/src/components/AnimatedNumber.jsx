import { useEffect, useRef, useState } from 'react';

/**
 * AnimatedNumber — counts from old value to new value over `duration` ms.
 * `formatter` — function that takes a raw number and returns display string.
 */
export default function AnimatedNumber({ value, duration = 500, formatter = v => Math.round(v).toLocaleString('en-IN') }) {
  const [display, setDisplay] = useState(value);
  const prev     = useRef(value);
  const raf      = useRef(null);
  const startTs  = useRef(null);

  useEffect(() => {
    const from = prev.current;
    const to   = value;

    if (from === to) return;

    // Cancel any in-progress animation
    if (raf.current) cancelAnimationFrame(raf.current);
    startTs.current = null;

    function step(ts) {
      if (!startTs.current) startTs.current = ts;
      const elapsed  = ts - startTs.current;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out cubic
      const ease = 1 - Math.pow(1 - progress, 3);
      const current = from + (to - from) * ease;
      setDisplay(current);
      if (progress < 1) {
        raf.current = requestAnimationFrame(step);
      } else {
        setDisplay(to);
        prev.current = to;
      }
    }

    raf.current = requestAnimationFrame(step);
    return () => { if (raf.current) cancelAnimationFrame(raf.current); };
  }, [value, duration]);

  return <>{formatter(display)}</>;
}
