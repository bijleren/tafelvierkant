import { useState, useCallback, useEffect, useRef } from 'react';
import { RefreshCw, ChevronRight, CheckCircle2, XCircle } from 'lucide-react';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

interface Fraction {
  num: number;
  den: number;
  simplN: number;
  simplD: number;
  factor: number; // which column in the tablesquare holds this fraction (simplN × factor = num)
}

interface Question {
  fractionA: Fraction;
  fractionB: Fraction;
  equal: boolean;
}

const ROWS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const COLS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const TABLE_PX = 418;

function makeFraction(simplN: number, simplD: number, factor: number): Fraction {
  return { num: simplN * factor, den: simplD * factor, simplN, simplD, factor };
}

function generateQuestion(): Question {
  // Pick a base fraction (simplN/simplD already in lowest terms)
  for (let attempt = 0; attempt < 200; attempt++) {
    const simplN = 1 + Math.floor(Math.random() * 4); // 1..4
    const simplD = simplN + 1 + Math.floor(Math.random() * (9 - simplN));
    if (simplD > 10) continue;
    if (gcd(simplN, simplD) !== 1) continue;

    // Pick factor for fraction A: must fit in table (simplN*fA ≤ 10, simplD*fA ≤ 10)
    const maxFA = Math.floor(Math.min(10 / simplN, 10 / simplD));
    if (maxFA < 2) continue;
    const fA = 2 + Math.floor(Math.random() * (maxFA - 1));

    const equal = Math.random() < 0.5;

    if (equal) {
      // Pick a different factor for fraction B
      const otherFactors = [];
      for (let f = 2; f <= maxFA; f++) {
        if (f !== fA) otherFactors.push(f);
      }
      if (otherFactors.length === 0) continue;
      const fB = otherFactors[Math.floor(Math.random() * otherFactors.length)];
      return {
        fractionA: makeFraction(simplN, simplD, fA),
        fractionB: makeFraction(simplN, simplD, fB),
        equal: true,
      };
    } else {
      // Pick a different base fraction
      for (let attempt2 = 0; attempt2 < 50; attempt2++) {
        const simplN2 = 1 + Math.floor(Math.random() * 4);
        const simplD2 = simplN2 + 1 + Math.floor(Math.random() * (9 - simplN2));
        if (simplD2 > 10) continue;
        if (gcd(simplN2, simplD2) !== 1) continue;
        if (simplN2 === simplN && simplD2 === simplD) continue;
        const maxFB = Math.floor(Math.min(10 / simplN2, 10 / simplD2));
        if (maxFB < 2) continue;
        const fB = 2 + Math.floor(Math.random() * (maxFB - 1));
        return {
          fractionA: makeFraction(simplN, simplD, fA),
          fractionB: makeFraction(simplN2, simplD2, fB),
          equal: false,
        };
      }
    }
  }
  // Fallback
  return {
    fractionA: makeFraction(1, 2, 3),
    fractionB: makeFraction(1, 2, 4),
    equal: true,
  };
}

// ─── Fraction display ─────────────────────────────────────────────────────────

function FractionDisplay({
  num, den, found, label,
}: { num: number; den: number; found: boolean; label: string }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <span className="text-[10px] font-bold text-ink-soft uppercase tracking-wide">{label}</span>
      <div className={`inline-flex flex-col items-center gap-[3px] transition-all ${found ? 'opacity-40' : ''}`}>
        <span className="font-fredoka font-bold text-3xl text-ink leading-none">{num}</span>
        <div className="w-8 h-[3px] bg-ink rounded-full" />
        <span className="font-fredoka font-bold text-3xl text-ink leading-none">{den}</span>
      </div>
    </div>
  );
}

// ─── Tablesquare ──────────────────────────────────────────────────────────────

type ClickedPair = { row: number; col: number } | null;

interface TableProps {
  question: Question;
  foundA: boolean;
  foundB: boolean;
  clickedA: ClickedPair;  // the first click for fraction A (we need both num and den)
  clickedB: ClickedPair;
  pendingFraction: 'A' | 'B' | null; // which fraction is currently being clicked
  phase: Phase;
  // per-fraction found rows — used to highlight the simplified row
  simplRowA: number | null;
  simplRowB: number | null;
  onCellClick: (row: number, col: number) => void;
}

function FractionTable({
  question, foundA, foundB, clickedA, clickedB, pendingFraction, phase,
  simplRowA, simplRowB, onCellClick,
}: TableProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const obs = new ResizeObserver(([entry]) => {
      setZoom(Math.min(1, entry.contentRect.width / TABLE_PX));
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const isInteractive = phase === 'findingFractions';

  function colHeaderBg(col: number) {
    // Highlight column = factor when fraction A or B is being located there
    if (foundA && question.fractionA.factor === col) return '#16a34a';
    if (foundB && question.fractionB.factor === col) return '#2563eb';
    return '#946B29';
  }

  function rowHeaderBg(row: number) {
    if (simplRowA !== null && simplRowA === row) return '#16a34a';
    if (simplRowB !== null && simplRowB === row) return '#2563eb';
    return '#946B29';
  }

  function cellState(row: number, col: number): 'normalA' | 'normalB' | 'hitA' | 'hitB' | 'simplA' | 'simplB' | 'pending' | 'normal' {
    // Cells highlighted after finding fraction A (the column = factor, rows = simplN / simplD)
    if (foundA) {
      const fA = question.fractionA.factor;
      if (col === fA) {
        if (row === question.fractionA.simplN || row === question.fractionA.simplD) return 'hitA';
        return 'normalA';
      }
      // Highlight simplified row (col 1..10, row = simplN or simplD at col=1)
      if (col === 1 && (row === question.fractionA.simplN || row === question.fractionA.simplD)) return 'simplA';
    }
    if (foundB) {
      const fB = question.fractionB.factor;
      if (col === fB) {
        if (row === question.fractionB.simplN || row === question.fractionB.simplD) return 'hitB';
        return 'normalB';
      }
      if (col === 1 && (row === question.fractionB.simplN || row === question.fractionB.simplD)) return 'simplB';
    }
    return 'normal';
  }

  function cellBg(row: number, col: number): string {
    const st = cellState(row, col);
    const isDiag = row === col;
    switch (st) {
      case 'hitA': return '#d6f0d6';
      case 'normalA': return '#e8f5e9';
      case 'simplA': return '#bbf7d0';
      case 'hitB': return '#dbeafe';
      case 'normalB': return '#eff6ff';
      case 'simplB': return '#bfdbfe';
      default: return isDiag ? '#f3e9d6' : '#ffffff';
    }
  }

  function cellColor(row: number, col: number): string {
    const st = cellState(row, col);
    switch (st) {
      case 'hitA': case 'simplA': return '#166534';
      case 'normalA': return '#2e7d32';
      case 'hitB': case 'simplB': return '#1e3a8a';
      case 'normalB': return '#1d4ed8';
      default: return '#4a3f2e';
    }
  }

  function cellWeight(row: number, col: number): string {
    const st = cellState(row, col);
    return (st === 'hitA' || st === 'hitB' || st === 'simplA' || st === 'simplB') ? 'font-bold' : 'font-semibold';
  }

  // Ring on pending-click cells
  function cellRing(row: number, col: number): string {
    if (!isInteractive) return '';
    const frac = pendingFraction === 'A' ? question.fractionA : pendingFraction === 'B' ? question.fractionB : null;
    if (!frac) return '';
    const colClicked = pendingFraction === 'A' ? clickedA : clickedB;
    if (colClicked) {
      // Second click: highlight rows that match num or den of this fraction in this column
      if (row === frac.num || row === frac.den) return 'ring-2 ring-inset ring-amber-400';
    }
    return '';
  }

  return (
    <div ref={containerRef} className="w-full flex justify-center">
      <div style={{ zoom: zoom as number }}>
        <table className="border-collapse shadow-sm rounded-2xl overflow-hidden" style={{ width: TABLE_PX }}>
          <tbody>
            <tr>
              <td style={{ backgroundColor: '#946B29' }} className="w-[38px] h-[38px] text-center border border-[#e0d4bb] text-white font-fredoka font-bold text-sm">×</td>
              {COLS.map(j => (
                <td key={j}
                  style={{ backgroundColor: colHeaderBg(j), transition: 'background-color 0.25s' }}
                  className="w-[38px] h-[38px] text-center border border-[#e0d4bb] text-white font-fredoka font-bold text-sm select-none"
                >{j}</td>
              ))}
            </tr>
            {ROWS.map(i => (
              <tr key={i}>
                <td style={{ backgroundColor: rowHeaderBg(i), transition: 'background-color 0.25s' }} className="w-[38px] h-[38px] text-center border border-[#e0d4bb] text-white font-fredoka font-bold text-sm">{i}</td>
                {COLS.map(j => (
                  <td key={j}
                    style={{ backgroundColor: cellBg(i, j), color: cellColor(i, j), transition: 'background-color 0.25s' }}
                    onClick={() => isInteractive && onCellClick(i, j)}
                    className={`w-[38px] h-[38px] border border-[#e0d4bb] text-center font-fredoka text-sm leading-none ${cellWeight(i, j)} ${cellRing(i, j)} ${isInteractive ? 'cursor-pointer hover:opacity-75' : ''}`}
                  >{i * j}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

type Phase = 'findingFractions' | 'judging' | 'done';

interface ClickState {
  col: number | null;   // first click: column (= the factor)
  rowNum: number | null; // second click: row matching numerator
  rowDen: number | null; // second click: row matching denominator
  done: boolean;
}

const emptyClick = (): ClickState => ({ col: null, rowNum: null, rowDen: null, done: false });

export default function BreukenVergelijkenExercise({
  onCorrect, onMistake,
}: { onCorrect?: () => void; onMistake?: () => void }) {
  const [question, setQuestion] = useState<Question>(generateQuestion);
  const [phase, setPhase] = useState<Phase>('findingFractions');
  const [clickA, setClickA] = useState<ClickState>(emptyClick());
  const [clickB, setClickB] = useState<ClickState>(emptyClick());
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [judgeError, setJudgeError] = useState(false);
  const [score, setScore] = useState({ correct: 0, total: 0 });
  const [countdown, setCountdown] = useState<number | null>(null);

  // Which fraction is currently pending user clicks?
  const pendingFraction: 'A' | 'B' | null = (() => {
    if (phase !== 'findingFractions') return null;
    if (!clickA.done) return 'A';
    if (!clickB.done) return 'B';
    return null;
  })();

  const foundA = clickA.done;
  const foundB = clickB.done;

  const simplRowA = foundA ? question.fractionA.simplN : null;
  const simplRowB = foundB ? question.fractionB.simplN : null;

  const nextQuestion = useCallback(() => {
    setCountdown(null);
    setQuestion(generateQuestion());
    setPhase('findingFractions');
    setClickA(emptyClick());
    setClickB(emptyClick());
    setErrorMsg(null);
    setJudgeError(false);
  }, []);

  // Auto-advance on correct judgment
  useEffect(() => {
    if (phase === 'done' && !judgeError) {
      setCountdown(3);
    }
    if (phase !== 'done') setCountdown(null);
  }, [phase, judgeError]);

  useEffect(() => {
    if (countdown === null) return;
    if (countdown === 0) { nextQuestion(); return; }
    const t = setTimeout(() => setCountdown(c => (c ?? 1) - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown, nextQuestion]);

  function handleCellClick(row: number, col: number) {
    if (phase !== 'findingFractions') return;
    setErrorMsg(null);

    const target = !clickA.done ? 'A' : !clickB.done ? 'B' : null;
    if (!target) return;

    const frac = target === 'A' ? question.fractionA : question.fractionB;
    const current = target === 'A' ? clickA : clickB;
    const setClick = target === 'A' ? setClickA : setClickB;

    const product = row * col;

    if (current.col === null) {
      // First click: must be a column header click — but since we render body cells,
      // treat first click as picking a cell in the row that matches either num or den.
      // Strategy: first click must be a cell whose VALUE equals frac.num or frac.den,
      // and whose row or col equals simplN or simplD and other equals the factor.
      // Simpler UX: treat the click as specifying the COLUMN (factor). The col clicked
      // should equal frac.factor.
      if (col !== frac.factor) {
        setErrorMsg(`Klik op een cel in de kolom ×${frac.factor} (de GGD).`);
        return;
      }
      // Valid column. Now check if row matches num or den
      if (row !== frac.num && row !== frac.den) {
        setErrorMsg(`Klik op het getal ${frac.num} of ${frac.den} in die kolom.`);
        return;
      }
      // Record first hit
      const rowNum = row === frac.num ? row : null;
      const rowDen = row === frac.den ? row : null;
      setClick({ col, rowNum, rowDen, done: false });
      setErrorMsg(null);
    } else {
      // Second click: must be in the same column, other of num/den
      if (col !== current.col) {
        setErrorMsg(`Klik nog op ${current.rowNum === null ? frac.num : frac.den} in dezelfde kolom.`);
        return;
      }
      const needRow = current.rowNum === null ? frac.num : frac.den;
      if (row !== needRow) {
        setErrorMsg(`Klik op ${needRow} in kolom ${current.col}.`);
        return;
      }
      const newState: ClickState = {
        col: current.col,
        rowNum: frac.num,
        rowDen: frac.den,
        done: true,
      };
      setClick(newState);
      setErrorMsg(null);

      // After finding both fractions, move to judging
      const otherDone = target === 'A' ? clickB.done : clickA.done;
      if (otherDone) {
        setPhase('judging');
      }
    }
  }

  // Also handle when both fractions become done from state update
  useEffect(() => {
    if (clickA.done && clickB.done && phase === 'findingFractions') {
      setPhase('judging');
    }
  }, [clickA.done, clickB.done, phase]);

  function handleJudge(answer: boolean) {
    const correct = answer === question.equal;
    setScore(s => ({ correct: s.correct + (correct ? 1 : 0), total: s.total + 1 }));
    if (correct) onCorrect?.(); else onMistake?.();
    setJudgeError(!correct);
    setPhase('done');
  }

  const isFinding = phase === 'findingFractions';
  const isJudging = phase === 'judging';
  const isDone = phase === 'done';

  const instrA = (() => {
    if (!isFinding || clickA.done) return null;
    if (clickA.col === null) return `Klik ${question.fractionA.num} én ${question.fractionA.den} in dezelfde kolom`;
    const need = clickA.rowNum === null ? question.fractionA.num : question.fractionA.den;
    return `Nu klik ${need} in kolom ${clickA.col}`;
  })();

  const instrB = (() => {
    if (!isFinding || !clickA.done || clickB.done) return null;
    if (clickB.col === null) return `Klik ${question.fractionB.num} én ${question.fractionB.den} in dezelfde kolom`;
    const need = clickB.rowNum === null ? question.fractionB.num : question.fractionB.den;
    return `Nu klik ${need} in kolom ${clickB.col}`;
  })();

  const pendingClickForA = clickA.col !== null && !clickA.done ? { row: 0, col: clickA.col } : null;
  const pendingClickForB = clickB.col !== null && !clickB.done ? { row: 0, col: clickB.col } : null;

  return (
    <div className="space-y-2">

      {/* Score header */}
      <div className="flex items-center justify-between px-1">
        <p className="text-xs font-bold text-ink-soft uppercase tracking-wide">Breuken vergelijken</p>
        {score.total > 0 && (
          <p className="text-xs font-semibold text-ink-soft">{score.correct}/{score.total} goed</p>
        )}
      </div>

      {/* ── Main card ── */}
      <div className="bg-white border border-line rounded-2xl shadow-sm px-4 py-3 space-y-3">

        {/* Two fractions + equals sign */}
        <div className="flex items-center justify-center gap-6">
          <FractionDisplay
            num={question.fractionA.num}
            den={question.fractionA.den}
            found={foundA}
            label="Breuk A"
          />
          <span className="font-fredoka font-bold text-2xl text-ink-soft">=?</span>
          <FractionDisplay
            num={question.fractionB.num}
            den={question.fractionB.den}
            found={foundB}
            label="Breuk B"
          />
        </div>

        {/* Instruction / feedback bar */}
        {isFinding && (
          <div className="space-y-1">
            {instrA && (
              <div className="flex items-center gap-2 bg-green-50 border border-green-200 rounded-xl px-3 py-2">
                <span className="w-5 h-5 rounded-full bg-green-600 text-white text-[10px] font-bold flex items-center justify-center flex-shrink-0">A</span>
                <p className="text-xs font-bold text-green-800 flex-1">{instrA}</p>
                {foundA && <CheckCircle2 className="w-4 h-4 text-green-600 flex-shrink-0" />}
              </div>
            )}
            {!instrA && foundA && (
              <div className="flex items-center gap-2 bg-green-50 border border-green-200 rounded-xl px-3 py-2">
                <span className="w-5 h-5 rounded-full bg-green-600 text-white text-[10px] font-bold flex items-center justify-center flex-shrink-0">A</span>
                <p className="text-xs font-bold text-green-800 flex-1">Breuk A gevonden in kolom {question.fractionA.factor} — vereenvoudigt naar {question.fractionA.simplN}/{question.fractionA.simplD}</p>
                <CheckCircle2 className="w-4 h-4 text-green-600 flex-shrink-0" />
              </div>
            )}
            {instrB && (
              <div className="flex items-center gap-2 bg-blue-50 border border-blue-200 rounded-xl px-3 py-2">
                <span className="w-5 h-5 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center flex-shrink-0">B</span>
                <p className="text-xs font-bold text-blue-800 flex-1">{instrB}</p>
              </div>
            )}
            {!instrA && !instrB && foundA && !foundB && (
              <div className="flex items-center gap-2 bg-blue-50 border border-blue-200 rounded-xl px-3 py-2">
                <span className="w-5 h-5 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center flex-shrink-0">B</span>
                <p className="text-xs font-bold text-blue-800 flex-1">Klik {question.fractionB.num} én {question.fractionB.den} in dezelfde kolom</p>
              </div>
            )}
            {errorMsg && (
              <p className="text-xs font-bold text-wrong-line px-1">{errorMsg}</p>
            )}
          </div>
        )}

        {/* Found summary shown in judging / done */}
        {(isJudging || isDone) && (
          <div className="flex gap-3">
            <div className="flex-1 flex items-center gap-2 bg-green-50 border border-green-200 rounded-xl px-3 py-2">
              <span className="w-5 h-5 rounded-full bg-green-600 text-white text-[10px] font-bold flex items-center justify-center flex-shrink-0">A</span>
              <div className="text-xs font-bold text-green-800 leading-tight">
                <span className="font-fredoka text-sm">{question.fractionA.num}/{question.fractionA.den}</span>
                <span className="text-green-600 mx-1">→</span>
                <span className="font-fredoka text-sm">{question.fractionA.simplN}/{question.fractionA.simplD}</span>
              </div>
            </div>
            <div className="flex-1 flex items-center gap-2 bg-blue-50 border border-blue-200 rounded-xl px-3 py-2">
              <span className="w-5 h-5 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center flex-shrink-0">B</span>
              <div className="text-xs font-bold text-blue-800 leading-tight">
                <span className="font-fredoka text-sm">{question.fractionB.num}/{question.fractionB.den}</span>
                <span className="text-blue-600 mx-1">→</span>
                <span className="font-fredoka text-sm">{question.fractionB.simplN}/{question.fractionB.simplD}</span>
              </div>
            </div>
          </div>
        )}

        {/* Judging buttons */}
        {isJudging && (
          <div className="space-y-2">
            <p className="text-center text-sm font-bold text-ink">Zijn de breuken gelijk?</p>
            <div className="flex gap-3">
              <button
                onClick={() => handleJudge(true)}
                className="flex-1 py-3 bg-green-600 hover:bg-green-700 text-white font-fredoka font-bold text-base rounded-xl transition-colors"
              >
                Ja
              </button>
              <button
                onClick={() => handleJudge(false)}
                className="flex-1 py-3 bg-red-500 hover:bg-red-600 text-white font-fredoka font-bold text-base rounded-xl transition-colors"
              >
                Nee
              </button>
            </div>
          </div>
        )}

        {/* Done feedback */}
        {isDone && (
          <div className="space-y-2">
            <div className={`flex items-center gap-2 rounded-xl px-4 py-3 ${!judgeError ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
              {!judgeError
                ? <><CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0" /><span className="font-fredoka font-bold text-base text-green-800">Correct! De breuken zijn {question.equal ? 'gelijk' : 'niet gelijk'}.</span></>
                : <><XCircle className="w-5 h-5 text-red-500 flex-shrink-0" /><span className="font-fredoka font-bold text-base text-red-700">Fout! De breuken zijn {question.equal ? 'wel gelijk' : 'niet gelijk'} ({question.fractionA.simplN}/{question.fractionA.simplD} {question.equal ? '=' : '≠'} {question.fractionB.simplN}/{question.fractionB.simplD}).</span></>
              }
            </div>
            <div className="flex gap-2">
              <button
                onClick={nextQuestion}
                className={`flex-1 flex items-center justify-center gap-1 py-2.5 text-white font-fredoka font-semibold text-sm rounded-xl transition-all ${
                  countdown !== null && !judgeError ? 'bg-ok-line hover:bg-green-700' : 'bg-brand hover:bg-brand-dark'
                }`}
              >
                <ChevronRight className="w-4 h-4" />
                {countdown !== null && !judgeError ? `Volgende (${countdown})` : 'Volgende'}
              </button>
              <button
                onClick={() => { setScore({ correct: 0, total: 0 }); nextQuestion(); }}
                className="flex items-center justify-center gap-1 px-3 py-2.5 bg-white border border-line hover:bg-brand-tint text-ink-soft font-fredoka font-semibold text-sm rounded-xl transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Nieuw
              </button>
            </div>
          </div>
        )}

        {/* Refresh button during finding */}
        {isFinding && (
          <div className="flex justify-end">
            <button
              onClick={() => { setScore({ correct: 0, total: 0 }); nextQuestion(); }}
              className="flex items-center gap-1 px-3 py-1.5 bg-white border border-line hover:bg-brand-tint text-ink-soft font-fredoka font-semibold text-sm rounded-xl transition-colors"
            >
              <RefreshCw className="w-3 h-3" /> Nieuw
            </button>
          </div>
        )}
      </div>

      {/* ── Table ── */}
      <FractionTable
        question={question}
        foundA={foundA}
        foundB={foundB}
        clickedA={pendingClickForA}
        clickedB={pendingClickForB}
        pendingFraction={pendingFraction}
        phase={phase}
        simplRowA={simplRowA}
        simplRowB={simplRowB}
        onCellClick={handleCellClick}
      />
    </div>
  );
}
