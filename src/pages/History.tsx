import { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft, CheckCircle2, XCircle, Clock, Target, Zap, AlertCircle,
  Grid3X3, ClipboardList, ChevronDown, ChevronUp, Timer, Filter
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useStudent } from '../contexts/StudentContext';
import { useI18n } from '../contexts/I18nContext';
import { StudentAvatar } from './StudentPicker';
import type { TafeltestQuestion } from '../lib/types';
import TafeltestHeatmap from '../components/app/TafeltestHeatmap';

// ─── Types ──────────────────────────────────────────────────────────────────

type ExerciseType = 'square' | 'quiz' | 'herkenning' | 'breuken' | 'tafelbreuken' | 'volgorde' | 'patronen' | 'aanvullen' | 'zoek-fout';

interface ExerciseSession {
  id: string;
  exercise_type: ExerciseType;
  game_mode: number | null;
  tables_selected: number[];
  half_table: boolean;
  duration_seconds: number;
  total_questions: number;
  correct_answers: number;
  mistake_count: number;
  completion_pct: number;
  avg_seconds_per_answer: number | null;
  completed: boolean;
  created_at: string;
}

interface TafeltestSession {
  id: string;
  tables_selected: number[];
  table_second_factor: boolean;
  table_used: boolean;
  duration_seconds: number;
  total_questions: number;
  correct_count: number;
  mistake_count: number;
  avg_seconds_per_answer: number | null;
  questions_json: TafeltestQuestion[];
  completed: boolean;
  created_at: string;
}

// ─── Shared helpers ──────────────────────────────────────────────────────────

function formatDuration(secs: number) {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short', year: 'numeric' });
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });
}

function ScoreBar({ pct }: { pct: number }) {
  const color = pct >= 80 ? 'bg-green-500' : pct >= 50 ? 'bg-amber-400' : 'bg-red-400';
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 bg-line rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs font-bold text-ink w-8 text-right">{pct}%</span>
    </div>
  );
}

function Spinner() {
  return (
    <div className="flex justify-center py-16">
      <div className="w-8 h-8 border-4 border-brand border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

function EmptyState({ label }: { label: string }) {
  return (
    <div className="bg-white border border-line rounded-2xl p-10 text-center space-y-2 mt-4">
      <AlertCircle className="w-10 h-10 text-ink-soft mx-auto" />
      <p className="font-fredoka font-bold text-lg text-ink">{label}</p>
      <p className="text-sm font-semibold text-ink-soft">
        Sessies worden opgeslagen zodra je langer dan 1 minuut oefent.
      </p>
    </div>
  );
}

// ─── Tab: Oefensessies ───────────────────────────────────────────────────────

function MiniSparkline({ sessions }: { sessions: ExerciseSession[] }) {
  const recent = [...sessions].reverse().slice(-15);
  if (recent.length < 2) return null;
  const w = 200; const h = 40;
  const pts = recent.map((s, i) => {
    const x = (i / (recent.length - 1)) * w;
    const y = h - (s.completion_pct / 100) * h;
    return `${x},${y}`;
  });
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-10" preserveAspectRatio="none">
      <polyline points={pts.join(' ')} fill="none" stroke="currentColor" strokeWidth="2"
        className="text-brand" strokeLinecap="round" strokeLinejoin="round" />
      {recent.map((s, i) => {
        const x = (i / (recent.length - 1)) * w;
        const y = h - (s.completion_pct / 100) * h;
        return <circle key={i} cx={x} cy={y} r="2.5" className="fill-brand" />;
      })}
    </svg>
  );
}

const EXERCISE_LABELS: Record<ExerciseType, string> = {
  square: 'Tafelvierkant',
  quiz: 'Quiz',
  herkenning: 'Herkenning',
  breuken: 'Breuken',
  tafelbreuken: 'Tafels in breuken',
  volgorde: 'Tafel in volgorde',
  patronen: 'Patronen',
  aanvullen: 'Aanvullen',
  'zoek-fout': 'Zoek de fout',
};

function exerciseLabel(type: ExerciseType, mode: number | null) {
  if (type === 'square' && mode != null) {
    const modeLabel: Record<number, string> = { 1: 'M1', 2: 'M2', 3: 'M3' };
    return `Tafelvierkant ${modeLabel[mode] ?? ''}`.trim();
  }
  return EXERCISE_LABELS[type] ?? type;
}

type DateRange = 'all' | 'week' | 'month' | '3months';

const DATE_RANGE_LABELS: Record<DateRange, string> = {
  all: 'Alles',
  week: 'Deze week',
  month: 'Deze maand',
  '3months': 'Laatste 3 maanden',
};

function dateRangeStart(range: DateRange): Date | null {
  const now = new Date();
  if (range === 'week') {
    const d = new Date(now); d.setDate(d.getDate() - 7); return d;
  }
  if (range === 'month') {
    const d = new Date(now); d.setMonth(d.getMonth() - 1); return d;
  }
  if (range === '3months') {
    const d = new Date(now); d.setMonth(d.getMonth() - 3); return d;
  }
  return null;
}

function OefenTab({ studentId }: { studentId: string }) {
  const { t } = useI18n();
  const [sessions, setSessions] = useState<ExerciseSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState<ExerciseType | 'all'>('all');
  const [dateRange, setDateRange] = useState<DateRange>('all');

  useEffect(() => {
    setLoading(true);
    supabase
      .from('exercise_tablesquare_sessions')
      .select('*')
      .eq('student_id', studentId)
      .order('created_at', { ascending: false })
      .limit(200)
      .then(({ data }) => {
        setSessions((data as ExerciseSession[]) ?? []);
        setLoading(false);
      });
  }, [studentId]);

  const presentTypes = useMemo(() => {
    const types = new Set(sessions.map(s => s.exercise_type));
    return Array.from(types).sort();
  }, [sessions]);

  const filtered = useMemo(() => {
    const from = dateRangeStart(dateRange);
    return sessions.filter(s => {
      if (typeFilter !== 'all' && s.exercise_type !== typeFilter) return false;
      if (from && new Date(s.created_at) < from) return false;
      return true;
    });
  }, [sessions, typeFilter, dateRange]);

  if (loading) return <Spinner />;
  if (sessions.length === 0) return <EmptyState label={t('history.noSessionsYet')} />;

  const totalSessions = filtered.length;
  const totalPracticeTime = filtered.reduce((s, r) => s + r.duration_seconds, 0);
  const avgScore = totalSessions > 0
    ? Math.round(filtered.reduce((s, r) => s + r.completion_pct, 0) / totalSessions)
    : 0;
  const completedCount = filtered.filter(s => s.completed).length;

  return (
    <div className="space-y-4 mt-2">
      {/* Summary stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { val: totalSessions, lbl: t('history.sessionsCount') },
          { val: `${avgScore}%`, lbl: t('history.avgAccuracy') },
          { val: formatDuration(totalPracticeTime), lbl: t('history.totalTime') },
          { val: completedCount, lbl: t('history.completed') },
        ].map(({ val, lbl }) => (
          <div key={lbl} className="bg-white border border-line rounded-2xl p-4 text-center">
            <div className="text-2xl font-fredoka font-bold text-ink">{val}</div>
            <div className="text-xs font-semibold text-ink-soft mt-0.5">{lbl}</div>
          </div>
        ))}
      </div>

      {sessions.length >= 3 && typeFilter === 'all' && (
        <div className="bg-white border border-line rounded-2xl p-4">
          <p className="text-xs font-bold text-ink-soft uppercase tracking-wide mb-3">{t('history.scoreProgress')}</p>
          <MiniSparkline sessions={sessions} />
          <div className="flex justify-between mt-1">
            <span className="text-[11px] font-semibold text-ink-soft">{t('history.older')}</span>
            <span className="text-[11px] font-semibold text-ink-soft">{t('history.recent')}</span>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white border border-line rounded-2xl p-4 space-y-3">
        <div className="flex items-center gap-1.5 text-xs font-bold text-ink-soft uppercase tracking-wide">
          <Filter className="w-3.5 h-3.5" />
          {t('history.filters')}
        </div>

        {/* Type filter */}
        {presentTypes.length > 1 && (
          <div>
            <p className="text-[11px] font-semibold text-ink-soft mb-1.5">{t('history.exerciseType')}</p>
            <div className="flex flex-wrap gap-1.5">
              <button
                onClick={() => setTypeFilter('all')}
                className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
                  typeFilter === 'all'
                    ? 'bg-brand border-brand text-white'
                    : 'bg-white border-line text-ink-soft hover:border-brand-soft hover:text-ink'
                }`}
              >
                {t('history.all')}
              </button>
              {presentTypes.map(t => (
                <button
                  key={t}
                  onClick={() => setTypeFilter(t)}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
                    typeFilter === t
                      ? 'bg-brand border-brand text-white'
                      : 'bg-white border-line text-ink-soft hover:border-brand-soft hover:text-ink'
                  }`}
                >
                  {EXERCISE_LABELS[t] ?? t}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Date range filter */}
        <div>
          <p className="text-[11px] font-semibold text-ink-soft mb-1.5">{t('history.period')}</p>
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(DATE_RANGE_LABELS) as DateRange[]).map(r => (
              <button
                key={r}
                onClick={() => setDateRange(r)}
                className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
                  dateRange === r
                    ? 'bg-brand border-brand text-white'
                    : 'bg-white border-line text-ink-soft hover:border-brand-soft hover:text-ink'
                }`}
              >
                {DATE_RANGE_LABELS[r]}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-bold text-ink-soft uppercase tracking-wide px-1">
          {t('history.sessionHistory')}
          {filtered.length !== sessions.length && (
            <span className="ml-1.5 font-semibold normal-case text-brand">({filtered.length} {t('history.of')} {sessions.length})</span>
          )}
        </p>
        {filtered.length === 0 ? (
          <div className="bg-white border border-line rounded-2xl p-8 text-center">
            <p className="font-fredoka font-bold text-base text-ink-soft">{t('history.noSessionsFound')}</p>
          </div>
        ) : filtered.map(s => {
          const isZoekFout = s.exercise_type === 'zoek-fout';
          const totalClicks = s.correct_answers + s.mistake_count;
          const statsGrid = isZoekFout
            ? [
                { Icon: Clock, val: formatDuration(s.duration_seconds), lbl: 'duur' },
                { Icon: Target, val: String(s.correct_answers), lbl: 'gevonden' },
                { Icon: XCircle, val: s.mistake_count, lbl: 'foute klikken' },
                { Icon: Zap, val: s.avg_seconds_per_answer != null ? `${s.avg_seconds_per_answer}s` : '—', lbl: 'per fout' },
              ]
            : [
                { Icon: Clock, val: formatDuration(s.duration_seconds), lbl: 'duur' },
                { Icon: Target, val: `${s.correct_answers}/${s.total_questions}`, lbl: 'goed' },
                { Icon: XCircle, val: s.mistake_count, lbl: 'fouten' },
                { Icon: Zap, val: s.avg_seconds_per_answer != null ? `${s.avg_seconds_per_answer}s` : '—', lbl: 'per antw.' },
              ];

          return (
          <div key={s.id} className="bg-white border border-line rounded-2xl p-4 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-fredoka font-bold text-sm text-ink">{exerciseLabel(s.exercise_type, s.game_mode)}</span>
                {s.tables_selected?.length > 0 && (
                  <span className="text-xs font-bold text-ink-soft bg-brand-tint px-2 py-0.5 rounded-lg">
                    Tafels {s.tables_selected.join(', ')}
                  </span>
                )}
                {s.half_table && (
                  <span className="text-xs font-bold text-ink-soft bg-brand-tint px-2 py-0.5 rounded-lg">Half tafel</span>
                )}
              </div>
              <div className="flex items-center gap-1.5 flex-shrink-0">
                {s.completed ? <CheckCircle2 className="w-4 h-4 text-green-500" /> : <XCircle className="w-4 h-4 text-red-400" />}
                <span className="text-xs font-semibold text-ink-soft">{formatDate(s.created_at)} {formatTime(s.created_at)}</span>
              </div>
            </div>
            <div className="flex items-center justify-between text-xs font-semibold text-ink-soft mb-0.5">
              {isZoekFout ? (
                <>
                  <span>kliknauwkeurigheid</span>
                  <span>{s.correct_answers} gevonden &middot; {totalClicks} klikken totaal</span>
                </>
              ) : (
                <>
                  <span>nauwkeurigheid</span>
                  <span>{s.correct_answers}/{s.correct_answers + s.mistake_count} geprobeerd &middot; {s.total_questions} totaal</span>
                </>
              )}
            </div>
            <ScoreBar pct={s.completion_pct} />
            <div className="grid grid-cols-4 gap-2">
              {statsGrid.map(({ Icon, val, lbl }) => (
                <div key={lbl} className="flex flex-col items-center gap-1 p-2 bg-brand-tint rounded-xl">
                  <Icon className="w-3.5 h-3.5 text-ink-soft" />
                  <span className="text-xs font-bold text-ink">{val}</span>
                  <span className="text-[10px] font-semibold text-ink-soft">{lbl}</span>
                </div>
              ))}
            </div>
          </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Tab: Testdata ───────────────────────────────────────────────────────────

function scorePct(correct: number, total: number) {
  return total === 0 ? 0 : Math.round((correct / total) * 100);
}

function scoreColor(pct: number) {
  return pct >= 80 ? 'text-green-600' : pct >= 50 ? 'text-amber-500' : 'text-red-500';
}

function TafeltestSessionCard({ session }: { session: TafeltestSession }) {
  const [expanded, setExpanded] = useState(false);
  const pct = scorePct(session.correct_count, session.total_questions);
  const questions: TafeltestQuestion[] = session.questions_json ?? [];

  // Per-table accuracy from questions_json
  const tableStats: Record<number, { correct: number; total: number }> = {};
  for (const q of questions) {
    for (const t of session.tables_selected) {
      if (q.row === t || q.col === t) {
        if (!tableStats[t]) tableStats[t] = { correct: 0, total: 0 };
        tableStats[t].total++;
        if (q.correct) tableStats[t].correct++;
      }
    }
  }

  // Wrong + slow questions for analysis
  const wrongQuestions = questions.filter(q => q.correct === false);
  const slowMs = Math.max(...questions.map(q => q.elapsedMs ?? 0));
  const avgMs = questions.length > 0
    ? questions.reduce((s, q) => s + (q.elapsedMs ?? 0), 0) / questions.length
    : 0;

  return (
    <div className="bg-white border border-line rounded-2xl overflow-hidden">
      {/* Session header */}
      <button
        onClick={() => setExpanded(v => !v)}
        className="w-full p-4 flex items-start justify-between gap-3 hover:bg-brand-tint/30 transition-colors text-left"
      >
        <div className="flex items-start gap-3 flex-1 min-w-0">
          <div className={`text-2xl font-fredoka font-bold flex-shrink-0 ${scoreColor(pct)}`}>{pct}%</div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-fredoka font-semibold text-sm text-ink">Tafeltest ×</span>
              <span className="text-xs font-bold text-ink-soft bg-brand-tint px-2 py-0.5 rounded-lg">
                Tafels {session.tables_selected.join(', ')}
              </span>
              {session.table_second_factor && (
                <span className="text-xs font-bold bg-sky-50 text-sky-600 border border-sky-200 px-2 py-0.5 rounded-lg">2e factor</span>
              )}
              {session.table_used
                ? <span className="text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-lg">tafel gebruikt</span>
                : <span className="text-xs font-bold bg-green-50 text-green-700 border border-green-200 px-2 py-0.5 rounded-lg">uit het hoofd</span>
              }
            </div>
            <div className="mt-1.5">
              <ScoreBar pct={pct} />
            </div>
            <div className="flex items-center gap-3 mt-1.5 text-xs font-semibold text-ink-soft flex-wrap">
              <span className="flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5 text-green-500" />{session.correct_count} goed</span>
              <span className="flex items-center gap-1"><XCircle className="w-3.5 h-3.5 text-red-400" />{session.mistake_count} fout</span>
              <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{formatDuration(session.duration_seconds)}</span>
              {session.avg_seconds_per_answer != null && (
                <span className="flex items-center gap-1"><Timer className="w-3.5 h-3.5" />{session.avg_seconds_per_answer}s/antw.</span>
              )}
              <span>{formatDate(session.created_at)} {formatTime(session.created_at)}</span>
            </div>
          </div>
        </div>
        {expanded ? <ChevronUp className="w-4 h-4 text-ink-soft flex-shrink-0 mt-1" /> : <ChevronDown className="w-4 h-4 text-ink-soft flex-shrink-0 mt-1" />}
      </button>

      {/* Expanded analysis */}
      {expanded && questions.length > 0 && (
        <div className="border-t border-line px-4 pb-4 space-y-4 pt-4">

          {/* Per-table breakdown */}
          {session.tables_selected.length > 1 && (
            <div>
              <p className="text-xs font-bold text-ink-soft uppercase tracking-wide mb-2">Nauwkeurigheid per tafel</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {session.tables_selected.sort((a, b) => a - b).map(t => {
                  const st = tableStats[t];
                  if (!st) return null;
                  const p = scorePct(st.correct, st.total);
                  return (
                    <div key={t} className="bg-brand-tint/40 rounded-xl px-3 py-2">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-fredoka font-bold text-sm text-ink">Tafel {t}</span>
                        <span className={`text-xs font-bold ${scoreColor(p)}`}>{p}%</span>
                      </div>
                      <ScoreBar pct={p} />
                      <p className="text-[11px] font-semibold text-ink-soft mt-1">{st.correct}/{st.total} goed</p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Timing insight */}
          {avgMs > 0 && (
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-brand-tint/40 rounded-xl p-3 text-center">
                <div className="text-base font-fredoka font-bold text-ink">{(avgMs / 1000).toFixed(1)}s</div>
                <div className="text-[10px] font-semibold text-ink-soft mt-0.5">gem. per som</div>
              </div>
              <div className="bg-brand-tint/40 rounded-xl p-3 text-center">
                <div className="text-base font-fredoka font-bold text-ink">{(slowMs / 1000).toFixed(1)}s</div>
                <div className="text-[10px] font-semibold text-ink-soft mt-0.5">langzaamste</div>
              </div>
              <div className="bg-brand-tint/40 rounded-xl p-3 text-center">
                <div className="text-base font-fredoka font-bold text-ink">{wrongQuestions.length}</div>
                <div className="text-[10px] font-semibold text-ink-soft mt-0.5">fout beantwoord</div>
              </div>
            </div>
          )}

          {/* Heatmaps */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-bold text-ink-soft uppercase tracking-wide mb-2">Goed / Fout</p>
              <TafeltestHeatmap questions={questions} mode="correctness" />
            </div>
            <div>
              <p className="text-xs font-bold text-ink-soft uppercase tracking-wide mb-2">Snelheid</p>
              <TafeltestHeatmap questions={questions} mode="speed" />
            </div>
          </div>

          {/* Wrong questions highlight */}
          {wrongQuestions.length > 0 && (
            <div>
              <p className="text-xs font-bold text-ink-soft uppercase tracking-wide mb-2">Foute antwoorden</p>
              <div className="flex flex-wrap gap-2">
                {wrongQuestions.map((q, i) => (
                  <div key={i} className="bg-wrong-bg border border-wrong-line rounded-xl px-3 py-2 text-center min-w-[72px]">
                    <div className="font-fredoka font-bold text-sm text-ink">{q.row} × {q.col}</div>
                    <div className="text-[11px] font-semibold text-ink-soft">
                      {q.typed != null ? <><span className="text-wrong-line">{q.typed}</span> i.p.v. {q.answer}</> : `= ${q.answer}`}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* All questions grid */}
          <div>
            <p className="text-xs font-bold text-ink-soft uppercase tracking-wide mb-2">Alle vragen</p>
            <div className="flex flex-wrap gap-1.5">
              {questions.map((q, i) => {
                const bgClass = q.correct === true ? 'bg-ok-bg border-ok-line' : q.correct === false ? 'bg-wrong-bg border-wrong-line' : 'bg-brand-tint border-brand-soft';
                const ms = q.elapsedMs != null ? (q.elapsedMs / 1000).toFixed(1) : null;
                return (
                  <div key={i} title={`${q.row}×${q.col}=${q.answer}${ms ? ` (${ms}s)` : ''}`}
                    className={`rounded-lg border px-2 py-1 text-center ${bgClass}`}>
                    <div className="font-fredoka font-semibold text-xs text-ink leading-tight">{q.row}×{q.col}</div>
                    {ms && <div className="text-[9px] font-bold text-ink-soft">{ms}s</div>}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function DeeltestSessionCard({ session }: { session: TafeltestSession }) {
  const [expanded, setExpanded] = useState(false);
  const pct = scorePct(session.correct_count, session.total_questions);
  const questions: TafeltestQuestion[] = session.questions_json ?? [];

  const tableStats: Record<number, { correct: number; total: number }> = {};
  for (const q of questions) {
    for (const t of session.tables_selected) {
      if (q.row === t || q.col === t) {
        if (!tableStats[t]) tableStats[t] = { correct: 0, total: 0 };
        tableStats[t].total++;
        if (q.correct) tableStats[t].correct++;
      }
    }
  }

  const wrongQuestions = questions.filter(q => q.correct === false);
  const slowMs = Math.max(...questions.map(q => q.elapsedMs ?? 0));
  const avgMs = questions.length > 0
    ? questions.reduce((s, q) => s + (q.elapsedMs ?? 0), 0) / questions.length
    : 0;

  return (
    <div className="bg-white border border-line rounded-2xl overflow-hidden">
      <button
        onClick={() => setExpanded(v => !v)}
        className="w-full p-4 flex items-start justify-between gap-3 hover:bg-brand-tint/30 transition-colors text-left"
      >
        <div className="flex items-start gap-3 flex-1 min-w-0">
          <div className={`text-2xl font-fredoka font-bold flex-shrink-0 ${scoreColor(pct)}`}>{pct}%</div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-fredoka font-semibold text-sm text-ink">Tafeltest :</span>
              <span className="text-xs font-bold text-ink-soft bg-brand-tint px-2 py-0.5 rounded-lg">
                Tafels {session.tables_selected.join(', ')}
              </span>
              {session.table_second_factor && (
                <span className="text-xs font-bold bg-sky-50 text-sky-600 border border-sky-200 px-2 py-0.5 rounded-lg">alleen als deler</span>
              )}
              {session.table_used
                ? <span className="text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-lg">tafel gebruikt</span>
                : <span className="text-xs font-bold bg-green-50 text-green-700 border border-green-200 px-2 py-0.5 rounded-lg">uit het hoofd</span>
              }
            </div>
            <div className="mt-1.5"><ScoreBar pct={pct} /></div>
            <div className="flex items-center gap-3 mt-1.5 text-xs font-semibold text-ink-soft flex-wrap">
              <span className="flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5 text-green-500" />{session.correct_count} goed</span>
              <span className="flex items-center gap-1"><XCircle className="w-3.5 h-3.5 text-red-400" />{session.mistake_count} fout</span>
              <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{formatDuration(session.duration_seconds)}</span>
              {session.avg_seconds_per_answer != null && (
                <span className="flex items-center gap-1"><Timer className="w-3.5 h-3.5" />{session.avg_seconds_per_answer}s/antw.</span>
              )}
              <span>{formatDate(session.created_at)} {formatTime(session.created_at)}</span>
            </div>
          </div>
        </div>
        {expanded ? <ChevronUp className="w-4 h-4 text-ink-soft flex-shrink-0 mt-1" /> : <ChevronDown className="w-4 h-4 text-ink-soft flex-shrink-0 mt-1" />}
      </button>

      {expanded && questions.length > 0 && (
        <div className="border-t border-line px-4 pb-4 space-y-4 pt-4">
          {session.tables_selected.length > 1 && (
            <div>
              <p className="text-xs font-bold text-ink-soft uppercase tracking-wide mb-2">Nauwkeurigheid per tafel</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {session.tables_selected.sort((a, b) => a - b).map(t => {
                  const st = tableStats[t];
                  if (!st) return null;
                  const p = scorePct(st.correct, st.total);
                  return (
                    <div key={t} className="bg-brand-tint/40 rounded-xl px-3 py-2">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-fredoka font-bold text-sm text-ink">Tafel {t}</span>
                        <span className={`text-xs font-bold ${scoreColor(p)}`}>{p}%</span>
                      </div>
                      <ScoreBar pct={p} />
                      <p className="text-[11px] font-semibold text-ink-soft mt-1">{st.correct}/{st.total} goed</p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {avgMs > 0 && (
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-brand-tint/40 rounded-xl p-3 text-center">
                <div className="text-base font-fredoka font-bold text-ink">{(avgMs / 1000).toFixed(1)}s</div>
                <div className="text-[10px] font-semibold text-ink-soft mt-0.5">gem. per som</div>
              </div>
              <div className="bg-brand-tint/40 rounded-xl p-3 text-center">
                <div className="text-base font-fredoka font-bold text-ink">{(slowMs / 1000).toFixed(1)}s</div>
                <div className="text-[10px] font-semibold text-ink-soft mt-0.5">langzaamste</div>
              </div>
              <div className="bg-brand-tint/40 rounded-xl p-3 text-center">
                <div className="text-base font-fredoka font-bold text-ink">{wrongQuestions.length}</div>
                <div className="text-[10px] font-semibold text-ink-soft mt-0.5">fout beantwoord</div>
              </div>
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-bold text-ink-soft uppercase tracking-wide mb-2">Goed / Fout</p>
              <TafeltestHeatmap questions={questions} mode="correctness" operator=":" />
            </div>
            <div>
              <p className="text-xs font-bold text-ink-soft uppercase tracking-wide mb-2">Snelheid</p>
              <TafeltestHeatmap questions={questions} mode="speed" operator=":" />
            </div>
          </div>

          {wrongQuestions.length > 0 && (
            <div>
              <p className="text-xs font-bold text-ink-soft uppercase tracking-wide mb-2">Foute antwoorden</p>
              <div className="flex flex-wrap gap-2">
                {wrongQuestions.map((q, i) => (
                  <div key={i} className="bg-wrong-bg border border-wrong-line rounded-xl px-3 py-2 text-center min-w-[80px]">
                    <div className="font-fredoka font-bold text-sm text-ink">{q.row * q.col} : {q.col}</div>
                    <div className="text-[11px] font-semibold text-ink-soft">
                      {q.typed != null ? <><span className="text-wrong-line">{q.typed}</span> i.p.v. {q.row}</> : `= ${q.row}`}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <p className="text-xs font-bold text-ink-soft uppercase tracking-wide mb-2">Alle vragen</p>
            <div className="flex flex-wrap gap-1.5">
              {questions.map((q, i) => {
                const bgClass = q.correct === true ? 'bg-ok-bg border-ok-line' : q.correct === false ? 'bg-wrong-bg border-wrong-line' : 'bg-brand-tint border-brand-soft';
                const ms = q.elapsedMs != null ? (q.elapsedMs / 1000).toFixed(1) : null;
                return (
                  <div key={i} title={`${q.row * q.col}:${q.col}=${q.row}${ms ? ` (${ms}s)` : ''}`}
                    className={`rounded-lg border px-2 py-1 text-center ${bgClass}`}>
                    <div className="font-fredoka font-semibold text-xs text-ink leading-tight">{q.row * q.col}:{q.col}</div>
                    {ms && <div className="text-[9px] font-bold text-ink-soft">{ms}s</div>}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

type TestSubTab = 'vermenigvuldigen' | 'delen';

function TestdataTab({ studentId }: { studentId: string }) {
  const { t } = useI18n();
  const [tafeltestSessions, setTafeltestSessions] = useState<TafeltestSession[]>([]);
  const [deeltestSessions, setDeeltestSessions] = useState<TafeltestSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [subTab, setSubTab] = useState<TestSubTab>('vermenigvuldigen');

  useEffect(() => {
    setLoading(true);
    Promise.all([
      supabase.from('tafeltest_sessions').select('*').eq('student_id', studentId).order('created_at', { ascending: false }).limit(100),
      supabase.from('deeltest_sessions').select('*').eq('student_id', studentId).order('created_at', { ascending: false }).limit(100),
    ]).then(([{ data: td }, { data: dd }]) => {
      setTafeltestSessions((td as TafeltestSession[]) ?? []);
      setDeeltestSessions((dd as TafeltestSession[]) ?? []);
      setLoading(false);
    });
  }, [studentId]);

  if (loading) return <Spinner />;

  const sessions = subTab === 'vermenigvuldigen' ? tafeltestSessions : deeltestSessions;
  const operator: '×' | ':' = subTab === 'vermenigvuldigen' ? '×' : ':';
  const isEmpty = sessions.length === 0;

  const totalTests = sessions.length;
  const avgScore = totalTests > 0 ? Math.round(
    sessions.reduce((s, r) => s + scorePct(r.correct_count, r.total_questions), 0) / totalTests
  ) : 0;
  const timedSessions = sessions.filter(s => s.avg_seconds_per_answer != null);
  const avgTime = timedSessions.length > 0
    ? timedSessions.reduce((s, r) => s + (r.avg_seconds_per_answer ?? 0), 0) / timedSessions.length
    : NaN;

  const allQuestions = sessions.flatMap(s => s.questions_json ?? []);
  const wrongCounts: Record<string, { sum: string; wrong: number; total: number }> = {};
  for (const q of allQuestions) {
    const key = operator === ':' ? `${q.row * q.col}:${q.col}` : `${q.row}×${q.col}`;
    if (!wrongCounts[key]) wrongCounts[key] = { sum: key, wrong: 0, total: 0 };
    wrongCounts[key].total++;
    if (!q.correct) wrongCounts[key].wrong++;
  }
  const hardestSums = Object.values(wrongCounts)
    .filter(v => v.total >= 2)
    .sort((a, b) => (b.wrong / b.total) - (a.wrong / a.total))
    .slice(0, 6);

  return (
    <div className="space-y-4 mt-2">
      {/* Sub-tab switcher */}
      <div className="bg-white border border-line rounded-2xl p-1 flex gap-1 shadow-sm">
        <button
          onClick={() => setSubTab('vermenigvuldigen')}
          className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold transition-all ${
            subTab === 'vermenigvuldigen' ? 'bg-brand text-white shadow-sm' : 'text-ink-soft hover:text-ink hover:bg-brand-tint'
          }`}
        >
          {t('history.multiply')}
          {tafeltestSessions.length > 0 && (
            <span className={`inline-flex items-center justify-center min-w-[18px] h-4.5 px-1 rounded-full text-[10px] font-bold ${subTab === 'vermenigvuldigen' ? 'bg-white/25 text-white' : 'bg-brand-tint text-brand-dark border border-brand-soft'}`}>
              {tafeltestSessions.length}
            </span>
          )}
        </button>
        <button
          onClick={() => setSubTab('delen')}
          className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold transition-all ${
            subTab === 'delen' ? 'bg-brand text-white shadow-sm' : 'text-ink-soft hover:text-ink hover:bg-brand-tint'
          }`}
        >
          {t('history.divide')}
          {deeltestSessions.length > 0 && (
            <span className={`inline-flex items-center justify-center min-w-[18px] h-4.5 px-1 rounded-full text-[10px] font-bold ${subTab === 'delen' ? 'bg-white/25 text-white' : 'bg-brand-tint text-brand-dark border border-brand-soft'}`}>
              {deeltestSessions.length}
            </span>
          )}
        </button>
      </div>

      {isEmpty ? (
        <EmptyState label={`Nog geen ${subTab === 'vermenigvuldigen' ? 'tafeltest ×' : 'tafeltest :'} sessies opgeslagen`} />
      ) : (
        <>
          {/* Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {[
              { val: totalTests, lbl: `${operator === '×' ? 'tafeltests ×' : 'tafeltests :'}` },
              { val: `${avgScore}%`, lbl: 'gem. score' },
              { val: !isNaN(avgTime) ? `${avgTime.toFixed(1)}s` : '—', lbl: 'gem. per som' },
            ].map(({ val, lbl }) => (
              <div key={lbl} className="bg-white border border-line rounded-2xl p-4 text-center">
                <div className="text-2xl font-fredoka font-bold text-ink">{val}</div>
                <div className="text-xs font-semibold text-ink-soft mt-0.5">{lbl}</div>
              </div>
            ))}
          </div>

          {/* Hardest sums */}
          {hardestSums.length > 0 && (
            <div className="bg-white border border-line rounded-2xl p-4">
              <p className="text-xs font-bold text-ink-soft uppercase tracking-wide mb-3">Moeilijkste sommen (over alle testen)</p>
              <div className="flex flex-wrap gap-2">
                {hardestSums.map(h => {
                  const p = scorePct(h.total - h.wrong, h.total);
                  return (
                    <div key={h.sum} className={`rounded-xl px-3 py-2 text-center border ${p < 50 ? 'bg-wrong-bg border-wrong-line' : 'bg-amber-50 border-amber-200'}`}>
                      <div className="font-fredoka font-bold text-sm text-ink">{h.sum}</div>
                      <div className={`text-[11px] font-bold ${scoreColor(p)}`}>{p}%</div>
                      <div className="text-[10px] text-ink-soft">{h.total - h.wrong}/{h.total}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Session list */}
          <div className="space-y-2">
            <p className="text-xs font-bold text-ink-soft uppercase tracking-wide px-1">
              {operator === '×' ? 'Tafeltests ×' : 'Tafeltests :'}
            </p>
            {sessions.map(s => (
              subTab === 'vermenigvuldigen'
                ? <TafeltestSessionCard key={s.id} session={s} />
                : <DeeltestSessionCard key={s.id} session={s} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ─── Main History page ────────────────────────────────────────────────────────

type Tab = 'oefenen' | 'testdata';

export default function History() {
  const { activeStudent, activeSchool } = useStudent();
  const { t } = useI18n();
  const [tab, setTab] = useState<Tab>('oefenen');
  const [testCount, setTestCount] = useState<number | null>(null);

  useEffect(() => {
    if (!activeStudent) return;
    Promise.all([
      supabase.from('tafeltest_sessions').select('id', { count: 'exact', head: true }).eq('student_id', activeStudent.id),
      supabase.from('deeltest_sessions').select('id', { count: 'exact', head: true }).eq('student_id', activeStudent.id),
    ]).then(([{ count: tc }, { count: dc }]) => setTestCount((tc ?? 0) + (dc ?? 0)));
  }, [activeStudent?.id]);

  if (!activeStudent || !activeSchool) return null;

  return (
    <div className="min-h-screen bg-cream pb-14">
      <div className="max-w-[680px] mx-auto px-4">
        {/* Header */}
        <div className="pt-6 pb-4">
          <Link
            to="/oefenen"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-brand transition-colors mb-4"
          >
            <ChevronLeft className="w-4 h-4" />
            {t('history.backToPractice')}
          </Link>
          <div className="flex items-center gap-3">
            <StudentAvatar student={activeStudent} size="lg" />
            <div>
              <h1 className="font-fredoka font-bold text-2xl text-ink leading-tight">
                {activeStudent.first_name} {activeStudent.last_name}
              </h1>
              <p className="text-sm font-semibold text-ink-soft">{activeSchool.name}</p>
            </div>
          </div>
        </div>

        {/* Tab bar */}
        <div className="bg-white border border-line rounded-2xl p-1 flex gap-1 mb-4 shadow-sm">
          <button
            onClick={() => setTab('oefenen')}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
              tab === 'oefenen'
                ? 'bg-brand-dark text-white shadow-sm'
                : 'text-ink-soft hover:text-ink hover:bg-brand-tint'
            }`}
          >
            <Grid3X3 className="w-4 h-4 flex-shrink-0" />
            {t('history.sessions')}
          </button>
          <button
            onClick={() => setTab('testdata')}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
              tab === 'testdata'
                ? 'bg-brand-dark text-white shadow-sm'
                : 'text-ink-soft hover:text-ink hover:bg-brand-tint'
            }`}
          >
            <ClipboardList className="w-4 h-4 flex-shrink-0" />
            {t('history.testData')}
            {testCount !== null && testCount > 0 && (
              <span className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold leading-none transition-colors ${
                tab === 'testdata'
                  ? 'bg-white/25 text-white'
                  : 'bg-brand-tint text-brand-dark border border-brand-soft'
              }`}>
                {testCount}
              </span>
            )}
          </button>
        </div>

        {tab === 'oefenen'
          ? <OefenTab studentId={activeStudent.id} />
          : <TestdataTab studentId={activeStudent.id} />
        }
      </div>
    </div>
  );
}
