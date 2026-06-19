import { jsPDF } from 'jspdf';
import type { TafeltestQuestion } from './types';

// ─── helpers ───────────────────────────────────────────────────────────────

function lerpColor(t: number): string {
  const r = Math.round(76 + (217 - 76) * t);
  const g = Math.round(175 + (102 - 175) * t);
  const b = Math.round(80 + (63 - 80) * t);
  return `rgb(${r},${g},${b})`;
}

function triggerDownload(url: string, filename: string) {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// ─── heatmap canvas export ──────────────────────────────────────────────────

const CELL = 44;         // px per cell
const HEADER = 44;       // row/col header size
const COLS = 10;
const ROWS = 10;
const FONT = 'bold 14px "Nunito", sans-serif';
const HEADER_BG = '#946B29';
const HEADER_TEXT = '#ffffff';

function drawHeatmap(
  questions: TafeltestQuestion[],
  mode: 'correctness' | 'speed',
  title: string,
  operator: '×' | ':' = '×',
): HTMLCanvasElement {
  const qMap = new Map<string, TafeltestQuestion>();
  questions.forEach(q => qMap.set(`${q.row}-${q.col}`, q));

  const timings = questions
    .filter(q => q.correct === true && q.elapsedMs !== null)
    .map(q => q.elapsedMs as number);
  const minMs = timings.length > 0 ? Math.min(...timings) : 0;
  const maxMs = timings.length > 0 ? Math.max(...timings) : 1;
  const range = maxMs - minMs || 1;

  const TITLE_H = 40;
  const LEGEND_H = mode === 'speed' ? 36 : 0;
  const W = HEADER + COLS * CELL;
  const H = TITLE_H + HEADER + ROWS * CELL + LEGEND_H + 12;

  const canvas = document.createElement('canvas');
  canvas.width = W * 2;   // 2× for retina
  canvas.height = H * 2;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);

  // White background
  ctx.fillStyle = '#fffdf7';
  ctx.fillRect(0, 0, W, H);

  // Title
  ctx.fillStyle = '#3a2e14';
  ctx.font = `bold 16px "Nunito", sans-serif`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(title, 8, TITLE_H / 2);

  const OX = 0;
  const OY = TITLE_H;

  function drawCell(x: number, y: number, bg: string, text: string, textColor: string, small = false) {
    ctx.fillStyle = bg;
    ctx.fillRect(x + 0.5, y + 0.5, CELL - 1, CELL - 1);
    ctx.strokeStyle = '#d4c4a0';
    ctx.lineWidth = 0.5;
    ctx.strokeRect(x + 0.5, y + 0.5, CELL - 1, CELL - 1);
    if (text) {
      ctx.fillStyle = textColor;
      ctx.font = small ? `bold 11px "Nunito", sans-serif` : FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, x + CELL / 2, y + CELL / 2);
    }
  }

  // Corner cell
  ctx.fillStyle = HEADER_BG;
  ctx.fillRect(OX + 0.5, OY + 0.5, HEADER - 1, HEADER - 1);
  ctx.strokeStyle = '#7a5520';
  ctx.lineWidth = 0.5;
  ctx.strokeRect(OX + 0.5, OY + 0.5, HEADER - 1, HEADER - 1);
  ctx.fillStyle = HEADER_TEXT;
  ctx.font = FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(operator, OX + HEADER / 2, OY + HEADER / 2);

  // Column headers
  for (let j = 1; j <= COLS; j++) {
    const x = OX + HEADER + (j - 1) * CELL;
    drawCell(x, OY, HEADER_BG, String(j), HEADER_TEXT);
  }

  // Rows
  for (let i = 1; i <= ROWS; i++) {
    const y = OY + HEADER + (i - 1) * CELL;
    // Row header
    drawCell(OX, y, HEADER_BG, String(i), HEADER_TEXT);

    for (let j = 1; j <= COLS; j++) {
      const x = OX + HEADER + (j - 1) * CELL;
      const q = qMap.get(`${i}-${j}`);

      let bg = '#ece7dd';
      let text = '';
      let color = '#9a8c70';
      let small = false;

      if (q && q.correct !== null) {
        if (mode === 'correctness') {
          bg = q.correct ? '#d6f0d6' : '#f7d9d2';
          text = q.correct ? '✓' : '✗';
          color = q.correct ? '#2e7d32' : '#c0392b';
        } else {
          if (!q.correct || q.elapsedMs === null) {
            bg = '#f7d9d2';
            text = '✗';
            color = '#c0392b';
          } else {
            const t = (q.elapsedMs - minMs) / range;
            bg = lerpColor(Math.min(1, Math.max(0, t)));
            text = (q.elapsedMs / 1000).toFixed(1) + 's';
            color = '#ffffff';
            small = true;
          }
        }
      }

      drawCell(x, y, bg, text, color, small);
    }
  }

  // Speed legend
  if (mode === 'speed' && timings.length > 0) {
    const ly = OY + HEADER + ROWS * CELL + 10;
    const lx = OX + 8;
    ctx.fillStyle = '#6b5b3e';
    ctx.font = `bold 11px "Nunito", sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('Snel', lx, ly + 8);

    const gx = lx + 36;
    const gw = 120;
    const grad = ctx.createLinearGradient(gx, 0, gx + gw, 0);
    grad.addColorStop(0, '#4CAF50');
    grad.addColorStop(1, '#d9663f');
    ctx.fillStyle = grad;
    ctx.fillRect(gx, ly + 2, gw, 12);

    ctx.fillStyle = '#6b5b3e';
    ctx.textAlign = 'left';
    ctx.fillText('Traag', gx + gw + 6, ly + 8);

    const fastest = (minMs / 1000).toFixed(1) + 's';
    const slowest = (maxMs / 1000).toFixed(1) + 's';
    ctx.fillStyle = '#9a8c70';
    ctx.font = `10px "Nunito", sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText(fastest, gx, ly + 22);
    ctx.textAlign = 'right';
    ctx.fillText(slowest, gx + gw, ly + 22);
  }

  return canvas;
}

export function exportHeatmapPng(
  questions: TafeltestQuestion[],
  mode: 'correctness' | 'speed',
  operator: '×' | ':' = '×',
) {
  const title = mode === 'correctness' ? 'Goed / Fout' : 'Snelheid';
  const canvas = drawHeatmap(questions, mode, title, operator);
  const prefix = operator === ':' ? 'deeltest' : 'tafeltest';
  canvas.toBlob(blob => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    triggerDownload(url, `${prefix}-${mode === 'correctness' ? 'goed-fout' : 'snelheid'}.png`);
  }, 'image/png');
}

// ─── CSV report export ──────────────────────────────────────────────────────

function fmt(ms: number | null): string {
  if (ms === null) return '';
  return (ms / 1000).toFixed(2);
}

export function exportReportCsv(questions: TafeltestQuestion[], elapsedMs: number, operator: '×' | ':' = '×') {
  const totalSec = Math.floor(elapsedMs / 1000);
  const mm = String(Math.floor(totalSec / 60)).padStart(2, '0');
  const ss = String(totalSec % 60).padStart(2, '0');
  const label = operator === ':' ? 'Deeltest rapport' : 'Tafeltest rapport';

  const lines: string[] = [
    `${label} – ${new Date().toLocaleDateString('nl-BE')} ${new Date().toLocaleTimeString('nl-BE')}`,
    `Totale tijd:;${mm}:${ss}`,
    ``,
    `Som;Correct antwoord;Jouw antwoord;Goed?;Tijd (s)`,
  ];

  questions.forEach(q => {
    const som = operator === ':' ? `${q.row * q.col} / ${q.col}` : `${q.row} x ${q.col}`;
    const correctAnswer = operator === ':' ? q.row : q.answer;
    lines.push(
      `${som};${correctAnswer};${q.typed ?? ''};${q.correct === true ? 'Ja' : q.correct === false ? 'Nee' : ''};${fmt(q.elapsedMs)}`,
    );
  });

  const csv = lines.join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const prefix = operator === ':' ? 'deeltest' : 'tafeltest';
  triggerDownload(url, `${prefix}-rapport.csv`);
}

// ─── A4 tablesquare PDF export ──────────────────────────────────────────────

const PAGE_W = 210;
const PAGE_H = 297;
const FOOTER_URL = 'tafelvierkant.be';

function fillPageBackground(doc: jsPDF) {
  doc.setFillColor(250, 246, 238);
  doc.rect(0, 0, PAGE_W, PAGE_H, 'F');
}

function drawPageFooter(doc: jsPDF) {
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(117, 106, 88);
  doc.text(FOOTER_URL, PAGE_W / 2, PAGE_H - 8, { align: 'center' });
}

function drawTable(doc: jsPDF, originX: number, originY: number, cell: number) {
  const fs = cell >= 10 ? 10 : cell >= 6 ? 7 : 5;
  const fsHeader = fs + 1;
  const lineW = cell >= 10 ? 0.25 : 0.15;
  const textOffY = cell * 0.35; // visual vertical center offset

  for (let r = 0; r <= 10; r++) {
    for (let c = 0; c <= 10; c++) {
      const x = originX + c * cell;
      const y = originY + r * cell;
      const header = r === 0 || c === 0;

      if (r === 0 && c === 0) {
        doc.setFillColor(116, 83, 31);
      } else if (header) {
        doc.setFillColor(148, 107, 41);
      } else {
        doc.setFillColor(250, 246, 238);
      }
      doc.rect(x, y, cell, cell, 'F');

      doc.setDrawColor(200, 185, 158);
      doc.setLineWidth(lineW);
      doc.rect(x, y, cell, cell, 'S');

      let label: string;
      if (r === 0 && c === 0) label = '×';
      else if (r === 0) label = String(c);
      else if (c === 0) label = String(r);
      else label = String(r * c);

      doc.setFont('helvetica', header ? 'bold' : 'normal');
      doc.setFontSize(header ? fsHeader : fs);
      doc.setTextColor(header ? 255 : 47, header ? 255 : 42, header ? 255 : 34);
      doc.text(label, x + cell / 2, y + textOffY + lineW, { align: 'center' });
    }
  }
}

function drawSectionLabel(doc: jsPDF, label: string, x: number, y: number) {
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(148, 107, 41);
  doc.text(label, x, y);
}

export function downloadTablesquarePdf() {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  // ── Page 1: full-size ──────────────────────────────────────────────────────
  const CELL = 16;
  const TABLE_W = CELL * 11;
  const left1 = (PAGE_W - TABLE_W) / 2;

  fillPageBackground(doc);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(47, 42, 34);
  doc.text('Tafelvierkant', PAGE_W / 2, 18, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(117, 106, 88);
  doc.text('Maaltafel 1 t.e.m. 10', PAGE_W / 2, 26, { align: 'center' });

  doc.setDrawColor(232, 221, 200);
  doc.setLineWidth(0.4);
  doc.line(left1, 32, left1 + TABLE_W, 32);

  drawTable(doc, left1, 38, CELL);
  drawPageFooter(doc);

  // ── Page 2: half + quarter ─────────────────────────────────────────────────
  doc.addPage();
  fillPageBackground(doc);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(47, 42, 34);
  doc.text('Tafelvierkant', PAGE_W / 2, 16, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(117, 106, 88);
  doc.text('Kleinere versies om af te drukken', PAGE_W / 2, 23, { align: 'center' });

  doc.setDrawColor(232, 221, 200);
  doc.setLineWidth(0.4);
  doc.line(15, 27, PAGE_W - 15, 27);

  // Half-size (cell = 8mm → table = 88mm wide)
  const CELL_HALF = 8;
  const tableHalfW = CELL_HALF * 11;
  const leftHalf = (PAGE_W - tableHalfW) / 2;
  const topHalf = 34;

  drawSectionLabel(doc, 'Halve grootte', leftHalf, topHalf - 3);
  drawTable(doc, leftHalf, topHalf, CELL_HALF);

  // Quarter-size (cell = 4mm → table = 44mm wide)
  const CELL_QTR = 4;
  const tableQtrW = CELL_QTR * 11;
  const leftQtr = (PAGE_W - tableQtrW) / 2;
  const topQtr = topHalf + tableHalfW + 14;

  drawSectionLabel(doc, 'Kwart grootte', leftQtr, topQtr - 3);
  drawTable(doc, leftQtr, topQtr, CELL_QTR);

  drawPageFooter(doc);

  doc.save('tafelvierkant.pdf');
}
