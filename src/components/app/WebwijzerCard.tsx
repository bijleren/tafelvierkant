import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { jsPDF } from 'jspdf';
import { Download, FileImage, Loader, Printer, Camera, ChevronRight } from 'lucide-react';

export interface WebwijzerStudent {
  id: string;
  first_name: string;
  last_name: string;
  color: string | null;
  profile_picture_url: string | null;
  student_code: string | null;
  access_hash: string | null;
  symbol_url?: string | null;
}

const SCALE = 3;
const CM = 37.795 * SCALE;
const CARD_W = 5.4 * CM;
const CARD_H = 8.5 * CM;

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number, r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawRoundedHexagon(
  ctx: CanvasRenderingContext2D,
  cx: number, cy: number, radius: number, cornerR: number,
) {
  const pts = Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    return { x: cx + radius * Math.cos(a), y: cy + radius * Math.sin(a) };
  });
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const cur = pts[i];
    const nxt = pts[(i + 1) % 6];
    const prv = pts[(i + 5) % 6];
    const dx1 = cur.x - prv.x; const dy1 = cur.y - prv.y;
    const l1 = Math.hypot(dx1, dy1);
    const dx2 = nxt.x - cur.x; const dy2 = nxt.y - cur.y;
    const l2 = Math.hypot(dx2, dy2);
    const sx = cur.x - (dx1 / l1) * cornerR; const sy = cur.y - (dy1 / l1) * cornerR;
    const ex = cur.x + (dx2 / l2) * cornerR; const ey = cur.y + (dy2 / l2) * cornerR;
    if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    ctx.quadraticCurveTo(cur.x, cur.y, ex, ey);
  }
  ctx.closePath();
}

async function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

async function drawCard(
  ctx: CanvasRenderingContext2D,
  student: WebwijzerStudent,
  x: number, y: number,
) {
  const color = student.color || '#6B7280';
  const bleed = 0.3 * CM;
  const radius = 0.25 * CM;

  // Bleed background
  ctx.fillStyle = color;
  roundRect(ctx, x - bleed, y - bleed, CARD_W + bleed * 2, CARD_H + bleed * 2, radius);
  ctx.fill();

  // White card
  ctx.fillStyle = 'white';
  roundRect(ctx, x, y, CARD_W, CARD_H, radius);
  ctx.fill();

  // Top color bar
  const topH = 2 * CM;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + CARD_W - radius, y);
  ctx.quadraticCurveTo(x + CARD_W, y, x + CARD_W, y + radius);
  ctx.lineTo(x + CARD_W, y + topH);
  ctx.lineTo(x, y + topH);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
  ctx.fill();

  // Header text
  ctx.fillStyle = 'white';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let hSize = 4 * CM / 10;
  ctx.font = `800 ${hSize}px "Fira Sans", sans-serif`;
  while (ctx.measureText('bijleer.school').width > CARD_W - 0.4 * CM && hSize > 2 * CM / 10) {
    hSize -= 0.5;
    ctx.font = `800 ${hSize}px "Fira Sans", sans-serif`;
  }
  ctx.fillText('bijleer.school', x + CARD_W / 2, y + 0.35 * CM);

  // Bottom color bar
  const botH = 0.8 * CM;
  const botY = y + CARD_H - botH;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, botY);
  ctx.lineTo(x + CARD_W, botY);
  ctx.lineTo(x + CARD_W, y + CARD_H - radius);
  ctx.quadraticCurveTo(x + CARD_W, y + CARD_H, x + CARD_W - radius, y + CARD_H);
  ctx.lineTo(x + radius, y + CARD_H);
  ctx.quadraticCurveTo(x, y + CARD_H, x, y + CARD_H - radius);
  ctx.lineTo(x, botY);
  ctx.closePath();
  ctx.fill();

  // Student code
  ctx.fillStyle = 'white';
  let codeSize = 5 * CM / 10;
  ctx.font = `800 ${codeSize}px "Fira Sans", sans-serif`;
  const code = student.student_code || '';
  while (ctx.measureText(code).width > CARD_W - 0.4 * CM && codeSize > 2 * CM / 10) {
    codeSize -= 0.5;
    ctx.font = `800 ${codeSize}px "Fira Sans", sans-serif`;
  }
  ctx.fillText(code, x + CARD_W / 2, y + CARD_H - botH / 2);

  // Profile hexagon
  const photoSize = 3 * CM;
  const hexCX = x + CARD_W / 2;
  const hexCY = y + topH;
  const hexR = photoSize / 2;
  const hexCorner = 0.5 * CM;

  ctx.save();
  drawRoundedHexagon(ctx, hexCX, hexCY, hexR, hexCorner);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.clip();

  if (student.profile_picture_url) {
    try {
      const img = await loadImage(student.profile_picture_url);
      ctx.drawImage(img, hexCX - hexR, hexCY - hexR, hexR * 2, hexR * 2);
    } catch { /* fall through to color fill */ }
  }
  ctx.restore();

  drawRoundedHexagon(ctx, hexCX, hexCY, hexR, hexCorner);
  ctx.strokeStyle = 'white';
  ctx.lineWidth = 0.15 * CM;
  ctx.stroke();

  // First name
  const firstY = y + CARD_H / 2 - 0.4 * CM;
  ctx.fillStyle = '#000000';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let fSize = 8.5 * CM / 10;
  ctx.font = `${fSize}px "Noteworthy", "Comic Sans MS", cursive`;
  while (ctx.measureText(student.first_name).width > CARD_W - 0.4 * CM && fSize > 4 * CM / 10) {
    fSize -= 0.5;
    ctx.font = `${fSize}px "Noteworthy", "Comic Sans MS", cursive`;
  }
  ctx.fillText(student.first_name, x + CARD_W / 2, firstY);

  // Last name
  const lastY = y + CARD_H - 4 * CM;
  let lSize = 5 * CM / 10;
  ctx.font = `${lSize}px "Noteworthy", "Comic Sans MS", cursive`;
  while (ctx.measureText(student.last_name).width > CARD_W - 0.4 * CM && lSize > 2 * CM / 10) {
    lSize -= 0.5;
    ctx.font = `${lSize}px "Noteworthy", "Comic Sans MS", cursive`;
  }
  ctx.fillText(student.last_name, x + CARD_W / 2, lastY);

  // QR code
  if (student.access_hash) {
    const url = `https://bijleer.school/webwijzer?h=${encodeURIComponent(student.access_hash)}`;
    const qrDataUrl = await QRCode.toDataURL(url, { width: 800, margin: 1 });
    const qrSize = 2.7 * CM;
    const qrX = x + (CARD_W - qrSize) / 2;
    const qrY = y + CARD_H - 1 * CM - qrSize;
    const qrImg = await loadImage(qrDataUrl);
    ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);
  }

  // Symbol badge
  if (student.symbol_url) {
    try {
      const symSize = 1 * CM;
      const symImg = await loadImage(student.symbol_url);
      const symX = hexCX + hexR - 0.1 * CM;
      const symY = hexCY - symSize / 2;
      ctx.save();
      ctx.beginPath();
      ctx.arc(symX + symSize / 2, symY + symSize / 2, symSize / 2, 0, Math.PI * 2);
      ctx.fillStyle = 'white';
      ctx.fill();
      ctx.clip();
      ctx.drawImage(symImg, symX, symY, symSize, symSize);
      ctx.restore();
    } catch { /* optional */ }
  }

  // Dashed border
  ctx.setLineDash([10, 5]);
  ctx.strokeStyle = 'white';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, CARD_W, CARD_H, radius);
  ctx.stroke();
  ctx.setLineDash([]);
}

async function renderCardToCanvas(student: WebwijzerStudent): Promise<HTMLCanvasElement> {
  const pad = Math.round(0.5 * CM);
  const canvas = document.createElement('canvas');
  canvas.width = CARD_W + pad * 2;
  canvas.height = CARD_H + pad * 2;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#f5f0e8';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  await drawCard(ctx, student, pad, pad);
  return canvas;
}

interface Props {
  student: WebwijzerStudent;
}

export function WebwijzerCard({ student }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [rendering, setRendering] = useState(true);
  const [downloading, setDownloading] = useState<'pdf' | 'png' | null>(null);

  useEffect(() => {
    let cancelled = false;
    setRendering(true);
    renderCardToCanvas(student).then(offscreen => {
      if (cancelled) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      canvas.width = offscreen.width;
      canvas.height = offscreen.height;
      canvas.getContext('2d')!.drawImage(offscreen, 0, 0);
      setRendering(false);
    });
    return () => { cancelled = true; };
  }, [student.id, student.first_name, student.last_name, student.color,
      student.profile_picture_url, student.student_code, student.access_hash,
      student.symbol_url]);

  const downloadPng = async () => {
    setDownloading('png');
    try {
      const offscreen = await renderCardToCanvas(student);
      const link = document.createElement('a');
      link.download = `webwijzer-${student.first_name}-${student.last_name}.png`.toLowerCase().replace(/\s+/g, '-');
      link.href = offscreen.toDataURL('image/png');
      link.click();
    } finally {
      setDownloading(null);
    }
  };

  const downloadPdf = async () => {
    setDownloading('pdf');
    try {
      // A4 portrait: 210 x 297 mm — place 3 cards horizontally in a single row
      const A4_W_MM = 210;
      const A4_H_MM = 297;
      const CARD_W_MM = 5.4;
      const CARD_H_MM = 8.5;
      const MARGIN_MM = (A4_W_MM - 3 * CARD_W_MM) / 4; // equal gaps left/between/right
      const TOP_MM = (A4_H_MM - CARD_H_MM) / 2;        // vertically centred

      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const offscreen = await renderCardToCanvas(student);
      const imgData = offscreen.toDataURL('image/png');

      for (let i = 0; i < 3; i++) {
        const x = MARGIN_MM + i * (CARD_W_MM + MARGIN_MM);
        pdf.addImage(imgData, 'PNG', x, TOP_MM, CARD_W_MM, CARD_H_MM);
      }

      pdf.save(`webwijzer-${student.first_name}-${student.last_name}.pdf`.toLowerCase().replace(/\s+/g, '-'));
    } finally {
      setDownloading(null);
    }
  };

  return (
    <div className="bg-white border border-line rounded-2xl p-5 shadow-sm space-y-4">
      <div>
        <p className="text-xs font-bold text-ink-soft uppercase tracking-wide mb-1">Webwijzer-kaart</p>
        <p className="text-sm font-semibold text-ink leading-relaxed">
          Download en print deze kaart uit voor de leerling. De leerling kan inloggen door de kaart voor de webcam te houden — de QR-code wordt automatisch herkend.
        </p>
      </div>

      {/* How it works steps */}
      <div className="flex items-center gap-1.5 bg-brand-tint rounded-xl px-3 py-2.5">
        <div className="flex items-center gap-1.5 flex-1 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-brand/15 flex items-center justify-center flex-shrink-0">
            <Download className="w-3.5 h-3.5 text-brand" />
          </div>
          <span className="text-xs font-bold text-ink truncate">Download</span>
        </div>
        <ChevronRight className="w-3.5 h-3.5 text-ink-soft/40 flex-shrink-0" />
        <div className="flex items-center gap-1.5 flex-1 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-brand/15 flex items-center justify-center flex-shrink-0">
            <Printer className="w-3.5 h-3.5 text-brand" />
          </div>
          <span className="text-xs font-bold text-ink truncate">Print &amp; knip</span>
        </div>
        <ChevronRight className="w-3.5 h-3.5 text-ink-soft/40 flex-shrink-0" />
        <div className="flex items-center gap-1.5 flex-1 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-brand/15 flex items-center justify-center flex-shrink-0">
            <Camera className="w-3.5 h-3.5 text-brand" />
          </div>
          <span className="text-xs font-bold text-ink truncate">Scan &amp; login</span>
        </div>
      </div>

      {/* Card preview */}
      <div className="flex justify-center">
        <div className="relative rounded-xl overflow-hidden shadow-md" style={{ width: 162, height: 255 }}>
          {rendering && (
            <div className="absolute inset-0 bg-brand-tint flex items-center justify-center">
              <Loader className="w-6 h-6 text-brand animate-spin" />
            </div>
          )}
          <canvas
            ref={canvasRef}
            style={{ width: '100%', height: '100%', display: rendering ? 'none' : 'block' }}
          />
        </div>
      </div>

      {!student.access_hash && (
        <p className="text-xs font-semibold text-amber-600 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
          Geen toegangslink beschikbaar — QR-code wordt niet getoond.
        </p>
      )}

      {/* Download buttons */}
      <div className="space-y-2">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={downloadPng}
            disabled={rendering || downloading !== null}
            className="flex-1 flex items-center justify-center gap-2 px-3 py-2.5 bg-brand-tint hover:bg-brand-soft/40 border border-brand-soft/60 text-brand font-fredoka font-semibold text-sm rounded-xl transition-colors disabled:opacity-50"
          >
            {downloading === 'png'
              ? <Loader className="w-4 h-4 animate-spin" />
              : <FileImage className="w-4 h-4" />}
            PNG
          </button>
          <button
            type="button"
            onClick={downloadPdf}
            disabled={rendering || downloading !== null}
            className="flex-1 flex items-center justify-center gap-2 px-3 py-2.5 bg-brand-tint hover:bg-brand-soft/40 border border-brand-soft/60 text-brand font-fredoka font-semibold text-sm rounded-xl transition-colors disabled:opacity-50"
          >
            {downloading === 'pdf'
              ? <Loader className="w-4 h-4 animate-spin" />
              : <Printer className="w-4 h-4" />}
            PDF afdrukken
          </button>
        </div>
        <p className="text-xs font-semibold text-ink-soft/60 text-center">
          PDF bevat 3 kaartjes op A4 — klaar om uit te knippen
        </p>
      </div>
    </div>
  );
}
