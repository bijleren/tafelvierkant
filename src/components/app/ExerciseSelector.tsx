import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Lock, X, UserPlus, LogIn, ClipboardList } from 'lucide-react';
import type { ExerciseType } from '../../lib/types';
import { useAuth } from '../../contexts/AuthContext';
import { useStudent } from '../../contexts/StudentContext';

const OPTIONS: { value: ExerciseType; label: string; desc: string; locked?: true }[] = [
  { value: 'square',     label: 'Tafelvierkant', desc: 'Sleep de tegels' },
  { value: 'quiz',       label: 'Quiz',           desc: 'Tik het juiste vakje' },
  { value: 'view',       label: 'Ingevuld',       desc: 'Bekijk de tabel' },
  { value: 'tafeltest',  label: 'Tafeltest',      desc: 'Typ het antwoord', locked: true },
  { value: 'herkenning', label: 'Herkenning',     desc: 'Welke tafel hoort dit?' },
  { value: 'breuken',    label: 'Breuken',        desc: 'Vereenvoudig de breuk' },
];

function TafeltestGuestModal({ onClose }: { onClose: () => void }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="bg-white rounded-2xl border border-line shadow-xl w-full max-w-sm overflow-hidden">
        <div className="bg-brand-tint border-b border-brand-soft px-6 pt-6 pb-5">
          <div className="flex items-start justify-between gap-3">
            <div className="w-11 h-11 rounded-xl bg-white border border-brand-soft flex items-center justify-center shadow-sm flex-shrink-0">
              <ClipboardList className="w-5 h-5 text-brand" />
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-ink-soft hover:text-ink hover:bg-white/60 transition-colors flex-shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <h2 className="font-fredoka font-bold text-xl text-ink mt-3 leading-tight">
            Tafeltest vereist een account
          </h2>
          <p className="text-sm font-semibold text-ink-soft mt-1.5 leading-relaxed">
            De Tafeltest slaat resultaten op per leerling en toont gedetailleerde analyses.
            Daarvoor heb je een account en een leerlingprofiel nodig.
          </p>
        </div>
        <div className="px-6 py-5 space-y-2.5">
          <Link
            to="/register"
            onClick={onClose}
            className="w-full flex items-center justify-center gap-2 py-3 bg-brand hover:bg-brand-dark text-white font-fredoka font-semibold text-base rounded-xl transition-colors shadow-sm"
          >
            <UserPlus className="w-4 h-4" />
            Account aanmaken
          </Link>
          <Link
            to="/login"
            onClick={onClose}
            className="w-full flex items-center justify-center gap-2 py-3 bg-white hover:bg-brand-tint text-ink font-fredoka font-semibold text-base rounded-xl border border-line transition-colors"
          >
            <LogIn className="w-4 h-4" />
            Inloggen
          </Link>
          <p className="text-center text-xs font-semibold text-ink-soft pt-1">
            Ontdek 3 weken de app. Kies nadien zelf hoeveel je het waard vindt.
          </p>
        </div>
      </div>
    </div>
  );
}

export default function ExerciseSelector({ value, onChange }: { value: ExerciseType; onChange: (v: ExerciseType) => void }) {
  const { user } = useAuth();
  const { activeStudent } = useStudent();
  const [showGuestModal, setShowGuestModal] = useState(false);

  const canTafeltest = !!(user && activeStudent);

  return (
    <>
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
        {OPTIONS.map(opt => {
          const locked = opt.locked && !canTafeltest;
          const active = value === opt.value;

          if (locked) {
            return (
              <button
                key={opt.value}
                onClick={() => setShowGuestModal(true)}
                className="py-3 px-2 rounded-xl border border-line text-center transition-all bg-white hover:border-brand-soft hover:bg-brand-tint/50 relative"
                title="Account vereist voor de Tafeltest"
              >
                <div className="font-fredoka font-semibold text-[13px] leading-tight text-ink-soft flex items-center justify-center gap-1">
                  {opt.label}
                  <Lock className="w-3 h-3 text-ink-soft/60" />
                </div>
                <div className="text-[10px] font-semibold mt-0.5 text-ink-soft/60">{opt.desc}</div>
              </button>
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
              <div className="font-fredoka font-semibold text-[13px] leading-tight">{opt.label}</div>
              <div className={`text-[10px] font-semibold mt-0.5 ${active ? 'text-white/80' : 'text-ink-soft'}`}>{opt.desc}</div>
            </button>
          );
        })}
      </div>

      {showGuestModal && <TafeltestGuestModal onClose={() => setShowGuestModal(false)} />}
    </>
  );
}
