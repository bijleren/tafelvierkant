import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { X, ScanLine, Camera, CheckCircle, XCircle } from 'lucide-react';
import { useStudent } from '../../contexts/StudentContext';

const COUNTDOWN_SECONDS = 5;

interface Props {
  onClose: () => void;
  onFound?: () => void;
}

export default function QrScannerOverlay({ onClose, onFound }: Props) {
  const { loginWithHash } = useStudent();
  const loginWithHashRef = useRef(loginWithHash);
  useEffect(() => { loginWithHashRef.current = loginWithHash; }, [loginWithHash]);

  const [cameraError, setCameraError] = useState('');
  const [scannerStarted, setScannerStarted] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Countdown state
  const [pendingHash, setPendingHash] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(COUNTDOWN_SECONDS);

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const startingRef = useRef(false);
  const processingRef = useRef(false);
  const pendingHashRef = useRef<string | null>(null);
  const countdownTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const scannerId = useRef(`qr-${Math.random().toString(36).slice(2)}`);

  useEffect(() => {
    startScanner();
    return () => {
      clearCountdown();
      stopScanner();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function clearCountdown() {
    if (countdownTimerRef.current) {
      clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
  }

  function startCountdown(hash: string) {
    clearCountdown();
    pendingHashRef.current = hash;
    setPendingHash(hash);
    setCountdown(COUNTDOWN_SECONDS);

    let remaining = COUNTDOWN_SECONDS;
    countdownTimerRef.current = setInterval(() => {
      remaining -= 1;
      setCountdown(remaining);
      if (remaining <= 0) {
        clearCountdown();
        doLogin(pendingHashRef.current!);
      }
    }, 1000);
  }

  function cancelCountdown() {
    clearCountdown();
    pendingHashRef.current = null;
    setPendingHash(null);
    setCountdown(COUNTDOWN_SECONDS);
    // Restart scanner so another student can try
    startScanner();
  }

  async function startScanner() {
    if (scannerRef.current || startingRef.current) return;
    startingRef.current = true;
    setCameraError('');
    try {
      const scanner = new Html5Qrcode(scannerId.current);
      scannerRef.current = scanner;
      await scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        (decodedText) => {
          if (processingRef.current || pendingHashRef.current) return;

          let hash: string | null = null;
          try {
            if (decodedText.includes('?h=')) {
              let raw = decodedText.split('?h=')[1];
              if (raw.includes('&')) raw = raw.split('&')[0];
              hash = decodeURIComponent(raw);
            }
          } catch { /* ignore */ }
          if (!hash) return;

          // Stop scanner so we're not in a hot loop while counting down
          stopScanner().then(() => startCountdown(hash!));
        },
        () => { /* ignore per-frame decode errors */ },
      );
      setScannerStarted(true);
      startingRef.current = false;
    } catch {
      startingRef.current = false;
      setCameraError('Camera niet beschikbaar. Vraag je leerkracht om je te wisselen.');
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

  async function doLogin(hash: string) {
    clearCountdown();
    pendingHashRef.current = null;
    setPendingHash(null);
    processingRef.current = true;
    setProcessing(true);
    setErrorMsg('');
    await stopScanner();
    const result = await loginWithHashRef.current(hash);
    processingRef.current = false;
    if (result.error) {
      setErrorMsg(
        result.error === 'not_found'
          ? 'QR-code niet herkend. Probeer opnieuw.'
          : 'Inloggen mislukt. Probeer opnieuw.',
      );
      setProcessing(false);
      startScanner();
    } else {
      onFound?.();
      onClose();
    }
  }

  // Circumference for the SVG circle progress ring
  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const progress = pendingHash ? (countdown / COUNTDOWN_SECONDS) * circumference : 0;

  return (
    <div className="fixed inset-0 z-[200] bg-black/80 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-sm bg-white rounded-2xl overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-line">
          <div className="flex items-center gap-2">
            <ScanLine className="w-4 h-4 text-brand" />
            <span className="font-fredoka font-bold text-base text-ink">Scan je kaart</span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-ink-soft hover:text-ink hover:bg-brand-tint transition-colors"
            aria-label="Sluiten"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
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
        ) : pendingHash ? (
          /* Countdown UI */
          <div className="p-6 flex flex-col items-center gap-5">
            <div className="relative w-16 h-16 flex items-center justify-center">
              <svg className="absolute inset-0 -rotate-90" width="64" height="64">
                <circle
                  cx="32" cy="32" r={radius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="4"
                  className="text-line"
                />
                <circle
                  cx="32" cy="32" r={radius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="4"
                  strokeDasharray={circumference}
                  strokeDashoffset={circumference - progress}
                  strokeLinecap="round"
                  className="text-brand transition-[stroke-dashoffset] duration-700 ease-linear"
                />
              </svg>
              <span className="font-fredoka font-bold text-2xl text-ink leading-none">{countdown}</span>
            </div>

            <div className="text-center">
              <p className="font-fredoka font-bold text-base text-ink">Kaart herkend!</p>
              <p className="text-sm font-semibold text-ink-soft mt-0.5">
                Leerling wordt over {countdown} seconde{countdown !== 1 ? 'n' : ''} ingelogd
              </p>
            </div>

            <div className="flex gap-3 w-full">
              <button
                onClick={cancelCountdown}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border border-line font-fredoka font-semibold text-sm text-ink hover:bg-brand-tint transition-colors"
              >
                <XCircle className="w-4 h-4 text-ink-soft" />
                Annuleren
              </button>
              <button
                onClick={() => doLogin(pendingHash)}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-brand hover:bg-brand-dark font-fredoka font-semibold text-sm text-white transition-colors"
              >
                <CheckCircle className="w-4 h-4" />
                Nu inloggen
              </button>
            </div>
          </div>
        ) : (
          <>
            <div id={scannerId.current} className="w-full" />
            <div className="px-4 py-3 border-t border-line text-center min-h-[52px] flex items-center justify-center">
              {processing ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-brand border-t-transparent rounded-full animate-spin" />
                  <span className="text-sm font-semibold text-ink-soft">Leerling ophalen…</span>
                </div>
              ) : (
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-ink-soft">
                    {scannerStarted ? 'Richt camera op de QR-code van je kaart' : 'Camera opstarten…'}
                  </p>
                  {errorMsg && (
                    <p className="text-xs font-semibold text-red-500">{errorMsg}</p>
                  )}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
