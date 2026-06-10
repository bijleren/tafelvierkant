import { useEffect, useState, FormEvent } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ChevronLeft, Save, Trash2, AlertCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useStudent } from '../contexts/StudentContext';
import { StudentAvatar } from './StudentPicker';
import type { Student } from '../contexts/StudentContext';

const STUDENT_COLORS = [
  '#3B82F6', '#10B981', '#F59E0B', '#EF4444',
  '#8B5CF6', '#EC4899', '#14B8A6', '#F97316',
  '#946B29',
];

function FieldLabel({ children, required }: { children: React.ReactNode; required?: boolean }) {
  return (
    <label className="block text-xs font-bold text-ink-soft uppercase tracking-wide mb-1.5">
      {children} {required && <span className="text-wrong-line">*</span>}
    </label>
  );
}

function Input({ value, onChange, placeholder, required, autoFocus }: {
  value: string; onChange: (v: string) => void; placeholder?: string;
  required?: boolean; autoFocus?: boolean;
}) {
  return (
    <input
      type="text"
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      required={required}
      autoFocus={autoFocus}
      className="w-full px-3 py-2.5 rounded-xl border border-line bg-white text-ink font-semibold text-sm placeholder:text-ink-soft/40 focus:outline-none focus:ring-2 focus:ring-brand-soft"
    />
  );
}

export default function EditStudent() {
  const { studentId } = useParams<{ studentId: string }>();
  const navigate = useNavigate();
  const { refreshStudents, activeStudent, setActiveStudent } = useStudent();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [color, setColor] = useState(STUDENT_COLORS[0]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!studentId) return;
    supabase
      .from('students')
      .select('id, first_name, last_name, color, profile_picture_url')
      .eq('id', studentId)
      .single()
      .then(({ data, error: err }) => {
        if (err || !data) { navigate(-1); return; }
        setFirstName(data.first_name ?? '');
        setLastName(data.last_name ?? '');
        setColor(data.color ?? STUDENT_COLORS[0]);
        setLoading(false);
      });
  }, [studentId, navigate]);

  const preview: Student = {
    id: studentId ?? 'preview',
    first_name: firstName || 'V',
    last_name: lastName || 'N',
    color,
    profile_picture_url: null,
  };

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!studentId || !firstName.trim()) return;
    setSaving(true);
    setError('');

    const { error: err } = await supabase
      .from('students')
      .update({ first_name: firstName.trim(), last_name: lastName.trim(), color })
      .eq('id', studentId);

    if (err) {
      setError('Opslaan mislukt. Probeer opnieuw.');
      setSaving(false);
      return;
    }

    // If this was the active student, update context
    if (activeStudent?.id === studentId) {
      setActiveStudent({ ...activeStudent, first_name: firstName.trim(), last_name: lastName.trim(), color });
    }

    refreshStudents();
    navigate(-1);
  }

  async function handleDelete() {
    if (!studentId) return;
    setDeleting(true);

    const { error: err } = await supabase
      .from('students')
      .update({ is_active: false })
      .eq('id', studentId);

    if (err) {
      setError('Verwijderen mislukt. Probeer opnieuw.');
      setDeleting(false);
      setConfirmDelete(false);
      return;
    }

    // If this was the active student, clear it
    if (activeStudent?.id === studentId) setActiveStudent(null);

    refreshStudents();
    navigate(-1);
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-cream flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-brand border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream px-4 py-10">
      <div className="max-w-sm mx-auto space-y-6">

        {/* Back */}
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-brand transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          Terug
        </button>

        {/* Title */}
        <div>
          <h1 className="font-fredoka font-bold text-2xl text-ink">Leerling bewerken</h1>
          <p className="text-sm font-semibold text-ink-soft mt-0.5">Pas de naam of kleur aan.</p>
        </div>

        <form onSubmit={handleSave} className="space-y-5">
          {/* Preview */}
          <div className="bg-white border border-line rounded-2xl p-4 flex items-center gap-4 shadow-sm">
            <StudentAvatar student={preview} size="lg" />
            <div>
              <p className="font-fredoka font-bold text-lg text-ink leading-tight">
                {firstName || 'Voornaam'} {lastName || 'Achternaam'}
              </p>
              <p className="text-xs font-semibold text-ink-soft mt-0.5">Voorbeeld</p>
            </div>
          </div>

          {/* Fields */}
          <div className="bg-white border border-line rounded-2xl p-5 shadow-sm space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel required>Voornaam</FieldLabel>
                <Input value={firstName} onChange={setFirstName} placeholder="Voornaam" required autoFocus />
              </div>
              <div>
                <FieldLabel>Achternaam</FieldLabel>
                <Input value={lastName} onChange={setLastName} placeholder="Achternaam" />
              </div>
            </div>

            <div>
              <FieldLabel>Kleur</FieldLabel>
              <div className="flex gap-2 flex-wrap">
                {STUDENT_COLORS.map(c => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={`w-8 h-8 rounded-xl transition-all ${color === c ? 'ring-2 ring-offset-2 ring-brand scale-110' : 'hover:scale-110'}`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 text-sm font-semibold text-wrong-line bg-wrong-bg border border-wrong-line/30 rounded-xl px-3 py-2.5">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={saving || !firstName.trim()}
            className="w-full py-3 bg-brand hover:bg-brand-dark disabled:opacity-50 text-white font-fredoka font-semibold text-base rounded-xl transition-colors flex items-center justify-center gap-2 shadow-sm"
          >
            {saving
              ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              : <><Save className="w-4 h-4" /> Opslaan</>
            }
          </button>
        </form>

        {/* Delete section */}
        <div className="bg-white border border-line rounded-2xl p-5 shadow-sm space-y-3">
          <p className="text-xs font-bold text-ink-soft uppercase tracking-wide">Leerling verwijderen</p>
          <p className="text-sm font-semibold text-ink-soft leading-relaxed">
            De leerling wordt verborgen uit de lijst. Oefengeschiedenis blijft bewaard.
          </p>

          {!confirmDelete ? (
            <button
              onClick={() => setConfirmDelete(true)}
              className="flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-wrong-bg border border-line hover:border-wrong-line text-ink-soft hover:text-wrong-line font-fredoka font-semibold text-sm rounded-xl transition-all"
            >
              <Trash2 className="w-4 h-4" />
              Leerling verwijderen
            </button>
          ) : (
            <div className="space-y-2">
              <p className="text-sm font-bold text-wrong-line">Weet je het zeker?</p>
              <div className="flex gap-2">
                <button
                  onClick={handleDelete}
                  disabled={deleting}
                  className="flex items-center gap-1.5 px-4 py-2.5 bg-wrong-line hover:opacity-90 disabled:opacity-50 text-white font-fredoka font-semibold text-sm rounded-xl transition-all"
                >
                  {deleting
                    ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    : 'Ja, verwijderen'
                  }
                </button>
                <button
                  onClick={() => setConfirmDelete(false)}
                  className="px-4 py-2.5 bg-white hover:bg-brand-tint border border-line text-ink-soft font-fredoka font-semibold text-sm rounded-xl transition-colors"
                >
                  Annuleer
                </button>
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
