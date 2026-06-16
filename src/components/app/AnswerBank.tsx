import { useEffect, useRef, useState } from 'react';
import { useDraggable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { ChevronLeft, ChevronRight } from 'lucide-react';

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

type DisplayMode = 'swipe' | 'click';

interface Props {
  tiles: Tile[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
}

export default function AnswerBank({ tiles, selectedId, onSelect }: Props) {
  const [mode, setMode] = useState<DisplayMode>(() =>
    (localStorage.getItem('answerBankMode') as DisplayMode) ?? 'swipe'
  );
  const [pageIndex, setPageIndex] = useState(0);
  const [tilesPerPage, setTilesPerPage] = useState(10);
  const containerRef = useRef<HTMLDivElement>(null);
  const originalRef = useRef<Tile[]>([]);

  // Capture original tile order when a new game starts
  useEffect(() => {
    if (tiles.length === 0) return;
    const origIds = new Set(originalRef.current.map(t => t.id));
    const hasOverlap = tiles.some(t => origIds.has(t.id));
    if (!hasOverlap) {
      originalRef.current = [...tiles];
      setPageIndex(0);
    }
  }, [tiles]);

  // Responsive tiles-per-page in click mode
  useEffect(() => {
    if (mode !== 'click') return;
    const el = containerRef.current;
    if (!el) return;
    const calc = () => {
      // container width minus arrows (2 * 36px) minus gaps (2 * 8px) minus card padding (2 * 12px)
      const usable = el.clientWidth - 72 - 16 - 24;
      const perTile = 40 + 8; // w-10 + gap-2
      setTilesPerPage(Math.max(1, Math.floor(usable / perTile)));
    };
    calc();
    const ro = new ResizeObserver(calc);
    ro.observe(el);
    return () => ro.disconnect();
  }, [mode]);

  function switchMode(m: DisplayMode) {
    setMode(m);
    setPageIndex(0);
    localStorage.setItem('answerBankMode', m);
  }

  const remainingIds = new Set(tiles.map(t => t.id));
  const original = originalRef.current;

  // Build all pages from original tiles
  const allPages: Tile[][] = [];
  for (let i = 0; i < original.length; i += tilesPerPage) {
    allPages.push(original.slice(i, i + tilesPerPage));
  }

  // Only keep pages that still have at least one unplaced tile
  const visiblePageIndices = allPages
    .map((page, idx) => ({ page, idx }))
    .filter(({ page }) => page.some(t => remainingIds.has(t.id)))
    .map(({ idx }) => idx);

  const clampedPagePos = Math.min(pageIndex, Math.max(0, visiblePageIndices.length - 1));
  const currentOriginalPageIdx = visiblePageIndices[clampedPagePos] ?? 0;
  const currentPageTiles = allPages[currentOriginalPageIdx] ?? [];

  // Auto-clamp pageIndex if pages disappear
  useEffect(() => {
    if (pageIndex > visiblePageIndices.length - 1 && visiblePageIndices.length > 0) {
      setPageIndex(visiblePageIndices.length - 1);
    }
  }, [visiblePageIndices.length]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div ref={containerRef} className="bg-white border border-line rounded-2xl shadow-sm px-3 py-2.5">

      {/* Mode toggle */}
      <div className="flex justify-end mb-2">
        <div className="flex rounded-lg border border-line overflow-hidden">
          <button
            onClick={() => switchMode('swipe')}
            className={`px-2.5 py-0.5 text-xs font-semibold transition-colors ${
              mode === 'swipe' ? 'bg-brand text-white' : 'bg-white text-ink-soft hover:bg-brand-tint'
            }`}
          >
            Swipe
          </button>
          <button
            onClick={() => switchMode('click')}
            className={`px-2.5 py-0.5 text-xs font-semibold border-l border-line transition-colors ${
              mode === 'click' ? 'bg-brand text-white' : 'bg-white text-ink-soft hover:bg-brand-tint'
            }`}
          >
            Click
          </button>
        </div>
      </div>

      {mode === 'swipe' ? (
        <div className="overflow-x-auto">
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
      ) : (
        <>
          {tiles.length === 0 ? (
            <span className="text-ink-soft font-semibold text-sm italic py-1 block text-center">Alle tegels geplaatst!</span>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPageIndex(clampedPagePos - 1)}
                disabled={clampedPagePos === 0}
                className="flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-lg border border-line text-ink-soft hover:text-brand hover:border-brand-soft disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="flex-1 flex gap-2">
                {currentPageTiles.map(tile =>
                  remainingIds.has(tile.id) ? (
                    <DraggableTile
                      key={tile.id}
                      tile={tile}
                      selected={selectedId === tile.id}
                      onClick={() => onSelect(selectedId === tile.id ? null : tile.id)}
                    />
                  ) : (
                    <div
                      key={tile.id}
                      className="flex-shrink-0 w-10 h-10 rounded-xl bg-brand-tint/50 border border-dashed border-brand-soft/30"
                    />
                  )
                )}
              </div>

              <button
                onClick={() => setPageIndex(clampedPagePos + 1)}
                disabled={clampedPagePos >= visiblePageIndices.length - 1}
                className="flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-lg border border-line text-ink-soft hover:text-brand hover:border-brand-soft disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {visiblePageIndices.length > 1 && (
            <div className="flex justify-center gap-1 mt-2">
              {visiblePageIndices.map((_, pos) => (
                <button
                  key={pos}
                  onClick={() => setPageIndex(pos)}
                  className={`w-1.5 h-1.5 rounded-full transition-colors ${
                    pos === clampedPagePos ? 'bg-brand' : 'bg-brand-soft/40'
                  }`}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
