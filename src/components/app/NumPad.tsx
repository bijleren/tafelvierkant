interface NumPadProps {
  value: string;
  onChange: (v: string) => void;
  maxLength?: number;
  highlightedDigits?: string[];
}

export default function NumPad({ value, onChange, maxLength = 3, highlightedDigits = [] }: NumPadProps) {
  return (
    <div className="flex gap-1">
      {['1','2','3','4','5','6','7','8','9','0'].map(d => (
        <button
          key={d}
          type="button"
          onClick={() => { if (value.length < maxLength) onChange(value + d); }}
          className={`flex-1 h-10 rounded-lg border font-fredoka font-bold text-base text-ink active:scale-95 transition-all select-none ${
            highlightedDigits.includes(d)
              ? 'border-brand bg-brand-tint ring-2 ring-brand/25 shadow-sm'
              : 'border-line bg-white hover:bg-brand-tint hover:border-brand'
          }`}
        >
          {d}
        </button>
      ))}
      <button
        type="button"
        onClick={() => onChange(value.slice(0, -1))}
        className="w-10 h-10 rounded-lg border border-line bg-white text-ink-soft hover:bg-red-50 hover:border-red-300 hover:text-red-500 active:scale-95 transition-all select-none flex items-center justify-center"
      >
        ⌫
      </button>
    </div>
  );
}
