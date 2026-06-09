import { useState } from 'react';
import { School, OrganizationType, useStudent } from '../contexts/StudentContext';
import { useAuth } from '../contexts/AuthContext';
import { School as SchoolIcon, Home, Building2, Search, LogOut } from 'lucide-react';

const TYPE_META: Record<OrganizationType, { label: string; plural: string; icon: React.ReactNode; colors: string }> = {
  school: {
    label: 'School',
    plural: 'Scholen',
    icon: <SchoolIcon className="w-5 h-5" />,
    colors: 'bg-brand-tint border-brand-soft text-brand',
  },
  family: {
    label: 'Familie',
    plural: 'Families',
    icon: <Home className="w-5 h-5" />,
    colors: 'bg-rose-50 border-rose-200 text-rose-500',
  },
  organisation: {
    label: 'Organisatie',
    plural: 'Organisaties',
    icon: <Building2 className="w-5 h-5" />,
    colors: 'bg-sky-50 border-sky-200 text-sky-600',
  },
};

function getTypeMeta(type: OrganizationType | null) {
  return TYPE_META[type ?? 'school'];
}

function OrgCard({ school, onSelect }: { school: School; onSelect: () => void }) {
  const meta = getTypeMeta(school.organization_type);
  return (
    <button
      onClick={onSelect}
      className="w-full flex items-center gap-4 p-4 bg-white border-2 border-line rounded-2xl hover:border-brand hover:shadow-md transition-all duration-150 active:scale-[0.98] text-left"
    >
      <div className={`w-11 h-11 rounded-xl border flex items-center justify-center flex-shrink-0 ${meta.colors}`}>
        {meta.icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-fredoka font-bold text-base text-ink leading-tight truncate">{school.name}</p>
        <p className="text-xs font-semibold text-ink-soft mt-0.5">{meta.label}</p>
      </div>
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

  // Determine heading based on what types exist
  const types = [...new Set(schools.map(s => s.organization_type ?? 'school'))] as OrganizationType[];
  const hasMultipleTypes = types.length > 1;
  const singleMeta = !hasMultipleTypes && types.length === 1 ? TYPE_META[types[0]] : null;

  // Group filtered results by type for display when multiple types exist
  const grouped = hasMultipleTypes
    ? (['school', 'organisation', 'family'] as OrganizationType[])
        .map(type => ({ type, items: filtered.filter(s => (s.organization_type ?? 'school') === type) }))
        .filter(g => g.items.length > 0)
    : null;

  const heading = singleMeta ? `Kies een ${singleMeta.label.toLowerCase()}` : 'Kies je groep';
  const subheading = singleMeta
    ? `Selecteer de ${singleMeta.label.toLowerCase()} waarvoor je wilt oefenen.`
    : 'Selecteer de school, organisatie of familie waarvoor je wilt oefenen.';

  return (
    <div className="min-h-screen bg-cream flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center space-y-1">
          <h1 className="font-fredoka font-bold text-3xl text-ink">{heading}</h1>
          <p className="text-ink-soft font-semibold text-base">{subheading}</p>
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
            <p className="font-fredoka font-bold text-lg text-ink">Geen groepen gevonden</p>
            <p className="text-ink-soft text-sm font-semibold">
              Je bent nog niet gekoppeld aan een school, organisatie of familie. Vraag een beheerder om je toe te voegen.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {schools.length > 4 && (
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-soft pointer-events-none" />
                <input
                  type="text"
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  placeholder="Zoeken…"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-line bg-white text-ink font-semibold text-sm placeholder:text-ink-soft/50 focus:outline-none focus:ring-2 focus:ring-brand-soft"
                />
              </div>
            )}

            {filtered.length === 0 ? (
              <p className="text-center text-sm font-semibold text-ink-soft py-4">
                Geen resultaten voor &ldquo;{query}&rdquo;
              </p>
            ) : grouped ? (
              <div className="space-y-5">
                {grouped.map(({ type, items }) => (
                  <div key={type}>
                    <p className="text-xs font-bold text-ink-soft uppercase tracking-wide px-1 mb-2">
                      {TYPE_META[type].plural}
                    </p>
                    <div className="space-y-2.5">
                      {items.map(s => (
                        <OrgCard key={s.id} school={s} onSelect={() => setActiveSchool(s)} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-2.5">
                {filtered.map(s => (
                  <OrgCard key={s.id} school={s} onSelect={() => setActiveSchool(s)} />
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
