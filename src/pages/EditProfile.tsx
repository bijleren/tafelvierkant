import { useState, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, Save, Lock, User, AlertCircle, CheckCircle2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

function FieldLabel({ children, required }: { children: React.ReactNode; required?: boolean }) {
  return (
    <label className="block text-xs font-bold text-ink-soft uppercase tracking-wide mb-1.5">
      {children} {required && <span className="text-wrong-line">*</span>}
    </label>
  );
}

function Input({
  type = 'text', value, onChange, placeholder, required, autoFocus, readOnly,
}: {
  type?: string; value: string; onChange?: (v: string) => void;
  placeholder?: string; required?: boolean; autoFocus?: boolean; readOnly?: boolean;
}) {
  return (
    <input
      type={type}
      value={value}
      onChange={e => onChange?.(e.target.value)}
      placeholder={placeholder}
      required={required}
      autoFocus={autoFocus}
      readOnly={readOnly}
      className={`w-full px-3 py-2.5 rounded-xl border border-line bg-white text-ink font-semibold text-sm placeholder:text-ink-soft/40 focus:outline-none focus:ring-2 focus:ring-brand-soft transition-colors ${
        readOnly ? 'bg-brand-tint/40 text-ink-soft cursor-default select-none' : ''
      }`}
    />
  );
}

function SectionCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-white border border-line rounded-2xl p-5 shadow-sm space-y-4">
      {children}
    </div>
  );
}

export default function EditProfile() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const initials = (() => {
    const name = user?.user_metadata?.full_name as string | undefined;
    if (name) return name.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase();
    return user?.email?.[0]?.toUpperCase() ?? '?';
  })();

  const [fullName, setFullName] = useState((user?.user_metadata?.full_name as string) ?? '');
  const [nameSaving, setNameSaving] = useState(false);
  const [nameSuccess, setNameSuccess] = useState(false);
  const [nameError, setNameError] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const [pwSuccess, setPwSuccess] = useState(false);
  const [pwError, setPwError] = useState('');

  async function handleSaveName(e: FormEvent) {
    e.preventDefault();
    if (!fullName.trim()) return;
    setNameSaving(true);
    setNameError('');
    setNameSuccess(false);

    const { error } = await supabase.auth.updateUser({
      data: { full_name: fullName.trim() },
    });

    if (error) {
      setNameError('Opslaan mislukt. Probeer opnieuw.');
    } else {
      setNameSuccess(true);
      setTimeout(() => setNameSuccess(false), 3000);
    }
    setNameSaving(false);
  }

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    setPwError('');
    setPwSuccess(false);

    if (newPassword.length < 8) {
      setPwError('Wachtwoord moet minimaal 8 tekens bevatten.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('Wachtwoorden komen niet overeen.');
      return;
    }

    setPwSaving(true);

    const { error: signInErr } = await supabase.auth.signInWithPassword({
      email: user?.email ?? '',
      password: currentPassword,
    });

    if (signInErr) {
      setPwError('Huidig wachtwoord is onjuist.');
      setPwSaving(false);
      return;
    }

    const { error } = await supabase.auth.updateUser({ password: newPassword });

    if (error) {
      setPwError('Wachtwoord wijzigen mislukt. Probeer opnieuw.');
    } else {
      setPwSuccess(true);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => setPwSuccess(false), 4000);
    }
    setPwSaving(false);
  }

  return (
    <div className="min-h-screen bg-cream px-4 py-10">
      <div className="max-w-sm mx-auto space-y-6">

        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-brand transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          Terug
        </button>

        <div>
          <h1 className="font-fredoka font-bold text-2xl text-ink">Profiel bewerken</h1>
          <p className="text-sm font-semibold text-ink-soft mt-0.5">Pas je naam of wachtwoord aan.</p>
        </div>

        {/* Avatar + email */}
        <div className="bg-white border border-line rounded-2xl p-4 flex items-center gap-4 shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-brand flex items-center justify-center text-white font-fredoka font-bold text-xl flex-shrink-0 shadow-sm">
            {initials}
          </div>
          <div className="min-w-0">
            <p className="font-fredoka font-bold text-base text-ink truncate">
              {fullName || user?.email}
            </p>
            <p className="text-xs font-semibold text-ink-soft truncate">{user?.email}</p>
          </div>
        </div>

        {/* Name */}
        <form onSubmit={handleSaveName} className="space-y-4">
          <SectionCard>
            <div className="flex items-center gap-2 mb-1">
              <User className="w-4 h-4 text-brand" />
              <p className="text-xs font-bold text-ink-soft uppercase tracking-wide">Naam</p>
            </div>

            <div>
              <FieldLabel>E-mailadres</FieldLabel>
              <Input value={user?.email ?? ''} readOnly />
              <p className="text-[11px] font-semibold text-ink-soft mt-1">
                E-mailadres kan niet worden gewijzigd.
              </p>
            </div>

            <div>
              <FieldLabel required>Volledige naam</FieldLabel>
              <Input
                value={fullName}
                onChange={setFullName}
                placeholder="Voor- en achternaam"
                required
                autoFocus
              />
            </div>

            {nameError && (
              <div className="flex items-center gap-2 text-sm font-semibold text-wrong-line bg-wrong-bg border border-wrong-line/30 rounded-xl px-3 py-2.5">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                {nameError}
              </div>
            )}
            {nameSuccess && (
              <div className="flex items-center gap-2 text-sm font-semibold text-green-700 bg-green-50 border border-green-200 rounded-xl px-3 py-2.5">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                Naam opgeslagen.
              </div>
            )}

            <button
              type="submit"
              disabled={nameSaving || !fullName.trim()}
              className="w-full py-2.5 bg-brand hover:bg-brand-dark disabled:opacity-50 text-white font-fredoka font-semibold text-sm rounded-xl transition-colors flex items-center justify-center gap-2 shadow-sm"
            >
              {nameSaving
                ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                : <><Save className="w-4 h-4" /> Naam opslaan</>
              }
            </button>
          </SectionCard>
        </form>

        {/* Password */}
        <form onSubmit={handleChangePassword} className="space-y-4">
          <SectionCard>
            <div className="flex items-center gap-2 mb-1">
              <Lock className="w-4 h-4 text-brand" />
              <p className="text-xs font-bold text-ink-soft uppercase tracking-wide">Wachtwoord wijzigen</p>
            </div>

            <div>
              <FieldLabel required>Huidig wachtwoord</FieldLabel>
              <Input
                type="password"
                value={currentPassword}
                onChange={setCurrentPassword}
                placeholder="••••••••"
                required
              />
            </div>

            <div>
              <FieldLabel required>Nieuw wachtwoord</FieldLabel>
              <Input
                type="password"
                value={newPassword}
                onChange={setNewPassword}
                placeholder="Minimaal 8 tekens"
                required
              />
            </div>

            <div>
              <FieldLabel required>Herhaal nieuw wachtwoord</FieldLabel>
              <Input
                type="password"
                value={confirmPassword}
                onChange={setConfirmPassword}
                placeholder="••••••••"
                required
              />
            </div>

            {pwError && (
              <div className="flex items-center gap-2 text-sm font-semibold text-wrong-line bg-wrong-bg border border-wrong-line/30 rounded-xl px-3 py-2.5">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                {pwError}
              </div>
            )}
            {pwSuccess && (
              <div className="flex items-center gap-2 text-sm font-semibold text-green-700 bg-green-50 border border-green-200 rounded-xl px-3 py-2.5">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                Wachtwoord succesvol gewijzigd.
              </div>
            )}

            <button
              type="submit"
              disabled={pwSaving || !currentPassword || !newPassword || !confirmPassword}
              className="w-full py-2.5 bg-brand hover:bg-brand-dark disabled:opacity-50 text-white font-fredoka font-semibold text-sm rounded-xl transition-colors flex items-center justify-center gap-2 shadow-sm"
            >
              {pwSaving
                ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                : <><Lock className="w-4 h-4" /> Wachtwoord wijzigen</>
              }
            </button>
          </SectionCard>
        </form>

      </div>
    </div>
  );
}
