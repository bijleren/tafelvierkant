import {
  useEffect, useState, useRef, useCallback,
  FormEvent, PointerEvent as ReactPointerEvent,
} from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ChevronLeft, Save, Trash2, AlertCircle, Camera, Upload, X, ZoomIn, ZoomOut, Eye, EyeOff, RefreshCw } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useStudent } from '../contexts/StudentContext';
import { StudentAvatar } from './StudentPicker';
import { WebwijzerCard } from '../components/app/WebwijzerCard';
import type { WebwijzerStudent } from '../components/app/WebwijzerCard';
import type { Student } from '../contexts/StudentContext';

const STUDENT_COLORS = [
  '#3B82F6', '#10B981', '#F59E0B', '#EF4444',
  '#8B5CF6', '#EC4899', '#14B8A6', '#F97316',
  '#946B29',
];

const CROP_SIZE = 200; // output JPEG px
const VIEWPORT = 240; // visible circle px in UI

// ─── Small shared atoms ───────────────────────────────────────────────────────

function FieldLabel({ children, required }: { children: React.ReactNode; required?: boolean }) {
  return (
    <label className="block text-xs font-bold text-ink-soft uppercase tracking-wide mb-1.5">
      {children} {required && <span className="text-wrong-line">*</span>}
    </label>
  );
}

function Input({ value, onChange, placeholder, required, autoFocus }: {
  value: string; onChange: (v: string) => void; placeholder?: string;
  required?: boolean; autoFocus?: boolean;
}) {
  return (
    <input
      type="text"
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      required={required}
      autoFocus={autoFocus}
      className="w-full px-3 py-2.5 rounded-xl border border-line bg-white text-ink font-semibold text-sm placeholder:text-ink-soft/40 focus:outline-none focus:ring-2 focus:ring-brand-soft"
    />
  );
}

// ─── Crop modal ───────────────────────────────────────────────────────────────

interface CropModalProps {
  src: string;
  onConfirm: (blob: Blob) => void;
  onCancel: () => void;
}

function CropModal({ src, onConfirm, onCancel }: CropModalProps) {
  // Natural image dimensions
  const [naturalW, setNaturalW] = useState(1);
  const [naturalH, setNaturalH] = useState(1);

  // Current zoom (scale of natural image relative to viewport)
  const [zoom, setZoom] = useState(1);
  // Offset of image center relative to viewport center (in viewport px)
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const imgRef = useRef<HTMLImageElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const lastPos = useRef({ x: 0, y: 0 });

  // When image loads, auto-fit to cover the viewport
  const handleLoad = useCallback(() => {
    const img = imgRef.current;
    if (!img) return;
    setNaturalW(img.naturalWidth);
    setNaturalH(img.naturalHeight);
    const cover = Math.max(VIEWPORT / img.naturalWidth, VIEWPORT / img.naturalHeight);
    setZoom(cover);
    setOffset({ x: 0, y: 0 });
  }, []);

  // Clamp offset so image always covers the circular viewport
  const clampOffset = useCallback((ox: number, oy: number, z: number) => {
    const hw = (naturalW * z) / 2;
    const hh = (naturalH * z) / 2;
    const hv = VIEWPORT / 2;
    const maxX = Math.max(0, hw - hv);
    const maxY = Math.max(0, hh - hv);
    return { x: Math.max(-maxX, Math.min(maxX, ox)), y: Math.max(-maxY, Math.min(maxY, oy)) };
  }, [naturalW, naturalH]);

  // Pointer drag
  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    dragging.current = true;
    lastPos.current = { x: e.clientX, y: e.clientY };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;
    const dx = e.clientX - lastPos.current.x;
    const dy = e.clientY - lastPos.current.y;
    lastPos.current = { x: e.clientX, y: e.clientY };
    setOffset(prev => clampOffset(prev.x + dx, prev.y + dy, zoom));
  };
  const onPointerUp = () => { dragging.current = false; };

  // Scroll to zoom
  const onWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const delta = -e.deltaY * 0.001;
    setZoom(prev => {
      const minZoom = Math.max(VIEWPORT / naturalW, VIEWPORT / naturalH);
      const next = Math.max(minZoom, Math.min(prev + delta * prev, 5));
      setOffset(o => clampOffset(o.x, o.y, next));
      return next;
    });
  };

  const adjustZoom = (factor: number) => {
    setZoom(prev => {
      const minZoom = Math.max(VIEWPORT / naturalW, VIEWPORT / naturalH);
      const next = Math.max(minZoom, Math.min(prev * factor, 5));
      setOffset(o => clampOffset(o.x, o.y, next));
      return next;
    });
  };

  // Render cropped result to canvas and return blob
  const handleConfirm = () => {
    const canvas = document.createElement('canvas');
    canvas.width = CROP_SIZE;
    canvas.height = CROP_SIZE;
    const ctx = canvas.getContext('2d');
    if (!ctx || !imgRef.current) return;

    // Map from viewport space to image space
    const scale = CROP_SIZE / VIEWPORT;
    // Center of crop in natural image px
    const cx = naturalW / 2 - offset.x / zoom;
    const cy = naturalH / 2 - offset.y / zoom;
    const halfCropNatural = (VIEWPORT / 2) / zoom; // half of viewport in natural px

    ctx.drawImage(
      imgRef.current,
      cx - halfCropNatural, cy - halfCropNatural,
      halfCropNatural * 2, halfCropNatural * 2,
      0, 0,
      CROP_SIZE * scale, CROP_SIZE * scale,
    );

    canvas.toBlob(blob => {
      if (blob) onConfirm(blob);
    }, 'image/jpeg', 0.88);
  };

  const imgW = naturalW * zoom;
  const imgH = naturalH * zoom;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm overflow-hidden">

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-line">
          <h2 className="font-fredoka font-bold text-lg text-ink">Profielfoto bijsnijden</h2>
          <button onClick={onCancel} className="p-1.5 rounded-lg hover:bg-brand-tint text-ink-soft hover:text-brand transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-5 space-y-4">
          <p className="text-xs font-semibold text-ink-soft text-center">
            Sleep de foto om bij te snijden. Scroll of gebruik de knoppen om in te zoomen.
          </p>

          {/* Circular viewport */}
          <div className="flex justify-center">
            <div
              className="relative overflow-hidden select-none touch-none cursor-grab active:cursor-grabbing"
              style={{ width: VIEWPORT, height: VIEWPORT, borderRadius: '50%', boxShadow: '0 0 0 3px var(--color-brand-soft, #c4a96e), 0 4px 24px rgba(0,0,0,0.18)' }}
              ref={containerRef}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              onWheel={onWheel}
            >
              <img
                ref={imgRef}
                src={src}
                alt="crop"
                onLoad={handleLoad}
                draggable={false}
                style={{
                  position: 'absolute',
                  width: imgW,
                  height: imgH,
                  left: VIEWPORT / 2 - imgW / 2 + offset.x,
                  top: VIEWPORT / 2 - imgH / 2 + offset.y,
                  pointerEvents: 'none',
                  userSelect: 'none',
                }}
              />
            </div>
          </div>

          {/* Zoom controls */}
          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => adjustZoom(0.85)}
              className="p-2 rounded-xl bg-white border border-line text-ink-soft hover:text-brand hover:border-brand-soft hover:bg-brand-tint transition-colors"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <div className="flex-1 max-w-[120px] h-1.5 bg-line rounded-full relative">
              <div
                className="absolute inset-y-0 left-0 bg-brand rounded-full"
                style={{ width: `${Math.min(100, ((zoom - Math.max(VIEWPORT / naturalW, VIEWPORT / naturalH)) / (5 - Math.max(VIEWPORT / naturalW, VIEWPORT / naturalH))) * 100)}%` }}
              />
            </div>
            <button
              type="button"
              onClick={() => adjustZoom(1.18)}
              className="p-2 rounded-xl bg-white border border-line text-ink-soft hover:text-brand hover:border-brand-soft hover:bg-brand-tint transition-colors"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 py-2.5 bg-white border border-line text-ink-soft font-fredoka font-semibold text-sm rounded-xl hover:bg-brand-tint transition-colors"
            >
              Annuleer
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="flex-1 py-2.5 bg-brand hover:bg-brand-dark text-white font-fredoka font-semibold text-sm rounded-xl transition-colors"
            >
              Bijsnijden &amp; opslaan
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function EditStudent() {
  const { studentId } = useParams<{ studentId: string }>();
  const navigate = useNavigate();
  const { refreshStudents, activeStudent, setActiveStudent, activeSchool } = useStudent();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [color, setColor] = useState(STUDENT_COLORS[0]);
  const [profilePictureUrl, setProfilePictureUrl] = useState<string | null>(null);
  const [symbolUrl, setSymbolUrl] = useState<string | null>(null);

  const [studentCode, setStudentCode] = useState<string | null>(null);
  const [accessHash, setAccessHash] = useState<string | null>(null);
  // PINs are stored hashed: the field only sets a NEW pin (empty = keep).
  const [pinCode, setPinCode] = useState('');
  const [hasPin, setHasPin] = useState(false);
  const [removePin, setRemovePin] = useState(false);
  const [shownPin, setShownPin] = useState<string | null>(null);
  const [showPin, setShowPin] = useState(false);
  const [regenerating, setRegenerating] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Photo upload state
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [cropTarget, setCropTarget] = useState<'profile' | 'symbol'>('profile');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingSymbol, setUploadingSymbol] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [symbolError, setSymbolError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const symbolInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!studentId) return;
    supabase
      .from('students')
      .select('id, first_name, last_name, color, profile_picture_url, symbol_url, student_code, access_hash, has_pin')
      .eq('id', studentId)
      .single()
      .then(({ data, error: err }) => {
        if (err || !data) { navigate(-1); return; }
        setFirstName(data.first_name ?? '');
        setLastName(data.last_name ?? '');
        setColor(data.color ?? STUDENT_COLORS[0]);
        setProfilePictureUrl(data.profile_picture_url ?? null);
        setSymbolUrl(data.symbol_url ?? null);
        setStudentCode(data.student_code ?? null);
        setAccessHash(data.access_hash ?? null);
        setHasPin(!!data.has_pin);
        setLoading(false);
      });
  }, [studentId, navigate]);

  const preview: Student = {
    id: studentId ?? 'preview',
    first_name: firstName || 'V',
    last_name: lastName || 'N',
    color,
    profile_picture_url: profilePictureUrl,
  };

  const webwijzerStudent: WebwijzerStudent = {
    id: studentId ?? 'preview',
    first_name: firstName || 'Voornaam',
    last_name: lastName || 'Achternaam',
    color,
    profile_picture_url: profilePictureUrl,
    student_code: studentCode,
    access_hash: accessHash,
    symbol_url: symbolUrl,
  };

  const openFilePicker = (target: 'profile' | 'symbol') => {
    setCropTarget(target);
    if (target === 'profile') fileInputRef.current?.click();
    else symbolInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, target: 'profile' | 'symbol') => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      if (target === 'profile') setPhotoError('Alleen JPEG, PNG of WebP toegestaan.');
      else setSymbolError('Alleen JPEG, PNG of WebP toegestaan.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      if (target === 'profile') setPhotoError('Bestand is te groot (max 10 MB).');
      else setSymbolError('Bestand is te groot (max 10 MB).');
      return;
    }
    if (target === 'profile') setPhotoError('');
    else setSymbolError('');
    const reader = new FileReader();
    reader.onload = ev => {
      if (ev.target?.result) {
        setCropTarget(target);
        setCropSrc(ev.target.result as string);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleCropConfirm = async (blob: Blob) => {
    if (!studentId || !activeSchool) return;
    setCropSrc(null);

    const ts = Date.now();
    const path = `${activeSchool.id}/${studentId}_${cropTarget}_${ts}.jpg`;

    if (cropTarget === 'profile') {
      setUploadingPhoto(true);
      setPhotoError('');
    } else {
      setUploadingSymbol(true);
      setSymbolError('');
    }

    const { error: storageErr } = await supabase.storage
      .from('student-files')
      .upload(path, blob, { contentType: 'image/jpeg', upsert: true });

    if (storageErr) {
      if (cropTarget === 'profile') { setPhotoError('Uploaden mislukt. Probeer opnieuw.'); setUploadingPhoto(false); }
      else { setSymbolError('Uploaden mislukt. Probeer opnieuw.'); setUploadingSymbol(false); }
      return;
    }

    const { data: urlData } = supabase.storage.from('student-files').getPublicUrl(path);
    const publicUrl = urlData.publicUrl;

    const field = cropTarget === 'profile' ? 'profile_picture_url' : 'symbol_url';
    const { error: patchErr } = await supabase
      .from('students')
      .update({ [field]: publicUrl })
      .eq('id', studentId);

    if (patchErr) {
      if (cropTarget === 'profile') { setPhotoError('Foto opslaan mislukt.'); setUploadingPhoto(false); }
      else { setSymbolError('Icoon opslaan mislukt.'); setUploadingSymbol(false); }
      return;
    }

    if (cropTarget === 'profile') {
      setProfilePictureUrl(publicUrl);
      if (activeStudent?.id === studentId) setActiveStudent({ ...activeStudent, profile_picture_url: publicUrl });
      refreshStudents();
      setUploadingPhoto(false);
    } else {
      setSymbolUrl(publicUrl);
      setUploadingSymbol(false);
    }
  };

  const handleRemovePhoto = async () => {
    if (!studentId) return;
    setUploadingPhoto(true);
    const { error: err } = await supabase
      .from('students')
      .update({ profile_picture_url: null })
      .eq('id', studentId);
    if (!err) {
      setProfilePictureUrl(null);
      if (activeStudent?.id === studentId) {
        setActiveStudent({ ...activeStudent!, profile_picture_url: null });
      }
      refreshStudents();
    }
    setUploadingPhoto(false);
  };

  const handleRemoveSymbol = async () => {
    if (!studentId) return;
    setUploadingSymbol(true);
    const { error: err } = await supabase
      .from('students')
      .update({ symbol_url: null })
      .eq('id', studentId);
    if (!err) setSymbolUrl(null);
    setUploadingSymbol(false);
  };

  // New code + QR hash (and optionally a new PIN), generated on the server.
  const regenerateCode = async () => {
    if (!studentId) return;
    if (!confirm('De oude code en QR-code werken dan niet meer, ook niet op tablets waar dit kind onthouden was. Doorgaan?')) return;
    const pinMode = hasPin && confirm('Ook een nieuwe pincode maken? (aanbevolen)') ? 'renew' : 'keep';
    setRegenerating(true);
    const { data, error: err } = await supabase.rpc('rotate_student_credentials', {
      p_student_ids: [studentId],
      p_pin_mode: pinMode,
    });
    const row = Array.isArray(data) ? data[0] : data;
    if (!err && row) {
      setStudentCode(row.student_code);
      setAccessHash(row.access_hash);
      if (row.new_pin) setShownPin(row.new_pin);
    } else {
      setError('Nieuwe code maken mislukt.');
    }
    setRegenerating(false);
  };

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!studentId || !firstName.trim()) return;
    if (pinCode && !/^[0-9]{4}$/.test(pinCode)) {
      setError('Pincode moet exact 4 cijfers zijn');
      return;
    }
    setSaving(true);
    setError('');

    const { error: err } = await supabase
      .from('students')
      .update({
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        color,
      })
      .eq('id', studentId);

    if (err) {
      setError('Opslaan mislukt. Probeer opnieuw.');
      setSaving(false);
      return;
    }

    if (pinCode || removePin) {
      const { error: pinErr } = await supabase.rpc('set_student_pin', {
        p_student_id: studentId,
        p_pin: pinCode || null,
      });
      if (pinErr) {
        setError('Pincode opslaan mislukt. Probeer opnieuw.');
        setSaving(false);
        return;
      }
    }

    if (activeStudent?.id === studentId) {
      setActiveStudent({ ...activeStudent, first_name: firstName.trim(), last_name: lastName.trim(), color });
    }

    refreshStudents();
    navigate(-1);
  }

  async function handleDelete() {
    if (!studentId) return;
    setDeleting(true);

    const { error: err } = await supabase
      .from('students')
      .update({ is_active: false })
      .eq('id', studentId);

    if (err) {
      setError('Verwijderen mislukt. Probeer opnieuw.');
      setDeleting(false);
      setConfirmDelete(false);
      return;
    }

    if (activeStudent?.id === studentId) setActiveStudent(null);

    refreshStudents();
    navigate(-1);
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-cream flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-brand border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <>
      {cropSrc && (
        <CropModal
          src={cropSrc}
          onConfirm={handleCropConfirm}
          onCancel={() => setCropSrc(null)}
        />
      )}

      <div className="min-h-screen bg-cream px-4 py-10">
        <div className="max-w-sm mx-auto space-y-6">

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
            <h1 className="font-fredoka font-bold text-2xl text-ink">Leerling bewerken</h1>
            <p className="text-sm font-semibold text-ink-soft mt-0.5">Pas de naam, kleur of foto aan.</p>
          </div>

          <form onSubmit={handleSave} className="space-y-5">
            {/* Preview */}
            <div className="bg-white border border-line rounded-2xl p-4 flex items-center gap-4 shadow-sm">
              <StudentAvatar student={preview} size="lg" />
              <div>
                <p className="font-fredoka font-bold text-lg text-ink leading-tight">
                  {firstName || 'Voornaam'} {lastName || 'Achternaam'}
                </p>
                <p className="text-xs font-semibold text-ink-soft mt-0.5">Voorbeeld</p>
              </div>
            </div>

            {/* Profile picture upload */}
            <div className="bg-white border border-line rounded-2xl p-5 shadow-sm space-y-3">
              <p className="text-xs font-bold text-ink-soft uppercase tracking-wide">Profielfoto</p>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={e => handleFileChange(e, 'profile')}
                className="sr-only"
              />

              <div className="flex items-center gap-3">
                <div className="w-16 h-16 rounded-2xl overflow-hidden border border-line flex-shrink-0 bg-brand-tint flex items-center justify-center">
                  {profilePictureUrl ? (
                    <img src={profilePictureUrl} alt="Profielfoto" className="w-full h-full object-cover" />
                  ) : (
                    <Camera className="w-6 h-6 text-ink-soft/40" />
                  )}
                </div>

                <div className="flex flex-col gap-2 flex-1">
                  <button
                    type="button"
                    disabled={uploadingPhoto}
                    onClick={() => openFilePicker('profile')}
                    className="flex items-center justify-center gap-2 px-3 py-2 bg-brand-tint hover:bg-brand-soft/40 border border-brand-soft/60 text-brand font-fredoka font-semibold text-sm rounded-xl transition-colors disabled:opacity-50"
                  >
                    {uploadingPhoto ? (
                      <span className="w-3.5 h-3.5 border-2 border-brand/30 border-t-brand rounded-full animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    {uploadingPhoto ? 'Bezig…' : profilePictureUrl ? 'Foto wijzigen' : 'Foto uploaden'}
                  </button>

                  {profilePictureUrl && (
                    <button
                      type="button"
                      disabled={uploadingPhoto}
                      onClick={handleRemovePhoto}
                      className="flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-bold text-wrong-line/70 hover:text-wrong-line hover:bg-wrong-bg border border-transparent hover:border-wrong-line/20 rounded-xl transition-colors disabled:opacity-50"
                    >
                      <X className="w-3 h-3" />
                      Verwijderen
                    </button>
                  )}
                </div>
              </div>

              {photoError && (
                <p className="text-xs font-semibold text-wrong-line flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                  {photoError}
                </p>
              )}
              <p className="text-xs font-semibold text-ink-soft/60">JPEG, PNG of WebP — max 10 MB</p>
            </div>

            {/* Symbol / icon upload */}
            <div className="bg-white border border-line rounded-2xl p-5 shadow-sm space-y-3">
              <p className="text-xs font-bold text-ink-soft uppercase tracking-wide">Icoon / symbool</p>
              <p className="text-xs font-semibold text-ink-soft/60 -mt-1">Wordt als badge op de Webwijzer-kaart getoond.</p>

              <input
                ref={symbolInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={e => handleFileChange(e, 'symbol')}
                className="sr-only"
              />

              <div className="flex items-center gap-3">
                <div className="w-16 h-16 rounded-2xl overflow-hidden border border-line flex-shrink-0 bg-brand-tint flex items-center justify-center">
                  {symbolUrl ? (
                    <img src={symbolUrl} alt="Icoon" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-2xl select-none">🏷️</span>
                  )}
                </div>

                <div className="flex flex-col gap-2 flex-1">
                  <button
                    type="button"
                    disabled={uploadingSymbol}
                    onClick={() => openFilePicker('symbol')}
                    className="flex items-center justify-center gap-2 px-3 py-2 bg-brand-tint hover:bg-brand-soft/40 border border-brand-soft/60 text-brand font-fredoka font-semibold text-sm rounded-xl transition-colors disabled:opacity-50"
                  >
                    {uploadingSymbol ? (
                      <span className="w-3.5 h-3.5 border-2 border-brand/30 border-t-brand rounded-full animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    {uploadingSymbol ? 'Bezig…' : symbolUrl ? 'Icoon wijzigen' : 'Icoon uploaden'}
                  </button>

                  {symbolUrl && (
                    <button
                      type="button"
                      disabled={uploadingSymbol}
                      onClick={handleRemoveSymbol}
                      className="flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-bold text-wrong-line/70 hover:text-wrong-line hover:bg-wrong-bg border border-transparent hover:border-wrong-line/20 rounded-xl transition-colors disabled:opacity-50"
                    >
                      <X className="w-3 h-3" />
                      Verwijderen
                    </button>
                  )}
                </div>
              </div>

              {symbolError && (
                <p className="text-xs font-semibold text-wrong-line flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                  {symbolError}
                </p>
              )}
              <p className="text-xs font-semibold text-ink-soft/60">JPEG, PNG of WebP — max 10 MB</p>
            </div>

            {/* Name + color fields */}
            <div className="bg-white border border-line rounded-2xl p-5 shadow-sm space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <FieldLabel required>Voornaam</FieldLabel>
                  <Input value={firstName} onChange={setFirstName} placeholder="Voornaam" required autoFocus />
                </div>
                <div>
                  <FieldLabel>Achternaam</FieldLabel>
                  <Input value={lastName} onChange={setLastName} placeholder="Achternaam" />
                </div>
              </div>

              <div>
                <FieldLabel>Kleur</FieldLabel>
                <div className="flex gap-2 flex-wrap">
                  {STUDENT_COLORS.map(c => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      className={`w-8 h-8 rounded-xl transition-all ${color === c ? 'ring-2 ring-offset-2 ring-brand scale-110' : 'hover:scale-110'}`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <FieldLabel>Pincode</FieldLabel>
                <p className="text-xs font-semibold text-ink-soft mb-1.5">
                  {shownPin
                    ? <>Nieuwe pincode: <span className="font-mono text-ink tracking-widest">{shownPin}</span>. Noteer hem: hij is later niet meer zichtbaar.</>
                    : removePin
                      ? 'Pincode wordt verwijderd bij opslaan.'
                      : hasPin ? 'Pincode ingesteld ✓' : 'Geen pincode ingesteld.'}
                </p>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <input
                      type={showPin ? 'text' : 'password'}
                      inputMode="numeric"
                      value={pinCode}
                      onChange={e => { setPinCode(e.target.value.replace(/\D/g, '').slice(0, 4)); setRemovePin(false); }}
                      placeholder={hasPin ? 'Nieuwe pincode' : 'Geen pincode'}
                      maxLength={4}
                      className="w-full px-3 py-2.5 rounded-xl border border-line bg-white text-ink font-semibold text-sm placeholder:text-ink-soft/40 focus:outline-none focus:ring-2 focus:ring-brand-soft pr-10 tracking-widest"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPin(v => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-soft hover:text-ink transition-colors"
                    >
                      {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <p className="text-xs font-semibold text-ink-soft/60 mt-1.5">
                  {hasPin ? 'Laat leeg om de pincode te behouden.' : 'Laat leeg voor geen pincode.'} Exacte 4 cijfers vereist bij invoer.
                </p>
                {hasPin && !removePin && (
                  <button
                    type="button"
                    onClick={() => { setRemovePin(true); setPinCode(''); }}
                    className="text-xs font-semibold text-wrong-line hover:underline mt-1"
                  >
                    Pincode verwijderen
                  </button>
                )}
                {pinCode.length > 0 && pinCode.length < 4 && (
                  <p className="text-xs font-semibold text-wrong-line mt-1">Pincode moet exact 4 cijfers zijn</p>
                )}
              </div>
            </div>

            {/* Student code */}
            <div className="bg-white border border-line rounded-2xl p-5 shadow-sm space-y-3">
              <p className="text-xs font-bold text-ink-soft uppercase tracking-wide">Leerlingcode</p>
              <div className="flex items-center gap-3">
                <div className="flex-1 bg-brand-tint rounded-xl px-4 py-3 font-mono font-bold text-xl text-ink tracking-widest select-all">
                  {studentCode ?? <span className="text-ink-soft/40 font-semibold text-sm">Nog geen code</span>}
                </div>
                <button
                  type="button"
                  onClick={regenerateCode}
                  disabled={regenerating}
                  className="flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-brand-tint border border-line text-ink-soft hover:text-brand font-fredoka font-semibold text-sm rounded-xl transition-all disabled:opacity-50"
                >
                  <RefreshCw className={`w-4 h-4 ${regenerating ? 'animate-spin' : ''}`} />
                  Nieuwe code
                </button>
              </div>
              <p className="text-xs font-semibold text-ink-soft/60">
                Leerlingen gebruiken deze code om in te loggen. Bij vernieuwing werkt de oude QR-code niet meer.
              </p>
            </div>

            {error && (
              <div className="flex items-center gap-2 text-sm font-semibold text-wrong-line bg-wrong-bg border border-wrong-line/30 rounded-xl px-3 py-2.5">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={saving || !firstName.trim()}
              className="w-full py-3 bg-brand hover:bg-brand-dark disabled:opacity-50 text-white font-fredoka font-semibold text-base rounded-xl transition-colors flex items-center justify-center gap-2 shadow-sm"
            >
              {saving
                ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                : <><Save className="w-4 h-4" /> Opslaan</>
              }
            </button>
          </form>

          {/* Delete section */}
          <div className="bg-white border border-line rounded-2xl p-5 shadow-sm space-y-3">
            <p className="text-xs font-bold text-ink-soft uppercase tracking-wide">Leerling verwijderen</p>
            <p className="text-sm font-semibold text-ink-soft leading-relaxed">
              De leerling wordt verborgen uit de lijst. Oefengeschiedenis blijft bewaard.
            </p>

            {!confirmDelete ? (
              <button
                onClick={() => setConfirmDelete(true)}
                className="flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-wrong-bg border border-line hover:border-wrong-line text-ink-soft hover:text-wrong-line font-fredoka font-semibold text-sm rounded-xl transition-all"
              >
                <Trash2 className="w-4 h-4" />
                Leerling verwijderen
              </button>
            ) : (
              <div className="space-y-2">
                <p className="text-sm font-bold text-wrong-line">Weet je het zeker?</p>
                <div className="flex gap-2">
                  <button
                    onClick={handleDelete}
                    disabled={deleting}
                    className="flex items-center gap-1.5 px-4 py-2.5 bg-wrong-line hover:opacity-90 disabled:opacity-50 text-white font-fredoka font-semibold text-sm rounded-xl transition-all"
                  >
                    {deleting
                      ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      : 'Ja, verwijderen'
                    }
                  </button>
                  <button
                    onClick={() => setConfirmDelete(false)}
                    className="px-4 py-2.5 bg-white hover:bg-brand-tint border border-line text-ink-soft font-fredoka font-semibold text-sm rounded-xl transition-colors"
                  >
                    Annuleer
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Webwijzer card */}
          <WebwijzerCard student={webwijzerStudent} />

        </div>
      </div>
    </>
  );
}
