import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { X, ScanLine, Camera } from 'lucide-react';
import { useStudent } from '../../contexts/StudentContext';

interface Props {
  onClose: () => void;
  onFound?: () => void;
}

export default function QrScannerOverlay({ onClose, onFound }: Props) {
  const { loginWithHash } = useStudent();
  const [cameraError, setCameraError] = useState('');
  const [scannerStarted, setScannerStarted] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const startingRef = useRef(false);
  // Ref mirrors processing state so the scanner callback (closed over at start)
  // always sees the current value — avoids the stale-closure double-scan bug.
  const processingRef = useRef(false);
  const scannerId = useRef(`qr-${Math.random().toString(36).slice(2)}`);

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
        { fps: 10, qrbox: { width: 240, height: 240 } },
        (decodedText) => {
          // Use ref (not state) to avoid stale closure — processing state seen
          // by this callback would always be the value at scanner-start time.
          if (processingRef.current || !scannerRef.current) return;
          console.group('[QR scan fired]');
          console.log('raw text  :', decodedText);
          console.log('has ?h=   :', decodedText.includes('?h='));
          // Use split + decodeURIComponent — NOT URLSearchParams.get() which
          // converts '+' to space, corrupting ~1/3 of base64 access_hashes.
          let hash: string | null = null;
          try {
            if (decodedText.includes('?h=')) {
              let raw = decodedText.split('?h=')[1];
              if (raw.includes('&')) raw = raw.split('&')[0];
              hash = decodeURIComponent(raw);
              console.log('raw param :', raw);
              console.log('decoded   :', hash);
              console.log('length    :', hash.length);
            } else {
              console.warn('No ?h= param — QR code format not recognised');
            }
          } catch (e) {
            console.error('Hash extraction error:', e);
          }
          console.groupEnd();
          if (!hash) return;
          handleHash(hash);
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

  async function handleHash(hash: string) {
    console.log('[QR] handleHash → calling loginWithHash');
    processingRef.current = true;
    setProcessing(true);
    setErrorMsg('');
    await stopScanner();
    const result = await loginWithHash(hash);
    console.log('[QR] loginWithHash result:', result);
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

        {/* Scanner viewport or camera error */}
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
