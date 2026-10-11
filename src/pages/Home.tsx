import { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { DndContext, DragEndEvent, DragStartEvent, DragOverlay, PointerSensor, TouchSensor, useSensor, useSensors } from '@dnd-kit/core';
import { Square, StopCircle, ChevronLeft, Play, ScanLine, Lightbulb, Youtube, Download, ExternalLink } from 'lucide-react';
import QrScannerOverlay from '../components/app/QrScannerOverlay';
import VideoHelpModal from '../components/app/VideoHelpModal';
import FeedbackModal from '../components/app/FeedbackModal';

import ExerciseSelector from '../components/app/ExerciseSelector';
import Settings from '../components/app/Settings';
import ModeSelector from '../components/app/ModeSelector';
import QuizBar from '../components/app/QuizBar';
import AnswerBank, { TileVisual } from '../components/app/AnswerBank';
import MultiplicationTable from '../components/app/MultiplicationTable';
import Actions from '../components/app/Actions';
import TimerStats from '../components/app/TimerStats';
import Confetti from '../components/app/Confetti';
import SessionSummaryModal from '../components/app/SessionSummaryModal';
import ConfirmStopModal from '../components/app/ConfirmStopModal';
import TafeltestQuestionCard from '../components/app/TafeltestQuestion';
import TafeltestResults from '../components/app/TafeltestResults';
import HerkenningExercise from '../components/app/HerkenningExercise';
import BreukenExercise from '../components/app/BreukenExercise';
import TafelBreukenExercise from '../components/app/TafelBreukenExercise';
import type { FractionType } from '../components/app/TafelBreukenExercise';
import BreukOppervlakteExercise from '../components/app/BreukOppervlakteExercise';
import TafelVolgordeExercise from '../components/app/TafelVolgordeExercise';
import type { Direction as VolgordeDirection, Difficulty as VolgordeDifficulty } from '../components/app/TafelVolgordeExercise';
import PatronenExercise from '../components/app/PatronenExercise';
import AanvullenExercise from '../components/app/AanvullenExercise';
import ZoekDeFoutExercise from '../components/app/ZoekDeFoutExercise';
import HoeveelVakjesExercise from '../components/app/HoeveelVakjesExercise';
import BreukenVergelijkenExercise from '../components/app/BreukenVergelijkenExercise';
import CalculatorSolveExercise from '../components/app/CalculatorSolveExercise';
import CalculatorSequenceExercise from '../components/app/CalculatorSequenceExercise';
import { SorteerVolgordeExercise, SorteerThuisExercise, SorteerTafelExercise } from '../components/app/SorteerExercise';
import LiniaalExercise from '../components/app/LiniaalExercise';
import RekentaalExercise from '../components/app/RekentaalExercise';

import { useTableGame } from '../hooks/useTableGame';
import { useTimer } from '../hooks/useTimer';
import { useConfetti } from '../hooks/useConfetti';
import { saveExerciseTablesquareSession, saveTafeltestSession, saveDeeltestSession, type SessionSnapshot } from '../hooks/useSessionSave';
import { useTafeltest } from '../hooks/useTafeltest';
import { useDeeltest } from '../hooks/useDeeltest';
import { useHoeveelVakjes } from '../hooks/useHoeveelVakjes';
import { useStudent } from '../contexts/StudentContext';
import { useI18n } from '../contexts/I18nContext';
import type { ExerciseType, AnswerRange, GameMode } from '../lib/types';
import { ANSWER_RANGES } from '../lib/types';

type AppPhase = 'pick' | 'configure' | 'running';

const ALL_TABLES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

const VIDEO_MAP: Partial<Record<ExerciseType, string>> = {
  'zoek-fout':          'ocrTokSDaCA',
  square:               'QTVf2q3_K5A',
  tafeltest:            'Hyqhh0S--ag',
  deeltest:             'Hyqhh0S--ag',
  volgorde:             'Q_EKRUZI52Y',
  herkenning:           'vitvJDxG75Y',
  patronen:             'iqlCx_3Umv0',
  hoeveel_vakjes:       'DSt9Ym7-5Dk',
  breuk_oppervlakte:    'p_obaol30EA',
  tafelbreuken:         'Z69cqetvsvE',
  breuken_vergelijken:  'pszfGndUzz4',
  aanvullen:            'xGe9DxYcCSw',
  quiz:                 'rD3jKPa9jVk',
};

const EXERCISE_SLUGS: Record<ExerciseType, string> = {
  square: 'tafelvierkant',
  quiz: 'quiz',
  view: 'bekijken',
  tafeltest: 'tafeltest',
  deeltest: 'deeltest',
  herkenning: 'herkenning',
  breuken: 'breuken',
  tafelbreuken: 'tafels-breuken',
  volgorde: 'volgorde',
  patronen: 'patronen',
  aanvullen: 'aanvullen',
  'zoek-fout': 'zoek-fout',
  hoeveel_vakjes: 'hoeveel-vakjes',
  breuk_oppervlakte: 'breuk-oppervlakte',
  breuken_vergelijken: 'breuken-vergelijken',
  calc_solve: 'rekenmachine-oplossen',
  calc_sequence: 'rekenmachine-tafel',
  sorteer_volgorde: 'sorteer-volgorde',
  sorteer_thuis: 'sorteer-thuis',
  sorteer_tafel: 'sorteer-tafel',
  liniaal: 'liniaal',
  rekentaal: 'rekentaal',
};

const SLUG_TO_EXERCISE: Record<string, ExerciseType> = Object.fromEntries(
  (Object.entries(EXERCISE_SLUGS) as [ExerciseType, string][]).map(([k, v]) => [v, k])
);

const EXERCISE_LABELS: Record<ExerciseType, string> = {
  square: 'Tafelvierkant',
  quiz: 'Quiz',
  view: 'Ingevuld bekijken',
  tafeltest: 'Tafeltest ×',
  deeltest: 'Tafeltest :',
  volgorde: 'Tafel in volgorde',
  herkenning: 'Herkenning',
  breuken: 'Breuken',
  tafelbreuken: 'Tafels in breuken',
  patronen: 'Patronen',
  aanvullen: 'Aanvullen',
  'zoek-fout': 'Zoek de fout',
  hoeveel_vakjes: 'Hoeveel vakjes?',
  breuk_oppervlakte: 'Breuk van een oppervlakte',
  breuken_vergelijken: 'Breuken vergelijken',
  calc_solve: 'Rekenmachine: oplossen',
  calc_sequence: 'Rekenmachine: tafel',
  sorteer_volgorde: 'Sorteer: volgorde',
  sorteer_thuis: 'Sorteer: hoort bij',
  sorteer_tafel: 'Sorteer: tafel',
  liniaal: 'Liniaal',
  rekentaal: 'Rekentaal',
};

export default function Home() {
  const { exerciseSlug } = useParams<{ exerciseSlug?: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { activeStudent, activeSchool } = useStudent();
  const { t } = useI18n();
  const timer = useTimer();
  const confetti = useConfetti();
  const game = useTableGame();
  const tafeltest = useTafeltest();
  const deeltest = useDeeltest();
  const hoeveelVakjes = useHoeveelVakjes();

  const [appPhase, setAppPhase] = useState<AppPhase>('pick');
  const [tafeltestTableAllowed, setTafeltestTableAllowed] = useState(false);
  const [tafeltestTableEverUsed, setTafeltestTableEverUsed] = useState(false);
  const [deeltestTableAllowed, setDeeltestTableAllowed] = useState(false);
  const [deeltestTableEverUsed, setDeeltestTableEverUsed] = useState(false);
  const [tafelbreukTypes, setTafelbreukTypes] = useState<FractionType[]>(['stambreuk']);
  const [volgordeDirections, setVolgordeDirections] = useState<VolgordeDirection[]>(['oplopend']);
  const [volgordeDifficulty, setVolgordeDifficulty] = useState<VolgordeDifficulty>('eenvoudig');
  const [tafelbreukStopping, setTafelbreukStopping] = useState(false);
  const [breukOppervlakteStopping, setBreukOppervlakteStopping] = useState(false);
  const [breukOppervlakteHint, setBreukOppervlakteHint] = useState(false);
  const [breukVergelijkenCorrect, setBreukVergelijkenCorrect] = useState(0);
  const [breukVergelijkenMistakes, setBreukVergelijkenMistakes] = useState(0);
  const [selectedTileId, setSelectedTileId] = useState<string | null>(null);
  const [draggingValue, setDraggingValue] = useState<number | null>(null);
  const [stopSnapshot, setStopSnapshot] = useState<SessionSnapshot | null>(null);
  const [showStopConfirm, setShowStopConfirm] = useState(false);
  const runStartRef = useRef<number | null>(null);
  const liveStatsRef = useRef({ correct: 0, mistakes: 0 });
  const [showScanner, setShowScanner] = useState(false);
  const [switchToast, setSwitchToast] = useState('');
  const [showVideoHelp, setShowVideoHelp] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);

  const isTafeltest = game.exerciseType === 'tafeltest';
  const isDeeltest = game.exerciseType === 'deeltest';
  const isHoeveelVakjes = game.exerciseType === 'hoeveel_vakjes';
  const isBreukOppervlakte = game.exerciseType === 'breuk_oppervlakte';
  const isCalcSolve = game.exerciseType === 'calc_solve';
  const isCalcSequence = game.exerciseType === 'calc_sequence';
  const isSorteerVolgorde = game.exerciseType === 'sorteer_volgorde';
  const isSorteerThuis = game.exerciseType === 'sorteer_thuis';
  const isSorteerTafel = game.exerciseType === 'sorteer_tafel';
  const isSorteer = isSorteerVolgorde || isSorteerThuis || isSorteerTafel;
  const isLiniaal = game.exerciseType === 'liniaal';
  const isRekentaal = game.exerciseType === 'rekentaal';

  // Deep-link: visiting /oefenen/:slug directly → jump to configure for that exercise.
  // Also parse optional query params to prefill settings:
  //   ?tafels=2,5,7        → selected tables
  //   ?modus=antwoorden    → selection mode (tafels | antwoorden)
  //   ?reeks=1-20,21-50   → selected answer ranges
  //   ?spelmodus=2         → game mode (1 | 2 | 3)
  //   ?helft=1             → half table on
  //   ?helftPos=bo         → half position (bo | on)
  //   ?markeren=1          → highlight mode on
  // Params are stripped from the URL after reading so the address bar stays clean.
  useEffect(() => {
    if (!exerciseSlug) return;
    const et = SLUG_TO_EXERCISE[exerciseSlug];
    if (!et) { navigate('/oefenen', { replace: true }); return; }
    game.setExerciseType(et);

    // Parse query params for prefilling
    const params = new URLSearchParams(window.location.search);
    let hasParams = false;

    const tafels = params.get('tafels');
    if (tafels) {
      const parsed = tafels.split(',').map(n => parseInt(n, 10)).filter(n => n >= 1 && n <= 10);
      if (parsed.length > 0) { game.setSelectedTables(parsed); hasParams = true; }
    }

    const modus = params.get('modus');
    if (modus === 'antwoorden') { game.setSelectionMode('answers'); hasParams = true; }
    else if (modus === 'tafels') { game.setSelectionMode('tables'); hasParams = true; }

    const reeks = params.get('reeks');
    if (reeks) {
      const ranges = reeks.split(',').filter((r): r is AnswerRange => ['1-20','21-50','51-100'].includes(r));
      if (ranges.length > 0) { game.setSelectedAnswerRanges(ranges); hasParams = true; }
    }

    const spelmodus = params.get('spelmodus');
    if (spelmodus) {
      const gm = parseInt(spelmodus, 10);
      if (gm >= 1 && gm <= 3) { game.setGameMode(gm as GameMode); hasParams = true; }
    }

    const helft = params.get('helft');
    if (helft === '1') { game.setHalfTable(true); hasParams = true; }

    const helftPos = params.get('helftPos');
    if (helftPos === 'bo') { game.setHalfPos('top-left'); hasParams = true; }
    else if (helftPos === 'on') { game.setHalfPos('bottom-right'); hasParams = true; }

    const markeren = params.get('markeren');
    if (markeren === '1') { game.setHighlightMode(true); hasParams = true; }

    // Strip query params from URL for clean address bar
    if (hasParams) {
      window.history.replaceState({}, '', window.location.pathname);
    }

    if (et === 'tafeltest') tafeltest.handleTablesChange(game.selectedTables);
    if (et === 'deeltest') deeltest.handleTablesChange(game.selectedTables);
    setAppPhase('configure');
  }, [exerciseSlug]); // eslint-disable-line react-hooks/exhaustive-deps

  // Nav "oefenen" button clicked: reset to exercise picker
  const navTs = (location.state as { navTs?: number } | null)?.navTs;
  useEffect(() => {
    if (!navTs) return;
    setAppPhase('pick');
  }, [navTs]); // eslint-disable-line react-hooks/exhaustive-deps

  // Show a brief toast when the active student changes via QR scan
  const prevStudentId = useRef<string | null>(null);
  useEffect(() => {
    const newId = activeStudent?.id ?? null;
    const prevId = prevStudentId.current;
    if (prevId !== null && newId !== null && prevId !== newId) {
      setSwitchToast(`Gewisseld naar ${activeStudent!.first_name}`);
      const t = setTimeout(() => setSwitchToast(''), 2500);
      return () => clearTimeout(t);
    }
    prevStudentId.current = newId;
  }, [activeStudent]); // eslint-disable-line react-hooks/exhaustive-deps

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

  // Auto-select first remaining tile after placing one
  useEffect(() => {
    if (game.exerciseType === 'square' && selectedTileId === null && game.bank.length > 0) {
      setSelectedTileId(game.bank[0].id);
    }
  }, [game.bank, game.exerciseType]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Stop / session save ───────────────────────────────────────────────────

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
    setAppPhase('configure');
  }, [stopSnapshot, game]);

  const handleCancelStop = useCallback(() => {
    setStopSnapshot(null);
    timer.start();
  }, [timer]);

  // ── Phase transitions ─────────────────────────────────────────────────────

  function handlePickExercise(et: ExerciseType) {
    game.setExerciseType(et);
    if (et === 'tafeltest') {
      tafeltest.handleTablesChange(game.selectedTables);
      timer.reset();
    } else if (et === 'deeltest') {
      deeltest.handleTablesChange(game.selectedTables);
      timer.reset();
    }
    setAppPhase('configure');
    navigate(`/oefenen/${EXERCISE_SLUGS[et]}`);
  }

  function handleExerciseChange(et: ExerciseType) {
    game.setExerciseType(et);
    if (et === 'tafeltest') {
      tafeltest.handleTablesChange(game.selectedTables);
      timer.reset();
    } else if (et === 'deeltest') {
      deeltest.handleTablesChange(game.selectedTables);
      timer.reset();
    }
    navigate(`/oefenen/${EXERCISE_SLUGS[et]}`);
  }

  function handleStart() {
    game.reset();
    setTafelbreukStopping(false);
    setBreukOppervlakteStopping(false);
    setBreukOppervlakteHint(false);
    setBreukVergelijkenCorrect(0);
    setBreukVergelijkenMistakes(0);
    runStartRef.current = Date.now();
    liveStatsRef.current = { correct: 0, mistakes: 0 };
    if (isTafeltest) {
      tafeltest.handleTablesChange(game.selectedTables);
      timer.reset();
      setTafeltestTableEverUsed(tafeltestTableAllowed);
    } else if (isDeeltest) {
      deeltest.handleTablesChange(game.selectedTables);
      timer.reset();
      setDeeltestTableEverUsed(deeltestTableAllowed);
    } else if (isHoeveelVakjes) {
      hoeveelVakjes.start(game.selectedTables, 20);
      timer.reset();
      timer.start();
    } else if (game.exerciseType === 'herkenning' || game.exerciseType === 'breuken_vergelijken') {
      timer.reset();
      timer.start();
    }
    setAppPhase('running');
  }

  function handleStopRunning() {
    setShowVideoHelp(false);
    const et = game.exerciseType;
    if (et === 'view') {
      setAppPhase('configure');
      return;
    }
    if (et === 'square' || et === 'quiz') {
      handleStop(); // shows SessionSummaryModal with full stats
      return;
    }
    // All other exercise types: show simple confirmation modal
    setShowStopConfirm(true);
  }

  const handleConfirmStopUnified = useCallback(async () => {
    const et = game.exerciseType;
    const elapsedMs = runStartRef.current ? Date.now() - runStartRef.current : 0;

    if (et === 'tafeltest') {
      await saveTafeltestSession({
        studentId: activeStudent?.id ?? '',
        schoolId: activeSchool?.id ?? '',
        selectedTables: tafeltest.selectedTables,
        tableSecondFactor: tafeltest.tableSecondFactor,
        elapsedMs: timer.elapsed,
        questions: tafeltest.questions,
        completed: false,
        tableUsed: tafeltestTableEverUsed,
      });
      tafeltest.reset();
      timer.reset();
      setTafeltestTableEverUsed(false);
    } else if (et === 'deeltest') {
      await saveDeeltestSession({
        studentId: activeStudent?.id ?? '',
        schoolId: activeSchool?.id ?? '',
        selectedTables: deeltest.selectedTables,
        tableSecondFactor: deeltest.tableSecondFactor,
        elapsedMs: timer.elapsed,
        questions: deeltest.questions,
        completed: false,
        tableUsed: deeltestTableEverUsed,
      });
      deeltest.reset();
      timer.reset();
      setDeeltestTableEverUsed(false);
    } else if (et === 'hoeveel_vakjes') {
      timer.stop();
      await saveExerciseTablesquareSession({
        studentId: activeStudent?.id ?? '',
        schoolId: activeSchool?.id ?? '',
        exerciseType: 'hoeveel_vakjes',
        gameMode: 1,
        selectedTables: game.selectedTables,
        halfTable: false,
        elapsedMs,
        correctCount: hoeveelVakjes.correctCount,
        totalActive: hoeveelVakjes.questions.length,
        mistakeCount: hoeveelVakjes.mistakeCount,
      }, false);
      hoeveelVakjes.reset();
    } else if (et !== 'view') {
      if (et === 'herkenning' || et === 'breuken_vergelijken') timer.stop();
      // For zoek-fout: rounds completed; for herkenning: total questions attempted
      const totalActive = et === 'zoek-fout'
        ? liveStatsRef.current.correct
        : et === 'herkenning'
          ? liveStatsRef.current.correct + liveStatsRef.current.mistakes
          : game.totalActive;
      await saveExerciseTablesquareSession({
        studentId: activeStudent?.id ?? '',
        schoolId: activeSchool?.id ?? '',
        exerciseType: et,
        gameMode: game.gameMode,
        selectedTables: game.selectedTables,
        halfTable: game.halfTable,
        elapsedMs,
        correctCount: liveStatsRef.current.correct,
        totalActive,
        mistakeCount: liveStatsRef.current.mistakes,
      }, false);
    }

    setShowStopConfirm(false);

    if (et === 'tafelbreuken') {
      setTafelbreukStopping(true);
      return; // onStopped callback handles setAppPhase('configure')
    }
    if (et === 'breuk_oppervlakte') {
      setBreukOppervlakteStopping(true);
      return;
    }
    setAppPhase('configure');
  }, [game, activeStudent, activeSchool, tafeltest, timer]);

  function handleTafeltestRetry() {
    timer.reset();
    tafeltest.reset();
    setTafeltestTableEverUsed(tafeltestTableAllowed);
  }

  function handleTafeltestBack() {
    timer.reset();
    tafeltest.reset();
    setTafeltestTableEverUsed(false);
    setAppPhase('configure');
  }

  function handleDeeltestRetry() {
    timer.reset();
    deeltest.reset();
    setDeeltestTableEverUsed(deeltestTableAllowed);
  }

  function handleDeeltestBack() {
    timer.reset();
    deeltest.reset();
    setDeeltestTableEverUsed(false);
    setAppPhase('configure');
  }

  async function handleHoeveelVakjesDone() {
    timer.stop();
    confetti.fire();
    const elapsedMs = runStartRef.current ? Date.now() - runStartRef.current : timer.elapsed;
    await saveExerciseTablesquareSession({
      studentId: activeStudent?.id ?? '',
      schoolId: activeSchool?.id ?? '',
      exerciseType: 'hoeveel_vakjes',
      gameMode: 1,
      selectedTables: game.selectedTables,
      halfTable: false,
      elapsedMs,
      correctCount: hoeveelVakjes.correctCount,
      totalActive: hoeveelVakjes.questions.length,
      mistakeCount: hoeveelVakjes.mistakeCount,
    }, true);
  }

  // ── Table selection ───────────────────────────────────────────────────────

  function toggleTable(n: number) {
    const next = game.selectedTables.includes(n)
      ? game.selectedTables.filter(t => t !== n)
      : [...game.selectedTables, n].sort((a, b) => a - b);
    game.setSelectedTables(next);
    if (isTafeltest) tafeltest.handleTablesChange(next);
    if (isDeeltest) deeltest.handleTablesChange(next);
  }

  function toggleAllTables() {
    const next = game.selectedTables.length === 10 ? [] : ALL_TABLES;
    game.setSelectedTables(next);
    if (isTafeltest) tafeltest.handleTablesChange(next);
    if (isDeeltest) deeltest.handleTablesChange(next);
  }

  // ── Drag & drop ───────────────────────────────────────────────────────────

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
          tableUsed: tafeltestTableEverUsed,
        });
      },
    );
    timer.start();
  }

  function handleDeeltestSubmit() {
    deeltest.submitAnswer(
      () => { timer.increment(); },
      async (finishedQuestions) => {
        timer.stop();
        confetti.fire();
        await saveDeeltestSession({
          studentId: activeStudent?.id ?? '',
          schoolId: activeSchool?.id ?? '',
          selectedTables: deeltest.selectedTables,
          tableSecondFactor: deeltest.tableSecondFactor,
          elapsedMs: timer.elapsed,
          questions: finishedQuestions,
          completed: true,
          tableUsed: deeltestTableEverUsed,
        });
      },
    );
    timer.start();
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

  // Tables for herkenning: when in answers mode, derive tables whose products overlap selected ranges
  const herkenningTables = game.selectionMode === 'answers'
    ? ALL_TABLES.filter(t => ALL_TABLES.some(r => {
        const product = r * t;
        return game.selectedAnswerRanges.some(k => {
          const range = ANSWER_RANGES.find(x => x.key === k);
          return range ? product >= range.min && product <= range.max : false;
        });
      }))
    : game.selectedTables;

  // ── Tables label for running header ───────────────────────────────────────
  const tablesLabel =
    game.selectionMode === 'answers'
      ? (game.selectedAnswerRanges.length === 0 ? '—' : game.selectedAnswerRanges.map(k => ANSWER_RANGES.find(r => r.key === k)?.label).join(', '))
      : game.selectedTables.length === 10 ? t('home.allTables')
      : game.selectedTables.length === 0 ? '—'
      : `${t('home.tables')} ${game.selectedTables.join(', ')}`;

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-cream pb-14">
      <div className="max-w-[680px] mx-auto px-4">

        {/* ══ PICK PHASE ══ */}
        {appPhase === 'pick' && (
          <div className="pt-8 space-y-4">
            <div className="text-center">
              <h2 className="font-fredoka font-bold text-2xl text-ink">{t('home.pickTitle')}</h2>
              <p className="text-sm font-semibold text-ink-soft mt-1">{t('home.pickSubtitle')}</p>
            </div>

            {/* Tablesquare download banner */}
            <a
              href="https://blinkqr.app/qr/1JWJXXS47B"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 bg-brand-tint border border-brand-soft/60 rounded-2xl px-4 py-3 hover:bg-brand-tint/80 transition-colors group"
            >
              <div className="w-9 h-9 rounded-xl bg-brand flex items-center justify-center flex-shrink-0 shadow-sm">
                <Download className="w-4 h-4 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-fredoka font-semibold text-sm text-ink leading-tight">Download het tafelvierkant</p>
                <p className="text-[11px] font-semibold text-ink-soft mt-0.5 leading-relaxed">PDF op A4 in dezelfde kleuren, klaar om af te drukken</p>
              </div>
              <ExternalLink className="w-4 h-4 text-brand flex-shrink-0" />
            </a>

            <ExerciseSelector mode="pick" value={game.exerciseType} onChange={handlePickExercise} />
          </div>
        )}

        {/* ══ CONFIGURE PHASE ══ */}
        {appPhase === 'configure' && (
          <div className="pt-6 space-y-3">

            {/* Back to pick */}
            <button
              onClick={() => { setAppPhase('pick'); navigate('/oefenen'); }}
              className="flex items-center gap-1.5 text-sm font-bold text-ink-soft hover:text-brand transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
              {t('home.otherExercise')}
            </button>

            {/* Exercise type dropdown */}
            <ExerciseSelector mode="dropdown" value={game.exerciseType} onChange={handleExerciseChange} />

            {/* Selection mode + picker — hidden for breuken and breuken_vergelijken; tafelbreuken always uses table mode */}
            {game.exerciseType !== 'breuken' && game.exerciseType !== 'breuken_vergelijken' && (
              <div className="bg-white border border-line rounded-2xl shadow-sm p-4 space-y-3">

                {/* Toggle: tafels vs antwoorden — not shown for tafelbreuken */}
                {game.exerciseType !== 'tafelbreuken' && game.exerciseType !== 'breuk_oppervlakte' && (
                  <div className="flex rounded-xl border border-line overflow-hidden">
                    <button
                      onClick={() => game.setSelectionMode('tables')}
                      className={`flex-1 py-2 text-sm font-bold transition-colors ${
                        game.selectionMode === 'tables'
                          ? 'bg-brand text-white'
                          : 'bg-white text-ink-soft hover:bg-brand-tint'
                      }`}
                    >
                      {t('home.onTable')}
                    </button>
                    <button
                      onClick={() => game.setSelectionMode('answers')}
                      className={`flex-1 py-2 text-sm font-bold transition-colors border-l border-line ${
                        game.selectionMode === 'answers'
                          ? 'bg-brand text-white'
                          : 'bg-white text-ink-soft hover:bg-brand-tint'
                      }`}
                    >
                      {t('home.onAnswer')}
                    </button>
                  </div>
                )}

                {/* Tables selector */}
                {(game.selectionMode === 'tables' || game.exerciseType === 'tafelbreuken' || game.exerciseType === 'breuk_oppervlakte') && (
                  <>
                    <div className="grid grid-cols-5 gap-2">
                      {ALL_TABLES.map(n => (
                        <label
                          key={n}
                          className={`flex items-center justify-center gap-1.5 text-sm font-bold rounded-xl px-2 py-2.5 cursor-pointer transition-colors select-none border ${
                            game.selectedTables.includes(n)
                              ? 'bg-brand border-brand text-white'
                              : 'bg-brand-tint border-brand-soft/40 text-ink hover:bg-brand-soft/30'
                          }`}
                        >
                          <input type="checkbox" checked={game.selectedTables.includes(n)} onChange={() => toggleTable(n)} className="w-3.5 h-3.5 accent-brand flex-shrink-0" />
                          {n}
                        </label>
                      ))}
                    </div>
                    <button
                      onClick={toggleAllTables}
                      className="w-full py-2 bg-white border border-line text-ink-soft font-fredoka font-semibold text-sm rounded-lg hover:bg-brand-tint transition-colors"
                    >
                      {game.selectedTables.length === 10 ? t('home.allOff') : t('home.allOn')}
                    </button>
                  </>
                )}

                {/* Answer ranges selector */}
                {game.selectionMode === 'answers' && game.exerciseType !== 'tafelbreuken' && (
                  <div className="flex gap-2">
                    {ANSWER_RANGES.map(range => {
                      const active = game.selectedAnswerRanges.includes(range.key as AnswerRange);
                      return (
                        <label
                          key={range.key}
                          className={`flex-1 flex items-center justify-center py-3 rounded-xl border text-sm font-bold cursor-pointer transition-colors select-none ${
                            active
                              ? 'bg-brand border-brand text-white'
                              : 'bg-brand-tint border-brand-soft/40 text-ink hover:bg-brand-soft/30'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={active}
                            onChange={() => {
                              const k = range.key as AnswerRange;
                              game.setSelectedAnswerRanges(prev =>
                                prev.includes(k) ? prev.filter(r => r !== k) : [...prev, k]
                              );
                            }}
                            className="w-3.5 h-3.5 accent-brand flex-shrink-0 mr-1.5"
                          />
                          {range.label}
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Per-type settings */}
            {game.exerciseType === 'square' && (
              <div className="bg-white border border-line rounded-2xl shadow-sm p-4 space-y-3">
                <p className="text-xs font-bold text-ink-soft uppercase tracking-wide">{t('home.options')}</p>
                <ModeSelector value={game.gameMode} onChange={game.setGameMode} />
                <Settings
                  halfTable={game.halfTable}
                  onHalfTable={game.setHalfTable}
                  halfPos={game.halfPos}
                  onHalfPos={game.setHalfPos}
                  highlightMode={game.highlightMode}
                  onHighlight={game.setHighlightMode}
                />
              </div>
            )}

            {game.exerciseType === 'zoek-fout' && (
              <div className="bg-white border border-line rounded-2xl shadow-sm p-4 space-y-3">
                <p className="text-xs font-bold text-ink-soft uppercase tracking-wide">{t('home.options')}</p>
                <Settings
                  halfTable={game.halfTable}
                  onHalfTable={game.setHalfTable}
                  halfPos={game.halfPos}
                  onHalfPos={game.setHalfPos}
                  highlightMode={game.highlightMode}
                  onHighlight={game.setHighlightMode}
                />
              </div>
            )}

            {game.exerciseType === 'quiz' && (
              <div className="bg-white border border-line rounded-2xl shadow-sm p-4">
                <label className="flex items-center gap-2 font-bold text-sm text-ink cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={game.quizShowAll}
                    onChange={e => game.setQuizShowAll(e.target.checked)}
                    className="w-4 h-4 accent-brand"
                  />
                  {t('home.startWithVisible')}
                </label>
              </div>
            )}

            {isTafeltest && (
              <div className="bg-white border border-line rounded-2xl shadow-sm p-4 space-y-3">
                <label className="flex items-center gap-2 font-bold text-sm text-ink cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={tafeltest.tableSecondFactor}
                    onChange={e => tafeltest.handleSecondFactorChange(e.target.checked)}
                    className="w-4 h-4 accent-brand"
                  />
                  {t('home.secondFactor')}
                </label>
                <label className="flex items-center gap-2 font-bold text-sm text-ink cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={tafeltestTableAllowed}
                    onChange={e => setTafeltestTableAllowed(e.target.checked)}
                    className="w-4 h-4 accent-brand"
                  />
                  {t('home.tableSquareAvailable')}
                </label>
              </div>
            )}

            {isDeeltest && (
              <div className="bg-white border border-line rounded-2xl shadow-sm p-4">
                <label className="flex items-center gap-2 font-bold text-sm text-ink cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={deeltestTableAllowed}
                    onChange={e => setDeeltestTableAllowed(e.target.checked)}
                    className="w-4 h-4 accent-brand"
                  />
                  {t('home.tableSquareAvailable')}
                </label>
              </div>
            )}

            {(game.exerciseType === 'tafelbreuken' || game.exerciseType === 'breuk_oppervlakte') && (
              <div className="bg-white border border-line rounded-2xl shadow-sm p-4 space-y-2">
                <p className="text-xs font-bold text-ink-soft uppercase tracking-wide">{t('home.fractionType')}</p>
                {(['stambreuk', 'echt'] as FractionType[]).map(type => {
                  const isStam = type === 'stambreuk';
                  const checked = tafelbreukTypes.includes(type);
                  return (
                    <label key={type} className="flex items-center gap-3 cursor-pointer select-none group">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => {
                          setTafelbreukTypes(prev => {
                            const next = prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type];
                            return next.length === 0 ? prev : next;
                          });
                        }}
                        className="w-4 h-4 accent-brand"
                      />
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-bold text-sm text-ink leading-tight">
                          {isStam ? t('home.unitFractions') : t('home.realFractions')}
                        </p>
                        <span className="text-[11px] font-semibold text-ink-soft flex items-center gap-1">
                          bijv.{' '}
                          <span className="inline-flex flex-col items-center leading-none mx-0.5" style={{ fontSize: 10 }}>
                            <span className="font-bold">{isStam ? '1' : '2'}</span>
                            <span className="w-full border-t border-current" style={{ borderTopWidth: 1.5 }} />
                            <span className="font-bold">3</span>
                          </span>
                          {' '}van 21 = {isStam ? '7' : '14'}
                        </span>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}

            {game.exerciseType === 'volgorde' && (
              <div className="bg-white border border-line rounded-2xl shadow-sm p-4 space-y-4">
                <div className="space-y-2">
                  <p className="text-xs font-bold text-ink-soft uppercase tracking-wide">{t('home.direction')}</p>
                  {(['oplopend', 'aflopend'] as VolgordeDirection[]).map(dir => (
                    <label key={dir} className="flex items-center gap-3 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={volgordeDirections.includes(dir)}
                        onChange={() => {
                          setVolgordeDirections(prev => {
                            const next = prev.includes(dir) ? prev.filter(d => d !== dir) : [...prev, dir];
                            return next.length === 0 ? prev : next;
                          });
                        }}
                        className="w-4 h-4 accent-brand"
                      />
                      <span className="font-bold text-sm text-ink capitalize">{dir}</span>
                      <span className="text-xs text-ink-soft">{dir === 'oplopend' ? '1×, 2×, ... 10×' : '10×, 9×, ... 1×'}</span>
                    </label>
                  ))}
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-bold text-ink-soft uppercase tracking-wide">{t('home.distractors')}</p>
                  {(['eenvoudig', 'moeilijk'] as VolgordeDifficulty[]).map(diff => (
                    <label key={diff} className="flex items-center gap-3 cursor-pointer select-none">
                      <input
                        type="radio"
                        name="volgorde-difficulty"
                        value={diff}
                        checked={volgordeDifficulty === diff}
                        onChange={() => setVolgordeDifficulty(diff)}
                        className="w-4 h-4 accent-brand"
                      />
                      <div>
                        <span className="font-bold text-sm text-ink capitalize">{diff}</span>
                        <span className="ml-2 text-xs text-ink-soft">
                          {diff === 'eenvoudig' ? 'Geen getallen uit de huidige tafel' : 'Kan ook tafelsgetallen bevatten'}
                        </span>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* Start button */}
            <button
              onClick={handleStart}
              disabled={
                (game.exerciseType === 'tafelbreuken' || game.exerciseType === 'breuk_oppervlakte')
                  ? game.selectedTables.length === 0
                  : game.exerciseType !== 'breuken' && game.exerciseType !== 'breuken_vergelijken' && (
                      game.selectionMode === 'tables' ? game.selectedTables.length === 0 : game.selectedAnswerRanges.length === 0
                    )
              }
              className="w-full flex items-center justify-center gap-2.5 py-4 bg-brand hover:bg-brand-dark disabled:opacity-40 disabled:cursor-not-allowed text-white font-fredoka font-bold text-lg rounded-2xl shadow-md hover:shadow-lg transition-all duration-200 hover:-translate-y-0.5"
            >
              <Play className="w-5 h-5 fill-current" />
              {t('home.startExercise')}
            </button>

            {((game.exerciseType === 'tafelbreuken' || game.exerciseType === 'breuk_oppervlakte') || (game.exerciseType !== 'breuken' && game.exerciseType !== 'breuken_vergelijken' && game.selectionMode === 'tables'))
              && game.selectedTables.length === 0 && (
              <p className="text-center text-xs font-semibold text-ink-soft">
                {t('home.selectTableFirst')}
              </p>
            )}
            {game.exerciseType !== 'breuken' && game.exerciseType !== 'breuken_vergelijken' && game.exerciseType !== 'tafelbreuken' && game.exerciseType !== 'breuk_oppervlakte' && game.selectionMode === 'answers' && game.selectedAnswerRanges.length === 0 && (
              <p className="text-center text-xs font-semibold text-ink-soft">
                {t('home.selectRangeFirst')}
              </p>
            )}
          </div>
        )}

        {/* ══ RUNNING PHASE ══ */}
        {appPhase === 'running' && (
          <div className="pt-4 space-y-3">

            {/* Compact running header */}
            <div className="flex items-center justify-between bg-white border border-line rounded-2xl shadow-sm px-4 py-3">
              <div className="flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-3 min-w-0">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="font-fredoka font-bold text-base text-ink truncate">
                    {EXERCISE_LABELS[game.exerciseType]}
                  </span>
                  {VIDEO_MAP[game.exerciseType] && (
                    <button
                      onClick={() => setShowVideoHelp(true)}
                      title="Bekijk uitlegvideo"
                      className="flex-shrink-0 w-6 h-6 flex items-center justify-center rounded-md text-red-500 hover:text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <Youtube className="w-4 h-4" />
                    </button>
                  )}
                </div>
                {game.exerciseType !== 'breuken' && game.exerciseType !== 'breuken_vergelijken' && (
                  <span className="text-xs font-bold text-ink-soft truncate">
                    {(game.exerciseType === 'tafelbreuken' || game.exerciseType === 'breuk_oppervlakte')
                      ? (game.selectedTables.length === 10 ? t('home.allTables') : `${t('home.tables')} ${game.selectedTables.join(', ')}`)
                      : tablesLabel
                    }
                  </span>
                )}
              </div>
              {isView ? (
                <button
                  onClick={() => setAppPhase('configure')}
                  className="flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-brand-tint border border-line text-ink font-fredoka font-semibold text-sm rounded-xl transition-colors flex-shrink-0 ml-3"
                >
                  <ChevronLeft className="w-4 h-4" />
                  {t('home.back')}
                </button>
              ) : (
                <div className="flex items-center gap-2 flex-shrink-0 ml-3">
                  {game.exerciseType === 'herkenning' && (
                    <span className="font-fredoka font-bold text-sm text-ink tabular-nums bg-brand-tint border border-brand-soft px-2.5 py-1.5 rounded-xl">
                      {timer.timeStr}
                    </span>
                  )}
                  {isHoeveelVakjes && hoeveelVakjes.phase === 'asking' && (
                    <>
                      <span className="font-fredoka font-bold text-sm text-green-600 bg-green-50 border border-green-200 px-2.5 py-1.5 rounded-xl tabular-nums">
                        ✓ {hoeveelVakjes.correctCount}
                      </span>
                      <span className="font-fredoka font-bold text-sm text-red-500 bg-red-50 border border-red-200 px-2.5 py-1.5 rounded-xl tabular-nums">
                        ✗ {hoeveelVakjes.mistakeCount}
                      </span>
                    </>
                  )}
                  {game.exerciseType === 'breuken_vergelijken' && (
                    <>
                      <span className="font-fredoka font-bold text-sm text-ink tabular-nums bg-brand-tint border border-brand-soft px-2.5 py-1.5 rounded-xl">
                        {timer.timeStr}
                      </span>
                      <span className="font-fredoka font-bold text-sm text-green-600 bg-green-50 border border-green-200 px-2.5 py-1.5 rounded-xl tabular-nums">
                        ✓ {breukVergelijkenCorrect}
                      </span>
                      <span className="font-fredoka font-bold text-sm text-red-500 bg-red-50 border border-red-200 px-2.5 py-1.5 rounded-xl tabular-nums">
                        ✗ {breukVergelijkenMistakes}
                      </span>
                    </>
                  )}
                  {isBreukOppervlakte && (
                    <button
                      onClick={() => setBreukOppervlakteHint(v => !v)}
                      className={`flex items-center gap-1.5 px-3 py-2 border font-fredoka font-semibold text-sm rounded-xl transition-colors ${
                        breukOppervlakteHint
                          ? 'bg-amber-50 border-amber-300 text-amber-700'
                          : 'bg-white border-line text-ink-soft hover:bg-amber-50 hover:border-amber-300 hover:text-amber-700'
                      }`}
                    >
                      <Lightbulb className="w-4 h-4" />
                      {t('home.hint')}
                    </button>
                  )}
                  <button
                    onClick={handleStopRunning}
                    className="flex items-center gap-1.5 px-3 py-2 bg-red-50 hover:bg-red-100 border border-red-200 text-red-600 font-fredoka font-semibold text-sm rounded-xl transition-colors"
                  >
                    <StopCircle className="w-4 h-4" />
                    {t('home.stop')}
                  </button>
                </div>
              )}
            </div>

            {/* Naslag, geen invuloefening: grijze vakjes zijn niet gekozen tafels */}
            {isView && (
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 bg-brand-tint border border-brand-soft/60 rounded-2xl px-4 py-3">
                <p className="flex-1 text-sm font-semibold text-ink-soft">
                  {t('home.viewHint')}
                </p>
                <button
                  onClick={() => { handleExerciseChange('square'); setAppPhase('configure'); }}
                  className="flex items-center justify-center gap-1.5 px-3 py-2 bg-brand hover:bg-brand/90 text-white font-fredoka font-semibold text-sm rounded-xl transition-colors flex-shrink-0"
                >
                  <Square className="w-4 h-4" />
                  {t('home.viewHintButton')}
                </button>
              </div>
            )}

            {/* ── Herkenning ── */}
            {game.exerciseType === 'herkenning' && (
              <HerkenningExercise
                selectedTables={herkenningTables}
                onCorrect={() => { liveStatsRef.current.correct++; }}
                onMistake={() => { liveStatsRef.current.mistakes++; }}
              />
            )}

            {/* ── Tafel in volgorde ── */}
            {game.exerciseType === 'volgorde' && (
              <TafelVolgordeExercise
                selectedTables={game.selectedTables}
                directions={volgordeDirections}
                difficulty={volgordeDifficulty}
                onCorrect={() => { liveStatsRef.current.correct++; }}
                onMistake={() => { liveStatsRef.current.mistakes++; }}
              />
            )}

            {/* ── Patronen ── */}
            {game.exerciseType === 'patronen' && (
              <PatronenExercise
                selectedTables={game.selectedTables}
                onCorrect={() => { liveStatsRef.current.correct++; }}
              />
            )}

            {/* ── Aanvullen ── */}
            {game.exerciseType === 'aanvullen' && (
              <AanvullenExercise
                selectedTables={game.selectedTables}
                onCorrect={() => { liveStatsRef.current.correct++; }}
              />
            )}

            {/* ── Zoek de fout ── */}
            {game.exerciseType === 'zoek-fout' && (
              <ZoekDeFoutExercise
                isActive={game.isActive}
                highlightMode={game.highlightMode}
                onCorrect={() => { liveStatsRef.current.correct++; }}
                onMistake={() => { liveStatsRef.current.mistakes++; }}
              />
            )}

            {/* ── Hoeveel vakjes ── */}
            {isHoeveelVakjes && hoeveelVakjes.phase === 'asking' && (
              <HoeveelVakjesExercise
                state={hoeveelVakjes}
                onComplete={handleHoeveelVakjesDone}
              />
            )}

            {isHoeveelVakjes && hoeveelVakjes.phase === 'done' && (
              <div className="bg-white border border-line rounded-2xl shadow-sm p-6 text-center space-y-4">
                <div className="text-5xl">🎉</div>
                <p className="font-fredoka font-bold text-2xl text-ink">{t('home.done')}</p>
                <p className="font-fredoka text-base text-ink-soft">
                  {hoeveelVakjes.correctCount} {t('home.of')} {hoeveelVakjes.questions.length} {t('home.correct')}
                  {hoeveelVakjes.mistakeCount > 0 && ` (${hoeveelVakjes.mistakeCount} ${t('home.wrong')})`}
                </p>
                <button
                  onClick={() => { hoeveelVakjes.start(game.selectedTables, 20); timer.reset(); timer.start(); }}
                  className="w-full py-3 bg-brand hover:bg-brand-dark text-white font-fredoka font-bold text-base rounded-xl transition-colors"
                >
                  {t('home.tryAgain')}
                </button>
                <button
                  onClick={() => { hoeveelVakjes.reset(); setAppPhase('pick'); navigate('/oefenen'); }}
                  className="w-full py-3 bg-white hover:bg-brand-tint text-ink font-fredoka font-semibold text-base rounded-xl border border-line transition-colors"
                >
                  {t('home.otherExercise')}
                </button>
              </div>
            )}

            {/* ── Breuken ── */}
            {game.exerciseType === 'breuken' && (
              <BreukenExercise
                onCorrect={() => { liveStatsRef.current.correct++; }}
                onMistake={() => { liveStatsRef.current.mistakes++; }}
              />
            )}

            {/* ── Breuken vergelijken ── */}
            {game.exerciseType === 'breuken_vergelijken' && (
              <BreukenVergelijkenExercise
                onCorrect={() => { liveStatsRef.current.correct++; setBreukVergelijkenCorrect(c => c + 1); }}
                onMistake={() => { liveStatsRef.current.mistakes++; setBreukVergelijkenMistakes(m => m + 1); }}
              />
            )}

            {/* ── Tafels in breuken ── */}
            {game.exerciseType === 'tafelbreuken' && (
              <TafelBreukenExercise
                selectedTables={game.selectedTables}
                fractionTypes={tafelbreukTypes}
                stopping={tafelbreukStopping}
                onStopped={() => { setTafelbreukStopping(false); setAppPhase('configure'); }}
              />
            )}

            {/* ── Breuk van een oppervlakte ── */}
            {isBreukOppervlakte && (
              <BreukOppervlakteExercise
                selectedTables={game.selectedTables}
                fractionTypes={tafelbreukTypes}
                stopping={breukOppervlakteStopping}
                hintActive={breukOppervlakteHint}
                onStopped={() => { setBreukOppervlakteStopping(false); setBreukOppervlakteHint(false); setAppPhase('configure'); }}
              />
            )}

            {/* ── Tafeltest × ── */}
            {isTafeltest && tafeltest.phase === 'asking' && tafeltest.currentQuestion && (
              <>
                <TafeltestQuestionCard
                  question={tafeltest.currentQuestion}
                  currentIndex={tafeltest.currentIndex}
                  totalCount={tafeltest.totalCount}
                  inputValue={tafeltest.inputValue}
                  onInputChange={tafeltest.handleInputChange}
                  onSubmit={handleTafeltestSubmit}
                />
                {tafeltestTableAllowed && (
                  <div className="bg-white border border-line rounded-2xl shadow-sm p-4 overflow-x-auto">
                    {tafeltestTableNode}
                  </div>
                )}
                <TimerStats
                  timeStr={timer.timeStr}
                  avg={timer.avg}
                  done={tafeltest.answeredCount}
                  total={tafeltest.totalCount}
                />
              </>
            )}

            {isTafeltest && tafeltest.phase === 'done' && (
              <>
                <TafeltestResults
                  questions={tafeltest.questions}
                  elapsedMs={timer.elapsed}
                  onRetry={handleTafeltestRetry}
                />
                <button
                  onClick={handleTafeltestBack}
                  className="w-full flex items-center justify-center gap-2 py-3 bg-white hover:bg-brand-tint border border-line text-ink font-fredoka font-semibold text-base rounded-2xl transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Terug naar configuratie
                </button>
              </>
            )}

            {/* ── Deeltest : ── */}
            {isDeeltest && deeltest.phase === 'asking' && deeltest.currentQuestion && (
              <>
                <TafeltestQuestionCard
                  question={deeltest.currentQuestion}
                  currentIndex={deeltest.currentIndex}
                  totalCount={deeltest.totalCount}
                  inputValue={deeltest.inputValue}
                  operator=":"
                  onInputChange={deeltest.handleInputChange}
                  onSubmit={handleDeeltestSubmit}
                />
                {deeltestTableAllowed && (
                  <div className="bg-white border border-line rounded-2xl shadow-sm p-4 overflow-x-auto">
                    {tafeltestTableNode}
                  </div>
                )}
                <TimerStats
                  timeStr={timer.timeStr}
                  avg={timer.avg}
                  done={deeltest.answeredCount}
                  total={deeltest.totalCount}
                />
              </>
            )}

            {isDeeltest && deeltest.phase === 'done' && (
              <>
                <TafeltestResults
                  questions={deeltest.questions}
                  elapsedMs={timer.elapsed}
                  operator=":"
                  onRetry={handleDeeltestRetry}
                />
                <button
                  onClick={handleDeeltestBack}
                  className="w-full flex items-center justify-center gap-2 py-3 bg-white hover:bg-brand-tint border border-line text-ink font-fredoka font-semibold text-base rounded-2xl transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Terug naar configuratie
                </button>
              </>
            )}

            {/* ── Calculator: solve ── */}
            {isCalcSolve && (
              <CalculatorSolveExercise
                selectedTables={game.selectedTables}
                onCorrect={() => { liveStatsRef.current.correct++; }}
                onMistake={() => { liveStatsRef.current.mistakes++; }}
              />
            )}

            {/* ── Calculator: sequence ── */}
            {isCalcSequence && (
              <CalculatorSequenceExercise
                selectedTables={game.selectedTables}
                onCorrect={() => { liveStatsRef.current.correct++; }}
                onMistake={() => { liveStatsRef.current.mistakes++; }}
              />
            )}

            {/* ── Sorteer: volgorde ── */}
            {isSorteerVolgorde && (
              <SorteerVolgordeExercise
                selectedTables={game.selectedTables}
                onCorrect={() => { liveStatsRef.current.correct++; }}
                onMistake={() => { liveStatsRef.current.mistakes++; }}
              />
            )}

            {/* ── Sorteer: thuis ── */}
            {isSorteerThuis && (
              <SorteerThuisExercise
                selectedTables={game.selectedTables}
                onCorrect={() => { liveStatsRef.current.correct++; }}
                onMistake={() => { liveStatsRef.current.mistakes++; }}
              />
            )}

            {/* ── Sorteer: tafel ── */}
            {isSorteerTafel && (
              <SorteerTafelExercise
                selectedTables={game.selectedTables}
                onCorrect={() => { liveStatsRef.current.correct++; }}
                onMistake={() => { liveStatsRef.current.mistakes++; }}
              />
            )}

            {/* ── Liniaal ── */}
            {isLiniaal && (
              <LiniaalExercise
                selectedTables={game.selectedTables}
                onCorrect={() => { liveStatsRef.current.correct++; }}
                onMistake={() => { liveStatsRef.current.mistakes++; }}
              />
            )}

            {/* ── Rekentaal ── */}
            {isRekentaal && (
              <RekentaalExercise
                selectedTables={game.selectedTables}
                onCorrect={() => { liveStatsRef.current.correct++; }}
                onMistake={() => { liveStatsRef.current.mistakes++; }}
              />
            )}

            {/* ── Square / Quiz / View ── */}
            {!isTafeltest && !isDeeltest && !isHoeveelVakjes && !isBreukOppervlakte && !isCalcSolve && !isCalcSequence && !isSorteer && !isLiniaal && !isRekentaal && game.exerciseType !== 'herkenning' && game.exerciseType !== 'breuken' && game.exerciseType !== 'breuken_vergelijken' && game.exerciseType !== 'tafelbreuken' && game.exerciseType !== 'volgorde' && game.exerciseType !== 'patronen' && game.exerciseType !== 'aanvullen' && game.exerciseType !== 'zoek-fout' && (
              <>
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

                {!isQuiz && !isView && (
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
                )}

                {isQuiz && (
                  <div className="flex justify-center gap-2.5 flex-wrap">
                    <button
                      onClick={game.reset}
                      className="px-5 py-2.5 bg-white border border-line text-brand-dark font-fredoka font-semibold text-[15px] rounded-xl shadow-sm hover:bg-brand-tint transition-colors"
                    >
                      Opnieuw
                    </button>
                    {timerStarted && (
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

                {!isView && (
                  <TimerStats timeStr={timer.timeStr} avg={timer.avg} done={doneCount} total={totalCount} />
                )}
              </>
            )}
          </div>
        )}

        <footer className="mt-8 pt-4 border-t border-line text-center text-[13px] font-semibold text-ink-soft space-y-2">
          <div>
            een app van{' '}
            <a href="https://bijleren.eu" target="_blank" rel="noopener" className="text-brand hover:text-brand-dark">
              bijleren.eu
            </a>
            {' '}— gebaseerd op het tafelvierkant-model
          </div>
          <button
            onClick={() => setShowFeedback(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-line bg-white hover:bg-brand-tint hover:border-brand-soft text-ink-soft hover:text-brand transition-colors text-xs font-semibold"
          >
            Feedback geven
          </button>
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

      {showStopConfirm && (
        <ConfirmStopModal
          exerciseLabel={EXERCISE_LABELS[game.exerciseType]}
          elapsedMs={runStartRef.current ? Date.now() - runStartRef.current : 0}
          onConfirm={handleConfirmStopUnified}
          onCancel={() => setShowStopConfirm(false)}
        />
      )}

      {showVideoHelp && VIDEO_MAP[game.exerciseType] && (
        <VideoHelpModal
          videoId={VIDEO_MAP[game.exerciseType]!}
          title={EXERCISE_LABELS[game.exerciseType]}
          onClose={() => setShowVideoHelp(false)}
        />
      )}

      <FeedbackModal open={showFeedback} onClose={() => setShowFeedback(false)} />

      {/* QR hot-swap button — fixed bottom-right, above fullscreen button */}
      <button
        onClick={() => setShowScanner(true)}
        title="Wissel leerling via QR-kaart"
        className="fixed bottom-4 right-4 z-[110] w-9 h-9 flex items-center justify-center rounded-xl bg-white border border-line shadow-md text-ink-soft hover:text-brand hover:border-brand-soft hover:bg-brand-tint transition-all duration-150 hover:scale-105"
      >
        <ScanLine className="w-4 h-4" />
      </button>

      {/* Student-switch toast */}
      {switchToast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[150] px-4 py-2.5 bg-ink text-white font-fredoka font-semibold text-sm rounded-xl shadow-lg animate-fade-in pointer-events-none">
          {switchToast}
        </div>
      )}

      {showScanner && (
        <QrScannerOverlay
          onClose={() => setShowScanner(false)}
          onFound={() => setAppPhase('pick')}
        />
      )}
    </div>
  );
}
