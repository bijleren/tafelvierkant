import { Square } from 'lucide-react';
import type { ExerciseType, GameMode } from '../../lib/types';

interface Props {
  exerciseType: ExerciseType;
  gameMode: GameMode;
  contextVisible: boolean;
  timerStarted: boolean;
  onValidate: () => void;
  onToggleContext: () => void;
  onReset: () => void;
  onStop: () => void;
}

export default function Actions({ exerciseType, gameMode, contextVisible, timerStarted, onValidate, onToggleContext, onReset, onStop }: Props) {
  if (exerciseType !== 'square') return null;

  return (
    <div className="flex gap-2.5 justify-center flex-wrap">
      {gameMode === 3 && (
        <button
          onClick={onValidate}
          className="px-5 py-2.5 bg-brand hover:bg-brand-dark text-white font-fredoka font-semibold text-[15px] rounded-xl shadow-sm transition-colors"
        >
          Verbeter antwoorden
        </button>
      )}
      <button
        onClick={onToggleContext}
        className="px-5 py-2.5 bg-brand hover:bg-brand-dark text-white font-fredoka font-semibold text-[15px] rounded-xl shadow-sm transition-colors"
      >
        {contextVisible ? 'Verberg de rest' : 'Toon de rest'}
      </button>
      <button
        onClick={onReset}
        className="px-5 py-2.5 bg-white border border-line text-brand-dark font-fredoka font-semibold text-[15px] rounded-xl shadow-sm hover:bg-brand-tint transition-colors"
      >
        Opnieuw
      </button>
      {timerStarted && (
        <button
          onClick={onStop}
          className="flex items-center gap-2 px-5 py-2.5 bg-red-50 border border-red-200 text-red-600 font-fredoka font-semibold text-[15px] rounded-xl shadow-sm hover:bg-red-100 transition-colors"
        >
          <Square className="w-3.5 h-3.5 fill-current" />
          Stop
        </button>
      )}
    </div>
  );
}
