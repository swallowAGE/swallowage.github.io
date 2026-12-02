// Synchro personnelle de l'outil assistante maternelle avec Firebase (Firestore, plan gratuit).
// Connexion proposée à tous, mais réservée aux comptes ouverts sur demande (pour l'instant une seule adresse) :
// règles Firestore côté serveur + contrôle ci-dessous. Un compte non autorisé est supprimé aussitôt.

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
// Empreinte SHA-256 de l'adresse e-mail autorisée (l'adresse elle-même n'est pas dans le code).
const OWNER_SHA256 = "f14608130afb9aa8c6abb69272d2217c29b844ae1dc9953126f978622ae9f82b";

const CHUNK = 700000; // caractères base64 par morceau (un document Firestore fait 1 Mio au plus)

export async function start(app) {
  const box = document.getElementById("sync-box");
  const btn = document.getElementById("sync-btn");
  const out = document.getElementById("sync-out");
  const msg = document.getElementById("sync-status");
  const say = (t) => { msg.textContent = t; };
  box.hidden = false;
  if (!CONFIG) { say("Synchro pas encore configurée sur ce site."); btn.hidden = true; out.hidden = true; return; }

  const [{ initializeApp }, A, F] = await Promise.all([
    import(FB + "firebase-app.js"), import(FB + "firebase-auth.js"), import(FB + "firebase-firestore.js")
  ]);
  const fb = initializeApp(CONFIG);
  const auth = A.getAuth(fb);
  const db = F.getFirestore(fb);
  let user = null, busy = null, again = false, stateTimer = null;

  const sha = async (s) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s.trim().toLowerCase()))))
    .map((b) => b.toString(16).padStart(2, "0")).join("");
  const base = () => ["users", user.uid];
  const time = (d) => d.updated || Date.parse(d.added) || 0;
  const hour = () => new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

  const welcome = document.getElementById("welcome");
  const wIn = document.getElementById("welcome-in");
  const wMsg = document.getElementById("welcome-msg");
  const remember = (on) => { try { if (on) localStorage.setItem("assmat-signed", "1"); else localStorage.removeItem("assmat-signed"); } catch (e) { /* rien */ } };
  async function signIn() {
    try { await A.signInWithPopup(auth, new A.GoogleAuthProvider()); }
    catch (e) {
      const t = e && e.code === "auth/popup-blocked" ? "La fenêtre de connexion a été bloquée : autorisez les fenêtres pour ce site." : "Connexion annulée.";
      say(t); wMsg.textContent = t;
    }
  }
  btn.addEventListener("click", signIn);
  wIn.addEventListener("click", signIn);
  wIn.disabled = false;
  out.addEventListener("click", () => A.signOut(auth));

  A.onAuthStateChanged(auth, async (u) => {
    if (u && OWNER_SHA256 && (await sha(u.email || "")) !== OWNER_SHA256) {
      try { await u.delete(); } catch (e) { /* rien */ }
      remember(false);
      await A.signOut(auth);
      say("Ce compte n'est pas encore ouvert : demandez-le par e-mail. Rien n'a été gardé.");
      wMsg.textContent = "Ce compte n'est pas encore ouvert : demandez-le par e-mail, ou continuez en invité. Rien n'a été gardé.";
      return;
    }
    user = u;
    remember(!!u);
    if (u) welcome.hidden = true;
    btn.hidden = !!u; out.hidden = !u; document.getElementById("sync-ask").hidden = !!u;
    if (!u) { say("Connectez-vous pour retrouver vos mois et vos documents sur tous vos appareils."); return; }
    run();
  });

  // ---------- Morceaux de fichier ----------
  const toB64 = (blob) => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1] || ""); r.onerror = ko; r.readAsDataURL(blob); });
  const fromB64 = (s, type) => { const bin = atob(s), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return new Blob([a], { type: type || "" }); };

  async function upload(d) {
    const meta = Object.assign({}, d); delete meta.blob;
    meta.updated = time(d); meta.deleted = false; meta.chunks = 0;
    if (d.blob) {
      const b64 = await toB64(d.blob);
      const n = Math.ceil(b64.length / CHUNK);
      for (let i = 0; i < n; i++) await F.setDoc(F.doc(db, ...base(), "docs", d.id, "chunks", String(i)), { d: b64.slice(i * CHUNK, (i + 1) * CHUNK) });
      meta.chunks = n;
    }
    await F.setDoc(F.doc(db, ...base(), "docs", d.id), meta); // la fiche en dernier : visible seulement une fois complète
  }
  async function download(meta) {
    const d = Object.assign({}, meta); delete d.deleted; delete d.chunks;
    if (meta.chunks) {
      let b64 = "";
      for (let i = 0; i < meta.chunks; i++) b64 += (await F.getDoc(F.doc(db, ...base(), "docs", meta.id, "chunks", String(i)))).data().d;
      d.blob = fromB64(b64, meta.type);
    }
    return d;
  }
  async function bury(id, meta) {
    for (let i = 0; i < ((meta && meta.chunks) || 0); i++) await F.deleteDoc(F.doc(db, ...base(), "docs", id, "chunks", String(i)));
    await F.setDoc(F.doc(db, ...base(), "docs", id), { id, deleted: true, updated: Date.now() });
  }

  // ---------- Synchro ----------
  async function syncOnce() {
    // Réglages et mois : le plus récent gagne.
    const sRef = F.doc(db, ...base(), "meta", "state");
    const sSnap = await F.getDoc(sRef);
    const remote = sSnap.exists() ? sSnap.data() : null;
    const local = app.state();
    if (remote && (remote.updated || 0) > (local.updated || 0)) app.applyState(remote);
    else if (!remote || (local.updated || 0) > (remote.updated || 0)) await F.setDoc(sRef, { c: local.c, months: local.months, updated: local.updated || Date.now() });

    // Documents.
    const snap = await F.getDocs(F.collection(db, ...base(), "docs"));
    const rem = {}; snap.docs.forEach((x) => { rem[x.id] = x.data(); });
    const mine = {}; (await app.docs()).forEach((d) => { mine[d.id] = d; });
    for (const id of app.tombstones()) {
      if (rem[id] && !rem[id].deleted) await bury(id, rem[id]);
      rem[id] = { deleted: true };
      app.clearTombstone(id);
    }
    const gets = [], dels = [];
    for (const id of Object.keys(rem)) {
      const r = rem[id], l = mine[id];
      if (r.deleted) { if (l) dels.push(id); }
      else if (!l || (r.updated || 0) > time(l)) gets.push(await download(r));
      else if (time(l) > (r.updated || 0)) await upload(l);
    }
    for (const id of Object.keys(mine)) if (!rem[id]) await upload(mine[id]);
    if (gets.length || dels.length) await app.replaceDocs(gets, dels);
  }
  async function run() {
    if (!user) return;
    if (busy) { again = true; return busy; }
    say("Synchronisation…");
    busy = syncOnce().then(
      () => say("Synchronisé à " + hour() + " · " + (user.email || "")),
      (e) => { console.error(e); say(e && e.code === "permission-denied" ? "Accès refusé par Firebase : vérifiez les règles Firestore." : "La synchro n'a pas marché (hors ligne ?). Nouvel essai au prochain changement."); }
    ).finally(() => { busy = null; if (again) { again = false; run(); } });
    return busy;
  }

  window.assmatSync = {
    changed(kind) {
      if (!user) return;
      if (kind === "state") { clearTimeout(stateTimer); stateTimer = setTimeout(run, 2000); }
      else run();
    }
  };
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") run(); });
}
