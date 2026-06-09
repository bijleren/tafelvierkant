import { useState, useCallback } from 'react';
import { RefreshCw, ChevronRight, CheckCircle2, XCircle } from 'lucide-react';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

interface Question {
  products: number[];
  validTables: Set<number>;
}

function generateQuestion(selectedTables: number[]): Question {
  const pool = selectedTables.filter(t => t >= 2 && t <= 10);
  const tables = pool.length > 0 ? pool : [2, 3, 4, 5, 6, 7, 8, 9, 10];

  const base = tables[Math.floor(Math.random() * tables.length)];
  const count = 1 + Math.floor(Math.random() * 3);
  const rows = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]).slice(0, count);
  const products = rows.map(r => r * base);

  const validTables = new Set<number>();
  for (let t = 2; t <= 10; t++) {
    if (products.every(p => p % t === 0 && p / t >= 1 && p / t <= 10)) {
      validTables.add(t);
    }
  }

  return { products, validTables };
}

// ─── Table ────────────────────────────────────────────────────────────────────

type Phase = 'asking' | 'answered';

interface TableProps {
  phase: Phase;
  chosen: number | null;
  validTables: Set<number>;
  products: number[];
}

const ROWS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const COLS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

function RecognitionTable({ phase, chosen, validTables, products }: TableProps) {
  const productSet = new Set(products);
  const answeredCorrectly = phase === 'answered' && chosen !== null && validTables.has(chosen);

  function colHeaderBg(col: number): string {
    if (phase !== 'answered') return '#946B29';
    if (validTables.has(col)) return '#16a34a';
    if (chosen === col) return '#dc2626';
    return '#946B29';
  }

  function rowHeaderBg(row: number): string {
    if (answeredCorrectly && chosen !== null) {
      const isMatchRow = products.some(p => p % chosen === 0 && p / chosen === row);
      if (isMatchRow) return '#16a34a';
    }
    return '#946B29';
  }

  function cellBg(row: number, col: number): string {
    const isDiag = row === col;
    const product = row * col;
    const isProductCell = productSet.has(product);

    if (phase !== 'answered') {
      return isDiag ? '#f3e9d6' : '#ffffff';
    }

    const isValidCol = validTables.has(col);
    const isChosenWrongCol = chosen !== null && !validTables.has(chosen) && col === chosen;

    if (isValidCol) {
      if (isProductCell) return '#d6f0d6'; // bright green: product confirmed in this table
      return isDiag ? '#f3e9d6' : '#edf7ed'; // light green tint for valid column
    }
    if (isChosenWrongCol) {
      return isDiag ? '#f3e9d6' : '#fee2e2'; // light red for wrong column
    }
    // Dim everything else
    return isDiag ? '#d8cbb0' : '#ece7dd';
  }

  function cellTextColor(row: number, col: number): string {
    if (phase !== 'answered') return '#4a3f2e';
    const isValidCol = validTables.has(col);
    const isChosenWrongCol = chosen !== null && !validTables.has(chosen) && col === chosen;
    if (isValidCol) return '#2e5c2e';
    if (isChosenWrongCol) return '#991b1b';
    return '#9a8c70';
  }

  return (
    <div className="overflow-x-auto rounded-2xl">
      <table className="border-collapse mx-auto shadow-sm rounded-2xl overflow-hidden">
        <tbody>
          <tr>
            <td
              style={{ backgroundColor: '#946B29' }}
              className="w-[38px] h-[38px] text-center border border-[#e0d4bb] text-white font-fredoka font-bold text-sm"
            >×</td>
            {COLS.map(j => (
              <td
                key={j}
                style={{ backgroundColor: colHeaderBg(j), transition: 'background-color 0.3s' }}
                className="w-[38px] h-[38px] text-center border border-[#e0d4bb] text-white font-fredoka font-bold text-sm"
              >{j}</td>
            ))}
          </tr>
          {ROWS.map(i => (
            <tr key={i}>
              <td
                style={{ backgroundColor: rowHeaderBg(i), transition: 'background-color 0.3s' }}
                className="w-[38px] h-[38px] text-center border border-[#e0d4bb] text-white font-fredoka font-bold text-sm"
              >{i}</td>
              {COLS.map(j => (
                <td
                  key={j}
                  style={{
                    backgroundColor: cellBg(i, j),
                    color: cellTextColor(i, j),
                    transition: 'background-color 0.3s',
                  }}
                  className="w-[38px] h-[38px] border border-[#e0d4bb] text-center font-fredoka font-semibold text-sm leading-none"
                >
                  {i * j}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

interface Props {
  selectedTables: number[];
}

export default function HerkenningExercise({ selectedTables }: Props) {
  const [question, setQuestion] = useState<Question>(() => generateQuestion(selectedTables));
  const [phase, setPhase] = useState<Phase>('asking');
  const [chosen, setChosen] = useState<number | null>(null);
  const [score, setScore] = useState({ correct: 0, total: 0 });

  const nextQuestion = useCallback(() => {
    setQuestion(generateQuestion(selectedTables));
    setPhase('asking');
    setChosen(null);
  }, [selectedTables]);

  function handleTableClick(t: number) {
    if (phase !== 'asking') return;
    setChosen(t);
    setPhase('answered');
    const isCorrect = question.validTables.has(t);
    setScore(s => ({ correct: s.correct + (isCorrect ? 1 : 0), total: s.total + 1 }));
  }

  const isCorrect = chosen !== null && question.validTables.has(chosen);
  const validList = [...question.validTables].sort((a, b) => a - b);

  return (
    <div className="space-y-4">
      {/* Score */}
      <div className="flex items-center justify-between px-1">
        <p className="text-xs font-bold text-ink-soft uppercase tracking-wide">
          Herkenning
        </p>
        {score.total > 0 && (
          <p className="text-xs font-semibold text-ink-soft">
            {score.correct}/{score.total} goed
          </p>
        )}
      </div>

      {/* Question card */}
      <div className="bg-white border border-line rounded-2xl shadow-sm p-5 space-y-5">

        {/* Numbers to recognise */}
        <div className="text-center">
          <p className="text-xs font-bold text-ink-soft uppercase tracking-wide mb-3">
            In welke tafel(s) passen al deze getallen?
          </p>
          <div className="flex items-center justify-center gap-4 flex-wrap">
            {question.products.map((p, i) => (
              <div
                key={i}
                className="w-16 h-16 rounded-2xl border-2 border-brand-soft bg-brand-tint flex items-center justify-center shadow-sm"
              >
                <span className="font-fredoka font-bold text-3xl text-ink">{p}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Table buttons */}
        <div>
          <p className="text-xs font-bold text-ink-soft uppercase tracking-wide mb-2 text-center">
            Klik de tafel
          </p>
          <div className="grid grid-cols-9 gap-1.5">
            {[2, 3, 4, 5, 6, 7, 8, 9, 10].map(t => {
              let cls = 'w-full aspect-square rounded-xl border font-fredoka font-bold text-base transition-all ';
              if (phase === 'answered') {
                if (question.validTables.has(t)) {
                  cls += 'bg-green-100 border-green-400 text-green-700 shadow-sm';
                } else if (t === chosen) {
                  cls += 'bg-red-100 border-red-400 text-red-700';
                } else {
                  cls += 'bg-white border-line text-ink-soft opacity-40';
                }
              } else {
                cls += 'bg-white border-line text-ink hover:border-brand hover:bg-brand-tint active:scale-95 cursor-pointer';
              }
              return (
                <button
                  key={t}
                  onClick={() => handleTableClick(t)}
                  disabled={phase === 'answered'}
                  className={cls}
                >
                  {t}
                </button>
              );
            })}
          </div>
        </div>

        {/* Feedback */}
        {phase === 'answered' && (
          <div className={`rounded-xl px-4 py-3 border flex items-start gap-3 ${
            isCorrect
              ? 'bg-ok-bg border-ok-line'
              : 'bg-wrong-bg border-wrong-line'
          }`}>
            {isCorrect
              ? <CheckCircle2 className="w-5 h-5 text-ok-line flex-shrink-0 mt-0.5" />
              : <XCircle className="w-5 h-5 text-wrong-line flex-shrink-0 mt-0.5" />
            }
            <div className="text-sm font-semibold leading-relaxed">
              {isCorrect ? (
                <span className="text-ok-line">
                  Correct! Tafel {chosen} bevat {question.products.join(', ')}.
                  {validList.length > 1 && ` Ook goed: tafel${validList.filter(v => v !== chosen).map(v => ' ' + v).join(',')}.`}
                </span>
              ) : (
                <span className="text-wrong-line">
                  Tafel {chosen} bevat niet al deze getallen.{' '}
                  Juiste tafels: {validList.join(', ')}.
                </span>
              )}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2 pt-1">
          {phase === 'answered' && (
            <button
              onClick={nextQuestion}
              className="flex-1 flex items-center justify-center gap-2 py-3 bg-brand hover:bg-brand-dark text-white font-fredoka font-semibold text-base rounded-xl transition-colors"
            >
              Volgende vraag <ChevronRight className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={() => {
              setScore({ correct: 0, total: 0 });
              nextQuestion();
            }}
            title="Opnieuw beginnen"
            className="flex items-center justify-center gap-2 px-4 py-3 bg-white border border-line hover:bg-brand-tint text-ink-soft font-fredoka font-semibold text-sm rounded-xl transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            {phase === 'asking' && <span>Nieuw</span>}
          </button>
        </div>
      </div>

      {/* Table with feedback */}
      <RecognitionTable
        phase={phase}
        chosen={chosen}
        validTables={question.validTables}
        products={question.products}
      />
    </div>
  );
}
