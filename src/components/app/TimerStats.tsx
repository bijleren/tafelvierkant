import { useState } from 'react';
import { EyeOff, Eye } from 'lucide-react';

interface Props {
  timeStr: string;
  avg: string;
  done: number;
  total: number;
}

export default function TimerStats({ timeStr, avg, done, total }: Props) {
  const [visible, setVisible] = useState(() =>
    localStorage.getItem('timerStatsVisible') !== 'false'
  );

  function toggle() {
    const next = !visible;
    setVisible(next);
    localStorage.setItem('timerStatsVisible', String(next));
  }

  return (
    <div className="mt-2">
      {visible && (
        <div className="grid grid-cols-3 gap-2">
          <div className="text-center py-3 bg-brand-tint rounded-xl font-bold text-ink text-sm">
            <div className="text-lg font-fredoka">{timeStr}</div>
            <div className="text-[11px] text-ink-soft font-semibold mt-0.5">tijd</div>
          </div>
          <div className="text-center py-3 bg-brand-tint rounded-xl font-bold text-ink text-sm">
            <div className="text-lg font-fredoka">{avg}s</div>
            <div className="text-[11px] text-ink-soft font-semibold mt-0.5">per blok</div>
          </div>
          <div className="text-center py-3 bg-brand-tint rounded-xl font-bold text-ink text-sm">
            <div className="text-lg font-fredoka">{done}/{total}</div>
            <div className="text-[11px] text-ink-soft font-semibold mt-0.5">gemaakt</div>
          </div>
        </div>
      )}
      <div className="flex justify-center mt-1.5">
        <button
          onClick={toggle}
          className="flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold text-ink-soft hover:text-brand transition-colors"
        >
          {visible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          {visible ? 'Verberg statistieken' : 'Toon statistieken'}
        </button>
      </div>
    </div>
  );
}
