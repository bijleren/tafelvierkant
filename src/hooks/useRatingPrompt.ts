import { useState, useEffect, useRef } from 'react';

interface Options {
  appId: string;
  triggerAfterMs?: number;
}

function storageKey(appId: string) {
  return `rating_${appId}_done`;
}

export function useRatingPrompt({ appId, triggerAfterMs = 10 * 60 * 1000 }: Options) {
  const [visible, setVisible] = useState(false);
  const sessionStartMs = useRef(Date.now());

  useEffect(() => {
    if (localStorage.getItem(storageKey(appId))) return;

    const t = setTimeout(() => setVisible(true), triggerAfterMs);
    return () => clearTimeout(t);
  }, [appId, triggerAfterMs]);

  function dismiss() {
    localStorage.setItem(storageKey(appId), 'dismissed');
    setVisible(false);
  }

  function markDone() {
    localStorage.setItem(storageKey(appId), 'submitted');
    setVisible(false);
  }

  function sessionMs() {
    return Date.now() - sessionStartMs.current;
  }

  return { visible, dismiss, markDone, sessionMs };
}
