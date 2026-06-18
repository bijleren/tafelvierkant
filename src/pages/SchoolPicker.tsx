import { useState, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { School, OrganizationType, useStudent } from '../contexts/StudentContext';
import { useAuth } from '../contexts/AuthContext';
import { School as SchoolIcon, Home, Building2, Search, LogOut, Plus, Hash, ChevronDown, ChevronUp, AlertCircle, Settings } from 'lucide-react';
import { supabase } from '../lib/supabase';

// ─── Type metadata ───────────────────────────────────────────────────────────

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

// ─── School card ─────────────────────────────────────────────────────────────

function OrgCard({ school, onSelect, isAdmin, onEdit }: { school: School; onSelect: () => void; isAdmin: boolean; onEdit: () => void }) {
  const meta = getTypeMeta(school.organization_type);
  return (
    <div className="relative group">
      <button
        onClick={onSelect}
        className="w-full flex items-center gap-4 p-4 bg-white border-2 border-line rounded-2xl hover:border-brand hover:shadow-md transition-all duration-150 active:scale-[0.98] text-left"
      >
        <div className={`w-11 h-11 rounded-xl border flex items-center justify-center flex-shrink-0 ${meta.colors}`}>
          {meta.icon}
        </div>
        <div className="flex-1 min-w-0 pr-6">
          <p className="font-fredoka font-bold text-base text-ink leading-tight truncate">{school.name}</p>
          <p className="text-xs font-semibold text-ink-soft mt-0.5">{meta.label}</p>
        </div>
      </button>
      {isAdmin && (
        <button
          onClick={e => { e.stopPropagation(); onEdit(); }}
          className="absolute top-1/2 -translate-y-1/2 right-3 p-1.5 rounded-lg bg-white hover:bg-brand-tint text-ink-soft hover:text-brand border border-line opacity-0 group-hover:opacity-100 transition-all shadow-sm"
          title="Instellingen"
        >
          <Settings className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}

// ─── Create form ─────────────────────────────────────────────────────────────

const TYPE_OPTIONS: OrganizationType[] = ['school', 'family', 'organisation'];

function CreateForm({ onCreated, onCancel }: { onCreated: () => void; onCancel: () => void }) {
  const { user } = useAuth();
  const [orgType, setOrgType] = useState<OrganizationType>('school');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const meta = TYPE_META[orgType];

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim() || !user) return;
    setLoading(true);
    setError('');

    const school_code = Math.random().toString(36).substring(2, 8).toUpperCase();

    // Ensure a profile row exists — required by schools FK (created_by → profiles.id).
    // Covers users registered before the auto-create trigger was added.
    await supabase.from('profiles').upsert({
      id: user.id,
      email: user.email ?? '',
      first_name: '',
      last_name: '',
      newsletter_opt_in: false,
    }, { onConflict: 'id', ignoreDuplicates: true });

    const { data: school, error: schoolErr } = await supabase
      .from('schools')
      .insert({
        name: name.trim(),
        school_code,
        created_by: user.id,
        owner_user_id: user.id,
        organization_type: orgType,
      })
      .select('id')
      .single();

    if (schoolErr || !school) {
      setError('Aanmaken mislukt. Probeer opnieuw.');
      setLoading(false);
      return;
    }

    const { error: linkErr } = await supabase
      .from('user_schools')
      .insert({
        user_id: user.id,
        school_id: school.id,
        role: 'admin',
        status: 'approved',
        is_active: true,
      });

    if (linkErr) {
      setError('Koppeling mislukt. Probeer opnieuw.');
      setLoading(false);
      return;
    }

    setLoading(false);
    onCreated();
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white border border-line rounded-2xl p-5 space-y-4">
      <h3 className="font-fredoka font-bold text-base text-ink">Nieuwe groep aanmaken</h3>

      {/* Type selector */}
      <div>
        <label className="block text-xs font-bold text-ink-soft uppercase tracking-wide mb-2">Type</label>
        <div className="grid grid-cols-3 gap-2">
          {TYPE_OPTIONS.map(t => {
            const m = TYPE_META[t];
            const active = orgType === t;
            return (
              <button
                key={t}
                type="button"
                onClick={() => setOrgType(t)}
                className={`flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl border text-center transition-all ${
                  active
                    ? `${m.colors} border-current shadow-sm`
                    : 'bg-white border-line text-ink-soft hover:border-brand-soft'
                }`}
              >
                <span className={active ? '' : 'opacity-50'}>{m.icon}</span>
                <span className="text-xs font-bold leading-none">{m.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Name */}
      <div>
        <label className="block text-xs font-bold text-ink-soft uppercase tracking-wide mb-1.5">
          Naam van de {meta.label.toLowerCase()}
        </label>
        <input
          type="text"
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder={orgType === 'school' ? 'bv. Basisschool De Eik' : orgType === 'family' ? 'bv. Familie Janssen' : 'bv. Praktijk De Taal'}
          required
          autoFocus
          className="w-full px-4 py-3 rounded-xl border border-line bg-white text-ink font-semibold text-sm placeholder:text-ink-soft/40 focus:outline-none focus:ring-2 focus:ring-brand-soft"
        />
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
          disabled={loading || !name.trim()}
          className="flex-1 py-2.5 bg-brand hover:bg-brand-dark disabled:opacity-50 text-white font-fredoka font-semibold text-sm rounded-xl transition-colors flex items-center justify-center gap-1.5"
        >
          {loading
            ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            : <><Plus className="w-4 h-4" /> Aanmaken</>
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
  );
}

// ─── Join form ────────────────────────────────────────────────────────────────

function JoinForm({ onJoined, onCancel }: { onJoined: () => void; onCancel: () => void }) {
  const { user } = useAuth();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!code.trim() || !user) return;
    setLoading(true);
    setError('');

    const { data: school, error: findErr } = await supabase
      .from('schools')
      .select('*')
      .eq('school_code', code.trim().toUpperCase())
      .maybeSingle();

    if (findErr || !school) {
      setError('Geen groep gevonden met deze code. Controleer de code en probeer opnieuw.');
      setLoading(false);
      return;
    }

    const { data: existing } = await supabase
      .from('user_schools')
      .select('*')
      .eq('user_id', user.id)
      .eq('school_id', school.id)
      .maybeSingle();

    if (existing) {
      if (existing.is_active) {
        setError('Je bent al verbonden met deze groep.');
        setLoading(false);
        return;
      }
      await supabase
        .from('user_schools')
        .update({ is_active: true, status: 'approved' })
        .eq('id', existing.id);
    } else {
      await supabase.from('user_schools').insert({
        user_id: user.id,
        school_id: school.id,
        role: 'teacher',
        status: 'approved',
        is_active: true,
      });
    }

    setLoading(false);
    onJoined();
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white border border-line rounded-2xl p-5 space-y-4">
      <h3 className="font-fredoka font-bold text-base text-ink">Deelnemen via code</h3>
      <p className="text-sm font-semibold text-ink-soft -mt-1">
        Voer de 6-cijferige code in die je van de beheerder hebt ontvangen.
      </p>

      <div>
        <input
          type="text"
          value={code}
          onChange={e => setCode(e.target.value.toUpperCase())}
          placeholder="bv. AB12CD"
          maxLength={6}
          required
          autoFocus
          className="w-full px-4 py-3 rounded-xl border border-line bg-white text-ink font-fredoka font-bold text-xl tracking-widest text-center placeholder:text-ink-soft/40 focus:outline-none focus:ring-2 focus:ring-brand-soft uppercase"
        />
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
          disabled={loading || code.trim().length < 4}
          className="flex-1 py-2.5 bg-brand hover:bg-brand-dark disabled:opacity-50 text-white font-fredoka font-semibold text-sm rounded-xl transition-colors flex items-center justify-center gap-1.5"
        >
          {loading
            ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            : 'Deelnemen'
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
  );
}

// ─── Main picker ──────────────────────────────────────────────────────────────

type Panel = null | 'create' | 'join';

export default function SchoolPicker() {
  const { schools, loadingSchools, setActiveSchool, refreshSchools, schoolRoles } = useStudent();
  const { signOut, user } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [panel, setPanel] = useState<Panel>(null);

  const filtered = schools.filter(s =>
    s.name.toLowerCase().includes(query.toLowerCase())
  );

  const types = [...new Set(schools.map(s => s.organization_type ?? 'school'))] as OrganizationType[];
  const hasMultipleTypes = types.length > 1;
  const singleMeta = !hasMultipleTypes && types.length === 1 ? TYPE_META[types[0]] : null;

  const grouped = hasMultipleTypes
    ? (['school', 'organisation', 'family'] as OrganizationType[])
        .map(type => ({ type, items: filtered.filter(s => (s.organization_type ?? 'school') === type) }))
        .filter(g => g.items.length > 0)
    : null;

  const heading = singleMeta ? `Kies een ${singleMeta.label.toLowerCase()}` : 'Kies je groep';
  const subheading = singleMeta
    ? `Selecteer de ${singleMeta.label.toLowerCase()} waarvoor je wilt oefenen.`
    : 'Selecteer de school, organisatie of familie waarvoor je wilt oefenen.';

  function handleCreatedOrJoined() {
    setPanel(null);
    refreshSchools();
  }

  return (
    <div className="min-h-screen bg-cream flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">

        {/* Header */}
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
        ) : (
          <div className="space-y-3">
            {/* School list */}
            {schools.length > 0 && (
              <>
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
                            <OrgCard key={s.id} school={s} onSelect={() => setActiveSchool(s)}
                              isAdmin={schoolRoles.get(s.id) === 'admin'}
                              onEdit={() => navigate(`/edit-school/${s.id}`)} />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {filtered.map(s => (
                      <OrgCard key={s.id} school={s} onSelect={() => setActiveSchool(s)}
                        isAdmin={schoolRoles.get(s.id) === 'admin'}
                        onEdit={() => navigate(`/edit-school/${s.id}`)} />
                    ))}
                  </div>
                )}
              </>
            )}

            {/* Empty state */}
            {schools.length === 0 && panel === null && (
              <div className="bg-white border border-line rounded-2xl p-6 text-center space-y-2">
                <p className="font-fredoka font-bold text-lg text-ink">Geen groepen gevonden</p>
                <p className="text-ink-soft text-sm font-semibold">
                  Maak een nieuwe school, familie of organisatie aan, of gebruik een uitnodigingscode om je aan te sluiten.
                </p>
              </div>
            )}

            {/* Create / Join action buttons */}
            {panel === null && (
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  onClick={() => setPanel('create')}
                  className="flex items-center justify-center gap-2 py-3 px-4 bg-brand hover:bg-brand-dark text-white font-fredoka font-semibold text-sm rounded-xl transition-all shadow-sm hover:shadow-md"
                >
                  <Plus className="w-4 h-4" />
                  Nieuwe aanmaken
                </button>
                <button
                  onClick={() => setPanel('join')}
                  className="flex items-center justify-center gap-2 py-3 px-4 bg-white hover:bg-brand-tint text-ink font-fredoka font-semibold text-sm rounded-xl border border-line transition-colors"
                >
                  <Hash className="w-4 h-4" />
                  Code invoeren
                </button>
              </div>
            )}

            {/* Inline create form */}
            {panel === 'create' && (
              <CreateForm
                onCreated={handleCreatedOrJoined}
                onCancel={() => setPanel(null)}
              />
            )}

            {/* Inline join form */}
            {panel === 'join' && (
              <JoinForm
                onJoined={handleCreatedOrJoined}
                onCancel={() => setPanel(null)}
              />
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
