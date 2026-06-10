import { useState, useEffect, useCallback } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';

export default function FullscreenButton() {
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    function onChange() {
      setIsFullscreen(!!document.fullscreenElement);
    }
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const toggle = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }, []);

  // Hide on browsers that don't support fullscreen at all
  if (!document.fullscreenEnabled) return null;

  return (
    <button
      onClick={toggle}
      title={isFullscreen ? 'Volledig scherm verlaten' : 'Volledig scherm'}
      className="fixed bottom-4 left-4 z-[110] w-9 h-9 flex items-center justify-center rounded-xl bg-white border border-line shadow-md text-ink-soft hover:text-brand hover:border-brand-soft hover:bg-brand-tint transition-all duration-150 hover:scale-105"
    >
      {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
    </button>
  );
}
