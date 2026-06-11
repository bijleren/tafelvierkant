import { useEffect, useState, FormEvent } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ChevronLeft, Save, Copy, Check, AlertCircle,
  School as SchoolIcon, Home, Building2, Users, UserX,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useStudent } from '../contexts/StudentContext';
import type { OrganizationType } from '../contexts/StudentContext';

// ─── Types ────────────────────────────────────────────────────────────────────

interface FullSchool {
  id: string;
  name: string;
  organization_type: OrganizationType | null;
  school_code: string | null;
  city: string | null;
  postal_code: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  principal_name: string | null;
  owner_user_id: string | null;
}

interface Member {
  id: string;
  user_id: string;
  role: string;
  first_name: string | null;
  last_name: string | null;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const TYPE_OPTIONS: OrganizationType[] = ['school', 'family', 'organisation'];

const TYPE_META: Record<OrganizationType, { label: string; icon: React.ReactNode; colors: string }> = {
  school:       { label: 'School',       icon: <SchoolIcon className="w-4 h-4" />,  colors: 'bg-brand-tint border-brand-soft text-brand' },
  family:       { label: 'Familie',      icon: <Home className="w-4 h-4" />,         colors: 'bg-rose-50 border-rose-200 text-rose-500' },
  organisation: { label: 'Organisatie',  icon: <Building2 className="w-4 h-4" />,   colors: 'bg-sky-50 border-sky-200 text-sky-600' },
};

function FieldLabel({ children, required }: { children: React.ReactNode; required?: boolean }) {
  return (
    <label className="block text-xs font-bold text-ink-soft uppercase tracking-wide mb-1.5">
      {children} {required && <span className="text-wrong-line">*</span>}
    </label>
  );
}

function TextInput({ value, onChange, placeholder, type = 'text' }: {
  value: string; onChange: (v: string) => void; placeholder?: string; type?: string;
}) {
  return (
    <input
      type={type}
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full px-3 py-2.5 rounded-xl border border-line bg-white text-ink font-semibold text-sm placeholder:text-ink-soft/40 focus:outline-none focus:ring-2 focus:ring-brand-soft"
    />
  );
}

function initials(m: Member) {
  return `${m.first_name?.[0] ?? ''}${m.last_name?.[0] ?? ''}`.toUpperCase() || '?';
}

function roleLabel(role: string) {
  if (role === 'admin') return 'Beheerder';
  if (role === 'teacher') return 'Leerkracht';
  return 'Lid';
}

function roleBg(role: string) {
  if (role === 'admin') return 'bg-brand-tint text-brand';
  if (role === 'teacher') return 'bg-blue-50 text-blue-600';
  return 'bg-gray-100 text-gray-500';
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function EditSchool() {
  const { schoolId } = useParams<{ schoolId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { refreshSchools, activeSchool } = useStudent();

  const [school, setSchool] = useState<FullSchool | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [myRole, setMyRole] = useState<string>('member');
  const [loading, setLoading] = useState(true);

  // form state
  const [name, setName] = useState('');
  const [orgType, setOrgType] = useState<OrganizationType>('school');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [website, setWebsite] = useState('');
  const [principalName, setPrincipalName] = useState('');

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saved, setSaved] = useState(false);

  const [codeCopied, setCodeCopied] = useState(false);
  const [removingMember, setRemovingMember] = useState<string | null>(null);

  const isAdmin = myRole === 'admin' || school?.owner_user_id === user?.id;

  // ── Fetch ──────────────────────────────────────────────────────────────────

  useEffect(() => {
    if (!schoolId || !user) return;

    Promise.all([
      supabase.from('schools').select('*').eq('id', schoolId).single(),
      supabase.from('user_schools')
        .select('id, user_id, role, profiles(first_name, last_name)')
        .eq('school_id', schoolId)
        .eq('is_active', true),
    ]).then(([schoolRes, membersRes]) => {
      if (schoolRes.error || !schoolRes.data) { navigate(-1); return; }

      const s = schoolRes.data as FullSchool;
      setSchool(s);
      setName(s.name ?? '');
      setOrgType((s.organization_type as OrganizationType) ?? 'school');
      setCity(s.city ?? '');
      setPostalCode(s.postal_code ?? '');
      setAddress(s.address ?? '');
      setPhone(s.phone ?? '');
      setEmail(s.email ?? '');
      setWebsite(s.website ?? '');
      setPrincipalName(s.principal_name ?? '');

      const rawMembers: Member[] = (membersRes.data ?? []).map((row: {
        id: string; user_id: string; role: string;
        profiles: { first_name: string | null; last_name: string | null } | null;
      }) => ({
        id: row.id,
        user_id: row.user_id,
        role: row.role ?? 'member',
        first_name: row.profiles?.first_name ?? null,
        last_name: row.profiles?.last_name ?? null,
      }));
      setMembers(rawMembers);

      const me = rawMembers.find(m => m.user_id === user.id);
      setMyRole(me?.role ?? 'member');

      setLoading(false);
    });
  }, [schoolId, user, navigate]);

  // ── Save ───────────────────────────────────────────────────────────────────

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!schoolId || !name.trim()) return;
    setSaving(true);
    setSaveError('');
    setSaved(false);

    const { error } = await supabase
      .from('schools')
      .update({
        name: name.trim(),
        organization_type: orgType,
        city: city.trim() || null,
        postal_code: postalCode.trim() || null,
        address: address.trim() || null,
        phone: phone.trim() || null,
        email: email.trim() || null,
        website: website.trim() || null,
        principal_name: principalName.trim() || null,
      })
      .eq('id', schoolId);

    setSaving(false);
    if (error) {
      setSaveError('Opslaan mislukt. Probeer opnieuw.');
    } else {
      setSaved(true);
      refreshSchools();
      setTimeout(() => setSaved(false), 3000);
    }
  }

  // ── Copy code ──────────────────────────────────────────────────────────────

  function copyCode() {
    const code = school?.school_code;
    if (!code) return;
    navigator.clipboard.writeText(code).then(() => {
      setCodeCopied(true);
      setTimeout(() => setCodeCopied(false), 2500);
    });
  }

  // ── Remove member ─────────────────────────────────────────────────────────

  async function removeMember(memberId: string) {
    setRemovingMember(memberId);
    await supabase.from('user_schools').update({ is_active: false }).eq('id', memberId);
    setMembers(prev => prev.filter(m => m.id !== memberId));
    setRemovingMember(null);
  }

  // ─────────────────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="min-h-screen bg-cream flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-brand border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!school) return null;

  const typeActive = orgType;

  return (
    <div className="min-h-screen bg-cream px-4 py-10">
      <div className="max-w-lg mx-auto space-y-6">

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
          <h1 className="font-fredoka font-bold text-2xl text-ink">{school.name}</h1>
          <p className="text-sm font-semibold text-ink-soft mt-0.5">
            {isAdmin ? 'Beheer de gegevens van deze groep.' : 'Groepsinformatie.'}
          </p>
        </div>

        {/* ── Share code ── */}
        <div className="bg-white border border-line rounded-2xl shadow-sm overflow-hidden">
          <div className="px-5 py-3 bg-brand-tint border-b border-brand-soft">
            <p className="text-xs font-bold text-brand uppercase tracking-wide">Uitnodigingscode</p>
            <p className="text-xs font-semibold text-brand/70 mt-0.5">
              Deel deze code met collega's of familieleden om hen uit te nodigen voor deze groep.
            </p>
          </div>
          <div className="px-5 py-4 flex items-center justify-between gap-3">
            {school.school_code ? (
              <>
                <div>
                  <p className="font-fredoka font-bold text-3xl text-ink tracking-widest">{school.school_code}</p>
                  <p className="text-xs font-semibold text-ink-soft mt-0.5">Deel dit met anderen om hen uit te nodigen.</p>
                </div>
                <button
                  onClick={copyCode}
                  className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl font-fredoka font-semibold text-sm transition-all ${
                    codeCopied
                      ? 'bg-ok-bg text-ok-line border border-ok-line/30'
                      : 'bg-brand hover:bg-brand-dark text-white shadow-sm'
                  }`}
                >
                  {codeCopied ? <><Check className="w-4 h-4" /> Gekopieerd</> : <><Copy className="w-4 h-4" /> Kopieer</>}
                </button>
              </>
            ) : (
              <p className="text-sm font-semibold text-ink-soft italic">Geen code beschikbaar.</p>
            )}
          </div>
        </div>

        {/* ── Edit form (admin only) ── */}
        {isAdmin && (
          <form onSubmit={handleSave} className="bg-white border border-line rounded-2xl shadow-sm overflow-hidden">
            <div className="px-5 py-3 bg-brand-tint border-b border-brand-soft">
              <p className="text-xs font-bold text-brand uppercase tracking-wide">Groepgegevens</p>
            </div>
            <div className="px-5 py-5 space-y-4">

              {/* Name */}
              <div>
                <FieldLabel required>Naam</FieldLabel>
                <TextInput value={name} onChange={setName} placeholder="Naam van de groep" />
              </div>

              {/* Type */}
              <div>
                <FieldLabel>Type</FieldLabel>
                <div className="grid grid-cols-3 gap-2">
                  {TYPE_OPTIONS.map(t => {
                    const m = TYPE_META[t];
                    const active = typeActive === t;
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setOrgType(t)}
                        className={`flex flex-col items-center gap-1.5 py-2.5 px-2 rounded-xl border text-center transition-all text-xs font-bold ${
                          active
                            ? `${m.colors} border-current shadow-sm`
                            : 'bg-white border-line text-ink-soft hover:border-brand-soft'
                        }`}
                      >
                        <span className={active ? '' : 'opacity-50'}>{m.icon}</span>
                        {m.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Address fields */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <FieldLabel>Gemeente</FieldLabel>
                  <TextInput value={city} onChange={setCity} placeholder="Gemeente" />
                </div>
                <div>
                  <FieldLabel>Postcode</FieldLabel>
                  <TextInput value={postalCode} onChange={setPostalCode} placeholder="Postcode" />
                </div>
              </div>

              <div>
                <FieldLabel>Adres</FieldLabel>
                <TextInput value={address} onChange={setAddress} placeholder="Straat en nummer" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <FieldLabel>Telefoon</FieldLabel>
                  <TextInput value={phone} onChange={setPhone} placeholder="+32 ..." type="tel" />
                </div>
                <div>
                  <FieldLabel>E-mail</FieldLabel>
                  <TextInput value={email} onChange={setEmail} placeholder="info@..." type="email" />
                </div>
              </div>

              <div>
                <FieldLabel>Website</FieldLabel>
                <TextInput value={website} onChange={setWebsite} placeholder="https://..." type="url" />
              </div>

              <div>
                <FieldLabel>Contactpersoon</FieldLabel>
                <TextInput value={principalName} onChange={setPrincipalName} placeholder="Naam" />
              </div>

              {saveError && (
                <div className="flex items-center gap-2 text-sm font-semibold text-wrong-line bg-wrong-bg border border-wrong-line/30 rounded-xl px-3 py-2.5">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  {saveError}
                </div>
              )}

              {saved && (
                <div className="flex items-center gap-2 text-sm font-semibold text-ok-line bg-ok-bg border border-ok-line/30 rounded-xl px-3 py-2.5">
                  <Check className="w-4 h-4 flex-shrink-0" />
                  Wijzigingen opgeslagen.
                </div>
              )}

              <button
                type="submit"
                disabled={saving || !name.trim()}
                className="w-full py-3 bg-brand hover:bg-brand-dark disabled:opacity-50 text-white font-fredoka font-semibold text-base rounded-xl transition-colors flex items-center justify-center gap-2 shadow-sm"
              >
                {saving
                  ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  : <><Save className="w-4 h-4" /> Opslaan</>
                }
              </button>
            </div>
          </form>
        )}

        {/* ── Members ── */}
        <div className="bg-white border border-line rounded-2xl shadow-sm overflow-hidden">
          <div className="px-5 py-3 bg-brand-tint border-b border-brand-soft flex items-center gap-2">
            <Users className="w-4 h-4 text-brand" />
            <p className="text-xs font-bold text-brand uppercase tracking-wide">
              Leden ({members.length})
            </p>
          </div>
          <div className="divide-y divide-line">
            {members.length === 0 && (
              <p className="px-5 py-4 text-sm font-semibold text-ink-soft">Geen leden gevonden.</p>
            )}
            {members.map(m => {
              const isMe = m.user_id === user?.id;
              const isOwner = m.user_id === school.owner_user_id;
              const canRemove = isAdmin && !isMe && !isOwner;
              return (
                <div key={m.id} className="flex items-center gap-3 px-5 py-3">
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-fredoka font-bold text-sm flex-shrink-0"
                    style={{ backgroundColor: '#946B29' }}
                  >
                    {initials(m)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-fredoka font-semibold text-sm text-ink leading-tight truncate">
                      {[m.first_name, m.last_name].filter(Boolean).join(' ') || 'Onbekend'}
                      {isMe && <span className="ml-1.5 text-[10px] font-bold text-brand bg-brand-tint px-1.5 py-0.5 rounded-full">jij</span>}
                    </p>
                  </div>
                  <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full flex-shrink-0 ${roleBg(m.role)}`}>
                    {roleLabel(m.role)}
                  </span>
                  {canRemove && (
                    <button
                      onClick={() => removeMember(m.id)}
                      disabled={removingMember === m.id}
                      className="p-1.5 rounded-lg text-ink-soft hover:text-wrong-line hover:bg-wrong-bg transition-colors flex-shrink-0"
                      title="Verwijder uit groep"
                    >
                      {removingMember === m.id
                        ? <span className="w-3.5 h-3.5 border-2 border-wrong-line/30 border-t-wrong-line rounded-full animate-spin block" />
                        : <UserX className="w-3.5 h-3.5" />
                      }
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

      </div>
    </div>
  );
}
