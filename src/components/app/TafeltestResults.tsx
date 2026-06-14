import { useState } from 'react';
import { CheckCircle, XCircle, ChevronDown, ChevronUp, RotateCcw, Download, ImageDown } from 'lucide-react';
import type { TafeltestQuestion } from '../../lib/types';
import { exportHeatmapPng, exportReportCsv } from '../../lib/exportTafeltest';
import TafeltestHeatmap from './TafeltestHeatmap';

interface Props {
  questions: TafeltestQuestion[];
  elapsedMs: number;
  operator?: '×' | ':';
  onRetry: () => void;
}

export default function TafeltestResults({ questions, elapsedMs, operator = '×', onRetry }: Props) {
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
            onClick={() => exportReportCsv(questions, elapsedMs, operator)}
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
        <TafeltestHeatmap questions={questions} mode="correctness" operator={operator} />
      </div>

      {/* Speed heatmap */}
      <div className="bg-white border border-line rounded-2xl shadow-sm p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-fredoka font-bold text-base text-ink">Snelheid</h3>
          <button
            onClick={() => exportHeatmapPng(questions, 'speed', operator)}
            title="Sla op als afbeelding"
            className="flex items-center gap-1.5 text-xs font-semibold text-ink-soft hover:text-brand transition-colors"
          >
            <ImageDown className="w-4 h-4" />
            Opslaan
          </button>
        </div>
        <TafeltestHeatmap questions={questions} mode="speed" operator={operator} />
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
                      {operator === ':'
                        ? <>{q.row * q.col} : {q.col} = <strong>{q.row}</strong></>
                        : <>{q.row} × {q.col} = <strong>{q.answer}</strong></>
                      }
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
