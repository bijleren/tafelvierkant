import { useState, useRef, useEffect } from 'react';
import { RotateCcw, Trophy, RefreshCw, Lightbulb } from 'lucide-react';
import { useI18n } from '../../contexts/I18nContext';

export interface LiniaalProps {
  selectedTables: number[];
  onCorrect?: () => void;
  onMistake?: () => void;
}

const AXIS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const RULER_PAD_CM = 1.2;
const RULER_HEIGHT_CM = 2.6;
const TABLE_PX = 418;

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

// ─── Reference table ──────────────────────────────────────────────────────────

function ReferenceTable({ table, stepMultiplier }: { table: number; stepMultiplier: number | null }) {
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

  function headerBg(n: number) {
    return n === table ? '#5c3a10' : '#946B29';
  }
  function cellBg(row: number, col: number) {
    const inTable = row === table || col === table;
    const isStep = stepMultiplier !== null &&
      ((row === table && col === stepMultiplier) || (row === stepMultiplier && col === table));
    if (isStep) return '#fbbf24';
    if (inTable) return '#fef3c7';
    return row === col ? '#fef3dc' : '#ffffff';
  }

  return (
    <div ref={containerRef} className="w-full overflow-hidden">
      <div style={{ zoom: zoom as number, width: TABLE_PX }}>
        <table className="border-collapse rounded-xl overflow-hidden bg-white shadow-sm" style={{ width: TABLE_PX }}>
          <tbody>
            <tr>
              <td className="w-[38px] h-[38px] text-center border border-[#e0d4bb] bg-brand text-white font-fredoka font-bold text-sm">×</td>
              {AXIS.map(j => (
                <td key={j} style={{ backgroundColor: headerBg(j), transition: 'background-color 0.2s' }}
                  className="w-[38px] h-[38px] text-center border border-[#e0d4bb] text-white font-fredoka font-bold text-sm select-none">{j}</td>
              ))}
            </tr>
            {AXIS.map(i => (
              <tr key={i}>
                <td style={{ backgroundColor: headerBg(i), transition: 'background-color 0.2s' }}
                  className="w-[38px] h-[38px] text-center border border-[#e0d4bb] text-white font-fredoka font-bold text-sm select-none">{i}</td>
                {AXIS.map(j => (
                  <td key={j} style={{ backgroundColor: cellBg(i, j), transition: 'background-color 0.2s' }}
                    className="w-[38px] h-[38px] border border-[#e0d4bb] text-center font-fredoka font-semibold text-sm leading-none text-ink">{i * j}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Summary overlay ──────────────────────────────────────────────────────────

function SummaryOverlay({ table, wrongClicks, elapsedMs, onRetry, onNew, t }: {
  table: number;
  wrongClicks: number;
  elapsedMs: number;
  onRetry: () => void;
  onNew: () => void;
  t: (key: string) => string;
}) {
  const secs = Math.round(elapsedMs / 1000);
  const mins = Math.floor(secs / 60);
  const timeStr = mins > 0 ? `${mins}m ${secs % 60}s` : `${secs}s`;
  const perfect = wrongClicks === 0;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl border border-line shadow-xl w-full max-w-sm overflow-hidden animate-slide-up">
        <div className="bg-brand-tint border-b border-brand-soft px-6 pt-6 pb-5 text-center">
          <div className="w-14 h-14 rounded-2xl bg-white border border-brand-soft flex items-center justify-center shadow-sm mx-auto mb-3">
            <Trophy className="w-7 h-7 text-brand" />
          </div>
          <h2 className="font-fredoka font-bold text-2xl text-ink">{t('exercise.done')}</h2>
          <p className={`font-fredoka font-semibold text-lg mt-0.5 ${perfect ? 'text-ok-line' : 'text-brand'}`}>
            {perfect ? t('exercise.flawless') : `${wrongClicks} ${wrongClicks === 1 ? t('exercise.volgordeFaultSg') : t('exercise.volgordeFaultPl')}`}
          </p>
        </div>
        <div className="px-6 py-4 border-b border-line grid grid-cols-3 gap-3 text-center">
          <div>
            <p className="font-fredoka font-bold text-2xl text-ink">{table}</p>
            <p className="text-[11px] font-bold text-ink-soft uppercase tracking-wide">{t('exercise.volgordeTable')}</p>
          </div>
          <div>
            <p className="font-fredoka font-bold text-2xl text-ink">{timeStr}</p>
            <p className="text-[11px] font-bold text-ink-soft uppercase tracking-wide">{t('exercise.time')}</p>
          </div>
          <div>
            <p className={`font-fredoka font-bold text-2xl ${wrongClicks === 0 ? 'text-ok-line' : 'text-wrong-line'}`}>{wrongClicks}</p>
            <p className="text-[11px] font-bold text-ink-soft uppercase tracking-wide">{t('exercise.errors')}</p>
          </div>
        </div>
        <div className="px-6 py-5 space-y-2.5">
          <button onClick={onRetry}
            className="w-full flex items-center justify-center gap-2 py-3 bg-brand hover:bg-brand-dark text-white font-fredoka font-bold text-base rounded-xl transition-colors shadow-sm">
            <RotateCcw className="w-4 h-4" />{`${t('exercise.retry')} (${t('exercise.volgordeTable').toLowerCase()} ${table})`}
          </button>
          <button onClick={onNew}
            className="w-full flex items-center justify-center gap-2 py-3 bg-white hover:bg-brand-tint text-ink font-fredoka font-semibold text-base rounded-xl border border-line transition-colors">
            <RefreshCw className="w-4 h-4" />{t('exercise.newTable')}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function LiniaalExercise({ selectedTables, onCorrect, onMistake }: LiniaalProps) {
  const { t } = useI18n();
  const tables = selectedTables.length > 0 ? selectedTables : [2, 3, 4, 5, 6, 7, 8, 9, 10];

  const initial = useRef(pickRandom(tables));
  const [table, setTable] = useState(initial.current);
  const [nextStep, setNextStep] = useState(0);
  const [completed, setCompleted] = useState<number[]>([]);
  const [wrongPos, setWrongPos] = useState<number | null>(null);
  const [wrongClicks, setWrongClicks] = useState(0);
  const [done, setDone] = useState(false);
  const [startMs, setStartMs] = useState<number | null>(null);
  const [endMs, setEndMs] = useState<number | null>(null);
  const [hoverCm, setHoverCm] = useState<number | null>(null);
  const [showHint, setShowHint] = useState(false);

  const rulerRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const wrongTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const targetCm = nextStep < 10 ? (nextStep + 1) * table : null;

  function cmFromEvent(e: React.MouseEvent<HTMLDivElement>): number | null {
    if (!rulerRef.current) return null;
    const rect = rulerRef.current.getBoundingClientRect();
    const padPx = RULER_PAD_CM * 37.795; // 1cm ≈ 37.795px at 96dpi
    const cmPx = 37.795; // 1cm in pixels
    const x = e.clientX - rect.left - padPx;
    const cm = Math.round(x / cmPx);
    if (cm < 0 || cm > 100) return null;
    return cm;
  }

  function handleRulerClick(e: React.MouseEvent<HTMLDivElement>) {
    if (done || targetCm === null) return;
    const cm = cmFromEvent(e);
    if (cm === null) return;

    if (cm === targetCm) {
      if (startMs === null) setStartMs(Date.now());
      setCompleted(prev => [...prev, cm]);
      onCorrect?.();
      const newStep = nextStep + 1;
      setNextStep(newStep);
      if (newStep >= 10) {
        setDone(true);
        setEndMs(Date.now());
      }
    } else {
      setWrongPos(cm);
      setWrongClicks(w => w + 1);
      onMistake?.();
      if (wrongTimer.current) clearTimeout(wrongTimer.current);
      wrongTimer.current = setTimeout(() => setWrongPos(null), 600);
    }
  }

  function handleRulerMove(e: React.MouseEvent<HTMLDivElement>) {
    if (done) return;
    const cm = cmFromEvent(e);
    setHoverCm(cm);
  }

  useEffect(() => {
    if (!scrollRef.current || targetCm === null) return;
    const cmPx = 37.795;
    const padPx = RULER_PAD_CM * cmPx;
    const targetX = targetCm * cmPx + padPx - scrollRef.current.clientWidth / 2;
    scrollRef.current.scrollTo({ left: Math.max(0, targetX), behavior: 'smooth' });
  }, [targetCm]);

  useEffect(() => {
    return () => { if (wrongTimer.current) clearTimeout(wrongTimer.current); };
  }, []);

  function startNew(newTable: number) {
    setTable(newTable);
    setNextStep(0);
    setCompleted([]);
    setWrongPos(null);
    setWrongClicks(0);
    setDone(false);
    setStartMs(null);
    setEndMs(null);
    setHoverCm(null);
    if (wrongTimer.current) clearTimeout(wrongTimer.current);
  }

  const elapsedMs = startMs ? (endMs ?? Date.now()) - startMs : 0;

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="bg-white border border-line rounded-2xl px-4 py-3 shadow-sm flex items-center justify-between gap-3">
        <span className="font-fredoka font-bold text-base text-ink">
          {t('exercise.tableOf')} {table}
        </span>
        <div className="flex items-center gap-3">
          {wrongClicks > 0 && (
            <span className="text-sm font-bold text-wrong-line">
              {wrongClicks} {wrongClicks === 1 ? t('exercise.volgordeFaultSg') : t('exercise.volgordeFaultPl')}
            </span>
          )}
          <div className="flex items-center gap-1.5">
            {Array(10).fill(0).map((_, i) => (
              <div key={i} className="w-2.5 h-2.5 rounded-full transition-colors"
                style={{ backgroundColor: i < nextStep ? '#86efac' : i === nextStep ? '#946B29' : '#e0d4bb' }} />
            ))}
          </div>
          <span className="text-sm font-bold text-ink-soft tabular-nums">{nextStep}/10</span>
        </div>
      </div>

      {/* Instruction + Hint toggle */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex-1 bg-brand-tint border border-brand-soft rounded-2xl px-4 py-3">
          <p className="text-sm text-ink leading-snug">
            {targetCm !== null ? (
              <>{t('exercise.liniaalClickAt')} <strong className="font-fredoka text-brand-dark">{targetCm} cm</strong></>
            ) : t('exercise.done')}
          </p>
        </div>
        <button
          onClick={() => setShowHint(h => !h)}
          className={`flex items-center gap-1.5 px-3 py-2.5 rounded-xl border font-fredoka font-semibold text-sm transition-all shadow-sm whitespace-nowrap ${
            showHint
              ? 'bg-amber-50 border-amber-300 text-amber-700'
              : 'bg-white border-line text-ink-soft hover:bg-brand-tint'
          }`}
        >
          <Lightbulb className={`w-4 h-4 ${showHint ? 'text-amber-500' : 'text-ink-soft'}`} />
          {t('home.hint')}
        </button>
      </div>

      {/* Ruler */}
      <div className="bg-white border border-line rounded-2xl shadow-sm p-3">
        <div ref={scrollRef} className="overflow-x-auto pb-2" style={{ scrollbarWidth: 'thin', WebkitOverflowScrolling: 'touch' } as React.CSSProperties}>
          <div
            ref={rulerRef}
            onClick={handleRulerClick}
            onMouseMove={handleRulerMove}
            onMouseLeave={() => setHoverCm(null)}
            className="relative cursor-pointer select-none"
            style={{
              width: `calc(${RULER_PAD_CM * 2}cm + 100cm)`,
              height: `${RULER_HEIGHT_CM}cm`,
              touchAction: 'pan-x',
            } as React.CSSProperties}
          >
            {/* Ruler body — wood-toned gradient like a real school ruler */}
            <div className="absolute inset-0 rounded-lg"
              style={{
                background: 'linear-gradient(to bottom, #e0b85e 0%, #d4a849 30%, #c4962e 60%, #b8881e 100%)',
                border: '1.5px solid #946B29',
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.35), inset 0 -2px 4px rgba(92,58,16,0.15)',
              }} />

            {/* Tick marks — every cm, with longer ticks at 5 and 10 */}
            {Array.from({ length: 101 }, (_, cm) => {
              const isMajor = cm % 10 === 0;
              const isMid = cm % 5 === 0;
              const isTarget = showHint && cm === targetCm;
              const isHover = cm === hoverCm;
              return (
                <div key={cm} className="absolute"
                  style={{
                    left: `calc(${RULER_PAD_CM}cm + ${cm}cm)`,
                    top: 0,
                    height: isMajor ? '1.1cm' : isMid ? '0.75cm' : '0.4cm',
                    width: 1,
                    backgroundColor: isTarget ? '#f59e0b' : isHover ? '#fff' : '#5c3a10',
                    opacity: isTarget ? 1 : isMajor ? 0.85 : isMid ? 0.65 : 0.4,
                    zIndex: 2,
                  }} />
              );
            })}

            {/* Numbers — every cm gets a number, sized to fill the 1cm space */}
            {Array.from({ length: 101 }, (_, cm) => {
              const isMajor = cm % 10 === 0;
              const isMid = cm % 5 === 0;
              const isTarget = showHint && cm === targetCm;
              const isHover = cm === hoverCm;
              const isCompleted = completed.includes(cm);

              return (
                <div
                  key={cm}
                  className="absolute font-fredoka"
                  style={{
                    left: `calc(${RULER_PAD_CM}cm + ${cm}cm - 0.5cm)`,
                    top: isMajor ? '1.15cm' : isMid ? '0.8cm' : '0.45cm',
                    width: '1cm',
                    textAlign: 'center',
                    fontSize: isMajor ? '13px' : isMid ? '11px' : '9px',
                    fontWeight: isMajor ? 700 : isMid ? 600 : 500,
                    color: isTarget
                      ? '#f59e0b'
                      : isCompleted
                        ? '#16a34a'
                        : isHover
                          ? '#fff'
                          : isMajor
                            ? '#3d2810'
                            : isMid
                              ? '#5c3a10'
                              : '#7a5d2e',
                    zIndex: 3,
                    transition: 'color 0.15s',
                  }}
                >
                  {cm}
                </div>
              );
            })}

            {/* Hover highlight column — semi-transparent vertical bar */}
            {hoverCm !== null && !done && hoverCm !== targetCm && (
              <div className="absolute pointer-events-none"
                style={{
                  left: `calc(${RULER_PAD_CM}cm + ${hoverCm}cm - 0.5cm)`,
                  top: 0, width: '1cm', height: `${RULER_HEIGHT_CM}cm`,
                  background: 'rgba(255,255,255,0.18)',
                  borderRadius: 2,
                  zIndex: 1,
                }} />
            )}

            {/* Hover tooltip bubble — shows the cm number above the ruler */}
            {hoverCm !== null && !done && (
              <div className="absolute pointer-events-none"
                style={{
                  left: `calc(${RULER_PAD_CM}cm + ${hoverCm}cm - 0.6cm)`,
                  top: '-1.1cm',
                  width: '1.2cm', textAlign: 'center',
                  zIndex: 10,
                }}>
                <div
                  className="font-fredoka font-bold text-[11px] text-white rounded-full px-1.5 py-0.5 inline-block"
                  style={{
                    background: hoverCm === targetCm ? '#16a34a' : '#5c3a10',
                    boxShadow: '0 2px 6px rgba(0,0,0,0.25)',
                  }}
                >
                  {hoverCm}
                </div>
                <div
                  className="w-0 h-0 mx-auto -mt-0.5"
                  style={{
                    borderLeft: '4px solid transparent',
                    borderRight: '4px solid transparent',
                    borderTop: `4px solid ${hoverCm === targetCm ? '#16a34a' : '#5c3a10'}`,
                  }}
                />
              </div>
            )}

            {/* Hint: target highlight — only when showHint is on */}
            {showHint && targetCm !== null && !done && (
              <>
                {/* Glow column */}
                <div className="absolute pointer-events-none"
                  style={{
                    left: `calc(${RULER_PAD_CM}cm + ${targetCm}cm - 0.5cm)`,
                    top: 0, width: '1cm', height: `${RULER_HEIGHT_CM}cm`,
                    background: 'linear-gradient(to bottom, rgba(245,158,11,0.35), rgba(245,158,11,0.08))',
                    borderRadius: 3,
                    zIndex: 1,
                    animation: 'liniaal-glow 1.4s ease-in-out infinite',
                  }} />
                {/* Target number badge above ruler */}
                <div className="absolute pointer-events-none"
                  style={{
                    left: `calc(${RULER_PAD_CM}cm + ${targetCm}cm - 0.7cm)`,
                    top: '-1.2cm',
                    width: '1.4cm', textAlign: 'center',
                    zIndex: 10,
                  }}>
                  <div
                    className="font-fredoka font-bold text-xs text-white rounded-full px-2 py-1 inline-block"
                    style={{
                      background: '#f59e0b',
                      boxShadow: '0 2px 8px rgba(245,158,11,0.5), 0 0 0 2px rgba(255,255,255,0.9)',
                      animation: 'liniaal-bounce 1.4s ease-in-out infinite',
                    }}
                  >
                    {targetCm}
                  </div>
                  <div
                    className="w-0 h-0 mx-auto -mt-0.5"
                    style={{
                      borderLeft: '5px solid transparent',
                      borderRight: '5px solid transparent',
                      borderTop: '5px solid #f59e0b',
                    }}
                  />
                </div>
                {/* Target number on ruler — enlarged in a white circle */}
                <div className="absolute pointer-events-none"
                  style={{
                    left: `calc(${RULER_PAD_CM}cm + ${targetCm}cm - 0.4cm)`,
                    top: '1.3cm',
                    width: '0.8cm', height: '0.8cm',
                    zIndex: 5,
                  }}>
                  <div
                    className="w-full h-full rounded-full flex items-center justify-center font-fredoka font-bold text-[10px]"
                    style={{
                      background: '#f59e0b',
                      color: '#fff',
                      border: '2px solid #fff',
                      boxShadow: '0 1px 4px rgba(245,158,11,0.6)',
                      animation: 'liniaal-pulse 1.4s ease-in-out infinite',
                    }}
                  >
                    {targetCm}
                  </div>
                </div>
              </>
            )}

            {/* Completed markers — green check circles above the tick */}
            {completed.map(cm => (
              <div key={cm} className="absolute" style={{ left: `calc(${RULER_PAD_CM}cm + ${cm}cm - 0.3cm)`, top: '-0.5cm', zIndex: 6 }}>
                <div className="w-3.5 h-3.5 rounded-full bg-green-500 border-2 border-white shadow-sm flex items-center justify-center">
                  <svg width="7" height="7" viewBox="0 0 8 8" fill="none">
                    <path d="M1.5 4L3 5.5L6.5 2" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              </div>
            ))}

            {/* Wrong click flash — red ring at the wrong position */}
            {wrongPos !== null && (
              <div className="absolute pointer-events-none" style={{ left: `calc(${RULER_PAD_CM}cm + ${wrongPos}cm - 0.3cm)`, top: '-0.3cm', zIndex: 8 }}>
                <div className="w-4 h-4 rounded-full border-2 border-red-500 animate-ping" />
                <div className="absolute inset-0 w-4 h-4 rounded-full bg-red-500/40" />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Buttons */}
      <div className="flex justify-center gap-2.5">
        <button onClick={() => startNew(table)}
          className="flex items-center gap-2 px-5 py-2.5 bg-white border border-line text-brand-dark font-fredoka font-semibold text-sm rounded-xl shadow-sm hover:bg-brand-tint transition-colors">
          <RotateCcw className="w-4 h-4" /> {t('exercise.retry')}
        </button>
        <button onClick={() => startNew(pickRandom(tables))}
          className="flex items-center gap-2 px-5 py-2.5 bg-brand hover:bg-brand-dark text-white font-fredoka font-bold text-sm rounded-xl shadow-sm transition-colors">
          <RefreshCw className="w-4 h-4" /> {t('exercise.newTable')}
        </button>
      </div>

      {/* Reference table */}
      <div className="bg-white border border-line rounded-2xl shadow-sm p-3">
        <p className="text-xs font-semibold text-ink-soft mb-2 text-center">
          {t('exercise.tableOf')} {table}
        </p>
        <ReferenceTable table={table} stepMultiplier={nextStep < 10 ? nextStep + 1 : null} />
      </div>

      {/* Summary overlay */}
      {done && (
        <SummaryOverlay
          table={table}
          wrongClicks={wrongClicks}
          elapsedMs={elapsedMs}
          onRetry={() => startNew(table)}
          onNew={() => startNew(pickRandom(tables))}
          t={t}
        />
      )}

      {/* Keyframe animations */}
      <style>{`
        @keyframes liniaal-glow {
          0%, 100% { opacity: 0.5; }
          50% { opacity: 1; }
        }
        @keyframes liniaal-bounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-4px); }
        }
        @keyframes liniaal-pulse {
          0%, 100% { transform: scale(1); box-shadow: 0 1px 4px rgba(245,158,11,0.6); }
          50% { transform: scale(1.15); box-shadow: 0 2px 10px rgba(245,158,11,0.8); }
        }
      `}</style>
    </div>
  );
}
