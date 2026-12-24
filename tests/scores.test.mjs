// Mêmes cas que les tests de l'application Android. Lancer : node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../js/scores.js';

const FSI = Object.fromEntries(S.FS.map((f, i) => [f.key, i]));
const AMB = { UNRESTRICTED: 0, M300: 1, M200: 2, M100: 3, UNILATERAL: 4, BILATERAL: 5, WHEELCHAIR: 6, WHEELCHAIR_HELP: 7 };
function edss(amb = 'UNRESTRICTED', g = {}) {
  const grades = S.FS.map(() => 0);
  for (const [k, v] of Object.entries(g)) grades[FSI[k]] = v;
  return S.computeEdss(grades, AMB[amb]).score;
}

test('EDSS : paliers des systèmes fonctionnels', () => {
  assert.equal(edss(), 0);
  assert.equal(edss(undefined, { CEREBRAL: 1 }), 0);
  assert.equal(edss(undefined, { PYRAMIDAL: 1 }), 1.0);
  assert.equal(edss(undefined, { PYRAMIDAL: 1, SENSORY: 1 }), 1.5);
  assert.equal(edss(undefined, { CEREBELLAR: 2, SENSORY: 1 }), 2.0);
  assert.equal(edss(undefined, { CEREBELLAR: 2, SENSORY: 2 }), 2.5);
  assert.equal(edss(undefined, { CEREBELLAR: 2, SENSORY: 2, PYRAMIDAL: 2 }), 3.0);
  assert.equal(edss(undefined, { PYRAMIDAL: 3 }), 3.0);
  assert.equal(edss(undefined, { PYRAMIDAL: 3, SENSORY: 2 }), 3.5);
  assert.equal(edss(undefined, { PYRAMIDAL: 3, SENSORY: 3 }), 3.5);
  assert.equal(edss(undefined, { PYRAMIDAL: 2, SENSORY: 2, CEREBELLAR: 2, BRAINSTEM: 2, CEREBRAL: 2 }), 3.5);
  assert.equal(edss(undefined, { PYRAMIDAL: 4, SENSORY: 1 }), 4.0);
  assert.equal(edss(undefined, { PYRAMIDAL: 4, SENSORY: 2 }), 4.5);
  assert.equal(edss(undefined, { PYRAMIDAL: 5 }), 5.0);
});
test('EDSS : conversions de Kurtzke', () => {
  assert.equal(edss(undefined, { VISUAL: 3 }), 2.0);
  assert.equal(edss(undefined, { VISUAL: 5 }), 3.0);
  assert.equal(edss(undefined, { VISUAL: 6 }), 4.0);
  assert.equal(edss(undefined, { BOWEL_BLADDER: 4 }), 3.0);
  assert.equal(edss(undefined, { BOWEL_BLADDER: 5 }), 4.0);
  assert.equal(edss(undefined, { BOWEL_BLADDER: 6 }), 5.0);
});
test('EDSS : déambulation', () => {
  assert.equal(edss('M300', { PYRAMIDAL: 2 }), 4.5);
  assert.equal(edss('M200'), 5.0);
  assert.equal(edss('UNILATERAL', { PYRAMIDAL: 5 }), 6.0);
  assert.equal(edss('BILATERAL'), 6.5);
  assert.equal(edss('WHEELCHAIR_HELP'), 7.5);
  assert.equal(edss('M300', { PYRAMIDAL: 5 }), 5.0);
  assert.equal(S.formatEdss(4.5), '4,5'); assert.equal(S.formatEdss(0), '0'); assert.equal(S.formatEdss(10), '10');
  assert.ok(S.describeEdss(4.5).startsWith('Autonome'));
});

const nAns = (pairs) => pairs.reduce((a, [k, s]) => S.nihssSelect(a, k, S.NIHSS[k].options.findIndex((o) => o.score === s)), {});
test('NIHSS : structure et total', () => {
  assert.equal(S.NIHSS_ITEMS.length, 15);
  assert.equal(S.NIHSS_ITEMS.reduce((s, it) => s + it.max, 0), 42);
  const a = nAns(S.NIHSS_ITEMS.map((it) => [it.key, 0]));
  assert.equal(S.nihssTotal(a), 0); assert.equal(S.severityOf(0).key, 'NONE'); assert.equal(S.nihssUnanswered(a).length, 0);
  // chaque item sur exactement une page
  for (const it of S.NIHSS_ITEMS) assert.equal(S.NIHSS_GROUPS.filter((g) => g.items.includes(it.key)).length, 1);
});
test('NIHSS : UN compté 0, coma, cas typique', () => {
  let a = S.nihssSelect({}, 'ARM_LEFT', S.NIHSS.ARM_LEFT.options.findIndex((o) => o.score == null));
  a = S.nihssSelect(a, 'DYSARTHRIA', S.NIHSS.DYSARTHRIA.options.findIndex((o) => o.score == null));
  assert.equal(S.nihssTotal(a), 0); assert.equal(S.badge(S.nihssOption(a, 'ARM_LEFT')), 'UN');
  const c = nAns([['LOC', 3]]);
  assert.equal(S.nihssPoints(c, 'SENSORY'), 2); assert.equal(S.nihssPoints(c, 'LANGUAGE'), 3); assert.equal(S.nihssTotal(c), 8);
  const h = nAns([['FACIAL', 2], ['ARM_RIGHT', 3], ['LEG_RIGHT', 2], ['LANGUAGE', 2], ['QUESTIONS', 1], ['SENSORY', 1]]);
  assert.equal(S.nihssTotal(h), 11); assert.equal(S.severityOf(11).key, 'MODERATE');
});
test('NIHSS : bornes de gravité et indépendance des items', () => {
  const exp = { 0: 'NONE', 1: 'MINOR', 4: 'MINOR', 5: 'MODERATE', 15: 'MODERATE', 16: 'SEVERE', 20: 'SEVERE', 21: 'GRAVE', 42: 'GRAVE' };
  for (const [t, k] of Object.entries(exp)) assert.equal(S.severityOf(Number(t)).key, k);
  let a = {};
  a = S.nihssSelect(a, 'QUESTIONS', 2); a = S.nihssSelect(a, 'COMMANDS', 1); a = S.nihssSelect(a, 'LANGUAGE', 1); a = S.nihssSelect(a, 'DYSARTHRIA', 2);
  assert.deepEqual([S.nihssPoints(a, 'QUESTIONS'), S.nihssPoints(a, 'COMMANDS'), S.nihssPoints(a, 'LANGUAGE'), S.nihssPoints(a, 'DYSARTHRIA')], [2, 1, 1, 2]);
});

const best = (scale) => Object.fromEntries(S.mgItemsOf(scale).map((it) => [it.key, it.timed ? it.maxSeconds : it.options.reduce((bi, o, i, arr) => (o.points > arr[bi].points ? i : bi), 0)]));
const worst = (scale) => Object.fromEntries(S.mgItemsOf(scale).map((it) => [it.key, it.timed ? 0 : it.options.reduce((bi, o, i, arr) => (o.points < arr[bi].points ? i : bi), 0)]));
test('Garches : structure 100, barème 10/5/0', () => {
  assert.equal(S.mgItemsOf('GARCHES').length, 9);
  assert.equal(S.mgItemsOf('GARCHES').reduce((s, it) => s + it.max, 0), 100);
  assert.equal(S.mgTotal(best('GARCHES'), 'GARCHES'), 100); assert.equal(S.mgTotal(worst('GARCHES'), 'GARCHES'), 0);
  for (const it of S.mgItemsOf('GARCHES').filter((x) => !x.timed)) assert.deepEqual(it.options.map((x) => x.points), [10, 5, 0]);
  assert.equal(S.MG.SIT_UP.options[1].label, "Avec l'aide des mains");
});
test('MG-ADL : structure 24', () => {
  assert.equal(S.mgItemsOf('MGADL').length, 8);
  assert.equal(S.mgTotal(best('MGADL'), 'MGADL'), 24); assert.equal(S.mgTotal(worst('MGADL'), 'MGADL'), 0);
  for (const it of S.mgItemsOf('MGADL')) assert.deepEqual(it.options.map((x) => x.points), [0, 1, 2, 3]);
});
test('Barré et Mingazzini : points chronométrés', () => {
  const A = S.MG.ARMS, L = S.MG.LEGS;
  assert.deepEqual([0, 9, 10, 50, 100, 150, 400].map((s) => S.mgPoints(A, s)), [0, 0, 1, 5, 10, 15, 15]);
  assert.deepEqual([25, 50, 75, 74].map((s) => S.mgPoints(L, s)), [5, 10, 15, 14]);
  assert.equal(A.maxSeconds, 150); assert.equal(L.maxSeconds, 75);
  const a = { ARMS: 150, LEGS: 0 };
  assert.equal(S.mgAnswerLabel(a, 'ARMS'), 'Tenue 150 s (maximum)'); assert.equal(S.mgAnswerLabel(a, 'LEGS'), 'Impossible (0 s)');
});
test('Myasthénie : échelles séparées, items indépendants', () => {
  const g = best('GARCHES');
  assert.equal(S.mgTotal(g, 'MGADL'), 0); assert.equal(S.mgStarted(g, 'MGADL'), false); assert.equal(S.mgComplete(g, 'GARCHES'), true);
  assert.equal(S.mgItemPoints(g, 'TALKING'), null);
  assert.ok(S.mgAdlNote(1)); assert.equal(S.mgAdlNote(2), null);
});

const abcd = (...idx) => Object.fromEntries(S.ABCD2_ITEMS.map((it, i) => [it.key, idx[i]]));
test('ABCD2', () => {
  assert.equal(S.abcd2Total(abcd(1, 1, 2, 2, 1)), 7); assert.equal(S.abcd2Total(abcd(0, 0, 0, 0, 0)), 0);
  assert.equal(S.abcd2Risk(3).key, 'LOW'); assert.equal(S.abcd2Risk(4).key, 'MODERATE'); assert.equal(S.abcd2Risk(5).key, 'MODERATE'); assert.equal(S.abcd2Risk(6).key, 'HIGH');
  assert.equal(S.abcd2Total(abcd(0, 0, 1, 0, 0)), 1); assert.equal(S.abcd2Total(abcd(0, 0, 2, 0, 0)), 2);
  assert.equal(S.abcd2Complete({ AGE: 1 }), false); assert.equal(S.abcd2Complete(abcd(0, 0, 0, 0, 0)), true);
});
test('Surface corporelle et IMC', () => {
  assert.ok(Math.abs(S.bsaMosteller(180, 74) - 1.9235) < 0.001);
  assert.ok(Math.abs(S.bsaDuBois(180, 74) - 1.93) < 0.01);
  assert.ok(Math.abs(S.bmi(180, 74) - 22.84) < 0.01);
  assert.equal(S.bmiClass(24.99).key, 'NORMAL'); assert.equal(S.bmiClass(25).key, 'OVER'); assert.equal(S.bmiClass(40).key, 'OBESE3'); assert.equal(S.bmiClass(18.4).key, 'UNDER');
  assert.equal(S.parseNumber(' 172,5 '), 172.5); assert.equal(S.parseNumber('abc'), null); assert.equal(S.bodyValid(18, 70), false);
});
test('Noms de fichiers et dates', () => {
  assert.equal(S.pdfFileName('NIHSS', { lastName: 'Martin', firstName: 'Paul', evaluationDate: '2026-12-17', evaluationTime: '14:35' }), 'NIHSS_MARTIN_Paul_2026-12-17_14h35.pdf');
  assert.equal(S.pdfFileName('EDSS', { lastName: '', firstName: '', evaluationDate: '2026-12-17', evaluationTime: '09:05' }), 'EDSS_2026-12-17_09h05.pdf');
  assert.equal(S.formatDate('1954-02-26'), '26/02/1954');
});
