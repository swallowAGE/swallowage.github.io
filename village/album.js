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

// c = commun, r = rare, l = légendaire. Une page par région du monde, 20 animaux par page.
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
    ["autruche", "Autruche", "c", "Le plus grand oiseau du monde : son œuf pèse autant que 24 œufs de poule."],
    ["crocodile", "Crocodile du Nil", "c", "Il peut rester une heure sous l'eau sans respirer."],
    ["flamant-rose", "Flamant rose", "c", "Il est rose parce qu'il mange de petites crevettes roses."],
    ["babouin", "Babouin", "c", "Les babouins vivent en grandes troupes de plus de 50."],
    ["gnou", "Gnou", "c", "Chaque année, plus d'un million de gnous traversent la savane ensemble."],
    ["phacochere", "Phacochère", "c", "Il s'agenouille sur ses pattes avant pour brouter l'herbe."],
    ["hyene", "Hyène tachetée", "r", "Son cri ressemble à un fou rire."],
    ["lemurien", "Maki catta", "r", "Ce lémurien de Madagascar prend des bains de soleil, bras écartés."],
    ["chimpanze", "Chimpanzé", "r", "Il utilise des bâtons pour attraper des termites."],
    ["pangolin", "Pangolin", "l", "Couvert d'écailles, il se roule en boule comme un artichaut."],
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
    ["elephant-asie", "Éléphant d'Asie", "c", "Ses oreilles sont plus petites que celles de son cousin d'Afrique."],
    ["buffle", "Buffle d'eau", "c", "Il adore se rouler dans la boue pour se rafraîchir."],
    ["gibbon", "Gibbon", "c", "Il se balance de branche en branche plus vite qu'on ne court."],
    ["grue", "Grue du Japon", "c", "Les couples dansent ensemble en sautant et en battant des ailes."],
    ["cobra", "Cobra royal", "c", "Quand il a peur, il se dresse et déploie son capuchon."],
    ["faisan", "Faisan doré", "c", "Ses plumes brillent de rouge, de jaune et d'orange."],
    ["loris", "Loris lent", "r", "Il se déplace tout doucement la nuit, avec ses grands yeux ronds."],
    ["tapir", "Tapir malais", "r", "Son petit a un pelage rayé et tacheté, comme une pastèque !"],
    ["binturong", "Binturong", "r", "On dit qu'il sent le pop-corn !"],
    ["komodo", "Dragon de Komodo", "l", "C'est le plus grand lézard du monde : 3 mètres de long."],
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
    ["blaireau", "Blaireau", "c", "Il creuse des terriers avec plein de chambres et de couloirs."],
    ["lapin", "Lapin de garenne", "c", "Il tape le sol avec ses pattes arrière pour prévenir d'un danger."],
    ["chamois", "Chamois", "c", "Il saute de rocher en rocher dans la montagne."],
    ["marmotte", "Marmotte", "c", "Elle dort tout l'hiver, jusqu'à six mois d'affilée."],
    ["martin-pecheur", "Martin-pêcheur", "c", "Il plonge comme une flèche pour attraper un poisson."],
    ["rainette", "Rainette verte", "c", "Ses doigts collants lui permettent de grimper aux feuilles."],
    ["loutre", "Loutre d'Europe", "r", "Elle joue souvent à glisser sur la berge."],
    ["aigle", "Aigle royal", "r", "Il voit un lapin à plus de 2 kilomètres."],
    ["castor", "Castor", "r", "Il construit des barrages avec des branches qu'il coupe avec ses dents."],
    ["ours-brun", "Ours brun", "l", "Il peut sentir de la nourriture à plusieurs kilomètres."],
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
    ["alligator", "Alligator", "c", "Il a environ 80 dents qui repoussent quand elles tombent."],
    ["colibri", "Colibri", "c", "Le plus petit oiseau du monde : ses ailes battent 50 fois par seconde."],
    ["mouffette", "Mouffette", "c", "Quand elle a peur, elle lance un jet qui sent très mauvais."],
    ["capybara", "Capybara", "c", "Le plus gros rongeur du monde, et il nage très bien."],
    ["tatou", "Tatou", "c", "Sa carapace est faite de plaques, comme une armure."],
    ["pelican", "Pélican brun", "c", "Il pêche avec la grande poche sous son bec."],
    ["puma", "Puma", "r", "Il saute plus haut qu'une maison d'un étage."],
    ["loup-a-criniere", "Loup à crinière", "r", "Il a de très longues pattes, comme s'il marchait sur des échasses."],
    ["dendrobate", "Grenouille dendrobate", "r", "Ses couleurs vives préviennent : « Ne me mange pas ! »"],
    ["condor", "Condor des Andes", "l", "Ses ailes ouvertes mesurent plus de 3 mètres."],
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
    ["dingo", "Dingo", "c", "Ce chien sauvage d'Australie ne sait pas aboyer, il hurle."],
    ["wallaby", "Wallaby", "c", "C'est un petit cousin du kangourou."],
    ["loriquet", "Loriquet arc-en-ciel", "c", "Ce perroquet a toutes les couleurs de l'arc-en-ciel."],
    ["dragon-barbu", "Dragon barbu", "c", "Il gonfle sa « barbe » épineuse pour impressionner."],
    ["phalanger", "Phalanger-renard", "c", "Il vit la nuit et dort le jour dans un trou d'arbre."],
    ["roussette", "Roussette", "c", "Cette grande chauve-souris mange des fruits."],
    ["echidne", "Échidné", "r", "Comme l'ornithorynque, il pond des œufs !"],
    ["kea", "Kéa", "r", "Ce perroquet des montagnes est très curieux et très malin."],
    ["oiseau-lyre", "Oiseau-lyre", "r", "Il imite tous les sons qu'il entend, même un appareil photo !"],
    ["quokka", "Quokka", "l", "On l'appelle l'animal le plus souriant du monde."],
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
    ["meduse", "Méduse", "c", "Elle n'a ni cerveau ni cœur, et elle existe depuis plus longtemps que les dinosaures."],
    ["etoile-de-mer", "Étoile de mer", "c", "Si elle perd un bras, il repousse."],
    ["crabe", "Crabe", "c", "Il marche de côté sur ses huit pattes."],
    ["otarie", "Otarie", "c", "Contrairement au phoque, elle a de petites oreilles et marche sur ses nageoires."],
    ["macareux", "Macareux moine", "c", "On l'appelle le perroquet de mer à cause de son bec coloré."],
    ["beluga", "Béluga", "r", "Cette baleine blanche siffle et chante, on l'appelle le canari des mers."],
    ["hippocampe", "Hippocampe", "r", "Chez lui, c'est le papa qui porte les bébés."],
    ["raie-manta", "Raie manta", "r", "Elle « vole » sous l'eau avec ses grandes nageoires."],
    ["requin-baleine", "Requin-baleine", "r", "Le plus gros poisson du monde, mais il ne mange que du plancton."],
    ["narval", "Narval", "l", "Sa longue corne torsadée est en fait une dent !"],
  ]},
];
const RARITY = {
  c: { name: "Commun", stars: 1 },
  r: { name: "Rare", stars: 2 },
  l: { name: "Légendaire", stars: 3 },
};
const STICKERS = {};
PAGES.forEach((page, pi) => page.list.forEach(([id, name, rarity, fact], i) => {
  STICKERS[id] = { id, name, rarity, fact, page: pi, num: pi * 20 + i + 1 };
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
  a.pending = a.pending || [];    // sortis d'une pochette, pas encore collés : [{ id, double }]
  a.fresh = a.fresh || [];        // collés mais pas encore regardés : petite étiquette « Nouveau »
  a.pagesDone = a.pagesDone || [];
  a.opened = a.opened || 0;
  return a;
}
const isPetitMode = () => state.mode === "petit";
// Un autocollant sorti mais pas encore collé n'apparaît pas encore dans l'album
const waiting = id => data().pending.some(p => p.id === id && !p.double);
const isStuck = id => !!data().have[id] && !waiting(id);
const owned = () => ALL.filter(s => isStuck(s.id)).length;
const hasPage = pi => PAGES[pi].list.every(([id]) => isStuck(id));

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
  if (data().pending.length) setTimeout(stickNext, 350); // il reste des autocollants à coller
}
function close() {
  SOUND.tap();
  $("screen-album").hidden = true;
  $("pack-open").hidden = true;
  $("album-stick").hidden = true;
  sticking = false;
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
  packBtn.hidden = sticking;
  packBtn.disabled = a.packs <= 0;
  $("album-pack-n").textContent = a.packs;
  packBtn.classList.toggle("has", a.packs > 0);

  const tabs = $("album-tabs");
  tabs.innerHTML = "";
  PAGES.forEach((p, i) => {
    const b = document.createElement("button");
    b.className = "album-tab" + (i === pageIndex ? " active" : "") + (hasPage(i) ? " done" : "");
    b.style.setProperty("--c", p.color);
    const n = p.list.filter(([id]) => isStuck(id)).length;
    b.innerHTML = `<span>${p.name}</span><small>${n}/${p.list.length}</small>`;
    b.addEventListener("click", () => { if (sticking) return; SOUND.tap(); pageIndex = i; renderAlbum(); });
    tabs.appendChild(b);
  });
  tabs.querySelector(".active")?.scrollIntoView({ block: "nearest", inline: "nearest" });

  const grid = $("album-grid");
  grid.style.setProperty("--c", page.color);
  grid.innerHTML = "";
  for (const [id] of page.list) {
    const s = STICKERS[id];
    const n = isStuck(id) ? a.have[id] - a.pending.filter(p => p.id === id).length : 0;
    const slot = document.createElement("button");
    slot.className = "album-slot" + (n ? " filled" : "");
    slot.dataset.id = id;
    if (n) {
      slot.innerHTML = stickerHtml(s) +
        (n > 1 ? `<b class="stk-dbl">×${n}</b>` : "") +
        (a.fresh.includes(id) ? `<b class="stk-new">Nouveau</b>` : "");
      slot.addEventListener("click", () => { if (!sticking) zoom(s); });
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
   COLLER LES AUTOCOLLANTS, UN PAR UN
   Chaque appui colle l'autocollant suivant à sa place.
   ========================================================= */
let sticking = false;

function stickNext() {
  const a = data();
  const box = $("album-stick");
  if (!a.pending.length) {
    sticking = false;
    box.hidden = true;
    renderAlbum();
    return;
  }
  sticking = true;
  const item = a.pending[0];
  const s = STICKERS[item.id];
  pageIndex = s.page;
  renderAlbum();
  const left = a.pending.length;
  const hint = item.double
    ? (isPetitMode() ? "" : `Double ! Touche-le pour gagner 1 étoile`)
    : (isPetitMode() ? "" : "Touche l'autocollant pour le coller");
  box.innerHTML = `<div class="stick-card${item.double ? " double" : ""}">${stickerHtml(s)}</div>
    <p class="stick-hint">${hint}</p>
    <p class="stick-left">${left > 1 ? `Encore ${left - 1} après celui-ci` : "Le dernier !"}</p>`;
  box.hidden = false;
  if (isPetitMode()) window.Petit?.speak(item.double ? `${s.name}. Tu l'as déjà !` : `${s.name} ! Touche-le pour le coller.`);
  const card = box.querySelector(".stick-card");
  card.addEventListener("click", () => stickOne(card, item), { once: true });
}

function stickOne(card, item) {
  const a = data();
  const s = STICKERS[item.id];
  const slot = $("album-grid").querySelector(`.album-slot[data-id="${item.id}"]`);
  slot.scrollIntoView({ block: "nearest" });
  const from = card.getBoundingClientRect(), to = slot.getBoundingClientRect();
  // L'autocollant vole jusqu'à sa place et rétrécit à sa taille
  card.style.animation = "none";
  card.style.transition = "transform .55s cubic-bezier(.5, -0.2, .4, 1.2)";
  card.style.transformOrigin = "top left";
  card.style.transform = `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(${to.width / from.width}, ${to.height / from.height})`;
  box().querySelector(".stick-hint").textContent = "";
  SOUND.tap();
  setTimeout(() => {
    a.pending.shift();
    if (!item.double) a.fresh = [...new Set([...a.fresh, item.id])];
    // Un double rapporte une étoile (grand village) ou une graine (Petit village)
    let gain = "";
    if (item.double) {
      if (isPetitMode()) { if (window.Petit?.data) Petit.data().seeds += 1; gain = IMG("seedling"); }
      else { state.stars += 1; gain = IMG("star"); }
    }
    // Une page complète : grosse récompense
    const pi = s.page, page = PAGES[pi];
    const key = `${page.id}-${page.list.length}`;
    const pageNow = !item.double && hasPage(pi) && !a.pagesDone.includes(key);
    if (pageNow) {
      a.pagesDone.push(key);
      if (isPetitMode()) { if (window.Petit?.data) Petit.data().seeds += 5; }
      else state.stars += 10;
    }
    save();
    renderAlbum();
    const el = $("album-grid").querySelector(`.album-slot[data-id="${item.id}"]`);
    el.classList.add("just-stuck");
    beep([[440, .05], [660, .12]], "sine");
    if (gain) popGain(el, gain, 1);
    if (pageNow) {
      SOUND.win();
      confetti();
      showPageDone(page);
    } else {
      setTimeout(stickNext, 450);
    }
  }, 560);
}
const box = () => $("album-stick");

function popGain(el, img, n) {
  const r = el.getBoundingClientRect();
  const g = document.createElement("div");
  g.className = "stick-gain";
  g.innerHTML = `+${n}<img src="${img}" alt="">`;
  g.style.left = (r.left + r.width / 2) + "px";
  g.style.top = (r.top + r.height / 3) + "px";
  document.body.appendChild(g);
  setTimeout(() => g.remove(), 1400);
}

function showPageDone(page) {
  const reward = isPetitMode() ? `+5 <img src="${IMG("seedling")}" alt="graines">` : `+10 <img src="${IMG("star")}" alt="étoiles">`;
  box().innerHTML = `<div class="stick-page"><p>Page « ${page.name} » complète !</p><p class="stick-page-gain">${reward}</p>
    <button class="btn btn-green">Super !</button></div>`;
  box().hidden = false;
  if (isPetitMode()) window.Petit?.speak("Bravo, tu as rempli une page entière !");
  box().querySelector(".btn").addEventListener("click", () => { SOUND.tap(); stickNext(); }, { once: true });
}

/* =========================================================
   OUVRIR UNE POCHETTE : on trace un trait en haut pour la déchirer
   ========================================================= */
let reveal = null;
const TEAR = 17; // hauteur de la ligne de découpe, en % de la pochette

// Bords dentelés (soudure de la pochette) et ligne de déchirure, en clip-path
function zigzag(y, from, to, teeth, depth, down) {
  const pts = [];
  for (let i = 0; i <= teeth * 2; i++) {
    const x = from + (to - from) * i / (teeth * 2);
    pts.push(`${x}% ${i % 2 ? y + (down ? depth : -depth) : y}%`);
  }
  return pts;
}
const CAP_CLIP = `polygon(${[...zigzag(1.6, 0, 100, 14, 1.6, false), ...zigzag(TEAR, 100, 0, 22, 0.9, true)].join(",")})`;
const BODY_CLIP = `polygon(${[...zigzag(TEAR, 0, 100, 22, 0.9, true), ...zigzag(98.4, 100, 0, 14, 1.6, true)].join(",")})`;

function packFace(page, hero) {
  return `<div class="pk-face" style="--c:${page.color}">
      <div class="pk-crimp top"></div>
      <div class="pk-brand"><span>Mon album</span><b>Animaux<br>du monde</b></div>
      <div class="pk-hero"><img src="${PHOTO(hero)}" alt="" onerror="this.remove()"></div>
      <div class="pk-ribbon">${PER_PACK} autocollants</div>
      <div class="pk-crimp bottom"></div>
    </div>`;
}

function packHtml() {
  // Sur la pochette : un animal vedette, et la couleur de sa page
  const hero = pick(["lion", "panda", "tigre", "renard", "koala", "ours-polaire", "girafe", "panda-roux", "guepard", "dauphin", "jaguar", "orque"]);
  const page = PAGES[STICKERS[hero].page];
  const face = packFace(page, hero);
  return `<div class="pack">
      <div class="pk-part pk-body" style="clip-path:${BODY_CLIP}">${face}</div>
      <div class="pk-part pk-cap" style="clip-path:${CAP_CLIP}">${face}</div>
      <svg class="pk-cut" viewBox="0 0 100 10" preserveAspectRatio="none" style="top:calc(${TEAR}% - 5px)">
        <line class="pk-guide" x1="3" y1="5" x2="97" y2="5"/>
        <line class="pk-trace" x1="0" y1="5" x2="0" y2="5"/>
      </svg>
      <div class="pk-finger" style="top:${TEAR}%"></div>
    </div>`;
}

function openPack() {
  const a = data();
  if (a.packs <= 0 || reveal || sticking) return;
  SOUND.tap();
  const ids = draw();
  // L'ordre : les plus rares à la fin, pour le suspense
  const order = { c: 0, r: 1, l: 2 };
  ids.sort((x, y) => order[STICKERS[x].rarity] - order[STICKERS[y].rarity]);
  a.packs--;
  a.opened++;
  // On compte tout de suite : fermer l'appli pendant l'ouverture ne fait rien perdre
  const result = [];
  for (const id of ids) {
    result.push({ id, double: !!a.have[id] });
    a.have[id] = (a.have[id] || 0) + 1;
  }
  a.pending.push(...result);
  save();
  renderButtons();
  reveal = { result, flipped: 0 };

  const box = $("pack-open");
  box.innerHTML = `<div class="po-stage">
      <div class="po-pack">${packHtml()}</div>
      <p class="po-hint">${isPetitMode() ? "" : "Trace un trait en haut pour ouvrir la pochette !"}</p>
      <div class="po-cards"></div>
      <div class="po-end" hidden></div>
    </div>`;
  box.hidden = false;
  if (isPetitMode()) window.Petit?.speak("Glisse ton doigt en haut de la pochette pour l'ouvrir !");
  cutGesture(box.querySelector(".pack"));
}

// Le doigt glisse le long de la ligne : le trait suit, et la pochette s'ouvre aux trois quarts
function cutGesture(pack) {
  const trace = pack.querySelector(".pk-trace");
  let drag = null, done = false, lastTick = 0;
  const rel = e => {
    const r = pack.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * 100, y: (e.clientY - r.top) / r.height * 100 };
  };
  pack.addEventListener("pointerdown", e => {
    if (done) return;
    const p = rel(e);
    if (p.y > TEAR + 22) { nudge(pack); return; } // trop bas : on montre où couper
    drag = { min: p.x, max: p.x };
    pack.setPointerCapture?.(e.pointerId);
    pack.classList.add("cutting");
  });
  pack.addEventListener("pointermove", e => {
    if (!drag || done) return;
    const p = rel(e);
    const x = Math.max(0, Math.min(100, p.x));
    drag.min = Math.min(drag.min, x);
    drag.max = Math.max(drag.max, x);
    trace.setAttribute("x1", drag.min);
    trace.setAttribute("x2", drag.max);
    const now = performance.now();
    if (now - lastTick > 60) { lastTick = now; beep([[900 + drag.max * 4, .03]], "square"); }
    if (drag.max - drag.min >= 72) { done = true; tear(pack); }
  });
  const end = () => {
    if (!drag || done) return;
    drag = null;
    pack.classList.remove("cutting");
    trace.setAttribute("x1", 0); trace.setAttribute("x2", 0); // trop court : on recommence
  };
  pack.addEventListener("pointerup", end);
  pack.addEventListener("pointercancel", end);
}
function nudge(pack) {
  SOUND.tap();
  pack.classList.remove("nudge"); void pack.offsetWidth; pack.classList.add("nudge");
}

function tear(pack) {
  const box = $("pack-open");
  pack.querySelector(".pk-trace").setAttribute("x1", 0);
  pack.querySelector(".pk-trace").setAttribute("x2", 100);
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
  setTimeout(() => box.querySelector(".po-pack")?.remove(), 900);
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
  const fresh = reveal.result.filter(r => !r.double).length;
  const doubles = reveal.result.length - fresh;
  const end = $("pack-open").querySelector(".po-end");
  end.innerHTML = `<p class="po-bonus">${fresh} nouveau${fresh > 1 ? "x" : ""}${doubles ? `, ${doubles} double${doubles > 1 ? "s" : ""}` : ""}</p>
    <button class="btn btn-green" id="po-stick">Coller dans l'album</button>`;
  end.hidden = false;
  $("pack-open").querySelector(".po-hint").textContent = "";
  if (isPetitMode()) window.Petit?.speak("Touche le bouton vert pour coller tes autocollants.");
  $("po-stick").addEventListener("click", () => {
    SOUND.tap();
    reveal = null;
    $("pack-open").hidden = true;
    if ($("screen-album").hidden) open(afterClose); else stickNext();
  });
}

/* =========================================================
   BOUTONS D'ACCÈS (village et Petit village)
   ========================================================= */
function renderButtons() {
  const a = data();
  const n = a.packs + (a.pending.length ? 1 : 0);
  for (const id of ["btn-album", "petit-album"]) {
    const b = $(id);
    if (!b) continue;
    const badge = b.querySelector(".badge");
    badge.textContent = a.packs || "!";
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
