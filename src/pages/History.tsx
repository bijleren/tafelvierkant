import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, CheckCircle2, XCircle, Clock, Target, Zap, AlertCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useStudent } from '../contexts/StudentContext';
import { StudentAvatar } from './StudentPicker';

interface Session {
  id: string;
  exercise_type: 'square' | 'quiz';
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

function formatDuration(secs: number) {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

function formatDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString('nl-NL', { day: 'numeric', month: 'short', year: 'numeric' });
}

function formatTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });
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

function MiniSparkline({ sessions }: { sessions: Session[] }) {
  const recent = [...sessions].reverse().slice(-15);
  if (recent.length < 2) return null;
  const max = 100;
  const w = 200;
  const h = 40;
  const pts = recent.map((s, i) => {
    const x = (i / (recent.length - 1)) * w;
    const y = h - (s.completion_pct / max) * h;
    return `${x},${y}`;
  });

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-10" preserveAspectRatio="none">
      <polyline
        points={pts.join(' ')}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        className="text-brand"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {recent.map((s, i) => {
        const x = (i / (recent.length - 1)) * w;
        const y = h - (s.completion_pct / max) * h;
        return <circle key={i} cx={x} cy={y} r="2.5" className="fill-brand" />;
      })}
    </svg>
  );
}

function exerciseLabel(type: 'square' | 'quiz', mode: number | null) {
  if (type === 'quiz') return 'Quiz';
  const modes: Record<number, string> = { 1: 'Modus 1', 2: 'Modus 2', 3: 'Modus 3' };
  return modes[mode ?? 1] ?? 'Vierkant';
}

export default function History() {
  const { activeStudent, activeSchool } = useStudent();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeStudent) return;
    setLoading(true);
    supabase
      .from('exercise_tablesquare_sessions')
      .select('*')
      .eq('student_id', activeStudent.id)
      .order('created_at', { ascending: false })
      .limit(100)
      .then(({ data }) => {
        setSessions((data as Session[]) ?? []);
        setLoading(false);
      });
  }, [activeStudent]);

  if (!activeStudent || !activeSchool) return null;

  // Summary stats
  const totalSessions = sessions.length;
  const totalPracticeTime = sessions.reduce((s, r) => s + r.duration_seconds, 0);
  const avgScore = totalSessions > 0
    ? Math.round(sessions.reduce((s, r) => s + r.completion_pct, 0) / totalSessions)
    : 0;
  const completedCount = sessions.filter(s => s.completed).length;

  return (
    <div className="min-h-screen bg-cream pb-14">
      <div className="max-w-[680px] mx-auto px-4">
        {/* Header */}
        <div className="pt-6 pb-4">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-brand transition-colors mb-4"
          >
            <ChevronLeft className="w-4 h-4" />
            Terug naar oefenen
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

        {loading ? (
          <div className="flex justify-center py-16">
            <div className="w-8 h-8 border-4 border-brand border-t-transparent rounded-full animate-spin" />
          </div>
        ) : totalSessions === 0 ? (
          <div className="bg-white border border-line rounded-2xl p-10 text-center space-y-2 mt-4">
            <AlertCircle className="w-10 h-10 text-ink-soft mx-auto" />
            <p className="font-fredoka font-bold text-lg text-ink">Nog geen sessies opgeslagen</p>
            <p className="text-sm font-semibold text-ink-soft">
              Sessies worden opgeslagen zodra je langer dan 1 minuut oefent.
            </p>
          </div>
        ) : (
          <div className="space-y-4 mt-2">
            {/* Summary cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-white border border-line rounded-2xl p-4 text-center">
                <div className="text-2xl font-fredoka font-bold text-ink">{totalSessions}</div>
                <div className="text-xs font-semibold text-ink-soft mt-0.5">sessies</div>
              </div>
              <div className="bg-white border border-line rounded-2xl p-4 text-center">
                <div className="text-2xl font-fredoka font-bold text-ink">{avgScore}%</div>
                <div className="text-xs font-semibold text-ink-soft mt-0.5">gem. nauwkeurigheid</div>
              </div>
              <div className="bg-white border border-line rounded-2xl p-4 text-center">
                <div className="text-2xl font-fredoka font-bold text-ink">{formatDuration(totalPracticeTime)}</div>
                <div className="text-xs font-semibold text-ink-soft mt-0.5">totale tijd</div>
              </div>
              <div className="bg-white border border-line rounded-2xl p-4 text-center">
                <div className="text-2xl font-fredoka font-bold text-ink">{completedCount}</div>
                <div className="text-xs font-semibold text-ink-soft mt-0.5">afgerond</div>
              </div>
            </div>

            {/* Sparkline trend */}
            {sessions.length >= 3 && (
              <div className="bg-white border border-line rounded-2xl p-4">
                <p className="text-xs font-bold text-ink-soft uppercase tracking-wide mb-3">Score verloop (laatste sessies)</p>
                <MiniSparkline sessions={sessions} />
                <div className="flex justify-between mt-1">
                  <span className="text-[11px] font-semibold text-ink-soft">ouder</span>
                  <span className="text-[11px] font-semibold text-ink-soft">recent</span>
                </div>
              </div>
            )}

            {/* Session list */}
            <div className="space-y-2">
              <p className="text-xs font-bold text-ink-soft uppercase tracking-wide px-1">Sessiehistorie</p>
              {sessions.map(s => (
                <div key={s.id} className="bg-white border border-line rounded-2xl p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-fredoka font-bold text-sm text-ink">
                        {exerciseLabel(s.exercise_type, s.game_mode)}
                      </span>
                      <span className="text-xs font-bold text-ink-soft bg-brand-tint px-2 py-0.5 rounded-lg">
                        Tafels {s.tables_selected.join(', ')}
                      </span>
                      {s.half_table && (
                        <span className="text-xs font-bold text-ink-soft bg-brand-tint px-2 py-0.5 rounded-lg">
                          Half tafel
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      {s.completed
                        ? <CheckCircle2 className="w-4 h-4 text-green-500" />
                        : <XCircle className="w-4 h-4 text-red-400" />
                      }
                      <span className="text-xs font-semibold text-ink-soft">
                        {formatDate(s.created_at)} {formatTime(s.created_at)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs font-semibold text-ink-soft mb-0.5">
                    <span>nauwkeurigheid</span>
                    <span>{s.correct_answers}/{s.correct_answers + s.mistake_count} geprobeerd &middot; {s.total_questions} totaal</span>
                  </div>
                  <ScoreBar pct={s.completion_pct} />

                  <div className="grid grid-cols-4 gap-2">
                    <div className="flex flex-col items-center gap-1 p-2 bg-brand-tint rounded-xl">
                      <Clock className="w-3.5 h-3.5 text-ink-soft" />
                      <span className="text-xs font-bold text-ink">{formatDuration(s.duration_seconds)}</span>
                      <span className="text-[10px] font-semibold text-ink-soft">duur</span>
                    </div>
                    <div className="flex flex-col items-center gap-1 p-2 bg-brand-tint rounded-xl">
                      <Target className="w-3.5 h-3.5 text-ink-soft" />
                      <span className="text-xs font-bold text-ink">{s.correct_answers}/{s.total_questions}</span>
                      <span className="text-[10px] font-semibold text-ink-soft">goed</span>
                    </div>
                    <div className="flex flex-col items-center gap-1 p-2 bg-brand-tint rounded-xl">
                      <XCircle className="w-3.5 h-3.5 text-ink-soft" />
                      <span className="text-xs font-bold text-ink">{s.mistake_count}</span>
                      <span className="text-[10px] font-semibold text-ink-soft">fouten</span>
                    </div>
                    <div className="flex flex-col items-center gap-1 p-2 bg-brand-tint rounded-xl">
                      <Zap className="w-3.5 h-3.5 text-ink-soft" />
                      <span className="text-xs font-bold text-ink">
                        {s.avg_seconds_per_answer != null ? `${s.avg_seconds_per_answer}s` : '—'}
                      </span>
                      <span className="text-[10px] font-semibold text-ink-soft">per antw.</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
