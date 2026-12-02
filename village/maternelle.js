/* =========================================================
   PETIT VILLAGE (maternelle)
   Pour les enfants qui ne savent pas encore lire : tout est dit à voix
   haute (voix du téléphone), un bouton haut-parleur répète la consigne,
   et on répond en touchant de grosses images.
   Quatre jeux : compter, ajouter, trouver le chiffre, trouver la lettre.
   Chaque partie (5 questions) fait venir un animal dans la ferme et
   donne des graines : l'enfant plante des fleurs en touchant l'herbe
   et caresse ses animaux en les touchant.
   Les données sont dans la sauvegarde du profil : state.petit.
   Les cœurs (énergie) sont ceux du jeu : une partie = un cœur.
   Utilise les outils de app.js ($, IMG, SOUND, useEnergy…).
   ========================================================= */
"use strict";
window.Petit = (() => {

const QUESTIONS = 5;         // questions par partie
const LEVEL_UP = 8;          // bonnes réponses du premier coup pour passer au niveau suivant
const MAX_FLOWERS = 40;

/* ---------- la voix ---------- */
let voice = null;
function pickVoice() {
  const all = window.speechSynthesis?.getVoices() || [];
  const fr = all.filter(v => v.lang && v.lang.toLowerCase().startsWith("fr"));
  voice = fr.find(v => /fr[-_]FR/i.test(v.lang) && v.localService) || fr.find(v => /fr[-_]FR/i.test(v.lang)) || fr[0] || null;
}
if (window.speechSynthesis) {
  pickVoice();
  speechSynthesis.addEventListener?.("voiceschanged", pickVoice);
}
// Dit les phrases les unes après les autres ; la promesse se termine quand c'est fini
let talkId = 0;
function speak(...lines) {
  const id = ++talkId;
  const synth = window.speechSynthesis;
  if (!synth) return Promise.resolve();
  synth.cancel();
  return lines.reduce((p, text) => p.then(() => new Promise(done => {
    if (id !== talkId) return done();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "fr-FR";
    if (voice) u.voice = voice;
    u.rate = 0.9;
    u.pitch = 1.1;
    // Certains téléphones n'envoient jamais « fin » : on n'attend pas plus que nécessaire
    const t = setTimeout(done, 1500 + text.length * 110);
    u.onend = u.onerror = () => { clearTimeout(t); done(); };
    synth.speak(u);
  })), Promise.resolve());
}
const hush = () => { talkId++; window.speechSynthesis?.cancel(); };

/* ---------- ce qu'on compte ---------- */
// one : « un » ou « une » ; sing / plur : le mot
const THINGS = [
  { img: "baby_chick", one: "un",  sing: "poussin",  plur: "poussins" },
  { img: "rabbit",     one: "un",  sing: "lapin",    plur: "lapins" },
  { img: "duck",       one: "un",  sing: "canard",   plur: "canards" },
  { img: "red_apple",  one: "une", sing: "pomme",    plur: "pommes" },
  { img: "strawberry", one: "une", sing: "fraise",   plur: "fraises" },
  { img: "carrot",     one: "une", sing: "carotte",  plur: "carottes" },
  { img: "snail",      one: "un",  sing: "escargot", plur: "escargots" },
  { img: "turtle",     one: "une", sing: "tortue",   plur: "tortues" },
  { img: "pig",        one: "un",  sing: "cochon",   plur: "cochons" },
  { img: "sunflower",  one: "un",  sing: "tournesol", plur: "tournesols" },
];
// « 1 pomme » serait lu « un pomme » : on écrit le nombre en lettres
const howMany = (n, t) => n === 1 ? `${t.one} ${t.sing}` : `${n} ${t.plur}`;

/* ---------- les lettres ---------- */
// Par petits groupes, en majuscules comme à l'école ; chaque niveau en ajoute un groupe
const LETTER_GROUPS = [["A", "O", "I", "E"], ["L", "M", "P", "U"], ["R", "S", "T", "B"], ["C", "D", "F", "V"], ["N", "J", "H", "G"], ["K", "Q", "W", "X", "Y", "Z"]];
const LETTER_SAY = { E: "e", Y: "i grec", W: "double vé", U: "u", O: "o", A: "a", I: "i" };
// Un mot illustré par lettre, quand on a l'image (le son du début correspond à la lettre)
const LETTER_WORD = {
  A: ["honeybee", "abeille"], C: ["pig", "cochon"], E: ["snail", "escargot"], F: ["strawberry", "fraise"],
  H: ["hedgehog", "hérisson"], L: ["rabbit", "lapin"], M: ["ewe", "mouton"], O: ["bear", "ours"],
  P: ["red_apple", "pomme"], R: ["fox", "renard"], T: ["turtle", "tortue"], V: ["cow", "vache"],
  B: ["balloon", "ballon"], D: ["dolphin", "dauphin"], G: ["birthday_cake", "gâteau"], I: ["igloo", "igloo"],
  J: ["daffodil", "jonquille"], K: ["koala", "koala"], N: ["nest", "nid"], Q: ["skittle", "quille"],
  S: ["snake", "serpent"], U: ["factory", "usine"], W: ["wagon", "wagon"], X: ["xylophone", "xylophone"],
  Y: ["yogurt", "yaourt"], Z: ["zebra", "zèbre"],
};

/* ---------- les jeux ---------- */
const GAMES = { compter: "Compter", ajouter: "Ajouter", chiffres: "Chiffres", lettres: "Lettres" };
const STAGES = 2; // dans chaque section, deux paliers : on passe au 2e après 8 réussites du premier coup

// Les trois sections, d'après le programme de l'école maternelle (2025) :
// PS : quantités jusqu'à 3 (voire 4), lettres de son prénom en capitales ;
// MS : jusqu'à 6, chiffres de 1 à 6, lettres du prénom et de mots connus ;
// GS : jusqu'à 10, chiffres de 1 à 10, toutes les lettres, capitales et minuscules.
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const SECTIONS = {
  ps: { name: "Petite section",  count: [3, 4], add: [3, 4], digits: [range(1, 3), range(1, 4)], pips: true,
        letters: [[], [0]], eq: [false, false] },
  ms: { name: "Moyenne section", count: [5, 6], add: [5, 6], digits: [range(1, 5), range(1, 6)], pips: false,
        letters: [[0, 1], [0, 1, 2]], eq: [false, true] },
  gs: { name: "Grande section",  count: [8, 10], add: [7, 10], digits: [range(1, 10), range(0, 10)], pips: false,
        letters: [[0, 1, 2, 3], [0, 1, 2, 3, 4, 5]], eq: [true, true] },
};
const section = () => SECTIONS[data().section] || SECTIONS.ms;
// Écriture des lettres (choisie dans Paramètres) : capitales d'imprimerie, minuscules script, ou cursive (GS)
const SCRIPTS = { caps: "Capitales", lower: "Minuscules", cursive: "Cursive" };
const script = () => {
  const s = data().script;
  return s === "cursive" && data().section !== "gs" ? "lower" : (SCRIPTS[s] ? s : "caps");
};
const letterForm = (L, s = script()) => s === "caps" ? L : L.toLowerCase();
// Les lettres du prénom (en capitales, sans accents) : on commence par elles
const nameLetters = () => [...new Set((state.avatar?.name || "").normalize("NFD").replace(/[^A-Za-z]/g, "").toUpperCase())];

/* ---------- la sauvegarde ---------- */
function data() {
  if (!state.petit) state.petit = {};
  const p = state.petit;
  p.level = Object.assign({ compter: 0, ajouter: 0, chiffres: 0, lettres: 0 }, p.level);
  p.streak = Object.assign({ compter: 0, ajouter: 0, chiffres: 0, lettres: 0 }, p.streak);
  p.animals = p.animals || ["chick"];
  p.flowers = p.flowers || [];
  p.seeds = p.seeds ?? 3;
  p.played = p.played || 0;
  p.good = p.good || 0;
  p.total = p.total || 0;
  p.section = p.section || "ms";
  p.script = p.script || "caps";
  // Les petits font des parties courtes : 10 cœurs par défaut au lieu de 5 (réglable par les parents)
  if (!p.energy10) {
    p.energy10 = true;
    if (state.settings.energyMax <= 5) {
      state.energy.value = Math.min(10, state.energy.value + 10 - state.settings.energyMax);
      state.settings.energyMax = 10;
    }
  }
  return p;
}

/* =========================================================
   LA FERME
   ========================================================= */
const FLOWERS = ["tulip", "rose", "sunflower", "hibiscus", "blossom", "cherry_blossom"];
let wanderTimer = null;
let greeted = false;

function open() {
  data();
  save();
  // l'écran de la ferme ; les autres écrans du jeu sont cachés
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  $("screen-quiz")?.classList.remove("active");
  $("screen-petit").classList.add("active");
  renderFarm();
  if (!greeted) {
    greeted = true;
    const name = state.avatar?.name;
    speak(`Bonjour${name ? " " + name : ""} ! Bienvenue dans ta ferme.`, "Touche un jeu en bas pour jouer.");
  }
}

function renderHearts() {
  const box = $("petit-hearts");
  if (!energyOn()) { box.hidden = true; return; }
  refillEnergy();
  box.hidden = false;
  const max = state.settings.energyMax, v = state.energy.value;
  box.classList.toggle("many", max > 5); // plus de 5 cœurs : deux rangées
  box.innerHTML = Array.from({ length: max }, (_, i) =>
    `<img src="${IMG("red_heart")}" alt="" class="${i < v ? "" : "empty"}">`).join("");
  box.setAttribute("aria-label", `${v} cœurs sur ${max}`);
}

function renderSeeds() {
  const p = data();
  $("petit-seeds-n").textContent = p.seeds;
  $("petit-seeds").classList.toggle("has", p.seeds > 0);
}

function renderFarm() {
  const p = data();
  renderHearts();
  renderSeeds();
  renderAvatars();
  const field = $("petit-field");
  field.querySelectorAll(".pf-flower, .pf-animal").forEach(el => el.remove());
  for (const f of p.flowers) field.appendChild(flowerEl(f));
  p.animals.forEach((id, i) => field.appendChild(animalEl(id, i)));
  clearInterval(wanderTimer);
  wanderTimer = setInterval(wander, 2500);
  setTimeout(wander, 300);
}

function flowerEl(f, fresh = false) {
  const el = document.createElement("img");
  el.className = "pf-flower" + (fresh ? " fresh" : "");
  el.src = IMG(f.img);
  el.alt = "";
  el.style.left = f.x + "%";
  el.style.top = f.y + "%";
  el.style.zIndex = Math.round(f.y);
  return el;
}

function animalEl(id, i) {
  const a = ANIMALS[id];
  const el = document.createElement("button");
  el.className = "pf-animal";
  el.dataset.id = id;
  el.setAttribute("aria-label", a.name);
  el.style.setProperty("--s", a.size || 1);
  const x = 20 + ((i * 37) % 60), y = 45 + ((i * 23) % 40);
  el.style.left = x + "%";
  el.style.top = y + "%";
  el.style.zIndex = Math.round(y);
  el.innerHTML = `<img src="${IMG(a.img)}" alt="" draggable="false">`;
  el.addEventListener("click", e => { e.stopPropagation(); pet(el, id); });
  return el;
}

// Chaque animal part de temps en temps vers un autre coin du pré
function wander() {
  if (!$("screen-petit").classList.contains("active")) return;
  document.querySelectorAll("#petit-field .pf-animal").forEach(el => {
    if (Math.random() < 0.55 || el.classList.contains("petted")) return;
    const x0 = parseFloat(el.style.left), y0 = parseFloat(el.style.top);
    const x = Math.min(88, Math.max(10, x0 + (Math.random() - 0.5) * 30));
    const y = Math.min(88, Math.max(38, y0 + (Math.random() - 0.5) * 20));
    el.classList.toggle("flip", x > x0); // les animaux peints regardent à gauche
    el.style.left = x + "%";
    el.style.top = y + "%";
    el.style.zIndex = Math.round(y);
  });
}

const FEMININE = new Set(["turtle", "goat", "cow"]);
const CRIES = {
  chick: "Piou piou !", rooster: "Cocorico !", duck: "Coin coin !", cat: "Miaou !", dog: "Ouaf ouaf !",
  sheep: "Bêêê !", goat: "Bêêê !", pig: "Groin groin !", cow: "Meuh !", horse: "Hiii !",
};
function pet(el, id) {
  const a = ANIMALS[id];
  SOUND.pop();
  hearts(el);
  el.classList.remove("petted");
  void el.offsetWidth;
  el.classList.add("petted");
  setTimeout(() => el.classList.remove("petted"), 700);
  const art = /^[aeiouéh]/i.test(a.name) ? "L'" : FEMININE.has(id) ? "La " : "Le ";
  speak(`${art}${a.name.toLowerCase()} ! ${CRIES[id] || "Il est content !"}`);
}

// Toucher l'herbe plante une fleur, s'il reste des graines
let lastNoSeed = 0;
function plant(e) {
  const field = $("petit-field");
  const r = field.getBoundingClientRect();
  const x = ((e.clientX - r.left) / r.width) * 100;
  const y = ((e.clientY - r.top) / r.height) * 100;
  if (y < 30 || x < 4 || x > 96 || y > 96) return;
  const p = data();
  if (p.seeds <= 0) {
    if (Date.now() - lastNoSeed > 4000) {
      lastNoSeed = Date.now();
      speak("Tu n'as plus de graines.", "Joue à un jeu pour en gagner !");
      bump($("petit-seeds"));
    }
    return;
  }
  p.seeds--;
  const f = { img: pick(FLOWERS), x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
  p.flowers.push(f);
  if (p.flowers.length > MAX_FLOWERS) {
    p.flowers.shift();
    field.querySelector(".pf-flower")?.remove();
  }
  save();
  const el = flowerEl(f, true);
  field.appendChild(el);
  SOUND.pop();
  puff(el);
  renderSeeds();
  bump($("petit-seeds"));
}

/* =========================================================
   UNE PARTIE
   ========================================================= */
let game = null;

async function start(kind) {
  hush();
  SOUND.tap();
  if (energyOn()) refillEnergy();
  if (energyOn() && state.energy.value <= 0) {
    renderHearts();
    bump($("petit-hearts"));
    speak("Tes cœurs se reposent.", "Reviens jouer un peu plus tard. En attendant, plante des fleurs et caresse tes animaux !");
    return;
  }
  await useEnergy();
  renderHearts();
  game = { kind, index: 0, last: null, tries: 0, busy: false, firstTry: 0 };
  data().played++;
  save();
  $("screen-petit").classList.remove("active");
  $("screen-petit-jeu").classList.add("active");
  $("pj-game").className = "pj-game g-" + kind;
  next();
}

function quit() {
  hush();
  game = null;
  $("screen-petit-jeu").classList.remove("active");
  $("pj-reward").hidden = true;
  open();
}

function renderDots() {
  $("pj-dots").innerHTML = Array.from({ length: QUESTIONS }, (_, i) =>
    `<img src="${IMG("baby_chick")}" alt="" class="${i < game.index ? "done" : i === game.index ? "now" : ""}">`).join("");
}

// Trois propositions différentes autour de la bonne réponse, dans les valeurs permises
function choices(right, pool) {
  const near = pool.filter(v => v !== right).sort((a, b) => Math.abs(a - right) - Math.abs(b - right) || Math.random() - 0.5);
  const others = shuffle(near.slice(0, 4)).slice(0, 2);
  return shuffle([right, ...others]);
}

const dotsHtml = n => {
  if (n === 0) return "";
  const rows = n > 5 ? [5, n - 5] : [n];
  return `<span class="pj-pips">${rows.map(k => `<span>${"<i></i>".repeat(k)}</span>`).join("")}</span>`;
};
const itemsHtml = (n, t, cls = "") =>
  Array.from({ length: n }, (_, i) => `<img src="${IMG(t.img)}" alt="" class="pj-item ${cls}" style="animation-delay:${(cls === "walk" ? 1.6 : 0) + i * 0.15}s">`).join("");

function next() {
  const p = data();
  const kind = game.kind, lv = Math.min(p.level[kind], STAGES - 1), S = section();
  game.tries = 0;
  game.busy = false;
  renderDots();
  const board = $("pj-board");
  board.className = "pj-board";
  let q;
  if (kind === "compter") {
    const t = pick(THINGS);
    let n;
    const max = S.count[lv];
    do { n = rand(1, max); } while (n === game.last && max > 2);
    q = { right: n, t, pool: range(1, max + 1) };
    q.say = [`Combien de ${t.plur} ?`];
    q.again = [`Compte bien avec ton doigt. Combien de ${t.plur} ?`];
    q.after = [`Oui ! Il y a ${howMany(n, t)}.`];
    board.innerHTML = `<div class="pj-pen n${n > 6 ? "big" : n > 3 ? "mid" : "small"}">${itemsHtml(n, t)}</div>`;
    game.last = n;
  } else if (kind === "ajouter") {
    const t = pick(THINGS);
    const max = S.add[lv];
    let a, b;
    do { a = rand(1, max - 1); b = rand(1, max - a); } while (game.last === `${a}+${b}`);
    game.last = `${a}+${b}`;
    const sum = a + b;
    q = { right: sum, t, pool: Array.from({ length: max + 2 }, (_, i) => i).filter(v => v > 0) };
    q.say = [`Il y a ${howMany(a, t)}.`, `${b === 1 ? `${t.one[0].toUpperCase() + t.one.slice(1)} ${t.sing} arrive` : `${b} ${t.plur} arrivent`}.`, `Combien de ${t.plur} en tout ?`];
    q.again = [`Compte-les tous, avec ton doigt. Combien de ${t.plur} en tout ?`];
    q.after = [`Bravo ! ${howMany(a, t)}, plus ${howMany(b, t)}, ça fait ${howMany(sum, t)} !`];
    const sign = S.eq[lv]; // en MS (2e palier) et en GS, on montre aussi le calcul écrit
    board.innerHTML = `<div class="pj-sum">
        <div class="pj-group">${itemsHtml(a, t)}</div>
        <span class="pj-plus">+</span>
        <div class="pj-group arrive">${itemsHtml(b, t, "walk")}</div>
      </div>${sign ? `<div class="pj-eq">${a} + ${b} = <b>?</b></div>` : ""}`;
    q.eq = sign;
    q.a = a; q.b = b;
  } else if (kind === "chiffres") {
    const pool = S.digits[lv];
    let n;
    do { n = pick(pool); } while (n === game.last);
    game.last = n;
    q = { right: n, pool, digit: true, t: pick(THINGS) };
    q.say = [`Montre-moi le ${n}.`];
    q.again = [`Non, ça c'est un autre chiffre. Cherche le ${n}.`];
    q.after = n === 0 ? ["Oui ! Zéro, c'est quand il n'y a rien du tout."] : [`Oui ! ${n}, comme ${howMany(n, q.t)}.`];
    board.innerHTML = `<button class="pj-ear" aria-label="Écouter"><img src="${IMG("speaker_high_volume")}" alt=""></button>`;
  } else {
    // les lettres du prénom d'abord, puis des groupes de lettres selon la section
    let pool = [...new Set([...nameLetters(), ...S.letters[lv].flatMap(g => LETTER_GROUPS[g])])];
    if (pool.length < 3) pool = [...new Set([...pool, ...LETTER_GROUPS[0]])];
    let L;
    do { L = pick(pool); } while (L === game.last);
    game.last = L;
    const name = LETTER_SAY[L] || L;
    q = { right: L, letter: true, pool, script: script() };
    q.say = [`Montre-moi la lettre ${name}.`];
    q.again = [`Non, ça c'est une autre lettre. Cherche la lettre ${name}.`];
    const w = LETTER_WORD[L];
    q.after = w ? [`Oui, la lettre ${name} ! Comme dans ${w[1]}.`] : [`Oui, la lettre ${name} !`];
    q.word = w;
    board.innerHTML = `<button class="pj-ear" aria-label="Écouter"><img src="${IMG("speaker_high_volume")}" alt=""></button>`;
  }
  game.q = q;
  board.querySelector(".pj-ear")?.addEventListener("click", repeat);

  // Les réponses
  const opts = q.letter
    ? shuffle([q.right, ...shuffle(q.pool.filter(v => v !== q.right)).slice(0, 2)])
    : choices(q.right, q.pool);
  const box = $("pj-answers");
  box.innerHTML = "";
  for (const v of opts) {
    const b = document.createElement("button");
    b.className = "pj-choice";
    const shown = q.letter ? letterForm(v, q.script) : v;
    const pips = kind === "compter" || kind === "ajouter" || (kind === "chiffres" && S.pips);
    b.innerHTML = `<span class="pj-num${q.letter ? " pj-letter s-" + q.script : ""}">${shown}</span>${pips ? dotsHtml(v) : ""}`;
    b.addEventListener("click", () => answer(v, b));
    box.appendChild(b);
  }
  speak(...q.say);
}

function repeat() {
  if (!game) return;
  SOUND.tap();
  bump($("pj-repeat"));
  speak(...game.q.say);
}

async function answer(v, btn) {
  if (!game || game.busy) return;
  const q = game.q, p = data(), kind = game.kind;
  if (v !== q.right) {
    game.tries++;
    SOUND.bad();
    btn.classList.add("wrong");
    btn.disabled = true;
    speak(...q.again);
    return;
  }
  game.busy = true;
  p.total++;
  if (game.tries === 0) { p.good++; game.firstTry++; p.streak[kind]++; }
  else p.streak[kind] = Math.max(0, p.streak[kind] - 2);
  let levelUp = false;
  if (p.streak[kind] >= LEVEL_UP && p.level[kind] < STAGES - 1) {
    p.level[kind]++;
    p.streak[kind] = 0;
    levelUp = true;
  }
  save();
  SOUND.good();
  btn.classList.add("right");
  document.querySelectorAll(".pj-choice").forEach(b => { if (b !== btn) b.classList.add("faded"); });
  const board = $("pj-board");
  board.classList.add("happy");
  if (kind === "ajouter") {
    board.querySelector(".pj-eq b")?.replaceWith(Object.assign(document.createElement("b"), { textContent: q.right }));
    board.querySelector(".pj-sum").classList.add("joined");
  }
  if (kind === "chiffres") {
    board.innerHTML = `<div class="pj-big">${q.right}</div><div class="pj-pen small-items">${itemsHtml(q.right, q.t)}</div>`;
  }
  if (kind === "lettres") {
    // la lettre dans l'écriture choisie, et en petit ses autres formes
    const other = q.script === "caps" ? "" : `<small class="pj-letter s-caps">${q.right}</small>`;
    board.innerHTML = `<div class="pj-big pj-letter s-${q.script}">${letterForm(q.right, q.script)}${other}</div>${q.word ? `<img class="pj-word" src="${IMG(q.word[0])}" alt="">` : ""}`;
  }
  const lines = [...q.after];
  if (levelUp) lines.push("Tu as gagné un niveau ! Ça devient un peu plus difficile.");
  await speak(...lines);
  if (!game) return;
  await new Promise(r => setTimeout(r, 500));
  if (!game) return;
  game.index++;
  if (game.index >= QUESTIONS) reward();
  else next();
}

/* ---------- la récompense : un animal arrive et des graines ---------- */
function reward() {
  const p = data();
  renderDots();
  const newcomer = Object.keys(ANIMALS).find(id => !p.animals.includes(id));
  const seeds = 3;
  p.seeds += seeds;
  if (newcomer) p.animals.push(newcomer);
  window.Album?.earn(1); // et une pochette d'autocollants
  save();
  const box = $("pj-reward");
  const a = newcomer ? ANIMALS[newcomer] : null;
  box.innerHTML = `<div class="pj-reward-card">
      ${a ? `<img class="pj-newcomer" src="${IMG(a.img)}" alt="">` : `<img class="pj-newcomer" src="${IMG("party_popper")}" alt="">`}
      <div class="pj-gain"><img src="${IMG("seedling")}" alt="">+${seeds}${window.Album ? `<span class="mini-pack big"></span>+1` : ""}</div>
      <button class="pj-go" aria-label="Retour à la ferme"><img src="${IMG("house_with_garden")}" alt=""></button>
    </div>`;
  box.hidden = false;
  SOUND.win();
  confetti(["star", "sparkles", "cherry_blossom", "tulip"]);
  const art = a && FEMININE.has(newcomer) ? "Une " : "Un ";
  speak("Bravo, tu as fini !",
    a ? `${art}${a.name.toLowerCase()} arrive dans ta ferme !` : "Tous tes animaux sont contents !",
    `Et tu gagnes ${seeds} graines pour planter des fleurs.`,
    window.Album ? "Et une pochette d'autocollants pour ton album !" : "",
    "Touche la maison pour retourner à la ferme.");
  box.querySelector(".pj-go").addEventListener("click", quit);
}

/* ---------- branchements ---------- */
function init() {
  $("petit-field").addEventListener("click", plant);
  document.querySelectorAll("[data-petit-game]").forEach(b => b.addEventListener("click", () => start(b.dataset.petitGame)));
  $("pj-repeat").addEventListener("click", repeat);
  $("pj-home").addEventListener("click", () => { SOUND.tap(); quit(); });
  $("petit-speak").addEventListener("click", () => {
    SOUND.tap();
    const p = data();
    speak("Touche un jeu en bas pour jouer.", p.seeds > 0 ? "Touche l'herbe pour planter une fleur." : "", "Touche un animal pour le caresser.");
  });
  $("petit-who").addEventListener("click", () => { SOUND.tap(); hush(); clearInterval(wanderTimer); window.Village?.home(); });
  $("petit-parents").addEventListener("click", () => { SOUND.tap(); openSettings(); });
  setInterval(() => { if ($("screen-petit").classList.contains("active")) renderHearts(); }, 15000);
  if (new URLSearchParams(location.search).has("petit")) open(); // pour essayer : village/?petit
}
init();

// Changer de section (Paramètres ou création du profil) : on repart au début de la section
function setSection(id) {
  const p = data();
  if (!SECTIONS[id]) return;
  p.section = id;
  for (const k of Object.keys(GAMES)) { p.level[k] = 0; p.streak[k] = 0; }
  save();
}

function setScript(id) { if (SCRIPTS[id]) { data().script = id; save(); } }

return { open, speak, hush, data, setSection, setScript, SECTIONS, SCRIPTS };
})();
