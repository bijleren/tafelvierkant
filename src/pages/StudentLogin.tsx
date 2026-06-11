import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Html5Qrcode } from 'html5-qrcode';
import { ScanLine, KeyRound, ArrowLeft, AlertCircle, Camera, Eye, EyeOff } from 'lucide-react';
import { useStudent } from '../contexts/StudentContext';
import LegalLinks from '../components/app/LegalLinks';

export default function StudentLogin() {
  const { loginWithHash, loginWithCode } = useStudent();
  const navigate = useNavigate();

  // QR scanner
  const [cameraError, setCameraError] = useState('');
  const [scannerStarted, setScannerStarted] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState('');
  // Debug: show every raw decode in the UI so we can see what the camera reads
  const [lastRawScan, setLastRawScan] = useState<string | null>(null);
  const [scanCount, setScanCount] = useState(0);
  const [debugLoginResult, setDebugLoginResult] = useState<string | null>(null);
  const [debugLoading, setDebugLoading] = useState(false);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const startingRef = useRef(false);
  const scanningRef = useRef(false); // mirrors scanning state — avoids stale closure
  const scannerId = useRef(`leerling-qr-${Math.random().toString(36).slice(2)}`);

  // Code form
  const [studentCode, setStudentCode] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [codeError, setCodeError] = useState('');
  const [codeLoading, setCodeLoading] = useState(false);

  useEffect(() => {
    startScanner();
    return () => { stopScanner(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function startScanner() {
    if (scannerRef.current || startingRef.current) return;
    startingRef.current = true;
    setCameraError('');
    try {
      const scanner = new Html5Qrcode(scannerId.current);
      scannerRef.current = scanner;
      await scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 200, height: 200 } },
        (decodedText) => {
          // Always record the raw scan in state so it shows in the UI debug panel
          setLastRawScan(decodedText);
          setScanCount(n => n + 1);
          console.log('[QR decoded]', decodedText);

          if (scanningRef.current || !scannerRef.current) return;

          let hash: string | null = null;
          try {
            if (decodedText.includes('?h=')) {
              let raw = decodedText.split('?h=')[1];
              if (raw.includes('&')) raw = raw.split('&')[0];
              const decoded = decodeURIComponent(raw);
              console.group('[QR hash transform]');
              console.log('1. full URL scanned :', decodedText);
              console.log('2. raw param (?h=…) :', raw);
              console.log('3. after decodeURIComponent:', decoded);
              console.log('4. char codes         :', [...decoded].map(c => `${c}(${c.charCodeAt(0)})`).join(' '));
              console.log('5. contains "+" :', decoded.includes('+'), '| contains "=" :', decoded.includes('='));
              console.groupEnd();
              hash = decoded;
            }
          } catch { /* ignore */ }
          if (!hash) return;
          handleHash(hash);
        },
        () => { /* ignore per-frame decode errors */ },
      );
      setScannerStarted(true);
      startingRef.current = false;
    } catch {
      startingRef.current = false;
      setCameraError('Camera niet beschikbaar. Gebruik je code hieronder.');
    }
  }

  async function stopScanner() {
    const scanner = scannerRef.current;
    if (!scanner) return;
    scannerRef.current = null;
    setScannerStarted(false);
    try {
      if (scanner.isScanning) await scanner.stop();
      scanner.clear();
    } catch { /* ignore DOM cleanup errors */ }
  }

  async function handleHash(hash: string) {
    console.log('[StudentLogin] handleHash → calling loginWithHash');
    scanningRef.current = true;
    setScanning(true);
    setScanError('');
    setDebugLoginResult('⏳ bezig…');
    await stopScanner();
    const result = await loginWithHash(hash);
    console.log('[StudentLogin] loginWithHash result:', result);
    scanningRef.current = false;
    if (result.error) {
      const msg = result.error === 'not_found' ? 'QR-code niet herkend. Probeer opnieuw.' : 'Inloggen mislukt. Probeer opnieuw.';
      setScanError(msg);
      setDebugLoginResult(`❌ fout: ${result.error}`);
      setScanning(false);
      startScanner();
    } else {
      setDebugLoginResult('✅ gelukt! Navigeren naar /app…');
      navigate('/app');
    }
  }

  async function debugManualLogin() {
    if (!lastRawScan || debugLoading) return;
    setDebugLoading(true);
    setDebugLoginResult('⏳ handmatig proberen…');
    let hash: string | null = null;
    try {
      if (lastRawScan.includes('?h=')) {
        let raw = lastRawScan.split('?h=')[1];
        if (raw.includes('&')) raw = raw.split('&')[0];
        hash = decodeURIComponent(raw);
      }
    } catch { /* ignore */ }
    if (!hash) { setDebugLoginResult('❌ geen hash gevonden in scan'); setDebugLoading(false); return; }
    const result = await loginWithHash(hash);
    console.log('[Debug manual login] result:', result);
    setDebugLoading(false);
    if (result.error) {
      setDebugLoginResult(`❌ fout: ${result.error} (hash: ${hash.slice(0, 12)}…)`);
    } else {
      setDebugLoginResult('✅ gelukt! Navigeren…');
      navigate('/app');
    }
  }

  async function handleCodeSubmit(e: React.FormEvent) {
    e.preventDefault();
    setCodeError('');
    setCodeLoading(true);
    const result = await loginWithCode(studentCode, pinCode);
    setCodeLoading(false);
    if (result.error) {
      setCodeError(
        result.error === 'not_found' ? 'Leerlingcode niet gevonden.' :
        result.error === 'wrong_pin'  ? 'Ongeldige pincode.' :
        'Inloggen mislukt. Probeer opnieuw.'
      );
    } else {
      navigate('/app');
    }
  }

  return (
    <div className="min-h-screen bg-cream flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-2xl">

        {/* Header */}
        <div className="flex flex-col items-center mb-8 gap-3">
          <a href="https://bijleren.eu" target="_blank" rel="noopener">
            <img src="/bijleren.png" alt="bijleren.eu" className="h-14 w-auto" />
          </a>
          <div className="text-center">
            <h1 className="font-fredoka font-semibold text-2xl text-ink">Hallo leerling!</h1>
            <p className="text-sm font-semibold text-ink-soft mt-1">
              Scan je QR-kaart of gebruik je leerlingcode om in te loggen
            </p>
          </div>
        </div>

        {/* Two panels */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

          {/* QR scanner panel */}
          <div className="bg-white rounded-2xl border border-line shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 border-b border-line flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-brand-tint flex items-center justify-center">
                <ScanLine className="w-4 h-4 text-brand" />
              </div>
              <div>
                <h2 className="font-fredoka font-bold text-base text-ink leading-none">Scan QR-kaart</h2>
                <p className="text-[11px] font-semibold text-ink-soft">Richt camera op je kaart</p>
              </div>
            </div>

            {cameraError ? (
              <div className="p-8 text-center space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-brand-tint border border-brand-soft flex items-center justify-center mx-auto">
                  <Camera className="w-7 h-7 text-brand" />
                </div>
                <p className="text-sm font-semibold text-ink-soft">{cameraError}</p>
                <button
                  onClick={() => { setCameraError(''); startScanner(); }}
                  className="px-4 py-2 bg-brand hover:bg-brand-dark text-white font-fredoka font-semibold text-sm rounded-xl transition-colors"
                >
                  Opnieuw proberen
                </button>
              </div>
            ) : (
              <>
                <div id={scannerId.current} className="w-full" />
                <div className="px-4 py-3 border-t border-line text-center min-h-[52px] flex items-center justify-center">
                  {scanning ? (
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-brand border-t-transparent rounded-full animate-spin" />
                      <span className="text-sm font-semibold text-ink-soft">Leerling ophalen…</span>
                    </div>
                  ) : (
                    <div className="space-y-0.5 w-full">
                      <p className="text-xs font-semibold text-ink-soft">
                        {scannerStarted ? 'Camera actief — richt op je QR-kaart' : 'Camera opstarten…'}
                      </p>
                      {scanError && <p className="text-xs font-semibold text-red-500">{scanError}</p>}
                    </div>
                  )}
                </div>

                {/* ── DEBUG PANEL (temporary) ── */}
                <div className="mx-3 mb-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-left space-y-1.5">
                  <p className="text-[10px] font-bold text-amber-700 uppercase tracking-wide">Debug — tijdelijk</p>
                  <p className="text-xs font-semibold text-amber-800">
                    Camera: <span className="font-mono">{scannerStarted ? '✅ actief' : cameraError ? '❌ fout' : '⏳ opstarten'}</span>
                  </p>
                  <p className="text-xs font-semibold text-amber-800">
                    QR detecties: <span className="font-mono">{scanCount}</span>
                  </p>
                  {lastRawScan && (
                    <>
                      <p className="text-xs font-semibold text-amber-800">Laatste scan:</p>
                      <p className="font-mono text-[10px] break-all bg-white border border-amber-200 rounded-lg px-2 py-1 text-amber-900 select-all">
                        {lastRawScan}
                      </p>
                      <p className="text-[10px] text-amber-700">
                        Bevat ?h=: <span className="font-mono font-bold">{lastRawScan.includes('?h=') ? '✅ ja' : '❌ nee — verkeerd formaat!'}</span>
                      </p>
                      <button
                        onClick={debugManualLogin}
                        disabled={debugLoading}
                        className="w-full mt-1 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white text-xs font-bold transition-colors"
                      >
                        {debugLoading ? '⏳ bezig…' : '🔑 Handmatig inloggen met laatste scan'}
                      </button>
                    </>
                  )}
                  {debugLoginResult && (
                    <p className="text-xs font-bold text-amber-900 bg-white border border-amber-300 rounded-lg px-2 py-1">
                      Login resultaat: {debugLoginResult}
                    </p>
                  )}
                  {!lastRawScan && scannerStarted && (
                    <p className="text-[10px] text-amber-600 italic">Nog geen QR gedetecteerd</p>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Code login panel */}
          <div className="bg-white rounded-2xl border border-line shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 border-b border-line flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-brand-tint flex items-center justify-center">
                <KeyRound className="w-4 h-4 text-brand" />
              </div>
              <div>
                <h2 className="font-fredoka font-bold text-base text-ink leading-none">Log in met code</h2>
                <p className="text-[11px] font-semibold text-ink-soft">Leerlingcode + pincode</p>
              </div>
            </div>

            <form onSubmit={handleCodeSubmit} className="p-5 space-y-4">
              {codeError && (
                <div className="flex items-center gap-2 bg-wrong-bg border border-wrong-line rounded-xl p-3 text-sm font-semibold text-ink">
                  <AlertCircle className="w-4 h-4 text-wrong-line flex-shrink-0" />
                  {codeError}
                </div>
              )}

              <div>
                <label className="block text-sm font-bold text-ink mb-1.5">Leerlingcode</label>
                <input
                  type="text"
                  value={studentCode}
                  onChange={e => { setStudentCode(e.target.value.toUpperCase()); setCodeError(''); }}
                  required
                  placeholder="ABC12345"
                  maxLength={8}
                  autoComplete="username"
                  spellCheck={false}
                  className="w-full px-4 py-3 rounded-xl border border-line text-ink font-mono font-bold text-xl text-center tracking-widest placeholder:font-mono placeholder:font-normal placeholder:text-base placeholder:text-ink-soft/40 placeholder:tracking-widest focus:outline-none focus:ring-2 focus:ring-brand-soft uppercase"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-ink mb-1.5">Pincode</label>
                <div className="relative">
                  <input
                    type={showPin ? 'text' : 'password'}
                    value={pinCode}
                    onChange={e => { setPinCode(e.target.value); setCodeError(''); }}
                    required
                    placeholder="••••"
                    maxLength={4}
                    autoComplete="current-password"
                    inputMode="numeric"
                    className="w-full px-4 py-3 pr-12 rounded-xl border border-line text-ink font-mono font-bold text-2xl text-center tracking-[0.5em] placeholder:text-ink-soft/40 focus:outline-none focus:ring-2 focus:ring-brand-soft"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPin(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-soft hover:text-ink"
                    tabIndex={-1}
                  >
                    {showPin ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={codeLoading}
                className="w-full py-3 bg-brand hover:bg-brand-dark disabled:opacity-60 text-white font-fredoka font-semibold text-lg rounded-xl transition-colors flex items-center justify-center gap-2"
              >
                {codeLoading
                  ? <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  : <><KeyRound className="w-5 h-5" /> Inloggen</>
                }
              </button>

              <p className="text-xs font-semibold text-ink-soft text-center pt-1">
                Vraag je leerkracht als je je code niet weet
              </p>
            </form>
          </div>
        </div>

        {/* Footer links */}
        <div className="mt-5 flex items-center justify-center gap-6">
          <Link to="/login" className="flex items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-ink transition-colors">
            <ArrowLeft className="w-4 h-4" />
            Leerkracht inloggen
          </Link>
          <span className="text-ink-soft/30">&bull;</span>
          <Link to="/app" className="text-sm font-semibold text-ink-soft hover:text-ink transition-colors">
            Verder zonder account
          </Link>
        </div>

        <LegalLinks />
      </div>
    </div>
  );
}
