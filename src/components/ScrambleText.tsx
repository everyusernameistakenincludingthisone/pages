import { useEffect, useRef, useState } from 'react';

const GLYPHS = '01X#$%&*/<>[]{}=+!?';

interface ScrambleTextProps {
  text: string;
  className?: string;
  triggerKey?: number | string;
}

/**
 * Interactive text label that briefly decodes through cyber glyphs on hover or triggerKey change.
 */
export function ScrambleText({ text, className = '', triggerKey }: ScrambleTextProps) {
  const [display, setDisplay] = useState(text);
  const timerRef = useRef<number | null>(null);

  const runScramble = () => {
    if (typeof window === 'undefined') return;
    if (document.documentElement.classList.contains('reduce-motion')) {
      setDisplay(text);
      return;
    }
    if (timerRef.current) window.clearInterval(timerRef.current);
    let iteration = 0;
    timerRef.current = window.setInterval(() => {
      const next = text
        .split('')
        .map((char, idx) => {
          if (char === ' ') return ' ';
          if (idx < iteration) return text[idx];
          return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        })
        .join('');
      setDisplay(next);
      iteration += 0.65;
      if (iteration >= text.length) {
        setDisplay(text);
        if (timerRef.current) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
      }
    }, 28);
  };

  useEffect(() => {
    setDisplay(text);
  }, [text]);

  useEffect(() => {
    if (triggerKey !== undefined && triggerKey !== 0) {
      runScramble();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [triggerKey]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, []);

  return (
    <span className={className} onMouseEnter={runScramble}>
      {display}
    </span>
  );
}
