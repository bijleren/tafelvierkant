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

// ── 1. Square: tiles drop into empty grid ─────────────────────────────────────

function SquareAnim() {
  const values = [
    [2, 4, 0, 8],
    [3, 0, 9, 0],
    [0, 8, 0, 16],
    [5, 0, 15, 0],
  ];
  return (
    <Wrapper>
      <div style={{ display: 'inline-grid', gridTemplateColumns: 'repeat(4, 18px)', gap: 2 }}>
        {values.flatMap((row, r) =>
          row.map((v, c) => {
            const delay = (r * 4 + c) * 0.12;
            const isEmpty = v === 0;
            return (
              <div
                key={`${r}-${c}`}
                style={{
                  width: 18, height: 18, borderRadius: 3,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 8, fontWeight: 700, color: CELL_TEXT,
                  background: isEmpty ? 'rgba(148,107,41,0.12)' : OK_BG,
                  border: isEmpty ? `1.5px dashed ${BRAND}40` : 'none',
                  animation: isEmpty ? 'none' : `ex-tile-drop 2.8s ease ${delay}s infinite`,
                }}
              >
                {isEmpty ? '' : v}
              </div>
            );
          })
        )}
      </div>
    </Wrapper>
  );
}

// ── 2. Quiz: cursor taps cells in sequence ───────────────────────────────────

function QuizAnim() {
  const cells = [6, 12, 18, 24, 30, 36, 42, 48, 54];
  return (
    <Wrapper>
      <div style={{ display: 'inline-grid', gridTemplateColumns: 'repeat(3, 22px)', gap: 2 }}>
        {cells.map((v, i) => (
          <div
            key={i}
            style={{
              width: 22, height: 22, borderRadius: 4,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 9, fontWeight: 700,
              animation: `ex-cell-select 2.7s ease ${i * 0.3}s infinite`,
            }}
          >
            {v}
          </div>
        ))}
      </div>
    </Wrapper>
  );
}

// ── 3. View: colored table fades in ─────────────────────────────────────────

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
                  animation: `ex-grid-reveal 3s ease ${(r * cols + c) * 0.08}s infinite`,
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

// ── 6. Herkenning: numbers + table badge ─────────────────────────────────────

function HerkenningAnim() {
  const nums = [12, 24, 36, 48];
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
          ✓ tafel van 12
        </div>
      </div>
    </Wrapper>
  );
}

// ── 7. Volgorde: numbers light up in sequence ─────────────────────────────────

function VolgordeAnim() {
  const nums = [6, 12, 18, 24, 30];
  return (
    <Wrapper>
      <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
        {nums.map((n, i) => (
          <div
            key={n}
            style={{
              width: 24, height: 24, borderRadius: 6,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 9, fontWeight: 700,
              animation: `ex-seq-light 3s ease ${i * 0.5}s infinite`,
            }}
          >
            {n}
          </div>
        ))}
      </div>
    </Wrapper>
  );
}

// ── 8. Breuken: fraction simplifies ─────────────────────────────────────────

function Fraction({ top, bottom, color = CELL_TEXT }: { top: string; bottom: string; color?: string }) {
  return (
    <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 1, fontFamily: "'Fredoka', sans-serif", fontWeight: 700, color }}>
      <span style={{ fontSize: 14, lineHeight: 1 }}>{top}</span>
      <div style={{ width: '100%', height: 2, background: color, borderRadius: 1 }} />
      <span style={{ fontSize: 14, lineHeight: 1 }}>{bottom}</span>
    </div>
  );
}

function BreukenAnim() {
  return (
    <Wrapper>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11, fontWeight: 700, color: CELL_TEXT, fontFamily: "'Fredoka', sans-serif" }}>
        <Fraction top="6" bottom="9" />
        <div style={{ animation: 'ex-fraction-morph 3s ease 0.4s infinite', color: '#946B29' }}>÷3</div>
        <div style={{ color: '#888', fontSize: 12 }}>=</div>
        <div style={{ animation: 'ex-fraction-morph 3s ease 0.9s infinite' }}>
          <Fraction top="2" bottom="3" color={BRAND} />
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
          <Fraction top="1" bottom="3" />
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
  square:      SquareAnim,
  quiz:        QuizAnim,
  view:        ViewAnim,
  'zoek-fout': ZoekFoutAnim,
  tafeltest:   TafeltestAnim,
  herkenning:  HerkenningAnim,
  volgorde:    VolgordeAnim,
  breuken:     BreukenAnim,
  tafelbreuken:TafelBreukenAnim,
  patronen:    PatronenAnim,
  aanvullen:   AanvullenAnim,
};

export default function ExerciseAnimation({ type }: { type: ExerciseType }) {
  const Anim = ANIMATIONS[type];
  return Anim ? <Anim /> : null;
}
