import { useState, FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus, Eye, EyeOff, AlertCircle, CheckCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import LegalLinks from '../components/app/LegalLinks';

export default function Register() {
  const { signUp } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (password !== confirm) { setError('De wachtwoorden komen niet overeen.'); return; }
    if (password.length < 6) { setError('Wachtwoord moet minstens 6 tekens bevatten.'); return; }
    setLoading(true);
    const { error } = await signUp(email, password, fullName);
    setLoading(false);
    if (error) {
      setError(error.message.includes('already') ? 'Dit e-mailadres is al in gebruik.' : 'Registratie mislukt. Probeer opnieuw.');
    } else {
      setDone(true);
      setTimeout(() => navigate('/'), 1800);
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
        <div className="text-center mb-8">
          <span className="font-fredoka font-bold text-4xl text-brand">bijleren</span>
          <h1 className="mt-3 font-fredoka font-semibold text-2xl text-ink">Account aanmaken</h1>
        </div>

        <div className="bg-white rounded-2xl border border-line shadow-sm p-8">
          {error && (
            <div className="mb-5 flex items-center gap-2 bg-wrong-bg border border-wrong-line rounded-xl p-3 text-sm font-semibold text-ink">
              <AlertCircle className="w-4 h-4 text-wrong-line flex-shrink-0" />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-bold text-ink mb-1.5">Naam</label>
              <input type="text" value={fullName} onChange={e => setFullName(e.target.value)} required placeholder="Jouw naam"
                className="w-full px-4 py-3 rounded-xl border border-line text-ink font-semibold placeholder:text-ink-soft/40 focus:outline-none focus:ring-2 focus:ring-brand-soft" />
            </div>
            <div>
              <label className="block text-sm font-bold text-ink mb-1.5">E-mailadres</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="naam@school.be"
                className="w-full px-4 py-3 rounded-xl border border-line text-ink font-semibold placeholder:text-ink-soft/40 focus:outline-none focus:ring-2 focus:ring-brand-soft" />
            </div>
            <div>
              <label className="block text-sm font-bold text-ink mb-1.5">Wachtwoord</label>
              <div className="relative">
                <input type={showPw ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} required placeholder="Min. 6 tekens"
                  className="w-full px-4 py-3 pr-12 rounded-xl border border-line text-ink font-semibold placeholder:text-ink-soft/40 focus:outline-none focus:ring-2 focus:ring-brand-soft" />
                <button type="button" onClick={() => setShowPw(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-soft hover:text-ink">
                  {showPw ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>
            <div>
              <label className="block text-sm font-bold text-ink mb-1.5">Bevestig wachtwoord</label>
              <input type={showPw ? 'text' : 'password'} value={confirm} onChange={e => setConfirm(e.target.value)} required placeholder="Herhaal wachtwoord"
                className="w-full px-4 py-3 rounded-xl border border-line text-ink font-semibold placeholder:text-ink-soft/40 focus:outline-none focus:ring-2 focus:ring-brand-soft" />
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

        <div className="mt-5 text-center">
          <Link to="/" className="text-sm font-semibold text-ink-soft hover:text-ink transition-colors">← Verder zonder account</Link>
        </div>

        <LegalLinks />
      </div>
    </div>
  );
}
