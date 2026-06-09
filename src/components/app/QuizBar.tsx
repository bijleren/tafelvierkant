import type { QuizItem } from '../../lib/types';

interface Props {
  current: QuizItem | null;
  poolSize: number;
  showAll: boolean;
  onShowAll: (v: boolean) => void;
  onReset: () => void;
}

export default function QuizBar({ current, poolSize, showAll, onShowAll, onReset }: Props) {
  const prompt = poolSize === 0
    ? 'Kies minstens één tafel'
    : !current
    ? '🎉 Helemaal juist!'
    : `${current.row} × ${current.col} = ?`;

  return (
    <div className="bg-white border border-line border-l-[4px] border-l-brand rounded-2xl shadow-sm px-5 py-4 flex flex-wrap items-center justify-between gap-3">
      <span className="font-fredoka font-semibold text-3xl sm:text-4xl text-ink tracking-wide">
        {prompt}
      </span>
      <div className="flex items-center gap-3 flex-wrap">
        <label className="flex items-center gap-2 text-[13px] font-bold text-ink-soft cursor-pointer select-none">
          <input type="checkbox" checked={showAll} onChange={e => onShowAll(e.target.checked)} className="accent-brand" />
          Toon alle antwoorden
        </label>
        <button
          onClick={onReset}
          className="px-4 py-1.5 bg-brand-tint border border-line text-brand-dark font-fredoka font-semibold text-sm rounded-xl hover:bg-brand-soft hover:text-white transition-colors"
        >
          Nieuwe reeks
        </button>
      </div>
    </div>
  );
}
