import { useState } from 'react';
import { CheckCircle, XCircle, ChevronDown, ChevronUp, RotateCcw, Download, ImageDown } from 'lucide-react';
import type { TafeltestQuestion } from '../../lib/types';
import { exportHeatmapPng, exportReportCsv } from '../../lib/exportTafeltest';

// Interpolate green (#4CAF50) → red (#d9663f) based on 0..1
function lerpColor(t: number): string {
  const r = Math.round(76 + (217 - 76) * t);
  const g = Math.round(175 + (102 - 175) * t);
  const b = Math.round(80 + (63 - 80) * t);
  return `rgb(${r},${g},${b})`;
}

interface HeatmapProps {
  questions: TafeltestQuestion[];
  mode: 'correctness' | 'speed';
}

function Heatmap({ questions, mode }: HeatmapProps) {
  const qMap = new Map<string, TafeltestQuestion>();
  questions.forEach(q => qMap.set(`${q.row}-${q.col}`, q));

  const timings = questions
    .filter(q => q.correct === true && q.elapsedMs !== null)
    .map(q => q.elapsedMs as number);
  const minMs = timings.length > 0 ? Math.min(...timings) : 0;
  const maxMs = timings.length > 0 ? Math.max(...timings) : 1;
  const range = maxMs - minMs || 1;

  function cellBg(q: TafeltestQuestion | undefined): string {
    if (!q || q.correct === null) return '#ece7dd';
    if (mode === 'correctness') return q.correct ? '#d6f0d6' : '#f7d9d2';
    if (!q.correct || q.elapsedMs === null) return '#f7d9d2';
    const t = (q.elapsedMs - minMs) / range;
    return lerpColor(Math.min(1, Math.max(0, t)));
  }

  function cellText(q: TafeltestQuestion | undefined): string {
    if (!q || q.correct === null) return '';
    if (mode === 'correctness') return q.correct ? '✓' : '✗';
    if (!q.correct || q.elapsedMs === null) return '✗';
    return (q.elapsedMs / 1000).toFixed(1) + 's';
  }

  function cellTextColor(q: TafeltestQuestion | undefined): string {
    if (!q || q.correct === null) return '#9a8c70';
    if (mode === 'correctness') return q.correct ? '#2e7d32' : '#c0392b';
    if (!q.correct || q.elapsedMs === null) return '#c0392b';
    return '#ffffff';
  }

  return (
    <div className="overflow-x-auto rounded-xl">
      <table className="border-collapse mx-auto rounded-xl overflow-hidden shadow-sm bg-white text-[11px]">
        <tbody>
          <tr>
            <td className="w-[36px] h-[36px] text-center border border-[#e0d4bb] bg-brand text-white font-fredoka font-bold text-sm">×</td>
            {[1,2,3,4,5,6,7,8,9,10].map(j => (
              <td key={j} className="w-[36px] h-[36px] text-center border border-[#e0d4bb] bg-brand text-white font-fredoka font-bold text-sm">{j}</td>
            ))}
          </tr>
          {[1,2,3,4,5,6,7,8,9,10].map(i => (
            <tr key={i}>
              <td className="w-[36px] h-[36px] text-center border border-[#e0d4bb] bg-brand text-white font-fredoka font-bold text-sm">{i}</td>
              {[1,2,3,4,5,6,7,8,9,10].map(j => {
                const q = qMap.get(`${i}-${j}`);
                return (
                  <td
                    key={j}
                    title={q ? `${i}×${j}=${i*j}` : undefined}
                    style={{ backgroundColor: cellBg(q), color: cellTextColor(q) }}
                    className="w-[36px] h-[36px] border border-[#e0d4bb] text-center font-fredoka font-bold leading-none"
                  >
                    {cellText(q)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>

      {mode === 'speed' && timings.length > 0 && (
        <div className="mt-2 flex items-center gap-2 justify-center">
          <span className="text-xs font-semibold text-ink-soft">Snel</span>
          <div className="h-3 w-32 rounded-full" style={{ background: 'linear-gradient(to right, #4CAF50, #d9663f)' }} />
          <span className="text-xs font-semibold text-ink-soft">Traag</span>
        </div>
      )}
    </div>
  );
}

interface Props {
  questions: TafeltestQuestion[];
  elapsedMs: number;
  onRetry: () => void;
}

export default function TafeltestResults({ questions, elapsedMs, onRetry }: Props) {
  const [showDetail, setShowDetail] = useState(false);

  const answered = questions.filter(q => q.correct !== null);
  const correctCount = answered.filter(q => q.correct === true).length;
  const total = questions.length;
  const pct = total > 0 ? Math.round((correctCount / total) * 100) : 0;

  const totalSec = Math.floor(elapsedMs / 1000);
  const mm = String(Math.floor(totalSec / 60)).padStart(2, '0');
  const ss = String(totalSec % 60).padStart(2, '0');
  const timeStr = `${mm}:${ss}`;

  const timings = answered.filter(q => q.correct === true && q.elapsedMs !== null).map(q => q.elapsedMs as number);
  const avgSec = timings.length > 0
    ? (timings.reduce((a, b) => a + b, 0) / (timings.length * 1000)).toFixed(1)
    : '—';

  const pctColor = pct >= 80 ? 'text-ok-line' : pct >= 50 ? 'text-brand' : 'text-wrong-line';

  return (
    <div className="space-y-5">
      {/* Summary card */}
      <div className="bg-white border border-line rounded-2xl shadow-sm p-5">
        <h2 className="font-fredoka font-bold text-xl text-ink mb-4">Resultaten</h2>

        <div className="grid grid-cols-3 gap-3 mb-5">
          <div className="text-center p-3 bg-cream rounded-xl">
            <div className={`font-fredoka font-bold text-3xl ${pctColor}`}>{pct}%</div>
            <div className="text-xs font-semibold text-ink-soft mt-0.5">{correctCount}/{total} goed</div>
          </div>
          <div className="text-center p-3 bg-cream rounded-xl">
            <div className="font-fredoka font-bold text-3xl text-ink">{timeStr}</div>
            <div className="text-xs font-semibold text-ink-soft mt-0.5">Totale tijd</div>
          </div>
          <div className="text-center p-3 bg-cream rounded-xl">
            <div className="font-fredoka font-bold text-3xl text-ink">{avgSec}s</div>
            <div className="text-xs font-semibold text-ink-soft mt-0.5">Gem. per vraag</div>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            onClick={onRetry}
            className="flex-1 flex items-center justify-center gap-2 py-3 bg-brand hover:bg-brand-dark text-white font-fredoka font-semibold text-lg rounded-xl transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            Opnieuw
          </button>
          <button
            onClick={() => exportReportCsv(questions, elapsedMs)}
            title="Download rapport (CSV)"
            className="flex items-center justify-center gap-2 px-4 py-3 bg-white border border-line hover:bg-cream text-ink font-fredoka font-semibold text-sm rounded-xl transition-colors"
          >
            <Download className="w-4 h-4 text-ink-soft" />
            CSV
          </button>
        </div>
      </div>

      {/* Correctness heatmap */}
      <div className="bg-white border border-line rounded-2xl shadow-sm p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-fredoka font-bold text-base text-ink">Goed / Fout</h3>
          <button
            onClick={() => exportHeatmapPng(questions, 'correctness')}
            title="Sla op als afbeelding"
            className="flex items-center gap-1.5 text-xs font-semibold text-ink-soft hover:text-brand transition-colors"
          >
            <ImageDown className="w-4 h-4" />
            Opslaan
          </button>
        </div>
        <Heatmap questions={questions} mode="correctness" />
      </div>

      {/* Speed heatmap */}
      <div className="bg-white border border-line rounded-2xl shadow-sm p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-fredoka font-bold text-base text-ink">Snelheid</h3>
          <button
            onClick={() => exportHeatmapPng(questions, 'speed')}
            title="Sla op als afbeelding"
            className="flex items-center gap-1.5 text-xs font-semibold text-ink-soft hover:text-brand transition-colors"
          >
            <ImageDown className="w-4 h-4" />
            Opslaan
          </button>
        </div>
        <Heatmap questions={questions} mode="speed" />
      </div>

      {/* Detailed answer list */}
      <div className="bg-white border border-line rounded-2xl shadow-sm overflow-hidden">
        <button
          onClick={() => setShowDetail(v => !v)}
          className="w-full flex items-center justify-between p-4 font-fredoka font-bold text-base text-ink hover:bg-cream transition-colors"
        >
          <span>Alle antwoorden</span>
          {showDetail ? <ChevronUp className="w-4 h-4 text-ink-soft" /> : <ChevronDown className="w-4 h-4 text-ink-soft" />}
        </button>

        {showDetail && (
          <div className="border-t border-line divide-y divide-line">
            {questions.map((q, i) => {
              const isCorrect = q.correct === true;
              const secs = q.elapsedMs !== null ? (q.elapsedMs / 1000).toFixed(1) + 's' : '—';
              return (
                <div key={i} className="flex items-center justify-between px-4 py-2.5">
                  <div className="flex items-center gap-3">
                    {isCorrect
                      ? <CheckCircle className="w-4 h-4 text-ok-line flex-shrink-0" />
                      : <XCircle className="w-4 h-4 text-wrong-line flex-shrink-0" />
                    }
                    <span className="font-fredoka font-semibold text-sm text-ink">
                      {q.row} × {q.col} = <strong>{q.answer}</strong>
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-sm">
                    {q.typed !== null && !isCorrect && (
                      <span className="font-semibold text-wrong-line">{q.typed}</span>
                    )}
                    <span className="font-semibold text-ink-soft">{secs}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
