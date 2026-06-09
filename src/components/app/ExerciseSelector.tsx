import type { ExerciseType } from '../../lib/types';

const OPTIONS: { value: ExerciseType; label: string; desc: string }[] = [
  { value: 'square',    label: 'Tafelvierkant', desc: 'Sleep de tegels' },
  { value: 'quiz',      label: 'Quiz',          desc: 'Tik het juiste vakje' },
  { value: 'view',      label: 'Ingevuld',      desc: 'Bekijk de tabel' },
  { value: 'tafeltest', label: 'Tafeltest',     desc: 'Typ het antwoord' },
];

export default function ExerciseSelector({ value, onChange }: { value: ExerciseType; onChange: (v: ExerciseType) => void }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
      {OPTIONS.map(opt => (
        <button
          key={opt.value}
          onClick={() => onChange(opt.value)}
          className={`py-3 px-2 rounded-xl border text-center transition-all ${
            value === opt.value
              ? 'bg-brand-dark border-brand-dark text-white shadow-sm'
              : 'bg-white border-line text-ink hover:border-brand-soft hover:bg-brand-tint/50'
          }`}
        >
          <div className="font-fredoka font-semibold text-[15px] leading-tight">{opt.label}</div>
          <div className={`text-[11px] font-semibold mt-0.5 ${value === opt.value ? 'text-white/80' : 'text-ink-soft'}`}>{opt.desc}</div>
        </button>
      ))}
    </div>
  );
}
