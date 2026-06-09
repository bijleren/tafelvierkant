import { useState, useEffect, useRef } from 'react';
import { ChevronDown } from 'lucide-react';

interface Props {
  selected: number[];
  onChange: (tables: number[]) => void;
}

const ALL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export default function TableSelector({ selected, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState<number[]>(selected);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function h(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  function toggle(n: number) {
    setPending(prev =>
      prev.includes(n) ? prev.filter(t => t !== n) : [...prev, n].sort((a, b) => a - b)
    );
  }

  const allOn = pending.length === 10;

  const label = selected.length === 10
    ? 'Tafels: alle'
    : selected.length === 0
    ? 'Kies tafels…'
    : `Tafels: ${selected.join(', ')}`;

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => { setPending(selected); setOpen(v => !v); }}
        className="w-full px-4 py-3 text-left bg-white border border-line rounded-xl text-ink font-bold text-[15px] flex items-center justify-between gap-2 hover:border-brand-soft transition-colors"
      >
        {label}
        <ChevronDown className={`w-4 h-4 text-brand flex-shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute left-0 top-[calc(100%+6px)] w-full bg-white border border-line rounded-xl shadow-xl z-20 p-3.5">
          <div className="grid grid-cols-5 gap-2 mb-3">
            {ALL.map(n => (
              <label
                key={n}
                className="flex items-center justify-center gap-1.5 text-sm font-bold bg-brand-tint hover:bg-brand-soft/20 rounded-lg px-2 py-2 cursor-pointer transition-colors select-none"
              >
                <input
                  type="checkbox"
                  checked={pending.includes(n)}
                  onChange={() => toggle(n)}
                  className="accent-brand"
                />
                {n}
              </label>
            ))}
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setPending(allOn ? [] : ALL)}
              className="flex-1 py-2 bg-white border border-line text-ink-soft font-fredoka font-semibold text-sm rounded-lg hover:bg-brand-tint transition-colors"
            >
              {allOn ? 'Alles uit' : 'Alles aan'}
            </button>
            <button
              onClick={() => { onChange(pending); setOpen(false); }}
              className="flex-1 py-2 bg-brand hover:bg-brand-dark text-white font-fredoka font-semibold text-sm rounded-lg transition-colors"
            >
              Oefen nu
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
