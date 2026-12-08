/* =========================================================
   MON VILLAGE DES MATHS
   Réussir des additions rapporte des étoiles qui servent à
   construire, décorer et peupler son village.
   Tout est enregistré sur l'appareil (localStorage).
   Images : Fluent Emoji 3D de Microsoft (licence MIT).
   ========================================================= */
"use strict";

const $ = id => document.getElementById(id);
const IMG = name => `img/${name}.png`;
const rand = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
const pick = list => list[rand(0, list.length - 1)];
const shuffle = list => {
  for (let i = list.length - 1; i > 0; i--) {
    const j = rand(0, i);
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
};
// Petites icônes dans les textes (à la place des emojis, qui changent d'un téléphone à l'autre)
const ico = (name, alt = "") => `<img class="ico" src="${IMG(name)}" alt="${alt}">`;
const STAR = ico("star", "étoiles"), DROP = ico("droplet", "gouttes");
const HOURGLASS = ico("hourglass", "patience");
const starCost = n => `<span class="cost">${n}<img src="${IMG("star")}" alt="étoiles"></span>`;

/* =========================================================
   ENTRAÎNEMENTS
   ========================================================= */
// Tables d'addition de 1 à 9 : la table de n, c'est n + 0, n + 1… n + 9
const TABLE_LOOK = [
  null,
  { img: "baby_chick",  c: "#F2C14E", dark: "#C7951F" },
  { img: "rabbit_face", c: "#E98FB0", dark: "#C0607F" },
  { img: "hedgehog",    c: "#B98A5E", dark: "#8A5E37" },
  { img: "duck",        c: "#5FB3A3", dark: "#357F71" },
  { img: "cat",         c: "#F29E4C", dark: "#C4701F" },
  { img: "dog",         c: "#C79A6B", dark: "#96693C" },
  { img: "pig",         c: "#EF8FA8", dark: "#C25E7A" },
  { img: "cow",         c: "#8C9BAB", dark: "#5E6D7D" },
  { img: "horse",       c: "#A77B5A", dark: "#774E30" },
];
// Les trois opérations : addition, soustraction, multiplication
const OPS = {
  add: { sym: "+", plural: "additions",       title: "Résous l'addition !",       tab: "+ Additions",
         tables: "Les tables d'addition",       mixed: "Les additions mélangées",      prefix: "t", mix: ["s10", "s20"] },
  sub: { sym: "−", plural: "soustractions",    title: "Résous la soustraction !",  tab: "− Soustractions",
         tables: "Les tables de soustraction",  mixed: "Les soustractions mélangées",  prefix: "m", mix: ["ms10", "ms20"] },
  mul: { sym: "×", plural: "multiplications",  title: "Résous la multiplication !", tab: "× Multiplications",
         tables: "Les tables de multiplication", mixed: "Toutes les tables mélangées", prefix: "x", mix: ["xmix"] },
  div: { sym: "÷", plural: "divisions",        title: "Résous la division !",      tab: "÷ Divisions",
         tables: "Les tables de division",      mixed: "Toutes les divisions mélangées", prefix: "d", mix: ["dmix"] },
};

const MODES = {};
for (let n = 1; n <= 9; n++) {
  const reward = n <= 4 ? 1 : 2; // les grandes tables rapportent plus
  // Table d'addition : n + 0 … n + 9
  MODES["t" + n] = { op: "add", table: n, label: `Table de ${n}`, big: `+${n}`, example: `${n} + 4`, reward, max: n + 11, ...TABLE_LOOK[n] };
  // Table de soustraction : (n + 0) − n … (n + 9) − n, on enlève toujours n
  MODES["m" + n] = { op: "sub", table: n, label: `Moins ${n}`, big: `−${n}`, example: `${n + 4} − ${n}`, reward, max: n + 11, ...TABLE_LOOK[n] };
  // Table de multiplication : n × 1 … n × 10
  MODES["x" + n] = { op: "mul", table: n, label: `Table de ${n}`, big: `×${n}`, example: `${n} × 4`, reward, max: n * 10, ...TABLE_LOOK[n] };
  // Table de division : (n × 1) ÷ n … (n × 10) ÷ n, le résultat va de 1 à 10
  MODES["d" + n] = { op: "div", table: n, label: `Divisé par ${n}`, big: `÷${n}`, example: `${n * 4} ÷ ${n}`, reward: n <= 4 ? 2 : 3, max: 10, ...TABLE_LOOK[n] };
}
Object.assign(MODES, {
  s10:  { op: "add", label: "Jusqu'à 10", big: "≤10", example: "4 + 3",  img: "fox",   reward: 1, max: 10, c: "#F0924A", dark: "#C4651F" },
  s20:  { op: "add", label: "Jusqu'à 20", big: "≤20", example: "9 + 7",  img: "bear",  reward: 2, max: 20, c: "#6FA8DC", dark: "#3F77AE" },
  ms10: { op: "sub", label: "Jusqu'à 10", big: "≤10", example: "9 − 4",  img: "llama", reward: 1, max: 10, c: "#3FA9A0", dark: "#2A7F78" },
  ms20: { op: "sub", label: "Jusqu'à 20", big: "≤20", example: "15 − 8", img: "swan",  reward: 2, max: 20, c: "#E0707A", dark: "#B24A55" },
  xmix: { op: "mul", label: "Toutes les tables", big: "×?", example: "7 × 8", img: "goat", reward: 2, max: 81, c: "#9B6BD8", dark: "#6F45A8" },
  dmix: { op: "div", label: "Toutes les divisions", big: "÷?", example: "56 ÷ 8", img: "turtle", reward: 3, max: 10, c: "#2E9E8F", dark: "#1F7066" },
});

function makeQuestion(mode, deck) {
  const m = MODES[mode], n = m.table;
  let a, b;
  if (m.op === "add") {
    if (n) {
      // On pioche dans un paquet mélangé : chaque calcul de la table
      // passe une fois avant qu'on en revoie un
      if (!deck.length) deck.push(...shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]));
      a = n;
      b = deck.pop();
    } else if (mode === "s10") {
      a = rand(1, 9);
      b = rand(1, 10 - a);
    } else {
      // Jusqu'à 20 : on favorise les résultats au-dessus de 10
      const sum = Math.random() < 0.75 ? rand(11, 20) : rand(5, 10);
      a = rand(Math.max(1, sum - 10), Math.min(sum - 1, 10));
      b = sum - a;
      if (Math.random() < 0.5) [a, b] = [b, a];
    }
    return { a, b, op: "add", result: a + b };
  }
  if (m.op === "sub") {
    if (n) {
      // (n + 0) − n … (n + 9) − n : le résultat va de 0 à 9
      if (!deck.length) deck.push(...shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => n + i)));
      a = deck.pop();
      b = n;
    } else if (mode === "ms10") {
      a = rand(2, 10);
      b = rand(1, a);
    } else if (Math.random() < 0.75) {
      // Jusqu'à 20 : on traverse souvent la dizaine (15 − 8)
      a = rand(11, 18);
      b = rand(a - 9, 9);
    } else {
      a = rand(11, 20);
      b = rand(1, 9);
    }
    return { a, b, op: "sub", result: a - b };
  }
  if (m.op === "div") {
    // Division exacte : on part d'une multiplication (b × résultat = a)
    let r;
    if (n) {
      if (!deck.length) deck.push(...shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]));
      b = n;
      r = deck.pop();
    } else {
      b = rand(2, 9);
      r = rand(2, 10);
    }
    return { a: b * r, b, op: "div", result: r };
  }
  if (n) {
    if (!deck.length) deck.push(...shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]));
    a = n;
    b = deck.pop();
  } else {
    a = rand(2, 9);
    b = rand(2, 9);
  }
  return { a, b, op: "mul", result: a * b };
}

// Trois mauvaises réponses plausibles (proches de la bonne)
function makeChoices(q, mode) {
  const max = MODES[mode].max;
  const set = new Set([q.result]);
  // Multiplication : les voisins dans la table (r ± a) sont les pièges classiques
  const near = q.op === "mul" ? [q.a, -q.a, 1, -1, 2, -2, 10, -10] : [-1, 1, -2, 2, 3, -3];
  for (const d of shuffle(near)) {
    const v = q.result + d;
    if (v >= 0 && v <= max + 3) set.add(v);
    if (set.size === 4) break;
  }
  while (set.size < 4) set.add(rand(0, max));
  return shuffle([...set]);
}

/* =========================================================
   CATALOGUE
   ========================================================= */
// Cheminées qui fument : [x, y] en fraction de l'image (0 à 1)
const SMOKE = {
  house: [[0.66, 0.12]],
  house_with_garden: [[0.70, 0.11]],
  houses: [[0.41, 0.19], [0.67, 0.20]],
  school: [[0.66, 0.22]],
  convenience_store: [[0.66, 0.21]],
};
// Bâtiments dont les fenêtres s'allument la nuit
const LIT = new Set(["house", "hut", "shop", "school", "post", "bank", "hospital", "hotel", "castle", "camping"]);

// Maisons : 3 niveaux, on améliore en touchant la maison
const HOUSE = [
  // scale : taille sur la carte, pour qu'on voie la maison grandir
  { img: "house",             name: "Maison",        cost: 10, pop: 3,  scale: 1 },
  { img: "house_with_garden", name: "Jolie maison",  cost: 30, pop: 6,  scale: 1.15 },
  { img: "houses",            name: "Grande maison", cost: 50, pop: 10, scale: 1.35 },
];

// Construire une maison : chaque étape se gagne en réussissant des calculs.
// L'image se « remplit » de bas en haut : fondations, murs, fenêtres, toit, cheminée.
const HOUSE_STEPS = ["Les fondations", "Les murs", "Les fenêtres", "Le toit", "La cheminée"];
const ANSWERS_PER_STEP = 2;
const HOUSE_ANSWERS = HOUSE_STEPS.length * ANSWERS_PER_STEP;
const underConstruction = p => !!p && p.id === "house" && p.build !== undefined;
const houseStep = p => Math.min(HOUSE_STEPS.length, Math.floor(p.build / ANSWERS_PER_STEP)); // étapes terminées
const finishedHouse = p => p.id === "house" && !underConstruction(p);

// Constructions posées sur un emplacement
const BUILDINGS = {
  house:    { cat: "maisons",    name: "Maison",        img: "house",             cost: 10,  level: 1 },
  hut:      { cat: "batiments",  name: "Cabane",        img: "hut",               cost: 6,   level: 1 },
  camping:  { cat: "batiments",  name: "Camping",       img: "camping",           cost: 12,  level: 1 },
  fountain: { cat: "batiments",  name: "Fontaine",      img: "fountain",          cost: 15,  level: 2 },
  shop:     { cat: "batiments",  name: "Épicerie",      img: "convenience_store", cost: 25,  level: 2 },
  school:   { cat: "batiments",  name: "École",         img: "school",            cost: 40,  level: 3 },
  post:     { cat: "batiments",  name: "La Poste",      img: "post_office",       cost: 45,  level: 3 },
  bank:     { cat: "batiments",  name: "Banque",        img: "bank",              cost: 50,  level: 4 },
  hospital: { cat: "batiments",  name: "Hôpital",       img: "hospital",          cost: 60,  level: 4 },
  hotel:    { cat: "batiments",  name: "Hôtel",         img: "hotel",             cost: 70,  level: 5 },
  circus:   { cat: "batiments",  name: "Cirque",        img: "circus_tent",       cost: 60,  level: 5 },
  wheel:    { cat: "batiments",  name: "Grande roue",   img: "ferris_wheel",      cost: 90,  level: 6 },
  stadium:  { cat: "batiments",  name: "Stade",         img: "stadium",           cost: 110, level: 7 },
  castle:   { cat: "batiments",  name: "Château",       img: "castle",            cost: 150, level: 8 },
  // Production : on plante, on arrose (gouttes gagnées en jouant), on récolte des étoiles
  // stages : une image par étape (terre vide, graines, pousses, mûr) ; sinon la même image est simulée
  wheat:    { cat: "production", name: "Champ de blé",  img: "wheat_ripe",    cost: 8,  level: 1, harvest: 2,
              stages: ["crop_empty", "crop_seed", "wheat_sprout", "wheat_ripe"] },
  carrot:   { cat: "production", name: "Potager",       img: "carrot_ripe",   cost: 10, level: 1, harvest: 2,
              stages: ["crop_empty", "crop_seed", "carrot_sprout", "carrot_ripe"] },
  sunflower:{ cat: "production", name: "Tournesols",    img: "sunflower_ripe", cost: 12, level: 2, harvest: 3,
              stages: ["crop_empty", "crop_seed", "sunflower_sprout", "sunflower_ripe"] },
  corn:     { cat: "production", name: "Maïs",          img: "corn_ripe",     cost: 14, level: 2, harvest: 3,
              stages: ["crop_empty", "crop_seed", "corn_sprout", "corn_ripe"] },
  berry:    { cat: "production", name: "Fraises",       img: "strawberry_ripe", cost: 18, level: 3, harvest: 4,
              stages: ["crop_empty", "crop_seed", "strawberry_sprout", "strawberry_ripe"] },
  apple:    { cat: "production", name: "Verger",        img: "apple_ripe",    cost: 22, level: 3, harvest: 4,
              stages: ["crop_empty", "crop_seed", "apple_sprout", "apple_ripe"] },
  bees:     { cat: "production", name: "Ruche",         img: "beehive",       cost: 28, level: 4, harvest: 5 },
  tractor:  { cat: "production", name: "Tracteur",      img: "tractor",       cost: 40, level: 5, harvest: 6 },
};
// Étapes des cultures : EMPTY (terre vide) → 0 (graines) → 1 (pousses) → RIPE (mûr)
const EMPTY = -1, RIPE = 2;

const BUILD_TABS = [
  { id: "maisons",    label: "Maisons",    img: "house" },
  { id: "batiments",  label: "Bâtiments",  img: "school" },
  { id: "production", label: "Production", img: "sheaf_of_rice" },
];

// Décorations : posées librement sur l'herbe
const DECOS = {
  tulip:    { cat: "fleurs", name: "Tulipe",     img: "tulip",            cost: 2,  level: 1 },
  blossom:  { cat: "fleurs", name: "Marguerite", img: "blossom",          cost: 2,  level: 1 },
  rose:     { cat: "fleurs", name: "Rose",       img: "rose",             cost: 3,  level: 1 },
  hibiscus: { cat: "fleurs", name: "Hibiscus",   img: "hibiscus",         cost: 3,  level: 2 },
  sakura:   { cat: "fleurs", name: "Fleur rose", img: "cherry_blossom",   cost: 4,  level: 2 },
  clover:   { cat: "fleurs", name: "Trèfle",     img: "four_leaf_clover", cost: 5,  level: 3 },
  tree:     { cat: "arbres", name: "Arbre",      img: "deciduous_tree",   cost: 4,  level: 1 },
  pine:     { cat: "arbres", name: "Sapin",      img: "evergreen_tree",   cost: 4,  level: 1 },
  cactus:   { cat: "arbres", name: "Cactus",     img: "cactus",           cost: 6,  level: 2 },
  palm:     { cat: "arbres", name: "Palmier",    img: "palm_tree",        cost: 8,  level: 3 },
  rock:     { cat: "nature", name: "Rocher",     img: "rock",             cost: 2,  level: 1 },
  log:      { cat: "nature", name: "Bûche",      img: "wood",             cost: 3,  level: 1 },
  mushroom: { cat: "nature", name: "Champignon", img: "mushroom",         cost: 3,  level: 1 },
  plant:    { cat: "objets", name: "Plante",     img: "potted_plant",     cost: 4,  level: 1 },
  mailbox:  { cat: "objets", name: "Boîte aux lettres", img: "mailbox",   cost: 6,  level: 2 },
  tent:     { cat: "objets", name: "Tente",      img: "tent",             cost: 8,  level: 2 },
  carousel: { cat: "objets", name: "Manège",     img: "carousel_horse",   cost: 20, level: 4 },
  rainbow:  { cat: "objets", name: "Arc-en-ciel", img: "rainbow",         cost: 25, level: 5 },
  moai:     { cat: "objets", name: "Statue",     img: "moai",             cost: 30, level: 6 },
};
const DECO_TABS = [
  { id: "all",    label: "Toutes" },
  { id: "fleurs", label: "Fleurs" },
  { id: "arbres", label: "Arbres" },
  { id: "nature", label: "Nature" },
  { id: "objets", label: "Objets" },
];

// Animaux : ils se promènent tout seuls (right = l'image regarde à droite)
const ANIMALS = {
  // size : taille relative sur la carte (1 = taille normale)
  chick:    { name: "Poussin",  img: "baby_chick", cost: 5,  level: 1, size: 0.6 },
  rooster:  { name: "Coq",      img: "rooster",    cost: 10, level: 1, size: 0.95 },
  rabbit:   { name: "Lapin",    img: "rabbit",     cost: 15, level: 1, size: 0.75 },
  snail:    { name: "Escargot", img: "snail",      cost: 8,  level: 1, speed: 0.25 },
  duck:     { name: "Canard",   img: "duck",       cost: 15, level: 2 },
  hedgehog: { name: "Hérisson", img: "hedgehog",   cost: 18, level: 2 },
  turtle:   { name: "Tortue",   img: "turtle",     cost: 18, level: 2, speed: 0.4 },
  cat:      { name: "Chat",     img: "cat",        cost: 25, level: 2 },
  dog:      { name: "Chien",    img: "dog",        cost: 30, level: 3 },
  squirrel: { name: "Écureuil", img: "chipmunk",   cost: 25, level: 3 },
  sheep:    { name: "Mouton",   img: "ewe",        cost: 35, level: 3 },
  pig:      { name: "Cochon",   img: "pig",        cost: 35, level: 4 },
  goat:     { name: "Chèvre",   img: "goat",       cost: 40, level: 4 },
  cow:      { name: "Vache",    img: "cow",        cost: 45, level: 5 },
  swan:     { name: "Cygne",    img: "swan",       cost: 45, level: 5 },
  horse:    { name: "Cheval",   img: "horse",      cost: 60, level: 6 },
  llama:    { name: "Lama",     img: "llama",      cost: 70, level: 7 },
};
const MAX_ANIMALS = 30;

// Niveaux du monde (selon la valeur de tout ce qui est construit)
const LEVELS = [0, 25, 70, 150, 270, 440, 680, 1000];

/* ---------- la carte (unités = pixels de l'image de fond, 2664 × 2246) ---------- */
// La carte est bien plus grande que l'écran : on la fait glisser du doigt et on zoome.
// Elle prolonge l'ancienne (1448 × 1086) : le coin en haut à gauche (rivière, pont) est
// le même, donc les anciennes sauvegardes gardent leurs coordonnées.
const MAP_W = 2664, MAP_H = 2246;
const VIEW_W = 1448, VIEW_H = 1086; // zoom 1 = ce morceau de carte remplit l'écran (comme avant)
const START_X = 760, START_Y = 600; // point de la carte au centre de l'écran au démarrage
// Anciens emplacements fixes : servent seulement à migrer les anciennes sauvegardes
const LEGACY_PLOTS = [
  { x: 612, y: 560 }, { x: 968, y: 772 }, { x: 855, y: 262 }, { x: 765, y: 925 },
  { x: 438, y: 780 }, { x: 1080, y: 470 }, { x: 230, y: 455 }, { x: 1285, y: 615 },
  { x: 480, y: 380 }, { x: 1140, y: 690 },
];
// Combien de constructions le monde peut accueillir (augmente avec le niveau)
const buildingCapacity = level => Math.min(30, 2 + 3 * level);
// Tailles des objets sur la carte (même unité)
const SIZE = { house: 150, building: 150, production: 140, deco: 58, tree: 84, animal: 90, villager: 100 };
// La prairie : on y pose les décorations et les animaux s'y promènent
const MEADOW = [
  [2476, 1183], [2446, 1280], [2338, 1360], [2412, 1472], [2383, 1565], [2345, 1655], [2295, 1739], [2253, 1828], [2193, 1905],
  [2118, 1969], [2047, 2035], [1927, 2033], [1723, 1860], [1662, 1892], [1599, 1918], [1534, 1938], [1480, 2020], [1411, 2086],
  [1332, 2089], [1253, 2086], [1184, 2020], [1130, 1936], [1065, 1916], [1002, 1890], [942, 1858], [734, 2037], [616, 2036],
  [503, 2012], [459, 1916], [398, 1837], [367, 1740], [311, 1659], [274, 1568], [304, 1458], [284, 1368], [262, 1277],
  [258, 1183], [272, 1090], [274, 997], [246, 892], [276, 799], [263, 684], [286, 579], [342, 490], [407, 407],
  [488, 339], [577, 284], [729, 321], [834, 320], [930, 320], [1013, 305], [1099, 314], [1176, 297], [1254, 286],
  [1332, 283], [1412, 265], [1495, 261], [1574, 279], [1652, 303], [1732, 326], [1844, 296], [1979, 259], [2066, 308],
  [2144, 371], [2211, 445], [2310, 498], [2366, 586], [2345, 711], [2383, 801], [2439, 886], [2303, 1012], [2314, 1097],
];
// La prairie de l'ancienne carte : ce qui y était posé reste à sa place
const OLD_MEADOW = [
  [300, 300], [430, 245], [560, 215], [800, 210], [910, 225], [980, 260], [1080, 300],
  [1210, 330], [1300, 390], [1320, 520], [1250, 600], [1240, 700], [1200, 800], [1110, 880],
  [980, 950], [800, 975], [620, 960], [440, 880], [300, 830], [190, 780], [160, 620],
  [170, 470], [250, 380],
];
// La rivière et la cascade (en haut à gauche)
const WATER = [[0, 0], [420, 0], [420, 130], [300, 200], [270, 300], [200, 380], [0, 450]];

function inPolygon(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
const inWater = (x, y) => inPolygon(x, y, WATER);
const onGrass = (x, y) => inPolygon(x, y, MEADOW) || inPolygon(x, y, OLD_MEADOW);

/* =========================================================
   SAUVEGARDE
   ========================================================= */
/* Profils : chaque enfant a son propre village (sa propre sauvegarde).
   Le premier profil garde l'ancienne clé, pour ne rien perdre des parties d'avant. */
const PROFILES_KEY = "petit-monde-profils";
const profileKey = id => id === "p1" ? "petit-monde-v1" : "petit-monde-v1-" + id;
function loadProfiles() {
  try {
    // La liste tout juste changée est gardée aussi pour l'onglet : certains navigateurs
    // n'ont pas fini d'écrire la sauvegarde quand la page se recharge
    const fresh = JSON.parse(sessionStorage.getItem("profils-a-jour"));
    sessionStorage.removeItem("profils-a-jour");
    if (fresh && Array.isArray(fresh.list) && fresh.list.length) localStorage.setItem(PROFILES_KEY, JSON.stringify(fresh));
  } catch (e) { /* ignoré */ }
  try {
    const p = JSON.parse(localStorage.getItem(PROFILES_KEY));
    if (p && Array.isArray(p.list) && p.list.length) {
      if (!p.list.includes(p.current)) p.current = p.list[0];
      return p;
    }
  } catch (e) { /* stockage indisponible */ }
  return { list: ["p1"], current: "p1" };
}
const profiles = loadProfiles();
const saveProfiles = () => { try { localStorage.setItem(PROFILES_KEY, JSON.stringify(profiles)); } catch (e) { /* ignoré */ } };
const SAVE_KEY = profileKey(profiles.current);

/* Code secret d'un profil (4 chiffres, choisi par les parents dans Paramètres).
   Gardé seulement sur l'appareil, dans la liste des profils.
   Un profil avec code reste ouvert pour l'onglet tant qu'on ne change pas de joueur
   et que le jeu n'est pas resté fermé plus de 5 minutes. */
const pinOf = id => profiles.pins?.[id] || "";
function openIds() { try { return JSON.parse(sessionStorage.getItem("profils-ouverts")) || []; } catch (e) { return []; } }
function setOpen(id, on) {
  try {
    const ids = openIds().filter(x => x !== id);
    if (on) ids.push(id);
    sessionStorage.setItem("profils-ouverts", JSON.stringify(ids));
  } catch (e) { /* ignoré */ }
}
const isLocked = id => !!pinOf(id) && !openIds().includes(id);
// Nom et personnage d'un profil, lus dans sa sauvegarde
function profileLook(id) {
  try { const a = JSON.parse(localStorage.getItem(profileKey(id)))?.avatar; if (a) return a; } catch (e) { /* ignoré */ }
  return { name: "", kid: 0 };
}
function switchProfile(id, fresh = false, play = false, unlock = true) {
  setOpen(profiles.current, false);   // on referme le profil qu'on quitte
  if (unlock) setOpen(id, true);      // le nouveau a déjà donné son code (ou n'en a pas)
  profiles.current = id;
  saveProfiles();
  try {
    if (fresh) sessionStorage.setItem("nouveau-profil", "1");
    if (play) sessionStorage.setItem("jouer-direct", "1"); // changement en cours de jeu : on y retourne
    sessionStorage.setItem("profils-a-jour", JSON.stringify(profiles));
  } catch (e) { /* ignoré */ }
  // petit délai : certains navigateurs n'ont pas fini d'écrire la sauvegarde au rechargement
  setTimeout(() => location.reload(), 120);
}

function freshState() {
  return {
    stars: 10, // petit cadeau pour construire tout de suite
    mapVersion: 3, // 3 = constructions posées librement (x, y)
    plots: {},  // index -> { id, lvl, day }
    decos: [],  // { id, x, y }
    animals: [], // { id }
    avatar: { name: "", ...Perso.DEFAULT_LOOK }, // le personnage de l'enfant
    villagers: [], // habitants : { look, name }
    orders: [],    // commandes des habitants
    orderCooldown: 0,
    lastGift: "",  // date du dernier cadeau du jour
    // énergie : chaque partie de calculs coûte un cœur, qui se recharge avec le temps (réglable par les parents)
    settings: { sound: true, length: 10, input: "choices", daynight: "auto", energyOn: true, energyMax: 5, energyRefill: 30 },
    energy: { value: 5, at: 0 },
    stats: {},  // mode -> { played, good, total, best, bestOf }
    counters: { correct: 0, perfect: 0, harvest: 0, byMode: {} },
    mode: "grand", // "grand" (CP-CM2) ou "petit" (maternelle, maternelle.js)
    water: 3, // gouttes d'eau pour arroser les cultures (gagnées en jouant)
    claimed: [],
  };
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (saved) {
      const s = freshState();
      if (!saved.mapVersion || saved.mapVersion < 2) {
        // Ancienne carte (400 × 660) : on replace les décorations dans la nouvelle prairie
        saved.decos = (saved.decos || []).map(d => {
          let x = Math.round(250 + (d.x - 36) / 328 * 1000);
          let y = Math.round(260 + (d.y - 118) / 522 * 700);
          if (!onGrass(x, y)) ({ x, y } = randomSpot({}));
          return { ...d, x, y };
        });
      }
      if (saved.mapVersion !== 3) {
        // Anciens emplacements fixes : chaque construction garde sa place, désormais déplaçable
        for (const [key, p] of Object.entries(saved.plots || {})) {
          const pos = LEGACY_PLOTS[key];
          if (p.x === undefined && pos) { p.x = pos.x; p.y = pos.y + 26; }
        }
        saved.mapVersion = 3;
      }
      // Anciennes cultures (récolte quotidienne) : elles sont mûres tout de suite
      for (const p of Object.values(saved.plots || {})) {
        if (BUILDINGS[p.id]?.harvest && p.stage === undefined) p.stage = RIPE;
      }
      // Ancien personnage (images) : on le convertit en personnage dessiné
      // Anciens personnages (à composer pièce par pièce) : on leur attribue un des enfants peints
      if (saved.avatar && !Number.isInteger(saved.avatar.kid)) saved.avatar = { name: saved.avatar.name || "", ...Perso.migrate(saved.avatar) };
      for (const v of saved.villagers || []) if (!Number.isInteger(v.look?.kid)) v.look = Perso.migrate(v.look);
      return Object.assign(s, saved, {
        avatar: Object.assign(s.avatar, saved.avatar),
        settings: Object.assign(s.settings, saved.settings),
        counters: Object.assign(s.counters, saved.counters),
      });
    }
    // Ancienne version (« Mon Village des Calculs ») : on garde les étoiles (premier profil seulement)
    const old = profiles.current === "p1" && JSON.parse(localStorage.getItem("village-calculs-v1"));
    if (old) {
      const s = freshState();
      s.stars += old.stars || 0;
      return s;
    }
  } catch (e) { /* stockage indisponible : on repart de zéro */ }
  return freshState();
}

function save() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) { /* ignoré */ }
}

let state = load();

/* =========================================================
   OUTILS D'INTERFACE
   ========================================================= */
function show(name) {
  $("screen-quiz").classList.remove("active");
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  $("screen-" + name).classList.add("active");
  if (name === "world") renderWorld();
}
const isActive = name => $("screen-" + name).classList.contains("active");

let toastTimer;
function toast(text) {
  const t = $("toast");
  t.innerHTML = text;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2000);
}

function confetti(images = ["star", "sparkles", "party_popper", "cherry_blossom"]) {
  for (let i = 0; i < 26; i++) {
    const s = document.createElement("img");
    s.className = "fall";
    s.src = IMG(images[i % images.length]);
    s.style.left = Math.random() * 100 + "vw";
    s.style.animationDelay = Math.random() * 0.6 + "s";
    $("fx").appendChild(s);
    setTimeout(() => s.remove(), 2600);
  }
}

// Petites étoiles qui s'envolent vers le compteur
function flyStars(fromEl, n) {
  const from = fromEl.getBoundingClientRect();
  const to = $("stars").closest(".pill").getBoundingClientRect();
  for (let i = 0; i < Math.min(n, 6); i++) {
    const s = document.createElement("img");
    s.className = "fly";
    s.src = IMG("star");
    s.style.left = from.left + from.width / 2 - 17 + "px";
    s.style.top = from.top + from.height / 2 - 17 + "px";
    $("fx").appendChild(s);
    setTimeout(() => {
      s.style.left = to.left + 4 + "px";
      s.style.top = to.top + 2 + "px";
      s.style.transform = "scale(.7)";
    }, 30 + i * 90);
    setTimeout(() => s.remove(), 900 + i * 90);
  }
}

function hearts(el) {
  const r = el.getBoundingClientRect();
  for (let i = 0; i < 3; i++) {
    const h = document.createElement("img");
    h.className = "heart";
    h.src = IMG("red_heart");
    h.style.left = r.left + r.width / 2 - 13 + (i - 1) * 18 + "px";
    h.style.top = r.top + "px";
    h.style.animationDelay = i * 0.12 + "s";
    $("fx").appendChild(h);
    setTimeout(() => h.remove(), 1400);
  }
}

function puff(el) {
  const r = el.getBoundingClientRect();
  for (let i = 0; i < 6; i++) {
    const p = document.createElement("img");
    p.className = "puff";
    p.src = IMG(i % 2 ? "sparkles" : "star");
    const angle = (i / 6) * Math.PI * 2;
    p.style.left = r.left + r.width / 2 + "px";
    p.style.top = r.top + r.height * 0.6 + "px";
    p.style.setProperty("--dx", Math.cos(angle) * 50 + "px");
    p.style.setProperty("--dy", Math.sin(angle) * 36 + "px");
    $("fx").appendChild(p);
    setTimeout(() => p.remove(), 700);
  }
}

function bump(el) {
  el.classList.remove("bump");
  void el.offsetWidth;
  el.classList.add("bump");
}

// Dessine le personnage de l'enfant partout où il apparaît (data-avatar = head | bust | full)
function renderAvatars() {
  document.querySelectorAll("[data-avatar]").forEach(el => {
    el.innerHTML = Perso.svg(state.avatar, el.dataset.avatar || "bust");
  });
  if ($("profiles")?.childElementCount) renderProfiles();
}

/* ---------- sons (générés, sans fichiers) ---------- */
let audio;
function beep(notes, type = "triangle") {
  if (!state.settings.sound) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    let t = audio.currentTime;
    for (const [freq, dur] of notes) {
      const o = audio.createOscillator();
      const g = audio.createGain();
      o.type = type;
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g).connect(audio.destination);
      o.start(t);
      o.stop(t + dur);
      t += dur * 0.8;
    }
  } catch (e) { /* pas de son, tant pis */ }
}
const SOUND = {
  good:  () => beep([[660, .12], [880, .22]]),
  bad:   () => beep([[320, .22]]),
  build: () => beep([[523, .1], [659, .1], [784, .2]]),
  coin:  () => beep([[988, .08], [1319, .2]], "sine"),
  win:   () => beep([[523, .12], [659, .12], [784, .12], [1047, .4]]),
  tap:   () => beep([[520, .05]], "sine"),
  pop:   () => beep([[700, .06], [900, .08]], "sine"),
};

/* =========================================================
   CALCULS SUR LE MONDE
   ========================================================= */
function buildingValue(p) {
  if (p.id === "house") return HOUSE.slice(0, p.lvl).reduce((s, h) => s + h.cost, 0);
  return BUILDINGS[p.id].cost;
}
function worldValue() {
  let v = 0;
  for (const p of Object.values(state.plots)) v += buildingValue(p);
  for (const d of state.decos) v += DECOS[d.id].cost;
  for (const a of state.animals) v += ANIMALS[a.id].cost;
  return v;
}
function levelInfo() {
  const v = worldValue();
  let i = 0;
  while (i + 1 < LEVELS.length && v >= LEVELS[i + 1]) i++;
  const next = LEVELS[i + 1];
  return { level: i + 1, progress: next ? (v - LEVELS[i]) / (next - LEVELS[i]) : 1 };
}
const currentLevel = () => levelInfo().level;
const countBuilt = id => Object.values(state.plots).filter(p => p.id === id && !underConstruction(p)).length;
const maxHouseLevel = () => Math.max(0, ...Object.values(state.plots).filter(finishedHouse).map(p => p.lvl));

function spend(n) {
  if (state.stars < n) return false;
  state.stars -= n;
  return true;
}

// Appelé après chaque achat : vérifie si le monde a changé de niveau
function afterChange(levelBefore) {
  save();
  const after = currentLevel();
  renderWorld();
  if (after > levelBefore) {
    SOUND.win();
    confetti();
    const more = buildingCapacity(after) - buildingCapacity(levelBefore);
    toast(`Niveau ${after} !` + (more ? `<br>Tu peux construire un bâtiment de plus` : `<br>De nouvelles choses à découvrir`));
  }
}

/* =========================================================
   MON MONDE : affichage
   ========================================================= */
let placing = null;       // { kind: "building" | "deco", id }
let moveMode = false;     // mode « déplacer » (bouton ✋)
let moving = null;        // élément soulevé : { type: "plot" | "deco", key }

function cancelEditing() {
  placing = null;
  moveMode = false;
  moving = null;
}

// La carte couvre tout l'écran ; les boutons flottent par-dessus.
// On la fait glisser dans tous les sens, et on zoome (pincer, molette, boutons).
const ZOOM_MAX = 2; // au-delà, l'image de fond devient floue
let panX = null, panY = null;
let zoom = 1;       // 1 = la carte remplit l'écran ; 2 = deux fois plus grande
let zoomAnim = 0;
let zoomTarget = null; // zoom visé pendant une animation : des clics rapides s'additionnent

const baseScale = area => Math.max(area.clientWidth / VIEW_W, area.clientHeight / VIEW_H);
// On peut reculer jusqu'à voir toute la carte (elle couvre toujours l'écran)
const zoomMin = area => Math.max(area.clientWidth / MAP_W, area.clientHeight / MAP_H) / baseScale(area);

function sizeMap() {
  const area = $("map-area");
  const map = $("map");
  const vw = area.clientWidth, vh = area.clientHeight;
  if (!vh) return; // écran pas encore affiché
  if (panX === null) zoom = vh > vw ? 1 : 1.2; // un peu rapproché sur ordinateur et tablette
  const scale = baseScale(area) * zoom;
  const w = MAP_W * scale, h = MAP_H * scale;
  map.style.width = w + "px";
  map.style.height = h + "px";
  map.style.setProperty("--u", scale * VIEW_H / 660 + "px");
  if (panX === null) {
    panX = START_X * scale - vw / 2;
    panY = START_Y * scale - vh / 2;
  }
  setPan(panX, panY);
  $("zoom-in").disabled = zoom >= ZOOM_MAX - 0.01;
  $("zoom-out").disabled = zoom <= zoomMin(area) + 0.01;
}

function setPan(x, y = panY, smooth = false) {
  const area = $("map-area");
  const map = $("map");
  const maxX = Math.max(0, map.offsetWidth - area.clientWidth);
  const maxY = Math.max(0, map.offsetHeight - area.clientHeight);
  panX = Math.min(maxX, Math.max(0, x));
  panY = Math.min(maxY, Math.max(0, y || 0));
  map.classList.toggle("smooth", smooth);
  map.style.transform = `translate(${-panX}px, ${-panY}px)`;
}

// Zoome en gardant fixe le point (fx, fy) de l'écran (le doigt, le curseur, le centre)
function setZoomAt(z, fx, fy) {
  const area = $("map-area");
  if (!area.clientHeight) return;
  const base = baseScale(area);
  const before = base * zoom;
  const mx = (panX + fx) / before, my = (panY + fy) / before; // point de la carte sous (fx, fy)
  zoom = Math.min(ZOOM_MAX, Math.max(zoomMin(area), z));
  sizeMap();
  const after = base * zoom;
  setPan(mx * after - fx, my * after - fy);
}

function stopZoomAnim() {
  cancelAnimationFrame(zoomAnim);
  zoomTarget = null;
}

function animateZoom(target, fx, fy) {
  cancelAnimationFrame(zoomAnim);
  target = Math.min(ZOOM_MAX, Math.max(zoomMin($("map-area")), target));
  zoomTarget = target;
  const from = zoom, t0 = performance.now();
  const step = now => {
    const k = Math.min(1, (now - t0) / 220);
    setZoomAt(from + (target - from) * (1 - (1 - k) ** 3), fx, fy);
    if (k < 1) zoomAnim = requestAnimationFrame(step);
    else zoomTarget = null;
  };
  zoomAnim = requestAnimationFrame(step);
}

// Place un élément sur la carte (x, y = point au sol ; w = largeur)
function place(el, x, y, w) {
  el.style.left = (x / MAP_W) * 100 + "%";
  el.style.top = (y / MAP_H) * 100 + "%";
  if (w) el.style.width = (w / MAP_W) * 100 + "%";
  el.style.zIndex = Math.round(y);
}

function renderWorld() {
  ensureVillagers();
  ensureOrders();
  renderGift();
  $("stars").textContent = state.stars;
  $("water").textContent = state.water;
  renderEnergy();
  $("water-pill").hidden = !Object.values(state.plots).some(isCrop);
  const { level, progress } = levelInfo();
  $("level-name").textContent = "Niveau " + level;
  $("level-progress").style.width = Math.round(progress * 100) + "%";
  renderAvatars();
  renderQuestBadge();
  sizeMap();
  renderMap(level);
  renderPlacing();
}

function renderMap(level) {
  const layer = $("layer");
  // On garde les animaux (ils se déplacent) et on redessine le reste
  layer.querySelectorAll(":scope > :not(.animal)").forEach(el => el.remove());

  for (const [key, built] of Object.entries(state.plots)) layer.appendChild(buildingEl(key, built));
  renderLights();

  state.decos.forEach((d, i) => {
    const def = DECOS[d.id];
    const el = document.createElement("button");
    el.className = "obj deco" + (def.cat === "fleurs" || def.cat === "arbres" ? " sway" : "")
      + (moving?.type === "deco" && moving.key === String(i) ? " lifted" : "");
    el.dataset.deco = i;
    el.innerHTML = `<img src="${IMG(def.img)}" alt="${def.name}">`;
    place(el, d.x, d.y, def.cat === "arbres" ? SIZE.tree : SIZE.deco);
    el.addEventListener("click", e => {
      e.stopPropagation();
      if (moveMode) return pickUp("deco", i);
      onDeco(i, el);
    });
    layer.appendChild(el);
  });

  syncAnimals();
  syncVillagers();
}

// Image d'une maison en construction : un fantôme pâle, et la partie déjà construite en couleur
function siteHtml(built, name) {
  const shown = houseStep(built) / HOUSE_STEPS.length;
  return `<span class="site-house">
      <img class="ghost" src="${IMG("house")}" alt="">
      <img class="real" src="${IMG("house")}" alt="${name}" style="clip-path:inset(${Math.round((1 - shown) * 100)}% 0 0 0)">
    </span>`;
}

function buildingEl(i, built) {
  if (underConstruction(built)) {
    const el = document.createElement("button");
    el.className = "obj building site" + (moving?.type === "plot" && moving.key === String(i) ? " lifted" : "");
    el.dataset.plot = i;
    el.innerHTML = siteHtml(built, "Maison en construction")
      + `<span class="harvest hammer"><img src="${IMG("hammer")}" alt="Construire"></span>`;
    place(el, built.x, built.y, SIZE.building);
    el.addEventListener("click", e => {
      e.stopPropagation();
      if (moveMode) return pickUp("plot", i);
      if (placing) return toast("Touche un endroit libre sur l'herbe");
      onSite(i, el);
    });
    return el;
  }
  const isHouse = built.id === "house";
  const def = isHouse ? HOUSE[built.lvl - 1] : BUILDINGS[built.id];
  const production = BUILDINGS[built.id].cat === "production";
  const stages = production && BUILDINGS[built.id].stages;
  const el = document.createElement("button");
  el.className = "obj building" + (production
    ? " crop " + (stages ? "drawn" : "sway " + STAGE_CLASS[cropStage(built)])
    : "") + (moving?.type === "plot" && moving.key === String(i) ? " lifted" : "");
  el.dataset.plot = i;
  const image = stages ? stages[cropStage(built) + 1] : def.img;
  let html = `<img src="${IMG(image)}" alt="${def.name}">`;
  if (production) {
    const [icon, label] = cropBubble(built);
    html += icon === "wait"
      ? `<span class="harvest wait" title="${label}">${HOURGLASS}<small>${waitText(built)}</small></span>`
      : `<span class="harvest ${icon}"><img src="${IMG(icon)}" alt="${label}"></span>`;
  }
  for (const [cx, cy] of SMOKE[def.img] || []) {
    html += `<span class="smoke" style="left:${cx * 100}%;top:${cy * 100}%"><i></i><i></i><i></i></span>`;
  }
  el.innerHTML = html;
  place(el, built.x, built.y, (production ? SIZE.production : SIZE.building) * (def.scale || 1));
  el.addEventListener("click", e => {
    e.stopPropagation();
    if (moveMode) return pickUp("plot", i);
    if (placing) return toast("Touche un endroit libre sur l'herbe");
    production ? onCrop(i, el) : onBuilding(i, el);
  });
  return el;
}

function renderPlacing() {
  const bar = $("placing");
  const img = $("placing-img");
  $("map").classList.toggle("placing-building", placing?.kind === "building");
  $("btn-move").classList.toggle("active", moveMode);
  if (!placing && !moveMode) { bar.hidden = true; return; }
  bar.hidden = false;
  if (moveMode) {
    const item = moving && (moving.type === "plot" ? state.plots[moving.key] : state.decos[moving.key]);
    const def = item && (moving.type === "deco" ? DECOS[item.id]
      : item.id === "house" ? HOUSE[item.lvl - 1] : BUILDINGS[item.id]);
    img.hidden = !def;
    if (def) img.src = IMG(def.img);
    $("placing-text").textContent = def ? "Touche l'herbe pour le poser" : "Touche ce que tu veux déplacer";
    return;
  }
  const def = placing.kind === "building" ? BUILDINGS[placing.id] : DECOS[placing.id];
  img.hidden = false;
  img.src = IMG(def.img);
  $("placing-text").textContent = placing.kind === "building"
    ? "Touche l'herbe pour construire"
    : "Touche l'herbe pour poser";
}

/* =========================================================
   MON MONDE : actions
   ========================================================= */
// Emplacement valide pour une construction ? Renvoie un message d'erreur, ou null si c'est bon
function checkSpot(x, y, ignoreKey) {
  if (inWater(x, y)) return "Pas dans l'eau !";
  if (!onGrass(x, y)) return "Pose-le sur l'herbe";
  for (const [key, b] of Object.entries(state.plots)) {
    if (key === String(ignoreKey)) continue;
    const dx = (x - b.x) / 130, dy = (y - b.y) / 70;
    if (dx * dx + dy * dy < 1) return "Trop près d'une autre construction";
  }
  return null;
}

const nextKey = () => Math.max(-1, ...Object.keys(state.plots).map(Number)) + 1;
const isFull = () => Object.keys(state.plots).length >= buildingCapacity(currentLevel());

function confirmBuild(id) {
  const def = BUILDINGS[id];
  return ask({
    title: "Construire ici ?",
    img: def.img,
    name: def.name,
    sub: id === "house" ? "Puis réussis des calculs pour la bâtir !" : (def.harvest ? `Récolte : +${def.harvest} étoiles · 2 gouttes d'eau pour pousser` : ""),
    cost: def.cost,
    buttons: [
      { label: "Annuler", cls: "btn-grey", value: false },
      { label: "Construire", cls: "btn-green", value: true, disabled: state.stars < def.cost },
    ],
  });
}

function buildAt(x, y, id) {
  const def = BUILDINGS[id];
  if (!spend(def.cost)) return toast(`Il te manque ${def.cost - state.stars} ${STAR}<br>Joue pour en gagner !`);
  const before = currentLevel();
  const key = nextKey();
  const pos = { x: Math.round(x), y: Math.round(y) };
  state.plots[key] = def.harvest ? { id, lvl: 1, stage: EMPTY, ...pos }
    : id === "house" ? { id, lvl: 1, build: 0, ...pos }
    : { id, lvl: 1, ...pos };
  placing = null; // un bâtiment à la fois (les décorations, elles, se posent à la chaîne)
  SOUND.build();
  afterChange(before);
  const el = document.querySelector(`.building[data-plot="${key}"]`);
  if (el) { el.classList.add("new"); puff(el); }
  if (def.harvest) setTimeout(() => toast("Touche la terre pour planter"), 700);
  if (id === "house") setTimeout(() => openModes(key), 700);
}

// Touche un chantier : on continue la construction avec des calculs
async function onSite(i, el) {
  const built = state.plots[i];
  el.classList.remove("tap");
  void el.offsetWidth;
  el.classList.add("tap");
  SOUND.tap();
  const step = houseStep(built);
  const choice = await ask({
    title: "Chantier",
    img: "house",
    name: `Étape ${step + 1} sur ${HOUSE_STEPS.length} : ${HOUSE_STEPS[step].toLowerCase()}`,
    sub: "Réussis des calculs pour construire ta maison !",
    buttons: [
      { label: "Fermer", cls: "btn-grey", value: null },
      { label: "Démolir", cls: "btn-red", value: "remove" },
      { label: "Construire", cls: "btn-green", value: "build" },
    ],
  });
  if (choice === "build") openModes(i);
  if (choice === "remove") demolish(i);
}

// Touche une construction existante
async function onBuilding(i, el) {
  const built = state.plots[i];
  const def = BUILDINGS[built.id];

  el.classList.remove("tap");
  void el.offsetWidth;
  el.classList.add("tap");
  SOUND.tap();

  const buttons = [{ label: "Fermer", cls: "btn-grey", value: null }];
  let sub = "", cost = null, name = def.name, img = def.img;
  if (built.id === "house") {
    const cur = HOUSE[built.lvl - 1];
    name = cur.name;
    img = cur.img;
    sub = `Niveau ${built.lvl} · ${cur.pop} habitants`;
    const next = HOUSE[built.lvl];
    if (next) {
      cost = next.cost;
      buttons.push({ label: "Améliorer", cls: "btn-green", value: "up", disabled: state.stars < next.cost });
    } else {
      sub += " · niveau maximum !";
    }
  }
  buttons.push({ label: "Démolir", cls: "btn-red", value: "remove" });

  const choice = await ask({ title: name, img, name: cost ? "Améliorer :" : "", sub, cost, buttons });
  if (choice === "up") upgrade(i);
  if (choice === "remove") demolish(i);
}

function upgrade(i) {
  const built = state.plots[i];
  const next = HOUSE[built.lvl];
  if (!next || !spend(next.cost)) return;
  const before = currentLevel();
  built.lvl++;
  SOUND.build();
  afterChange(before);
  const el = document.querySelector(`.building[data-plot="${i}"]`);
  if (el) { el.classList.add("new"); puff(el); }
  toast(`${next.name} !`);
}

async function demolish(i) {
  const built = state.plots[i];
  const refund = Math.floor(buildingValue(built) / 2);
  const ok = await ask({
    title: "Démolir ?",
    img: built.id === "house" ? HOUSE[built.lvl - 1].img : BUILDINGS[built.id].img,
    name: underConstruction(built) ? "Le chantier sera perdu. Tu récupères" : "Tu récupères",
    cost: refund,
    buttons: [
      { label: "Non", cls: "btn-grey", value: false },
      { label: "Démolir", cls: "btn-red", value: true },
    ],
  });
  if (!ok) return;
  delete state.plots[i];
  state.stars += refund;
  save();
  SOUND.pop();
  renderWorld();
}

/* ---------- cultures : planter, arroser, récolter ---------- */
const STAGE_CLASS = { [-1]: "stage-empty", 0: "stage-seed", 1: "stage-sprout", 2: "stage-ripe" };
const isCrop = built => !!BUILDINGS[built.id].harvest;
const cropStage = built => built.stage ?? RIPE;
// Après chaque arrosage la plante pousse un moment (plus la récolte est grosse, plus c'est long)
const growMs = built => (BUILDINGS[built.id].harvest || 2) * (+new URLSearchParams(location.search).get("pousse") || 45) * 1000;
const growing = built => !!built.until && built.until > Date.now();
const waitText = built => {
  const s = Math.max(1, Math.ceil((built.until - Date.now()) / 1000));
  return s >= 60 ? Math.ceil(s / 60) + " min" : s + " s";
};

// Fait avancer les cultures dont le temps de pousse est écoulé
function growCrops() {
  let changed = false;
  for (const p of Object.values(state.plots)) {
    if (p.until && p.until <= Date.now()) {
      p.until = 0;
      if (p.stage < RIPE) p.stage++;
      changed = true;
    }
  }
  if (changed) { save(); if (isActive("world")) renderWorld(); }
}

function cropBubble(built) {
  const stage = cropStage(built);
  if (stage === EMPTY) return ["seedling", "Planter"];
  if (stage === RIPE) return ["star", "Récolter"];
  if (growing(built)) return ["wait", "Ça pousse"];
  return ["droplet", "Arroser"];
}

async function onCrop(i, el) {
  const built = state.plots[i];
  const def = BUILDINGS[built.id];
  const stage = cropStage(built);

  if (stage === EMPTY) {
    built.stage = 0;
    save();
    SOUND.pop();
    fxAt(el, "seedling", "sprout");
    renderWorld();
    return toast(`Planté ! Arrose-le avec une goutte ${DROP}`);
  }

  if (stage === RIPE) {
    built.stage = EMPTY;
    state.stars += def.harvest;
    state.counters.harvest++;
    save();
    SOUND.coin();
    flyStars(el, def.harvest);
    renderWorld();
    return toast(`Récolte : +${def.harvest} ${STAR}<br>Touche la terre pour replanter`);
  }

  // Ça pousse : on patiente
  if (growing(built)) {
    SOUND.tap();
    return toast(`Ça pousse… encore ${waitText(built)}`);
  }

  // Graines ou pousses : il faut de l'eau, puis un peu de patience
  if (state.water > 0) {
    state.water--;
    built.until = Date.now() + growMs(built);
    save();
    SOUND.pop();
    fxAt(el, "droplet", "rain");
    renderWorld();
    bump($("water-pill"));
    toast(`${DROP} Arrosé ! Reviens dans ${waitText(built)}`);
    return;
  }

  SOUND.bad();
  const choice = await ask({
    title: "Plus d'eau !",
    img: "droplet",
    name: "Tes cultures ont soif.",
    sub: "Fais des calculs pour gagner des gouttes d'eau",
    buttons: [
      { label: "Fermer", cls: "btn-grey", value: null },
      { label: "Jouer", cls: "btn-green", value: "play" },
      { label: "Démolir", cls: "btn-red", value: "remove" },
    ],
  });
  if (choice === "play") openModes();
  if (choice === "remove") demolish(i);
}

// Petites images qui tombent (pluie) ou qui jaillissent (pousse) sur un objet
function fxAt(el, image, kind) {
  const r = el.getBoundingClientRect();
  for (let i = 0; i < 5; i++) {
    const d = document.createElement("img");
    d.className = kind === "rain" ? "drop" : "puff";
    d.src = IMG(image);
    if (kind === "rain") {
      d.style.left = r.left + r.width * (0.25 + i * 0.12) + "px";
      d.style.top = r.top + r.height * 0.1 + "px";
      d.style.animationDelay = i * 0.08 + "s";
    } else {
      const angle = (i / 5) * Math.PI * 2;
      d.style.left = r.left + r.width / 2 + "px";
      d.style.top = r.top + r.height * 0.7 + "px";
      d.style.setProperty("--dx", Math.cos(angle) * 40 + "px");
      d.style.setProperty("--dy", Math.sin(angle) * 26 - 20 + "px");
    }
    $("fx").appendChild(d);
    setTimeout(() => d.remove(), 900);
  }
}

// Touche une décoration
async function onDeco(i, el) {
  if (placing) return; // en mode pose, on ne dérange pas
  const d = state.decos[i];
  const def = DECOS[d.id];
  el.classList.remove("tap");
  void el.offsetWidth;
  el.classList.add("tap");
  SOUND.tap();
  const refund = Math.floor(def.cost / 2);
  const ok = await ask({
    title: def.name,
    img: def.img,
    name: "Ranger cette décoration ?",
    sub: refund ? `Tu récupères ${refund} étoiles` : "",
    buttons: [
      { label: "Garder", cls: "btn-grey", value: false },
      { label: "Ranger", cls: "btn-red", value: true },
    ],
  });
  if (!ok) return;
  state.decos.splice(i, 1);
  state.stars += refund;
  save();
  SOUND.pop();
  renderWorld();
}

// Touche la carte (pose d'une décoration)
$("map").addEventListener("click", async e => {
  const r = $("map").getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width * MAP_W;
  const y = (e.clientY - r.top) / r.height * MAP_H;

  if (moveMode) return moving ? dropMoving(x, y) : toast("Touche d'abord ce que tu veux déplacer");

  if (placing?.kind === "building") {
    if (isFull()) {
      cancelEditing();
      renderPlacing();
      return toast("Ton monde est plein pour l'instant !<br>Monte de niveau pour construire plus.");
    }
    const error = checkSpot(x, y);
    if (error) { SOUND.bad(); return toast(error); }
    const id = placing.id;
    if (await confirmBuild(id)) buildAt(x, y, id);
    return;
  }

  if (placing?.kind !== "deco") return;
  if (!onGrass(x, y)) {
    SOUND.bad();
    return toast(inWater(x, y) ? "Pas dans l'eau !" : "Pose-la sur l'herbe");
  }
  const def = DECOS[placing.id];
  if (!spend(def.cost)) {
    placing = null;
    renderPlacing();
    return toast(`Il te manque ${def.cost - state.stars} ${STAR}`);
  }
  const before = currentLevel();
  state.decos.push({ id: placing.id, x: Math.round(x), y: Math.round(y) });
  if (state.stars < def.cost) placing = null;
  SOUND.pop();
  afterChange(before);
  const els = document.querySelectorAll(".obj.deco");
  const el = els[els.length - 1];
  if (el) { el.classList.add("new"); puff(el); }
});

/* ---------- déplacer des constructions et des décorations ---------- */
function pickUp(type, key) {
  moving = { type, key: String(key) };
  SOUND.pop();
  renderWorld();
}

function dropMoving(x, y) {
  const item = moving.type === "plot" ? state.plots[moving.key] : state.decos[moving.key];
  if (!item) { moving = null; return renderWorld(); }
  const error = moving.type === "plot"
    ? checkSpot(x, y, moving.key)
    : (onGrass(x, y) ? null : (inWater(x, y) ? "Pas dans l'eau !" : "Pose-le sur l'herbe"));
  if (error) { SOUND.bad(); return toast(error); }
  item.x = Math.round(x);
  item.y = Math.round(y);
  const { type, key } = moving;
  moving = null;
  save();
  SOUND.build();
  renderWorld();
  const el = document.querySelector(type === "plot" ? `.building[data-plot="${key}"]` : `.obj.deco[data-deco="${key}"]`);
  if (el) { el.classList.add("new"); puff(el); }
}

$("btn-move").addEventListener("click", () => {
  SOUND.tap();
  const on = !moveMode;
  cancelEditing();
  moveMode = on;
  renderPlacing();
});

/* ---------- faire glisser la carte, pincer pour zoomer ---------- */
{
  const area = $("map-area");
  const pointers = new Map(); // doigts (ou souris) posés sur la carte : id -> { x, y }
  let drag = null, pinch = null, dragged = false, dragEnd = 0;
  // Rester appuyé sur une décoration ou un bâtiment : on le soulève et on le fait glisser
  let hold = null; // { timer, type, key, el, lifted }
  const mapPoint = e => {
    const r = $("map").getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * MAP_W, y: (e.clientY - r.top) / r.height * MAP_H };
  };
  const cancelHold = () => { if (hold) clearTimeout(hold.timer); hold = null; };
  const rel = e => { const r = area.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const startDrag = (id, p) => { drag = { x: p.x, y: p.y, panX, panY, id }; };
  const pair = () => {
    const [a, b] = [...pointers.values()];
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) || 1 };
  };

  area.addEventListener("pointerdown", e => {
    if (e.target.closest(".placing, .pan-arrow, .map-tools")) return;
    stopZoomAnim();
    pointers.set(e.pointerId, rel(e));
    cancelHold();
    const obj = !placing && !moveMode && e.target.closest(".obj.deco, .obj.building");
    if (obj && pointers.size === 1) {
      const type = obj.dataset.deco !== undefined ? "deco" : "plot";
      const key = type === "deco" ? obj.dataset.deco : obj.dataset.plot;
      const id = e.pointerId;
      hold = { type, key, el: obj, lifted: false, id };
      hold.timer = setTimeout(() => {
        if (!hold || dragged) return;
        hold.lifted = true;
        drag = null;
        obj.classList.add("lifted", "held");
        try { navigator.vibrate?.(30); } catch (err) { /* ignoré */ }
        SOUND.pop();
        try { area.setPointerCapture(id); } catch (err) { /* ignoré */ }
      }, 450);
    }
    if (pointers.size === 1) {
      dragged = false;
      startDrag(e.pointerId, rel(e));
    } else if (pointers.size === 2) {
      pinch = { d: pair().d, zoom }; // deux doigts : on zoome
      drag = null;
      dragged = true;
      area.classList.add("dragging");
    }
  });
  area.addEventListener("pointermove", e => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, rel(e));
    if (hold?.lifted) {
      const m = mapPoint(e);
      const item = hold.type === "plot" ? state.plots[hold.key] : state.decos[hold.key];
      hold.el.style.left = (m.x / MAP_W) * 100 + "%";
      hold.el.style.top = (m.y / MAP_H) * 100 + "%";
      hold.el.style.zIndex = 5000;
      hold.el.classList.toggle("bad", hold.type === "plot" ? !!checkSpot(m.x, m.y, hold.key) : !onGrass(m.x, m.y));
      return;
    }
    if (pinch && pointers.size === 2) {
      const m = pair();
      setZoomAt(pinch.zoom * m.d / pinch.d, m.x, m.y);
      return;
    }
    if (!drag || e.pointerId !== drag.id) return;
    const p = rel(e), dx = p.x - drag.x, dy = p.y - drag.y;
    if (!dragged && Math.hypot(dx, dy) > 8) {
      cancelHold();
      dragged = true;
      area.classList.add("dragging");
      try { area.setPointerCapture(drag.id); } catch (err) { /* ignoré */ }
    }
    if (dragged) setPan(drag.panX - dx, drag.panY - dy);
  });
  const end = e => {
    if (hold?.lifted && e.pointerId === hold.id) {
      // On repose l'objet là où est le doigt (s'il ne peut pas aller là, il revient à sa place)
      const m = mapPoint(e);
      const { type, key } = hold;
      cancelHold();
      pointers.delete(e.pointerId);
      dragEnd = Date.now();
      moving = { type, key };
      if (e.type === "pointercancel") { moving = null; renderWorld(); return; }
      const before = moving;
      dropMoving(m.x, m.y);
      if (moving === before) { moving = null; renderWorld(); }
      return;
    }
    cancelHold();
    if (!pointers.delete(e.pointerId)) return;
    if (dragged) dragEnd = Date.now();
    if (pointers.size < 2) pinch = null;
    if (pointers.size === 1) {
      // Un doigt reste après un pincement : il continue de faire glisser, sans compter comme un toucher
      const [[id, p]] = pointers;
      startDrag(id, p);
      dragged = true;
    } else if (pointers.size === 0) {
      drag = null;
      dragged = false;
      area.classList.remove("dragging");
    }
  };
  area.addEventListener("pointerup", end);
  area.addEventListener("pointercancel", end);
  // Un glissement ne doit pas compter comme un toucher (pas de construction par erreur)
  area.addEventListener("click", e => {
    if (Date.now() - dragEnd < 350) { e.stopPropagation(); e.preventDefault(); }
  }, true);
  // Molette (ordinateur) : zoom vers le curseur
  area.addEventListener("wheel", e => {
    e.preventDefault();
    stopZoomAnim();
    const p = rel(e);
    setZoomAt(zoom * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), p.x, p.y);
  }, { passive: false });
  const centre = () => ({ x: area.clientWidth / 2, y: area.clientHeight / 2 });
  $("zoom-in").addEventListener("click", () => { SOUND.tap(); const c = centre(); animateZoom((zoomTarget ?? zoom) * 1.5, c.x, c.y); });
  $("zoom-out").addEventListener("click", () => { SOUND.tap(); const c = centre(); animateZoom((zoomTarget ?? zoom) / 1.5, c.x, c.y); });
}

$("placing-cancel").addEventListener("click", e => {
  e.stopPropagation();
  cancelEditing();
  SOUND.tap();
  renderPlacing();
});

/* =========================================================
   MONDE VIVANT : jour et nuit, lucioles, scintillements, papillons
   ========================================================= */
// Heure du téléphone (en heures décimales). Pour essayer : ajouter ?heure=21 à l'adresse.
function currentHour() {
  const test = parseFloat(new URLSearchParams(location.search).get("heure"));
  if (!isNaN(test)) return ((test % 24) + 24) % 24;
  const d = new Date();
  return d.getHours() + d.getMinutes() / 60;
}

// Teinte posée sur le monde selon l'heure : [heure, r, g, b, opacité]
const DAY_TINT = [
  [0, 40, 50, 120, .74], [5, 50, 60, 130, .70], [6.2, 255, 170, 150, .40], [7.5, 255, 225, 190, .14],
  [9, 255, 255, 255, 0], [17, 255, 255, 255, 0], [18.3, 255, 222, 160, .20], [19.5, 255, 150, 80, .42],
  [20.5, 100, 90, 160, .60], [22, 40, 50, 120, .74], [24, 40, 50, 120, .74],
];

function tintAt(h) {
  for (let i = 1; i < DAY_TINT.length; i++) {
    if (h <= DAY_TINT[i][0]) {
      const a = DAY_TINT[i - 1], b = DAY_TINT[i];
      const k = (h - a[0]) / (b[0] - a[0]);
      return a.slice(1).map((v, j) => v + (b[j + 1] - v) * k);
    }
  }
  return DAY_TINT[DAY_TINT.length - 1].slice(1);
}

// 0 en plein jour, 1 en pleine nuit (pour les lumières et les lucioles)
function nightLevel(h) {
  const smooth = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
  if (h < 5.5) return 1;
  if (h < 7.5) return 1 - smooth((h - 5.5) / 2);
  if (h < 19) return 0;
  if (h < 21) return smooth((h - 19) / 2);
  return 1;
}

function applyDaylight() {
  const map = $("map");
  const auto = state.settings.daynight !== "day";
  const h = currentHour();
  const [r, g, b, a] = auto ? tintAt(h) : [255, 255, 255, 0];
  const night = auto ? nightLevel(h) : 0;
  const veil = $("daylight");
  veil.style.backgroundColor = `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;
  veil.style.opacity = a.toFixed(3);
  map.style.setProperty("--night", night.toFixed(3));
}

// Fenêtres allumées : une lueur chaude sur chaque bâtiment éclairé
function renderLights() {
  const box = $("nightfx");
  box.innerHTML = "";
  for (const built of Object.values(state.plots)) {
    if (!LIT.has(built.id) || underConstruction(built)) continue;
    const def = built.id === "house" ? HOUSE[built.lvl - 1] : BUILDINGS[built.id];
    const size = SIZE.building * (def.scale || 1);
    const glow = document.createElement("span");
    glow.className = "glow";
    glow.style.left = (built.x / MAP_W) * 100 + "%";
    glow.style.top = ((built.y - size * 0.34) / MAP_H) * 100 + "%";
    glow.style.width = ((size * 1.05) / MAP_W) * 100 + "%";
    glow.style.animationDelay = -Math.random() * 4 + "s";
    box.appendChild(glow);
  }
}

// Éléments qui ne changent pas : scintillements sur l'eau, papillons, lucioles
function initLiving() {
  const rnd = (a, b) => a + Math.random() * (b - a);
  const sp = $("sparkles");
  for (let i = 0, n = 0; n < 16 && i < 400; i++) {
    const x = rnd(10, 420), y = rnd(10, 450);
    if (!inWater(x, y)) continue;
    n++;
    const el = document.createElement("span");
    el.className = "sparkle";
    el.style.left = (x / MAP_W) * 100 + "%";
    el.style.top = (y / MAP_H) * 100 + "%";
    el.style.animationDelay = -rnd(0, 3) + "s";
    el.style.animationDuration = rnd(2, 4) + "s";
    sp.appendChild(el);
  }
  // Papillons peints (jaune, blanc, bleu) : les ailes battent grâce à l'animation CSS
  for (let i = 0; i < 3; i++) {
    const el = document.createElement("span");
    el.className = "butterfly";
    el.style.animationName = "flutter" + (i + 1);
    el.style.animationDuration = rnd(34, 52) + "s";
    el.style.animationDelay = -rnd(0, 40) + "s";
    el.innerHTML = `<img src="${IMG("butterfly_" + (i + 1))}" alt="" draggable="false">`;
    sp.appendChild(el);
  }
  const ff = $("fireflies");
  for (let i = 0, n = 0; n < 60 && i < 1000; i++) {
    const x = rnd(160, MAP_W - 160), y = rnd(210, MAP_H - 160);
    if (!onGrass(x, y)) continue;
    n++;
    const el = document.createElement("i");
    el.style.left = (x / MAP_W) * 100 + "%";
    el.style.top = (y / MAP_H) * 100 + "%";
    el.style.setProperty("--dx", rnd(-40, 40) + "px");
    el.style.setProperty("--dy", rnd(-30, 30) + "px");
    el.style.animationDuration = rnd(5, 9) + "s, " + rnd(1.5, 3.5) + "s";
    el.style.animationDelay = -rnd(0, 8) + "s, " + -rnd(0, 3) + "s";
    ff.appendChild(el);
  }
  applyDaylight();
  setInterval(applyDaylight, 60000);
  setInterval(growCrops, 2000);
  growCrops();
}

/* =========================================================
   HABITANTS, COMMANDES ET CADEAU DU JOUR
   ========================================================= */
const GREETINGS = ["Bonjour !", "Quel beau village !", "J'adore me promener ici.", "Tu as vu les papillons ?",
  "Les maths, c'est super !", "Merci de m'accueillir !", "Il fait bon vivre ici !", "Tu es le meilleur maire !"];
const todayKey = () => new Date().toLocaleDateString("fr-CA"); // AAAA-MM-JJ, heure locale

// Les habitants arrivent avec les maisons : un pour trois places
function villagerTarget() {
  const places = Object.values(state.plots).filter(finishedHouse).reduce((n, p) => n + HOUSE[p.lvl - 1].pop, 0);
  return Math.min(8, Math.ceil(places / 3));
}

function ensureVillagers() {
  const want = villagerTarget();
  let added = false;
  while (state.villagers.length < want) {
    const taken = new Set([state.avatar.name, ...state.villagers.map(v => v.name)]);
    const free = Perso.NAMES.filter(n => !taken.has(n));
    state.villagers.push({ look: Perso.random(), name: free.length ? pick(free) : "Habitant " + (state.villagers.length + 1) });
    added = true;
  }
  if (added) save();
}

/* ---------- commandes : un habitant demande quelque chose, on gagne des étoiles ---------- */
function mathsLabel(id) {
  const m = MODES[id];
  if (m.op === "sub" && m.table) return `qui enlèvent ${m.table}`;
  if (m.op === "div" && m.table) return `divisées par ${m.table}`;
  if (id === "dmix") return "mélangées";
  if (m.table) return `de la table de ${m.table}`;
  if (id === "xmix") return "avec toutes les tables";
  return m.label.toLowerCase();
}

function orderText(o) {
  switch (o.kind) {
    case "build":  return { line: `Construis : ${BUILDINGS[o.key].name}`, icon: BUILDINGS[o.key].img };
    case "animal": return { line: `Adopte : ${ANIMALS[o.key].name}`, icon: ANIMALS[o.key].img };
    case "deco":   return { line: `Pose ${o.goal} décorations dans le village`, icon: "cherry_blossom" };
    default:       return { line: `Réussis ${o.goal} ${OPS[MODES[o.key].op].plural} ${mathsLabel(o.key)}`, icon: "books" };
  }
}

function orderProgress(o) {
  switch (o.kind) {
    case "build":  return Math.min(o.goal, countBuilt(o.key));
    case "animal": return Math.min(o.goal, state.animals.filter(a => a.id === o.key).length);
    case "deco":   return Math.min(o.goal, Math.max(0, state.decos.length - o.base));
    default:       return Math.min(o.goal, Math.max(0, (state.counters.byMode[o.key] || 0) - o.base));
  }
}
const orderDone = o => orderProgress(o) >= o.goal;

function makeOrder(vi, forceKind) {
  const level = currentLevel();
  const used = new Set(state.orders.map(o => o.kind + ":" + o.key));
  const byKind = { build: [], animal: [], deco: [], maths: [] };
  for (const [id, d] of Object.entries(BUILDINGS)) {
    if (id !== "house" && d.level <= level && countBuilt(id) === 0)
      byKind.build.push({ key: id, goal: 1, base: 0, reward: Math.max(6, Math.round(d.cost / 2)) });
  }
  for (const [id, d] of Object.entries(ANIMALS)) {
    if (d.level <= level && !state.animals.some(a => a.id === id))
      byKind.animal.push({ key: id, goal: 1, base: 0, reward: Math.max(5, Math.round(d.cost / 2)) });
  }
  byKind.deco.push({ key: "any", goal: 3, base: state.decos.length, reward: 6 });
  for (const id of Object.keys(MODES)) {
    byKind.maths.push({ key: id, goal: 8, base: state.counters.byMode[id] || 0, reward: 8, water: 2 });
  }
  // plus de commandes de maths que le reste : c'est le but du jeu
  const weights = { maths: 4, build: 3, animal: 2, deco: 1 };
  const kinds = Object.keys(byKind).filter(k => byKind[k].some(o => !used.has(k + ":" + o.key)));
  if (!kinds.length) return null;
  const bag = kinds.flatMap(k => Array(weights[k]).fill(k));
  const kind = forceKind && kinds.includes(forceKind) ? forceKind : pick(bag);
  const choice = pick(byKind[kind].filter(o => !used.has(kind + ":" + o.key)));
  return { id: Date.now() + "-" + rand(0, 9999), vi, kind, ...choice };
}

function ensureOrders() {
  if (!state.villagers.length) return;
  const target = Math.min(3, state.villagers.length);
  let changed = false;
  while (state.orders.length < target && Date.now() >= state.orderCooldown) {
    const free = state.villagers.map((_, i) => i).filter(i => !state.orders.some(o => o.vi === i));
    if (!free.length) break;
    // il y a toujours au moins une commande de maths : c'est le but du jeu
    const order = makeOrder(pick(free), state.orders.some(o => o.kind === "maths") ? undefined : "maths");
    if (!order) break;
    state.orders.push(order);
    changed = true;
  }
  if (changed) save();
}

function claimOrder(o, el) {
  state.stars += o.reward;
  state.water += o.water || 0;
  state.orders = state.orders.filter(x => x.id !== o.id);
  state.orderCooldown = Date.now() + 60000; // la prochaine commande arrive dans une minute
  save();
  SOUND.coin();
  flyStars(el, o.reward);
  hearts(el);
  renderWorld();
  toast(`Merci ! +${o.reward} ${STAR}` + (o.water ? ` +${o.water} ${DROP}` : ""));
}

async function onVillager(i, el) {
  const v = state.villagers[i];
  el.classList.remove("jump");
  void el.offsetWidth;
  el.classList.add("jump");
  SOUND.pop();
  const o = state.orders.find(x => x.vi === i);
  if (!o) return toast(`<b>${v.name}</b> : « ${pick(GREETINGS)} »`);
  const { line } = orderText(o);
  const done = orderDone(o);
  const buttons = [{ label: "Fermer", cls: "btn-grey", value: null }];
  if (done) buttons.push({ label: "Récupérer", cls: "btn-gold", value: "claim" });
  else if (o.kind === "maths") buttons.push({ label: "Jouer", cls: "btn-green", value: "play" });
  else if (o.kind === "build") buttons.push({ label: "Construire", cls: "btn-green", value: "build" });
  else if (o.kind === "animal") buttons.push({ label: "Animaux", cls: "btn-green", value: "animals" });
  else buttons.push({ label: "Décors", cls: "btn-green", value: "decos" });
  const choice = await ask({
    title: v.name,
    portrait: Perso.svg(v.look, "head"),
    name: line,
    sub: done ? "C'est fait, merci !" : `${orderProgress(o)} / ${o.goal}`,
    cost: o.reward,
    buttons,
  });
  if (choice === "claim") claimOrder(o, el);
  else if (choice === "play") startQuiz(o.key);
  else if (choice === "build") { buildTab = BUILDINGS[o.key].cat; openBuild(); }
  else if (choice === "animals") openAnimals();
  else if (choice === "decos") openDecos();
}

// Les habitants se promènent comme les animaux ; une bulle indique leur commande
function syncVillagers() {
  const layer = $("layer");
  const els = new Map([...layer.querySelectorAll(".villager")].map(el => [+el.dataset.vi, el]));
  state.villagers.forEach((v, i) => {
    let el = els.get(i);
    if (!el) {
      el = document.createElement("button");
      el.className = "animal villager";
      el.dataset.vi = i;
      el.setAttribute("aria-label", v.name);
      el.innerHTML = `<span class="body">${Perso.svg(v.look, "full")}</span><b class="order-bubble" hidden></b>`;
      const start = randomSpot();
      el._x = start.x;
      el._y = start.y;
      el._next = Date.now() + rand(500, 4000);
      place(el, start.x, start.y, SIZE.villager);
      el.addEventListener("click", e => {
        e.stopPropagation();
        if (moveMode) return;
        onVillager(i, el);
      });
      layer.appendChild(el);
    }
    const o = state.orders.find(x => x.vi === i);
    const bubble = el.querySelector(".order-bubble");
    bubble.hidden = !o;
    if (o) {
      const done = orderDone(o);
      bubble.className = "order-bubble" + (done ? " done" : "");
      bubble.innerHTML = `<img src="${IMG(done ? "star" : orderText(o).icon)}" alt="">`;
    }
  });
}

/* ---------- cadeau du jour ---------- */
function renderGift() {
  $("btn-gift").hidden = state.lastGift === todayKey();
}
$("btn-gift").addEventListener("click", () => {
  const stars = rand(3, 6), drops = rand(1, 2);
  state.lastGift = todayKey();
  state.stars += stars;
  state.water += drops;
  window.Album?.earn(1);
  save();
  SOUND.win();
  confetti();
  flyStars($("btn-gift"), stars);
  renderWorld();
  toast(`Cadeau du jour !<br>+${stars} ${STAR}, +${drops} ${DROP}${window.Album ? " et une pochette d'autocollants" : ""}`);
});

/* =========================================================
   ANIMAUX
   ========================================================= */
function syncAnimals() {
  const layer = $("layer");
  const els = [...layer.querySelectorAll(".animal:not(.villager)")];
  // Supprime les animaux en trop, ajoute les nouveaux
  els.slice(state.animals.length).forEach(el => el.remove());
  state.animals.forEach((a, i) => {
    const existing = els[i];
    if (existing && existing.dataset.id === a.id) return;
    if (existing) existing.remove();
    const def = ANIMALS[a.id];
    const el = document.createElement("button");
    el.className = "animal";
    el.dataset.id = a.id;
    el.innerHTML = `<span><img src="${IMG(def.img)}" alt="${def.name}"></span>`;
    const start = randomSpot();
    el._x = start.x;
    el._y = start.y;
    el._next = Date.now() + rand(500, 3000);
    place(el, start.x, start.y, SIZE.animal * (def.size || 1));
    el.addEventListener("click", e => {
      e.stopPropagation();
      el.classList.remove("jump");
      void el.offsetWidth;
      el.classList.add("jump");
      SOUND.pop();
      hearts(el);
    });
    layer.appendChild(el);
  });
}

// Un coin d'herbe au hasard, pas trop loin du village (la carte est grande)
function randomSpot(plots = state.plots) {
  const built = Object.values(plots).filter(p => p.x !== undefined);
  const cx = built.length ? built.reduce((a, p) => a + p.x, 0) / built.length : START_X;
  const cy = built.length ? built.reduce((a, p) => a + p.y, 0) / built.length : START_Y;
  for (let i = 0; i < 60; i++) {
    const x = cx + rand(-650, 650), y = cy + rand(-480, 480);
    if (onGrass(x, y)) return { x, y };
  }
  return { x: START_X, y: START_Y };
}

// Toutes les secondes, certains animaux partent se promener
setInterval(() => {
  if (!isActive("world") || document.hidden) return;
  const now = Date.now();
  document.querySelectorAll("#layer .animal").forEach(el => {
    if (now < el._next) return;
    const def = ANIMALS[el.dataset.id] || { speed: 0.7 }; // les habitants marchent doucement
    const speed = 36 * (def.speed || 1); // unités par seconde
    let tx = el._x, ty = el._y;
    for (let i = 0; i < 20; i++) {
      tx = el._x + rand(-150, 150);
      ty = el._y + rand(-115, 115);
      if (onGrass(tx, ty)) break;
    }
    if (!onGrass(tx, ty)) ({ x: tx, y: ty } = randomSpot());
    const dur = Math.hypot(tx - el._x, ty - el._y) / speed;
    el.classList.toggle("flip", (tx > el._x) !== !!def.right);
    el.classList.add("walk");
    el.style.transitionDuration = dur + "s";
    place(el, tx, ty);
    el._x = tx;
    el._y = ty;
    el._next = now + dur * 1000 + rand(1500, 5000);
    setTimeout(() => el.classList.remove("walk"), dur * 1000);
  });
}, 1000);

/* =========================================================
   FENÊTRES
   ========================================================= */
let onModalClose = null;

function openModal(title, render) {
  onModalClose = null; // chaque fenêtre décide de ce qui se passe à sa fermeture
  $("modal-title").textContent = title;
  const body = $("modal-body");
  body.innerHTML = "";
  render(body);
  $("overlay").hidden = false;
}
function closeModal() {
  $("overlay").hidden = true;
  document.querySelectorAll(".menu-btn").forEach(b => b.classList.remove("active"));
  if (onModalClose) { const f = onModalClose; onModalClose = null; f(); }
}
$("modal-close").addEventListener("click", () => { SOUND.tap(); closeModal(); });
$("overlay").addEventListener("click", e => { if (e.target.id === "overlay") closeModal(); });

// Petite fenêtre de confirmation, renvoie la valeur du bouton choisi
function ask({ title, img, portrait = null, name = "", sub = "", cost = null, buttons }) {
  return new Promise(resolve => {
    $("confirm-title").textContent = title;
    $("confirm-portrait").innerHTML = portrait || "";
    $("confirm-portrait").hidden = !portrait;
    $("confirm-img").hidden = !!portrait;
    if (img) $("confirm-img").src = IMG(img);
    $("confirm-name").textContent = name;
    $("confirm-sub").textContent = sub;
    $("confirm-cost").innerHTML = cost === null ? "" : `${cost}<img src="${IMG("star")}" alt="étoiles">`;
    const box = $("confirm-actions");
    box.innerHTML = "";
    const done = value => { $("confirm").hidden = true; resolve(value); };
    for (const b of buttons) {
      const el = document.createElement("button");
      el.className = "btn " + b.cls;
      el.textContent = b.label;
      el.disabled = !!b.disabled;
      el.addEventListener("click", () => { SOUND.tap(); done(b.value); });
      box.appendChild(el);
    }
    $("confirm").onclick = e => { if (e.target.id === "confirm") done(buttons[0].value); };
    $("confirm").hidden = false;
  });
}

function card({ img, name, cost, level, owned }) {
  const locked = level > currentLevel();
  const el = document.createElement("button");
  el.className = "card" + (locked ? " locked" : cost > state.stars ? " poor" : "");
  el.innerHTML = `<img src="${IMG(img)}" alt="">
    <span class="name">${name}</span>
    ${locked ? `<span class="cost">Niveau ${level}</span><img class="lock" src="${IMG("locked")}" alt="bloqué">` : starCost(cost)}
    ${owned ? `<span class="owned">×${owned}</span>` : ""}`;
  el._locked = locked;
  return el;
}

function checkBuyable(el, cost, level) {
  SOUND.tap();
  if (el._locked) { toast(`Ton monde doit atteindre le niveau ${level}`); return false; }
  if (cost > state.stars) { toast(`Il te manque ${cost - state.stars} ${STAR}<br>Joue pour en gagner !`); return false; }
  return true;
}

function tabsEl(list, current, onPick) {
  const tabs = document.createElement("div");
  tabs.className = "tabs";
  for (const t of list) {
    const b = document.createElement("button");
    b.className = "tab" + (t.id === current ? " active" : "");
    b.innerHTML = (t.img ? `<img src="${IMG(t.img)}" alt="">` : "") + t.label;
    b.addEventListener("click", () => { SOUND.tap(); onPick(t.id); });
    tabs.appendChild(b);
  }
  return tabs;
}

/* ---------- Construire ---------- */
let buildTab = "maisons";

function openBuild() {
  openModal("Construire", body => {
    body.insertAdjacentHTML("beforeend",
      `<p class="note capacity">Constructions : <b>${Object.keys(state.plots).length}</b> / ${buildingCapacity(currentLevel())}</p>`);
    body.appendChild(tabsEl(BUILD_TABS, buildTab, id => { buildTab = id; openBuild(); }));

    if (buildTab === "maisons") {
      const chain = document.createElement("div");
      chain.className = "chain";
      HOUSE.forEach((h, i) => {
        if (i) chain.insertAdjacentHTML("beforeend", `<span class="arrow">➜</span>`);
        const c = card({ img: h.img, name: `Niveau ${i + 1}`, cost: h.cost, level: 1 });
        c.addEventListener("click", () => {
          if (i === 0) return chooseBuilding("house", c);
          SOUND.tap();
          toast("Construis une maison, puis touche-la<br>pour l'améliorer !");
        });
        chain.appendChild(c);
      });
      body.appendChild(chain);
      body.insertAdjacentHTML("beforeend",
        `<p class="note">Pose un chantier, puis réussis des calculs :<br>ta maison se construit étape par étape !<br>Touche une maison finie pour l'améliorer.</p>`);
      return;
    }

    const grid = document.createElement("div");
    grid.className = "cards";
    for (const [id, def] of Object.entries(BUILDINGS)) {
      if (def.cat !== buildTab) continue;
      const c = card({ ...def, owned: countBuilt(id) });
      c.addEventListener("click", () => chooseBuilding(id, c));
      grid.appendChild(c);
    }
    body.appendChild(grid);
    if (buildTab === "production") {
      body.insertAdjacentHTML("beforeend",
        `<p class="note">Plante, ${DROP} arrose avec les gouttes gagnées en jouant,<br>puis ${STAR} récolte ! Chaque partie te donne des gouttes.</p>`);
    }
  });
}

function chooseBuilding(id, cardEl) {
  const def = BUILDINGS[id];
  if (!checkBuyable(cardEl, def.cost, def.level)) return;
  if (isFull()) {
    return toast("Ton monde est plein pour l'instant !<br>Monte de niveau pour construire plus.");
  }
  cancelEditing();
  placing = { kind: "building", id };
  closeModal();
  renderPlacing();
}

/* ---------- Décorations ---------- */
let decoTab = "all";

function openDecos() {
  openModal("Décorations", body => {
    body.appendChild(tabsEl(DECO_TABS, decoTab, id => { decoTab = id; openDecos(); }));
    const grid = document.createElement("div");
    grid.className = "cards";
    for (const [id, def] of Object.entries(DECOS)) {
      if (decoTab !== "all" && def.cat !== decoTab) continue;
      const c = card(def);
      c.addEventListener("click", () => {
        if (!checkBuyable(c, def.cost, def.level)) return;
        placing = { kind: "deco", id };
        closeModal();
        renderPlacing();
      });
      grid.appendChild(c);
    }
    body.appendChild(grid);
  });
}

/* ---------- Animaux ---------- */
function openAnimals() {
  openModal("Animaux", body => {
    body.insertAdjacentHTML("beforeend",
      `<p class="note">Tes animaux se promènent dans ton monde.<br>Touche-les pour un câlin !</p>`);
    const grid = document.createElement("div");
    grid.className = "cards";
    for (const [id, def] of Object.entries(ANIMALS)) {
      const owned = state.animals.filter(a => a.id === id).length;
      const c = card({ ...def, owned });
      c.addEventListener("click", async () => {
        if (!checkBuyable(c, def.cost, def.level)) return;
        if (state.animals.length >= MAX_ANIMALS) return toast("Ton monde est plein d'animaux !");
        const ok = await ask({
          title: "Adopter ?",
          img: def.img,
          name: def.name,
          cost: def.cost,
          buttons: [
            { label: "Annuler", cls: "btn-grey", value: false },
            { label: "Adopter", cls: "btn-green", value: true },
          ],
        });
        if (!ok || !spend(def.cost)) return;
        const before = currentLevel();
        state.animals.push({ id });
        closeModal();
        SOUND.build();
        afterChange(before);
        const els = document.querySelectorAll("#layer .animal:not(.villager)");
        const el = els[els.length - 1];
        if (el) setTimeout(() => hearts(el), 200);
        toast(`${def.name} arrive dans ton monde !`);
      });
      grid.appendChild(c);
    }
    body.appendChild(grid);
  });
}

/* =========================================================
   PROGRESSION (quêtes)
   ========================================================= */
const playedTables = op => Object.keys(state.stats).filter(id => MODES[id]?.op === op && MODES[id].table).length;
const QUESTS = [
  { id: "add10",    text: "Réussir 10 additions",          goal: 10, value: () => state.counters.correct, reward: 5,  img: "check_mark_button" },
  { id: "house",    text: "Construire une maison",         goal: 1,  value: () => countBuilt("house"),   reward: 3,  img: "house" },
  { id: "animal",   text: "Adopter un animal",             goal: 1,  value: () => state.animals.length,  reward: 3,  img: "paw_prints" },
  { id: "deco3",    text: "Décorer avec 3 éléments",       goal: 3,  value: () => state.decos.length,    reward: 3,  img: "cherry_blossom" },
  { id: "field",    text: "Faire 3 récoltes",              goal: 3,  value: () => state.counters.harvest, reward: 5, img: "sheaf_of_rice" },
  { id: "upgrade",  text: "Améliorer une maison au niveau 2", goal: 1, value: () => maxHouseLevel() >= 2 ? 1 : 0, reward: 5, img: "house_with_garden" },
  { id: "perfect",  text: "Faire un sans-faute",           goal: 1,  value: () => state.counters.perfect, reward: 5, img: "trophy" },
  { id: "modes",    text: "Essayer 4 jeux différents",     goal: 4,  value: () => Object.keys(state.stats).length, reward: 8, img: "books" },
  { id: "tables",   text: "Jouer aux 9 tables d'addition",  goal: 9,  value: () => playedTables("add"), reward: 15, img: "trophy" },
  { id: "tables-s", text: "Jouer aux 9 tables de soustraction", goal: 9, value: () => playedTables("sub"), reward: 15, img: "trophy" },
  { id: "tables-m", text: "Jouer aux 9 tables de multiplication", goal: 9, value: () => playedTables("mul"), reward: 20, img: "trophy" },
  { id: "tables-d", text: "Jouer aux 9 tables de division", goal: 9, value: () => playedTables("div"), reward: 20, img: "trophy" },
  { id: "ops",      text: "Essayer addition, soustraction et multiplication", goal: 3, value: () => new Set(Object.keys(state.stats).map(id => MODES[id]?.op).filter(Boolean)).size, reward: 10, img: "books" },
  { id: "add50",    text: "Réussir 50 additions",          goal: 50, value: () => state.counters.correct, reward: 10, img: "glowing_star" },
  { id: "animals3", text: "Avoir 3 animaux",               goal: 3,  value: () => state.animals.length,  reward: 8,  img: "cow" },
  { id: "level3",   text: "Atteindre le niveau 3",         goal: 3,  value: () => currentLevel(),        reward: 8,  img: "chart_increasing" },
  { id: "school",   text: "Construire une école",          goal: 1,  value: () => countBuilt("school"),  reward: 10, img: "school" },
  { id: "house3",   text: "Avoir une maison niveau 3",     goal: 1,  value: () => maxHouseLevel() >= 3 ? 1 : 0, reward: 12, img: "houses" },
  { id: "add100",   text: "Réussir 100 additions",         goal: 100, value: () => state.counters.correct, reward: 15, img: "star" },
  { id: "perfect5", text: "Faire 5 sans-fautes",           goal: 5,  value: () => state.counters.perfect, reward: 15, img: "crown" },
  { id: "castle",   text: "Construire le château",         goal: 1,  value: () => countBuilt("castle"),  reward: 25, img: "castle" },
];
const questDone = q => q.value() >= q.goal;
const claimable = () => QUESTS.filter(q => questDone(q) && !state.claimed.includes(q.id));

function renderQuestBadge() {
  const n = claimable().length;
  const badge = $("quest-badge");
  badge.hidden = !n;
  badge.textContent = n;
}

function openQuests() {
  openModal("Ma progression", body => {
    const list = document.createElement("div");
    list.className = "quests";
    // À récupérer d'abord, puis en cours, puis terminées
    const order = q => state.claimed.includes(q.id) ? 2 : questDone(q) ? 0 : 1;
    for (const q of [...QUESTS].sort((a, b) => order(a) - order(b))) {
      const v = Math.min(q.value(), q.goal);
      const claimed = state.claimed.includes(q.id);
      const row = document.createElement("div");
      row.className = "quest" + (v >= q.goal ? " done" : "");
      row.innerHTML = `
        <img src="${IMG(q.img)}" alt="">
        <div class="q-text">${q.text}
          <div class="progress green"><div style="width:${(v / q.goal) * 100}%"></div><span>${v}/${q.goal}</span></div>
        </div>`;
      const right = document.createElement("div");
      right.className = "reward";
      if (claimed) {
        right.innerHTML = `<img src="${IMG("check_mark_button")}" alt="Terminé">`;
      } else if (v >= q.goal) {
        const b = document.createElement("button");
        b.className = "btn btn-gold";
        b.innerHTML = `+${q.reward}<img src="${IMG("star")}" alt="étoiles">`;
        b.addEventListener("click", () => {
          state.claimed.push(q.id);
          state.stars += q.reward;
          save();
          SOUND.coin();
          flyStars(b, q.reward);
          renderWorld();
          setTimeout(openQuests, 350);
        });
        right.appendChild(b);
      } else {
        right.innerHTML = `${q.reward}<img src="${IMG("star")}" alt="étoiles">`;
      }
      row.appendChild(right);
      list.appendChild(row);
    }
    body.appendChild(list);
  });
}

/* =========================================================
   MON PERSONNAGE
   ========================================================= */

// « Mon personnage » : on essaie librement, rien ne change tant qu'on n'a pas touché « Enregistrer »
function openProfile(draft = null) {
  const keep = document.querySelector(".profile .options")?.scrollTop || 0;
  const av = state.avatar;
  const look = draft || { name: av.name, kid: av.kid };
  openModal("Mon personnage", body => {
    const wrap = document.createElement("div");
    wrap.className = "profile";
    wrap.innerHTML = `<div class="stage"><span class="avatar">${Perso.svg(look, "full")}</span></div>`;

    const line = document.createElement("div");
    line.className = "name-line";
    const input = document.createElement("input");
    input.className = "name-input";
    input.placeholder = "Ton prénom";
    input.maxLength = 16;
    input.value = look.name;
    input.addEventListener("input", () => { look.name = input.value.trim(); refresh(); });
    line.appendChild(input);
    wrap.appendChild(line);

    const saveBtn = document.createElement("button");
    saveBtn.className = "btn btn-green profile-save";
    const changed = () => look.name !== av.name || look.kid !== av.kid;
    const refresh = () => {
      saveBtn.disabled = !changed();
      saveBtn.textContent = changed() ? "Enregistrer" : "Enregistré ✓";
    };
    const commit = () => {
      av.name = look.name; av.kid = look.kid;
      save(); renderAvatars(); renderProfiles();
      toast("Profil enregistré !");
    };
    saveBtn.addEventListener("click", () => { SOUND.pop(); onModalClose = null; commit(); closeModal(); });
    refresh();
    // Fermer sans avoir enregistré : on demande, pour ne rien perdre par erreur
    onModalClose = async () => {
      if (!changed()) return;
      const keepIt = await ask({
        title: "Enregistrer ?",
        portrait: Perso.svg(look, "head"),
        name: "Tu as changé ton personnage ou ton prénom.",
        buttons: [{ label: "Enregistrer", cls: "btn-green", value: true }, { label: "Non merci", cls: "btn-grey", value: false }],
      });
      if (keepIt) commit();
    };

    const options = document.createElement("div");
    options.className = "options";
    const h = document.createElement("h3");
    h.textContent = "Choisis ton personnage";
    options.appendChild(h);
    const grid = document.createElement("div");
    grid.className = "look-grid kids";
    for (let k = 0; k < Perso.COUNT; k++) {
      const c = document.createElement("button");
      c.className = "look-card" + (k === look.kid ? " selected" : "");
      c.setAttribute("aria-label", "Personnage " + (k + 1));
      c.innerHTML = Perso.svg({ kid: k }, "full");
      c.addEventListener("click", () => { look.kid = k; SOUND.pop(); openProfile(look); });
      grid.appendChild(c);
    }
    options.appendChild(grid);
    wrap.appendChild(options);
    wrap.appendChild(saveBtn);

    // Changer de joueur sans quitter le jeu
    if (profiles.list.length > 1 && !isActive("title")) {
      const h2 = document.createElement("h3");
      h2.textContent = "Changer de joueur";
      wrap.appendChild(h2);
      const row = document.createElement("div");
      row.className = "profiles in-game";
      for (const id of profiles.list) {
        if (id === profiles.current) continue;
        const other = profileLook(id);
        const chip = document.createElement("button");
        chip.className = "profile-chip";
        chip.innerHTML = `<span class="face">${Perso.svg(other, "head")}</span><span class="pname">${pinOf(id) ? "🔒 " : ""}${other.name || "Sans nom"}</span>`;
        chip.addEventListener("click", async () => {
          SOUND.tap();
          if (isLocked(id)) { onModalClose = null; closeModal(); if (!(await checkCode(id, other))) return; }
          switchProfile(id, false, true);
        });
        row.appendChild(chip);
      }
      wrap.appendChild(row);
    }

    if (profiles.list.length > 1) {
      const del = document.createElement("button");
      del.className = "btn btn-red btn-sm";
      del.textContent = "Supprimer ce profil";
      del.addEventListener("click", async () => {
        onModalClose = null;
        closeModal();
        // Réservé aux parents, et au propriétaire du code s'il y en a un
        if (!(await parentGate("Supprimer un profil est réservé aux grands."))) return;
        if (pinOf(profiles.current) && !(await checkCode(profiles.current, av, true))) return;
        const ok = await ask({
          title: "Supprimer ce profil ?",
          portrait: Perso.svg(av, "head"),
          name: `Le village de ${av.name || "ce profil"} ira dans la corbeille.`,
          sub: "Les parents pourront le remettre depuis Paramètres.",
          buttons: [{ label: "Non", cls: "btn-grey", value: false }, { label: "Supprimer", cls: "btn-red", value: true }],
        });
        if (!ok) return;
        // La sauvegarde est gardée : le profil part seulement dans la corbeille
        trashProfile(profiles.current, av);
        profiles.list = profiles.list.filter(id => id !== profiles.current);
        switchProfile(profiles.list[0], false, false, false); // pas sans son code
      });
      wrap.appendChild(del);
    }
    body.appendChild(wrap);
  });
  const opts = document.querySelector(".profile .options");
  if (opts) opts.scrollTop = keep;
}

/* =========================================================
   PARAMÈTRES
   ========================================================= */
function openSettings() {
  openModal("Paramètres", body => {
    const s = state.settings;
    const seg = (options, current, onPick) => {
      const box = document.createElement("div");
      box.className = "seg";
      for (const [value, label] of options) {
        const b = document.createElement("button");
        b.textContent = label;
        if (value === current) b.className = "on";
        b.addEventListener("click", () => { onPick(value); save(); SOUND.tap(); openSettings(); });
        box.appendChild(b);
      }
      return box;
    };
    const row = (label, control) => {
      const r = document.createElement("div");
      r.className = "set-row";
      r.innerHTML = `<span>${label}</span>`;
      r.appendChild(control);
      return r;
    };
    const wrap = document.createElement("div");
    wrap.className = "settings";
    wrap.appendChild(row("Son", seg([[true, "Oui"], [false, "Non"]], s.sound, v => { s.sound = v; })));
    if (document.documentElement.requestFullscreen) {
      const fs = document.createElement("button");
      fs.className = "btn btn-cream btn-sm";
      fs.textContent = document.fullscreenElement ? "Quitter" : "Activer";
      fs.addEventListener("click", () => {
        SOUND.tap();
        const done = () => setTimeout(openSettings, 300);
        if (document.fullscreenElement) document.exitFullscreen().then(done, done);
        else document.documentElement.requestFullscreen({ navigationUI: "hide" })
          .then(() => screen.orientation?.lock?.("portrait")).catch(() => {}).finally(done);
      });
      wrap.appendChild(row("Plein écran", fs));
    }
    wrap.appendChild(row("Réponses", seg([["choices", "4 boutons"], ["keypad", "Clavier"]], s.input, v => { s.input = v; })));
    wrap.appendChild(row("Jour et nuit", seg([["auto", "Selon l'heure"], ["day", "Toujours le jour"]], s.daynight, v => { s.daynight = v; applyDaylight(); })));
    if (state.mode === "petit" && window.Petit) {
      const cur = Petit.data().section;
      wrap.appendChild(row("Classe", seg([["ps", "Petite"], ["ms", "Moyenne"], ["gs", "Grande"]], cur, v => { if (v !== cur) Petit.setSection(v); })));
      const sc = Petit.data().script, scripts = [["caps", "Capitales"], ["lower", "Minuscules"]];
      if (cur === "gs") scripts.push(["cursive", "Cursive"]);
      wrap.appendChild(row("Lettres", seg(scripts, cur !== "gs" && sc === "cursive" ? "lower" : sc, v => Petit.setScript(v))));
    } else
    wrap.appendChild(row("Questions par partie", seg([[5, "5"], [10, "10"], [15, "15"]], s.length, v => { s.length = v; })));

    // Énergie : réglages protégés par une question pour les parents
    const parentSeg = (options, current, onPick) => {
      const box = seg(options, current, onPick);
      if (!parentUnlocked()) box.querySelectorAll("button").forEach((b, i) => {
        const fresh = b.cloneNode(true);
        fresh.addEventListener("click", async () => {
          SOUND.tap();
          closeModal();
          if (await parentGate()) { onPick(options[i][0]); save(); renderEnergy(); }
          openSettings();
        });
        b.replaceWith(fresh);
      });
      return box;
    };
    wrap.insertAdjacentHTML("beforeend", `<div class="energy-title"><b>Temps de jeu</b> <small>(réglé par les parents)</small></div>`);
    wrap.appendChild(row("Énergie", parentSeg([[true, "Oui"], [false, "Non"]], s.energyOn, v => { s.energyOn = v; })));
    if (s.energyOn) {
      wrap.appendChild(row("Parties d'affilée", parentSeg(state.mode === "petit" ? [[5, "5"], [10, "10"], [15, "15"]] : [[3, "3"], [5, "5"], [8, "8"]], s.energyMax, v => {
        s.energyMax = v; state.energy.value = Math.min(state.energy.value, v);
      })));
      wrap.appendChild(row("Un cœur revient", parentSeg([[15, "15 min"], [30, "30 min"], [60, "1 h"]], s.energyRefill, v => { s.energyRefill = v; })));
      if (parentUnlocked()) {
        const fill = document.createElement("button");
        fill.className = "btn btn-cream btn-sm";
        fill.textContent = "Remplir";
        fill.addEventListener("click", () => { state.energy.value = s.energyMax; state.energy.at = Date.now(); save(); SOUND.good(); renderEnergy(); openSettings(); });
        wrap.appendChild(row("Cœurs : " + state.energy.value + " / " + s.energyMax, fill));
      }
    }

    const pct = (good, total) => total ? Math.round(100 * good / total) + " %" : "—";
    const rows = Object.entries(OPS).map(([op, d]) => {
      let played = 0, good = 0, total = 0;
      for (const [id, m] of Object.entries(MODES)) {
        const st = m.op === op && state.stats[id];
        if (st) { played += st.played; good += st.good; total += st.total; }
      }
      return `<tr><td>${d.tab}</td><td>${played ? played + " partie" + (played > 1 ? "s" : "") : ""}</td><td>${pct(good, total)}</td></tr>`;
    }).join("");
    // Les jeux les moins bien réussis (au moins une partie, moins de 80 %)
    const weak = Object.entries(state.stats)
      .filter(([id, st]) => MODES[id] && st.total && st.good / st.total < 0.8)
      .sort((x, y) => x[1].good / x[1].total - y[1].good / y[1].total)
      .slice(0, 3)
      .map(([id, st]) => `${OPS[MODES[id].op].sym} ${MODES[id].label} (${pct(st.good, st.total)})`);
    wrap.insertAdjacentHTML("beforeend",
      `<div><b>Espace parents</b> <small>(réussite du premier coup)</small><table class="stats">${rows}
        <tr><td>Calculs réussis</td><td></td><td>${state.counters.correct}</td></tr>
        ${weak.length ? `<tr><td colspan="3">À revoir : ${weak.join(", ")}</td></tr>` : ""}</table></div>`);

    // Code du profil et corbeille : réservés aux parents
    wrap.insertAdjacentHTML("beforeend", `<div class="energy-title"><b>Profils</b> <small>(réglé par les parents)</small></div>`);
    const codeBtn = document.createElement("button");
    codeBtn.className = "btn btn-cream btn-sm";
    codeBtn.textContent = pinOf(profiles.current) ? "Changer" : "Ajouter";
    codeBtn.addEventListener("click", async () => {
      SOUND.tap();
      closeModal();
      if (await parentGate("Le code d'un profil est choisi par les grands.")) await chooseCode();
      openSettings();
    });
    const codeRow = row(pinOf(profiles.current) ? "Code du profil 🔒" : "Code du profil", codeBtn);
    if (pinOf(profiles.current)) {
      const off = document.createElement("button");
      off.className = "btn btn-grey btn-sm";
      off.textContent = "Enlever";
      off.addEventListener("click", async () => {
        SOUND.tap();
        closeModal();
        if (await parentGate("Le code d'un profil est choisi par les grands.")) {
          delete profiles.pins[profiles.current];
          saveProfiles(); renderProfiles();
          toast("Code enlevé");
        }
        openSettings();
      });
      codeRow.appendChild(off);
    }
    wrap.appendChild(codeRow);
    // Cadeau des parents : des étoiles et des pochettes (par exemple après une partie perdue)
    const gift = document.createElement("span");
    gift.className = "gift-row";
    for (const [label, give] of [
      ["+100 ⭐", () => { state.stars += 100; }],
      ["+5 pochettes", () => { window.Album?.data(); state.album.packs += 5; window.Album?.renderButtons(); }],
    ]) {
      const g = document.createElement("button");
      g.className = "btn btn-cream btn-sm";
      g.textContent = label;
      g.addEventListener("click", async () => {
        SOUND.tap();
        closeModal();
        if (await parentGate("Les cadeaux des parents sont réservés aux grands.")) {
          give(); save(); SOUND.good(); renderWorld();
          toast("Cadeau donné : " + label);
        }
        openSettings();
      });
      gift.appendChild(g);
    }
    wrap.appendChild(row(`Cadeau des parents <small>(${state.stars} ⭐, ${state.album?.packs ?? 2} pochettes)</small>`, gift));
    // Sauvegarde de tous les profils dans un fichier, et retour à une sauvegarde
    const backup = document.createElement("span");
    backup.className = "gift-row";
    const saveFile = document.createElement("button");
    saveFile.className = "btn btn-green btn-sm";
    saveFile.textContent = "Sauvegarder";
    saveFile.addEventListener("click", () => { SOUND.tap(); exportProfiles(); });
    const loadFile = document.createElement("button");
    loadFile.className = "btn btn-cream btn-sm";
    loadFile.textContent = "Remettre";
    loadFile.addEventListener("click", async () => {
      SOUND.tap();
      closeModal();
      if (await parentGate("Remettre une sauvegarde est réservé aux grands.")) importProfiles();
      else openSettings();
    });
    backup.append(saveFile, loadFile);
    wrap.appendChild(row("Fichier de sauvegarde <small>(tous les profils)</small>", backup));
    for (const t of profiles.trash || []) {
      const back = document.createElement("button");
      back.className = "btn btn-green btn-sm";
      back.textContent = "Remettre";
      back.addEventListener("click", async () => {
        SOUND.tap();
        closeModal();
        if (await parentGate("Remettre un profil est réservé aux grands.")) restoreProfile(t.id);
        else openSettings();
      });
      wrap.appendChild(row(`Corbeille : ${(t.name || "Sans nom").replace(/[<>&"]/g, "")} <small>(${new Date(t.at).toLocaleDateString("fr-FR")})</small>`, back));
    }

    const reset = document.createElement("button");
    reset.className = "btn btn-red btn-sm";
    reset.textContent = "Recommencer un nouveau monde";
    reset.addEventListener("click", async () => {
      closeModal();
      if (!(await parentGate("Tout effacer est réservé aux grands."))) return;
      const ok = await ask({
        title: "Tout effacer ?",
        img: "house",
        name: "Le monde, les étoiles et les progrès seront effacés.",
        buttons: [
          { label: "Non", cls: "btn-grey", value: false },
          { label: "Effacer", cls: "btn-red", value: true },
        ],
      });
      if (!ok) return;
      const { settings, avatar, mode, energy } = state;
      state = Object.assign(freshState(), { settings, avatar, mode, energy });
      cancelEditing();
      $("layer").innerHTML = "";
      save();
      if (isPetit()) Petit.open(); else show("world");
    });
    wrap.appendChild(reset);
    wrap.insertAdjacentHTML("beforeend",
      `<p class="small-print">Images : créées pour le jeu avec Gemini (Google)</p>`);
    body.appendChild(wrap);
  });
}

/* =========================================================
   ÉNERGIE (pour que les parties ne s'enchaînent pas sans fin)
   Chaque partie de calculs coûte 1 cœur. Un cœur revient toutes les
   N minutes, jusqu'au maximum. Les parents règlent tout dans Paramètres.
   ========================================================= */
const energyOn = () => !!state.settings.energyOn;
const refillMs = () => state.settings.energyRefill * 60000;
function refillEnergy() {
  const e = state.energy, max = state.settings.energyMax, now = Date.now();
  if (e.value >= max) { e.value = max; e.at = now; return; }
  const n = Math.floor((now - e.at) / refillMs());
  if (n > 0) {
    e.value = Math.min(max, e.value + n);
    e.at = e.value >= max ? now : e.at + n * refillMs();
  }
}
const nextHeartMs = () => state.energy.at + refillMs() - Date.now();
function heartWait(ms) {
  const m = Math.max(1, Math.ceil(ms / 60000));
  return m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}` : `${m} min`;
}
function renderEnergy() {
  const pill = $("energy-pill");
  pill.hidden = !energyOn();
  if (!energyOn()) return;
  refillEnergy();
  $("energy").textContent = state.energy.value;
  const full = state.energy.value >= state.settings.energyMax;
  $("energy-wait").hidden = full;
  if (!full) $("energy-wait").textContent = heartWait(nextHeartMs());
}
setInterval(() => { if (energyOn() && isActive("world")) renderEnergy(); }, 15000);

/* ---------- Code secret et corbeille des profils ---------- */
// Pavé de 4 chiffres. check(code) renvoie true si c'est bon ; renvoie le code tapé, ou null si on annule.
let codeFails = 0, codeLockedUntil = 0;
function askCode({ title, portrait, name, sub = "", check = null }) {
  return new Promise(resolve => {
    let typed = "";
    $("confirm-title").textContent = title;
    $("confirm-portrait").innerHTML = portrait || "";
    $("confirm-portrait").hidden = !portrait;
    $("confirm-img").hidden = !!portrait;
    if (!portrait) $("confirm-img").src = IMG("locked");
    $("confirm-sub").textContent = sub;
    $("confirm-cost").innerHTML = "";
    const dots = () => { $("confirm-name").textContent = name + "  " + "●".repeat(typed.length) + "○".repeat(4 - typed.length); };
    const done = value => { $("confirm").hidden = true; $("confirm").onclick = null; resolve(value); };
    const box = $("confirm-actions");
    box.innerHTML = "";
    const pad = document.createElement("div");
    pad.className = "code-pad";
    for (const k of ["1", "2", "3", "4", "5", "6", "7", "8", "9", "x", "0", "<"]) {
      const b = document.createElement("button");
      b.className = "btn " + (k === "x" ? "btn-grey" : "btn-cream");
      b.textContent = k === "x" ? "Annuler" : k === "<" ? "⌫" : k;
      b.addEventListener("click", () => {
        SOUND.tap();
        if (k === "x") return done(null);
        if (k === "<") { typed = typed.slice(0, -1); return dots(); }
        if (typed.length >= 4) return;
        typed += k;
        dots();
        if (typed.length < 4) return;
        if (!check) return setTimeout(() => done(typed), 150);
        if (Date.now() < codeLockedUntil) { typed = ""; dots(); $("confirm-sub").textContent = "Trop d'essais : attends une minute."; return; }
        if (check(typed)) { codeFails = 0; return setTimeout(() => done(typed), 150); }
        codeFails++;
        if (codeFails >= 5) { codeFails = 0; codeLockedUntil = Date.now() + 60000; }
        SOUND.bad?.();
        typed = "";
        setTimeout(() => { dots(); $("confirm-sub").textContent = "Ce n'est pas le bon code."; }, 150);
      });
      pad.appendChild(b);
    }
    box.appendChild(pad);
    $("confirm").onclick = e => { if (e.target.id === "confirm") done(null); };
    dots();
    $("confirm").hidden = false;
  });
}
// Demande le code d'un profil. Bon code : le profil reste ouvert (sauf pour une simple vérification).
async function checkCode(id, look, justCheck = false) {
  const code = await askCode({
    title: "Code secret",
    portrait: Perso.svg(look, "head"),
    name: look.name || "Ce profil",
    sub: "Tape le code de ce profil.",
    check: c => c === pinOf(id),
  });
  if (code === null) return false;
  if (!justCheck) setOpen(id, true);
  return true;
}
// Les parents choisissent le code du profil en cours (tapé deux fois)
async function chooseCode() {
  const look = state.avatar;
  const first = await askCode({ title: "Nouveau code", portrait: Perso.svg(look, "head"), name: look.name || "Ce profil", sub: "Choisis 4 chiffres." });
  if (first === null) return;
  const again = await askCode({ title: "Nouveau code", portrait: Perso.svg(look, "head"), name: look.name || "Ce profil", sub: "Tape-le encore une fois." });
  if (again === null) return;
  if (again !== first) { toast("Les deux codes sont différents.<br>Recommence."); return; }
  profiles.pins = { ...(profiles.pins || {}), [profiles.current]: first };
  setOpen(profiles.current, true);
  saveProfiles(); renderProfiles();
  toast("Code enregistré 🔒");
}
// Supprimer = mettre dans la corbeille (au plus 6 profils, les plus anciens sont effacés pour de bon)
function trashProfile(id, look) {
  const trash = (profiles.trash || []).filter(t => t.id !== id);
  trash.unshift({ id, name: look.name || "", at: Date.now() });
  for (const old of trash.splice(6)) {
    try { localStorage.removeItem(profileKey(old.id)); } catch (e) { /* ignoré */ }
    if (profiles.pins) delete profiles.pins[old.id];
  }
  profiles.trash = trash;
}
function restoreProfile(id) {
  if (profiles.list.length >= 6) { toast("Il y a déjà 6 profils.<br>Supprimes-en un d'abord."); return; }
  profiles.trash = (profiles.trash || []).filter(t => t.id !== id);
  profiles.list.push(id);
  switchProfile(id);
}

/* ---------- Fichier de sauvegarde (tous les profils) ---------- */
// Dans l'appli Android, le téléphone demande où ranger le fichier (window.AndroidFiles)
function exportProfiles() {
  save(); saveProfiles();
  const ids = [...profiles.list, ...(profiles.trash || []).map(t => t.id)];
  const saves = {};
  for (const id of ids) { const raw = localStorage.getItem(profileKey(id)); if (raw) saves[id] = raw; }
  const text = JSON.stringify({ app: "village-des-maths", version: 1, date: new Date().toISOString(), profiles, saves });
  const d = new Date(), pad = n => String(n).padStart(2, "0");
  const name = `village-sauvegarde-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.json`;
  if (window.AndroidFiles) { AndroidFiles.save(name, text); return; }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  toast("Sauvegarde enregistrée<br>dans les téléchargements");
}
window.__fileSaved = ok => toast(ok ? "Sauvegarde enregistrée 💾" : "La sauvegarde n'a pas pu être enregistrée.");
function importProfiles() {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = ".json,application/json,text/plain,*/*";
  input.addEventListener("change", async () => {
    const file = input.files[0];
    if (!file) return;
    let data;
    try { data = JSON.parse(await file.text()); } catch (e) { data = null; }
    if (!data || data.app !== "village-des-maths" || !Array.isArray(data.profiles?.list) || !data.saves) {
      toast("Ce fichier n'est pas une sauvegarde du village."); return;
    }
    const names = data.profiles.list.map(id => { try { return JSON.parse(data.saves[id]).avatar.name; } catch (e) { return ""; } }).map(n => n || "Sans nom");
    const ok = await ask({
      title: "Remettre la sauvegarde ?",
      img: "house",
      name: `Sauvegarde du ${new Date(data.date).toLocaleDateString("fr-FR")} : ${names.join(", ")}.`,
      sub: "Les profils de cet appareil seront remplacés par ceux du fichier.",
      buttons: [{ label: "Non", cls: "btn-grey", value: false }, { label: "Remettre", cls: "btn-green", value: true }],
    });
    if (!ok) return;
    // On garde quand même les profils actuels dans la corbeille, au cas où
    const keep = profiles.list.filter(id => !(id in data.saves));
    const p = data.profiles;
    p.trash = [...keep.map(id => ({ id, name: profileLook(id).name || "", at: Date.now() })), ...(p.trash || [])].slice(0, 6);
    for (const [id, raw] of Object.entries(data.saves)) { try { localStorage.setItem(profileKey(id), raw); } catch (e) { /* ignoré */ } }
    for (const k of Object.keys(profiles)) delete profiles[k];
    Object.assign(profiles, p);
    switchProfile(profiles.list.includes(p.current) ? p.current : profiles.list[0], false, false, false);
  });
  input.click();
}

// Question pour les parents (multiplication à deux chiffres) avant de changer les réglages d'énergie.
// Réussie : les réglages restent ouverts 5 minutes. Ratée : on attend une minute.
let parentUntil = 0, parentLockedUntil = 0;
const parentUnlocked = () => Date.now() < parentUntil;
async function parentGate(why = "Les réglages du temps de jeu sont réservés aux grands.") {
  if (parentUnlocked()) return true;
  if (Date.now() < parentLockedUntil) {
    await ask({ title: "Pour les parents", img: "locked", name: "Réessaie dans une minute.", buttons: [{ label: "D'accord", cls: "btn-green", value: false }] });
    return false;
  }
  const a = 13 + Math.floor(Math.random() * 25), b = 13 + Math.floor(Math.random() * 25), r = a * b;
  const choices = [r, r + 10, r - 10, r + a].sort(() => Math.random() - 0.5);
  const pickd = await ask({
    title: "Pour les parents",
    img: "locked",
    name: `Combien font ${a} × ${b} ?`,
    sub: why,
    buttons: [{ label: "Annuler", cls: "btn-grey", value: null }, ...choices.map(c => ({ label: String(c), cls: "btn-cream", value: c }))],
  });
  if (pickd === r) { parentUntil = Date.now() + 5 * 60000; return true; }
  if (pickd !== null) parentLockedUntil = Date.now() + 60000;
  return false;
}

// Prend un cœur pour une partie ; s'il n'y en a plus, explique quand il reviendra
async function useEnergy() {
  if (!energyOn()) return true;
  refillEnergy();
  if (state.energy.value > 0) {
    state.energy.value--;
    save();
    renderEnergy();
    return true;
  }
  await ask({
    title: "Plus d'énergie !",
    img: "red_heart",
    name: `Un nouveau cœur dans ${heartWait(nextHeartMs())}.`,
    sub: "En attendant, tu peux décorer ton village, récolter et caresser tes animaux.",
    buttons: [{ label: "D'accord", cls: "btn-green", value: true }],
  });
  return false;
}

/* =========================================================
   CHOIX DU JEU
   ========================================================= */
let modeOp = "add";

// buildKey : la maison en construction que ces calculs vont construire (sinon partie normale)
function openModes(buildKey = null) {
  const site = buildKey !== null && underConstruction(state.plots[buildKey]) ? state.plots[buildKey] : null;
  if (!site) buildKey = null;
  openModal(site ? "Choisis tes calculs" : "Choisis ton jeu", body => {
    const op = OPS[modeOp];
    const best = id => {
      const st = state.stats[id];
      return st ? `<span class="best">${ico("trophy")} ${st.best}/${st.bestOf}</span>` : "";
    };
    const go = id => () => { SOUND.tap(); closeModal(); startQuiz(id, buildKey); };

    if (site) {
      body.insertAdjacentHTML("beforeend", `<p class="note build-note">Chaque bonne réponse fait avancer ta maison :<br>
        étape ${houseStep(site) + 1} sur ${HOUSE_STEPS.length}, ${HOUSE_STEPS[houseStep(site)].toLowerCase()}.</p>`);
    }
    body.appendChild(tabsEl(Object.entries(OPS).map(([id, d]) => ({ id, label: d.tab })), modeOp, id => { modeOp = id; openModes(buildKey); }));

    body.insertAdjacentHTML("beforeend", `<h3 class="modes-title">${op.tables}</h3>`);
    const tables = document.createElement("div");
    tables.className = "tables";
    for (let n = 1; n <= 9; n++) {
      const id = op.prefix + n, m = MODES[id];
      const el = document.createElement("button");
      el.className = "table-btn";
      el.style.cssText = `--c:${m.c};--c-dark:${m.dark}`;
      el.setAttribute("aria-label", `${op.plural} : ${m.label}`);
      el.innerHTML = `<img src="${IMG(m.img)}" alt=""><span class="big">${m.big}</span>
        <span class="reward">+${m.reward} ${STAR}</span>${best(id)}`;
      el.addEventListener("click", go(id));
      tables.appendChild(el);
    }
    body.appendChild(tables);

    body.insertAdjacentHTML("beforeend", `<h3 class="modes-title">${op.mixed}</h3>`);
    const grid = document.createElement("div");
    grid.className = "modes" + (op.mix.length === 1 ? " single" : "");
    for (const id of op.mix) {
      const m = MODES[id];
      const el = document.createElement("button");
      el.className = "mode";
      el.style.cssText = `--c:${m.c};--c-dark:${m.dark}`;
      el.innerHTML = `
        <img src="${IMG(m.img)}" alt="">
        <span class="big">${m.big}</span>
        <span class="label">${m.label}</span>
        <span class="example">${m.example}</span>
        <span class="reward">+${m.reward} ${STAR}</span>
        ${best(id)}`;
      el.addEventListener("click", go(id));
      grid.appendChild(el);
    }
    body.appendChild(grid);
  });
}

/* =========================================================
   QUESTIONS
   ========================================================= */
let quiz = null;

async function startQuiz(mode, buildKey = null) {
  if (!(await useEnergy())) return;
  cancelEditing();
  quiz = {
    mode,
    build: underConstruction(state.plots[buildKey]) ? buildKey : null,
    index: 0,
    length: state.settings.length,
    results: [],
    earned: 0,
    streak: 0,
    tries: 0,
    input: "",
    last: null,
    deck: [],
    busy: false,
  };
  $("mascot").src = IMG(MODES[mode].img);
  $("quiz-title").textContent = quiz.build !== null ? "Construis ta maison !" : OPS[MODES[mode].op].title;
  $("build-view").hidden = quiz.build === null;
  if (quiz.build !== null) renderSite();
  modeOp = MODES[mode].op; // le sélecteur de jeux rouvrira sur la même opération
  const keypad = state.settings.input === "keypad";
  $("keypad").hidden = !keypad;
  $("answers").hidden = keypad;
  renderAvatars();
  // Une fenêtre par-dessus le village, pas un écran entier
  if (!isActive("world")) show("world");
  $("screen-quiz").classList.add("active");
  nextQuestion();
}

// Referme la fenêtre de calcul et revient au village
function endQuiz() {
  quiz = null;
  $("screen-quiz").classList.remove("active");
  if (isActive("world")) renderWorld(); else show("world");
}

function nextQuestion() {
  let q;
  do { q = makeQuestion(quiz.mode, quiz.deck); }
  while (quiz.last && q.a === quiz.last.a && q.b === quiz.last.b && !MODES[quiz.mode].table);
  quiz.q = quiz.last = q;
  quiz.input = "";
  quiz.tries = 0;
  quiz.busy = false;

  $("board").classList.remove("right", "wrong");
  $("feedback").textContent = "";
  $("helper").hidden = true;
  $("btn-help").disabled = false;
  $("bubble").classList.remove("show");
  $("keypad").classList.remove("locked");
  $("quiz-stars").textContent = state.stars;
  $("quiz-progress").style.width = (quiz.build !== null
    ? state.plots[quiz.build].build / HOUSE_ANSWERS
    : quiz.index / quiz.length) * 100 + "%";
  renderQuestion();

  const box = $("answers");
  box.classList.remove("locked");
  box.innerHTML = "";
  for (const v of makeChoices(q, quiz.mode)) {
    const b = document.createElement("button");
    b.className = "choice";
    b.textContent = v;
    b.dataset.v = v;
    b.addEventListener("click", () => answer(v, b));
    box.appendChild(b);
  }
}

// La maison en construction, dans la fenêtre de calcul
function renderSite(stepUp = false) {
  const site = state.plots[quiz.build];
  const step = houseStep(site);
  $("build-house").innerHTML = siteHtml(site, "Ta maison en construction");
  $("build-steps").innerHTML = HOUSE_STEPS.map((name, i) =>
    `<li class="${i < step ? "done" : i === step ? "now" : ""}"><span></span>${name}</li>`).join("");
  if (stepUp) {
    const v = $("build-view");
    v.classList.remove("step-up");
    void v.offsetWidth;
    v.classList.add("step-up");
  }
}

function renderQuestion(shown) {
  const { a, b, op } = quiz.q;
  const value = shown ?? (quiz.input || "?");
  $("question").innerHTML = `${a} ${OPS[op].sym} ${b} = <span class="answer">${value}</span>`;
}

function say(text) {
  const b = $("bubble");
  b.innerHTML = text;
  b.classList.remove("show");
  void b.offsetWidth;
  b.classList.add("show");
}

function showHelper() {
  const { a, b, op } = quiz.q;
  const dots = (n, cls = "", cols = 5) =>
    `<div class="group ${cls}" style="--n:${cols}">${"<i></i>".repeat(n)}</div>`;
  const h = $("helper");
  if (op === "add") {
    h.innerHTML = `${dots(a, "a", Math.min(Math.max(a, 1), 5))}<span class="plus">+</span>${dots(b, "b", Math.min(Math.max(b, 1), 5))}`;
  } else if (op === "sub") {
    // a points, dont b en pointillés : ceux qu'on enlève
    h.innerHTML = `<div class="group sub" style="--n:${Math.min(a, 10)}">${"<i></i>".repeat(a - b)}${"<i class='gone'></i>".repeat(b)}</div>`;
  } else if (op === "div") {
    // a points rangés par lignes de b : combien de lignes ?
    h.innerHTML = dots(a, "mul", b);
  } else {
    // a lignes de b points
    h.innerHTML = dots(a * b, "mul", b);
  }
  h.hidden = false;
  $("btn-help").disabled = true;
}

function answer(value, btn) {
  if (!quiz || quiz.busy) return;
  quiz.tries++;
  const board = $("board");

  if (value === quiz.q.result) {
    quiz.busy = true;
    board.classList.remove("wrong");
    board.classList.add("right");
    $("answers").classList.add("locked");
    $("keypad").classList.add("locked");
    if (btn) btn.classList.add("good");
    renderQuestion(value);

    let gain = 0;
    if (quiz.tries === 1) {
      gain = MODES[quiz.mode].reward;
      quiz.streak++;
      if (quiz.streak % 5 === 0) gain += 2; // bonus série
    } else {
      quiz.streak = 0;
    }
    quiz.earned += gain;
    state.stars += gain;
    state.counters.correct++;
    state.counters.byMode[quiz.mode] = (state.counters.byMode[quiz.mode] || 0) + 1;
    save();

    let msg = quiz.tries === 1 ? pick(["Bravo !", "Super !", "Génial !", "Parfait !", "Trop fort !", "Oui !"]) : "C'est ça !";
    if (gain) msg += ` <b>+${gain}</b> ${STAR}`;
    if (quiz.tries === 1 && quiz.streak % 5 === 0) msg += `<br>${quiz.streak} d'affilée !`;
    // Construction : chaque bonne réponse fait avancer la maison
    const site = quiz.build !== null && state.plots[quiz.build];
    if (site) {
      const before = houseStep(site);
      site.build = Math.min(HOUSE_ANSWERS, site.build + 1);
      save();
      if (houseStep(site) > before) {
        msg = `${HOUSE_STEPS[before]} : c'est fait !` + (gain ? ` <b>+${gain}</b> ${STAR}` : "");
        renderSite(true);
        SOUND.build();
      }
    }
    say(msg);
    $("quiz-stars").textContent = state.stars;
    if (gain) bump($("quiz-stars").parentElement);
    SOUND.good();
    quiz.results.push(quiz.tries === 1);
    setTimeout(advance, 1200);
    return;
  }

  // Mauvaise réponse
  SOUND.bad();
  board.classList.remove("wrong");
  void board.offsetWidth;
  board.classList.add("wrong");
  quiz.streak = 0;
  if (btn) btn.classList.add("bad");

  if (quiz.tries === 1) {
    $("feedback").textContent = "Presque ! Compte les points.";
    say("Essaie encore !");
    showHelper();
    quiz.busy = true;
    setTimeout(() => {
      quiz.busy = false;
      quiz.input = "";
      board.classList.remove("wrong");
      renderQuestion();
    }, 600);
  } else {
    quiz.busy = true;
    $("answers").classList.add("locked");
    $("keypad").classList.add("locked");
    showHelper();
    renderQuestion(quiz.q.result);
    $("answers").querySelector(`[data-v="${quiz.q.result}"]`)?.classList.add("good");
    $("feedback").textContent = `La réponse était ${quiz.q.result}.`;
    say("Tu y arriveras la prochaine fois !");
    quiz.results.push(false);
    setTimeout(advance, 2600);
  }
}

function advance() {
  if (!quiz) return; // partie arrêtée entre-temps
  quiz.index++;
  if (quiz.build !== null) {
    // On continue jusqu'à ce que la maison soit finie
    const site = state.plots[quiz.build];
    if (!site) return endQuiz();
    if (site.build >= HOUSE_ANSWERS) return finishBuild();
    return nextQuestion();
  }
  if (quiz.index >= quiz.length) finishQuiz();
  else nextQuestion();
}

function finishQuiz() {
  $("quiz-progress").style.width = "100%";
  const good = quiz.results.filter(Boolean).length;
  const total = quiz.length;
  const perfect = good === total;
  if (perfect) {
    quiz.earned += 3;
    state.stars += 3;
    state.counters.perfect++;
  }
  // Gouttes d'eau pour arroser : une pour deux bonnes réponses (au moins une)
  const drops = Math.max(1, Math.ceil(good / 2));
  state.water += drops;
  const hasCrops = Object.values(state.plots).some(isCrop);
  const st = state.stats[quiz.mode] || { played: 0, good: 0, total: 0, best: 0, bestOf: total };
  st.played++;
  st.good += good;
  st.total += total;
  if (good / total >= st.best / st.bestOf) { st.best = good; st.bestOf = total; }
  state.stats[quiz.mode] = st;
  // Une pochette d'autocollants à chaque partie finie, deux pour un sans-faute
  const packs = perfect ? 2 : 1;
  window.Album?.earn(packs);
  save();

  let img, title;
  if (perfect) { img = "trophy"; title = "Sans-faute !"; }
  else if (good >= total * 0.7) { img = "party_popper"; title = "Bravo !"; }
  else if (good >= total * 0.4) { img = "glowing_star"; title = "Bien joué !"; }
  else { img = "seedling"; title = "Tu progresses !"; }

  SOUND.win();
  if (good >= total * 0.7) confetti();

  const mode = quiz.mode;
  openModal(title, body => {
    body.innerHTML = `
      <div class="result">
        <img src="${IMG(img)}" alt="">
        <p>${good} bonne${good > 1 ? "s" : ""} réponse${good > 1 ? "s" : ""} du premier coup sur ${total}${perfect ? `<br>Bonus sans-faute : +3 ${STAR} !` : ""}</p>
        <div class="won">+${quiz.earned}<img src="${IMG("star")}" alt="étoiles"></div>
        ${hasCrops ? `<p class="won-water">+${drops} <img src="${IMG("droplet")}" alt="gouttes"> pour arroser tes cultures</p>` : ""}
        ${window.Album ? Album.wonHtml(packs) + `<button class="btn btn-gold" id="btn-open-pack">Ouvrir mes pochettes</button>` : ""}
        <button class="btn btn-green" id="btn-again">Encore !</button>
        <button class="btn btn-cream" id="btn-build">Construire mon monde</button>
      </div>`;
  });
  // Fermer la fenêtre de résultat ramène au village, sauf si on rejoue
  onModalClose = () => endQuiz();
  $("btn-again").addEventListener("click", () => { onModalClose = null; closeModal(); startQuiz(mode); });
  $("btn-build").addEventListener("click", () => closeModal());
  $("btn-open-pack")?.addEventListener("click", () => { onModalClose = null; closeModal(); endQuiz(); Album.open(); });
}

// La maison est terminée : elle apparaît dans le village
function finishBuild() {
  const key = quiz.build;
  const site = state.plots[key];
  delete site.build;
  const good = quiz.results.filter(Boolean).length;
  const drops = Math.max(1, Math.ceil(good / 2));
  state.water += drops;
  const hasCrops = Object.values(state.plots).some(isCrop);
  window.Album?.earn(1);
  save();
  SOUND.win();
  confetti();
  const earned = quiz.earned;
  openModal("Bravo !", body => {
    body.innerHTML = `
      <div class="result built">
        <img src="${IMG(HOUSE[0].img)}" alt="Ta nouvelle maison">
        <p>Ta maison est terminée !<br>${good} bonne${good > 1 ? "s" : ""} réponse${good > 1 ? "s" : ""} du premier coup</p>
        <div class="won">+${earned}<img src="${IMG("star")}" alt="étoiles"></div>
        ${hasCrops ? `<p class="won-water">+${drops} <img src="${IMG("droplet")}" alt="gouttes"> pour arroser tes cultures</p>` : ""}
        ${window.Album ? Album.wonHtml(1) : ""}
        <button class="btn btn-green" id="btn-see-house">Voir mon village</button>
      </div>`;
  });
  onModalClose = () => {
    endQuiz();
    const el = document.querySelector(`.building[data-plot="${key}"]`);
    if (el) { el.classList.add("new"); puff(el); }
  };
  $("btn-see-house").addEventListener("click", () => closeModal());
}

/* ---------- clavier ---------- */
function press(key) {
  if (!quiz || quiz.busy) return;
  if (key === "del") {
    quiz.input = quiz.input.slice(0, -1);
  } else if (key === "ok") {
    if (quiz.input !== "") answer(parseInt(quiz.input, 10), null);
    return;
  } else if (quiz.input.length < 2) {
    quiz.input = (quiz.input === "0" ? "" : quiz.input) + key;
  }
  SOUND.tap();
  renderQuestion();
}
$("keypad").addEventListener("click", e => {
  const btn = e.target.closest("button");
  if (btn) press(btn.dataset.k || btn.textContent);
});
document.addEventListener("keydown", e => {
  if (!isActive("quiz") || !$("overlay").hidden || state.settings.input !== "keypad") return;
  if (/^[0-9]$/.test(e.key)) press(e.key);
  else if (e.key === "Backspace") press("del");
  else if (e.key === "Enter") press("ok");
});

$("btn-help").addEventListener("click", () => { SOUND.tap(); showHelper(); });

$("quiz-quit").addEventListener("click", async () => {
  if (quiz && quiz.results.length > 0) {
    const ok = await ask({
      title: "Arrêter ?",
      img: "star",
      name: "Tu gardes les étoiles déjà gagnées.",
      buttons: [
        { label: "Continuer", cls: "btn-green", value: false },
        { label: "Arrêter", cls: "btn-grey", value: true },
      ],
    });
    if (!ok) return;
  }
  endQuiz();
});

/* =========================================================
   NAVIGATION
   ========================================================= */
const PANELS = { build: openBuild, decos: openDecos, animals: openAnimals, quests: openQuests };
document.querySelectorAll(".menu-btn").forEach(btn => btn.addEventListener("click", () => {
  SOUND.tap();
  cancelEditing();
  renderPlacing();
  btn.classList.add("active");
  PANELS[btn.dataset.panel]();
}));

$("btn-play").addEventListener("click", () => {
  SOUND.tap();
  cancelEditing();
  renderPlacing();
  openModes();
});
// Jouer : le « Petit village » (maternelle, maternelle.js) ou le grand village
const isPetit = () => state.mode === "petit" && window.Petit;
$("btn-start").addEventListener("click", async () => {
  if (isLocked(profiles.current) && !(await checkCode(profiles.current, state.avatar))) return;
  SOUND.good();
  if (isPetit()) Petit.open(); else show("world");
});
// Profil avec code : resté fermé plus de 5 minutes, on le referme et on revient à « Qui joue ? »
let hiddenAt = 0;
document.addEventListener("visibilitychange", () => {
  if (document.hidden) { hiddenAt = Date.now(); return; }
  if (!pinOf(profiles.current) || Date.now() - hiddenAt < 5 * 60000) return;
  setOpen(profiles.current, false);
  if (!isActive("title")) Village.home(); else renderProfiles();
});
// Pour revenir à « Qui joue ? » depuis un autre écran (bouton maison du Petit village)
window.Village = { home() { closeModal(); show("title"); renderProfiles(); } };
// Bouton/geste « retour » du téléphone (appli Android) : ferme ce qui est ouvert,
// remonte d'un écran, et ne laisse quitter que depuis l'accueil. Renvoie true si géré.
window.appBack = () => {
  const vis = id => { const e = $(id); return e && !e.hidden; };
  if (vis("confirm")) { $("confirm").click(); return true; } // = premier bouton (« Non »)
  if (vis("album-zoom")) { $("album-zoom").click(); return true; }
  if (vis("pack-open")) return true; // on finit d'ouvrir la pochette
  if (vis("screen-album")) { $("album-close").click(); return true; }
  if (vis("overlay")) { $("modal-close").click(); return true; }
  if ($("screen-quiz").classList.contains("active")) { $("quiz-quit").click(); return true; }
  if ($("screen-petit-jeu")?.classList.contains("active")) { $("pj-home").click(); return true; }
  if ($("screen-petit")?.classList.contains("active")) { $("petit-who").click(); return true; }
  if (isActive("world")) {
    if (placing || moveMode || moving) { cancelEditing(); renderPlacing(); renderWorld(); return true; }
    Village.home(); return true;
  }
  return false;
};
$("btn-title-settings").addEventListener("click", () => { SOUND.tap(); openSettings(); });
$("btn-title-profile").addEventListener("click", () => { SOUND.tap(); openProfile(); });

// « Qui joue ? » sur l'écran d'accueil : un rond par enfant, et « + » pour en ajouter un
function renderProfiles() {
  const box = $("profiles");
  box.innerHTML = "";
  for (const id of profiles.list) {
    const look = id === profiles.current ? state.avatar : profileLook(id);
    const b = document.createElement("button");
    b.className = "profile-chip" + (id === profiles.current ? " selected" : "");
    b.innerHTML = `<span class="face">${Perso.svg(look, "head")}</span><span class="pname">${pinOf(id) ? "🔒 " : ""}${look.name || "Sans nom"}</span>`;
    b.addEventListener("click", async () => {
      SOUND.tap();
      if (id === profiles.current && !isLocked(id)) return;
      if (isLocked(id) && !(await checkCode(id, look))) return;
      if (id !== profiles.current) switchProfile(id); else renderProfiles();
    });
    box.appendChild(b);
  }
  if (profiles.list.length < 6) {
    const add = document.createElement("button");
    add.className = "profile-chip add";
    add.innerHTML = `<span class="face">+</span><span class="pname">Ajouter</span>`;
    add.addEventListener("click", () => {
      SOUND.tap();
      const id = "p" + Date.now().toString(36);
      profiles.list.push(id);
      switchProfile(id, true);
    });
    box.appendChild(add);
  }
}
renderProfiles();
// Nouveau profil : on choisit tout de suite son personnage et son prénom
try {
  if (sessionStorage.getItem("nouveau-profil")) {
    sessionStorage.removeItem("nouveau-profil");
    save();
    setTimeout(async () => {
      const mode = await ask({
        title: "Quel village ?",
        img: "house_with_garden",
        name: "Choisis selon l'âge de l'enfant.",
        sub: "Petit village : maternelle, sans lecture (compter, ajouter, chiffres, lettres). Grand village : du CP au CM2 (les quatre opérations).",
        buttons: [{ label: "Grand village", cls: "btn-green", value: "grand" }, { label: "Petit village", cls: "btn-cream", value: "petit" }],
      });
      state.mode = mode;
      // Petit village : la classe de l'enfant règle la difficulté (programme de maternelle)
      if (mode === "petit" && window.Petit) {
        const sec = await ask({
          title: "Quelle classe ?",
          img: "baby_chick",
          name: "La difficulté suit le programme de maternelle.",
          sub: "Petite section : jusqu'à 3, lettres du prénom. Moyenne : jusqu'à 6. Grande : jusqu'à 10, toutes les lettres. Modifiable dans Paramètres.",
          buttons: [{ label: "Petite", cls: "btn-cream", value: "ps" }, { label: "Moyenne", cls: "btn-green", value: "ms" }, { label: "Grande", cls: "btn-cream", value: "gs" }],
        });
        Petit.setSection(sec || "ms");
      }
      save();
      openProfile();
    }, 300);
  } else if (sessionStorage.getItem("jouer-direct")) {
    sessionStorage.removeItem("jouer-direct");
    // après le chargement de maternelle.js (le script suivant)
    const go = () => { if (isPetit()) Petit.open(); else show("world"); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
  }
} catch (e) { /* ignoré */ }
$("btn-settings").addEventListener("click", () => { SOUND.tap(); openSettings(); });
$("btn-profile").addEventListener("click", () => { SOUND.tap(); openProfile(); });

window.addEventListener("resize", () => { if (isActive("world")) sizeMap(); });

/* ---------- plein écran ---------- */
// Une fois installé, le manifeste ouvre déjà le jeu en plein écran.
// Dans le navigateur, on le demande au premier toucher (il faut un geste).
function goFullscreen() {
  const installed = matchMedia("(display-mode: fullscreen), (display-mode: standalone)").matches;
  const el = document.documentElement;
  if (installed || document.fullscreenElement || !el.requestFullscreen) return;
  el.requestFullscreen({ navigationUI: "hide" })
    .then(() => screen.orientation?.lock?.("portrait"))
    .catch(() => {});
}
document.addEventListener("pointerup", goFullscreen, { once: true });

/* ---------- démarrage ---------- */
renderAvatars();
initLiving();
document.fonts?.ready.then(() => { if (isActive("world")) sizeMap(); });

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
