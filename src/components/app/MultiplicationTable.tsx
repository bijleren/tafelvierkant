import { useState } from 'react';
import { useDroppable, useDraggable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import type { CellState, ExerciseType, GameMode } from '../../lib/types';
import { CELL_COLORS } from '../../lib/types';

// A tile placed inside a cell — draggable in modes 2+
function PlacedTile({
  dragId, value, draggable, feedback,
}: {
  dragId: string; value: number; draggable: boolean; feedback: 'correct' | 'wrong' | null;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: dragId,
    disabled: !draggable,
  });
  if (isDragging) {
    return (
      <div className="flex items-center justify-center w-[34px] h-[34px] rounded-lg border-2 border-dashed border-brand-soft bg-brand-tint opacity-60" />
    );
  }

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform) }}
      {...(draggable ? { ...listeners, ...attributes } : {})}
      className={`
        flex items-center justify-center w-[34px] h-[34px] rounded-lg select-none shadow-sm
        font-fredoka font-semibold text-[15px] leading-none
        bg-brand-dark text-white
        ${draggable ? 'cursor-grab active:cursor-grabbing' : ''}
        ${feedback === 'correct' ? 'ring-2 ring-ok-line' : feedback === 'wrong' ? 'ring-2 ring-wrong-line' : ''}
      `}
    >
      {value}
    </div>
  );
}

// A single droppable table cell
function TableCell({
  cellKey, cell, feedback, exerciseType, gameMode, quizDone, quizShowAll, onCellClick,
  highlightAxis,
}: {
  cellKey: string;
  cell: CellState;
  feedback: 'correct' | 'wrong' | null;
  exerciseType: ExerciseType;
  gameMode: GameMode;
  quizDone: boolean;
  quizShowAll: boolean;
  onCellClick: (key: string) => void;
  highlightAxis: boolean;
}) {
  const { isOver, setNodeRef } = useDroppable({ id: cellKey });

  const isDiag = cell.row === cell.col;
  const isQuiz = exerciseType === 'quiz';
  const isView = exerciseType === 'view';
  const isSquare = exerciseType === 'square';

  let bg = isDiag ? CELL_COLORS.diagonal : CELL_COLORS.normal;
  if (isOver) bg = CELL_COLORS.over;
  else if (feedback === 'correct') bg = CELL_COLORS.correct;
  else if (feedback === 'wrong') bg = CELL_COLORS.incorrect;
  else if (highlightAxis && !feedback) bg = isDiag ? '#e8d5b0' : '#fef3dc';

  const showAnswer = isView || (isQuiz && (quizDone || quizShowAll));

  return (
    <td
      ref={setNodeRef}
      onClick={() => onCellClick(cellKey)}
      style={{ backgroundColor: bg, transition: 'background-color 0.2s ease' }}
      className={`
        w-[42px] h-[42px] p-0 border border-[#e0d4bb] text-center
        ${isQuiz && !quizDone ? 'cursor-pointer' : ''}
      `}
    >
      <div className="flex items-center justify-center w-full h-full">
        {showAnswer ? (
          <span className={`font-fredoka font-bold text-[17px] ${quizDone ? 'text-ok-line' : 'text-ink'}`}>
            {cell.correct}
          </span>
        ) : isSquare && cell.placedValue !== null ? (
          <PlacedTile
            dragId={`placed|${cellKey}|${cell.placedValue}`}
            value={cell.placedValue}
            draggable={gameMode >= 2 && !cell.locked}
            feedback={feedback}
          />
        ) : null}
      </div>
    </td>
  );
}

// Inactive cell (not in selected tables)
function InactiveCell({ row, col, show, correct }: { row: number; col: number; show: boolean; correct: number }) {
  const isDiag = row === col;
  return (
    <td
      style={{
        backgroundColor: isDiag ? CELL_COLORS.inactiveDiag : CELL_COLORS.inactive,
        opacity: show ? 1 : 0.55,
        transition: 'opacity 0.2s',
      }}
      className="w-[42px] h-[42px] border border-[#e0d4bb] text-center"
    >
      {show && <span className="font-fredoka font-bold text-[15px] text-[#9a8c70]">{correct}</span>}
    </td>
  );
}

interface Props {
  cells: Map<string, CellState>;
  isActive: (row: number, col: number) => boolean;
  exerciseType: ExerciseType;
  gameMode: GameMode;
  cellFeedback: Map<string, 'correct' | 'wrong'>;
  contextVisible: boolean;
  quizPool: Array<{ row: number; col: number; done: boolean }>;
  quizShowAll: boolean;
  highlightMode: boolean;
  onCellClick: (key: string) => void;
}

export default function MultiplicationTable({
  cells, isActive, exerciseType, gameMode, cellFeedback, contextVisible,
  quizPool, quizShowAll, highlightMode, onCellClick,
}: Props) {
  const [hoverRow, setHoverRow] = useState<number | null>(null);
  const [hoverCol, setHoverCol] = useState<number | null>(null);

  const doneCells = new Set(quizPool.filter(p => p.done).flatMap(p => [`${p.row}-${p.col}`, `${p.col}-${p.row}`]));

  return (
    <div className="overflow-x-auto rounded-2xl">
      <table className="border-collapse mx-auto shadow-sm rounded-2xl overflow-hidden bg-white">
        <tbody>
          {/* Header row */}
          <tr>
            <td className="w-[42px] h-[42px] text-center border border-[#e0d4bb] bg-brand text-white font-fredoka font-bold text-base">×</td>
            {[1,2,3,4,5,6,7,8,9,10].map(j => (
              <td
                key={j}
                className={`w-[42px] h-[42px] text-center border border-[#e0d4bb] font-fredoka font-bold text-base text-white transition-colors ${
                  highlightMode && hoverCol === j ? 'bg-brand-dark' : 'bg-brand'
                }`}
              >
                {j}
              </td>
            ))}
          </tr>

          {[1,2,3,4,5,6,7,8,9,10].map(i => (
            <tr key={i}>
              <td
                className={`w-[42px] h-[42px] text-center border border-[#e0d4bb] font-fredoka font-bold text-base text-white transition-colors ${
                  highlightMode && hoverRow === i ? 'bg-brand-dark' : 'bg-brand'
                }`}
              >
                {i}
              </td>
              {[1,2,3,4,5,6,7,8,9,10].map(j => {
                const key = `${i}-${j}`;
                const active = isActive(i, j);

                if (!active) {
                  return <InactiveCell key={key} row={i} col={j} show={contextVisible} correct={i * j} />;
                }

                const cell = cells.get(key);
                if (!cell) return <td key={key} className="w-[42px] h-[42px] border border-[#e0d4bb]" />;

                return (
                  <td
                    key={key}
                    className="p-0"
                    onMouseEnter={() => { setHoverRow(i); setHoverCol(j); }}
                    onMouseLeave={() => { if (hoverRow === i) setHoverRow(null); if (hoverCol === j) setHoverCol(null); }}
                  >
                    <TableCell
                      cellKey={key}
                      cell={cell}
                      feedback={cellFeedback.get(key) ?? null}
                      exerciseType={exerciseType}
                      gameMode={gameMode}
                      quizDone={doneCells.has(key)}
                      quizShowAll={quizShowAll}
                      onCellClick={onCellClick}
                      highlightAxis={highlightMode && (hoverRow === i || hoverCol === j)}
                    />
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
