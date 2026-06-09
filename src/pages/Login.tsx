import { useState, FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogIn, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import LegalLinks from '../components/app/LegalLinks';

export default function Login() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    const { error } = await signIn(email, password);
    setLoading(false);
    if (error) setError('Ongeldig e-mailadres of wachtwoord.');
    else navigate('/');
  }

  return (
    <div className="min-h-screen bg-cream flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <span className="font-fredoka font-bold text-4xl text-brand">bijleren</span>
          <h1 className="mt-3 font-fredoka font-semibold text-2xl text-ink">Welkom terug!</h1>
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
              <label className="block text-sm font-bold text-ink mb-1.5">E-mailadres</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                placeholder="naam@school.be"
                className="w-full px-4 py-3 rounded-xl border border-line text-ink font-semibold placeholder:text-ink-soft/40 focus:outline-none focus:ring-2 focus:ring-brand-soft"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-ink mb-1.5">Wachtwoord</label>
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                  className="w-full px-4 py-3 pr-12 rounded-xl border border-line text-ink font-semibold placeholder:text-ink-soft/40 focus:outline-none focus:ring-2 focus:ring-brand-soft"
                />
                <button type="button" onClick={() => setShowPw(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-soft hover:text-ink">
                  {showPw ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-brand hover:bg-brand-dark disabled:opacity-60 text-white font-fredoka font-semibold text-lg rounded-xl transition-colors flex items-center justify-center gap-2 mt-2"
            >
              {loading
                ? <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                : <><LogIn className="w-5 h-5" /> Inloggen</>
              }
            </button>
          </form>

          <p className="mt-6 text-center text-sm font-semibold text-ink-soft">
            Nog geen account?{' '}
            <Link to="/register" className="text-brand hover:text-brand-dark font-bold">Registreer hier</Link>
          </p>
        </div>

        <div className="mt-5 text-center">
          <Link to="/" className="text-sm font-semibold text-ink-soft hover:text-ink transition-colors">
            ← Verder zonder account
          </Link>
        </div>

        <LegalLinks />
      </div>
    </div>
  );
}
