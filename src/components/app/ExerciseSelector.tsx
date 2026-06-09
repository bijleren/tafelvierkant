import { Link } from 'react-router-dom';
import { Lock } from 'lucide-react';
import type { ExerciseType } from '../../lib/types';
import { useAuth } from '../../contexts/AuthContext';
import { useStudent } from '../../contexts/StudentContext';

const OPTIONS: { value: ExerciseType; label: string; desc: string }[] = [
  { value: 'square',    label: 'Tafelvierkant', desc: 'Sleep de tegels' },
  { value: 'quiz',      label: 'Quiz',          desc: 'Tik het juiste vakje' },
  { value: 'view',      label: 'Ingevuld',      desc: 'Bekijk de tabel' },
  { value: 'tafeltest', label: 'Tafeltest',     desc: 'Typ het antwoord' },
];

export default function ExerciseSelector({ value, onChange }: { value: ExerciseType; onChange: (v: ExerciseType) => void }) {
  const { user } = useAuth();
  const { activeStudent } = useStudent();
  const canTafeltest = !!(user && activeStudent);

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
      {OPTIONS.map(opt => {
        const locked = opt.value === 'tafeltest' && !canTafeltest;
        const active = value === opt.value;

        if (locked) {
          return (
            <Link
              key={opt.value}
              to="/login"
              className="py-3 px-2 rounded-xl border border-line text-center transition-all bg-white hover:border-brand-soft hover:bg-brand-tint/50 relative group"
              title="Log in om de Tafeltest te gebruiken"
            >
              <div className="font-fredoka font-semibold text-[15px] leading-tight text-ink-soft flex items-center justify-center gap-1">
                {opt.label}
                <Lock className="w-3 h-3 text-ink-soft/60" />
              </div>
              <div className="text-[11px] font-semibold mt-0.5 text-ink-soft/60">{opt.desc}</div>
            </Link>
          );
        }

        return (
          <button
            key={opt.value}
            onClick={() => onChange(opt.value)}
            className={`py-3 px-2 rounded-xl border text-center transition-all ${
              active
                ? 'bg-brand-dark border-brand-dark text-white shadow-sm'
                : 'bg-white border-line text-ink hover:border-brand-soft hover:bg-brand-tint/50'
            }`}
          >
            <div className="font-fredoka font-semibold text-[15px] leading-tight">{opt.label}</div>
            <div className={`text-[11px] font-semibold mt-0.5 ${active ? 'text-white/80' : 'text-ink-soft'}`}>{opt.desc}</div>
          </button>
        );
      })}
    </div>
  );
}
