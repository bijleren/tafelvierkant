import { useEffect, useRef, FormEvent } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import type { TafeltestQuestion as TQ } from '../../lib/types';
import { normalizeDigitInput } from '../../hooks/useTafeltest';
import NumPad from './NumPad';

interface Props {
  question: TQ;
  currentIndex: number;
  totalCount: number;
  inputValue: string;
  showTable: boolean;
  operator?: '×' | ':';
  onInputChange: (v: string) => void;
  onSubmit: () => void;
  onToggleTable: () => void;
  tableNode: React.ReactNode;
}

export default function TafeltestQuestionCard({
  question, currentIndex, totalCount,
  inputValue, showTable,
  operator = '×',
  onInputChange, onSubmit, onToggleTable,
  tableNode,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const progress = totalCount > 0 ? ((currentIndex) / totalCount) * 100 : 0;

  useEffect(() => {
    inputRef.current?.focus();
  }, [currentIndex]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (inputValue.trim() === '') return;
    onSubmit();
  }

  // Keep keyboard support for desktop via hidden input; inputMode="none" suppresses mobile keyboard
  function handleKeyChange(e: React.ChangeEvent<HTMLInputElement>) {
    onInputChange(e.target.value);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    const mapped = normalizeDigitInput(e.key);
    if (mapped !== e.key && /^\d$/.test(mapped)) {
      e.preventDefault();
      onInputChange(inputValue + mapped);
    }
  }

  return (
    <div className="bg-white border border-line rounded-2xl shadow-sm overflow-hidden">
      {/* Progress bar */}
      <div className="h-1.5 bg-line">
        <div className="h-full bg-brand transition-all duration-300" style={{ width: `${progress}%` }} />
      </div>

      <div className="p-5 space-y-4">
        {/* Counter */}
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-ink-soft uppercase tracking-wide">
            Vraag {currentIndex + 1} / {totalCount}
          </span>
          <button
            type="button"
            onClick={onToggleTable}
            className="flex items-center gap-1.5 text-xs font-semibold text-ink-soft hover:text-brand transition-colors"
          >
            {showTable ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            {showTable ? 'Verberg tabel' : 'Toon tabel'}
          </button>
        </div>

        {/* Equation + answer display + OK */}
        <form onSubmit={handleSubmit}>
          <div className="flex items-center justify-center gap-4 py-2">
            {operator === ':' ? (
              <>
                <span className="font-fredoka font-bold text-5xl text-ink">{question.row * question.col}</span>
                <span className="font-fredoka font-bold text-4xl text-ink-soft">:</span>
                <span className="font-fredoka font-bold text-5xl text-ink">{question.col}</span>
              </>
            ) : (
              <>
                <span className="font-fredoka font-bold text-5xl text-ink">{question.row}</span>
                <span className="font-fredoka font-bold text-4xl text-ink-soft">×</span>
                <span className="font-fredoka font-bold text-5xl text-ink">{question.col}</span>
              </>
            )}
            <span className="font-fredoka font-bold text-4xl text-ink-soft">=</span>

            {/* Hidden input captures desktop keyboard */}
            <input
              ref={inputRef}
              type="text"
              inputMode="none"
              value={inputValue}
              onChange={handleKeyChange}
              onKeyDown={handleKeyDown}
              maxLength={3}
              className="absolute opacity-0 w-0 h-0 pointer-events-none"
              autoComplete="off"
            />

            {/* Visual answer display */}
            <div
              onClick={() => inputRef.current?.focus()}
              className="w-20 h-14 rounded-xl border-2 border-brand-soft bg-brand-tint flex items-center justify-center cursor-pointer select-none"
            >
              <span className="font-fredoka font-bold text-3xl text-ink">
                {inputValue || <span className="text-ink-soft/50">?</span>}
              </span>
            </div>

            <button
              type="submit"
              disabled={inputValue.trim() === ''}
              className="h-14 px-5 bg-brand hover:bg-brand-dark disabled:opacity-40 text-white font-fredoka font-semibold text-lg rounded-xl transition-colors"
            >
              OK
            </button>
          </div>

          {/* NumPad */}
          <div className="pt-2">
            <NumPad value={inputValue} onChange={onInputChange} maxLength={3} />
          </div>
        </form>

        {/* Optional table */}
        {showTable && (
          <div className="pt-2">
            <div className="overflow-x-auto rounded-xl">
              {tableNode}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
