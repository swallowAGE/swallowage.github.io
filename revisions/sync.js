// Connexion facultative, en haut de l'accueil : synchro de la progression du quiz avec Firebase (même projet que l'outil assmat, plan gratuit).
// Connexion avec Google. Seuls les deux comptes autorisés dans les règles Firestore peuvent lire et écrire leur progression.
// Sans connexion, le quiz marche comme avant, avec la progression gardée dans ce navigateur.
// Données : un document par compte, quizChloe/{uid} (nom d'origine gardé pour ne pas perdre la progression) = { data: progression en JSON, updated }.

const V = "13.4.0";
const FB = "https://www.gstatic.com/firebasejs/" + V + "/";

// Valeurs publiques de l'application Web Firebase (ce ne sont pas des secrets).
const CONFIG = {
  apiKey: "AIzaSyD5cUm8T6u189CrzucPgXO3G47DuBBn80A",
  authDomain: "hirundage-assmat.firebaseapp.com",
  projectId: "hirundage-assmat",
  storageBucket: "hirundage-assmat.firebasestorage.app",
  messagingSenderId: "690210600850",
  appId: "1:690210600850:web:ab749faa838440c290b34b"
};

const ERRORS = {
  "auth/too-many-requests": "Trop d'essais. Patiente quelques minutes avant de réessayer.",
  "auth/network-request-failed": "Pas de connexion à Internet pour l'instant.",
  "auth/user-disabled": "Ce compte est désactivé.",
  "auth/unauthorized-domain": "Ce site n'est pas encore autorisé dans Firebase.",
  "auth/popup-blocked": "La fenêtre Google a été bloquée. Autorise les fenêtres pop-up pour ce site, puis réessaie.",
  "auth/admin-restricted-operation": "Ce compte Google n'a pas accès au quiz.",
  "auth/account-exists-with-different-credential": "Ce compte existe déjà avec une autre méthode de connexion.",
  "auth/operation-not-allowed": "La connexion Google n'est pas encore activée sur le site."
};
const GOOGLE_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="#4285F4" d="M22.6 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h5.9a5 5 0 0 1-2.2 3.3v2.7h3.6c2.1-1.9 3.3-4.8 3.3-8.1z"/><path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.7c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.8A11 11 0 0 0 12 23z"/><path fill="#FBBC05" d="M5.8 14.2a6.6 6.6 0 0 1 0-4.3V7.1H2.1a11 11 0 0 0 0 9.9z"/><path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2A11 11 0 0 0 2.1 7.1l3.7 2.8C6.7 7.3 9.1 5.4 12 5.4z"/></svg>';
const say = (e) => ERRORS[e && e.code] || "Ça n'a pas marché. Réessaie dans un instant.";
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
// Prénom affiché dans « Bonjour … » : nom du compte s'il existe, sinon le début de l'adresse e-mail.
const ACCENTS = { chloe: "Chloé" };
function firstName(u) {
  const raw = (u.displayName || "").trim().split(/\s+/)[0] || (u.email || "").split("@")[0].split(/[._\-+0-9]/).find(Boolean) || "";
  if (raw.length < 2) return "";
  return ACCENTS[raw.toLowerCase()] || raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
}
const hour = (t) => new Date(t).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

export function mount(app) {
  const box = document.getElementById("sync-box");
  if (!box || !app) return;
  box.hidden = false;

  let fb = null;          // { A, F, auth, db } une fois Firebase chargé
  let user = null;
  let last = 0, error = "", busy = false, again = false, timer = null;
  let note = "";

  const hi = document.getElementById("hello");
  const hello = (u) => { if (!hi) return; const n = u && firstName(u); hi.textContent = n ? "Bonjour " + n : "Bonjour"; };

  async function boot() {
    if (fb) return fb;
    const [{ initializeApp }, A, F] = await Promise.all([
      import(FB + "firebase-app.js"), import(FB + "firebase-auth.js"), import(FB + "firebase-firestore.js")
    ]);
    const fapp = initializeApp(CONFIG, "quiz-chloe");
    fb = { A, F, auth: A.getAuth(fapp), db: F.getFirestore(fapp) };
    fb.A.onAuthStateChanged(fb.auth, (u) => {
      user = u;
      hello(u);
      draw();
      if (u) sync();
    });
    return fb;
  }

  // ---------- Affichage ----------
  function draw() {
    if (user) {
      const st = error ? '<span class="err">' + esc(error) + "</span>"
        : busy ? "Synchronisation…"
        : last ? "Progression à jour · " + hour(last) : "Connexion établie";
      box.innerHTML =
        '<div class="bar-row"><div class="state"><span class="dot-ok' + (error ? " off" : "") + '"></span><span>' +
        '<span class="who">' + esc(user.email || "") + "</span> · " + st + "</span></div>" +
        '<button class="btn soft glass" type="button" data-act="out">Se déconnecter</button></div>';
      return;
    }
    box.innerHTML =
      '<div class="bar-row"><p>' + (note ? esc(note) : "Connecte-toi pour retrouver ta progression sur ton téléphone et sur ton ordinateur.") + "</p>" +
      '<button class="btn soft glass google" type="button" data-act="google">' + GOOGLE_ICON + "Se connecter avec Google</button></div>" +
      (error ? '<p class="err" role="alert">' + esc(error) + "</p>" : "");
  }

  box.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-act]");
    if (!b) return;
    const act = b.getAttribute("data-act");
    error = ""; note = "";
    if (act === "google") return google();
    if (act === "out") {
      clearTimeout(timer); timer = null;
      try { await fb.A.signOut(fb.auth); note = "Déconnectée. Ta progression reste sur cet appareil."; }
      catch (err) { error = say(err); }
      draw();
    }
  });

  // Firebase est préchargé à l'ouverture : sur iPhone, la fenêtre Google doit s'ouvrir dès le clic.
  async function google() {
    try {
      if (!fb) await boot();
      await fb.A.signInWithPopup(fb.auth, new fb.A.GoogleAuthProvider());
    } catch (err) {
      const c = err && err.code;
      if (c === "auth/popup-closed-by-user" || c === "auth/cancelled-popup-request") return;
      error = say(err); draw();
    }
  }

  // ---------- Synchro ----------
  // Lit la version du compte, la fusionne avec celle de l'appareil, et renvoie le résultat s'il a changé.
  async function sync() {
    if (!user) return;
    if (busy) { again = true; return; }
    busy = true; draw();
    try {
      const ref = fb.F.doc(fb.db, "quizChloe", user.uid);
      const snap = await fb.F.getDoc(ref);
      const remote = snap.exists() && snap.data().data ? JSON.parse(snap.data().data) : {};
      const merged = app.merge(app.data(), remote);
      const json = JSON.stringify(merged);
      if (json !== JSON.stringify(app.data())) app.replace(merged);
      if (!snap.exists() || json !== JSON.stringify(app.merge(remote, {}))) {
        await fb.F.setDoc(ref, { data: json, updated: Date.now() });
      }
      last = Date.now(); error = "";
    } catch (err) {
      error = err && err.code === "permission-denied" ? "Ce compte n'a pas accès à la synchro." : "Synchro impossible pour l'instant. Ta progression reste sur cet appareil.";
    }
    busy = false; draw();
    if (again) { again = false; sync(); }
  }

  // Appelée par le quiz après chaque réponse : on regroupe les envois.
  window.quizSyncPush = () => {
    if (!user) return;
    clearTimeout(timer);
    timer = setTimeout(() => { timer = null; sync(); }, 2000);
  };
  // En revenant sur la page (autre appareil utilisé entre-temps), on récupère les nouveautés.
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && user) sync(); });
  window.addEventListener("pagehide", () => { if (timer) { clearTimeout(timer); sync(); } });

  draw();
  boot().catch(() => { /* hors ligne : le quiz marche sans compte */ });
}
