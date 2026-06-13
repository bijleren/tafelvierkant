import { useEffect } from 'react';
import { X, Clock, Target, AlertTriangle, Zap, CheckCircle2, XCircle } from 'lucide-react';
import type { SessionSnapshot } from '../../hooks/useSessionSave';

interface Props {
  snapshot: SessionSnapshot;
  onConfirm: () => void;
  onCancel: () => void;
}

function formatDuration(ms: number) {
  const total = Math.round(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

function ScoreRing({ pct }: { pct: number }) {
  const r = 32;
  const circ = 2 * Math.PI * r;
  const dash = (pct / 100) * circ;
  const color = pct >= 80 ? '#22c55e' : pct >= 50 ? '#f59e0b' : '#ef4444';

  return (
    <div className="relative flex items-center justify-center w-20 h-20">
      <svg className="-rotate-90 w-20 h-20" viewBox="0 0 80 80">
        <circle cx="40" cy="40" r={r} fill="none" stroke="#e9e4da" strokeWidth="7" />
        <circle
          cx="40" cy="40" r={r} fill="none"
          stroke={color} strokeWidth="7"
          strokeDasharray={`${dash} ${circ}`}
          strokeLinecap="round"
          style={{ transition: 'stroke-dasharray 0.6s ease' }}
        />
      </svg>
      <span className="absolute font-fredoka font-bold text-lg text-ink">{pct}%</span>
    </div>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex flex-col items-center gap-1.5 p-3 bg-brand-tint rounded-2xl">
      <div className="text-ink-soft">{icon}</div>
      <span className="font-fredoka font-bold text-base text-ink">{value}</span>
      <span className="text-[11px] font-semibold text-ink-soft">{label}</span>
    </div>
  );
}

export default function SessionSummaryModal({ snapshot, onConfirm, onCancel }: Props) {
  const { elapsedMs, correctCount, totalActive, mistakeCount, exerciseType, gameMode, selectedTables } = snapshot;

  const attempted = correctCount + mistakeCount;
  const pct = attempted > 0 ? Math.round((correctCount / attempted) * 100) : 0;
  const avg = correctCount > 0 ? (elapsedMs / (correctCount * 1000)).toFixed(1) : '—';

  const willSave = exerciseType !== 'view' && elapsedMs >= 30_000;

  // Close on Escape
  useEffect(() => {
    function handler(e: KeyboardEvent) {
      if (e.key === 'Escape') onCancel();
    }
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onCancel]);

  const exerciseLabel =
    exerciseType === 'quiz'
      ? 'Quiz'
      : { 1: 'Vierkant — Modus 1', 2: 'Vierkant — Modus 2', 3: 'Vierkant — Modus 3' }[gameMode ?? 1] ?? 'Vierkant';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/40 backdrop-blur-[2px]"
      onClick={e => { if (e.target === e.currentTarget) onCancel(); }}
    >
      <div className="w-full max-w-sm bg-white rounded-3xl shadow-2xl overflow-hidden animate-slide-up">
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-5 pb-2">
          <div>
            <h2 className="font-fredoka font-bold text-xl text-ink leading-tight">Sessie stoppen</h2>
            <p className="text-sm font-semibold text-ink-soft">{exerciseLabel} · Tafels {selectedTables.join(', ')}</p>
          </div>
          <button
            onClick={onCancel}
            className="w-8 h-8 flex items-center justify-center rounded-xl hover:bg-brand-tint transition-colors text-ink-soft"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Score ring + headline */}
        <div className="flex flex-col items-center gap-2 py-5 px-5">
          <ScoreRing pct={pct} />
          <p className="font-fredoka font-bold text-2xl text-ink leading-tight">
            {correctCount} / {attempted > 0 ? attempted : totalActive} geprobeerd
          </p>
          <p className="text-xs font-semibold text-ink-soft">
            {totalActive} vragen totaal
          </p>
          <p className="text-sm font-semibold text-ink-soft">
            {pct >= 80 ? 'Goed gedaan!' : pct >= 50 ? 'Aardig bezig!' : 'Blijf oefenen!'}
          </p>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-3 gap-2 px-5 pb-5">
          <Stat icon={<Clock className="w-4 h-4" />} label="duur" value={formatDuration(elapsedMs)} />
          <Stat icon={<AlertTriangle className="w-4 h-4" />} label="fouten" value={String(mistakeCount)} />
          <Stat icon={<Zap className="w-4 h-4" />} label="per antw." value={avg === '—' ? '—' : `${avg}s`} />
        </div>

        {/* Save notice */}
        <div className={`mx-5 mb-4 px-3 py-2.5 rounded-xl flex items-center gap-2 text-sm font-semibold ${
          willSave
            ? 'bg-green-50 text-green-700 border border-green-200'
            : 'bg-amber-50 text-amber-700 border border-amber-200'
        }`}>
          {willSave
            ? <><CheckCircle2 className="w-4 h-4 flex-shrink-0" /> Sessie wordt opgeslagen</>
            : <><XCircle className="w-4 h-4 flex-shrink-0" /> Niet opgeslagen (minimaal 30 seconden vereist)</>
          }
        </div>

        {/* Actions */}
        <div className="flex gap-2.5 px-5 pb-5">
          <button
            onClick={onCancel}
            className="flex-1 py-3 bg-white border border-line text-brand-dark font-fredoka font-semibold text-[15px] rounded-2xl hover:bg-brand-tint transition-colors"
          >
            Doorgaan
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 py-3 bg-red-500 hover:bg-red-600 text-white font-fredoka font-semibold text-[15px] rounded-2xl shadow-sm transition-colors"
          >
            Stop &amp; sluit af
          </button>
        </div>
      </div>
    </div>
  );
}
