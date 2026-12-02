/* =========================================================
   MON ALBUM D'AUTOCOLLANTS — « Animaux du monde »
   On gagne des pochettes en finissant une partie de calculs
   (grand village) ou un jeu (Petit village). On les ouvre, on
   retourne les autocollants, et on les colle dans l'album.
   Les photos viennent de Wikimedia Commons (licences libres),
   leurs auteurs sont crédités dans album-credits.js.
   Utilise les outils d'app.js : $, state, save, SOUND, confetti…
   ========================================================= */
window.Album = (() => {

// c = commun, r = rare, l = légendaire. Une page par région du monde.
const PAGES = [
  { id: "afrique", name: "Afrique", color: "#E9A23B", list: [
    ["lion", "Lion", "c", "Son rugissement s'entend à 8 kilomètres !"],
    ["zebre", "Zèbre", "c", "Chaque zèbre a des rayures uniques, comme une empreinte."],
    ["girafe", "Girafe", "c", "Sa langue bleue mesure presque 50 centimètres."],
    ["hippopotame", "Hippopotame", "c", "Il passe ses journées dans l'eau pour ne pas avoir trop chaud."],
    ["elephant", "Éléphant d'Afrique", "c", "C'est le plus grand animal qui vit sur la terre ferme."],
    ["suricate", "Suricate", "c", "Un suricate fait le guet pendant que les autres cherchent à manger."],
    ["guepard", "Guépard", "r", "Le plus rapide des animaux : jusqu'à 100 km/h en course."],
    ["gorille", "Gorille", "r", "Il construit chaque soir un nid de feuilles pour dormir."],
    ["rhinoceros", "Rhinocéros", "r", "Sa corne est faite de la même matière que nos ongles."],
    ["okapi", "Okapi", "l", "Il ressemble à un zèbre, mais c'est un cousin de la girafe !"],
  ]},
  { id: "asie", name: "Asie", color: "#E0614F", list: [
    ["tigre", "Tigre", "c", "Le plus grand des félins, et il adore nager."],
    ["orang-outan", "Orang-outan", "c", "Son nom veut dire « homme de la forêt »."],
    ["chameau", "Chameau", "c", "Ses deux bosses gardent de la graisse pour les longs voyages."],
    ["yak", "Yack", "c", "Son épaisse fourrure le protège du froid des montagnes."],
    ["macaque", "Macaque japonais", "c", "L'hiver, il se réchauffe dans des sources d'eau chaude."],
    ["paon", "Paon", "c", "Il fait la roue avec sa queue pour se montrer."],
    ["panda", "Panda géant", "r", "Il mange du bambou presque toute la journée."],
    ["leopard-des-neiges", "Panthère des neiges", "r", "Elle s'enroule dans sa longue queue comme dans une écharpe."],
    ["tarsier", "Tarsier", "r", "Chacun de ses yeux est aussi gros que son cerveau."],
    ["panda-roux", "Panda roux", "l", "Il dort roulé en boule dans les arbres, la queue sur le nez."],
  ]},
  { id: "europe", name: "Europe", color: "#5DBB3A", list: [
    ["renard", "Renard roux", "c", "Il entend une souris gratter sous la neige."],
    ["herisson", "Hérisson", "c", "Il a environ 6 000 piquants sur le dos."],
    ["cerf", "Cerf", "c", "Ses bois tombent chaque hiver et repoussent au printemps."],
    ["sanglier", "Sanglier", "c", "Ses petits, les marcassins, ont un pelage rayé."],
    ["ecureuil", "Écureuil roux", "c", "Il cache des noisettes partout et en oublie beaucoup."],
    ["cigogne", "Cigogne blanche", "c", "Elle revient chaque printemps dans le même nid."],
    ["loup", "Loup", "r", "Les loups vivent en famille, qu'on appelle une meute."],
    ["chouette", "Chouette effraie", "r", "Elle vole sans faire aucun bruit."],
    ["bouquetin", "Bouquetin", "r", "Il grimpe sur des falaises presque à pic."],
    ["lynx", "Lynx", "l", "On le reconnaît aux petites touffes de poils sur ses oreilles."],
  ]},
  { id: "ameriques", name: "Amériques", color: "#4B92CC", list: [
    ["bison", "Bison", "c", "Malgré sa taille, il peut courir aussi vite qu'un cheval."],
    ["raton-laveur", "Raton laveur", "c", "Il trempe sa nourriture dans l'eau avant de la manger."],
    ["lama", "Lama", "c", "Quand il est fâché, il crache !"],
    ["toucan", "Toucan", "c", "Son énorme bec est très léger, presque creux."],
    ["paresseux", "Paresseux", "c", "Il dort jusqu'à 15 heures par jour, la tête en bas."],
    ["ara", "Ara rouge", "c", "Ce perroquet peut vivre plus de 50 ans."],
    ["axolotl", "Axolotl", "r", "Il peut faire repousser une patte perdue."],
    ["pygargue", "Pygargue à tête blanche", "r", "Son nid peut peser autant qu'une voiture."],
    ["fourmilier", "Fourmilier géant", "r", "Il avale des milliers de fourmis par jour avec sa longue langue."],
    ["jaguar", "Jaguar", "l", "Contrairement à la plupart des chats, il adore l'eau."],
  ]},
  { id: "oceanie", name: "Océanie", color: "#C68548", list: [
    ["kangourou", "Kangourou", "c", "Son bébé grandit bien au chaud dans sa poche."],
    ["koala", "Koala", "c", "Il dort près de 20 heures par jour."],
    ["emeu", "Émeu", "c", "Il ne vole pas, mais il court très vite."],
    ["kookaburra", "Kookaburra", "c", "Son cri ressemble à un grand éclat de rire."],
    ["wombat", "Wombat", "c", "Ses crottes ont la forme de petits cubes !"],
    ["cacatoes", "Cacatoès", "c", "Il dresse sa crête quand il est surpris."],
    ["kiwi", "Kiwi", "r", "Cet oiseau ne vole pas et sent la nourriture avec le bout de son bec."],
    ["diable", "Diable de Tasmanie", "r", "Il pousse des cris effrayants la nuit."],
    ["casoar", "Casoar", "r", "Il porte un grand casque sur la tête."],
    ["ornithorynque", "Ornithorynque", "l", "Il a un bec de canard et il pond des œufs !"],
  ]},
  { id: "oceans", name: "Océans et pôles", color: "#2E86AB", list: [
    ["dauphin", "Dauphin", "c", "Chaque dauphin a son propre sifflement, comme un prénom."],
    ["phoque", "Phoque", "c", "Il peut retenir sa respiration pendant 30 minutes."],
    ["manchot", "Manchot empereur", "c", "Le papa garde l'œuf au chaud sur ses pattes."],
    ["tortue-de-mer", "Tortue de mer", "c", "Elle revient pondre sur la plage où elle est née."],
    ["poisson-clown", "Poisson-clown", "c", "Il vit caché dans une anémone qui pique les autres poissons."],
    ["pieuvre", "Pieuvre", "c", "Elle a trois cœurs et huit bras."],
    ["orque", "Orque", "r", "Malgré son surnom de « baleine tueuse », c'est un grand dauphin."],
    ["morse", "Morse", "r", "Il se sert de ses défenses pour sortir de l'eau."],
    ["baleine", "Baleine à bosse", "r", "Elle chante des chansons qui durent des heures."],
    ["ours-polaire", "Ours polaire", "l", "Sous sa fourrure blanche, sa peau est noire."],
  ]},
];
const RARITY = {
  c: { name: "Commun", stars: 1 },
  r: { name: "Rare", stars: 2 },
  l: { name: "Légendaire", stars: 3 },
};
const STICKERS = {};
PAGES.forEach((page, pi) => page.list.forEach(([id, name, rarity, fact], i) => {
  STICKERS[id] = { id, name, rarity, fact, page: pi, num: pi * 10 + i + 1 };
}));
const ALL = Object.values(STICKERS);
const TOTAL = ALL.length;
const PER_PACK = 5;
const PHOTO = id => `img/album/${id}.jpg`;

/* ---------- la sauvegarde ---------- */
function data() {
  if (!state.album) state.album = {};
  const a = state.album;
  a.packs = a.packs ?? 2;        // deux pochettes offertes pour commencer
  a.have = a.have || {};          // id -> nombre d'exemplaires (doubles compris)
  a.fresh = a.fresh || [];        // collés mais pas encore regardés : petite étiquette « Nouveau »
  a.pagesDone = a.pagesDone || [];
  a.opened = a.opened || 0;
  return a;
}
const isPetitMode = () => state.mode === "petit";
const owned = () => Object.keys(data().have).filter(id => STICKERS[id]).length;
const hasPage = pi => PAGES[pi].list.every(([id]) => data().have[id]);

// Une pochette gagnée (fin de partie, cadeau du jour)
function earn(n = 1) {
  data().packs += n;
  save();
  renderButtons();
}

/* ---------- tirage d'une pochette ---------- */
// 4 autocollants plutôt communs, le 5e au moins rare.
// Un coup de pouce : on tombe plus souvent sur ceux qui manquent.
function rollRarity(last) {
  const r = Math.random();
  if (last) return r < 0.2 ? "l" : "r";
  return r < 0.03 ? "l" : r < 0.2 ? "r" : "c";
}
function draw() {
  const a = data();
  const got = [];
  for (let i = 0; i < PER_PACK; i++) {
    const rarity = rollRarity(i === PER_PACK - 1);
    const pool = ALL.filter(s => s.rarity === rarity && !got.includes(s.id));
    const missing = pool.filter(s => !a.have[s.id]);
    const from = missing.length && Math.random() < 0.6 ? missing : pool;
    got.push(pick(from).id);
  }
  return got;
}

/* =========================================================
   L'ALBUM
   ========================================================= */
let pageIndex = 0;
let afterClose = null;

function stickerHtml(s, big = false) {
  return `<div class="stk stk-${s.rarity}${big ? " big" : ""}">
      <div class="stk-photo"><img src="${PHOTO(s.id)}" alt="${s.name}" onerror="this.parentNode.classList.add('nophoto');this.remove()"><span class="stk-ph">${s.name[0]}</span></div>
      <div class="stk-name">${s.name}</div>
      <div class="stk-foot"><span class="stk-num">${s.num}</span><span class="stk-rar">${"★".repeat(RARITY[s.rarity].stars)}</span></div>
    </div>`;
}

function open(onClose = null) {
  afterClose = onClose;
  data();
  const first = PAGES.findIndex((p, i) => !hasPage(i));
  pageIndex = first < 0 ? 0 : first;
  $("screen-album").hidden = false;
  renderAlbum();
}
function close() {
  SOUND.tap();
  $("screen-album").hidden = true;
  $("pack-open").hidden = true;
  const a = data();
  a.fresh = [];
  save();
  renderButtons();
  if (afterClose) { const f = afterClose; afterClose = null; f(); }
}

function renderAlbum() {
  const a = data();
  const page = PAGES[pageIndex];
  $("album-count").textContent = `${owned()} / ${TOTAL}`;
  $("album-bar").style.width = (owned() / TOTAL * 100) + "%";
  const packBtn = $("album-pack");
  packBtn.disabled = a.packs <= 0;
  $("album-pack-n").textContent = a.packs;
  packBtn.classList.toggle("has", a.packs > 0);

  const tabs = $("album-tabs");
  tabs.innerHTML = "";
  PAGES.forEach((p, i) => {
    const b = document.createElement("button");
    b.className = "album-tab" + (i === pageIndex ? " active" : "") + (hasPage(i) ? " done" : "");
    b.style.setProperty("--c", p.color);
    const n = p.list.filter(([id]) => a.have[id]).length;
    b.innerHTML = `<span>${p.name}</span><small>${n}/10</small>`;
    b.addEventListener("click", () => { SOUND.tap(); pageIndex = i; renderAlbum(); });
    tabs.appendChild(b);
  });

  const grid = $("album-grid");
  grid.style.setProperty("--c", page.color);
  grid.innerHTML = "";
  for (const [id] of page.list) {
    const s = STICKERS[id];
    const n = a.have[id] || 0;
    const slot = document.createElement("button");
    slot.className = "album-slot" + (n ? " filled" : "");
    if (n) {
      slot.innerHTML = stickerHtml(s) +
        (n > 1 ? `<b class="stk-dbl">×${n}</b>` : "") +
        (a.fresh.includes(id) ? `<b class="stk-new">Nouveau</b>` : "");
      slot.addEventListener("click", () => zoom(s));
    } else {
      // Emplacement vide : le numéro, et le nom pour les lecteurs
      slot.innerHTML = `<span class="slot-num">${s.num}</span>${isPetitMode() ? "" : `<span class="slot-name">${s.name}</span>`}`;
      slot.addEventListener("click", () => { SOUND.tap(); slot.classList.remove("shake"); void slot.offsetWidth; slot.classList.add("shake"); });
    }
    grid.appendChild(slot);
  }
  $("album-page-done").hidden = !hasPage(pageIndex);
}

function speakName(s) {
  if (window.Petit?.speak) Petit.speak(isPetitMode() ? s.name : `${s.name}. ${s.fact}`);
}

// Un autocollant en grand, avec une anecdote
function zoom(s) {
  SOUND.pop();
  const box = $("album-zoom");
  box.innerHTML = `<div class="zoom-card">${stickerHtml(s, true)}
      <p class="zoom-rar r-${s.rarity}">${RARITY[s.rarity].name}</p>
      ${isPetitMode() ? "" : `<p class="zoom-fact">${s.fact}</p>`}
    </div>`;
  box.hidden = false;
  speakName(s);
  box.onclick = () => { SOUND.tap(); box.hidden = true; window.Petit?.hush?.(); };
}

/* =========================================================
   OUVRIR UNE POCHETTE
   ========================================================= */
let reveal = null;

function packHtml() {
  return `<div class="pack">
      <div class="pack-top"></div>
      <div class="pack-body">
        <img src="${IMG("paw_prints")}" alt="">
        <span class="pack-title">Animaux<br>du monde</span>
        <span class="pack-sub">${PER_PACK} autocollants</span>
      </div>
    </div>`;
}

function openPack() {
  const a = data();
  if (a.packs <= 0 || reveal) return;
  SOUND.tap();
  const ids = draw();
  // L'ordre : les plus rares à la fin, pour le suspense
  const order = { c: 0, r: 1, l: 2 };
  ids.sort((x, y) => order[STICKERS[x].rarity] - order[STICKERS[y].rarity]);
  a.packs--;
  a.opened++;
  // On compte tout de suite : fermer l'appli pendant l'ouverture ne fait rien perdre
  const result = ids.map(id => ({ id, double: !!a.have[id] }));
  for (const id of ids) a.have[id] = (a.have[id] || 0) + 1;
  save();
  reveal = { result, flipped: 0, torn: false };

  const box = $("pack-open");
  box.innerHTML = `<div class="po-stage">
      <div class="po-pack">${packHtml()}</div>
      <p class="po-hint">${isPetitMode() ? "" : "Touche la pochette pour l'ouvrir !"}</p>
      <div class="po-cards"></div>
      <div class="po-end" hidden></div>
    </div>`;
  box.hidden = false;
  if (isPetitMode()) window.Petit?.speak("Touche la pochette pour l'ouvrir !");
  box.querySelector(".po-pack").addEventListener("click", tear, { once: true });
}

function tear() {
  const box = $("pack-open");
  const pack = box.querySelector(".po-pack");
  reveal.torn = true;
  beep([[300, .05], [500, .05], [800, .08]], "sawtooth");
  pack.classList.add("torn");
  box.querySelector(".po-hint").textContent = isPetitMode() ? "" : "Retourne les autocollants !";
  if (isPetitMode()) window.Petit?.speak("Retourne les autocollants !");
  const cards = box.querySelector(".po-cards");
  reveal.result.forEach((r, i) => {
    const s = STICKERS[r.id];
    const el = document.createElement("button");
    el.className = `po-card po-${s.rarity}`;
    el.style.setProperty("--i", i);
    el.innerHTML = `<div class="po-inner">
        <div class="po-back"><img src="${IMG("paw_prints")}" alt=""></div>
        <div class="po-front">${stickerHtml(s)}${r.double ? `<b class="po-dbl">Double</b>` : `<b class="po-newtag">Nouveau !</b>`}</div>
      </div>`;
    el.addEventListener("click", () => flip(el, r), { once: true });
    cards.appendChild(el);
  });
  setTimeout(() => pack.remove(), 700);
}

function flip(el, r) {
  const s = STICKERS[r.id];
  el.classList.add("flipped");
  reveal.flipped++;
  if (s.rarity === "l") { SOUND.win(); confetti(["glowing_star", "sparkles", "star"]); }
  else if (s.rarity === "r") beep([[784, .08], [988, .08], [1319, .25]], "sine");
  else SOUND.pop();
  if (!r.double) speakName({ ...s, fact: "" });
  if (reveal.flipped === reveal.result.length) setTimeout(endReveal, 700);
}

function endReveal() {
  const a = data();
  const doubles = reveal.result.filter(r => r.double).length;
  const fresh = reveal.result.filter(r => !r.double).map(r => r.id);
  a.fresh = [...new Set([...a.fresh, ...fresh])];
  // Les doubles rapportent : une étoile (grand village) ou une graine (Petit village)
  let bonus = "";
  if (doubles) {
    if (isPetitMode()) { window.Petit?.data && (Petit.data().seeds += doubles); bonus = `+${doubles} <img src="${IMG("seedling")}" alt="graines">`; }
    else { state.stars += doubles; bonus = `+${doubles} <img src="${IMG("star")}" alt="étoiles">`; }
  }
  // Une page complète : grosse récompense
  const done = PAGES.map((p, i) => i).filter(i => hasPage(i) && !a.pagesDone.includes(PAGES[i].id));
  let pageMsg = "";
  for (const i of done) {
    a.pagesDone.push(PAGES[i].id);
    if (isPetitMode()) { if (window.Petit?.data) Petit.data().seeds += 5; }
    else state.stars += 10;
    pageMsg += `<p class="po-page">Page « ${PAGES[i].name} » complète !<br>+${isPetitMode() ? `5 <img src="${IMG("seedling")}" alt="graines">` : `10 <img src="${IMG("star")}" alt="étoiles">`}</p>`;
  }
  if (done.length) { pageIndex = done[0]; SOUND.win(); confetti(); }
  else pageIndex = STICKERS[fresh[0] || reveal.result[0].id].page;
  save();

  const end = $("pack-open").querySelector(".po-end");
  end.innerHTML = `${doubles ? `<p class="po-bonus">${doubles} double${doubles > 1 ? "s" : ""} : ${bonus}</p>` : ""}${pageMsg}
    <button class="btn btn-green" id="po-stick">Coller dans l'album</button>`;
  end.hidden = false;
  $("pack-open").querySelector(".po-hint").textContent = "";
  if (isPetitMode()) window.Petit?.speak(done.length ? "Bravo, tu as rempli une page entière !" : "Touche le bouton vert pour coller tes autocollants.");
  $("po-stick").addEventListener("click", () => {
    SOUND.build();
    reveal = null;
    $("pack-open").hidden = true;
    if ($("screen-album").hidden) open(afterClose); else renderAlbum();
  });
}

/* =========================================================
   BOUTONS D'ACCÈS (village et Petit village)
   ========================================================= */
function renderButtons() {
  const n = data().packs;
  for (const id of ["btn-album", "petit-album"]) {
    const b = $(id);
    if (!b) continue;
    const badge = b.querySelector(".badge");
    badge.textContent = n;
    badge.hidden = n <= 0;
    b.classList.toggle("has", n > 0);
  }
}

// Petite ligne pour les écrans de fin de partie
const wonHtml = n => `<p class="won-pack"><span class="mini-pack"></span>+${n} pochette${n > 1 ? "s" : ""} d'autocollants</p>`;

function init() {
  $("album-close").addEventListener("click", close);
  $("album-pack").addEventListener("click", openPack);
  $("btn-album")?.addEventListener("click", () => { SOUND.tap(); cancelEditing(); renderPlacing(); open(); });
  $("petit-album")?.addEventListener("click", () => { SOUND.tap(); window.Petit?.hush?.(); open(); });
  $("album-credits").addEventListener("click", () => {
    SOUND.tap();
    const box = $("album-zoom");
    const list = window.ALBUM_CREDITS || {};
    box.innerHTML = `<div class="zoom-card credits"><h3>Crédits des photos</h3>
      <p>Photos de Wikimedia Commons, sous licence libre.</p>
      <ul>${ALL.filter(s => list[s.id]).map(s => `<li><b>${s.name}</b> : ${list[s.id]}</li>`).join("")}</ul></div>`;
    box.hidden = false;
    box.onclick = e => { if (!e.target.closest("a")) box.hidden = true; };
  });
  renderButtons();
  if (new URLSearchParams(location.search).has("album")) open(); // pour essayer : village/?album
}
init();

return { open, earn, data, renderButtons, wonHtml, STICKERS, PAGES, TOTAL };
})();
