import { useState, FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogIn, Eye, EyeOff, AlertCircle, ArrowLeft, ScanLine } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import LegalLinks from '../components/app/LegalLinks';
import QrScannerOverlay from '../components/app/QrScannerOverlay';

export default function Login() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showScanner, setShowScanner] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    const { error } = await signIn(email, password);
    setLoading(false);
    if (error) setError('Ongeldig e-mailadres of wachtwoord.');
    else navigate('/app');
  }

  return (
    <div className="min-h-screen bg-cream flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md">

        {/* Logo + account context */}
        <div className="flex flex-col items-center mb-8 gap-3">
          <a href="https://bijleren.eu" target="_blank" rel="noopener">
            <img src="/bijleren.png" alt="bijleren.eu" className="h-14 w-auto" />
          </a>
          <div className="text-center">
            <h1 className="font-fredoka font-semibold text-2xl text-ink">Welkom terug!</h1>
            <p className="text-sm font-semibold text-ink-soft mt-1">
              Log in met je{' '}
              <span className="text-brand font-bold">bijleer-account</span>
              {' '}— één account voor alle bijleren-apps.
            </p>
          </div>
        </div>

        {/* Platform badge */}
        <div className="flex items-center justify-center gap-2 mb-6">
          <div className="h-px flex-1 bg-line" />
          <div className="flex items-center gap-2 px-3 py-1 bg-white border border-line rounded-full shadow-sm">
            <span className="text-[10px] font-bold text-ink-soft uppercase tracking-widest">bijleren.eu platform</span>
          </div>
          <div className="h-px flex-1 bg-line" />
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
                autoComplete="email"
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
                  autoComplete="current-password"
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

          <div className="mt-4 pt-4 border-t border-line">
            <p className="text-xs font-bold text-ink-soft uppercase tracking-wide text-center mb-3">Of ben je een leerling?</p>
            <button
              type="button"
              onClick={() => setShowScanner(true)}
              className="w-full py-3 bg-white hover:bg-brand-tint border-2 border-dashed border-brand-soft hover:border-brand text-brand font-fredoka font-semibold text-base rounded-xl transition-all flex items-center justify-center gap-2"
            >
              <ScanLine className="w-5 h-5" />
              Login met QR-kaart
            </button>
          </div>

          <p className="mt-6 text-center text-sm font-semibold text-ink-soft">
            Nog geen account?{' '}
            <Link to="/register" className="text-brand hover:text-brand-dark font-bold">Registreer hier</Link>
          </p>
        </div>

        {/* Other bijleren apps hint */}
        <div className="mt-4 bg-brand-tint/60 border border-brand-soft/50 rounded-xl p-3.5 text-center">
          <p className="text-xs font-semibold text-ink-soft leading-relaxed">
            Je bijleer-account werkt ook op andere bijleren-apps zoals{' '}
            <a href="https://bijleren.eu" target="_blank" rel="noopener" className="text-brand font-bold hover:underline">bijleren.eu</a>.
            Eén account, alle tools.
          </p>
        </div>

        {/* Back + guest links */}
        <div className="mt-5 flex items-center justify-center gap-6">
          <Link to="/app" className="flex items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-ink transition-colors">
            <ArrowLeft className="w-4 h-4" />
            Terug naar de app
          </Link>
          <span className="text-ink-soft/30">&bull;</span>
          <Link to="/app" className="text-sm font-semibold text-ink-soft hover:text-ink transition-colors">
            Verder zonder account
          </Link>
        </div>

        <LegalLinks />
      </div>

      {showScanner && (
        <QrScannerOverlay
          onClose={() => setShowScanner(false)}
          onFound={() => navigate('/app')}
        />
      )}
    </div>
  );
}
