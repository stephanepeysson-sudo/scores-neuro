// Comptes rendus PDF (A4), dessinés comme dans l'application Android puis enregistrés
// dans un fichier PDF construit ici, sans bibliothèque externe ni connexion.
// Tout est synchrone : le partage peut ainsi être lancé dans le geste de l'utilisateur.
import * as S from './scores.js';
import { ICONS } from './icons.js';

const W = 595, H = 842;          // A4 en points
const SCALE = 2.5;               // résolution du rendu (≈ 180 ppp)
const FONT = '-apple-system, BlinkMacSystemFont, "Helvetica Neue", Roboto, Helvetica, Arial, sans-serif';
const INK = '#1B1F23', GREY = '#5F6B73', LINE = '#DDE3E8', RED = '#C62828', WHITE = '#FFFFFF';

// Illustrations préchargées (utilisables immédiatement au moment de l'export).
const ICON_IMG = {};
if (typeof Image !== 'undefined') {
  for (const [k, v] of Object.entries(ICONS)) {
    const im = new Image();
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(v.replace('<svg ', '<svg width="256" height="256" '));
    ICON_IMG[k] = im;
  }
}

// ------------------------------------------------------------ Dessin

class Pen {
  constructor(footer) { this.footer = footer; this.canvases = []; this.pageNo = 0; this.y = 0; this.c = null; }
  newPage(M) {
    if (this.pageNo > 0) this.drawFooter(M);
    this.pageNo++;
    const cv = document.createElement('canvas');
    cv.width = Math.round(W * SCALE); cv.height = Math.round(H * SCALE);
    const c = cv.getContext('2d');
    c.scale(SCALE, SCALE); c.fillStyle = WHITE; c.fillRect(0, 0, W, H); c.textBaseline = 'alphabetic';
    this.canvases.push(cv); this.c = c; this.y = M; this.M = M;
  }
  ensure(h) { if (this.y + h > H - this.M - 30) this.newPage(this.M); }
  font(size, bold) { this.c.font = `${bold ? '700 ' : ''}${size}px ${FONT}`; }
  text(s, x, y, size, color = INK, bold = false, align = 'left') {
    const c = this.c; this.font(size, bold); c.fillStyle = color; c.textAlign = align; c.fillText(String(s), x, y); c.textAlign = 'left';
  }
  /** Texte justifié à gauche sur plusieurs lignes ; renvoie un bloc { lines, height } à dessiner ensuite. */
  wrap(s, size, width, bold = false, color = INK) {
    this.font(size, bold);
    const lines = [];
    for (const para of String(s).split('\n')) {
      let cur = '';
      for (const word of para.split(' ')) {
        const t = cur ? cur + ' ' + word : word;
        if (this.c.measureText(t).width > width && cur) { lines.push(cur); cur = word; } else cur = t;
      }
      lines.push(cur);
    }
    const lh = size * 1.2;
    return { lines, size, bold, color, lh, height: lines.length * lh };
  }
  drawWrap(b, x, top) { b.lines.forEach((l, i) => this.text(l, x, top + b.size * 0.95 + i * b.lh, b.size, b.color, b.bold)); }
  rect(x, y, w, h, color) { this.c.fillStyle = color; this.c.fillRect(x, y, w, h); }
  round(x, y, w, h, r, color) {
    const c = this.c; c.fillStyle = color; c.beginPath();
    if (c.roundRect) c.roundRect(x, y, w, h, r);
    else { c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
    c.fill();
  }
  circle(cx, cy, r, color) { const c = this.c; c.fillStyle = color; c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fill(); }
  line(x1, y1, x2, y2, color = LINE, w = 1) { const c = this.c; c.strokeStyle = color; c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
  icon(name, x, y, size) { const im = ICON_IMG[name]; if (im && im.complete && im.naturalWidth) this.c.drawImage(im, x, y, size, size); }
  drawFooter(M) { const f = this.wrap(this.footer(this.pageNo), 7, W - 2 * M, false, GREY); this.drawWrap(f, M, H - M + 6 - f.height); }
  finish() { this.drawFooter(this.M); return this.canvases; }
}

const tint = (hex, a) => hex + Math.round(a * 255).toString(16).padStart(2, '0');

function patientBlock(p, pen, M, withTime = true) {
  const name = [p.lastName.trim().toLocaleUpperCase('fr-FR'), p.firstName.trim()].filter(Boolean).join(' ') || 'Non renseigné';
  const field = (l, v, x) => { pen.text(l, x, pen.y, 10, GREY); pen.text(v, x, pen.y + 15, 11, INK, true); };
  field('Patient', name, M);
  field('Date de naissance', p.birthDate ? S.formatDate(p.birthDate) : '—', M + 250);
  field(withTime ? 'Évaluation' : "Date de l'évaluation", S.formatDate(p.evaluationDate) + (withTime ? ' à ' + S.formatTime(p.evaluationTime) : ''), M + (withTime ? 380 : 390));
}

function signature(pen, M, gap = 30) {
  pen.ensure(50); pen.y += 14;
  pen.text('Examinateur', M, pen.y, 10, GREY); pen.line(M, pen.y + gap, M + 230, pen.y + gap);
  pen.text('Signature', W - M - 200, pen.y, 10, GREY); pen.line(W - M - 200, pen.y + gap, W - M, pen.y + gap);
}

// ------------------------------------------------------------ NIHSS

export function nihssPdf(p, a) {
  const M = 36; const primary = '#3949AB';
  const pen = new Pen((n) => 'NIH Stroke Scale — National Institute of Neurological Disorders and Stroke (Know Stroke, 2025). UN : non testable (amputation, arthrodèse, intubation), compté 0. Outil d\'aide au calcul, ne remplace pas l\'évaluation clinique. Page ' + n + '.');
  pen.newPage(M);
  pen.round(M, pen.y, W - 2 * M, 58, 10, primary);
  pen.text('Score NIHSS', M + 16, pen.y + 28, 20, WHITE, true);
  pen.text('National Institutes of Health Stroke Scale', M + 16, pen.y + 45, 10, '#DDE1FF');
  pen.y += 74;
  patientBlock(p, pen, M); pen.y += 28; pen.line(M, pen.y, W - M, pen.y); pen.y += 14;

  const total = S.nihssTotal(a); const sev = S.severityOf(total); const r = 40; const y = pen.y;
  pen.circle(M + r, y + r, r, sev.color);
  pen.text('NIHSS', M + r, y + r - 14, 9.5, WHITE, false, 'center');
  pen.text(total, M + r, y + r + 14, 30, WHITE, true, 'center');
  pen.text('/ 42', M + r, y + r + 27, 8, WHITE, false, 'center');
  const tx = M + 2 * r + 18;
  pen.text(sev.label, tx, y + 26, 17, sev.color, true);
  pen.text('Mineur 1–4 · modéré 5–15 · sévère 16–20 · grave > 20', tx, y + 43, 9.5, GREY);
  const un = S.nihssUnanswered(a);
  if (un.length) pen.text('Attention : item(s) non coté(s) : ' + un.map((x) => x.code).join(', '), tx, y + 60, 9.5, RED, true);
  const bx = tx, bw = W - M - tx, by = y + 70, bh = 8, b = [0, 0.5, 4.5, 15.5, 20.5, 42];
  S.SEVERITY.forEach((s, i) => pen.rect(bx + (bw * b[i]) / 42, by, (bw * (b[i + 1] - b[i])) / 42, bh, s.color));
  const mx = bx + (bw * total) / 42; pen.line(mx, by - 5, mx, by + bh, INK, 1.5); pen.circle(mx, by - 6, 3, INK);
  pen.y += 2 * r + 16;

  pen.text('Détail des items', M, pen.y + 10, 13, primary, true); pen.y += 20;
  for (const [title, gk, keys] of S.NIHSS_PDF_SECTIONS) {
    pen.ensure(40);
    const g = S.NIHSS_GROUPS.find((x) => x.key === gk);
    pen.round(M, pen.y, W - 2 * M, 17, 4, tint(g.color, 0.13));
    pen.icon(g.icon, M + 4, pen.y + 1, 16);
    pen.text(title, M + 26, pen.y + 13, 10, g.color, true);
    pen.text(`${keys.reduce((s, k) => s + S.nihssPoints(a, k), 0)} / ${keys.reduce((s, k) => s + S.NIHSS[k].max, 0)}`, W - M - 6, pen.y + 13, 10, g.color, true, 'right');
    pen.y += 18;
    for (const k of keys) {
      const it = S.NIHSS[k]; const op = S.nihssOption(a, k); const descX = M + 196;
      const d = pen.wrap(op ? op.label : 'Non coté', 8.5, W - M - descX, false, op ? '#30363B' : RED);
      const h = Math.max(17, d.height + 5);
      pen.ensure(h);
      pen.text(it.code, M + 6, pen.y + h / 2 + 3.5, 9.5, g.color, true);
      pen.text(it.title, M + 32, pen.y + h / 2 + 3.5, 9.5);
      pen.text(op ? S.badge(op) : '–', M + 175, pen.y + h / 2 + 4.5, 12, g.color, true, 'center');
      pen.drawWrap(d, descX, pen.y + (h - d.height) / 2);
      pen.y += h; pen.line(M, pen.y, W - M, pen.y, LINE, 0.6);
    }
    pen.y += 3;
  }
  signature(pen, M);
  return toPdf(pen.finish(), 'Score NIHSS');
}

// ------------------------------------------------------------ EDSS

export function edssPdf(p, grades, flags, ambIndex, result) {
  const M = 40; const primary = '#00658E';
  const pen = new Pen((n) => "Kurtzke JF. Rating neurological impairment in multiple sclerosis: an expanded disability status scale. Neurology 1983;33:1444-52. Définitions des scores : EDMUS. Outil d'aide au calcul, ne remplace pas l'évaluation clinique. Page " + n + '.');
  pen.newPage(M);
  pen.round(M, pen.y, W - 2 * M, 62, 10, primary);
  pen.text('Évaluation EDSS', M + 16, pen.y + 30, 20, WHITE, true);
  pen.text('Expanded Disability Status Scale (Kurtzke)', M + 16, pen.y + 48, 10, '#D6ECFA');
  pen.y += 80;
  patientBlock(p, pen, M); pen.y += 30; pen.line(M, pen.y, W - M, pen.y); pen.y += 18;

  const col = S.edssColor(result.score); const r = 42; const y = pen.y;
  pen.circle(M + r, y + r, r, col);
  pen.text('EDSS', M + r, y + r - 12, 10, WHITE, false, 'center');
  pen.text(S.formatEdss(result.score), M + r, y + r + 18, 28, WHITE, true, 'center');
  const tx = M + 2 * r + 18;
  const desc = pen.wrap(S.describeEdss(result.score), 12.5, W - M - tx, true);
  pen.drawWrap(desc, tx, y + 8);
  const why = pen.wrap('Règle appliquée : ' + result.explanation, 10, W - M - tx, false, GREY);
  pen.drawWrap(why, tx, y + 14 + desc.height);
  pen.y += Math.max(2 * r, 14 + desc.height + why.height) + 16;

  { // échelle 0–10
    const rr = 10, x0 = M + rr, x1 = W - M - rr, cy = pen.y + 18;
    pen.line(x0, cy, x1, cy, LINE, 3);
    for (let i = 0; i <= 10; i++) {
      const x = x0 + ((x1 - x0) * i) / 10; pen.circle(x, cy, rr, S.edssColor(i)); pen.text(i, x, cy + 3.2, 9, WHITE, true, 'center');
    }
    const mx = x0 + ((x1 - x0) * result.score) / 10;
    pen.line(mx, cy - rr - 6, mx, cy + rr, INK, 1.5); pen.circle(mx, cy - rr - 8, 4.5, col);
    pen.y += 44;
  }
  const section = (t) => { pen.ensure(30); pen.text(t, M, pen.y + 12, 13, primary, true); pen.y += 22; };
  const row = (icon, title, score, note, text) => {
    const descX = M + 190; const d = pen.wrap(text, 9, W - M - descX, false, '#30363B');
    const h = Math.max(30, d.height + 10); pen.ensure(h);
    pen.icon(icon, M, pen.y + (h - 24) / 2, 24);
    pen.text(title, M + 32, pen.y + h / 2 + 4, 10.5, INK, true);
    pen.text(score, M + 140, pen.y + h / 2 + 5, 14, primary, true);
    if (note) pen.text(note, M + 140, pen.y + h / 2 + 15, 7.5, GREY);
    pen.drawWrap(d, descX, pen.y + (h - d.height) / 2);
    pen.y += h; pen.line(M, pen.y, W - M, pen.y, LINE, 0.8);
  };
  section('Systèmes fonctionnels');
  S.FS.forEach((fs, i) => {
    const conv = result.converted[i];
    let text = fs.grades[grades[i]];
    if (flags[i] && fs.flagLabel) text += '\n' + fs.flagLabel;
    row(fs.icon, fs.label, grades[i] + (flags[i] ? 'X' : ''), conv !== grades[i] ? 'converti : ' + conv : null, text);
  });
  pen.y += 12;
  section('Déambulation');
  const amb = S.AMBULATION[ambIndex];
  row(S.ambulationIcon(amb.min), 'Périmètre', amb.min === 0 ? '—' : '≥ ' + S.formatEdss(amb.min), null, amb.label + (amb.detail ? '\n' + amb.detail : ''));
  pen.ensure(70); pen.y += 14;
  signature(pen, M, 34);
  return toPdf(pen.finish(), 'Évaluation EDSS');
}

// ------------------------------------------------------------ Garches ou MG-ADL

export function mgPdf(p, a, scaleKey) {
  const M = 36; const sc = S.MG_SCALES[scaleKey]; const primary = sc.color;
  const pen = new Pen((n) => (scaleKey === 'GARCHES' ? S.MG_REF.GARCHES + ' 100 = force normale. ' : S.MG_REF.MGADL + ' Symptômes des 7 derniers jours rapportés par le patient, 0 = aucun symptôme. ') + "Outil d'aide au calcul, ne remplace pas l'évaluation clinique. Page " + n + '.');
  pen.newPage(M);
  pen.round(M, pen.y, W - 2 * M, 58, 10, primary);
  pen.text(sc.title, M + 16, pen.y + 28, 20, WHITE, true);
  pen.text(scaleKey === 'GARCHES' ? 'Myasthénie — évaluation de la force musculaire (0 à 100)' : 'Myasthenia Gravis Activities of Daily Living (0 à 24)', M + 16, pen.y + 45, 10, '#FFFFFFDD');
  pen.y += 74;
  patientBlock(p, pen, M); pen.y += 28; pen.line(M, pen.y, W - M, pen.y); pen.y += 14;

  const started = S.mgStarted(a, scaleKey); const total = S.mgTotal(a, scaleKey); const r = 36; const y = pen.y;
  const col = started ? S.mgScoreColor(scaleKey, total) : '#9E9EA8';
  pen.circle(M + r, y + r, r, col);
  pen.text(sc.short, M + r, y + r - 13, 9, WHITE, false, 'center');
  pen.text(started ? total : '–', M + r, y + r + 12, 26, WHITE, true, 'center');
  pen.text('/ ' + sc.max, M + r, y + r + 25, 8, WHITE, false, 'center');
  const tx = M + 2 * r + 12; const tw = W - M - tx - 8;
  pen.text(sc.title, tx, y + 14, 11, primary, true);
  let note = S.MG_INTERP[scaleKey];
  if (scaleKey === 'MGADL' && S.mgComplete(a, scaleKey) && S.mgAdlNote(total)) note += ' ' + S.mgAdlNote(total) + '.';
  const nl = pen.wrap(note, 8.5, tw, false, GREY); pen.drawWrap(nl, tx, y + 20);
  let ty = y + 23 + nl.height;
  const miss = S.mgUnanswered(a, scaleKey);
  if (!started) pen.text('Non réalisé', tx, ty + 9, 9, RED, true);
  else if (miss.length) pen.drawWrap(pen.wrap('Incomplet, non coté(s) : ' + miss.map((x) => x.code).join(', '), 8.5, tw, true, RED), tx, ty);
  pen.y += 2 * r + 18;

  pen.ensure(60);
  pen.round(M, pen.y, W - 2 * M, 19, 4, tint(primary, 0.13));
  pen.text(sc.title + (scaleKey === 'MGADL' ? ' (7 derniers jours, rapporté par le patient)' : ''), M + 8, pen.y + 13.5, 10.5, primary, true);
  pen.text(`${started ? total : '–'} / ${sc.max}`, W - M - 6, pen.y + 13.5, 10.5, primary, true, 'right');
  pen.y += 21;
  for (const it of S.mgItemsOf(scaleKey)) {
    const pts = S.mgItemPoints(a, it.key); const descX = M + 222;
    const d = pen.wrap(S.mgAnswerLabel(a, it.key) ?? 'Non coté', 8.5, W - M - 30 - descX, false, pts == null ? RED : '#30363B');
    const h = Math.max(19, d.height + 6); pen.ensure(h);
    pen.icon(it.icon, M + 4, pen.y + (h - 15) / 2, 15);
    pen.text(it.code, M + 24, pen.y + h / 2 + 3.5, 9.5, primary, true);
    pen.text(it.title, M + 48, pen.y + h / 2 + 3.5, 9.5);
    pen.drawWrap(d, descX, pen.y + (h - d.height) / 2);
    pen.text(pts ?? '–', W - M - 8, pen.y + h / 2 + 4.5, 12, pts == null ? '#9E9EA8' : primary, true, 'right');
    pen.y += h; pen.line(M, pen.y, W - M, pen.y, LINE, 0.6);
  }
  pen.y += 12;
  if (scaleKey === 'GARCHES') {
    pen.ensure(30);
    const ref = pen.wrap('Barré : 1 point / 10 s (15 = 150 s, 10 = 100 s, 5 = 50 s). Mingazzini : 1 point / 5 s (15 = 75 s, 10 = 50 s, 5 = 25 s).', 8, W - 2 * M, false, GREY);
    pen.drawWrap(ref, M, pen.y); pen.y += ref.height + 6;
  }
  signature(pen, M);
  return toPdf(pen.finish(), sc.title);
}

// ------------------------------------------------------------ Fichier PDF (une image JPEG par page)

function jpegBytes(cv) {
  const b64 = cv.toDataURL('image/jpeg', 0.9).split(',')[1];
  const bin = atob(b64); const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
const utf16Hex = (s) => '<FEFF' + [...s].map((ch) => { const c = ch.codePointAt(0); return c > 0xffff ? '003F' : c.toString(16).toUpperCase().padStart(4, '0'); }).join('') + '>';

export function toPdf(canvases, title) {
  const enc = new TextEncoder();
  const chunks = []; let length = 0; const offsets = [];
  const push = (x) => { const b = typeof x === 'string' ? enc.encode(x) : x; chunks.push(b); length += b.length; };
  const obj = (n, body) => { offsets[n] = length; push(`${n} 0 obj\n`); body(); push('\nendobj\n'); };
  const n = canvases.length;
  const pageIds = canvases.map((_, i) => 4 + i * 3);
  push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  obj(1, () => push('<< /Type /Catalog /Pages 2 0 R >>'));
  obj(2, () => push(`<< /Type /Pages /Kids [${pageIds.map((i) => `${i} 0 R`).join(' ')}] /Count ${n} >>`));
  const now = new Date(); const pad = (v) => String(v).padStart(2, '0');
  const date = `D:${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  obj(3, () => push(`<< /Title ${utf16Hex(title)} /Producer (Scores neuro) /CreationDate (${date}) >>`));
  canvases.forEach((cv, i) => {
    const pid = pageIds[i], cid = pid + 1, iid = pid + 2;
    const jpg = jpegBytes(cv);
    const content = `q ${W} 0 0 ${H} 0 0 cm /Im0 Do Q`;
    obj(pid, () => push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Im0 ${iid} 0 R >> >> /Contents ${cid} 0 R >>`));
    obj(cid, () => push(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`));
    obj(iid, () => {
      push(`<< /Type /XObject /Subtype /Image /Width ${cv.width} /Height ${cv.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`);
      push(jpg); push('\nendstream');
    });
  });
  const size = 4 + n * 3;
  const xref = length;
  let x = `xref\n0 ${size}\n0000000000 65535 f \n`;
  for (let k = 1; k < size; k++) x += String(offsets[k]).padStart(10, '0') + ' 00000 n \n';
  push(x + `trailer\n<< /Size ${size} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(chunks, { type: 'application/pdf' });
}
