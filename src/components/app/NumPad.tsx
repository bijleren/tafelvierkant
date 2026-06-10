interface NumPadProps {
  value: string;
  onChange: (v: string) => void;
  maxLength?: number;
}

export default function NumPad({ value, onChange, maxLength = 3 }: NumPadProps) {
  return (
    <div className="flex gap-1">
      {['1','2','3','4','5','6','7','8','9','0'].map(d => (
        <button
          key={d}
          type="button"
          onClick={() => { if (value.length < maxLength) onChange(value + d); }}
          className="flex-1 h-10 rounded-lg border border-line bg-white font-fredoka font-bold text-base text-ink hover:bg-brand-tint hover:border-brand active:scale-95 transition-all select-none"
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
