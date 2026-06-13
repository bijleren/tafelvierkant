import { useEffect } from 'react';
import { Clock, CheckCircle2, XCircle } from 'lucide-react';

interface Props {
  exerciseLabel: string;
  elapsedMs: number;
  onConfirm: () => void;
  onCancel: () => void;
}

function formatDuration(ms: number) {
  const total = Math.round(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

const MIN_SAVE_MS = 30_000;

export default function ConfirmStopModal({ exerciseLabel, elapsedMs, onConfirm, onCancel }: Props) {
  const willSave = elapsedMs >= MIN_SAVE_MS;

  useEffect(() => {
    function handler(e: KeyboardEvent) {
      if (e.key === 'Escape') onCancel();
    }
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onCancel]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/40 backdrop-blur-[2px]"
      onClick={e => { if (e.target === e.currentTarget) onCancel(); }}
    >
      <div className="w-full max-w-sm bg-white rounded-3xl shadow-2xl overflow-hidden animate-slide-up">
        <div className="px-5 pt-5 pb-3">
          <h2 className="font-fredoka font-bold text-xl text-ink leading-tight">Ben je zeker dat je wil stoppen?</h2>
          <p className="text-sm font-semibold text-ink-soft mt-0.5">{exerciseLabel}</p>
        </div>

        <div className="flex items-center gap-3 px-5 py-3 bg-brand-tint">
          <Clock className="w-4 h-4 text-brand flex-shrink-0" />
          <span className="font-fredoka font-bold text-base text-ink">{formatDuration(elapsedMs)} gespeeld</span>
        </div>

        <div className={`mx-5 mt-4 mb-1 px-3 py-2.5 rounded-xl flex items-center gap-2 text-sm font-semibold ${
          willSave
            ? 'bg-green-50 text-green-700 border border-green-200'
            : 'bg-amber-50 text-amber-700 border border-amber-200'
        }`}>
          {willSave
            ? <><CheckCircle2 className="w-4 h-4 flex-shrink-0" /> Voortgang wordt opgeslagen</>
            : <><XCircle className="w-4 h-4 flex-shrink-0" /> Niet opgeslagen (minimaal 30 seconden vereist)</>
          }
        </div>

        <div className="flex gap-2.5 px-5 py-5">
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
            Ja, stoppen
          </button>
        </div>
      </div>
    </div>
  );
}
