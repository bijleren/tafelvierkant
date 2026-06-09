import type { HalfTablePosition } from '../../lib/types';

interface Props {
  halfTable: boolean;
  onHalfTable: (v: boolean) => void;
  halfPos: HalfTablePosition;
  onHalfPos: (v: HalfTablePosition) => void;
  highlightMode: boolean;
  onHighlight: (v: boolean) => void;
}

export default function Settings({ halfTable, onHalfTable, halfPos, onHalfPos, highlightMode, onHighlight }: Props) {
  return (
    <div className="flex flex-col gap-2.5">
      <label className="flex items-center gap-2 font-bold text-sm text-ink cursor-pointer select-none">
        <input type="checkbox" checked={halfTable} onChange={e => onHalfTable(e.target.checked)} className="w-4 h-4 accent-brand" />
        Halve tafel (driehoek)
      </label>

      {halfTable && (
        <div className="ml-6 flex items-center gap-2 font-semibold text-sm text-ink">
          <span>Welke helft?</span>
          <select
            value={halfPos}
            onChange={e => onHalfPos(e.target.value as HalfTablePosition)}
            className="px-2 py-1.5 rounded-lg border border-line text-ink font-semibold bg-white focus:outline-none focus:ring-2 focus:ring-brand-soft"
          >
            <option value="top-left">boven (linksonder leeg)</option>
            <option value="bottom-right">onder (rechtsboven leeg)</option>
          </select>
        </div>
      )}

      <label className="flex items-center gap-2 font-bold text-sm text-ink cursor-pointer select-none">
        <input type="checkbox" checked={highlightMode} onChange={e => onHighlight(e.target.checked)} className="w-4 h-4 accent-brand" />
        Toon de assen (visuele ondersteuning)
      </label>
    </div>
  );
}
