import { useEffect, useState, useRef, useCallback } from 'react';
import { DndContext, DragEndEvent, DragStartEvent, DragOverlay, PointerSensor, TouchSensor, useSensor, useSensors } from '@dnd-kit/core';
import { Square } from 'lucide-react';

import AppHeader from '../components/app/AppHeader';
import TableSelector from '../components/app/TableSelector';
import Settings from '../components/app/Settings';
import ExerciseSelector from '../components/app/ExerciseSelector';
import ModeSelector from '../components/app/ModeSelector';
import QuizBar from '../components/app/QuizBar';
import AnswerBank, { TileVisual } from '../components/app/AnswerBank';
import MultiplicationTable from '../components/app/MultiplicationTable';
import Actions from '../components/app/Actions';
import TimerStats from '../components/app/TimerStats';
import Confetti from '../components/app/Confetti';
import SessionSummaryModal from '../components/app/SessionSummaryModal';
import TafeltestQuestionCard from '../components/app/TafeltestQuestion';
import TafeltestResults from '../components/app/TafeltestResults';
import HerkenningExercise from '../components/app/HerkenningExercise';
import BreukenExercise from '../components/app/BreukenExercise';

import { useTableGame } from '../hooks/useTableGame';
import { useTimer } from '../hooks/useTimer';
import { useConfetti } from '../hooks/useConfetti';
import { saveExerciseTablesquareSession, saveTafeltestSession, type SessionSnapshot } from '../hooks/useSessionSave';
import { useTafeltest } from '../hooks/useTafeltest';
import { useStudent } from '../contexts/StudentContext';

export default function Home() {
  const { activeStudent, activeSchool } = useStudent();
  const timer = useTimer();
  const confetti = useConfetti();
  const game = useTableGame();
  const tafeltest = useTafeltest();

  const [selectedTileId, setSelectedTileId] = useState<string | null>(null);
  const [draggingValue, setDraggingValue] = useState<number | null>(null);
  const [stopSnapshot, setStopSnapshot] = useState<SessionSnapshot | null>(null);

  const isTafeltest = game.exerciseType === 'tafeltest';

  const snapshotRef = useRef<SessionSnapshot>({
    studentId: '',
    schoolId: '',
    exerciseType: game.exerciseType,
    gameMode: game.gameMode,
    selectedTables: game.selectedTables,
    halfTable: game.halfTable,
    elapsedMs: 0,
    correctCount: 0,
    totalActive: game.totalActive,
    mistakeCount: 0,
  });

  snapshotRef.current = {
    studentId: activeStudent?.id ?? '',
    schoolId: activeSchool?.id ?? '',
    exerciseType: game.exerciseType,
    gameMode: game.gameMode,
    selectedTables: game.selectedTables,
    halfTable: game.halfTable,
    elapsedMs: timer.elapsed,
    correctCount: timer.correctCount,
    totalActive: game.totalActive,
    mistakeCount: game.mistakeCount,
  };

  const handleStop = useCallback(() => {
    timer.stop();
    setStopSnapshot({ ...snapshotRef.current });
  }, [timer]);

  const handleConfirmStop = useCallback(async () => {
    if (stopSnapshot) {
      await saveExerciseTablesquareSession(stopSnapshot, false);
    }
    setStopSnapshot(null);
    game.reset();
  }, [stopSnapshot, game]);

  const handleCancelStop = useCallback(() => {
    setStopSnapshot(null);
    timer.start();
  }, [timer]);

  useEffect(() => {
    game.bridge.current = {
      start: timer.start,
      stop: timer.stop,
      reset: timer.reset,
      increment: timer.increment,
      setCount: timer.setCount,
      fire: confetti.fire,
      onComplete: () => saveExerciseTablesquareSession(snapshotRef.current, true),
    };
  });

  function handleExerciseChange(et: typeof game.exerciseType) {
    game.setExerciseType(et);
    if (et === 'tafeltest') {
      tafeltest.handleTablesChange(game.selectedTables);
      timer.reset();
    }
  }

  function handleTableSelectChange(tables: number[]) {
    game.setSelectedTables(tables);
    if (isTafeltest) tafeltest.handleTablesChange(tables);
  }

  function handleTafeltestSubmit() {
    tafeltest.submitAnswer(
      () => { timer.increment(); },
      async (finishedQuestions) => {
        timer.stop();
        confetti.fire();
        await saveTafeltestSession({
          studentId: activeStudent?.id ?? '',
          schoolId: activeSchool?.id ?? '',
          selectedTables: tafeltest.selectedTables,
          tableSecondFactor: tafeltest.tableSecondFactor,
          elapsedMs: timer.elapsed,
          questions: finishedQuestions,
          completed: true,
        });
      },
    );
    timer.start();
  }

  function handleTafeltestRetry() {
    timer.reset();
    tafeltest.reset();
  }

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }),
  );

  function handleDragStart(event: DragStartEvent) {
    const dragId = String(event.active.id);
    if (dragId.startsWith('placed|')) {
      const [, cellKey] = dragId.split('|');
      const cell = game.cells.get(cellKey);
      setDraggingValue(cell?.placedValue ?? null);
    } else {
      const tile = game.bank.find(t => t.id === dragId);
      setDraggingValue(tile?.value ?? null);
    }
  }

  function handleDragEnd(event: DragEndEvent) {
    setDraggingValue(null);
    const { active, over } = event;
    if (!over) return;

    const dragId = String(active.id);
    const targetKey = String(over.id);

    if (dragId.startsWith('placed|')) {
      const [, cellKey] = dragId.split('|');
      const cell = game.cells.get(cellKey);
      if (!cell || cell.placedValue === null) return;
      game.placeTile(`placed-${cellKey}`, cell.placedValue, targetKey, cellKey);
    } else {
      const tile = game.bank.find(t => t.id === dragId);
      if (!tile) return;
      game.placeTile(tile.id, tile.value, targetKey);
    }
    setSelectedTileId(null);
  }

  function handleCellClick(key: string) {
    if (game.exerciseType === 'quiz') {
      const [r, c] = key.split('-').map(Number);
      game.handleQuizCellClick(r, c);
      return;
    }
    if (game.exerciseType !== 'square') return;
    if (!selectedTileId) return;
    const tile = game.bank.find(t => t.id === selectedTileId);
    if (!tile) return;
    game.placeTile(tile.id, tile.value, key);
    setSelectedTileId(null);
  }

  const isQuiz = game.exerciseType === 'quiz';
  const isView = game.exerciseType === 'view';
  const timerStarted = timer.elapsed > 0;

  const doneCount = isQuiz ? game.quizPool.filter(p => p.done).length : game.filledCount;
  const totalCount = isQuiz ? game.quizPool.length : game.totalActive;

  const tafeltestTableNode = (
    <MultiplicationTable
      cells={game.cells}
      isActive={game.isActive}
      exerciseType="view"
      gameMode={1}
      cellFeedback={new Map()}
      contextVisible={true}
      quizPool={[]}
      quizShowAll={false}
      highlightMode={false}
      onCellClick={() => {}}
    />
  );

  return (
    <div className="min-h-screen bg-cream pb-14">
      <div className="max-w-[680px] mx-auto px-4">
        <AppHeader />

        <div className="mt-4 space-y-3">
          <div className="bg-white border border-line rounded-2xl shadow-sm p-4 space-y-3">
            <TableSelector selected={game.selectedTables} onChange={handleTableSelectChange} />
            {!isTafeltest && game.exerciseType !== 'herkenning' && game.exerciseType !== 'breuken' ? (
              <Settings
                halfTable={game.halfTable}
                onHalfTable={game.setHalfTable}
                halfPos={game.halfPos}
                onHalfPos={game.setHalfPos}
                highlightMode={game.highlightMode}
                onHighlight={game.setHighlightMode}
              />
            ) : isTafeltest ? (
              <label className="flex items-center gap-2 font-bold text-sm text-ink cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={tafeltest.tableSecondFactor}
                  onChange={e => tafeltest.handleSecondFactorChange(e.target.checked)}
                  className="w-4 h-4 accent-brand"
                />
                Tweede factor (bijv. 1×2, 5×2 voor tafel van 2)
              </label>
            ) : null}
          </div>

          <ExerciseSelector value={game.exerciseType} onChange={handleExerciseChange} />

          {/* ——— Herkenning ——— */}
          {game.exerciseType === 'herkenning' && (
            <HerkenningExercise selectedTables={game.selectedTables} />
          )}

          {/* ——— Breuken ——— */}
          {game.exerciseType === 'breuken' && (
            <BreukenExercise />
          )}

          {/* ——— Tafeltest ——— */}
          {isTafeltest && tafeltest.phase === 'asking' && tafeltest.currentQuestion && (
            <>
              <TafeltestQuestionCard
                question={tafeltest.currentQuestion}
                currentIndex={tafeltest.currentIndex}
                totalCount={tafeltest.totalCount}
                inputValue={tafeltest.inputValue}
                showTable={tafeltest.showTable}
                onInputChange={tafeltest.handleInputChange}
                onSubmit={handleTafeltestSubmit}
                onToggleTable={() => tafeltest.setShowTable(v => !v)}
                tableNode={tafeltestTableNode}
              />
              <TimerStats
                timeStr={timer.timeStr}
                avg={timer.avg}
                done={tafeltest.answeredCount}
                total={tafeltest.totalCount}
              />
            </>
          )}

          {isTafeltest && tafeltest.phase === 'done' && (
            <TafeltestResults
              questions={tafeltest.questions}
              elapsedMs={timer.elapsed}
              onRetry={handleTafeltestRetry}
            />
          )}

          {/* ——— Square / Quiz / View ——— */}
          {!isTafeltest && game.exerciseType !== 'herkenning' && game.exerciseType !== 'breuken' && (
            <>
              {!isQuiz && !isView && (
                <ModeSelector value={game.gameMode} onChange={game.setGameMode} />
              )}

              {isQuiz && (
                <QuizBar
                  current={game.quizCurrent}
                  poolSize={game.quizPool.length}
                  showAll={game.quizShowAll}
                  onShowAll={v => { game.setQuizShowAll(v); game.reset(); }}
                  onReset={game.reset}
                />
              )}

              <DndContext sensors={sensors} autoScroll={false} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
                {!isQuiz && !isView && (
                  <AnswerBank
                    tiles={game.bank}
                    selectedId={selectedTileId}
                    onSelect={setSelectedTileId}
                  />
                )}

                <MultiplicationTable
                  cells={game.cells}
                  isActive={game.isActive}
                  exerciseType={game.exerciseType}
                  gameMode={game.gameMode}
                  cellFeedback={game.cellFeedback}
                  contextVisible={game.contextVisible}
                  quizPool={game.quizPool}
                  quizShowAll={game.quizShowAll}
                  highlightMode={game.highlightMode}
                  onCellClick={handleCellClick}
                />
                <DragOverlay dropAnimation={null}>
                  {draggingValue !== null && <TileVisual value={draggingValue} />}
                </DragOverlay>
              </DndContext>

              <Actions
                exerciseType={game.exerciseType}
                gameMode={game.gameMode}
                contextVisible={game.contextVisible}
                timerStarted={timerStarted}
                onValidate={game.validateAll}
                onToggleContext={() => game.setContextVisible(v => !v)}
                onReset={game.reset}
                onStop={handleStop}
              />

              {(isQuiz || isView) && (
                <div className="flex justify-center gap-2.5 flex-wrap">
                  <button
                    onClick={game.reset}
                    className="px-5 py-2.5 bg-white border border-line text-brand-dark font-fredoka font-semibold text-[15px] rounded-xl shadow-sm hover:bg-brand-tint transition-colors"
                  >
                    Opnieuw
                  </button>
                  {isQuiz && timerStarted && (
                    <button
                      onClick={handleStop}
                      className="flex items-center gap-2 px-5 py-2.5 bg-red-50 border border-red-200 text-red-600 font-fredoka font-semibold text-[15px] rounded-xl shadow-sm hover:bg-red-100 transition-colors"
                    >
                      <Square className="w-3.5 h-3.5 fill-current" />
                      Stop
                    </button>
                  )}
                </div>
              )}

              <TimerStats timeStr={timer.timeStr} avg={timer.avg} done={doneCount} total={totalCount} />
            </>
          )}
        </div>

        <footer className="mt-8 pt-4 border-t border-line text-center text-[13px] font-semibold text-ink-soft">
          een app van{' '}
          <a href="https://bijleren.eu" target="_blank" rel="noopener" className="text-brand hover:text-brand-dark">
            bijleren.eu
          </a>
          {' '}— gebaseerd op het tafelvierkant-model
        </footer>
      </div>

      <Confetti active={confetti.active} />

      {stopSnapshot && (
        <SessionSummaryModal
          snapshot={stopSnapshot}
          onConfirm={handleConfirmStop}
          onCancel={handleCancelStop}
        />
      )}
    </div>
  );
}
