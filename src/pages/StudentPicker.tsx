import { useState } from 'react';
import { ChevronLeft, Search } from 'lucide-react';
import { Student, useStudent } from '../contexts/StudentContext';

const FALLBACK_COLOR = '#946B29';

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

function StudentCard({ student, onSelect }: { student: Student; onSelect: () => void }) {
  return (
    <button
      onClick={onSelect}
      className="flex flex-col items-center gap-3 p-5 bg-white border-2 border-line rounded-2xl hover:border-brand hover:shadow-md transition-all duration-150 active:scale-[0.97]"
    >
      <StudentAvatar student={student} />
      <span className="font-fredoka font-bold text-base text-ink leading-tight text-center line-clamp-2">
        {student.first_name} {student.last_name}
      </span>
    </button>
  );
}

export default function StudentPicker() {
  const { students, loadingStudents, setActiveStudent, activeSchool, setActiveSchool } = useStudent();
  const [query, setQuery] = useState('');

  const filtered = students.filter(s =>
    `${s.first_name} ${s.last_name}`.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-cream flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg space-y-8">
        <div className="space-y-1">
          <button
            onClick={() => setActiveSchool(null)}
            className="flex items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-brand transition-colors mb-3"
          >
            <ChevronLeft className="w-4 h-4" />
            {activeSchool?.name ?? 'School'}
          </button>
          <h1 className="font-fredoka font-bold text-3xl text-ink">Wie gaat er oefenen?</h1>
          <p className="text-ink-soft font-semibold text-base">Kies een leerling om te starten.</p>
        </div>

        {loadingStudents ? (
          <div className="flex justify-center py-10">
            <div className="w-8 h-8 border-4 border-brand border-t-transparent rounded-full animate-spin" />
          </div>
        ) : students.length === 0 ? (
          <div className="bg-white border border-line rounded-2xl p-8 text-center space-y-2">
            <p className="font-fredoka font-bold text-lg text-ink">Geen leerlingen gevonden</p>
            <p className="text-ink-soft text-sm font-semibold">
              Er zijn geen actieve leerlingen in deze school.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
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

            {filtered.length === 0 ? (
              <p className="text-center text-sm font-semibold text-ink-soft py-4">Geen resultaten voor &ldquo;{query}&rdquo;</p>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                {filtered.map(s => (
                  <StudentCard key={s.id} student={s} onSelect={() => setActiveStudent(s)} />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
