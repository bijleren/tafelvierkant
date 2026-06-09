import type { GameMode } from '../../lib/types';

const MODES: { value: GameMode; label: string }[] = [
  { value: 1, label: 'V1: Directe feedback' },
  { value: 2, label: 'V2: Pas fouten aan' },
  { value: 3, label: 'V3: Verbeter nadien' },
];

export default function ModeSelector({ value, onChange }: { value: GameMode; onChange: (v: GameMode) => void }) {
  return (
    <div className="flex gap-2">
      {MODES.map(m => (
        <button
          key={m.value}
          onClick={() => onChange(m.value)}
          className={`flex-1 py-2.5 px-1.5 rounded-xl border text-center font-nunito font-bold text-[13px] leading-tight transition-all ${
            value === m.value
              ? 'bg-brand border-brand text-white shadow-sm'
              : 'bg-white border-line text-ink-soft hover:border-brand-soft'
          }`}
        >
          {m.label}
        </button>
      ))}
    </div>
  );
}
