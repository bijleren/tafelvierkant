import { useState, useRef, useCallback } from 'react';

export function useTimer() {
  const [elapsed, setElapsed] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startRef = useRef(0);
  const runningRef = useRef(false);

  const start = useCallback(() => {
    if (runningRef.current) return;
    runningRef.current = true;
    startRef.current = Date.now() - elapsed;
    intervalRef.current = setInterval(() => {
      setElapsed(Date.now() - startRef.current);
    }, 500);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [elapsed]);

  const stop = useCallback(() => {
    if (!runningRef.current) return;
    runningRef.current = false;
    if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null; }
  }, []);

  const reset = useCallback(() => {
    if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null; }
    runningRef.current = false;
    setElapsed(0);
    setCorrectCount(0);
  }, []);

  const increment = useCallback(() => setCorrectCount(c => c + 1), []);
  const setCount = useCallback((n: number) => setCorrectCount(n), []);

  const totalSec = Math.floor(elapsed / 1000);
  const mm = String(Math.floor(totalSec / 60)).padStart(2, '0');
  const ss = String(totalSec % 60).padStart(2, '0');
  const timeStr = `${mm}:${ss}`;
  const avg = correctCount > 0 ? (elapsed / (correctCount * 1000)).toFixed(1) : '0.0';

  return { timeStr, avg, elapsed, correctCount, start, stop, reset, increment, setCount };
}
