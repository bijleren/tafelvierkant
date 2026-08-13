import { Delete } from 'lucide-react';

interface NumPadProps {
  value: string;
  onChange: (v: string) => void;
  maxLength?: number;
  highlightedDigits?: string[];
}

const ROWS = [
  ['7', '8', '9'],
  ['4', '5', '6'],
  ['1', '2', '3'],
];

export default function NumPad({ value, onChange, maxLength = 3, highlightedDigits = [] }: NumPadProps) {
  const isHighlighted = (d: string) => highlightedDigits.includes(d);

  const btnClass = (d: string) =>
    `h-14 rounded-xl border font-fredoka font-bold text-xl text-ink active:scale-95 transition-all select-none ${
      isHighlighted(d)
        ? 'border-brand bg-brand-tint ring-2 ring-brand/25 shadow-sm'
        : 'border-line bg-white hover:bg-brand-tint hover:border-brand'
    }`;

  return (
    <div className="space-y-1.5">
      {ROWS.map((row, ri) => (
        <div key={ri} className="grid grid-cols-3 gap-1.5">
          {row.map(d => (
            <button
              key={d}
              type="button"
              onClick={() => { if (value.length < maxLength) onChange(value + d); }}
              className={btnClass(d)}
            >
              {d}
            </button>
          ))}
        </div>
      ))}
      <div className="grid grid-cols-3 gap-1.5">
        <button
          type="button"
          onClick={() => onChange(value.slice(0, -1))}
          className="h-14 rounded-xl border border-line bg-white text-ink-soft hover:bg-red-50 hover:border-red-300 hover:text-red-500 active:scale-95 transition-all select-none flex items-center justify-center"
        >
          <Delete className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => { if (value.length < maxLength) onChange(value + '0'); }}
          className={btnClass('0')}
        >
          0
        </button>
        <button
          type="button"
          disabled
          className="h-14 rounded-xl border border-transparent bg-transparent select-none"
        />
      </div>
    </div>
  );
}
