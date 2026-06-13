import { useState, FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus, Eye, EyeOff, AlertCircle, CheckCircle, ArrowLeft } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import LegalLinks from '../components/app/LegalLinks';

export default function Register() {
  const { signUp } = useAuth();
  const navigate = useNavigate();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [acceptPrivacy, setAcceptPrivacy] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [newsletter, setNewsletter] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (password !== confirm) { setError('De wachtwoorden komen niet overeen.'); return; }
    if (password.length < 8) { setError('Wachtwoord moet minstens 8 tekens bevatten.'); return; }
    if (!acceptPrivacy || !acceptTerms) {
      setError('Je moet akkoord gaan met het privacybeleid en de algemene voorwaarden.');
      return;
    }
    setLoading(true);
    const fullName = [firstName, lastName].filter(Boolean).join(' ');
    const { error } = await signUp(email, password, fullName, {
      firstName,
      lastName,
      newsletterOptIn: newsletter,
    });
    setLoading(false);
    if (error) {
      const msg = error.message.toLowerCase();
      if (msg.includes('already') || msg.includes('already registered')) {
        setError('Dit e-mailadres is al in gebruik.');
      } else if (msg.includes('disabled') || msg.includes('not allowed')) {
        setError('Registreren is momenteel niet mogelijk. Neem contact op met de beheerder.');
      } else if (msg.includes('password') && (msg.includes('least') || msg.includes('characters'))) {
        setError('Wachtwoord voldoet niet aan de vereisten (minimaal 8 tekens).');
      } else if (msg.includes('password') && msg.includes('pwned')) {
        setError('Dit wachtwoord is bekend uit een datalek. Kies een ander wachtwoord.');
      } else if (msg.includes('invalid') && msg.includes('email')) {
        setError('Ongeldig e-mailadres.');
      } else if (msg.includes('rate')) {
        setError('Te veel pogingen. Wacht even en probeer opnieuw.');
      } else {
        setError(`Registratie mislukt: ${error.message}`);
      }
    } else {
      setDone(true);
      setTimeout(() => navigate('/oefenen'), 1800);
    }
  }

  if (done) {
    return (
      <div className="min-h-screen bg-cream flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl border border-line shadow-sm p-10 text-center max-w-sm w-full">
          <CheckCircle className="w-16 h-16 text-ok-line mx-auto mb-4" />
          <h2 className="font-fredoka font-semibold text-2xl text-ink">Account aangemaakt!</h2>
          <p className="mt-2 text-ink-soft font-semibold text-sm">Je wordt doorgestuurd…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="flex flex-col items-center mb-8 gap-3">
          <a href="https://bijleren.eu" target="_blank" rel="noopener">
            <img src="/bijleren.png" alt="bijleren.eu" className="h-14 w-auto" />
          </a>
          <h1 className="font-fredoka font-semibold text-2xl text-ink">Account aanmaken</h1>
        </div>

        <div className="bg-white rounded-2xl border border-line shadow-sm p-8">
          {error && (
            <div className="mb-5 flex items-center gap-2 bg-wrong-bg border border-wrong-line rounded-xl p-3 text-sm font-semibold text-ink">
              <AlertCircle className="w-4 h-4 text-wrong-line flex-shrink-0" />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-bold text-ink mb-1.5">
                  Voornaam <span className="font-normal text-ink-soft text-xs">(optioneel)</span>
                </label>
                <input type="text" value={firstName} onChange={e => setFirstName(e.target.value)} placeholder="Voornaam"
                  autoComplete="given-name"
                  className="w-full px-4 py-3 rounded-xl border border-line text-ink font-semibold placeholder:text-ink-soft/40 focus:outline-none focus:ring-2 focus:ring-brand-soft" />
              </div>
              <div>
                <label className="block text-sm font-bold text-ink mb-1.5">
                  Achternaam <span className="font-normal text-ink-soft text-xs">(optioneel)</span>
                </label>
                <input type="text" value={lastName} onChange={e => setLastName(e.target.value)} placeholder="Achternaam"
                  autoComplete="family-name"
                  className="w-full px-4 py-3 rounded-xl border border-line text-ink font-semibold placeholder:text-ink-soft/40 focus:outline-none focus:ring-2 focus:ring-brand-soft" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-bold text-ink mb-1.5">E-mailadres</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="naam@school.be"
                autoComplete="email"
                className="w-full px-4 py-3 rounded-xl border border-line text-ink font-semibold placeholder:text-ink-soft/40 focus:outline-none focus:ring-2 focus:ring-brand-soft" />
            </div>
            <div>
              <label className="block text-sm font-bold text-ink mb-1.5">Wachtwoord</label>
              <div className="relative">
                <input type={showPw ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} required placeholder="Min. 8 tekens"
                  autoComplete="new-password"
                  className="w-full px-4 py-3 pr-12 rounded-xl border border-line text-ink font-semibold placeholder:text-ink-soft/40 focus:outline-none focus:ring-2 focus:ring-brand-soft" />
                <button type="button" onClick={() => setShowPw(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-soft hover:text-ink">
                  {showPw ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>
            <div>
              <label className="block text-sm font-bold text-ink mb-1.5">Bevestig wachtwoord</label>
              <input type={showPw ? 'text' : 'password'} value={confirm} onChange={e => setConfirm(e.target.value)} required placeholder="Herhaal wachtwoord"
                autoComplete="new-password"
                className="w-full px-4 py-3 rounded-xl border border-line text-ink font-semibold placeholder:text-ink-soft/40 focus:outline-none focus:ring-2 focus:ring-brand-soft" />
            </div>

            {/* Consent checkboxes */}
            <div className="space-y-3 pt-1">
              <label className="flex items-start gap-3 cursor-pointer">
                <input type="checkbox" checked={acceptPrivacy} onChange={e => setAcceptPrivacy(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-brand flex-shrink-0" />
                <span className="text-sm text-ink leading-snug">
                  Ik heb het{' '}
                  <a href="https://bijleren.eu/privacy" target="_blank" rel="noopener" className="text-brand hover:text-brand-dark font-bold underline">
                    privacybeleid
                  </a>{' '}
                  gelezen en ga ermee akkoord.{' '}
                  <span className="text-wrong-line">*</span>
                </span>
              </label>
              <label className="flex items-start gap-3 cursor-pointer">
                <input type="checkbox" checked={acceptTerms} onChange={e => setAcceptTerms(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-brand flex-shrink-0" />
                <span className="text-sm text-ink leading-snug">
                  Ik ga akkoord met de{' '}
                  <a href="https://bijleren.eu/voorwaarden" target="_blank" rel="noopener" className="text-brand hover:text-brand-dark font-bold underline">
                    algemene voorwaarden
                  </a>.{' '}
                  <span className="text-wrong-line">*</span>
                </span>
              </label>
              <label className="flex items-start gap-3 cursor-pointer">
                <input type="checkbox" checked={newsletter} onChange={e => setNewsletter(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-brand flex-shrink-0" />
                <span className="text-sm text-ink-soft leading-snug">
                  Houd me op de hoogte van nieuwe functies en tips via e-mail (optioneel).
                </span>
              </label>
            </div>

            <button type="submit" disabled={loading}
              className="w-full py-3 bg-brand hover:bg-brand-dark disabled:opacity-60 text-white font-fredoka font-semibold text-lg rounded-xl transition-colors flex items-center justify-center gap-2 mt-2"
            >
              {loading
                ? <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                : <><UserPlus className="w-5 h-5" /> Account aanmaken</>
              }
            </button>
          </form>

          <p className="mt-6 text-center text-sm font-semibold text-ink-soft">
            Al een account?{' '}
            <Link to="/login" className="text-brand hover:text-brand-dark font-bold">Log hier in</Link>
          </p>
        </div>

        <div className="mt-5 flex items-center justify-center gap-6">
          <Link to="/oefenen" className="flex items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-ink transition-colors">
            <ArrowLeft className="w-4 h-4" />
            Terug naar de app
          </Link>
          <span className="text-ink-soft/30">&bull;</span>
          <Link to="/oefenen" className="text-sm font-semibold text-ink-soft hover:text-ink transition-colors">
            Verder zonder account
          </Link>
        </div>

        <LegalLinks />
      </div>
    </div>
  );
}
