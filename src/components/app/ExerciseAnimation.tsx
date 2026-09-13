import React from 'react';
import type { ExerciseType } from '../../lib/types';

// ── Helpers ───────────────────────────────────────────────────────────────────

const BRAND = '#946B29';
const BRAND_TINT = '#f5ede0';
const CELL_BG = '#ece7dd';
const CELL_TEXT = '#4a3f2e';
const OK_BG = '#d6f0d6';
const WRONG_BG = '#f7d9d2';

function Cell({
  value, style, className,
}: {
  value?: string | number;
  style?: React.CSSProperties;
  className?: string;
}) {
  return (
    <div
      className={className}
      style={{
        width: 20, height: 20, borderRadius: 3,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 9, fontWeight: 700, color: CELL_TEXT,
        background: CELL_BG,
        ...style,
      }}
    >
      {value}
    </div>
  );
}

function MiniGrid({
  rows, cols, getValue, getStyle,
}: {
  rows: number;
  cols: number;
  getValue: (r: number, c: number) => string | number;
  getStyle?: (r: number, c: number) => React.CSSProperties;
}) {
  return (
    <div style={{ display: 'inline-grid', gridTemplateColumns: `repeat(${cols}, 20px)`, gap: 2 }}>
      {Array.from({ length: rows }, (_, r) =>
        Array.from({ length: cols }, (_, c) => (
          <Cell
            key={`${r}-${c}`}
            value={getValue(r, c)}
            style={{ background: CELL_BG, ...(getStyle ? getStyle(r, c) : {}) }}
          />
        ))
      )}
    </div>
  );
}

// ── 1. Square: tiles drop into filled grid (structure always visible) ──────────

function SquareAnim() {
  // 4×4 corner of the multiplication table (rows 1-4, cols 1-4)
  // "empty" cells animate their tile dropping in; the ghost value is always shown
  const rows = [1, 2, 3, 4];
  const cols = [1, 2, 3, 4];
  // which cells get the "tile drop" animation (the rest are pre-filled)
  const animated = new Set(['1-3', '2-2', '3-1', '3-3', '4-2', '4-4']);
  let animIdx = 0;
  return (
    <Wrapper>
      <div style={{ display: 'inline-grid', gridTemplateColumns: `repeat(4, 18px)`, gap: 2 }}>
        {rows.flatMap(r =>
          cols.map(c => {
            const v = r * c;
            const key = `${r}-${c}`;
            const isAnimated = animated.has(key);
            const delay = isAnimated ? (animIdx++ * 0.45) : 0;
            return (
              <div
                key={key}
                style={{
                  width: 18, height: 18, borderRadius: 3, position: 'relative',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 8, fontWeight: 700,
                  background: CELL_BG,
                  color: isAnimated ? 'rgba(74,63,46,0.25)' : CELL_TEXT,
                  overflow: 'hidden',
                }}
              >
                {/* ghost value always visible */}
                {v}
                {/* animated tile overlays it */}
                {isAnimated && (
                  <div style={{
                    position: 'absolute', inset: 0, borderRadius: 3,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 8, fontWeight: 700, color: CELL_TEXT,
                    background: OK_BG,
                    animation: `ex-tile-drop 3.2s ease ${delay}s infinite`,
                  }}>
                    {v}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </Wrapper>
  );
}

// ── 2. Quiz: single cell glows green ─────────────────────────────────────────

function QuizAnim() {
  // 3×3 grid from table, one cell pulses green to show "answering"
  const grid = [
    [6, 12, 18],
    [24, 30, 36],
    [42, 48, 54],
  ];
  const glowRow = 1, glowCol = 1; // 30 = 5×6
  return (
    <Wrapper>
      <div style={{ display: 'inline-grid', gridTemplateColumns: 'repeat(3, 22px)', gap: 2 }}>
        {grid.flatMap((row, r) =>
          row.map((v, c) => {
            const isGlow = r === glowRow && c === glowCol;
            return (
              <div
                key={`${r}-${c}`}
                style={{
                  width: 22, height: 22, borderRadius: 4,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 9, fontWeight: 700, color: isGlow ? '#2e7d32' : CELL_TEXT,
                  background: isGlow ? OK_BG : CELL_BG,
                  boxShadow: isGlow ? '0 0 0 2px #4CAF5060' : 'none',
                  animation: isGlow ? 'ex-glow-green 2s ease-in-out infinite' : 'none',
                }}
              >
                {v}
              </div>
            );
          })
        )}
      </div>
    </Wrapper>
  );
}

// ── 3. View: static colored table (no animation needed) ──────────────────────

function ViewAnim() {
  const rows = 4, cols = 4;
  return (
    <Wrapper>
      <div style={{ display: 'inline-grid', gridTemplateColumns: `repeat(${cols}, 18px)`, gap: 1.5 }}>
        {Array.from({ length: rows }, (_, r) =>
          Array.from({ length: cols }, (_, c) => {
            const v = (r + 1) * (c + 1);
            const bg = r === c ? '#fef3c7' : (r + c < 3 ? OK_BG : CELL_BG);
            return (
              <div
                key={`${r}-${c}`}
                style={{
                  width: 18, height: 18, borderRadius: 3,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 8, fontWeight: 700, color: CELL_TEXT,
                  background: bg,
                }}
              >
                {v}
              </div>
            );
          })
        )}
      </div>
    </Wrapper>
  );
}

// ── 4. Zoek-fout: one wrong cell pulses red ──────────────────────────────────

function ZoekFoutAnim() {
  const grid = [
    [6, 12, 18],
    [8, 16, 23],   // 23 is wrong (should be 24)
    [10, 20, 30],
  ];
  return (
    <Wrapper>
      <div style={{ display: 'inline-grid', gridTemplateColumns: 'repeat(3, 22px)', gap: 2 }}>
        {grid.flatMap((row, r) =>
          row.map((v, c) => {
            const isWrong = r === 1 && c === 2;
            return (
              <div
                key={`${r}-${c}`}
                style={{
                  width: 22, height: 22, borderRadius: 4,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 9, fontWeight: 700, color: isWrong ? '#c0392b' : CELL_TEXT,
                  background: isWrong ? WRONG_BG : CELL_BG,
                  animation: isWrong ? 'ex-wrong-pulse 2s ease infinite' : 'none',
                }}
              >
                {v}
              </div>
            );
          })
        )}
      </div>
    </Wrapper>
  );
}

// ── 5. Tafeltest: equation with answer appearing ──────────────────────────────

function TafeltestAnim() {
  return (
    <Wrapper>
      <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontFamily: "'Fredoka', sans-serif", fontSize: 18, fontWeight: 700 }}>
        <span style={{ color: CELL_TEXT }}>7 × 8 =</span>
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 2 }}>
          <span
            style={{
              color: BRAND, minWidth: 28,
              animation: 'ex-answer-reveal 2.5s ease 0.3s infinite',
            }}
          >
            56
          </span>
          <span
            style={{
              width: 2, height: 20, background: BRAND, borderRadius: 1,
              animation: 'ex-cursor-blink 0.9s step-end infinite',
            }}
          />
        </div>
      </div>
    </Wrapper>
  );
}

// ── 6. Herkenning: numbers + table badge (tafel van 7) ───────────────────────

function HerkenningAnim() {
  const nums = [7, 14, 21, 28];
  return (
    <Wrapper>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
        <div style={{ display: 'flex', gap: 5 }}>
          {nums.map((n, i) => (
            <div
              key={n}
              style={{
                width: 26, height: 22, borderRadius: 5,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 10, fontWeight: 700, color: CELL_TEXT,
                background: CELL_BG,
                animation: `ex-grid-reveal 3s ease ${i * 0.2}s infinite`,
              }}
            >
              {n}
            </div>
          ))}
        </div>
        <div
          style={{
            background: OK_BG, border: '1.5px solid #4CAF50',
            borderRadius: 20, padding: '2px 10px',
            fontSize: 9, fontWeight: 700, color: '#2e7d32',
            animation: 'ex-answer-reveal 3s ease 1.2s infinite',
          }}
        >
          ✓ tafel van 7
        </div>
      </div>
    </Wrapper>
  );
}

// ── 7. Volgorde: multiples with impostor; must click in order ────────────────

function VolgordeAnim() {
  // 4, 8, 11(impostor!), 12, 16 — user must click 4→8→12→16 and skip 11
  const items = [
    { v: 4,  correct: true },
    { v: 8,  correct: true },
    { v: 11, correct: false },  // wrong number in between
    { v: 12, correct: true },
    { v: 16, correct: true },
  ];
  return (
    <Wrapper>
      <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
        {items.map((item, i) => (
          <div
            key={item.v}
            style={{
              width: 24, height: 24, borderRadius: 6,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 9, fontWeight: 700,
              background: item.correct ? CELL_BG : WRONG_BG,
              color: item.correct ? CELL_TEXT : '#c0392b',
              animation: item.correct ? `ex-seq-light 3.5s ease ${i * 0.55}s infinite` : 'none',
            }}
          >
            {item.v}
          </div>
        ))}
      </div>
    </Wrapper>
  );
}

// ── 8. Breuken: fraction simplifies with ÷ shown on both numerator/denominator

function FractionWithDiv({
  top, bottom, divBy, color = CELL_TEXT, showDiv = false,
}: {
  top: string; bottom: string; divBy?: string; color?: string; showDiv?: boolean;
}) {
  return (
    <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 1, fontFamily: "'Fredoka', sans-serif", fontWeight: 700, color }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 2, fontSize: 13, lineHeight: 1 }}>
        <span>{top}</span>
        {showDiv && divBy && (
          <span style={{ fontSize: 9, color: BRAND, animation: 'ex-fraction-morph 3s ease 0.5s infinite' }}>:{divBy}</span>
        )}
      </div>
      <div style={{ width: '100%', height: 2, background: color, borderRadius: 1 }} />
      <div style={{ display: 'flex', alignItems: 'center', gap: 2, fontSize: 13, lineHeight: 1 }}>
        <span>{bottom}</span>
        {showDiv && divBy && (
          <span style={{ fontSize: 9, color: BRAND, animation: 'ex-fraction-morph 3s ease 0.5s infinite' }}>:{divBy}</span>
        )}
      </div>
    </div>
  );
}

function BreukenAnim() {
  return (
    <Wrapper>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11, fontWeight: 700, color: CELL_TEXT, fontFamily: "'Fredoka', sans-serif" }}>
        <FractionWithDiv top="6" bottom="9" divBy="3" showDiv />
        <div style={{ color: '#888', fontSize: 12 }}>=</div>
        <div style={{ animation: 'ex-fraction-morph 3s ease 0.9s infinite' }}>
          <FractionWithDiv top="2" bottom="3" color={BRAND} />
        </div>
      </div>
    </Wrapper>
  );
}

// ── 9. Tafels in breuken ──────────────────────────────────────────────────────

function TafelBreukenAnim() {
  return (
    <Wrapper>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontFamily: "'Fredoka', sans-serif", fontWeight: 700, color: CELL_TEXT }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 3, fontSize: 13 }}>
          <FractionWithDiv top="1" bottom="3" />
          <span style={{ fontSize: 11 }}>van 21</span>
          <span style={{ color: '#888' }}>=</span>
        </div>
        <span
          style={{
            fontSize: 18, color: BRAND,
            animation: 'ex-answer-reveal 2.8s ease 0.8s infinite',
          }}
        >
          7
        </span>
      </div>
    </Wrapper>
  );
}

// ── 9b. Deeltest: dividend : divisor = answer appears ────────────────────────

function DeeltestAnim() {
  return (
    <Wrapper>
      <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontFamily: "'Fredoka', sans-serif", fontSize: 18, fontWeight: 700 }}>
        <span style={{ color: CELL_TEXT }}>24 : 6 =</span>
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 2 }}>
          <span
            style={{
              color: BRAND, minWidth: 24,
              animation: 'ex-answer-reveal 2.5s ease 0.3s infinite',
            }}
          >
            4
          </span>
          <span
            style={{
              width: 2, height: 20, background: BRAND, borderRadius: 1,
              animation: 'ex-cursor-blink 0.9s step-end infinite',
            }}
          />
        </div>
      </div>
    </Wrapper>
  );
}

// ── 10. Patronen: sequence types out ─────────────────────────────────────────

function PatronenAnim() {
  const seq = [3, 6, 9, 12, 15];
  return (
    <Wrapper>
      <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
        {seq.map((n, i) => (
          <div
            key={n}
            style={{
              width: 26, height: 22, borderRadius: 5,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 10, fontWeight: 700, color: BRAND,
              background: BRAND_TINT, border: `1px solid ${BRAND}30`,
              animation: `ex-grid-reveal 3.5s ease ${i * 0.3}s infinite`,
            }}
          >
            {n}
          </div>
        ))}
        <span
          style={{
            fontSize: 10, fontWeight: 700, color: '#888',
            animation: 'ex-answer-reveal 3.5s ease 1.8s infinite',
          }}
        >
          …
        </span>
      </div>
    </Wrapper>
  );
}

// ── 11. Aanvullen: blank fills in ────────────────────────────────────────────

function AanvullenAnim() {
  const nums = [4, 8, null, 16];
  return (
    <Wrapper>
      <div style={{ display: 'flex', gap: 4, alignItems: 'center', fontFamily: "'Fredoka', sans-serif" }}>
        {nums.map((n, i) => (
          <div
            key={i}
            style={{
              width: 28, height: 24, borderRadius: 5,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 11, fontWeight: 700,
              background: n === null ? BRAND_TINT : CELL_BG,
              border: n === null ? `1.5px dashed ${BRAND}` : '1.5px solid transparent',
              color: n === null ? BRAND : CELL_TEXT,
            }}
          >
            {n === null ? (
              <span style={{ animation: 'ex-answer-reveal 2.5s ease 0.6s infinite' }}>12</span>
            ) : n}
          </div>
        ))}
      </div>
    </Wrapper>
  );
}

// ── 12. Hoeveel vakjes: grid builds up, answer cell lights in table ───────────

function HoeveelVakjesAnim() {
  const ROWS = 3, COLS = 4;
  const total = ROWS * COLS; // 12
  // Mini table: just show rows/cols 1-5 to keep it small
  const SIZE = 5;
  const TCELL = 14;
  return (
    <Wrapper>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>

        {/* Left: colored grid building up tile by tile */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${COLS}, 10px)`,
          gridTemplateRows: `repeat(${ROWS}, 10px)`,
          gap: 2,
        }}>
          {Array.from({ length: total }, (_, i) => (
            <div
              key={i}
              style={{
                width: 10, height: 10, borderRadius: 2,
                background: BRAND,
                animation: `ex-tile-drop 3.6s ease ${i * 0.18}s infinite`,
              }}
            />
          ))}
        </div>

        {/* Arrow */}
        <div style={{ fontSize: 12, color: BRAND, fontWeight: 700, opacity: 0.7 }}>→</div>

        {/* Right: mini multiplication table, cell (3,4)=12 pulses green */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${SIZE + 1}, ${TCELL}px)`,
          gap: 1,
        }}>
          {/* Header row */}
          <div style={{ width: TCELL, height: TCELL, background: BRAND, borderRadius: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 7, fontWeight: 700, color: '#fff' }}>×</div>
          {Array.from({ length: SIZE }, (_, j) => (
            <div key={j} style={{ width: TCELL, height: TCELL, background: j + 1 === COLS ? '#f59e0b' : BRAND, borderRadius: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 7, fontWeight: 700, color: '#fff' }}>{j + 1}</div>
          ))}
          {/* Data rows */}
          {Array.from({ length: SIZE }, (_, i) =>
            [
              <div key={`h${i}`} style={{ width: TCELL, height: TCELL, background: i + 1 === ROWS ? '#f59e0b' : BRAND, borderRadius: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 7, fontWeight: 700, color: '#fff' }}>{i + 1}</div>,
              ...Array.from({ length: SIZE }, (_, j) => {
                const r = i + 1, c = j + 1;
                const isAnswer = r === ROWS && c === COLS;
                return (
                  <div
                    key={`${i}-${j}`}
                    style={{
                      width: TCELL, height: TCELL, borderRadius: 2,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 7, fontWeight: 700,
                      background: isAnswer ? OK_BG : CELL_BG,
                      color: isAnswer ? '#2e7d32' : CELL_TEXT,
                      border: isAnswer ? '1.5px solid #4CAF50' : '1px solid transparent',
                      animation: isAnswer ? `ex-glow-green 2.2s ease ${total * 0.18 + 0.4}s infinite` : 'none',
                    }}
                  >
                    {r * c}
                  </div>
                );
              }),
            ]
          )}
        </div>

      </div>
    </Wrapper>
  );
}

// ── 13. Breuk van een oppervlakte: area builds with fraction highlighted ──────

function BreukOppervlakteAnim() {
  // 1/3 van 21 → 3 rows × 7 cols, top 1 row highlighted
  const ROWS = 3, COLS = 5, NUM = 1; // scaled down for animation
  const CELL = 10, GAP = 2;
  const answer = NUM * COLS; // 1 × 5 = 5

  return (
    <Wrapper>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>

        {/* Area grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${COLS}, ${CELL}px)`,
          gridTemplateRows: `repeat(${ROWS}, ${CELL}px)`,
          gap: GAP,
        }}>
          {Array.from({ length: ROWS }, (_, r) =>
            Array.from({ length: COLS }, (_, c) => {
              const highlighted = r < NUM;
              return (
                <div
                  key={`${r}-${c}`}
                  style={{
                    width: CELL, height: CELL, borderRadius: 2,
                    background: highlighted ? BRAND : CELL_BG,
                    animation: highlighted ? `ex-tile-drop 2.8s ease ${(r * COLS + c) * 0.15}s infinite` : 'none',
                  }}
                />
              );
            })
          )}
        </div>

        {/* Fraction label */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, fontFamily: "'Fredoka', sans-serif", fontWeight: 700, fontSize: 10, color: CELL_TEXT }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', lineHeight: 1 }}>
            <span style={{ fontSize: 12 }}>{NUM}</span>
            <span style={{ display: 'block', width: '100%', height: 1.5, background: CELL_TEXT, borderRadius: 1, margin: '1px 0' }} />
            <span style={{ fontSize: 12 }}>{ROWS}</span>
          </div>
          <span style={{ color: '#888', fontSize: 10 }}>van {ROWS * COLS}</span>
        </div>

        <div style={{ color: '#888', fontSize: 11, fontWeight: 700 }}>=</div>

        {/* Answer */}
        <span
          style={{
            fontFamily: "'Fredoka', sans-serif", fontWeight: 700, fontSize: 16, color: BRAND,
            animation: `ex-answer-reveal 2.8s ease ${NUM * COLS * 0.15 + 0.4}s infinite`,
          }}
        >
          {answer}
        </span>

      </div>
    </Wrapper>
  );
}

// ── 14. Breuken vergelijken: two fractions with = ? and table highlight ───────

function BreukenVergelijkenAnim() {
  return (
    <Wrapper>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontFamily: "'Fredoka', sans-serif", fontWeight: 700, color: CELL_TEXT }}>
        <FractionWithDiv top="2" bottom="4" color="#16a34a" />
        <span style={{ color: '#888', fontSize: 12 }}>=?</span>
        <FractionWithDiv top="3" bottom="6" color="#1d4ed8" />
        <div
          style={{
            background: OK_BG, border: '1.5px solid #4CAF50',
            borderRadius: 20, padding: '2px 8px',
            fontSize: 9, fontWeight: 700, color: '#2e7d32',
            animation: 'ex-answer-reveal 3s ease 1s infinite',
          }}
        >
          ✓ ja
        </div>
      </div>
    </Wrapper>
  );
}

// ── 15. Calculator solve: equation + calculator display ──────────────────────

function CalcSolveAnim() {
  return (
    <Wrapper>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontFamily: "'Fredoka', sans-serif", fontWeight: 700 }}>
        <span style={{ fontSize: 14, color: CELL_TEXT }}>7 × 8 =</span>
        <div style={{
          width: 36, height: 22, borderRadius: 4, background: '#1a1a2e',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: '0 4px',
        }}>
          <span style={{
            color: '#0f0', fontSize: 11, fontFamily: 'monospace',
            animation: 'ex-answer-reveal 2.5s ease 0.3s infinite',
          }}>56</span>
        </div>
      </div>
    </Wrapper>
  );
}

// ── 16. Calculator sequence: table typed in order ─────────────────────────────

function CalcSequenceAnim() {
  const seq = [3, 6, 9, 12];
  return (
    <Wrapper>
      <div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
        {seq.map((n, i) => (
          <div key={n} style={{
            width: 22, height: 22, borderRadius: 4,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 9, fontWeight: 700, fontFamily: "'Fredoka', sans-serif",
            background: i <= 1 ? OK_BG : CELL_BG,
            color: i <= 1 ? '#2e7d32' : CELL_TEXT,
            border: i === 2 ? '1.5px solid #4CAF50' : '1px solid transparent',
            animation: i === 2 ? 'ex-glow-green 2s ease infinite' : 'none',
          }}>
            {n}
          </div>
        ))}
        <span style={{ fontSize: 10, color: '#888', fontWeight: 700 }}>…</span>
      </div>
    </Wrapper>
  );
}

// ── 17. Sorteer volgorde: tiles snap into ordered slots ─────────────────────

function SorteerVolgordeAnim() {
  return (
    <Wrapper>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5 }}>
        <div style={{ display: 'flex', gap: 3 }}>
          {[6, 12, 18, 24].map((v, i) => (
            <div key={v} style={{
              width: 22, height: 22, borderRadius: 5,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 9, fontWeight: 700, fontFamily: "'Fredoka', sans-serif",
              background: i < 2 ? OK_BG : i === 2 ? BRAND_TINT : CELL_BG,
              color: i < 2 ? '#166534' : i === 2 ? BRAND : CELL_TEXT,
              border: `1.5px solid ${i < 2 ? '#86efac' : i === 2 ? BRAND : '#e0d4bb'}`,
              animation: i === 2 ? 'ex-tile-drop 3s ease 0.4s infinite' : 'none',
            }}>
              {v}
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 3 }}>
          {[30, 36].map(v => (
            <div key={v} style={{
              width: 22, height: 22, borderRadius: 5,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 9, fontWeight: 700, fontFamily: "'Fredoka', sans-serif",
              background: CELL_BG, color: CELL_TEXT, border: '1.5px solid #e0d4bb',
              opacity: 0.5,
            }}>
              {v}
            </div>
          ))}
        </div>
      </div>
    </Wrapper>
  );
}

// ── 18. Sorteer thuis: tiles drop into belongs / not-belongs bins ────────────

function SorteerThuisAnim() {
  return (
    <Wrapper>
      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
        <div style={{
          width: 34, height: 32, borderRadius: 7, border: '1.5px solid #86efac',
          background: OK_BG, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2,
        }}>
          <span style={{ fontSize: 10, fontWeight: 700, color: '#2e7d32' }}>✓</span>
          <span style={{ fontSize: 8, fontWeight: 700, fontFamily: "'Fredoka', sans-serif", color: '#166534', animation: 'ex-tile-drop 3s ease 0.3s infinite' }}>21</span>
        </div>
        <div style={{
          width: 34, height: 32, borderRadius: 7, border: '1.5px solid #f7d9d2',
          background: WRONG_BG, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2,
        }}>
          <span style={{ fontSize: 10, fontWeight: 700, color: '#c0392b' }}>✗</span>
          <span style={{ fontSize: 8, fontWeight: 700, fontFamily: "'Fredoka', sans-serif", color: '#991b1b', animation: 'ex-tile-drop 3s ease 1.5s infinite' }}>14</span>
        </div>
      </div>
    </Wrapper>
  );
}

// ── 19. Sorteer tafel: tiles drop into correct table containers ──────────────

function SorteerTafelAnim() {
  const tables = [3, 5, 7];
  return (
    <Wrapper>
      <div style={{ display: 'flex', gap: 5 }}>
        {tables.map((tbl, ti) => (
          <div key={tbl} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
            <div style={{
              width: 18, height: 14, borderRadius: 4, background: BRAND,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 8, fontWeight: 700, color: '#fff', fontFamily: "'Fredoka', sans-serif",
            }}>{tbl}</div>
            <div style={{
              width: 28, minHeight: 24, borderRadius: 5, border: '1.5px dashed #e0d4bb',
              background: '#faf8f4', display: 'flex', flexWrap: 'wrap', gap: 2,
              padding: 2, justifyContent: 'center', alignContent: 'center',
            }}>
              <div style={{
                width: 16, height: 14, borderRadius: 3, background: OK_BG, border: '1px solid #86efac',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 7, fontWeight: 700, fontFamily: "'Fredoka', sans-serif", color: '#166534',
                animation: `ex-tile-drop 3s ease ${ti * 0.4}s infinite`,
              }}>{tbl * 2}</div>
            </div>
          </div>
        ))}
      </div>
    </Wrapper>
  );
}

// ── 20. Liniaal: ruler with tick marks and a target indicator ──────────────

function LiniaalAnim() {
  return (
    <Wrapper>
      <div style={{ position: 'relative', width: 120, height: 44, borderRadius: 6, overflow: 'hidden',
        background: 'linear-gradient(to bottom, #d4a849, #b8881e)', border: '1px solid #946B29' }}>
        {Array.from({ length: 13 }, (_, i) => {
          const cm = i * 10;
          const isMajor = cm % 10 === 0;
          return (
            <div key={cm} style={{
              position: 'absolute', left: 8 + cm * 1.0, top: 0,
              height: isMajor ? 14 : 8, width: 1, backgroundColor: '#5c3a10', opacity: 0.7,
            }} />
          );
        })}
        <div style={{
          position: 'absolute', left: 8 + 42, top: -4,
          animation: 'ex-tile-drop 2s ease 0.3s infinite',
        }}>
          <div style={{ width: 2, height: 6, background: '#f59e0b', margin: '0 auto' }} />
          <div style={{ width: 5, height: 5, borderRadius: '50%', background: '#f59e0b' }} />
        </div>
      </div>
    </Wrapper>
  );
}

// ── 21. Rekentaal: word sentence with operation ─────────────────────────────

function RekentaalAnim() {
  return (
    <Wrapper>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
        <span style={{ fontSize: 11, fontWeight: 700, color: '#5c3a10', fontFamily: 'Fredoka, sans-serif' }}>
          Zeven keer zes
        </span>
        <span style={{ fontSize: 10, fontWeight: 600, color: '#946B29', fontFamily: 'Fredoka, sans-serif' }}>
          = 42
        </span>
      </div>
    </Wrapper>
  );
}

// ── Wrapper ──────────────────────────────────────────────────────────────────

function Wrapper({ children }: { children: React.ReactNode }) {
  return (
    <div style={{
      width: '100%', height: '100%',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      {children}
    </div>
  );
}

// ── Export map ───────────────────────────────────────────────────────────────

const ANIMATIONS: Record<ExerciseType, React.FC> = {
  square:         SquareAnim,
  quiz:           QuizAnim,
  view:           ViewAnim,
  'zoek-fout':    ZoekFoutAnim,
  tafeltest:      TafeltestAnim,
  deeltest:       DeeltestAnim,
  herkenning:     HerkenningAnim,
  volgorde:       VolgordeAnim,
  breuken:        BreukenAnim,
  tafelbreuken:   TafelBreukenAnim,
  patronen:       PatronenAnim,
  aanvullen:      AanvullenAnim,
  hoeveel_vakjes:       HoeveelVakjesAnim,
  breuk_oppervlakte:    BreukOppervlakteAnim,
  breuken_vergelijken:  BreukenVergelijkenAnim,
  calc_solve:            CalcSolveAnim,
  calc_sequence:         CalcSequenceAnim,
  sorteer_volgorde:      SorteerVolgordeAnim,
  sorteer_thuis:         SorteerThuisAnim,
  sorteer_tafel:         SorteerTafelAnim,
  liniaal:               LiniaalAnim,
  rekentaal:             RekentaalAnim,
};

export default function ExerciseAnimation({ type }: { type: ExerciseType }) {
  const Anim = ANIMATIONS[type];
  return Anim ? <Anim /> : null;
}
