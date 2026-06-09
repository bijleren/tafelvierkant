import { useState } from 'react';
import { School, useStudent } from '../contexts/StudentContext';
import { useAuth } from '../contexts/AuthContext';
import { School as SchoolIcon, LogOut, Search } from 'lucide-react';

function SchoolCard({ school, onSelect }: { school: School; onSelect: () => void }) {
  return (
    <button
      onClick={onSelect}
      className="w-full flex items-center gap-4 p-4 bg-white border-2 border-line rounded-2xl hover:border-brand hover:shadow-md transition-all duration-150 active:scale-[0.98] text-left"
    >
      <div className="w-11 h-11 rounded-xl bg-brand-tint border border-brand-soft flex items-center justify-center flex-shrink-0">
        <SchoolIcon className="w-5 h-5 text-brand" />
      </div>
      <span className="font-fredoka font-bold text-base text-ink leading-tight">{school.name}</span>
    </button>
  );
}

export default function SchoolPicker() {
  const { schools, loadingSchools, setActiveSchool } = useStudent();
  const { signOut, user } = useAuth();
  const [query, setQuery] = useState('');

  const filtered = schools.filter(s =>
    s.name.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-cream flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center space-y-1">
          <h1 className="font-fredoka font-bold text-3xl text-ink">Kies een school</h1>
          <p className="text-ink-soft font-semibold text-base">Selecteer de school waarvoor je wilt oefenen.</p>
          {user?.email && (
            <p className="text-ink-soft text-sm font-semibold pt-0.5">{user.email}</p>
          )}
        </div>

        {loadingSchools ? (
          <div className="flex justify-center py-10">
            <div className="w-8 h-8 border-4 border-brand border-t-transparent rounded-full animate-spin" />
          </div>
        ) : schools.length === 0 ? (
          <div className="bg-white border border-line rounded-2xl p-8 text-center space-y-2">
            <p className="font-fredoka font-bold text-lg text-ink">Geen scholen gevonden</p>
            <p className="text-ink-soft text-sm font-semibold">
              Je bent nog niet gekoppeld aan een school. Vraag een schoolbeheerder om je toe te voegen.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-soft pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Zoek een school…"
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-line bg-white text-ink font-semibold text-sm placeholder:text-ink-soft/50 focus:outline-none focus:ring-2 focus:ring-brand-soft"
              />
            </div>

            {filtered.length === 0 ? (
              <p className="text-center text-sm font-semibold text-ink-soft py-4">Geen resultaten voor &ldquo;{query}&rdquo;</p>
            ) : (
              <div className="space-y-2.5">
                {filtered.map(s => (
                  <SchoolCard key={s.id} school={s} onSelect={() => setActiveSchool(s)} />
                ))}
              </div>
            )}
          </div>
        )}

        <div className="flex justify-center">
          <button
            onClick={signOut}
            className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-ink-soft hover:text-ink border border-line bg-white rounded-xl hover:bg-brand-tint transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Uitloggen
          </button>
        </div>
      </div>
    </div>
  );
}
