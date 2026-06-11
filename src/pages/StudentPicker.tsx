import { useState, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, Search, UserPlus, X, AlertCircle, Pencil, ScanLine } from 'lucide-react';
import { Student, useStudent } from '../contexts/StudentContext';
import { supabase } from '../lib/supabase';
import QrScannerOverlay from '../components/app/QrScannerOverlay';

const FALLBACK_COLOR = '#946B29';

const STUDENT_COLORS = [
  '#3B82F6', '#10B981', '#F59E0B', '#EF4444',
  '#8B5CF6', '#EC4899', '#14B8A6', '#F97316',
];

function initials(s: Student) {
  return `${s.first_name[0] ?? ''}${s.last_name[0] ?? ''}`.toUpperCase();
}

export function StudentAvatar({ student, size = 'lg' }: { student: Student; size?: 'sm' | 'lg' }) {
  const color = student.color || FALLBACK_COLOR;
  const cls = size === 'lg'
    ? 'w-16 h-16 rounded-2xl text-2xl'
    : 'w-8 h-8 rounded-lg text-sm';

  if (student.profile_picture_url) {
    return (
      <img
        src={student.profile_picture_url}
        alt={student.first_name}
        className={`${size === 'lg' ? 'w-16 h-16 rounded-2xl' : 'w-8 h-8 rounded-lg'} object-cover flex-shrink-0`}
      />
    );
  }

  return (
    <div
      className={`${cls} flex items-center justify-center text-white font-fredoka font-bold select-none shadow-sm flex-shrink-0`}
      style={{ backgroundColor: color }}
    >
      {initials(student)}
    </div>
  );
}

function StudentCard({ student, onSelect, onEdit }: { student: Student; onSelect: () => void; onEdit: () => void }) {
  return (
    <div className="relative group">
      <button
        onClick={onSelect}
        className="w-full flex flex-col items-center gap-3 p-5 bg-white border-2 border-line rounded-2xl hover:border-brand hover:shadow-md transition-all duration-150 active:scale-[0.97]"
      >
        <StudentAvatar student={student} />
        <span className="font-fredoka font-bold text-base text-ink leading-tight text-center line-clamp-2">
          {student.first_name} {student.last_name}
        </span>
      </button>
      <button
        onClick={e => { e.stopPropagation(); onEdit(); }}
        className="absolute top-1.5 right-1.5 p-1.5 rounded-lg bg-white/80 hover:bg-brand-tint text-ink-soft hover:text-brand border border-line opacity-0 group-hover:opacity-100 transition-all shadow-sm"
        title="Bewerken"
      >
        <Pencil className="w-3 h-3" />
      </button>
    </div>
  );
}

// ─── Add student form ─────────────────────────────────────────────────────────

function AddStudentForm({ onAdded, onCancel }: { onAdded: () => void; onCancel: () => void }) {
  const { activeSchool } = useStudent();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [selectedColor, setSelectedColor] = useState(STUDENT_COLORS[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!firstName.trim() || !activeSchool) return;
    setLoading(true);
    setError('');

    const { error: insertErr } = await supabase.from('students').insert({
      school_id: activeSchool.id,
      first_name: firstName.trim(),
      last_name: lastName.trim(),
      color: selectedColor,
    });

    if (insertErr) {
      setError('Leerling toevoegen mislukt. Probeer opnieuw.');
      setLoading(false);
      return;
    }

    setLoading(false);
    onAdded();
  }

  // Live preview avatar
  const previewStudent: Student = {
    id: 'preview',
    first_name: firstName || 'V',
    last_name: lastName || 'N',
    color: selectedColor,
    profile_picture_url: null,
  };

  return (
    <div className="bg-white border border-line rounded-2xl p-5 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-fredoka font-bold text-base text-ink">Leerling toevoegen</h3>
        <button onClick={onCancel} className="p-1.5 rounded-lg text-ink-soft hover:text-ink hover:bg-brand-tint transition-colors">
          <X className="w-4 h-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Preview */}
        <div className="flex items-center gap-3 p-3 bg-brand-tint/40 rounded-xl border border-brand-soft/40">
          <StudentAvatar student={previewStudent} size="lg" />
          <div>
            <p className="font-fredoka font-bold text-base text-ink leading-tight">
              {firstName || 'Voornaam'} {lastName || 'Achternaam'}
            </p>
            <p className="text-xs font-semibold text-ink-soft mt-0.5">Voorbeeld</p>
          </div>
        </div>

        {/* Name fields */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-ink-soft uppercase tracking-wide mb-1.5">
              Voornaam <span className="text-wrong-line">*</span>
            </label>
            <input
              type="text"
              value={firstName}
              onChange={e => setFirstName(e.target.value)}
              placeholder="Voornaam"
              required
              autoFocus
              className="w-full px-3 py-2.5 rounded-xl border border-line bg-white text-ink font-semibold text-sm placeholder:text-ink-soft/40 focus:outline-none focus:ring-2 focus:ring-brand-soft"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-ink-soft uppercase tracking-wide mb-1.5">
              Achternaam
            </label>
            <input
              type="text"
              value={lastName}
              onChange={e => setLastName(e.target.value)}
              placeholder="Achternaam"
              className="w-full px-3 py-2.5 rounded-xl border border-line bg-white text-ink font-semibold text-sm placeholder:text-ink-soft/40 focus:outline-none focus:ring-2 focus:ring-brand-soft"
            />
          </div>
        </div>

        {/* Color picker */}
        <div>
          <label className="block text-xs font-bold text-ink-soft uppercase tracking-wide mb-2">Kleur</label>
          <div className="flex gap-2 flex-wrap">
            {STUDENT_COLORS.map(c => (
              <button
                key={c}
                type="button"
                onClick={() => setSelectedColor(c)}
                className={`w-8 h-8 rounded-xl transition-all ${selectedColor === c ? 'ring-2 ring-offset-2 ring-brand scale-110' : 'hover:scale-110'}`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 text-sm font-semibold text-wrong-line bg-wrong-bg border border-wrong-line rounded-xl px-3 py-2.5">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            {error}
          </div>
        )}

        <div className="flex gap-2 pt-1">
          <button
            type="submit"
            disabled={loading || !firstName.trim()}
            className="flex-1 py-2.5 bg-brand hover:bg-brand-dark disabled:opacity-50 text-white font-fredoka font-semibold text-sm rounded-xl transition-colors flex items-center justify-center gap-1.5"
          >
            {loading
              ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              : <><UserPlus className="w-4 h-4" /> Toevoegen</>
            }
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2.5 bg-white hover:bg-brand-tint text-ink-soft font-fredoka font-semibold text-sm rounded-xl border border-line transition-colors"
          >
            Annuleer
          </button>
        </div>
      </form>
    </div>
  );
}

// ─── Main picker ──────────────────────────────────────────────────────────────

export default function StudentPicker() {
  const { students, loadingStudents, setActiveStudent, activeSchool, setActiveSchool, refreshStudents } = useStudent();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [showScanner, setShowScanner] = useState(false);

  const filtered = students.filter(s =>
    `${s.first_name} ${s.last_name}`.toLowerCase().includes(query.toLowerCase())
  );

  function handleAdded() {
    setShowAddForm(false);
    refreshStudents();
  }

  return (
    <div className="min-h-screen bg-cream flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg space-y-6">
        <div className="space-y-1">
          <button
            onClick={() => setActiveSchool(null)}
            className="flex items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-brand transition-colors mb-3"
          >
            <ChevronLeft className="w-4 h-4" />
            {activeSchool?.name ?? 'Terug'}
          </button>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="font-fredoka font-bold text-3xl text-ink">Wie gaat er oefenen?</h1>
              <p className="text-ink-soft font-semibold text-base">Kies een leerling om te starten.</p>
            </div>
            {!showAddForm && (
              <div className="flex gap-2 flex-shrink-0 mt-1">
                <button
                  onClick={() => setShowScanner(true)}
                  className="flex items-center gap-1.5 px-3 py-2.5 bg-white hover:bg-brand-tint border border-line hover:border-brand-soft text-ink-soft hover:text-brand font-fredoka font-semibold text-sm rounded-xl transition-colors shadow-sm"
                  title="Scan QR-kaart"
                >
                  <ScanLine className="w-4 h-4" />
                  <span className="hidden sm:inline">Scan kaart</span>
                </button>
                <button
                  onClick={() => setShowAddForm(true)}
                  className="flex items-center gap-1.5 px-3 py-2.5 bg-brand hover:bg-brand-dark text-white font-fredoka font-semibold text-sm rounded-xl transition-colors shadow-sm"
                >
                  <UserPlus className="w-4 h-4" />
                  <span className="hidden sm:inline">Leerling toevoegen</span>
                  <span className="sm:hidden">Nieuw</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {loadingStudents ? (
          <div className="flex justify-center py-10">
            <div className="w-8 h-8 border-4 border-brand border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <div className="space-y-4">
            {/* Add student form */}
            {showAddForm && (
              <AddStudentForm
                onAdded={handleAdded}
                onCancel={() => setShowAddForm(false)}
              />
            )}

            {/* Empty state */}
            {students.length === 0 && !showAddForm && (
              <div className="bg-white border border-line rounded-2xl p-8 text-center space-y-3">
                <p className="font-fredoka font-bold text-lg text-ink">Nog geen leerlingen</p>
                <p className="text-ink-soft text-sm font-semibold">
                  Voeg de eerste leerling toe of scan een QR-kaart.
                </p>
                <div className="flex justify-center gap-2 flex-wrap mt-1">
                  <button
                    onClick={() => setShowScanner(true)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-white hover:bg-brand-tint border border-line hover:border-brand-soft text-ink-soft hover:text-brand font-fredoka font-semibold text-sm rounded-xl transition-colors shadow-sm"
                  >
                    <ScanLine className="w-4 h-4" />
                    Scan kaart
                  </button>
                  <button
                    onClick={() => setShowAddForm(true)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-brand hover:bg-brand-dark text-white font-fredoka font-semibold text-sm rounded-xl transition-colors shadow-sm"
                  >
                    <UserPlus className="w-4 h-4" />
                    Leerling toevoegen
                  </button>
                </div>
              </div>
            )}

            {/* Student list */}
            {students.length > 0 && (
              <>
                {students.length > 6 && (
                  <div className="relative">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-soft pointer-events-none" />
                    <input
                      type="text"
                      value={query}
                      onChange={e => setQuery(e.target.value)}
                      placeholder="Zoek een leerling…"
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-line bg-white text-ink font-semibold text-sm placeholder:text-ink-soft/50 focus:outline-none focus:ring-2 focus:ring-brand-soft"
                    />
                  </div>
                )}

                {filtered.length === 0 ? (
                  <p className="text-center text-sm font-semibold text-ink-soft py-4">
                    Geen resultaten voor &ldquo;{query}&rdquo;
                  </p>
                ) : (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                    {filtered.map(s => (
                      <StudentCard
                        key={s.id}
                        student={s}
                        onSelect={() => setActiveStudent(s)}
                        onEdit={() => navigate(`/edit-student/${s.id}`)}
                      />
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {showScanner && (
        <QrScannerOverlay onClose={() => setShowScanner(false)} />
      )}
    </div>
  );
}
