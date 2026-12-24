// Scores neuro — interface. Une page par item, glissement ou toucher pour avancer,
// page de bilan et export PDF (EDSS, NIHSS, Garches, MG-ADL). Tout reste sur l'appareil.
import * as S from './scores.js';
import { ICONS } from './icons.js';
import { edssPdf, nihssPdf, mgPdf } from './pdf.js';

// ------------------------------------------------------------ Utilitaires

const ICON_URL = Object.fromEntries(Object.entries(ICONS).map(([k, v]) => [k, 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(v)]));
const img = (name, size) => `<img class="ic" src="${ICON_URL[name]}" width="${size}" height="${size}" alt="">`;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const alpha = (hex, a) => hex + Math.round(a * 255).toString(16).padStart(2, '0');
const grad = (c) => `background:linear-gradient(135deg, ${alpha(c, 0.3)}, ${alpha(c, 0.08)})`;

const PATH = {
  back: 'M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z',
  next: 'M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z',
  reset: 'M17.65 6.35A7.958 7.958 0 0 0 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08A5.99 5.99 0 0 1 12 18c-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z',
  share: 'M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92s2.92-1.31 2.92-2.92-1.31-2.92-2.92-2.92z',
  warn: 'M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z',
  play: 'M8 5v14l11-7z',
  check: 'M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z',
  chevron: 'M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z',
  save: 'M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z',
};
const svg = (name, extra = '') => `<svg viewBox="0 0 24 24" ${extra}><path d="${PATH[name]}"/></svg>`;

function toast(msg) {
  const t = document.createElement('div');
  t.className = 'toast'; t.textContent = msg; document.body.appendChild(t);
  setTimeout(() => t.remove(), 2200);
}

// ------------------------------------------------------------ État (réponses seulement, jamais l'identité)

const KEY = 'neuro-scores-v1';
let saved = {};
try { saved = JSON.parse(sessionStorage.getItem(KEY) || '{}'); } catch { saved = {}; }
const fresh = {
  EDSS: () => ({ grades: S.FS.map(() => 0), flags: S.FS.map(() => false), amb: 0, page: 0 }),
  NIHSS: () => ({ a: {}, page: 0 }),
  GARCHES: () => ({ a: {}, page: 0 }),
  MGADL: () => ({ a: {}, page: 0 }),
  ABCD2: () => ({ a: {} }),
  BODY: () => ({ h: '', w: '' }),
};
const store = {};
for (const k of Object.keys(fresh)) store[k] = { ...fresh[k](), ...(saved[k] || {}) };
const patients = {}; // identité pour le PDF : en mémoire seulement
const persist = () => { try { sessionStorage.setItem(KEY, JSON.stringify(store)); } catch { /* mode privé */ } };
function newPatient(test) {
  patients[test] = { lastName: '', firstName: '', birthDate: '', evaluationDate: S.todayIso(), evaluationTime: S.nowHhmm() };
}

// ------------------------------------------------------------ Accueil et navigation

const TESTS = [
  { id: 'NIHSS', title: 'Score NIHSS', sub: 'AVC · 0 à 42', domain: 'Neurovasculaire', color: '#3949AB', icon: 'nihss_body_right' },
  { id: 'ABCD2', title: 'Score ABCD2', sub: "AIT · risque d'AVC · 0 à 7", domain: 'Neurovasculaire', color: '#E65100', icon: 'tools_abcd2' },
  { id: 'EDSS', title: 'Score EDSS', sub: 'Handicap · 0 à 10 (EDMUS)', domain: 'Sclérose en plaques', color: '#00658E', icon: 'edss_walk' },
  { id: 'GARCHES', title: 'Score de Garches', sub: 'Force musculaire · 0 à 100', domain: 'Myasthénie', color: '#00796B', icon: 'mg_arm' },
  { id: 'MGADL', title: 'MG-ADL', sub: 'Vie quotidienne · 0 à 24', domain: 'Myasthénie', color: '#7B1FA2', icon: 'mg_a_ptosis' },
  { id: 'BODY', title: 'Surface corporelle · IMC', sub: 'Mosteller, Du Bois · OMS', domain: 'Calculs', color: '#00897B', icon: 'tools_body' },
];

const root = document.getElementById('app');
let current = null; // écran affiché : { id, cleanup }

function showHome() {
  stop();
  root.innerHTML = `<div class="screen">
    <header class="topbar"><h1>Scores neurologiques</h1></header>
    <div class="home">
      <p class="lead">Choisissez le test à réaliser</p>
      ${TESTS.map((t) => `<button class="test" data-open="${t.id}" style="${grad(t.color)}">
        <span class="round" style="border-color:${t.color}">${img(t.icon, 48)}</span>
        <span style="flex:1"><span class="k" style="color:${t.color}">${t.domain.toUpperCase()}</span><br>
        <span class="n">${t.title}</span><br><span class="d">${t.sub}</span></span>
        ${svg('chevron', `class="go" style="fill:${t.color}"`)}</button>`).join('')}
      <p class="refs">Outils d'aide au calcul, ne remplacent pas l'évaluation clinique. Les données restent sur l'appareil.</p>
    </div></div>`;
  root.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => {
    history.pushState({ test: b.dataset.open }, '', '#' + b.dataset.open.toLowerCase());
    openTest(b.dataset.open);
  }));
}

function stop() { if (current?.cleanup) current.cleanup(); current = null; }

function openTest(id) {
  stop();
  if (!patients[id]) newPatient(id);
  current = { id };
  ({ NIHSS: nihssScreen, EDSS: edssScreen, GARCHES: () => mgScreen('GARCHES'), MGADL: () => mgScreen('MGADL'), ABCD2: abcd2Screen, BODY: bodyScreen })[id]();
}

window.addEventListener('popstate', (e) => {
  const id = e.state?.test;
  if (id && fresh[id]) openTest(id); else showHome();
});
const goHome = () => { if (history.state?.test) history.back(); else showHome(); };

// ------------------------------------------------------------ Écran à pages (NIHSS, EDSS, myasthénie)

/**
 * def : title, accent, count, step(i) → {icon|text, color, label}, page(i) → html,
 * pill() → {t, v, s, color}, act(name, el, ui) → bool (true = déjà rafraîchi), reset(), exportPdf?
 */
function pagedScreen(def, state) {
  const n = def.count;
  root.innerHTML = `<div class="screen">
    <header class="topbar">
      <button class="iconbtn" data-act="back" aria-label="Accueil">${svg('back')}</button>
      <h1>${def.title}</h1>
      <button class="iconbtn" data-act="reset" aria-label="Nouveau patient">${svg('reset')}</button>
    </header>
    <nav class="steps"></nav>
    <main class="pager">${Array.from({ length: n }, (_, i) => `<section class="page" data-page="${i}"></section>`).join('')}</main>
    <footer class="bottombar">
      <button class="iconbtn" data-act="prev" aria-label="Précédent">${svg('back')}</button>
      <button class="pill" data-act="result"></button>
      <button class="iconbtn" data-act="next" aria-label="Suivant">${svg('next')}</button>
    </footer></div>`;
  const scr = root.firstElementChild;
  const pager = scr.querySelector('.pager');
  const steps = scr.querySelector('.steps');
  const pages = [...scr.querySelectorAll('.page')];
  const ui = { cur: Math.min(state.page || 0, n - 1) };

  function renderSteps() {
    steps.innerHTML = Array.from({ length: n }, (_, i) => {
      const s = def.step(i); const cur = i === ui.cur;
      const inner = s.icon ? img(s.icon, 30) : `<b style="color:${s.color}">${s.text}</b>`;
      return `<button class="step${cur ? ' cur' : ''}" data-act="goto" data-page="${i}">
        <span class="dot" style="${cur ? `background:${alpha(s.color, 0.22)};border-color:${s.color}` : `border-color:${alpha(s.color, 0.35)}`}">${inner}</span>
        <span class="lbl" style="${cur ? `color:${s.color}` : ''}">${s.label}</span></button>`;
    }).join('');
    const target = Math.max(0, ui.cur - 3) * 52;
    steps.scrollTo({ left: target, behavior: 'smooth' });
  }
  function renderBottom() {
    const p = def.pill();
    const pill = scr.querySelector('.pill');
    pill.style.background = p.color;
    pill.innerHTML = `<span class="t">${p.t}</span><span class="v">${p.v}</span><span class="s">${p.s || ''}</span>`;
    scr.querySelector('[data-act=prev]').disabled = ui.cur === 0;
    scr.querySelector('[data-act=next]').disabled = ui.cur === n - 1;
  }
  function refresh(only) {
    (only == null ? pages : [pages[only]]).forEach((el, i) => { el.innerHTML = def.page(only ?? i); });
    renderSteps(); renderBottom(); persist();
  }
  function goTo(i, smooth = true) {
    i = Math.max(0, Math.min(n - 1, i));
    pager.scrollTo({ left: i * pager.clientWidth, behavior: smooth ? 'smooth' : 'auto' });
    if (!smooth) setCur(i);
  }
  function setCur(i) {
    if (i === ui.cur) return;
    ui.cur = i; state.page = i; persist(); renderSteps(); renderBottom();
    def.onPage?.(i);
  }
  ui.goTo = goTo; ui.refresh = refresh;
  /** Passe à la page suivante après un court délai, si l'on est toujours sur la même page. */
  ui.advance = (from) => setTimeout(() => { if (ui.cur === from) goTo(from + 1); }, 320);

  let raf = 0;
  pager.addEventListener('scroll', () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => setCur(Math.round(pager.scrollLeft / Math.max(1, pager.clientWidth))));
  }, { passive: true });
  const onResize = () => { pager.scrollLeft = ui.cur * pager.clientWidth; };
  window.addEventListener('resize', onResize);

  scr.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act;
    if (act === 'back') return goHome();
    if (act === 'reset') { def.reset(); refresh(); return goTo(0, false); }
    if (act === 'prev') return goTo(ui.cur - 1);
    if (act === 'next') return goTo(ui.cur + 1);
    if (act === 'result') return goTo(n - 1);
    if (act === 'goto') return goTo(Number(el.dataset.page));
    if (act === 'export') return openExport(def.exportPdf);
    // L'item concerné est celui de la page qui porte le bouton, jamais une autre.
    const pg = el.closest('.page');
    def.act(act, el, ui, pg ? Number(pg.dataset.page) : ui.cur);
  });

  refresh();
  requestAnimationFrame(() => { pager.scrollLeft = ui.cur * pager.clientWidth; });
  current.cleanup = () => { window.removeEventListener('resize', onResize); def.cleanup?.(); };
  return ui;
}

const header = (icon, color, title, sub, kicker = '') => `<div class="header" style="${grad(color)}">
  <span class="round" style="border-color:${color}">${img(icon, 62)}</span>
  <div>${kicker ? `<div class="kicker" style="color:${color}">${kicker}</div>` : ''}<h2>${title}</h2><div class="sub">${sub}</div></div></div>`;

function optBtn(act, data, badgeText, label, sel, color, extra = '') {
  return `<button class="opt${sel ? ' sel' : ''}" data-act="${act}" ${data}
    style="${sel ? `background:${alpha(color, 0.14)};border-color:${color}` : ''}">
    <span class="badge${badgeText.length > 1 ? ' small' : ''}" style="border-color:${color};color:${color};${sel ? `background:${color}` : ''}">${badgeText}</span>
    <span class="txt">${label}</span>${extra}</button>`;
}
const warnCard = (text, page) => `<button class="warn" data-act="goto" data-page="${page}">${svg('warn')}<span>${text}</span></button>`;
const resultButtons = (color) => `<div class="btns">
  <button class="btn primary" data-act="export" style="background:${color}">${svg('share')}Exporter en PDF</button>
  <button class="btn tonal" data-act="reset">${svg('reset')}Nouveau patient</button></div>`;
const bigCircle = (color, t, v, s) => `<div class="big" style="background:radial-gradient(circle, ${alpha(color, 0.85)}, ${color})">
  <span class="t">${t}</span><span class="v">${v}</span><span class="s">${s}</span></div>`;

// ------------------------------------------------------------ EDSS

function edssScreen() {
  const st = store.EDSS;
  const AMB_PAGE = S.FS.length, RES = S.FS.length + 1;
  const res = () => S.computeEdss(st.grades, st.amb);
  pagedScreen({
    title: "Calcul de l'EDSS",
    count: RES + 1,
    step(i) {
      if (i < AMB_PAGE) { const fs = S.FS[i]; return { icon: fs.icon, color: fs.color, label: st.grades[i] + (st.flags[i] ? 'X' : '') }; }
      if (i === AMB_PAGE) { const a = S.AMBULATION[st.amb]; return { icon: S.ambulationIcon(a.min), color: '#546E7A', label: a.min === 0 ? 'SF' : S.formatEdss(a.min) }; }
      const r = res(); return { text: S.formatEdss(r.score), color: S.edssColor(r.score), label: 'EDSS' };
    },
    pill() { const r = res(); return { t: 'EDSS', v: S.formatEdss(r.score), color: S.edssColor(r.score) }; },
    page(i) {
      if (i < AMB_PAGE) {
        const fs = S.FS[i]; const g = st.grades[i]; const conv = S.convertedGrade(fs, g);
        let sub = `Score ${g}${st.flags[i] ? 'X' : ''}`;
        if (conv !== g) sub += `  →  ${conv} pour l'EDSS`;
        let h = header(fs.icon, fs.color, fs.title, sub, `Système fonctionnel ${i + 1} / ${S.FS.length}`);
        h += fs.grades.map((txt, k) => optBtn('edss-grade', `data-g="${k}"`, String(k), txt, k === g, fs.color)).join('');
        if (fs.flagLabel) {
          h += `<label class="check"><input type="checkbox" data-act="edss-flag" ${st.flags[i] ? 'checked' : ''}>${fs.flagLabel} (sans effet sur le score)</label>`;
        }
        if (fs.key === 'VISUAL' || fs.key === 'BOWEL_BLADDER') {
          const c = fs.key === 'VISUAL' ? '1→1, 2-3→2, 4-5→3, 6→4' : '1→1, 2→2, 3-4→3, 5→4, 6→5';
          h += `<p class="small">Conversion de Kurtzke pour le calcul de l'EDSS : ${c}</p>`;
        }
        return h;
      }
      if (i === AMB_PAGE) {
        return header('edss_walk', '#546E7A', 'Déambulation', 'Périmètre de marche et autonomie') +
          S.AMBULATION.map((a, k) => optBtn('edss-amb', `data-k="${k}"`, a.min === 0 ? 'SF' : S.formatEdss(a.min),
            `${a.label}${a.detail ? `<small>${a.detail}</small>` : ''}`, k === st.amb, '#546E7A', img(S.ambulationIcon(a.min), 40))).join('');
      }
      const r = res(); const c = S.edssColor(r.score);
      let h = bigCircle(c, 'EDSS', S.formatEdss(r.score), '/ 10');
      h += `<p class="sevlabel" style="font-size:18px">${S.describeEdss(r.score)}</p>`;
      h += `<p class="small center">Règle appliquée : ${r.explanation}</p>`;
      h += edssBar(r.score);
      h += S.FS.map((fs, k) => {
        const conv = r.converted[k];
        return `<button class="row" data-act="goto" data-page="${k}">
          <span class="mini" style="border-color:${fs.color}">${img(fs.icon, 26)}</span>
          <span class="main">${fs.label}<small>${fs.grades[st.grades[k]]}</small></span>
          <span class="val" style="color:${fs.color}">${st.grades[k]}${st.flags[k] ? 'X' : ''}${conv !== st.grades[k] ? `<small style="font-size:12px;color:var(--on-var)"> → ${conv}</small>` : ''}</span></button>`;
      }).join('');
      const a = S.AMBULATION[st.amb];
      h += `<button class="row" data-act="goto" data-page="${AMB_PAGE}">
        <span class="mini" style="border-color:#546E7A">${img(S.ambulationIcon(a.min), 26)}</span>
        <span class="main">Déambulation<small>${a.label}</small></span>
        <span class="val" style="color:#546E7A">${a.min === 0 ? 'SF' : '≥ ' + S.formatEdss(a.min)}</span></button>`;
      h += resultButtons('#00658E');
      h += `<p class="refs">Kurtzke JF, Neurology 1983;33:1444-52. Définitions : EDMUS. Outil d'aide au calcul, ne remplace pas l'évaluation clinique.</p>`;
      return h;
    },
    act(name, el, ui, page) {
      if (name === 'edss-grade') { st.grades[page] = Number(el.dataset.g); ui.refresh(); ui.advance(page); }
      if (name === 'edss-flag') { st.flags[page] = el.checked; ui.refresh(); }
      if (name === 'edss-amb') { st.amb = Number(el.dataset.k); ui.refresh(); ui.advance(page); }
    },
    reset() { Object.assign(st, fresh.EDSS()); newPatient('EDSS'); },
    exportPdf: { test: 'EDSS', prefix: 'EDSS', title: 'le compte rendu EDSS', build: (p) => edssPdf(p, st.grades, st.flags, st.amb, res()) },
  }, st);
}

function edssBar(score) {
  const nums = Array.from({ length: 11 }, (_, i) => `<span class="n" style="left:${i * 10}%;background:${S.edssColor(i)}">${i}</span>`).join('');
  return `<div class="edssbar"><div class="line"></div>${nums}<div class="mark" style="left:${score * 10}%;background:${S.edssColor(score)}"></div></div>`;
}

// ------------------------------------------------------------ NIHSS

function nihssScreen() {
  const st = store.NIHSS;
  const G = S.NIHSS_GROUPS; const RES = G.length;
  const gPts = (g) => g.items.reduce((s, k) => s + S.nihssPoints(st.a, k), 0);
  const gDone = (g) => g.items.every((k) => k in st.a);
  const ptsLabel = (g) => (g.items.some((k) => k in st.a) ? gPts(g) + (gDone(g) ? '' : '…') : '–');
  pagedScreen({
    title: 'Score NIHSS',
    count: RES + 1,
    step(i) {
      if (i < RES) { const g = G[i]; return { icon: g.icon, color: g.color, label: (g.short ? g.short + ' ' : '') + ptsLabel(g) }; }
      const t = S.nihssTotal(st.a); return { text: t, color: S.severityOf(t).color, label: 'total' };
    },
    pill() { const t = S.nihssTotal(st.a); const s = S.severityOf(t); return { t: 'NIHSS', v: t, s: s.label, color: s.color }; },
    page(i) {
      if (i < RES) {
        const g = G[i];
        const max = g.items.reduce((s, k) => s + S.NIHSS[k].max, 0);
        let h = header(g.icon, g.color, g.title, `Items ${g.items.map((k) => S.NIHSS[k].code).join(', ')} · ${gPts(g)} / ${max}`);
        for (const k of g.items) {
          const it = S.NIHSS[k];
          h += `<div class="itemtitle"><span class="chip" style="background:${g.color}">${it.code}</span><h3>${it.title}</h3>${g.items.length > 1 && it.icon ? img(it.icon, 34) : ''}</div>`;
          h += `<p class="hint">${it.hint}</p>`;
          if ((k === 'SENSORY' || k === 'LANGUAGE') && S.nihssOption(st.a, 'LOC')?.score === 3) {
            h += `<p class="note" style="color:var(--error)">Coté d'office : patient dans le coma (1a = 3)</p>`;
          }
          h += it.options.map((op, j) => optBtn('n-sel', `data-k="${k}" data-i="${j}"`, S.badge(op), op.label, st.a[k] === j, g.color)).join('');
        }
        return h;
      }
      const t = S.nihssTotal(st.a); const sev = S.severityOf(t);
      let h = bigCircle(sev.color, 'NIHSS', t, '/ 42');
      h += `<p class="sevlabel" style="color:${sev.color}">${sev.label}</p><p class="small center">Mineur 1–4 · modéré 5–15 · sévère 16–20 · grave &gt; 20</p>`;
      h += sevBar(t);
      const un = S.nihssUnanswered(st.a);
      if (un.length) h += warnCard(`${un.length} item(s) non coté(s) : ${un.map((x) => x.code).join(', ')}. Touchez pour compléter.`, G.indexOf(S.nihssGroupOf(un[0].key)));
      h += S.NIHSS_ITEMS.map((it) => {
        const g = S.nihssGroupOf(it.key); const op = S.nihssOption(st.a, it.key);
        return `<button class="row" data-act="goto" data-page="${G.indexOf(g)}">
          <span class="mini" style="border-color:${g.color}">${img(it.icon || g.icon, 26)}</span>
          <span class="code" style="color:${g.color}">${it.code}</span><span class="main">${it.title}</span>
          <span class="val" style="color:${op ? g.color : 'var(--outline)'}">${op ? S.badge(op) : '–'}</span></button>`;
      }).join('');
      h += resultButtons('#3949AB');
      h += `<p class="refs">NIH Stroke Scale, NINDS (2025). UN (amputation, arthrodèse, intubation) compté 0. Outil d'aide au calcul, ne remplace pas l'évaluation clinique.</p>`;
      return h;
    },
    act(name, el, ui, page) {
      if (name !== 'n-sel') return;
      // Toujours repartir de l'état courant : chaque item est indépendant.
      st.a = S.nihssSelect(st.a, el.dataset.k, Number(el.dataset.i));
      ui.refresh();
      if (page < RES && gDone(G[page])) ui.advance(page);
    },
    reset() { Object.assign(st, fresh.NIHSS()); newPatient('NIHSS'); },
    exportPdf: { test: 'NIHSS', prefix: 'NIHSS', title: 'le compte rendu NIHSS', build: (p) => nihssPdf(p, st.a) },
  }, st);
}

function sevBar(total) {
  const b = [0, 0.5, 4.5, 15.5, 20.5, 42];
  const segs = S.SEVERITY.map((s, i) => `<div class="seg" style="left:${(b[i] / 42) * 100}%;width:${((b[i + 1] - b[i]) / 42) * 100}%;background:${s.color};${i === 0 ? 'border-radius:4px 0 0 4px' : ''}${i === 4 ? 'border-radius:0 4px 4px 0' : ''}"></div>`).join('');
  const ticks = [0, 5, 16, 21, 42].map((v) => `<span class="tick" style="left:${(v / 42) * 100}%">${v}</span>`).join('');
  return `<div class="sevbar">${segs}${ticks}<div class="mark" style="left:${(total / 42) * 100}%"></div></div>`;
}

// ------------------------------------------------------------ Myasthénie (Garches ou MG-ADL)

const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

function mgScreen(scaleKey) {
  const st = store[scaleKey];
  const sc = S.MG_SCALES[scaleKey];
  const items = S.mgItemsOf(scaleKey); const RES = items.length;
  const chrono = {}; // { KEY: { seconds, running, start } }
  let timer = 0;
  const ch = (it) => (chrono[it.key] ??= { seconds: st.a[it.key] ?? 0, running: false, start: 0 });

  function chronoHtml(it) {
    const c = ch(it); const pts = S.mgPoints(it, c.seconds); const rec = st.a[it.key];
    return `<div class="chrono" style="background:${alpha(sc.color, 0.08)};border-color:${alpha(sc.color, 0.5)}">
      <div class="time" style="color:${sc.color}"><span data-c="time">${mmss(c.seconds)}</span> <small data-c="sec">(${c.seconds} s)</small></div>
      <div class="pts"><span data-c="pts">${pts}</span> / 15 points</div>
      <div class="progress"><div data-c="bar" style="width:${(c.seconds / it.maxSeconds) * 100}%;background:${sc.color}"></div></div>
      <div class="small">1 point par ${it.secondsPerPoint} s · maximum ${mmss(it.maxSeconds)} (${it.maxSeconds} s)</div>
      <div class="row2">
        <button class="btn primary" data-act="c-toggle" style="background:${c.running ? '#E53935' : sc.color}">${svg(c.running ? 'check' : 'play')}${c.running ? 'Arrêter' : c.seconds > 0 ? 'Reprendre' : 'Démarrer'}</button>
        <button class="btn outline" data-act="c-reset">${svg('reset')}Remise à 0</button>
      </div>
      <div class="small">Correction manuelle</div>
      <div class="adj">${[-10, -1, 1, 10].map((d) => `<button data-act="c-adj" data-d="${d}">${d > 0 ? '+' : '−'}${Math.abs(d)} s</button>`).join('')}</div>
    </div>
    <button class="btn primary block" data-act="c-valid" style="background:${sc.color}">Valider <span data-c="vs">${c.seconds}</span> s → <span data-c="vp">${pts}</span> point(s) et continuer</button>
    <div style="height:8px"></div>
    ${optBtn('c-impossible', '', '0', 'Impossible', rec === 0, sc.color)}
    ${rec != null ? `<p class="recorded" style="color:${sc.color}">Enregistré : ${S.mgAnswerLabel(st.a, it.key)} → ${S.mgPoints(it, rec)} point(s)</p>` : ''}`;
  }
  /** Mise à jour du chronomètre sans recréer ses boutons (un toucher n'est jamais perdu). */
  function updateChrono(ui, it) {
    const page = ui.pageEl(items.indexOf(it)); if (!page) return;
    const c = ch(it); const pts = S.mgPoints(it, c.seconds);
    const set = (k, v) => { const e = page.querySelector(`[data-c=${k}]`); if (e) e.textContent = v; };
    set('time', mmss(c.seconds)); set('sec', `(${c.seconds} s)`); set('pts', pts); set('vs', c.seconds); set('vp', pts);
    const bar = page.querySelector('[data-c=bar]'); if (bar) bar.style.width = `${(c.seconds / it.maxSeconds) * 100}%`;
  }

  const ui = pagedScreen({
    title: sc.bar,
    count: RES + 1,
    step(i) {
      if (i < RES) { const it = items[i]; const p = S.mgItemPoints(st.a, it.key); return { icon: it.icon, color: sc.color, label: it.code + (p != null ? ' ·' + p : '') }; }
      return { icon: 'mg_result', color: sc.color, label: 'bilan' };
    },
    pill() {
      const started = S.mgStarted(st.a, scaleKey); const t = S.mgTotal(st.a, scaleKey);
      return { t: sc.short, v: started ? t : '–', s: `/${sc.max}` + (started && !S.mgComplete(st.a, scaleKey) ? '…' : ''), color: started ? S.mgScoreColor(scaleKey, t) : 'var(--outline)' };
    },
    page(i) {
      if (i < RES) {
        const it = items[i];
        let h = header(it.icon, sc.color, it.title, `Item ${i + 1} / ${RES} · 0 à ${it.max} points`, `${sc.title} · ${it.code}`);
        if (scaleKey === 'MGADL' && i === 0) h += `<p class="note" style="color:${sc.color}">MG-ADL : questionnaire rempli avec le patient, sur les symptômes des 7 derniers jours.</p>`;
        if (it.hint) h += `<p class="hint">${it.hint}</p>`;
        if (it.timed) return h + chronoHtml(it);
        return h + it.options.map((op, j) => optBtn('mg-sel', `data-i="${j}"`, String(op.points), op.label, st.a[it.key] === j, sc.color)).join('');
      }
      const started = S.mgStarted(st.a, scaleKey); const t = S.mgTotal(st.a, scaleKey);
      const c = started ? S.mgScoreColor(scaleKey, t) : '#9E9EA8';
      let h = bigCircle(c, sc.short, started ? t : '–', `/ ${sc.max}`);
      h += `<p class="small center">${scaleKey === 'GARCHES' ? '100 = normal' : '0 = normal'}</p>`;
      h += `<p class="small">• ${S.MG_INTERP[scaleKey]}</p>`;
      const note = scaleKey === 'MGADL' && S.mgComplete(st.a, scaleKey) ? S.mgAdlNote(t) : null;
      if (note) h += `<p class="small" style="font-weight:600;color:${sc.color}">• ${note}</p>`;
      h += `<div class="sechead" style="background:${alpha(sc.color, 0.15)};color:${sc.color}"><span>${sc.title}</span><span>${started ? `${t} / ${sc.max}` : 'non réalisé'}</span></div>`;
      const miss = S.mgUnanswered(st.a, scaleKey);
      if (miss.length) h += warnCard(`${miss.length} item(s) non coté(s) : ${miss.map((x) => x.code).join(', ')}. Score incomplet. Touchez pour compléter.`, items.indexOf(miss[0]));
      h += items.map((it, k) => {
        const p = S.mgItemPoints(st.a, it.key);
        return `<button class="row" data-act="goto" data-page="${k}">
          <span class="mini" style="border-color:${sc.color}">${img(it.icon, 26)}</span>
          <span class="main"><b>${it.code}</b>&nbsp; ${it.title}<small style="${p == null ? 'color:var(--error)' : ''}">${S.mgAnswerLabel(st.a, it.key) ?? 'Non coté'}</small></span>
          <span class="val" style="color:${p == null ? 'var(--outline)' : sc.color}">${p ?? '–'}</span></button>`;
      }).join('');
      h += resultButtons(sc.color);
      h += `<p class="refs">${S.MG_REF[scaleKey]} Outil d'aide au calcul, ne remplace pas l'évaluation clinique.</p>`;
      return h;
    },
    act(name, el, ui, page) {
      const it = items[page]; if (!it) return;
      const set = (v, advance) => { st.a = { ...st.a, [it.key]: v }; ui.refresh(); if (advance) ui.advance(page); };
      if (name === 'mg-sel') return set(Number(el.dataset.i), true);
      const c = ch(it);
      const halt = () => { if (c.running) { c.running = false; syncTimer(); } };
      if (name === 'c-toggle') {
        if (c.running) { halt(); set(c.seconds, false); } else {
          if (c.seconds >= it.maxSeconds) c.seconds = 0;
          c.running = true; c.start = performance.now() - c.seconds * 1000; syncTimer(); ui.refresh(page);
        }
      }
      if (name === 'c-reset') { halt(); c.seconds = 0; ui.refresh(page); }
      if (name === 'c-adj') { halt(); c.seconds = Math.max(0, Math.min(it.maxSeconds, c.seconds + Number(el.dataset.d))); ui.refresh(page); }
      if (name === 'c-valid') { halt(); set(c.seconds, true); }
      if (name === 'c-impossible') { halt(); c.seconds = 0; set(0, true); }
    },
    reset() {
      Object.values(chrono).forEach((c) => { c.running = false; }); syncTimer();
      for (const k of Object.keys(chrono)) delete chrono[k];
      Object.assign(st, fresh[scaleKey]()); newPatient(scaleKey);
    },
    cleanup() { clearInterval(timer); timer = 0; },
    exportPdf: { test: scaleKey, prefix: sc.short, title: 'le compte rendu ' + sc.short, build: (p) => mgPdf(p, st.a, scaleKey) },
  }, st);
  ui.pageEl = (i) => root.querySelector(`.page[data-page="${i}"]`);

  function syncTimer() {
    const any = Object.values(chrono).some((c) => c.running);
    if (any && !timer) timer = setInterval(tick, 100);
    if (!any && timer) { clearInterval(timer); timer = 0; }
  }
  function tick() {
    for (const it of items.filter((x) => x.timed)) {
      const c = chrono[it.key]; if (!c?.running) continue;
      const s = Math.min(it.maxSeconds, Math.floor((performance.now() - c.start) / 1000));
      if (s !== c.seconds) { c.seconds = s; updateChrono(ui, it); }
      if (s >= it.maxSeconds) { // maximum atteint : 15 points, enregistré
        c.running = false; syncTimer();
        st.a = { ...st.a, [it.key]: it.maxSeconds }; ui.refresh();
        if (navigator.vibrate) navigator.vibrate(200);
      }
    }
  }
}

// ------------------------------------------------------------ Écran simple (ABCD2, surface corporelle)

function simpleScreen(title, onReset) {
  root.innerHTML = `<div class="screen">
    <header class="topbar">
      <button class="iconbtn" data-act="back" aria-label="Accueil">${svg('back')}</button>
      <h1>${title}</h1>
      <button class="iconbtn" data-act="reset" aria-label="Nouveau patient">${svg('reset')}</button>
    </header>
    <main class="single"></main><footer class="bottombar"></footer></div>`;
  const scr = root.firstElementChild;
  scr.querySelector('[data-act=back]').addEventListener('click', goHome);
  scr.querySelector('[data-act=reset]').addEventListener('click', onReset);
  return { scr, main: scr.querySelector('.single'), bottom: scr.querySelector('.bottombar') };
}

function abcd2Screen() {
  const st = store.ABCD2; const C = '#E65100';
  const { scr, main, bottom } = simpleScreen('Score ABCD2', () => { st.a = {}; render(); main.scrollTop = 0; });
  function render() {
    let h = header('tools_abcd2', C, 'ABCD2', "Risque d'AVC après un accident ischémique transitoire · 0 à 7");
    for (const it of S.ABCD2_ITEMS) {
      h += `<div class="itemtitle"><span class="letter" style="background:${C}">${it.letter}</span><h3>${it.title}</h3></div>`;
      h += it.options.map((op, j) => optBtn('ab-sel', `data-k="${it.key}" data-i="${j}"`, String(op.points), op.label, st.a[it.key] === j, C)).join('');
    }
    h += `<div class="card"><b>Risque d'AVC</b><table class="risk"><tr><th>Score</th><th></th><th>2 jours</th><th>7 jours</th><th>90 jours</th></tr>
      ${S.ABCD2_RISK.map((r) => `<tr><td style="color:${r.color};font-weight:700">${r.range}</td><td style="color:${r.color}">${r.short}</td><td>${r.day2}</td><td>${r.day7}</td><td>${r.day90}</td></tr>`).join('')}</table></div>`;
    h += `<p class="refs">Johnston SC et al., Lancet 2007;369:283-92. Risque d'AVC à 2, 7 et 90 jours dans les cohortes de validation. Outil d'aide à la décision, ne remplace pas l'évaluation clinique.</p>`;
    main.innerHTML = h;
    const t = S.abcd2Total(st.a); const done = S.abcd2Complete(st.a); const r = S.abcd2Risk(t);
    const missing = S.ABCD2_ITEMS.length - Object.keys(st.a).length;
    bottom.innerHTML = `<div class="pill" style="background:${done ? r.color : 'var(--outline)'};justify-content:flex-start;align-items:center;gap:12px;padding:8px 16px">
      <span><span class="t">ABCD2 </span><span class="v">${t}</span><span class="s"> / 7</span></span>
      <span style="display:flex;flex-direction:column;min-width:0;white-space:normal;line-height:1.3">${done
        ? `<b>${r.label}</b><span style="font-size:12.5px">AVC à 2 j : ${r.day2} · 7 j : ${r.day7} · 90 j : ${r.day90}</span>`
        : `<b>${missing} item(s) à coter</b>`}</span></div>`;
    persist();
  }
  main.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act=ab-sel]'); if (!el) return;
    st.a = { ...st.a, [el.dataset.k]: Number(el.dataset.i) }; // chaque item est indépendant
    render();
  });
  render();
}

function bodyScreen() {
  const st = store.BODY; const C = '#00897B';
  const { main, bottom } = simpleScreen('Surface corporelle · IMC', () => { st.h = ''; st.w = ''; build(); });
  bottom.innerHTML = `<p class="small center" style="flex:1;margin:0">Calcul seul, sans export. Formules de l'adulte.</p>`;
  function build() {
    main.innerHTML = header('tools_body', C, 'Surface corporelle et IMC', 'Taille en cm, poids en kg') +
      `<div class="fields">
        <label class="field">Taille<span class="box" id="hb"><input id="h" inputmode="decimal" autocomplete="off" value="${esc(st.h)}" aria-label="Taille en cm"><span class="unit">cm</span></span></label>
        <label class="field">Poids<span class="box" id="wb"><input id="w" inputmode="decimal" autocomplete="off" value="${esc(st.w)}" aria-label="Poids en kg"><span class="unit">kg</span></span></label>
      </div><div id="res"></div>
      <p class="refs">Mosteller RD, N Engl J Med 1987;317:1098 : √(taille × poids / 3600). Du Bois D, Du Bois EF, Arch Intern Med 1916 : 0,007184 × poids^0,425 × taille^0,725. IMC = poids / taille² ; classes de l'OMS chez l'adulte.</p>`;
    main.querySelector('#h').addEventListener('input', (e) => { st.h = e.target.value.slice(0, 6); update(); });
    main.querySelector('#w').addEventListener('input', (e) => { st.w = e.target.value.slice(0, 6); update(); });
    update();
  }
  function update() {
    const h = S.parseNumber(st.h); const w = S.parseNumber(st.w);
    main.querySelector('#hb').classList.toggle('err', st.h !== '' && (h == null || h < 50 || h > 250));
    main.querySelector('#wb').classList.toggle('err', st.w !== '' && (w == null || w < 2 || w > 400));
    const res = main.querySelector('#res');
    if (!S.bodyValid(h, w)) { res.innerHTML = '<p class="small" style="font-size:15px;margin:14px 4px">Saisissez la taille (50 à 250 cm) et le poids (2 à 400 kg).</p>'; persist(); return; }
    const b = S.bmi(h, w); const cls = S.bmiClass(b);
    const card = (title, value, unit, color, detail) => `<div class="result" style="border-color:${color};background:${alpha(color, 0.12)}">
      <div class="l"><small>${title}</small><b style="color:${color}">${detail}</b></div><span class="v" style="color:${color}">${value}</span><span class="u">${unit}</span></div>`;
    res.innerHTML = card('Surface corporelle (Mosteller)', S.fr(S.bsaMosteller(h, w), 2), 'm²', C, `Du Bois : ${S.fr(S.bsaDuBois(h, w), 2)} m²`) +
      card('Indice de masse corporelle', S.fr(b, 1), 'kg/m²', cls.color, cls.label) +
      `<div class="card"><b>Classification OMS (adulte)</b>${S.BMI_CLASSES.map((c) => `<div class="bmirow" style="${c === cls ? `background:${alpha(c.color, 0.18)};font-weight:700` : ''}"><i style="background:${c.color}"></i><span>${c.range}</span><span>${c.label}</span></div>`).join('')}</div>`;
    persist();
  }
  build();
}

// ------------------------------------------------------------ Export PDF

function openExport(cfg) {
  const p = patients[cfg.test];
  const ov = document.createElement('div');
  ov.className = 'overlay';
  ov.innerHTML = `<div class="sheet" role="dialog" aria-label="Exporter en PDF">
    <h2>Exporter en PDF</h2>
    <div class="grp">Identité du patient (facultatif)</div>
    <label for="ln">Nom</label><input id="ln" autocomplete="off" autocapitalize="characters" value="${esc(p.lastName)}">
    <label for="fn">Prénom</label><input id="fn" autocomplete="off" autocapitalize="words" value="${esc(p.firstName)}">
    <label for="bd">Date de naissance</label><input id="bd" type="date" min="1900-01-01" max="${S.todayIso()}" value="${esc(p.birthDate)}">
    <div class="grp">Évaluation</div>
    <div class="two"><div><label for="ed">Date</label><input id="ed" type="date" value="${esc(p.evaluationDate)}"></div>
    <div><label for="et">Heure</label><input id="et" type="time" value="${esc(p.evaluationTime)}"></div></div>
    <div class="actions">
      <button class="btn" data-x="cancel">Annuler</button>
      <button class="btn outline" data-x="save">${svg('save')}Enregistrer</button>
      <button class="btn primary" data-x="share">${svg('share')}Partager</button>
    </div>
    <p class="privacy">Le PDF est créé sur l'appareil ; rien n'est envoyé sur Internet. L'identité n'est pas conservée après la fermeture de l'application.</p>
  </div>`;
  document.body.appendChild(ov);
  const read = () => {
    p.lastName = ov.querySelector('#ln').value; p.firstName = ov.querySelector('#fn').value;
    p.birthDate = ov.querySelector('#bd').value;
    p.evaluationDate = ov.querySelector('#ed').value || S.todayIso();
    p.evaluationTime = ov.querySelector('#et').value || S.nowHhmm();
  };
  const close = () => ov.remove();
  ov.addEventListener('click', async (e) => {
    if (e.target === ov) return close();
    const x = e.target.closest('[data-x]')?.dataset.x; if (!x) return;
    if (x === 'cancel') return close();
    read();
    let blob;
    try { blob = cfg.build(p); } catch (err) { toast('Erreur : ' + err.message); return; }
    const name = S.pdfFileName(cfg.prefix, p);
    const file = new File([blob], name, { type: 'application/pdf' });
    if (x === 'share' && navigator.canShare?.({ files: [file] })) {
      // Appelé directement dans le geste de l'utilisateur (le PDF est construit sans attente).
      try { await navigator.share({ files: [file], title: name.replace(/_/g, ' ').replace(/\.pdf$/, '') }); close(); } catch (err) { if (err.name !== 'AbortError') toast('Partage impossible : ' + err.message); }
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    toast(x === 'share' ? 'Partage non disponible : PDF téléchargé' : 'PDF enregistré');
    close();
  });
}

// ------------------------------------------------------------ Démarrage

const start = history.state?.test;
if (start && fresh[start]) openTest(start); else { history.replaceState(null, '', location.pathname + location.search); showHome(); }

if ('serviceWorker' in navigator && window.isSecureContext) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
