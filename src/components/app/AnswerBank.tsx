import { useEffect, useRef } from 'react';
import { useDraggable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';

interface Tile { id: string; value: number }

export function TileVisual({ value, selected = false }: { value: number; selected?: boolean }) {
  return (
    <div
      className={`
        flex items-center justify-center
        w-10 h-10 rounded-xl
        font-fredoka font-semibold text-[17px] text-white select-none
        ${selected ? 'bg-brand-soft shadow-[0_0_0_3px_#946B29]' : 'bg-brand-dark shadow-sm'}
      `}
    >
      {value}
    </div>
  );
}

function DraggableTile({ tile, selected, onClick }: { tile: Tile; selected: boolean; onClick: () => void }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: tile.id });
  const elRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (selected) elRef.current?.focus({ preventScroll: true });
  }, [selected]);

  return (
    <div
      ref={el => { setNodeRef(el); elRef.current = el; }}
      style={{ transform: CSS.Translate.toString(transform), opacity: isDragging ? 0 : 1, touchAction: 'none' }}
      {...listeners}
      {...attributes}
      onClick={onClick}
      className="flex-shrink-0 cursor-grab active:cursor-grabbing"
    >
      <TileVisual value={tile.value} selected={selected} />
    </div>
  );
}

interface Props {
  tiles: Tile[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
}

export default function AnswerBank({ tiles, selectedId, onSelect }: Props) {
  return (
    <div className="bg-white border border-line rounded-2xl shadow-sm px-3 py-2.5 overflow-x-auto">
      <div className="flex gap-2 flex-nowrap w-max">
        {tiles.map(tile => (
          <DraggableTile
            key={tile.id}
            tile={tile}
            selected={selectedId === tile.id}
            onClick={() => onSelect(selectedId === tile.id ? null : tile.id)}
          />
        ))}
        {tiles.length === 0 && (
          <span className="text-ink-soft font-semibold text-sm italic py-2 whitespace-nowrap">Alle tegels geplaatst!</span>
        )}
      </div>
    </div>
  );
}
