interface Props {
  timeStr: string;
  avg: string;
  done: number;
  total: number;
}

export default function TimerStats({ timeStr, avg, done, total }: Props) {
  return (
    <div className="grid grid-cols-3 gap-2 mt-2">
      <div className="text-center py-3 bg-brand-tint rounded-xl font-bold text-ink text-sm">
        <div className="text-lg font-fredoka">{timeStr}</div>
        <div className="text-[11px] text-ink-soft font-semibold mt-0.5">tijd</div>
      </div>
      <div className="text-center py-3 bg-brand-tint rounded-xl font-bold text-ink text-sm">
        <div className="text-lg font-fredoka">{avg}s</div>
        <div className="text-[11px] text-ink-soft font-semibold mt-0.5">per blok</div>
      </div>
      <div className="text-center py-3 bg-brand-tint rounded-xl font-bold text-ink text-sm">
        <div className="text-lg font-fredoka">{done}/{total}</div>
        <div className="text-[11px] text-ink-soft font-semibold mt-0.5">gemaakt</div>
      </div>
    </div>
  );
}
