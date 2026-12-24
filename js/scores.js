// Données et calculs des scores, repris à l'identique de l'application Android.
// Module JavaScript pur (sans interface), testé avec Node : node --test tests/

const o = (score, label) => ({ score, label });

// ============================================================ EDSS
// Kurtzke JF. Neurology 1983;33:1444-52. Libellés : fiches EDMUS (©2009 EDMUS Coordinating Center).

export const FS = [
  {
    key: 'VISUAL', label: 'Visuel', title: 'Fonction visuelle', color: '#1E88E5', icon: 'edss_fs_visual',
    flagLabel: 'X : pâleur temporale',
    grades: [
      'Normal',
      'Scotome avec acuité visuelle corrigée > 0,67',
      "Scotome sur l'œil le plus atteint avec une acuité visuelle entre 0,34 et 0,67",
      "Large scotome sur l'œil le plus atteint, ou réduction du champ visuel, avec acuité visuelle comprise entre 0,2 et 0,33",
      "Œil le plus atteint avec diminution marquée du champ visuel, acuité visuelle entre 0,1 et 0,2 ; ou grade 3 avec acuité visuelle du meilleur œil < 0,3",
      "Acuité visuelle de l'œil le plus atteint < 0,1 ; ou grade 4 avec acuité visuelle du meilleur œil < 0,3",
      'Grade 5 avec acuité visuelle du meilleur œil < 0,3',
    ],
  },
  {
    key: 'BRAINSTEM', label: 'Tronc cérébral', title: 'Fonction du tronc cérébral', color: '#00897B', icon: 'edss_fs_brainstem',
    grades: [
      'Normal',
      'Signes uniquement',
      'Nystagmus modéré ou autre handicap léger',
      "Nystagmus sévère, faiblesse extra-oculaire marquée, ou handicap modéré d'autres nerfs crâniens",
      'Dysarthrie marquée ou autre handicap marqué',
      'Incapacité de déglutir ou parler',
    ],
  },
  {
    key: 'PYRAMIDAL', label: 'Pyramidal', title: 'Fonction pyramidale', color: '#E53935', icon: 'edss_fs_pyramidal',
    grades: [
      'Normal',
      'Signes anormaux sans handicap',
      'Handicap minime',
      'Paraparésie ou hémiparésie légère ou modérée',
      'Paraparésie ou hémiparésie marquée ; tétraparésie modérée ; ou monoplégie',
      'Paraplégie, hémiplégie, ou tétraparésie marquée',
      'Tétraplégie',
    ],
  },
  {
    key: 'CEREBELLAR', label: 'Cérébelleux', title: 'Fonction cérébelleuse', color: '#F57C00', icon: 'edss_fs_cerebellar',
    flagLabel: "X : le déficit moteur (pyramidal ≥ 3) interfère avec l'examen",
    grades: [
      'Normal',
      'Anormal sans handicap',
      'Légère ataxie',
      'Ataxie modérée des membres ou du tronc',
      'Ataxie sévère des quatre membres',
      "Impossibilité de réaliser des mouvements coordonnés en raison de l'ataxie",
    ],
  },
  {
    key: 'SENSORY', label: 'Sensitif', title: 'Fonction sensitive', color: '#8E24AA', icon: 'edss_fs_sensory',
    grades: [
      'Normal',
      'Diminution du sens vibratoire ou seulement altération de la reconnaissance de figure dessinée sur la peau, affectant un ou deux membres',
      'Légère diminution au touché-piqué ou au sens de position, et/ou diminution modérée du sens vibratoire, dans un ou deux membres ; ou diminution du sens vibratoire (ou de la reconnaissance de figure dessinée sur la peau) dans trois ou quatre membres',
      'Diminution modérée au touché-piqué ou au sens de position, et/ou perte du sens vibratoire, dans un ou deux membres ; ou diminution légère du sens tactile nociceptif et/ou diminution modérée de tous les tests proprioceptifs de trois ou quatre membres',
      'Diminution marquée au touché-piqué ou perte de la proprioception, isolées ou associées dans un ou deux membres ; ou diminution modérée au touché-piqué et/ou diminution sévère de la proprioception dans plus de deux membres',
      "Perte (essentiellement) de la sensibilité dans un ou deux membres ; ou diminution modérée au touché-piqué et/ou perte de la proprioception de l'ensemble du corps en-dessous de la tête",
      'Perte de la sensibilité en-dessous de la tête',
    ],
  },
  {
    key: 'BOWEL_BLADDER', label: 'Vésico-sphinctérien', title: 'Fonction sphinctérienne', color: '#F9A825', icon: 'edss_fs_bladder',
    grades: [
      'Normal',
      'Légère dysurie, impériosité ou rétention',
      'Dysurie, impériosité modérées, rétention urinaire ou constipation modérée, ou incontinence urinaire rare',
      'Incontinence urinaire fréquente',
      'Nécessite des sondages quasi-constants',
      'Perte de fonction urinaire',
      'Perte des fonctions urinaire et intestinale (Kurtzke 1983)',
    ],
  },
  {
    key: 'CEREBRAL', label: 'Cérébral', title: 'Fonction cérébrale', color: '#D81B60', icon: 'edss_fs_cerebral',
    grades: [
      'Normal',
      "Altération isolée de l'humeur (n'affecte pas le score EDSS)",
      "Diminution légère de l'idéation",
      "Diminution modérée de l'idéation",
      "Diminution marquée de l'idéation",
      'Démence',
    ],
  },
];

/** Grade utilisé pour le calcul : conversions de Kurtzke 1983 (visuel, sphinctérien) ; cérébral 1 ignoré. */
export function convertedGrade(fs, raw) {
  if (raw < 0 || raw >= fs.grades.length) throw new Error(`Grade ${raw} invalide pour ${fs.label}`);
  switch (fs.key) {
    case 'VISUAL': return [0, 1, 2, 2, 3, 3, 4][raw];
    case 'BOWEL_BLADDER': return [0, 1, 2, 3, 3, 4, 5][raw];
    case 'CEREBRAL': return raw === 1 ? 0 : raw;
    default: return raw;
  }
}

export const AMBULATION = [
  { label: '≥ 500 m sans aide ni repos', detail: 'Score déterminé par les systèmes fonctionnels (0 à 5,0)', min: 0.0 },
  { label: '≈ 300 m sans aide ni repos', detail: '300 à 499 m', min: 4.5 },
  { label: '≈ 200 m sans aide ni repos', detail: '200 à 299 m', min: 5.0 },
  { label: '≈ 100 m sans aide ni repos', detail: 'Moins de 200 m', min: 5.5 },
  { label: 'Aide unilatérale pour ≈ 100 m', detail: 'Canne, canne anglaise ou béquille, constante ou intermittente, avec ou sans repos', min: 6.0 },
  { label: 'Aide bilatérale pour 20 m', detail: "Aide permanente bilatérale nécessaire pour marcher 20 m sans s'arrêter", min: 6.5 },
  { label: 'Fauteuil roulant, autonome', detail: 'Ne marche pas plus de 5 m même avec aide ; propulse son fauteuil et effectue seul les transferts', min: 7.0 },
  { label: 'Fauteuil roulant, aide aux transferts', detail: 'Quelques pas seulement ; ne peut rester au fauteuil toute la journée ; parfois fauteuil électrique', min: 7.5 },
  { label: 'Confiné au lit ou au fauteuil', detail: "Hors du lit la majeure partie de la journée ; conserve l'usage effectif des bras", min: 8.0 },
  { label: 'Confiné au lit la majeure partie de la journée', detail: 'Usage partiel des bras ; conserve quelques fonctions élémentaires', min: 8.5 },
  { label: 'Grabataire', detail: 'Peut communiquer et manger', min: 9.0 },
  { label: 'Totalement impotent', detail: 'Ne peut plus manger, avaler ni communiquer', min: 9.5 },
  { label: 'Décès lié à la SEP', detail: '', min: 10.0 },
];

export function ambulationIcon(min) {
  if (min < 6.0) return 'edss_walk';
  if (min < 6.5) return 'edss_cane';
  if (min < 7.0) return 'edss_crutches';
  if (min < 8.0) return 'edss_wheelchair';
  if (min < 10.0) return 'edss_bed';
  return 'edss_rip';
}

/** Étape EDSS déterminée par la seule combinaison des systèmes fonctionnels (0 à 5,0). */
export function fsStep(converted) {
  const n = [0, 0, 0, 0, 0, 0, 0];
  converted.forEach((g) => { n[Math.min(6, Math.max(0, g))]++; });
  const [, n1, n2, n3, n4] = n;
  const n5plus = n[5] + n[6];
  if (n5plus >= 1) return [5.0, 'Au moins un SF ≥ 5'];
  if (n4 >= 2) return [5.0, 'Deux SF à 4 : association dépassant le grade 4.0'];
  if (n4 === 1 && n3 + n2 === 0) return [4.0, 'Un SF à 4, les autres 0 ou 1'];
  if (n4 === 1) return [4.5, "Un SF à 4 associé à d'autres SF ≥ 2"];
  if (n3 >= 3) return [4.0, 'Trois SF à 3 ou plus'];
  if (n3 === 2 && n2 >= 1) return [4.0, 'Deux SF à 3 et au moins un SF à 2'];
  if (n3 === 2) return [3.5, 'Deux SF à 3, les autres 0 ou 1'];
  if (n3 === 1 && n2 >= 3) return [4.0, 'Un SF à 3 et au moins trois SF à 2'];
  if (n3 === 1 && n2 >= 1) return [3.5, 'Un SF à 3 et un ou deux SF à 2'];
  if (n3 === 1) return [3.0, 'Un SF à 3, les autres 0 ou 1'];
  if (n2 >= 6) return [4.0, 'Six SF à 2 ou plus'];
  if (n2 === 5) return [3.5, 'Cinq SF à 2'];
  if (n2 >= 3) return [3.0, 'Trois ou quatre SF à 2'];
  if (n2 === 2) return [2.5, 'Deux SF à 2, les autres 0 ou 1'];
  if (n2 === 1) return [2.0, 'Un SF à 2, les autres 0 ou 1'];
  if (n1 >= 2) return [1.5, "Plus d'un SF à 1"];
  if (n1 === 1) return [1.0, 'Un seul SF à 1'];
  return [0.0, 'Tous les SF à 0 (SF cérébral 1 accepté)'];
}

/** grades : 7 grades bruts dans l'ordre de FS ; ambulation : index dans AMBULATION. */
export function computeEdss(grades, ambulationIndex) {
  const converted = FS.map((fs, i) => convertedGrade(fs, grades[i] ?? 0));
  const [fs, fsWhy] = fsStep(converted);
  const amb = AMBULATION[ambulationIndex];
  let score, why;
  if (amb.min >= 5.5) {
    score = amb.min; why = 'Déterminé par la déambulation : ' + amb.label.toLowerCase();
  } else if (amb.min > fs) {
    score = amb.min; why = `Périmètre de marche limitant (${amb.label}) ; SF : ${fsWhy[0].toLowerCase() + fsWhy.slice(1)}`;
  } else {
    score = fs; why = fsWhy;
  }
  return { score, fsStep: fs, ambulationStep: amb.min, converted, explanation: why };
}

export function formatEdss(score) {
  if (score === 0 || score === 10) return String(score);
  return score.toFixed(1).replace('.', ',');
}

const EDSS_DESC = {
  0.0: 'Examen neurologique normal',
  1.0: "Absence de handicap fonctionnel, signes minimes d'atteinte d'une des fonctions",
  1.5: 'Absence de handicap fonctionnel, signes minimes dans plus d\'un SF',
  2.0: "Handicap minime d'un des SF",
  2.5: 'Handicap minime dans 2 SF',
  3.0: 'Handicap modéré dans un SF, ou atteinte minime de 3 ou 4 fonctions ; totalement ambulatoire',
  3.5: 'Totalement ambulatoire, mais atteinte modérée dans plusieurs SF',
  4.0: 'Autonome pour la marche, ≈ 500 m sans aide ni repos ; gêne fonctionnelle relativement importante',
  4.5: 'Autonome pour la marche, ≈ 300 m sans aide ni repos ; peut avoir besoin d\'une aide minime',
  5.0: "≈ 200 m sans aide ni repos ; handicap entravant l'activité d'une journée normale",
  5.5: "≈ 100 m sans aide ni repos ; handicap empêchant l'activité d'une journée normale",
  6.0: 'Aide unilatérale nécessaire pour parcourir ≈ 100 m',
  6.5: "Aide permanente bilatérale nécessaire pour marcher 20 m sans s'arrêter",
  7.0: 'Ne marche pas plus de 5 m même avec aide ; autonome au fauteuil roulant',
  7.5: 'Quelques pas seulement ; confiné au fauteuil, aide parfois nécessaire aux transferts',
  8.0: "Confiné au lit ou au fauteuil ; conserve l'usage effectif des bras",
  8.5: 'Confiné au lit la majeure partie de la journée ; usage partiel des bras',
  9.0: 'Patient grabataire ; peut communiquer et manger',
  9.5: 'Totalement impotent ; ne peut plus manger, avaler ni communiquer',
  10.0: 'Décès lié à la SEP',
};
export const describeEdss = (score) => EDSS_DESC[score] ?? '';

const EDSS_SCALE = ['#29B6F6', '#4FA3D8', '#6C9DC2', '#8C99A6', '#A8948F', '#C68C72', '#DA8458', '#EF7D2D', '#EB5B1E', '#DF3F17', '#B0102A'];
export function edssColor(score) {
  const s = Math.min(10, Math.max(0, score));
  const i = Math.min(9, Math.floor(s));
  return lerpColor(EDSS_SCALE[i], EDSS_SCALE[i + 1], s - i);
}

function lerpColor(a, b, t) {
  const pa = [1, 3, 5].map((k) => parseInt(a.slice(k, k + 2), 16));
  const pb = [1, 3, 5].map((k) => parseInt(b.slice(k, k + 2), 16));
  return '#' + pa.map((v, k) => Math.round(v + (pb[k] - v) * t).toString(16).padStart(2, '0')).join('');
}

// ============================================================ NIHSS
// NIH Stroke Scale, document de référence NINDS « Know Stroke » (2025), libellés traduits en français.

const UN_LIMB = 'Amputation ou arthrodèse (non testable, comptée 0)';
const armOptions = () => [
  o(0, 'Pas de chute : maintient 90° (ou 45°) pendant 10 secondes'),
  o(1, 'Chute : maintient 90° (ou 45°) mais chute avant 10 secondes, sans heurter le lit'),
  o(2, 'Effort contre la pesanteur : ne peut atteindre ou maintenir 90° (ou 45°), retombe sur le lit mais avec un effort contre la pesanteur'),
  o(3, 'Aucun effort contre la pesanteur : le membre tombe'),
  o(4, 'Aucun mouvement'),
  o(null, UN_LIMB),
];
const legOptions = () => [
  o(0, 'Pas de chute : maintient 30° pendant 5 secondes'),
  o(1, 'Chute : la jambe chute à la fin des 5 secondes sans heurter le lit'),
  o(2, 'Effort contre la pesanteur : la jambe retombe sur le lit en 5 secondes mais avec un effort contre la pesanteur'),
  o(3, 'Aucun effort contre la pesanteur : la jambe retombe immédiatement sur le lit'),
  o(4, 'Aucun mouvement'),
  o(null, UN_LIMB),
];

export const NIHSS_ITEMS = [
  {
    key: 'LOC', code: '1a', title: 'Niveau de conscience',
    hint: 'Coter 3 seulement si aucun mouvement (hors posture réflexe) à la stimulation nociceptive.',
    options: [
      o(0, 'Vigilant, réactions vives'),
      o(1, 'Non vigilant, mais éveillable par une stimulation mineure pour obéir, répondre ou réagir'),
      o(2, 'Non vigilant, nécessite des stimulations répétées pour être attentif, ou obnubilé : stimulations fortes ou douloureuses nécessaires pour obtenir des mouvements (non stéréotypés)'),
      o(3, 'Répond seulement par des réflexes moteurs ou végétatifs, ou totalement aréactif, flasque et aréflexique'),
    ],
  },
  {
    key: 'QUESTIONS', code: '1b', title: 'Orientation : mois et âge',
    hint: 'Seule la première réponse compte, sans aide. Intubation, traumatisme, dysarthrie sévère ou barrière de la langue : 1. Aphasie ou stupeur : 2.',
    options: [o(0, 'Répond correctement aux deux questions'), o(1, 'Répond correctement à une question'), o(2, 'Ne répond correctement à aucune question')],
  },
  {
    key: 'COMMANDS', code: '1c', title: 'Commandes : yeux et main',
    hint: 'Ouvrir et fermer les yeux, puis serrer et relâcher la main non parétique. Mimer si besoin ; seule la première tentative compte.',
    options: [o(0, 'Exécute les deux tâches correctement'), o(1, 'Exécute une tâche correctement'), o(2, "N'exécute aucune tâche correctement")],
  },
  {
    key: 'GAZE', code: '2', title: 'Oculomotricité',
    hint: 'Regard horizontal seulement, volontaire ou réflexe (oculocéphalique). Paralysie isolée d\'un nerf III, IV ou VI : 1.',
    options: [
      o(0, 'Normale'),
      o(1, 'Paralysie partielle du regard : regard anormal sur un ou deux yeux, sans déviation forcée ni paralysie totale'),
      o(2, 'Déviation forcée ou paralysie totale du regard, non surmontée par la manœuvre oculocéphalique'),
    ],
  },
  {
    key: 'VISUAL', code: '3', title: 'Champ visuel',
    hint: 'Confrontation (quadrants supérieurs et inférieurs). Cécité de toute cause : 3. Une extinction visuelle se cote à l\'item 11.',
    options: [
      o(0, 'Aucun trouble du champ visuel'),
      o(1, 'Hémianopsie partielle (y compris quadranopsie)'),
      o(2, 'Hémianopsie complète'),
      o(3, 'Hémianopsie bilatérale (cécité, y compris cécité corticale)'),
    ],
  },
  {
    key: 'FACIAL', code: '4', title: 'Paralysie faciale', icon: 'nihss_face',
    hint: 'Montrer les dents, lever les sourcils, fermer les yeux ; grimace à la douleur si patient peu réactif.',
    options: [
      o(0, 'Mouvements normaux et symétriques'),
      o(1, 'Paralysie mineure (effacement du sillon nasogénien, asymétrie du sourire)'),
      o(2, 'Paralysie partielle (paralysie totale ou quasi totale de la partie inférieure du visage)'),
      o(3, "Paralysie complète d'un ou des deux côtés (absence de mouvement en haut et en bas du visage)"),
    ],
  },
  { key: 'ARM_RIGHT', code: '5b', title: 'Membre supérieur droit', icon: 'nihss_arm', hint: 'Bras tendus paumes vers le bas, 90° assis ou 45° couché, 10 secondes.', options: armOptions() },
  { key: 'ARM_LEFT', code: '5a', title: 'Membre supérieur gauche', icon: 'nihss_arm', hint: 'Bras tendus paumes vers le bas, 90° assis ou 45° couché, 10 secondes.', options: armOptions() },
  { key: 'LEG_RIGHT', code: '6b', title: 'Membre inférieur droit', icon: 'nihss_leg', hint: 'Jambe à 30°, toujours testée en décubitus, 5 secondes.', options: legOptions() },
  { key: 'LEG_LEFT', code: '6a', title: 'Membre inférieur gauche', icon: 'nihss_leg', hint: 'Jambe à 30°, toujours testée en décubitus, 5 secondes.', options: legOptions() },
  {
    key: 'ATAXIA', code: '7', title: 'Ataxie des membres', icon: 'nihss_g_ataxia',
    hint: 'Doigt-nez et talon-genou des deux côtés, yeux ouverts. Ataxie cotée seulement si hors de proportion avec le déficit moteur ; absente si le patient ne comprend pas ou est paralysé.',
    options: [o(0, 'Absente'), o(1, 'Présente sur un membre'), o(2, 'Présente sur deux membres'), o(null, UN_LIMB)],
  },
  {
    key: 'SENSORY', code: '8', title: 'Sensibilité', icon: 'nihss_sensory',
    hint: 'Piqûre (bras, jambes, tronc, visage) ou retrait à la stimulation nociceptive. Coma (1a = 3) : 2 d\'office.',
    options: [
      o(0, 'Normale, pas de déficit sensitif'),
      o(1, 'Hypoesthésie légère à modérée : piqûre moins nette ou émoussée du côté atteint, ou perte de la douleur superficielle mais perçoit le contact'),
      o(2, 'Hypoesthésie sévère ou anesthésie : ne perçoit pas le contact au visage, au bras et à la jambe'),
    ],
  },
  {
    key: 'LANGUAGE', code: '9', title: 'Langage', icon: 'nihss_g_language',
    hint: 'Décrire une image, dénommer des objets, lire des phrases. Patient intubé : faire écrire. Coma (1a = 3) : 3 d\'office.',
    options: [
      o(0, "Pas d'aphasie, normal"),
      o(1, 'Aphasie légère à modérée : perte évidente de fluence ou de compréhension, sans limitation significative des idées exprimées ni de leur forme'),
      o(2, "Aphasie sévère : expression fragmentaire, l'interlocuteur doit deviner et questionner ; l'échange d'informations est très limité"),
      o(3, 'Mutisme, aphasie globale : aucun langage utilisable ni compréhension orale'),
    ],
  },
  {
    key: 'DYSARTHRIA', code: '10', title: 'Dysarthrie', icon: 'nihss_lips',
    hint: 'Faire lire ou répéter une liste de mots. Ne pas dire au patient pourquoi il est testé.',
    options: [
      o(0, 'Normale'),
      o(1, 'Dysarthrie légère à modérée : bute sur certains mots, compréhensible avec quelques difficultés'),
      o(2, "Dysarthrie sévère : inintelligible en l'absence ou hors de proportion d'une aphasie, ou mutisme / anarthrie"),
      o(null, 'Intubation ou autre obstacle physique (non testable, comptée 0)'),
    ],
  },
  {
    key: 'EXTINCTION', code: '11', title: 'Extinction et négligence',
    hint: 'Recueillie pendant l\'examen. Une négligence visuo-spatiale ou une anosognosie comptent comme anomalie. Item jamais « non testable ».',
    options: [
      o(0, 'Aucune anomalie'),
      o(1, 'Négligence visuelle, tactile, auditive, spatiale ou corporelle, ou extinction à la stimulation bilatérale simultanée dans une modalité'),
      o(2, "Négligence sévère ou extinction dans plus d'une modalité : ne reconnaît pas sa propre main ou ne s'oriente que vers un hémi-espace"),
    ],
  },
];
export const NIHSS = Object.fromEntries(NIHSS_ITEMS.map((it) => [it.key, it]));
NIHSS_ITEMS.forEach((it) => { it.max = Math.max(...it.options.map((x) => x.score ?? 0)); });

/** Pages : un item par page, sauf les membres regroupés par côté (5b + 6b, 5a + 6a). */
export const NIHSS_GROUPS = [
  { key: 'CONSCIOUSNESS', title: 'Niveau de conscience', items: ['LOC'], color: '#3949AB', icon: 'nihss_g_consciousness' },
  { key: 'QUESTIONS', title: 'Orientation', items: ['QUESTIONS'], color: '#00897B', icon: 'nihss_g_orientation' },
  { key: 'COMMANDS', title: 'Commandes', items: ['COMMANDS'], color: '#00ACC1', icon: 'nihss_g_commands' },
  { key: 'GAZE', title: 'Oculomotricité', items: ['GAZE'], color: '#1E88E5', icon: 'nihss_g_eyes' },
  { key: 'VISUAL', title: 'Champ visuel', items: ['VISUAL'], color: '#0277BD', icon: 'nihss_g_visual' },
  { key: 'FACIAL', title: 'Paralysie faciale', items: ['FACIAL'], color: '#F4511E', icon: 'nihss_face' },
  { key: 'MOTOR_RIGHT', title: 'Motricité – côté droit', items: ['ARM_RIGHT', 'LEG_RIGHT'], color: '#E53935', icon: 'nihss_body_right', short: 'D' },
  { key: 'MOTOR_LEFT', title: 'Motricité – côté gauche', items: ['ARM_LEFT', 'LEG_LEFT'], color: '#E53935', icon: 'nihss_body_left', short: 'G' },
  { key: 'ATAXIA', title: 'Ataxie des membres', items: ['ATAXIA'], color: '#8E24AA', icon: 'nihss_g_ataxia' },
  { key: 'SENSORY', title: 'Sensibilité', items: ['SENSORY'], color: '#5E35B1', icon: 'nihss_sensory' },
  { key: 'LANGUAGE', title: 'Langage', items: ['LANGUAGE'], color: '#F57C00', icon: 'nihss_g_language' },
  { key: 'DYSARTHRIA', title: 'Dysarthrie', items: ['DYSARTHRIA'], color: '#D84315', icon: 'nihss_lips' },
  { key: 'NEGLECT', title: 'Extinction et négligence', items: ['EXTINCTION'], color: '#6D4C41', icon: 'nihss_g_neglect' },
];
export const nihssGroupOf = (key) => NIHSS_GROUPS.find((g) => g.items.includes(key));

/** Sections du compte rendu PDF (regroupement clinique). */
export const NIHSS_PDF_SECTIONS = [
  ['Niveau de conscience', 'CONSCIOUSNESS', ['LOC']],
  ['Orientation et commandes', 'QUESTIONS', ['QUESTIONS', 'COMMANDS']],
  ['Oculomotricité et champ visuel', 'GAZE', ['GAZE', 'VISUAL']],
  ['Motricité', 'MOTOR_RIGHT', ['FACIAL', 'ARM_RIGHT', 'LEG_RIGHT', 'ARM_LEFT', 'LEG_LEFT']],
  ['Ataxie et sensibilité', 'ATAXIA', ['ATAXIA', 'SENSORY']],
  ['Langage et dysarthrie', 'LANGUAGE', ['LANGUAGE', 'DYSARTHRIA']],
  ['Extinction et négligence', 'NEGLECT', ['EXTINCTION']],
];

export const SEVERITY = [
  { key: 'NONE', label: 'Pas de déficit mesurable', min: 0, max: 0, color: '#43A047' },
  { key: 'MINOR', label: 'AVC mineur', min: 1, max: 4, color: '#7CB342' },
  { key: 'MODERATE', label: 'AVC modéré', min: 5, max: 15, color: '#FB8C00' },
  { key: 'SEVERE', label: 'AVC sévère', min: 16, max: 20, color: '#E53935' },
  { key: 'GRAVE', label: 'AVC grave', min: 21, max: 42, color: '#880E4F' },
];
export const severityOf = (total) => SEVERITY.find((s) => total >= s.min && total <= s.max);

/** Réponses NIHSS : { KEY: index }. */
export const nihssOption = (a, key) => (key in a ? NIHSS[key].options[a[key]] : null);
export const nihssPoints = (a, key) => nihssOption(a, key)?.score ?? 0;
export const nihssTotal = (a) => NIHSS_ITEMS.reduce((s, it) => s + nihssPoints(a, it.key), 0);
export const nihssUnanswered = (a) => NIHSS_ITEMS.filter((it) => !(it.key in a));
export const badge = (opt) => (opt.score == null ? 'UN' : String(opt.score));

/** Coma (1a = 3) : sensibilité 2 et langage 3 d'office (consigne NIH). Chaque item reste indépendant. */
export function nihssSelect(a, key, index) {
  const m = { ...a, [key]: index };
  if (key === 'LOC' && NIHSS.LOC.options[index].score === 3) {
    m.SENSORY = NIHSS.SENSORY.options.findIndex((x) => x.score === 2);
    m.LANGUAGE = NIHSS.LANGUAGE.options.findIndex((x) => x.score === 3);
  }
  return m;
}

// ============================================================ Myasthénie
// Score myasthénique de Garches (Gajdos) d'après le document de référence fourni ;
// MG-ADL : Wolfe GI et al., Neurology 1999;52:1487-9.

export const MG_SCALES = {
  GARCHES: { key: 'GARCHES', title: 'Score myasthénique de Garches', short: 'Garches', bar: 'Score de Garches', max: 100, color: '#00796B' },
  MGADL: { key: 'MGADL', title: 'MG-ADL', short: 'MG-ADL', bar: 'MG-ADL', max: 24, color: '#7B1FA2' },
};
const p = (points, label) => ({ points, label });
const freq = (masc) => masc
  ? [p(0, 'Aucun'), p(1, 'Présent, mais pas tous les jours'), p(2, 'Quotidien, mais pas permanent'), p(3, 'Permanent')]
  : [p(0, 'Aucune'), p(1, 'Présente, mais pas tous les jours'), p(2, 'Quotidienne, mais pas permanente'), p(3, 'Permanente')];

export const MG_ITEMS = [
  { key: 'ARMS', scale: 'GARCHES', code: 'G1', title: 'Manœuvre de Barré', icon: 'mg_arm', secondsPerPoint: 10,
    hint: "Membres supérieurs étendus à l'horizontale en antéroposition. 1 point par 10 secondes : 15 = 150 s (2'30), 10 = 100 s (1'40), 5 = 50 s, 0 = impossible." },
  { key: 'LEGS', scale: 'GARCHES', code: 'G2', title: 'Manœuvre de Mingazzini', icon: 'mg_g_legs', secondsPerPoint: 5,
    hint: "Membres inférieurs, malade en décubitus dorsal, cuisses fléchies à 90° sur le bassin, jambes à 90° sur les cuisses. 1 point par 5 secondes : 15 = 75 s (1'15), 10 = 50 s, 5 = 25 s, 0 = impossible." },
  { key: 'HEAD_FLEXION', scale: 'GARCHES', code: 'G3', title: 'Flexion de la tête', icon: 'mg_g_head', hint: 'Le malade en décubitus dorsal.',
    options: [p(10, 'Contre résistance'), p(5, 'Sans résistance'), p(0, 'Impossible')] },
  { key: 'SIT_UP', scale: 'GARCHES', code: 'G4', title: 'Passage couché → assis', icon: 'mg_g_situp', hint: 'Passage de la position couchée à la position assise.',
    options: [p(10, "Sans l'aide des mains"), p(5, "Avec l'aide des mains"), p(0, 'Impossible')] },
  { key: 'OCULOMOTOR', scale: 'GARCHES', code: 'G5', title: 'Oculomotricité extrinsèque', icon: 'mg_g_oculo', hint: 'Motricité oculaire et palpébrale.',
    options: [p(10, 'Normale'), p(5, 'Ptosis isolé'), p(0, 'Diplopie')] },
  { key: 'EYELID', scale: 'GARCHES', code: 'G6', title: 'Occlusion palpébrale', icon: 'mg_g_eyelid', hint: 'Fermeture forcée des paupières.',
    options: [p(10, 'Complète'), p(5, 'Incomplète'), p(0, 'Nulle')] },
  { key: 'G_CHEWING', scale: 'GARCHES', code: 'G7', title: 'Mastication', icon: 'mg_g_chew',
    hint: 'Le patient est capable de conserver un abaisse-langue entre les dents contre résistance.',
    options: [p(10, 'Normale'), p(5, 'Diminuée'), p(0, 'Nulle')] },
  { key: 'G_SWALLOWING', scale: 'GARCHES', code: 'G8', title: 'Déglutition', icon: 'mg_g_swallow', hint: '',
    options: [p(10, 'Normale'), p(5, 'Dysphagie sans fausse route'), p(0, 'Dysphagie avec fausse route')] },
  { key: 'PHONATION', scale: 'GARCHES', code: 'G9', title: 'Phonation', icon: 'mg_g_voice', hint: '',
    options: [p(10, 'Voix normale'), p(5, 'Voix nasonnée'), p(0, 'Aphonie')] },

  { key: 'TALKING', scale: 'MGADL', code: 'A1', title: 'Parole', icon: 'mg_a_talk', hint: '',
    options: [p(0, 'Normale'), p(1, "Troubles d'élocution ou voix nasonnée intermittents"), p(2, "Troubles d'élocution ou voix nasonnée permanents, mais compréhensible"), p(3, 'Parole difficile à comprendre')] },
  { key: 'CHEWING', scale: 'MGADL', code: 'A2', title: 'Mastication', icon: 'mg_a_chew', hint: '',
    options: [p(0, 'Normale'), p(1, 'Fatigue avec les aliments solides'), p(2, 'Fatigue avec les aliments mous'), p(3, 'Sonde gastrique')] },
  { key: 'SWALLOWING', scale: 'MGADL', code: 'A3', title: 'Déglutition', icon: 'mg_g_swallow', hint: '',
    options: [p(0, 'Normale'), p(1, 'Rares épisodes de fausse route'), p(2, "Fausses routes fréquentes, nécessitant une adaptation de l'alimentation"), p(3, 'Sonde gastrique')] },
  { key: 'BREATHING', scale: 'MGADL', code: 'A4', title: 'Respiration', icon: 'mg_a_breath', hint: '',
    options: [p(0, 'Normale'), p(1, "Essoufflement à l'effort"), p(2, 'Essoufflement au repos'), p(3, 'Dépendance à la ventilation')] },
  { key: 'GROOMING', scale: 'MGADL', code: 'A5', title: 'Se brosser les dents / se coiffer', icon: 'mg_a_groom', hint: 'Difficulté pour se brosser les dents ou se coiffer.',
    options: [p(0, 'Aucune difficulté'), p(1, 'Effort supplémentaire, sans besoin de se reposer'), p(2, 'Besoin de périodes de repos'), p(3, "Ne peut pas réaliser l'une de ces activités")] },
  { key: 'CHAIR', scale: 'MGADL', code: 'A6', title: "Se lever d'une chaise", icon: 'mg_a_chair', hint: "Difficulté pour se lever d'une chaise.",
    options: [p(0, 'Aucune difficulté'), p(1, "Légère : s'aide parfois des bras"), p(2, "Modérée : s'aide toujours des bras"), p(3, "Sévère : a besoin d'une aide")] },
  { key: 'DIPLOPIA', scale: 'MGADL', code: 'A7', title: 'Vision double (diplopie)', icon: 'mg_a_diplopia', hint: '', options: freq(false) },
  { key: 'PTOSIS', scale: 'MGADL', code: 'A8', title: 'Paupière tombante (ptosis)', icon: 'mg_a_ptosis', hint: '', options: freq(true) },
];
MG_ITEMS.forEach((it) => {
  it.timed = (it.secondsPerPoint ?? 0) > 0;
  it.maxSeconds = it.timed ? 15 * it.secondsPerPoint : 0;
  it.max = it.timed ? 15 : Math.max(...it.options.map((x) => x.points));
});
export const MG = Object.fromEntries(MG_ITEMS.map((it) => [it.key, it]));
export const mgItemsOf = (scale) => MG_ITEMS.filter((it) => it.scale === scale);

/** Points pour une valeur saisie (secondes pour Barré / Mingazzini, sinon index de réponse). */
export function mgPoints(item, value) {
  if (item.timed) return Math.min(15, Math.floor(Math.max(0, value) / item.secondsPerPoint));
  return item.options[value].points;
}
/** Réponses : { KEY: valeur }. */
export const mgItemPoints = (a, key) => (key in a ? mgPoints(MG[key], a[key]) : null);
export const mgTotal = (a, scale) => mgItemsOf(scale).reduce((s, it) => s + (mgItemPoints(a, it.key) ?? 0), 0);
export const mgUnanswered = (a, scale) => mgItemsOf(scale).filter((it) => !(it.key in a));
export const mgStarted = (a, scale) => mgItemsOf(scale).some((it) => it.key in a);
export const mgComplete = (a, scale) => mgUnanswered(a, scale).length === 0;
export function mgAnswerLabel(a, key) {
  if (!(key in a)) return null;
  const it = MG[key]; const v = a[key];
  if (!it.timed) return it.options[v].label;
  if (v === 0) return 'Impossible (0 s)';
  if (v >= it.maxSeconds) return `Tenue ${v} s (maximum)`;
  return `Tenue ${v} s`;
}

export const MG_INTERP = {
  GARCHES: '100 = force normale ; plus le score est bas, plus le déficit est important.',
  MGADL: "0 = aucun symptôme. Une variation d'au moins 2 points est considérée comme cliniquement significative.",
};
export const mgAdlNote = (total) => (total <= 1 ? 'MG-ADL 0–1 : expression minimale des symptômes' : null);
export const MG_REF = {
  GARCHES: 'Score myasthénique de Garches (Gajdos et al.).',
  MGADL: 'MG-ADL : Wolfe GI et al., Neurology 1999;52:1487-9.',
};

/** Couleur d'un score : vert (normal) → rouge (sévère). */
export function mgScoreColor(scale, total) {
  const f = scale === 'GARCHES' ? 1 - total / 100 : total / 24;
  if (f <= 0.05) return '#43A047';
  if (f <= 0.25) return '#7CB342';
  if (f <= 0.5) return '#FB8C00';
  return '#E53935';
}

// ============================================================ ABCD2
// Johnston SC et al., Lancet 2007;369:283-92.

export const ABCD2_ITEMS = [
  { key: 'AGE', letter: 'A', title: 'Âge', options: [p(0, 'Moins de 60 ans'), p(1, '60 ans ou plus')] },
  { key: 'BP', letter: 'B', title: 'Pression artérielle (à la première évaluation)', options: [p(0, 'PAS < 140 et PAD < 90 mmHg'), p(1, 'PAS ≥ 140 et/ou PAD ≥ 90 mmHg')] },
  { key: 'CLINICAL', letter: 'C', title: 'Signes cliniques', options: [p(0, 'Aucun des deux'), p(1, 'Trouble de la parole sans déficit moteur'), p(2, 'Déficit moteur unilatéral')] },
  { key: 'DURATION', letter: 'D', title: 'Durée des symptômes', options: [p(0, 'Moins de 10 minutes'), p(1, '10 à 59 minutes'), p(2, '60 minutes ou plus')] },
  { key: 'DIABETES', letter: 'D', title: 'Diabète', options: [p(0, 'Non'), p(1, 'Oui')] },
];
export const ABCD2_RISK = [
  { key: 'LOW', label: 'Risque faible', short: 'faible', range: '0–3', day2: '1,0 %', day7: '1,2 %', day90: '3,1 %', color: '#43A047' },
  { key: 'MODERATE', label: 'Risque modéré', short: 'modéré', range: '4–5', day2: '4,1 %', day7: '5,9 %', day90: '9,8 %', color: '#FB8C00' },
  { key: 'HIGH', label: 'Risque élevé', short: 'élevé', range: '6–7', day2: '8,1 %', day7: '11,7 %', day90: '17,8 %', color: '#E53935' },
];
export const abcd2Total = (a) => ABCD2_ITEMS.reduce((s, it) => s + (it.key in a ? it.options[a[it.key]].points : 0), 0);
export const abcd2Complete = (a) => ABCD2_ITEMS.every((it) => it.key in a);
export const abcd2Risk = (total) => (total <= 3 ? ABCD2_RISK[0] : total <= 5 ? ABCD2_RISK[1] : ABCD2_RISK[2]);

// ============================================================ Surface corporelle et IMC

/** Mosteller (N Engl J Med 1987) : √(taille × poids / 3600), en m². */
export const bsaMosteller = (h, w) => Math.sqrt((h * w) / 3600);
/** Du Bois et Du Bois (1916) : 0,007184 × poids^0,425 × taille^0,725, en m². */
export const bsaDuBois = (h, w) => 0.007184 * w ** 0.425 * h ** 0.725;
/** IMC = poids / taille², en kg/m². */
export const bmi = (h, w) => w / (h / 100) ** 2;

export const BMI_CLASSES = [
  { key: 'UNDER', label: 'Insuffisance pondérale', range: '< 18,5', below: 18.5, color: '#1E88E5' },
  { key: 'NORMAL', label: 'Corpulence normale', range: '18,5 – 24,9', below: 25, color: '#43A047' },
  { key: 'OVER', label: 'Surpoids', range: '25 – 29,9', below: 30, color: '#F9A825' },
  { key: 'OBESE1', label: 'Obésité modérée (classe I)', range: '30 – 34,9', below: 35, color: '#FB8C00' },
  { key: 'OBESE2', label: 'Obésité sévère (classe II)', range: '35 – 39,9', below: 40, color: '#E53935' },
  { key: 'OBESE3', label: 'Obésité morbide (classe III)', range: '≥ 40', below: Infinity, color: '#880E4F' },
];
export const bmiClass = (v) => BMI_CLASSES.find((c) => v < c.below);
export const bodyValid = (h, w) => h != null && w != null && h >= 50 && h <= 250 && w >= 2 && w <= 400;
export function parseNumber(s) {
  const t = String(s ?? '').trim().replace(',', '.');
  if (t === '' || !/^[0-9]*\.?[0-9]+$|^[0-9]+\.$/.test(t)) return null;
  return Number(t);
}
export const fr = (v, d) => v.toFixed(d).replace('.', ',');

// ============================================================ Dates

export const pad2 = (n) => String(n).padStart(2, '0');
/** « 2026-12-17 » → « 17/12/2026 ». */
export const formatDate = (iso) => (iso ? iso.split('-').reverse().join('/') : '—');
/** « 14:35 » → « 14h35 ». */
export const formatTime = (hhmm) => (hhmm ? hhmm.replace(':', 'h') : '');
export function todayIso(d = new Date()) { return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; }
export function nowHhmm(d = new Date()) { return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`; }

/** Nom de fichier : PREFIXE_NOM_Prenom_2026-12-17_14h30.pdf */
export function pdfFileName(prefix, patient) {
  const clean = (s) => s.trim().replace(/[^\p{L}\p{N}-]+/gu, '-');
  const who = [patient.lastName.toLocaleUpperCase('fr-FR'), patient.firstName].filter((s) => s.trim()).map(clean).join('_');
  return [prefix, who, patient.evaluationDate, formatTime(patient.evaluationTime)].filter(Boolean).join('_') + '.pdf';
}
