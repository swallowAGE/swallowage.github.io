// Synchro facultative de la progression du quiz avec Firebase (même projet que l'outil assmat, plan gratuit).
// Connexion par e-mail et mot de passe : les comptes sont créés à la main dans la console Firebase.
// Sans connexion, le quiz marche comme avant, avec la progression gardée dans ce navigateur.
// Données : un document par compte, quizChloe/{uid} = { data: progression en JSON, updated }.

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
const FLAG = "quiz-chloe-sync"; // posé après une connexion : Firebase ne se charge que si on s'en sert

const ERRORS = {
  "auth/invalid-credential": "E-mail ou mot de passe incorrect.",
  "auth/invalid-login-credentials": "E-mail ou mot de passe incorrect.",
  "auth/wrong-password": "E-mail ou mot de passe incorrect.",
  "auth/user-not-found": "E-mail ou mot de passe incorrect.",
  "auth/invalid-email": "Cette adresse e-mail n'est pas valide.",
  "auth/missing-password": "Saisis ton mot de passe.",
  "auth/too-many-requests": "Trop d'essais. Patiente quelques minutes avant de réessayer.",
  "auth/network-request-failed": "Pas de connexion à Internet pour l'instant.",
  "auth/user-disabled": "Ce compte est désactivé.",
  "auth/operation-not-allowed": "La connexion par e-mail n'est pas encore activée sur le site."
};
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
  const title = document.getElementById("sync-title");
  if (!box || !app) return;
  box.hidden = false; title.hidden = false;

  let fb = null;          // { A, F, auth, db } une fois Firebase chargé
  let user = null;
  let last = 0, error = "", busy = false, again = false, timer = null;
  let view = ""; // "in" (connectée), "form", "reset" ou "" (accueil du panneau)

  const hi = document.getElementById("hello");
  const hiDefault = hi ? hi.textContent : "";
  const hello = (u) => { if (!hi) return; const n = u && firstName(u); hi.textContent = u ? (n ? "Bonjour " + n : "Bonjour") : hiDefault; };
  const flag = (on) => { try { on ? localStorage.setItem(FLAG, "1") : localStorage.removeItem(FLAG); } catch (e) { /* rien */ } };
  const flagged = () => { try { return localStorage.getItem(FLAG) === "1"; } catch (e) { return false; } };

  async function boot() {
    if (fb) return fb;
    const [{ initializeApp }, A, F] = await Promise.all([
      import(FB + "firebase-app.js"), import(FB + "firebase-auth.js"), import(FB + "firebase-firestore.js")
    ]);
    const fapp = initializeApp(CONFIG, "quiz-chloe");
    fb = { A, F, auth: A.getAuth(fapp), db: F.getFirestore(fapp) };
    fb.A.onAuthStateChanged(fb.auth, (u) => {
      const was = user;
      user = u;
      hello(u);
      if (u) { flag(true); sync(); } else flag(false);
      // Le premier appel (personne de connecté) ne doit pas effacer un formulaire en cours de saisie
      if (u || was || view === "in" || view === "") draw();
    });
    return fb;
  }

  // ---------- Affichage ----------
  function draw(mode) {
    view = user ? "in" : (mode || "");
    if (user) {
      const st = error ? '<span class="err">' + esc(error) + "</span>"
        : busy ? "Synchronisation…"
        : last ? "Progression à jour · " + hour(last) : "Connexion établie";
      box.innerHTML =
        '<p>Connectée : <span class="who">' + esc(user.email || "") + "</span></p>" +
        '<div class="state"><span class="dot-ok' + (error ? " off" : "") + '"></span><span>' + st + "</span></div>" +
        '<p>Tes erreurs, tes points faibles et tes cas pratiques te suivent sur ton téléphone et ton ordinateur.</p>' +
        '<button class="btn soft glass" type="button" data-act="out">Se déconnecter</button>';
      return;
    }
    if (mode === "form" || mode === "reset") {
      const reset = mode === "reset";
      box.innerHTML =
        '<form novalidate>' +
        '<p>' + (reset ? "Saisis ton e-mail : tu recevras un lien pour choisir un nouveau mot de passe." : "Connecte-toi avec l'e-mail et le mot de passe que Claire t'a donnés.") + "</p>" +
        '<input type="email" name="email" autocomplete="username" inputmode="email" placeholder="E-mail" aria-label="E-mail" required>' +
        (reset ? "" : '<input type="password" name="password" autocomplete="current-password" placeholder="Mot de passe" aria-label="Mot de passe" required>') +
        (error ? '<p class="err" role="alert">' + esc(error) + "</p>" : "") +
        '<div class="row-btns"><button class="btn soft glass" type="button" data-act="cancel">Annuler</button>' +
        '<button class="btn primary" type="submit">' + (reset ? "Envoyer le lien" : "Se connecter") + "</button></div>" +
        (reset ? "" : '<button class="linkish" type="button" data-act="reset">Mot de passe oublié ?</button>') +
        "</form>";
      const f = box.querySelector("form");
      const em = f.querySelector('[name="email"]');
      if (draw.email) em.value = draw.email;
      setTimeout(() => (draw.email ? (f.querySelector('[name="password"]') || em) : em).focus(), 30);
      f.addEventListener("submit", (e) => { e.preventDefault(); reset ? sendReset(f) : signIn(f); });
      return;
    }
    box.innerHTML =
      "<p>Connecte-toi pour retrouver ta progression sur ton téléphone et sur ton ordinateur. C'est facultatif : sans compte, tout reste gardé sur cet appareil.</p>" +
      (draw.note ? '<p class="who">' + esc(draw.note) + "</p>" : "") +
      '<button class="btn soft glass" type="button" data-act="form">Se connecter</button>';
  }

  box.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-act]");
    if (!b) return;
    const act = b.getAttribute("data-act");
    error = ""; draw.note = "";
    if (act === "form" || act === "reset") { const em = box.querySelector('[name="email"]'); if (em) draw.email = em.value; draw(act); }
    if (act === "cancel") draw();
    if (act === "out") {
      try { await fb.A.signOut(fb.auth); draw.note = "Déconnectée. Ta progression reste sur cet appareil."; }
      catch (err) { error = say(err); }
      draw();
    }
  });

  async function signIn(f) {
    const email = f.email.value.trim(), pass = f.password.value;
    draw.email = email;
    if (!email || !pass) { error = "Saisis ton e-mail et ton mot de passe."; return draw("form"); }
    const btn = f.querySelector('[type="submit"]');
    btn.disabled = true; btn.textContent = "Connexion…";
    try {
      await boot();
      await fb.A.setPersistence(fb.auth, fb.A.browserLocalPersistence);
      await fb.A.signInWithEmailAndPassword(fb.auth, email, pass);
      error = "";
    } catch (err) { error = say(err); draw("form"); }
  }

  async function sendReset(f) {
    const email = f.email.value.trim();
    draw.email = email;
    if (!email) { error = "Saisis ton e-mail."; return draw("reset"); }
    try {
      await boot();
      fb.A.useDeviceLanguage(fb.auth);
      await fb.A.sendPasswordResetEmail(fb.auth, email);
      draw.note = "Si ce compte existe, un e-mail vient de partir vers " + email + ".";
      draw();
    } catch (err) { error = say(err); draw("reset"); }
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
    timer = setTimeout(sync, 2000);
  };
  // En revenant sur la page (autre appareil utilisé entre-temps), on récupère les nouveautés.
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && user) sync(); });
  window.addEventListener("pagehide", () => { if (timer) { clearTimeout(timer); sync(); } });

  draw();
  if (flagged()) boot().catch(() => { error = ""; draw(); });
}
