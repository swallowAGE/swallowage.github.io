/* =========================================================
   GÉOBERCÉ — POPUPS
   Popup générique + fiche détaillée pour les stations carburant.
   ========================================================= */

const CHAMPS_MASQUES = new Set([
    "osm_id", "osm_type", "full_id", "gid", "id", "wikidata",
    "marker-color", "X", "Y", "Xlong", "Ylat", "gpu_doc_id",
    "gpu_status", "gpu_timestamp", "partition", "idurba", "idzone",
    "c_gid", "c_etat_valid", "c_x_coor2", "c_y_coor2",
    "c_lat_coor1", "c_long_coor1", "c_xy_precis", "c_id_adr",
    "commune", "prefixe", "section", "numero", "contenance",
    "arpente", "created", "updated"
]);

function humaniser(cle) { return cle.replace(/_/g, " ").replace(/^c /, "").replace(/\b\w/g, l => l.toUpperCase()); }
function premierChampValide(props, champs) {
    for (const c of champs) if (props[c] !== undefined && props[c] !== null && props[c] !== "" && props[c] !== "NULL") return props[c];
    return null;
}
function echapperHtml(valeur) {
    return String(valeur ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}
function parserValeur(valeur) {
    if (valeur === undefined || valeur === null || valeur === "") return null;
    if (typeof valeur !== "string") return valeur;
    try { return JSON.parse(valeur); } catch (_) { return valeur; }
}
function listeValeurs(valeur) {
    if (Array.isArray(valeur)) return valeur.map(String).filter(Boolean);
    if (valeur === null || valeur === undefined || valeur === "") return [];
    return String(valeur).split(/\s*;\s*|\s*\/\/\s*/).map(v => v.trim()).filter(Boolean);
}
function nomCarburant(nom) { return { "Gazole": "Gazole", "SP95": "SP95", "SP98": "SP98", "E10": "SP95-E10", "E85": "E85", "GPLc": "GPL" }[nom] || nom; }

/* Liste des carburants suivis par le flux data.economie.gouv.fr, réutilisée
   telle quelle par construirePrixCarburants ci-dessous ET par le filtre
   "type de carburant" des résultats "près de chez moi" (proximite.js) -
   un seul endroit à maintenir si le flux ajoute/retire un carburant. */
const LISTE_CARBURANTS = [
    { nom: "Gazole", champ: "gazole_prix", maj: "gazole_maj" },
    { nom: "SP95", champ: "sp95_prix", maj: "sp95_maj" },
    { nom: "SP98", champ: "sp98_prix", maj: "sp98_maj" },
    { nom: "E10", champ: "e10_prix", maj: "e10_maj" },
    { nom: "E85", champ: "e85_prix", maj: "e85_maj" },
    { nom: "GPLc", champ: "gplc_prix", maj: "gplc_maj" }
];

function construirePrixCarburants(props) {
    const disponibles = new Set(listeValeurs(props.carburants_disponibles));
    const indisponibles = new Set(listeValeurs(props.carburants_indisponibles));
    const temporaires = new Set(listeValeurs(props.carburants_rupture_temporaire));
    const definitives = new Set(listeValeurs(props.carburants_rupture_definitive));

    return LISTE_CARBURANTS.filter(c => props[c.champ] !== undefined || disponibles.has(c.nom) || indisponibles.has(c.nom)).map(c => {
        const prix = Number(props[c.champ]);
        let statut = "Disponible", classe = "disponible";
        if (definitives.has(c.nom)) { statut = "Rupture définitive"; classe = "rupture"; }
        else if (temporaires.has(c.nom)) { statut = "Rupture temporaire"; classe = "rupture"; }
        else if (indisponibles.has(c.nom) || !disponibles.has(c.nom) || !Number.isFinite(prix)) { statut = "Indisponible"; classe = "indisponible"; }
        /* `champ` (nom brut du champ, ex. "gplc_prix") gardé en plus de
           `nom` (déjà transformé pour l'affichage, ex. "GPL") : nécessaire
           pour retrouver un carburant précis par son champ depuis
           l'extérieur (filtre "type de carburant" des résultats "près de
           chez moi", proximite.js) sans dépendre du libellé affiché. */
        return { nom: nomCarburant(c.nom), champ: c.champ, prix: Number.isFinite(prix) ? prix : null, maj: props[c.maj], statut, classe };
    });
}
function formaterPrix(prix) { return prix === null ? "—" : `${prix.toFixed(3).replace(".", ",")} €`; }
function formaterMaj(date) {
    if (!date) return "";
    const d = new Date(date);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

function construireServices(props) {
    const services = listeValeurs(props.services_service || props.services);
    if (!services.length) return "";
    const icones = {
        "Station de gonflage": "fa-solid fa-wind", "Lavage automatique": "fa-solid fa-spray-can-sparkles", "Lavage manuel": "fa-solid fa-soap",
        "Bornes électriques": "fa-solid fa-charging-station", "DAB (Distributeur automatique de billets)": "fa-solid fa-money-bill-wave",
        "Automate CB 24/24": "fa-solid fa-credit-card", "Piste poids lourds": "fa-solid fa-truck", "Location de véhicule": "fa-solid fa-car",
        "Vente de gaz domestique (Butane, Propane)": "fa-solid fa-fire-flame-simple", "Boutique alimentaire": "fa-solid fa-basket-shopping",
        "Toilettes publiques": "fa-solid fa-restroom", "Wifi": "fa-solid fa-wifi"
    };
    return `<div class="popup-carburant-services">${services.map(service => `<span class="popup-service"><i class="${icones[service] || "fa-solid fa-circle-check"}"></i>${echapperHtml(service)}</span>`).join("")}</div>`;
}

function construirePopupCarburant(props) {
    const nom = premierChampValide(props, ["enseigne", "nom", "brand"]) || "Station-service";
    const adresse = [props.adresse, props.cp, props.ville].filter(Boolean).join(" · ");
    const prix = construirePrixCarburants(props);

    const datesMaj = prix.map(c => c.maj).filter(Boolean).map(d => new Date(d)).filter(d => !Number.isNaN(d.getTime()));
    const derniereMaj = datesMaj.length ? new Date(Math.max(...datesMaj.map(d => d.getTime()))) : null;

    const lignesPrix = prix.map(c => `
        <div class="popup-carburant-prix ${c.classe}">
            <div class="popup-carburant-nom"><span class="popup-carburant-pastille"></span>${echapperHtml(c.nom)}</div>
            <div class="popup-carburant-valeur">${formaterPrix(c.prix)}</div>
            <div class="popup-carburant-statut">${echapperHtml(c.statut)}</div>
        </div>
    `).join("");

    const services = construireServices(props);

    return `<div class="popup-carburant">
        <div class="popup-carburant-entete">
            <div class="popup-carburant-icon"><i class="fa-solid fa-gas-pump"></i></div>
            <div class="popup-carburant-titre-wrap">
                <div class="popup-carburant-tag">Station-service</div>
                <div class="popup-carburant-titre">${echapperHtml(nom)}</div>
                <div class="popup-carburant-adresse">${echapperHtml(adresse)}</div>
            </div>
        </div>

        <div class="popup-carburant-section">
            <div class="popup-carburant-section-titre"><span>Prix des carburants</span><small>€/L</small></div>
            <div class="popup-carburant-prix-liste">${lignesPrix || `<div class="popup-carburant-vide">Aucun prix disponible.</div>`}</div>
            ${derniereMaj ? `<div style="margin-top:8px;text-align:right;font-size:8.5px;color:#8A8882;"><i class="fa-regular fa-clock"></i> Mis à jour le ${echapperHtml(formaterMaj(derniereMaj))}</div>` : ""}
        </div>

        ${services ? `<div class="popup-carburant-section"><div class="popup-carburant-section-titre"><span>Services</span></div>${services}</div>` : ""}
    </div>`;
}

/* =========================================================
   POPUPS "FICHE" — commerces, banques & DAB, mairies, boîtes aux
   lettres. Base commune (horaires, contact, badge ouvert/fermé)
   factorisée ci-dessous ; chaque couche ne fournit que ses propres
   champs et sa couleur/icône (voir construirePopup en bas de fichier).
   ========================================================= */
const JOURS_OSM = { Mo: "Lundi", Tu: "Mardi", We: "Mercredi", Th: "Jeudi", Fr: "Vendredi", Sa: "Samedi", Su: "Dimanche" };
const ORDRE_JOURS_OSM = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const JOUR_FR_VERS_OSM = {
    "lundi": "Mo", "mardi": "Tu", "mercredi": "We", "jeudi": "Th",
    "vendredi": "Fr", "samedi": "Sa", "dimanche": "Su"
};

function jourOsmAujourdhui() {
    return ORDRE_JOURS_OSM[(new Date().getDay() + 6) % 7]; // getDay() : 0 = dimanche
}

/* Jours fériés en France métropolitaine (« PH » dans la syntaxe OSM : "Mo-Sa 09:00-18:00; PH off") :
   1er janvier, lundi de Pâques, 1er mai, 8 mai, Ascension, lundi de Pentecôte, 14 juillet, 15 août,
   1er novembre, 11 novembre, 25 décembre. Pâques par l'algorithme de Meeus/Jones/Butcher. */
const cacheJoursFeries = {};
function joursFeriesFrance(annee) {
    if (cacheJoursFeries[annee]) return cacheJoursFeries[annee];
    const a = annee % 19, b = Math.floor(annee / 100), c = annee % 100, d = Math.floor(b / 4), e = b % 4;
    const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    const mois = Math.floor((h + l - 7 * m + 114) / 31), jour = ((h + l - 7 * m + 114) % 31) + 1;
    const paques = new Date(annee, mois - 1, jour);
    const apres = n => { const x = new Date(paques); x.setDate(x.getDate() + n); return [x.getMonth() + 1, x.getDate()]; };
    const cle = (mm, jj) => `${mm}-${jj}`;
    const fixes = [[1, 1], [5, 1], [5, 8], [7, 14], [8, 15], [11, 1], [11, 11], [12, 25]];
    cacheJoursFeries[annee] = new Set(fixes.concat([apres(1), apres(39), apres(50)]).map(([mm, jj]) => cle(mm, jj)));
    return cacheJoursFeries[annee];
}
function estJourFerie(date = new Date()) {
    return joursFeriesFrance(date.getFullYear()).has(`${date.getMonth() + 1}-${date.getDate()}`);
}
/* Clé des horaires à lire aujourd'hui : « PH » un jour férié si l'établissement a des horaires de jours fériés
   (sinon le jour de semaine habituel, comme le veut la syntaxe OSM). */
function cleHorairesAujourdhui(horaires) {
    return (horaires && "PH" in horaires && estJourFerie()) ? "PH" : jourOsmAujourdhui();
}

/* Horaires saisonniers ("Apr-Sep: Mo-Sa 09:00-19:00; Oct-Mar: Mo-Sa
   09:00-17:00", motif courant pour les déchèteries été/hiver) : à
   vérifier si la date actuelle tombe dans une plage "Mmm[ jj]-Mmm[ jj]:"
   en tête d'un bloc, gère aussi les plages à cheval sur l'année civile
   (Oct-Mar). Le jour du mois est optionnel ("Jun 15-Sep 15:" pour un
   changement en cours de mois, comme "Apr-Sep:" pour un mois entier) -
   représenté en un seul entier "mois*100+jour" pour comparer les deux
   d'un coup (ex. 15 juin = 5*100+15 = 515, mai = mois 4 → 4*100+1 à
   4*100+31 par défaut si aucun jour n'est précisé). */
const ORDRE_MOIS_OSM = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
function dateOsmDansPlage(mois1, jour1, mois2, jour2, moisActuel, jourActuel) {
    /* .slice(0,3) : tolère les variantes à 4 lettres et + rencontrées dans
       les données saisies à la main ("Sept" pour septembre) plutôt que
       d'exiger la forme anglaise stricte à 3 lettres de la spec OSM. */
    const i = ORDRE_MOIS_OSM.indexOf(mois1.slice(0, 3).toUpperCase());
    const j = ORDRE_MOIS_OSM.indexOf(mois2.slice(0, 3).toUpperCase());
    if (i === -1 || j === -1) return true; // motif non reconnu : ne filtre pas plutôt que de tout masquer
    const debut = i * 100 + (jour1 ? Number(jour1) : 1);
    const fin = j * 100 + (jour2 ? Number(jour2) : 31);
    const actuel = moisActuel * 100 + jourActuel;
    if (debut <= fin) return actuel >= debut && actuel <= fin;
    return actuel >= debut || actuel <= fin; // plage à cheval sur l'année (ex. Oct-Mar)
}

/* Développe "Mo-Fr" ou "Mo,We,Fr" en liste de jours OSM. Ne couvre pas
   toute la spécification opening_hours (jours fériés "PH", horaires sur
   plusieurs semaines...), seulement les motifs les plus courants dans
   les données OSM locales : c'est suffisant pour rendre les horaires
   lisibles sans essayer de tout couvrir. */
function developperJoursOsm(plage) {
    const resultat = [];
    plage.split(",").forEach(morceau => {
        morceau = morceau.trim();
        if (morceau.includes("-")) {
            const [debut, fin] = morceau.split("-");
            let i = ORDRE_JOURS_OSM.indexOf(debut);
            const j = ORDRE_JOURS_OSM.indexOf(fin);
            if (i === -1 || j === -1) return;
            while (true) {
                resultat.push(ORDRE_JOURS_OSM[i]);
                if (i === j) break;
                i = (i + 1) % 7;
            }
        } else if (ORDRE_JOURS_OSM.includes(morceau) || morceau === "PH") {
            resultat.push(morceau);
        }
    });
    return resultat;
}

const MOTIF_PREFIXE_SAISON = "[A-Za-z]{3,9}(?:\\s+\\d{1,2})?\\s*-\\s*[A-Za-z]{3,9}(?:\\s+\\d{1,2})?\\s*:";

/* Données saisies à la main : le « ; » manque parfois avant une nouvelle plage
   saisonnière ("...We:14:00-17:00 Jun-Aug: ..."), ce qui faisait perdre toute la période. */
function normaliserSaisonsOsm(valeur) {
    return valeur.replace(new RegExp("\\s+(?=" + MOTIF_PREFIXE_SAISON + ")", "g"), ";");
}

const MOIS_FR = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
function libelleMoisFr(mois, jour) {
    const i = ORDRE_MOIS_OSM.indexOf(mois.slice(0, 3).toUpperCase());
    if (i === -1) return null;
    return (jour ? (Number(jour) === 1 ? "1er " : Number(jour) + " ") : "") + MOIS_FR[i];
}

/* Périodes d'un opening_hours saisonnier : [{label, mois, horaires}] dans l'ordre de saisie,
   ou [] s'il n'y a pas au moins deux périodes distinctes. */
function periodesSaisonnieresOsm(valeur) {
    if (!valeur || typeof valeur !== "string") return [];
    const groupes = [];
    const feries = []; // blocs « PH ... » sans saison : valables dans chaque période
    normaliserSaisonsOsm(valeur).split(";").forEach(bloc => {
        if (/^PH\b/.test(bloc.trim())) { feries.push(bloc.trim()); return; }
        const m = bloc.trim().match(/^([A-Za-z]{3,9})(?:\s+(\d{1,2}))?\s*-\s*([A-Za-z]{3,9})(?:\s+(\d{1,2}))?\s*:\s*(.+)$/);
        if (!m) return;
        const cle = `${m[1]} ${m[2] || ""}-${m[3]} ${m[4] || ""}`.replace(/\s+/g, " ");
        let g = groupes.find(x => x.cle === cle);
        if (!g) {
            const d = libelleMoisFr(m[1], m[2]), f = libelleMoisFr(m[3], m[4]);
            if (!d || !f) return;
            g = { cle, mois: `${m[1]}${m[2] ? " " + m[2] : ""}-${m[3]}${m[4] ? " " + m[4] : ""}`,
                  label: (m[2] || m[4]) ? `Du ${d} au ${f}` : `De ${d} à ${f}`, blocs: [] };
            groupes.push(g);
        }
        g.blocs.push(m[5].trim());
    });
    if (groupes.length < 2) return [];
    return groupes.map(g => ({ label: g.label, mois: g.mois, horaires: g.blocs.concat(feries).join(";") }));
}

function parserHorairesOsm(valeur) {
    if (!valeur || typeof valeur !== "string") return null;
    if (/^24\/7$/i.test(valeur.trim())) {
        const tous = {};
        ORDRE_JOURS_OSM.forEach(j => { tous[j] = ["00:00-24:00"]; });
        return tous;
    }
    const maintenant = new Date();
    const moisActuel = maintenant.getMonth(); // 0-11, aligné sur l'index de ORDRE_MOIS_OSM
    const jourActuel = maintenant.getDate(); // 1-31
    const horaires = {};
    let auMoinsUn = false;
    normaliserSaisonsOsm(valeur).split(";").forEach(bloc => {
        bloc = bloc.trim();
        /* Plage saisonnière optionnelle en tête du bloc ("Apr-Sep: ..."
           ou "Jun 15-Sep 15: ..." pour un changement en cours de mois,
           motif courant déchèteries été/hiver) : un bloc hors saison
           actuelle est simplement ignoré, pas affiché en dehors de sa
           période - le reste du bloc (jours + horaires) est traité
           normalement une fois la plage retirée. */
        const saison = bloc.match(/^([A-Za-z]{3,9})(?:\s+(\d{1,2}))?\s*-\s*([A-Za-z]{3,9})(?:\s+(\d{1,2}))?\s*:\s*(.+)$/);
        if (saison) {
            const [, mois1, jour1, mois2, jour2, reste] = saison;
            if (!dateOsmDansPlage(mois1, jour1, mois2, jour2, moisActuel, jourActuel)) return;
            bloc = reste.trim();
        }
        /* Le séparateur entre la liste des jours et les horaires est
           censé être un espace ("Mo-Sa 09:00-12:00"), mais les données
           saisies à la main utilisent parfois ":" ("Mo,Fr,Sa:9:30-
           12:30") : on capture d'abord la liste de jours par motif plutôt
           que par position, puis on retire l'espace et/ou le ":" qui suit,
           quel que soit celui utilisé. */
        const motifJours = bloc.match(/^((?:Mo|Tu|We|Th|Fr|Sa|Su|PH)(?:[-,](?:Mo|Tu|We|Th|Fr|Sa|Su|PH))*)/);
        if (!motifJours) return;
        const jours = developperJoursOsm(motifJours[1]);
        const horaireBrut = bloc.slice(motifJours[0].length).replace(/^[\s:]+/, "").trim();
        if (!jours.length) return;
        const ferme = /^off$|^closed$/i.test(horaireBrut);
        const segments = horaireBrut.split(",").map(s => s.trim());
        /* Un bloc mal formé (ex. deux plages saisonnières collées sans
           point-virgule entre elles) produit un horaireBrut qui ne
           ressemble à rien de connu : on préfère ne rien afficher plutôt
           que du texte corrompu dans la popup. */
        if (!ferme && !segments.every(s => /^\d{1,2}:\d{2}-\d{1,2}:\d{2}$/.test(s))) return;
        auMoinsUn = true;
        jours.forEach(j => {
            horaires[j] = ferme ? [] : segments;
        });
    });
    return auMoinsUn ? horaires : null;
}

/* Horaires en texte libre français, tels qu'exportés pour les mairies
   ("Le Mardi : de 09h00 à 12h00\nLe Vendredi : de 14h00 à 18h00"), une
   ligne par jour. On les ramène à la même structure {Mo: [...], ...}
   que parserHorairesOsm pour pouvoir réutiliser estOuvertMaintenant et
   l'affichage jour par jour. Ne couvre que ce motif (jour + une ou
   plusieurs plages "de Xh à Y"), pas de spécification plus large à
   gérer ici : les données sont déjà rédigées à la main par les mairies. */
function parserHorairesMairie(texte) {
    if (!texte || typeof texte !== "string") return null;
    const horaires = {};
    let auMoinsUn = false;
    texte.split("\n").forEach(ligne => {
        const m = ligne.trim().match(/^(?:l['’]|le\s+|la\s+)?\s*(\p{L}+)\s*:?\s*(.*)$/iu);
        if (!m) return;
        const jour = JOUR_FR_VERS_OSM[m[1].toLowerCase()];
        if (!jour) return;
        const plages = [];
        const re = /(\d{1,2})h(\d{2})?\s*(?:à|a)\s*(\d{1,2})h(\d{2})?/gi;
        let plage;
        while ((plage = re.exec(m[2])) !== null) {
            const h1 = plage[1].padStart(2, "0"), m1 = (plage[2] || "00").padStart(2, "0");
            const h2 = plage[3].padStart(2, "0"), m2 = (plage[4] || "00").padStart(2, "0");
            plages.push(`${h1}:${m1}-${h2}:${m2}`);
        }
        if (plages.length) { horaires[jour] = plages; auMoinsUn = true; }
    });
    return auMoinsUn ? horaires : null;
}

function estOuvertMaintenant(horaires) {
    if (!horaires) return null;
    const plages = horaires[cleHorairesAujourdhui(horaires)];
    if (!plages || !plages.length) return false;
    const maintenant = new Date();
    const minutes = maintenant.getHours() * 60 + maintenant.getMinutes();
    return plages.some(p => {
        const m = p.match(/^(\d{2}):(\d{2})-(\d{2}):(\d{2})$/);
        if (!m) return false;
        const debut = Number(m[1]) * 60 + Number(m[2]);
        const fin = (Number(m[3]) * 60 + Number(m[4])) || 24 * 60; // "24:00" -> minuit le lendemain
        return minutes >= debut && minutes < fin;
    });
}

function formaterTelephone(tel) {
    if (!tel) return null;
    const local = tel.replace(/[^\d+]/g, "").replace(/^\+33/, "0");
    if (/^0\d{9}$/.test(local)) return local.match(/.{2}/g).join(" ");
    return tel;
}

function domaineSite(url) {
    try {
        return new URL(/^https?:\/\//i.test(url) ? url : "https://" + url).hostname.replace(/^www\./, "");
    } catch (_) {
        return url;
    }
}

/* Met en majuscule la première lettre de chaque mot, pour les champs
   fournis tout en capitales (adresses des boîtes aux lettres...). */
function capitaliserMots(texte) {
    if (!texte) return "";
    return String(texte).toLowerCase().replace(/(^|[\s'-])\p{L}/gu, l => l.toUpperCase());
}

/* Liens de contact génériques (téléphone/email/site), réutilisés par
   toutes les fiches. `champs` permet d'adapter les noms de propriétés
   d'une couche à l'autre (ex. contact_phone pour les mairies). */
function construireContacts(props, champs = {}) {
    const { tel = "phone", email = "email", site = "website" } = champs;
    const contacts = [];
    if (props[tel]) {
        contacts.push(`<a class="popup-fiche-contact" href="tel:${echapperHtml(String(props[tel]).replace(/\s+/g, ""))}"><i class="fa-solid fa-phone"></i>${echapperHtml(formaterTelephone(props[tel]))}</a>`);
    }
    if (props[email]) {
        contacts.push(`<a class="popup-fiche-contact" href="mailto:${echapperHtml(props[email])}"><i class="fa-solid fa-envelope"></i>${echapperHtml(props[email])}</a>`);
    }
    if (props[site]) {
        contacts.push(`<a class="popup-fiche-contact" href="${echapperHtml(props[site])}" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-globe"></i>${echapperHtml(domaineSite(props[site]))}</a>`);
    }
    return contacts;
}

/* Liste jour par jour à partir d'un objet horaires {Mo: [...], ...},
   jour courant mis en évidence. */
function construireLignesHoraires(horaires, surlignerAujourdhui = true) {
    if (!horaires) return "";
    const aujourdhui = surlignerAujourdhui ? cleHorairesAujourdhui(horaires) : null;
    const ligne = (cle, libelle) => {
        const plages = horaires[cle];
        const texte = plages.length ? plages.join(", ") : "Fermé";
        return `<div class="popup-fiche-jour${cle === aujourdhui ? " aujourdhui" : ""}"><span>${libelle}</span><strong>${echapperHtml(texte)}</strong></div>`;
    };
    const jours = ORDRE_JOURS_OSM.filter(j => j in horaires).map(j => ligne(j, JOURS_OSM[j])).join("");
    /* Un jour férié sans horaires de jours fériés connus : les horaires affichés sont ceux d'un jour ordinaire, ce
       qui peut être faux (beaucoup de commerces et de déchèteries ferment) - on le dit plutôt que d'afficher « Ouvert ». */
    const note = (surlignerAujourdhui && !("PH" in horaires) && estJourFerie())
        ? `<div class="popup-fiche-precision">Aujourd'hui est un jour férié : horaires non précisés pour les jours fériés, à vérifier.</div>` : "";
    return jours + ("PH" in horaires ? ligne("PH", "Jours fériés") : "") + note;
}

function construireBadgeOuvert(horaires) {
    if (!horaires) return "";
    const ouvert = estOuvertMaintenant(horaires);
    return `<span class="popup-fiche-badge ${ouvert ? "ouvert" : "ferme"}"><span></span>${ouvert ? "Ouvert" : "Fermé"}</span>`;
}

/* Élus d'une mairie, format "NOM Prénom (Rôle)\n..." — extraction par
   motif plutôt qu'un split ligne à ligne strict, car certains exports
   comportent des doublons/lignes recollées sans saut de ligne : une
   simple recherche globale de "Nom (Rôle)" ignore proprement ce qui ne
   correspond pas plutôt que de planter ou d'afficher du texte cassé. */
function parserElus(texte) {
    if (!texte || typeof texte !== "string") return [];
    const re = /([A-ZÀ-Ý][\wÀ-ÖØ-öø-ÿ'’-]*(?:\s+[A-ZÀ-Ýa-zà-öø-ÿ][\wÀ-ÖØ-öø-ÿ'’-]*)*)\s*\(([^()]+)\)/g;
    const vus = new Set();
    const elus = [];
    let m;
    while ((m = re.exec(texte)) !== null) {
        const nom = m[1].trim(), role = m[2].trim();
        const cle = nom.toUpperCase();
        if (vus.has(cle)) continue;
        vus.add(cle);
        elus.push({ nom, role });
    }
    return elus;
}

function construireElus(texte) {
    const elus = parserElus(texte);
    if (!elus.length) return "";
    const lignes = elus.map(e => `<div class="popup-fiche-elu"><strong>${echapperHtml(e.nom)}</strong><span>${echapperHtml(e.role)}</span></div>`).join("");
    return `<details class="popup-fiche-repliable">
        <summary><span>Conseil municipal (${elus.length})</span><i class="fa-solid fa-chevron-right"></i></summary>
        <div class="popup-fiche-repliable-liste">${lignes}</div>
    </details>`;
}

function construirePopupCommerce(props) {
    const cat = categorieCommerce(props.type);
    const fermeture = COMMERCES_FERMES[props.osm_id];
    const couleur = fermeture ? "#B8C0BD" : cat.color;
    const nom = premierChampValide(props, ["name", "brand"]) || cat.label;
    const adresse = [props.address, props.com_nom].filter(Boolean).join(" · ");
    /* Horaires/contact masqués si fermé : les afficher quand même serait
       trompeur (un numéro qui ne répondra plus, des horaires qui ne
       s'appliquent plus) - remplacés par la mention de fermeture. */
    const horaires = fermeture ? null : parserHorairesOsm(props.opening_hours);
    const contacts = fermeture ? [] : construireContacts(props);
    const lignesHoraires = construireLignesHoraires(horaires);

    return `<div class="popup-fiche">
        <div class="popup-fiche-entete">
            <div class="popup-fiche-icon" style="background:${couleur}"><i class="${cat.icon}"></i></div>
            <div class="popup-fiche-titre-wrap">
                <div class="popup-fiche-tag" style="color:${couleur}">${echapperHtml(cat.label)}</div>
                <div class="popup-fiche-titre">${echapperHtml(nom)}</div>
                ${adresse ? `<div class="popup-fiche-adresse">${echapperHtml(adresse)}</div>` : ""}
            </div>
            ${fermeture ? `<span class="popup-fiche-badge ferme-def"><span></span>Fermé définitivement</span>` : construireBadgeOuvert(horaires)}
        </div>

        ${fermeture ? `<div class="popup-fiche-section"><div class="popup-fiche-precision">Repéré comme fermé${fermeture.depuis ? ` depuis ${echapperHtml(fermeture.depuis)}` : ""}${fermeture.note ? ` — ${echapperHtml(fermeture.note)}` : ""}. Le point reste affiché au cas où un nouveau commerce reprendrait le local.</div></div>` : ""}

        ${contacts.length ? `<div class="popup-fiche-section"><div class="popup-fiche-section-titre">Contact</div><div class="popup-fiche-contacts">${contacts.join("")}</div></div>` : ""}

        ${lignesHoraires ? `<div class="popup-fiche-section"><div class="popup-fiche-section-titre">Horaires</div>${lignesHoraires}</div>` : ""}
    </div>`;
}

/* Artisan (registre SIRENE, voir outils/build_artisans.py) : le registre
   ne donne ni téléphone, ni horaires, ni site - affichés seulement quand
   ils ont été saisis à la main ; sinon l'activité officielle, l'année de création et un lien vers
   l'Annuaire des entreprises (fiche publique de l'État, qui renvoie
   parfois vers le site de l'entreprise). "Signaler une erreur" ouvre le
   formulaire de contact déjà prérempli (voir ouvrirSignalement). */
function construirePopupArtisan(props) {
    const cat = categorieArtisan({ properties: props });
    const nom = props.nom || cat.label;
    const adresse = [props.adresse, props.com_nom].filter(Boolean).join(" · ");
    const annuaire = props.siret ? `https://annuaire-entreprises.data.gouv.fr/etablissement/${encodeURIComponent(props.siret)}` : null;
    const horaires = parserHorairesOsm(props.opening_hours);
    const lignesHoraires = construireLignesHoraires(horaires);
    const contacts = construireContacts(props);
    const message = `Fiche artisan « ${nom} » (${props.com_nom || ""}, SIRET ${props.siret || "?"}) : `;
    return `<div class="popup-fiche">
        <div class="popup-fiche-entete">
            <div class="popup-fiche-icon" style="background:${cat.color}"><i class="${cat.icon}"></i></div>
            <div class="popup-fiche-titre-wrap">
                <div class="popup-fiche-tag" style="color:${cat.color}">${echapperHtml(cat.label)}</div>
                <div class="popup-fiche-titre">${echapperHtml(nom)}</div>
                ${adresse ? `<div class="popup-fiche-adresse">${echapperHtml(adresse)}</div>` : ""}
            </div>
            ${horaires ? construireBadgeOuvert(horaires) : ""}
        </div>
        <div class="popup-fiche-section">
            <div class="popup-fiche-section-titre">Activité</div>
            <div class="popup-fiche-texte">${echapperHtml(props.activite || cat.label)}</div>
            ${props.creation ? `<div class="popup-fiche-precision">Entreprise créée en ${echapperHtml(props.creation)}</div>` : ""}
        </div>
        <div class="popup-fiche-section">
            <div class="popup-fiche-section-titre">Contact</div>
            ${contacts.length ? `<div class="popup-fiche-contacts">${contacts.join("")}</div>` : `<div class="popup-fiche-precision">Le registre officiel des entreprises ne donne ni téléphone ni e-mail.</div>`}
            ${annuaire ? `<a class="popup-fiche-contact popup-fiche-lien" href="${annuaire}" target="_blank" rel="noopener"><i class="fa-solid fa-arrow-up-right-from-square"></i>Voir la fiche sur l'Annuaire des entreprises</a>` : ""}
        </div>
        ${lignesHoraires ? `<div class="popup-fiche-section"><div class="popup-fiche-section-titre">Horaires</div>${lignesHoraires}</div>` : ""}
        ${props.note ? `<div class="popup-fiche-section"><div class="popup-fiche-precision">${echapperHtml(props.note)}</div></div>` : ""}
        <div class="popup-fiche-section popup-fiche-pied">
            <span>${props.source === "manuel" ? "Fiche ajoutée à la main" : props.verifie ? "Fiche vérifiée · registre SIRENE (Insee)" : "Source : registre SIRENE (Insee)"}</span>
            <button type="button" class="popup-signaler" data-message="${echapperHtml(message)}">Signaler une erreur</button>
        </div>
    </div>`;
}

/* Associations d'une commune (Répertoire national des associations,
   voir outils/build_associations.py) : une seule fiche par commune, avec
   des pastilles pour filtrer par activité (gérées par le clic délégué
   plus bas, la popup étant du HTML statique). Pas d'adresse ni de
   contact dans le registre publiable : on renvoie vers la mairie. */
function construirePopupAssociations(props) {
    const assos = Array.isArray(props.associations) ? props.associations : [];
    const presentes = Object.keys(CATEGORIES_ASSOCIATIONS).filter(id => assos.some(a => a.cat === id));
    const pastilles = [`<button type="button" class="asso-filtre" aria-pressed="true" data-cat="">Toutes</button>`]
        .concat(presentes.map(id => `<button type="button" class="asso-filtre" aria-pressed="false" data-cat="${id}">${echapperHtml(CATEGORIES_ASSOCIATIONS[id])}</button>`));
    const items = assos.map(a => `<li class="asso-item" data-cat="${echapperHtml(a.cat)}">
            <div class="asso-cat">${echapperHtml(CATEGORIES_ASSOCIATIONS[a.cat] || CATEGORIES_ASSOCIATIONS.autres)}</div>
            <div class="asso-titre">${echapperHtml(a.titre)}</div>
            ${a.objet ? `<div class="asso-objet">${echapperHtml(a.objet)}</div>` : ""}
            <div class="asso-dates">${a.creation ? `Créée en ${echapperHtml(a.creation)}` : ""}${a.creation && a.declaration ? " · " : ""}${a.declaration ? `dernière déclaration en ${echapperHtml(a.declaration)}` : ""}</div>
            ${a.site ? `<a class="asso-site" href="${encodeURI(a.site)}" target="_blank" rel="noopener">Site de l'association</a>` : ""}
        </li>`).join("");
    const message = `Associations de ${props.com_nom || ""} : `;
    return `<div class="popup-fiche popup-asso">
        <div class="popup-fiche-entete">
            <div class="popup-fiche-icon" style="background:${COULEUR_ASSOCIATIONS}"><i class="fa-solid fa-people-group"></i></div>
            <div class="popup-fiche-titre-wrap">
                <div class="popup-fiche-tag" style="color:${COULEUR_ASSOCIATIONS}">Associations</div>
                <div class="popup-fiche-titre">${echapperHtml(props.com_nom || "")} · ${assos.length} ${assos.length > 1 ? "associations" : "association"}</div>
            </div>
        </div>
        ${presentes.length > 1 ? `<div class="asso-filtres" role="group" aria-label="Filtrer par activité">${pastilles.join("")}</div>` : ""}
        <ul class="asso-liste">${items}</ul>
        <div class="popup-fiche-section popup-fiche-pied">
            <span>Pour les joindre : la mairie. Placées sur leur commune, pas à leur adresse.</span>
            <button type="button" class="popup-signaler" data-message="${echapperHtml(message)}">Signaler un oubli</button>
        </div>
    </div>`;
}

/* Clics délégués dans les fiches (HTML statique des popups) : filtres des
   associations, et « Signaler » qui ouvre le formulaire de contact
   prérempli (fenêtre « À propos »). */
document.addEventListener("click", e => {
    const filtre = e.target.closest(".asso-filtre");
    if (filtre) {
        const fiche = filtre.closest(".popup-asso");
        const cat = filtre.dataset.cat;
        fiche.querySelectorAll(".asso-filtre").forEach(b => b.setAttribute("aria-pressed", String(b === filtre)));
        fiche.querySelectorAll(".asso-item").forEach(li => { li.hidden = !!cat && li.dataset.cat !== cat; });
        return;
    }
    const signaler = e.target.closest(".popup-signaler");
    if (signaler) ouvrirSignalement(signaler.dataset.message || "");
});

function ouvrirSignalement(message) {
    const modale = document.getElementById("about-modal");
    const type = document.getElementById("contact-type");
    const texte = document.getElementById("contact-message");
    if (!modale || !texte) return;
    if (type) type.value = "bug";
    texte.value = message;
    modale.classList.add("modal-open");
    setTimeout(() => {
        texte.scrollIntoView({ block: "center" });
        texte.focus();
        texte.setSelectionRange(texte.value.length, texte.value.length);
    }, 50);
}

/* Banque (agence) ou distributeur automatique (DAB) : même flux OSM,
   distingué par le champ "type". Terracotta pour les DAB, pour éviter
   que tout le SIG tourne autour du même bleu institutionnel. */
function construirePopupBanque(props) {
    const estDab = props.type === "atm";
    const style = estDab
        ? { icon: "fa-solid fa-money-bill-wave", color: PALETTE.terracotta, tag: "Distributeur (DAB)" }
        : { icon: "fa-solid fa-building-columns", color: PALETTE.ardoise, tag: "Banque" };
    const nom = premierChampValide(props, ["name", "brand", "operator"]) || style.tag;
    const horaires = parserHorairesOsm(props.opening_hours);
    const contacts = construireContacts(props);
    const lignesHoraires = construireLignesHoraires(horaires);
    const operateur = props.operator && props.operator !== nom ? props.operator : null;

    return `<div class="popup-fiche">
        <div class="popup-fiche-entete">
            <div class="popup-fiche-icon" style="background:${style.color}"><i class="${style.icon}"></i></div>
            <div class="popup-fiche-titre-wrap">
                <div class="popup-fiche-tag" style="color:${style.color}">${echapperHtml(style.tag)}</div>
                <div class="popup-fiche-titre">${echapperHtml(nom)}</div>
                ${props.com_nom ? `<div class="popup-fiche-adresse">${echapperHtml(props.com_nom)}</div>` : ""}
                ${operateur ? `<div class="popup-fiche-puce" style="color:${style.color}"><i class="fa-solid fa-building"></i>Opéré par ${echapperHtml(operateur)}</div>` : ""}
                ${!estDab && props.has_atm ? `<div class="popup-fiche-puce" style="color:${PALETTE.terracotta}"><i class="fa-solid fa-money-bill-wave"></i>Distributeur sur place</div>` : ""}
            </div>
            ${construireBadgeOuvert(horaires)}
        </div>

        ${contacts.length ? `<div class="popup-fiche-section"><div class="popup-fiche-section-titre">Contact</div><div class="popup-fiche-contacts">${contacts.join("")}</div></div>` : ""}

        ${lignesHoraires ? `<div class="popup-fiche-section"><div class="popup-fiche-section-titre">Horaires</div>${lignesHoraires}</div>` : ""}
    </div>`;
}

/* Mairie (ou mairie déléguée) : horaires en texte libre plutôt que
   syntaxe OSM (parserHorairesMairie), et liste du conseil municipal
   repliée par défaut (<details>) pour ne pas alourdir la fiche. */
function construirePopupMairie(props) {
    const tag = props.amenity || "Mairie";
    const nom = premierChampValide(props, ["name"]) || tag;
    const horaires = parserHorairesMairie(props.opening_hours);
    const contacts = construireContacts(props, { tel: "contact_phone", email: "contact_email", site: "contact_website" });
    const lignesHoraires = construireLignesHoraires(horaires);
    const elus = construireElus(props.elus);

    return `<div class="popup-fiche">
        <div class="popup-fiche-entete">
            <div class="popup-fiche-icon" style="background:${PALETTE.riviere}"><i class="fa-solid fa-landmark"></i></div>
            <div class="popup-fiche-titre-wrap">
                <div class="popup-fiche-tag" style="color:${PALETTE.riviere}">${echapperHtml(tag)}</div>
                <div class="popup-fiche-titre">${echapperHtml(nom)}</div>
                ${props.commune ? `<div class="popup-fiche-adresse">${echapperHtml(props.commune)}</div>` : ""}
            </div>
            ${construireBadgeOuvert(horaires)}
        </div>

        ${contacts.length ? `<div class="popup-fiche-section"><div class="popup-fiche-section-titre">Contact</div><div class="popup-fiche-contacts">${contacts.join("")}</div></div>` : ""}

        ${lignesHoraires ? `<div class="popup-fiche-section"><div class="popup-fiche-section-titre">Horaires</div>${lignesHoraires}</div>` : ""}

        ${elus ? `<div class="popup-fiche-section">${elus}</div>` : ""}
    </div>`;
}

/* Boîte aux lettres La Poste : juste les heures de levée (dernier
   passage du facteur), en semaine et le samedi — pas d'autre info
   utile sur cette couche, donc pas de badge ouvert/fermé ici. */
function extraireHeureLevee(valeur) {
    if (!valeur) return null;
    const m = String(valeur).match(/(\d{2}):(\d{2})/);
    return m ? `${m[1]}:${m[2]}` : null;
}

function construirePopupBal(props) {
    /* "NULL" en toutes lettres, pas une vraie valeur nulle : convention
       de ce flux pour un numéro de voie manquant (déjà rencontrée
       ailleurs, voir premierChampValide/parserValeur). */
    const numero = (props.VA_NO_VOIE && props.VA_NO_VOIE !== "NULL") ? `${props.VA_NO_VOIE} ` : "";
    const voie = capitaliserMots(props.LB_VOIE_EXT);
    const nom = (numero + voie).trim() || "Boîte aux lettres";
    const adresse = [props.CO_POSTAL, capitaliserMots(props.LB_COM)].filter(Boolean).join(" · ");
    const semaine = extraireHeureLevee(props.HDL_SEMAINE_EXTRA);
    const samedi = extraireHeureLevee(props.HDL_SAMEDI_EXTRA);

    const lignes = [
        semaine ? `<div class="popup-fiche-jour"><span>Du lundi au vendredi</span><strong>${echapperHtml(semaine)}</strong></div>` : "",
        samedi ? `<div class="popup-fiche-jour"><span>Le samedi</span><strong>${echapperHtml(samedi)}</strong></div>` : ""
    ].join("");

    return `<div class="popup-fiche">
        <div class="popup-fiche-entete">
            <div class="popup-fiche-icon" style="background:${PALETTE.feuille}"><i class="fa-solid fa-envelope"></i></div>
            <div class="popup-fiche-titre-wrap">
                <div class="popup-fiche-tag" style="color:${PALETTE.feuille}">Boîte aux lettres</div>
                <div class="popup-fiche-titre">${echapperHtml(nom)}</div>
                ${adresse ? `<div class="popup-fiche-adresse">${echapperHtml(adresse)}</div>` : ""}
            </div>
        </div>

        ${lignes ? `<div class="popup-fiche-section"><div class="popup-fiche-section-titre">Levée du courrier</div>${lignes}</div>` : ""}
    </div>`;
}

/* =========================================================
   POPUP PARCELLE (cadastre) — fiche "à la Parcellai.re" : bâti, ventes
   DVF, DPE, urbanisme (zone PLUi/aléa RGA) et équipements les plus
   proches. Contrairement aux autres fiches, son contenu dépend de
   couches encore en différé (mutations/DPE/PLUi/RGA) : la popup s'ouvre
   d'abord avec juste référence/surface (construirePopupCadastreBase),
   puis se complète une fois les données chargées (voir
   ouvrirPopupParcelle, appelée depuis layers.js au premier "popupopen"
   de chaque parcelle plutôt qu'à la construction de toutes les
   parcelles visibles, sans quoi chaque déplacement de carte
   déclencherait ces chargements pour rien).
   ========================================================= */
function formaterMontant(valeur) {
    return typeof valeur === "number" ? valeur.toLocaleString("fr-FR") + " €" : null;
}

/* couleurDpe et ventesDepuisMutation vivent dans config.js : partagées
   avec l'icône par classe de la couche DPE et le style par prix/m² de
   la couche mutations (voir js/config.js), pas seulement cette popup. */

/* Bloc "Ventes connues", partagé entre la fiche parcelle (ci-dessous) et
   la popup de la couche "mutations" elle-même (voir plus bas). */
function construireVentesHtml(ventes) {
    if (!ventes.length) return "";
    return `<div class="popup-fiche-section">
        <div class="popup-fiche-section-titre"><i class="fa-solid fa-euro-sign"></i>Ventes connues</div>
        ${ventes.map(v => `<div class="popup-fiche-vente">
            <span>${v.annee ? echapperHtml(String(v.annee)) : "—"}</span>
            <strong>${formaterMontant(v.valeur) || "—"}</strong>
            <span class="popup-fiche-vente-m2">${v.prixM2 ? v.prixM2.toLocaleString("fr-FR") + " €/m²" : ""}</span>
        </div>`).join("")}
    </div>`;
}

function construirePopupCadastreEntete(props) {
    return `<div class="popup-fiche-entete">
        <div class="popup-fiche-icon" style="background:${PALETTE.ardoise}"><i class="fa-solid fa-draw-polygon"></i></div>
        <div class="popup-fiche-titre-wrap">
            <div class="popup-fiche-tag" style="color:${PALETTE.ardoise}">Parcelle cadastrale</div>
            <div class="popup-fiche-titre">${echapperHtml(props.reference || "—")}</div>
            <div class="popup-fiche-adresse">${echapperHtml(props.commune_nom || "")}</div>
        </div>
        ${props.surface_m2 ? `<span class="popup-fiche-badge info">${Math.round(props.surface_m2).toLocaleString("fr-FR")} m²</span>` : ""}
    </div>`;
}

function construirePopupCadastreBase(props) {
    return `<div class="popup-fiche popup-fiche-parcelle">
        ${construirePopupCadastreEntete(props)}
        <div class="popup-fiche-chargement"><i class="fa-solid fa-circle-notch fa-spin"></i>Chargement des informations foncières…</div>
    </div>`;
}

function construirePopupCadastre(props, infos) {
    const bati = infos.nbBatiments ? `<div class="popup-fiche-section">
        <div class="popup-fiche-section-titre"><i class="fa-solid fa-house"></i>Bâti</div>
        <div class="popup-fiche-ligne">${infos.nbBatiments} bâtiment${infos.nbBatiments > 1 ? "s" : ""}${infos.surfaceBatie ? ` · ${Math.round(infos.surfaceBatie)} m²` : ""}</div>
    </div>` : "";

    const ventes = construireVentesHtml(infos.ventes);

    const dpe = infos.dpe && infos.dpe.classe ? `<div class="popup-fiche-section">
        <div class="popup-fiche-section-titre"><i class="fa-solid fa-bolt"></i>DPE</div>
        <div class="popup-fiche-ligne">
            <span class="popup-fiche-dpe-classe" style="background:${couleurDpe(infos.dpe.classe)}">${echapperHtml(infos.dpe.classe)}</span>
            ${infos.dpe.conso ? `${Math.round(infos.dpe.conso)} kWh/m²/an` : ""}
        </div>
    </div>` : "";

    const urbanisme = (infos.typezonePLUi || infos.niveauRGA) ? `<div class="popup-fiche-section">
        <div class="popup-fiche-section-titre"><i class="fa-solid fa-building-shield"></i>Urbanisme</div>
        ${infos.typezonePLUi ? `<div class="popup-fiche-ligne">Zone ${echapperHtml(infos.typezonePLUi)}${infos.libellePLUi ? ` <span class="popup-fiche-precision">${echapperHtml(infos.libellePLUi)}</span>` : ""}</div>` : ""}
        ${infos.niveauRGA ? `<div class="popup-fiche-ligne">Aléa argiles : ${echapperHtml(LABELS_RGA[infos.niveauRGA] || String(infos.niveauRGA))}</div>` : ""}
    </div>` : "";

    /* infos.sup : rempli par fetchSupPourParcelle (recherche.js), appelé
       en parallèle par ouvrirPopupParcelle - absent (undefined) tant que
       ce second appel réseau n'a pas répondu, pas seulement vide, d'où
       le "|| []" plutôt qu'un simple .length. Section à part entière
       plutôt que noyée dans "Urbanisme" (retour direct : les deux
       infos se mélangeaient visuellement sur la fiche). */
    const sup = infos.sup || [];
    const supSection = sup.length ? `<div class="popup-fiche-section">
        <div class="popup-fiche-section-titre"><i class="fa-solid fa-scale-balanced"></i>Servitude${sup.length > 1 ? "s" : ""} d'utilité publique</div>
        ${sup.map(s => `<div class="popup-fiche-ligne"><span class="popup-fiche-badge info">🟠 ${echapperHtml(s.libelle)}</span></div>`).join("")}
    </div>` : "";

    /* infos.old : rempli par fetchOldPourParcelle (recherche.js), appelé
       en parallèle par ouvrirPopupParcelle comme pour les SUP - absent
       (undefined) tant que l'appel réseau n'a pas répondu, null si la
       parcelle n'est pas concernée ou si le service n'a pas répondu :
       dans les deux cas, pas de section. */
    const old = infos.old;
    const oldSection = old ? `<div class="popup-fiche-section">
        <div class="popup-fiche-section-titre"><i class="fa-solid fa-fire"></i>Obligation légale de débroussaillement</div>
        <div class="popup-fiche-ligne"><span class="popup-fiche-badge info">🟠 ${echapperHtml(old.libelle)}</span></div>
        ${old.url ? `<div class="popup-fiche-precision"><a href="${echapperHtml(old.url)}" target="_blank" rel="noopener">Obligations applicables (préfecture)</a></div>` : ""}
    </div>` : "";

    /* infos.proximite n'est déjà rempli par infosParcelle (recherche.js)
       que pour un terrain à bâtir ou une parcelle qui porte déjà une
       maison — sur une parcelle agricole/naturelle sans bâti, la
       distance à l'école ou au commerce le plus proche n'intéresse
       personne, donc on ne la calcule même pas. */
    const proximite = infos.proximite.length ? `<div class="popup-fiche-section">
        <div class="popup-fiche-section-titre"><i class="fa-solid fa-location-dot"></i>À proximité</div>
        ${infos.proximite.map(p => `<div class="popup-fiche-jour"><span>${echapperHtml(p.titre)}</span><strong>${formaterDistance(p.distance)}</strong></div>`).join("")}
    </div>` : "";

    const rien = !bati && !ventes && !dpe && !urbanisme && !supSection && !oldSection && !proximite
        ? `<div class="popup-fiche-section"><div class="popup-fiche-vide">Aucune information supplémentaire disponible pour cette parcelle.</div></div>` : "";

    return `<div class="popup-fiche popup-fiche-parcelle">
        ${construirePopupCadastreEntete({ ...props, commune_nom: infos.adresse ? `${infos.adresse} · ${props.commune_nom}` : props.commune_nom })}
        ${bati}${ventes}${dpe}${urbanisme}${supSection}${oldSection}${proximite}${rien}
    </div>`;
}

/* Déclenchée au premier "popupopen" de chaque parcelle (voir layers.js) :
   charge les couches foncières encore différées (idempotent, chargerCouche
   ne re-télécharge rien si déjà fait), calcule les infos de cette seule
   parcelle, puis remplace le contenu "chargement..." par la fiche complète. */
function ouvrirPopupParcelle(feature, layer) {
    if (layer._infosChargees) return;
    layer._infosChargees = true;
    /* SUP récupérées en parallèle du reste (pas après) : un appel réseau
       de plus qui ne doit pas retarder l'affichage des infos déjà en
       local (DVF/DPE/PLUi/RGA/bâti) si le service SUP est lent ou
       injoignable - voir fetchSupPourParcelle (recherche.js). */
    Promise.all([chargerDonneesFoncieres(), fetchSupPourParcelle(feature), fetchOldPourParcelle(feature)]).then(([, sup, old]) => {
        const infos = infosParcelle(feature);
        infos.sup = sup;
        infos.old = old;
        const popup = layer.getPopup();
        if (popup) popup.setContent(injecterItineraire(construirePopupCadastre(feature.properties, infos), feature));
    });
}

/* =========================================================
   POPUP DPE — même fiche que la section DPE de la parcelle, mais pour
   la couche "Diagnostics énergétiques" prise isolément : un DPE de plus
   qu'une donnée croisée avec une parcelle précise.
   ========================================================= */
function formaterDateSeule(date) {
    if (!date) return "";
    const d = new Date(date);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

function capitaliserPremiere(texte) {
    return texte ? String(texte).charAt(0).toUpperCase() + String(texte).slice(1) : "";
}

function construirePopupDpe(props) {
    const classe = props.etiquette_dpe;
    const couleur = couleurDpe(classe);
    const nom = premierChampValide(props, ["adresse"]) || (props.type_batiment ? capitaliserPremiere(props.type_batiment) : "Diagnostic énergétique");

    const energie = (classe || props.consommation) ? `<div class="popup-fiche-section">
        <div class="popup-fiche-section-titre"><i class="fa-solid fa-bolt"></i>Énergie</div>
        <div class="popup-fiche-ligne">
            ${classe ? `<span class="popup-fiche-dpe-classe" style="background:${couleur}">${echapperHtml(classe)}</span>` : ""}
            ${props.consommation ? `${Math.round(props.consommation)} kWh/m²/an` : ""}
        </div>
        ${(props.etiquette_ges || props.emissions_ges) ? `<div class="popup-fiche-ligne" style="margin-top:6px">
            ${props.etiquette_ges ? `<span class="popup-fiche-dpe-classe" style="background:${couleurDpe(props.etiquette_ges)}">${echapperHtml(props.etiquette_ges)}</span>` : ""}
            ${props.emissions_ges ? `${Math.round(props.emissions_ges)} kgCO²/m²/an <span class="popup-fiche-precision">(gaz à effet de serre)</span>` : ""}
        </div>` : ""}
    </div>` : "";

    const detailsLogement = [
        props.type_batiment ? capitaliserPremiere(props.type_batiment) : "",
        props.surface_habitable ? `${Math.round(props.surface_habitable)} m²` : "",
        props.annee_construction ? `construit en ${props.annee_construction}` : (props.periode_construction || "")
    ].filter(Boolean);
    const logement = detailsLogement.length ? `<div class="popup-fiche-section">
        <div class="popup-fiche-section-titre"><i class="fa-solid fa-house"></i>Logement</div>
        <div class="popup-fiche-ligne">${detailsLogement.map(echapperHtml).join(" · ")}</div>
    </div>` : "";

    const chauffage = [props.energie_chauffage, props.energie_ecs].filter(Boolean);
    const sectionChauffage = chauffage.length ? `<div class="popup-fiche-section">
        <div class="popup-fiche-section-titre"><i class="fa-solid fa-fire-flame-simple"></i>Chauffage</div>
        <div class="popup-fiche-ligne">${chauffage.map(echapperHtml).join(" · ")}</div>
    </div>` : "";

    const dateEtablissement = formaterDateSeule(props.date_etablissement_dpe);

    return `<div class="popup-fiche">
        <div class="popup-fiche-entete">
            <div class="popup-fiche-icon" style="background:${couleur}"><i class="fa-solid fa-bolt"></i></div>
            <div class="popup-fiche-titre-wrap">
                <div class="popup-fiche-tag" style="color:${couleur}">Diagnostic énergétique</div>
                <div class="popup-fiche-titre">${echapperHtml(nom)}</div>
                ${props.commune ? `<div class="popup-fiche-adresse">${echapperHtml(props.commune)}</div>` : ""}
            </div>
        </div>
        ${energie}${logement}${sectionChauffage}
        ${dateEtablissement ? `<div class="popup-fiche-section"><div class="popup-fiche-precision"><i class="fa-regular fa-clock"></i> Diagnostic établi le ${echapperHtml(dateEtablissement)}</div></div>` : ""}
    </div>`;
}

/* =========================================================
   POPUP MUTATION — couche "Mutations immobilières (DVF)" prise
   isolément (par opposition à la fiche parcelle, qui la croise avec le
   cadastre) : réutilise ventesDepuisMutation/construireVentesHtml comme
   la fiche parcelle, colorée avec la même échelle que le style de la
   couche (stylePrixMutation dans config.js) pour rester cohérent entre
   le remplissage de la parcelle sur la carte et sa popup.
   ========================================================= */
function construirePopupMutation(props, feature) {
    const ventes = ventesDepuisMutation(feature);
    const couleur = ventes[0] && ventes[0].prixM2 ? couleurPrix(ventes[0].prixM2) : PALETTE.terracotta;
    const nom = premierChampValide(props, ["adresse"]) || `Parcelle ${[props.section, props.numero_parcelle].filter(Boolean).join(" ")}`.trim() || "Vente immobilière";
    const adresse = [props.code_postal, props.commune].filter(Boolean).join(" · ");
    const ventesHtml = construireVentesHtml(ventes);

    return `<div class="popup-fiche">
        <div class="popup-fiche-entete">
            <div class="popup-fiche-icon" style="background:${couleur}"><i class="fa-solid fa-file-invoice-dollar"></i></div>
            <div class="popup-fiche-titre-wrap">
                <div class="popup-fiche-tag" style="color:${couleur}">Vente immobilière (DVF)</div>
                <div class="popup-fiche-titre">${echapperHtml(nom)}</div>
                ${adresse ? `<div class="popup-fiche-adresse">${echapperHtml(adresse)}</div>` : ""}
            </div>
            ${props.nb_mutations > 1 ? `<span class="popup-fiche-badge info">${props.nb_mutations} ventes</span>` : ""}
        </div>
        ${ventesHtml || `<div class="popup-fiche-section"><div class="popup-fiche-vide">Aucune vente exploitable (pas de surface bâtie associée) sur cette parcelle.</div></div>`}
    </div>`;
}

/* =========================================================
   POPUP CONSIGNE / CASIER COLIS — flux Overpass (OpenStreetMap), voir
   config.js pour le détail de la requête et les limites de couverture
   (réseaux récents comme Vinted Go potentiellement sous-représentés).
   Champs OSM bruts, pas toujours renseignés selon le contributeur : le
   nom d'enseigne (catégorieLocker) et l'adresse sont reconstruits du
   mieux possible plutôt que de compter sur un seul champ fixe.
   ========================================================= */
function construirePopupLocker(props) {
    const cat = categorieLocker(props);
    const pointRelais = estPointRelaisCommerce(props);
    const nom = premierChampValide(props, ["name", "brand", "ref"]) || cat.label;
    const adresse = [
        [props["addr:housenumber"], props["addr:street"]].filter(Boolean).join(" "),
        props["addr:city"]
    ].filter(Boolean).join(" · ");
    const horaires = parserHorairesOsm(props.opening_hours);
    /* contact:phone/contact:website : variante de balisage OSM aussi
       courante que phone/website selon le contributeur. */
    const contacts = construireContacts({
        ...props,
        phone: props.phone || props["contact:phone"],
        website: props.website || props["contact:website"]
    });
    const lignesHoraires = construireLignesHoraires(horaires);

    return `<div class="popup-fiche">
        <div class="popup-fiche-entete">
            <div class="popup-fiche-icon" style="background:${cat.color}"><i class="fa-solid fa-${pointRelais ? "store" : "box"}"></i></div>
            <div class="popup-fiche-titre-wrap">
                <div class="popup-fiche-tag" style="color:${cat.color}">${echapperHtml(cat.label)}</div>
                <div class="popup-fiche-titre">${echapperHtml(nom)}</div>
                ${adresse ? `<div class="popup-fiche-adresse">${echapperHtml(adresse)}</div>` : ""}
                ${pointRelais ? `<div class="popup-fiche-puce" style="color:${cat.color}"><i class="fa-solid fa-store"></i>Point relais, dans un commerce</div>` : ""}
            </div>
            ${construireBadgeOuvert(horaires)}
        </div>

        ${contacts.length ? `<div class="popup-fiche-section"><div class="popup-fiche-section-titre">Contact</div><div class="popup-fiche-contacts">${contacts.join("")}</div></div>` : ""}

        ${lignesHoraires ? `<div class="popup-fiche-section"><div class="popup-fiche-section-titre">Horaires</div>${lignesHoraires}</div>` : ""}
    </div>`;
}

/* =========================================================
   MÉDECINS, VÉTÉRINAIRES, BIBLIOTHÈQUES, OFFICES DE TOURISME, AIRES DE
   CAMPING-CAR — cinq couches en flux Overpass (voir config.js), même
   vocabulaire de champs OSM que les casiers colis (addr:*, phone/
   contact:phone, website/contact:website, opening_hours, wheelchair),
   donc les mêmes aides (construireContacts, parserHorairesOsm...)
   suffisent, chaque fiche n'ajoutant que ce qui lui est propre.
   ========================================================= */
function adresseOsm(props) {
    return [
        [props["addr:housenumber"], props["addr:street"]].filter(Boolean).join(" "),
        props["addr:city"]
    ].filter(Boolean).join(" · ");
}
function contactsOsm(props) {
    return construireContacts({
        ...props,
        phone: props.phone || props["contact:phone"],
        website: props.website || props["contact:website"]
    });
}

/* Casernes de pompiers / gendarmerie-police : pas de fiche "commerce"
   (pas d'horaires publiques à afficher, pas vocation à être appelées
   pour autre chose qu'une urgence) - juste de quoi identifier/localiser
   le poste, avec un rappel du bon numéro plutôt qu'un numéro de standard
   qui inciterait à l'appeler à la place du 18/112 ou 17/112. */
function construirePopupPompiers(props) {
    const nom = premierChampValide(props, ["name"]) || "Caserne de pompiers";
    const adresse = adresseOsm(props);
    const operateur = props.operator || null;

    return `<div class="popup-fiche">
        <div class="popup-fiche-entete">
            <div class="popup-fiche-icon" style="background:#8E4458"><i class="fa-solid fa-fire"></i></div>
            <div class="popup-fiche-titre-wrap">
                <div class="popup-fiche-tag" style="color:#8E4458">Caserne de pompiers</div>
                <div class="popup-fiche-titre">${echapperHtml(nom)}</div>
                ${adresse ? `<div class="popup-fiche-adresse">${echapperHtml(adresse)}</div>` : ""}
                ${operateur ? `<div class="popup-fiche-puce" style="color:#8E4458"><i class="fa-solid fa-building"></i>${echapperHtml(operateur)}</div>` : ""}
            </div>
        </div>
        <div class="popup-fiche-section"><div class="popup-fiche-precision">En cas d'urgence, composez le 18 ou le 112.</div></div>
    </div>`;
}

function libelleForceOrdre(props) {
    const texte = [props.operator, props.name].filter(Boolean).join(" ").toLowerCase();
    if (texte.includes("gendarmerie")) return "Gendarmerie";
    if (texte.includes("municipale")) return "Police municipale";
    if (texte.includes("police")) return "Police nationale";
    return "Gendarmerie / Police";
}
function construirePopupGendarmerie(props) {
    const tag = libelleForceOrdre(props);
    const nom = premierChampValide(props, ["name"]) || tag;
    const adresse = adresseOsm(props);

    return `<div class="popup-fiche">
        <div class="popup-fiche-entete">
            <div class="popup-fiche-icon" style="background:#8E4458"><i class="fa-solid fa-shield-halved"></i></div>
            <div class="popup-fiche-titre-wrap">
                <div class="popup-fiche-tag" style="color:#8E4458">${echapperHtml(tag)}</div>
                <div class="popup-fiche-titre">${echapperHtml(nom)}</div>
                ${adresse ? `<div class="popup-fiche-adresse">${echapperHtml(adresse)}</div>` : ""}
            </div>
        </div>
        <div class="popup-fiche-section"><div class="popup-fiche-precision">En cas d'urgence, composez le 17 ou le 112.</div></div>
    </div>`;
}

function construirePopupEhpad(props) {
    const nom = premierChampValide(props, ["name", "operator"]) || "EHPAD / maison de retraite";
    const adresse = adresseOsm(props);
    const contacts = contactsOsm(props);
    const capacite = props.capacity ? `${props.capacity} place${Number(props.capacity) > 1 ? "s" : ""}` : null;

    return `<div class="popup-fiche">
        <div class="popup-fiche-entete">
            <div class="popup-fiche-icon" style="background:#8E4458"><i class="fa-solid fa-person-cane"></i></div>
            <div class="popup-fiche-titre-wrap">
                <div class="popup-fiche-tag" style="color:#8E4458">EHPAD / maison de retraite</div>
                <div class="popup-fiche-titre">${echapperHtml(nom)}</div>
                ${adresse ? `<div class="popup-fiche-adresse">${echapperHtml(adresse)}</div>` : ""}
            </div>
        </div>
        ${capacite ? `<div class="popup-fiche-section"><div class="popup-fiche-ligne">${echapperHtml(capacite)}</div></div>` : ""}
        ${contacts.length ? `<div class="popup-fiche-section"><div class="popup-fiche-section-titre">Contact</div><div class="popup-fiche-contacts">${contacts.join("")}</div></div>` : ""}
    </div>`;
}

/* Observation nature (GBIF) : espèce, date, statut de conservation et origine de la donnée avec sa licence. */
function construirePopupObservationNature(props) {
    const type = (typeof TYPES_OBS_NATURE !== "undefined" ? TYPES_OBS_NATURE.find(t => t.id === props.groupe) : null) || TYPE_OBS_NATURE_DEFAUT;
    const titre = props.nom || props.latin || props.nom_anglais || "Observation";
    const sousTitre = props.nom && props.latin ? props.latin : (!props.nom && props.nom_anglais && props.latin ? props.nom_anglais : null);
    const statuts = { CR: "En danger critique", EN: "En danger", VU: "Vulnérable", NT: "Quasi menacée" };
    const date = props.date ? props.date.slice(0, 10).split("-").reverse().join("/") : null;
    const licence = props.licence ? (/by-nc/i.test(props.licence) ? "CC BY-NC" : (/by/i.test(props.licence) ? "CC BY" : (/zero|cc0/i.test(props.licence) ? "CC0" : null))) : null;
    return `<div class="popup-fiche">
        <div class="popup-fiche-entete">
            <div class="popup-fiche-icon" style="background:${type.color}"><i class="${type.icon}"></i></div>
            <div class="popup-fiche-titre-wrap">
                <div class="popup-fiche-tag" style="color:${type.color}">${echapperHtml(type.label)}</div>
                <div class="popup-fiche-titre">${echapperHtml(titre)}</div>
                ${sousTitre ? `<div class="popup-fiche-adresse"><em>${echapperHtml(sousTitre)}</em></div>` : ""}
            </div>
        </div>
        <div class="popup-fiche-section">
            ${date ? `<div class="popup-fiche-ligne"><i class="fa-solid fa-calendar-day"></i> Observé le ${echapperHtml(date)}</div>` : ""}
            ${props.precision_m ? `<div class="popup-fiche-ligne"><i class="fa-solid fa-location-crosshairs"></i> Position précise à environ ${Math.round(props.precision_m)} m</div>` : ""}
            ${statuts[props.statut_uicn] ? `<div class="popup-fiche-ligne"><i class="fa-solid fa-triangle-exclamation"></i> ${echapperHtml(statuts[props.statut_uicn])} (liste rouge mondiale UICN)</div>` : ""}
        </div>
        <div class="popup-fiche-section">
            <div class="popup-fiche-precision">Source : ${props.jeu ? echapperHtml(props.jeu) + ", via " : ""}GBIF${licence ? " · licence " + licence : ""}</div>
            ${props.cle ? `<a class="popup-fiche-lien" href="https://www.gbif.org/occurrence/${encodeURIComponent(props.cle)}" target="_blank" rel="noopener noreferrer">Voir l'observation sur GBIF</a>` : ""}
        </div>
    </div>`;
}

function construirePopupToilettes(props) {
    const horaires = parserHorairesOsm(props.opening_hours);
    const infos = [
        props.fee === "yes" ? "Payant" : (props.fee === "no" ? "Gratuit" : null),
        LABELS_ACCESSIBILITE[props.wheelchair] || null
    ].filter(Boolean);
    const lignesHoraires = construireLignesHoraires(horaires);

    return `<div class="popup-fiche">
        <div class="popup-fiche-entete">
            <div class="popup-fiche-icon" style="background:${PALETTE.ardoise}"><i class="fa-solid fa-restroom"></i></div>
            <div class="popup-fiche-titre-wrap">
                <div class="popup-fiche-tag" style="color:${PALETTE.ardoise}">Toilettes publiques</div>
                <div class="popup-fiche-titre">${echapperHtml(props.name || "Toilettes publiques")}</div>
            </div>
            ${construireBadgeOuvert(horaires)}
        </div>
        ${infos.length ? `<div class="popup-fiche-section"><div class="popup-fiche-ligne">${infos.map(echapperHtml).join(" · ")}</div></div>` : ""}
        ${lignesHoraires ? `<div class="popup-fiche-section"><div class="popup-fiche-section-titre">Horaires</div>${lignesHoraires}</div>` : ""}
    </div>`;
}

/* =========================================================
   FRANCE SERVICES — extrait statique filtré sur le territoire (voir
   config.js), champs français directement issus du CSV national ANCT
   (id_fs, insee_dep, lib_fs, adresse, complement_adresse, insee_com,
   code_postal, lib_com, mail, telephone, h_lundi..h_samedi, prise_rdv,
   commentaire, type_fs, format_fs, groupe_fs, labellisation_fs).
   Horaires en six champs séparés ("09:00 - 12:30 / 14:00 - 17:30" par
   jour), pas en syntaxe OSM : parserHorairesFranceServices les ramène à
   la même structure {Mo: [...], ...} que parserHorairesOsm pour
   réutiliser construireLignesHoraires/construireBadgeOuvert tels quels. */
const LABELS_FORMAT_FRANCE_SERVICES = {
    Fixe: "Espace fixe",
    "Bus_équivalent": "Bus itinérant",
    Mobile: "Service itinérant",
    Antenne: "Antenne"
};
function libelleFormatFranceServices(valeur) {
    if (!valeur) return null;
    return LABELS_FORMAT_FRANCE_SERVICES[valeur] || capitaliserMots(valeur.replace(/_/g, " "));
}
function parserHorairesFranceServices(props) {
    const champs = { Mo: "h_lundi", Tu: "h_mardi", We: "h_mercredi", Th: "h_jeudi", Fr: "h_vendredi", Sa: "h_samedi" };
    const horaires = {};
    let auMoinsUn = false;
    Object.entries(champs).forEach(([jour, champ]) => {
        const valeur = (props[champ] || "").trim();
        if (!valeur) return;
        auMoinsUn = true;
        horaires[jour] = valeur.split("/").map(p => p.trim().replace(/\s*-\s*/, "-")).filter(Boolean);
    });
    return auMoinsUn ? horaires : null;
}
function construirePopupFranceServices(props) {
    const nom = premierChampValide(props, ["lib_fs"]) || "France Services";
    const adresse = [
        [props.adresse, props.complement_adresse].filter(Boolean).join(", "),
        [props.code_postal, props.lib_com].filter(Boolean).join(" ")
    ].filter(Boolean).join(" · ");
    /* Un "Bus_équivalent"/"Mobile" dessert le territoire en tournée : ses
       horaires publiés sont ceux du point de rattachement administratif,
       pas d'un lieu fixe où se rendre - les afficher comme si c'était un
       vrai horaire d'accueil sur place induirait en erreur, d'où le repli
       sur une simple puce "itinérant" plutôt qu'un badge ouvert/fermé. */
    const itinerant = props.format_fs === "Bus_équivalent" || props.format_fs === "Mobile";
    const horaires = itinerant ? null : parserHorairesFranceServices(props);
    const contacts = construireContacts(props, { tel: "telephone", email: "mail" });
    const lignesHoraires = construireLignesHoraires(horaires);
    const formatLabel = libelleFormatFranceServices(props.format_fs);
    const infos = [props.prise_rdv === "Oui" ? "Sur rendez-vous" : null].filter(Boolean);
    const commentaire = (props.commentaire || "").trim();

    return `<div class="popup-fiche">
        <div class="popup-fiche-entete">
            <div class="popup-fiche-icon" style="background:${PALETTE.riviere}"><i class="fa-solid fa-people-roof"></i></div>
            <div class="popup-fiche-titre-wrap">
                <div class="popup-fiche-tag" style="color:${PALETTE.riviere}">France Services</div>
                <div class="popup-fiche-titre">${echapperHtml(nom)}</div>
                ${adresse ? `<div class="popup-fiche-adresse">${echapperHtml(adresse)}</div>` : ""}
                ${itinerant ? `<div class="popup-fiche-puce" style="color:${PALETTE.riviere}"><i class="fa-solid fa-route"></i>${echapperHtml(formatLabel || "Service itinérant")} sur le territoire</div>` : ""}
            </div>
            ${horaires ? construireBadgeOuvert(horaires) : ""}
        </div>
        ${infos.length ? `<div class="popup-fiche-section"><div class="popup-fiche-ligne">${infos.map(echapperHtml).join(" · ")}</div></div>` : ""}
        ${contacts.length ? `<div class="popup-fiche-section"><div class="popup-fiche-section-titre">Contact</div><div class="popup-fiche-contacts">${contacts.join("")}</div></div>` : ""}
        ${lignesHoraires ? `<div class="popup-fiche-section"><div class="popup-fiche-section-titre">Horaires</div>${lignesHoraires}</div>` : ""}
        ${commentaire ? `<div class="popup-fiche-section"><div class="popup-fiche-precision">${echapperHtml(commentaire)}</div></div>` : ""}
        ${props.labellisation_fs ? `<div class="popup-fiche-section"><div class="popup-fiche-precision">${echapperHtml(props.labellisation_fs)}</div></div>` : ""}
    </div>`;
}

/* Itinéraires cyclables (relations OSM route=bicycle, voir config.js) */
const LABELS_RESEAU_VELO = {
    icn: "Itinéraire international", ncn: "Itinéraire national",
    rcn: "Itinéraire régional", lcn: "Itinéraire local"
};
function construirePopupVelo(props) {
    const nom = premierChampValide(props, ["name"]) || "Itinéraire cyclable";
    const reseau = LABELS_RESEAU_VELO[props.network] || null;
    const contacts = construireContacts({ ...props, website: props.website || props["contact:website"] });

    return `<div class="popup-fiche">
        <div class="popup-fiche-entete">
            <div class="popup-fiche-icon" style="background:${PALETTE.terracotta}"><i class="fa-solid fa-bicycle"></i></div>
            <div class="popup-fiche-titre-wrap">
                <div class="popup-fiche-tag" style="color:${PALETTE.terracotta}">${echapperHtml(reseau || "Itinéraire cyclable")}</div>
                <div class="popup-fiche-titre">${echapperHtml(nom)}</div>
                ${props.ref ? `<div class="popup-fiche-adresse">Référence ${echapperHtml(props.ref)}</div>` : ""}
            </div>
        </div>
        ${contacts.length ? `<div class="popup-fiche-section"><div class="popup-fiche-section-titre">En savoir plus</div><div class="popup-fiche-contacts">${contacts.join("")}</div></div>` : ""}
    </div>`;
}

/* Historique des catastrophes naturelles (CATNAT/GASPAR, voir config.js)
   - forme exacte des champs par événement non vérifiée en conditions
   réelles (accès réseau restreint pendant le développement) : plusieurs
   noms de champs candidats essayés pour chaque valeur affichée, plutôt
   que de supposer un schéma précis et risquer une fiche vide/cassée si
   la réponse réelle diffère de la documentation trouvée en recherche. */
function libelleEvenementCatnat(ev) {
    return ev.lib_risque_jo || ev.libelle_risque_jo || ev.risque || ev.type_catnat || "Catastrophe naturelle";
}
function dateEvenementCatnat(ev) {
    const d = ev.dat_deb || ev.date_debut_evt || ev.date_debut || null;
    return d ? String(d).slice(0, 10) : null;
}
function construirePopupCatnat(props) {
    const nom = premierChampValide(props, ["nom_offici"]) || "Commune";
    const evenements = props.catnat_evenements || [];
    const lignes = evenements.map(ev => {
        const date = dateEvenementCatnat(ev);
        return `<div class="popup-fiche-ligne">${echapperHtml(libelleEvenementCatnat(ev))}${date ? ` <span style="color:#8A8882">· ${echapperHtml(date)}</span>` : ""}</div>`;
    }).join("");

    return `<div class="popup-fiche">
        <div class="popup-fiche-entete">
            <div class="popup-fiche-icon" style="background:${PALETTE.ardoise}"><i class="fa-solid fa-cloud-showers-heavy"></i></div>
            <div class="popup-fiche-titre-wrap">
                <div class="popup-fiche-tag" style="color:${PALETTE.ardoise}">Historique des catastrophes naturelles</div>
                <div class="popup-fiche-titre">${echapperHtml(nom)}</div>
            </div>
        </div>
        ${evenements.length
            ? `<div class="popup-fiche-section"><div class="popup-fiche-section-titre">${evenements.length} arrêté${evenements.length > 1 ? "s" : ""} recensé${evenements.length > 1 ? "s" : ""} (source : Géorisques)</div>${lignes}</div>`
            : `<div class="popup-fiche-section"><div class="popup-fiche-precision">Aucun arrêté de catastrophe naturelle recensé sur cette commune (source : Géorisques).</div></div>`}
    </div>`;
}

/* Couleur fixe de l'en-tête (feuille), pas la couleur conditionnelle de
   l'aplat sur la carte (styleQualiteEau, js/config.js) : même raison que
   construirePopupDemographie, la teinte rouge d'un aplat "non conforme"
   resterait lisible mais une icône de section entière dans cette couleur
   serait plus criarde que nécessaire ici. */
function construirePopupQualiteEau(props) {
    const nom = premierChampValide(props, ["nom_offici"]) || "Commune";
    const resultat = props.qualite_eau_resultat;
    const couleur = PALETTE.feuille;

    if (!resultat || !resultat.conclusion_conformite_prelevement) {
        return `<div class="popup-fiche">
            <div class="popup-fiche-entete">
                <div class="popup-fiche-icon" style="background:${couleur}"><i class="fa-solid fa-droplet"></i></div>
                <div class="popup-fiche-titre-wrap">
                    <div class="popup-fiche-tag" style="color:${couleur}">Qualité de l'eau potable</div>
                    <div class="popup-fiche-titre">${echapperHtml(nom)}</div>
                </div>
            </div>
            <div class="popup-fiche-section">
                <div class="popup-fiche-vide">Aucun résultat récent disponible pour cette commune (source : Hub'Eau).</div>
            </div>
        </div>`;
    }

    const niveau = NIVEAUX_EAU[niveauConformiteEau(resultat) || "conforme"];
    const reseau = resultat.reseaux && resultat.reseaux[0] && resultat.reseaux[0].nom;

    return `<div class="popup-fiche">
        <div class="popup-fiche-entete">
            <div class="popup-fiche-icon" style="background:${couleur}"><i class="fa-solid fa-droplet"></i></div>
            <div class="popup-fiche-titre-wrap">
                <div class="popup-fiche-tag" style="color:${couleur}">Qualité de l'eau potable</div>
                <div class="popup-fiche-titre">${echapperHtml(nom)}</div>
            </div>
        </div>
        <div class="popup-fiche-section">
            <div class="popup-fiche-ligne"><i class="fa-solid fa-${niveau.icon}" style="color:${niveau.color}"></i> <strong>${niveau.label}</strong></div>
            <div class="popup-fiche-ligne">${echapperHtml(niveau.texte)}</div>
            ${reseau ? `<div class="popup-fiche-ligne"><i class="fa-solid fa-water"></i> Réseau ${echapperHtml(reseau)}</div>` : ""}
            ${resultat.date_prelevement ? `<div class="popup-fiche-ligne"><i class="fa-regular fa-calendar"></i> Dernier contrôle le ${formaterDateSeule(resultat.date_prelevement)}</div>` : ""}
        </div>
        <div class="popup-fiche-section"><div class="popup-fiche-precision">Source : Hub'Eau (ministère de la Santé), dernier prélèvement analysé.</div></div>
    </div>`;
}

/* nom !== type : la ligne "Ruisseau"/"Rivière"... n'est ajoutée que
   quand le titre affiché est un vrai nom propre (ex. "Le Rhonne") -
   sinon ("Ruisseau" utilisé comme titre faute de nom OSM) elle
   répéterait exactement le titre juste au-dessus, pour rien. */
function construirePopupCoursEau(props) {
    const type = LABELS_COURS_EAU[props.waterway] || "Cours d'eau";
    const nom = premierChampValide(props, ["name"]) || type;
    const couleur = PALETTE.riviere;

    const lignes = [
        nom !== type ? `<div class="popup-fiche-ligne"><i class="fa-solid fa-water"></i> ${type}</div>` : null,
        props.intermittent === "yes" ? `<div class="popup-fiche-ligne"><i class="fa-solid fa-droplet-slash"></i> Intermittent : peut s'assécher en été</div>` : null,
        props.tunnel === "culvert" ? `<div class="popup-fiche-precision">Passe en partie sous terre (busé) sur ce tronçon.</div>` : null
    ].filter(Boolean);

    return `<div class="popup-fiche">
        <div class="popup-fiche-entete">
            <div class="popup-fiche-icon" style="background:${couleur}"><i class="fa-solid fa-water"></i></div>
            <div class="popup-fiche-titre-wrap">
                <div class="popup-fiche-tag" style="color:${couleur}">${type}</div>
                <div class="popup-fiche-titre">${echapperHtml(nom)}</div>
            </div>
        </div>
        ${lignes.length ? `<div class="popup-fiche-section">${lignes.join("")}</div>` : ""}
    </div>`;
}

const LABELS_INTERNET_BIBLIOTHEQUE = { yes: "Accès Internet", wlan: "Wifi disponible", terminal: "Poste informatique" };
function construirePopupBibliotheque(props) {
    const nom = premierChampValide(props, ["name"]) || "Bibliothèque";
    const adresse = adresseOsm(props);
    const horaires = parserHorairesOsm(props.opening_hours);
    const contacts = contactsOsm(props);
    const lignesHoraires = construireLignesHoraires(horaires);
    const infos = [
        LABELS_INTERNET_BIBLIOTHEQUE[props.internet_access] || null,
        LABELS_ACCESSIBILITE[props.wheelchair] || null
    ].filter(Boolean);

    return `<div class="popup-fiche">
        <div class="popup-fiche-entete">
            <div class="popup-fiche-icon" style="background:${PALETTE.foret}"><i class="fa-solid fa-book"></i></div>
            <div class="popup-fiche-titre-wrap">
                <div class="popup-fiche-tag" style="color:${PALETTE.foret}">Bibliothèque / médiathèque</div>
                <div class="popup-fiche-titre">${echapperHtml(nom)}</div>
                ${adresse ? `<div class="popup-fiche-adresse">${echapperHtml(adresse)}</div>` : ""}
            </div>
            ${construireBadgeOuvert(horaires)}
        </div>
        ${infos.length ? `<div class="popup-fiche-section"><div class="popup-fiche-ligne">${infos.map(echapperHtml).join(" · ")}</div></div>` : ""}
        ${contacts.length ? `<div class="popup-fiche-section"><div class="popup-fiche-section-titre">Contact</div><div class="popup-fiche-contacts">${contacts.join("")}</div></div>` : ""}
        ${lignesHoraires ? `<div class="popup-fiche-section"><div class="popup-fiche-section-titre">Horaires</div>${lignesHoraires}</div>` : ""}
    </div>`;
}

function construirePopupOfficeTourisme(props) {
    const nom = premierChampValide(props, ["name"]) || "Office de tourisme";
    const adresse = adresseOsm(props);
    const horaires = parserHorairesOsm(props.opening_hours);
    const contacts = contactsOsm(props);
    const lignesHoraires = construireLignesHoraires(horaires);

    return `<div class="popup-fiche">
        <div class="popup-fiche-entete">
            <div class="popup-fiche-icon" style="background:${PALETTE.riviere}"><i class="fa-solid fa-map-location-dot"></i></div>
            <div class="popup-fiche-titre-wrap">
                <div class="popup-fiche-tag" style="color:${PALETTE.riviere}">Office de tourisme</div>
                <div class="popup-fiche-titre">${echapperHtml(nom)}</div>
                ${adresse ? `<div class="popup-fiche-adresse">${echapperHtml(adresse)}</div>` : ""}
            </div>
            ${construireBadgeOuvert(horaires)}
        </div>
        ${contacts.length ? `<div class="popup-fiche-section"><div class="popup-fiche-section-titre">Contact</div><div class="popup-fiche-contacts">${contacts.join("")}</div></div>` : ""}
        ${lignesHoraires ? `<div class="popup-fiche-section"><div class="popup-fiche-section-titre">Horaires</div>${lignesHoraires}</div>` : ""}
    </div>`;
}

function construirePopupCampingCar(props) {
    const nom = premierChampValide(props, ["name"]) || "Aire de camping-car";
    const adresse = adresseOsm(props);
    const horaires = parserHorairesOsm(props.opening_hours);
    const contacts = contactsOsm(props);
    const lignesHoraires = construireLignesHoraires(horaires);
    const capacite = props.capacity ? `${props.capacity} emplacement${Number(props.capacity) > 1 ? "s" : ""}` : null;
    const services = [
        props.sanitary_dump_station === "yes" ? "Vidange sanitaire" : (props.sanitary_dump_station === "customers" ? "Vidange sanitaire (clients)" : null),
        props.drinking_water === "yes" ? "Eau potable" : null,
        props.power_supply === "yes" ? "Électricité" : null,
        props.fee === "no" ? "Gratuit" : (props.fee === "yes" ? "Payant" : null)
    ].filter(Boolean);
    const ligne = [capacite, ...services].filter(Boolean);

    return `<div class="popup-fiche">
        <div class="popup-fiche-entete">
            <div class="popup-fiche-icon" style="background:${PALETTE.terracotta}"><i class="fa-solid fa-caravan"></i></div>
            <div class="popup-fiche-titre-wrap">
                <div class="popup-fiche-tag" style="color:${PALETTE.terracotta}">Aire de camping-car</div>
                <div class="popup-fiche-titre">${echapperHtml(nom)}</div>
                ${adresse ? `<div class="popup-fiche-adresse">${echapperHtml(adresse)}</div>` : ""}
            </div>
            ${construireBadgeOuvert(horaires)}
        </div>
        ${ligne.length ? `<div class="popup-fiche-section"><div class="popup-fiche-ligne">${ligne.map(echapperHtml).join(" · ")}</div></div>` : ""}
        ${contacts.length ? `<div class="popup-fiche-section"><div class="popup-fiche-section-titre">Contact</div><div class="popup-fiche-contacts">${contacts.join("")}</div></div>` : ""}
        ${lignesHoraires ? `<div class="popup-fiche-section"><div class="popup-fiche-section-titre">Horaires</div>${lignesHoraires}</div>` : ""}
    </div>`;
}

/* =========================================================
   POPUP DÉCHÈTERIE / TRI — trois fiches différentes selon le champ
   "type" (voir iconeDechet dans config.js pour la même distinction côté
   marqueur) : déchèterie, composteur partagé, point d'apport volontaire.
   ========================================================= */
function construirePopupDechet(props) {
    if (props.type === "centre") return construirePopupDecheterie(props);
    if (props.type === "compost") return construirePopupCompost(props);
    return construirePopupApportVolontaire(props);
}

function construirePopupDecheterie(props) {
    const operateur = operateurDechet(props.operator);
    /* Géré exactement comme les commerces (parserHorairesOsm/
       construireBadgeOuvert/construireLignesHoraires, y compris les
       horaires saisonnières été/hiver, ex. "Apr-Sep: Mo-Sa 09:00-19:00;
       Oct-Mar: Mo-Sa 09:00-17:00") - n'affiche simplement rien tant que
       le champ est vide ou mal formé, comme partout ailleurs sur le
       site. */
    const horaires = parserHorairesOsm(props.opening_hours);
    /* Horaires relevés à la main (outils/build_osm.py, saisie/horaires-decheteries.json) :
       les deux périodes de l'année sont affichées, celle en cours est signalée. */
    const saisons = Array.isArray(props.horaires_saisons) && props.horaires_saisons.length
        ? props.horaires_saisons : periodesSaisonnieresOsm(props.opening_hours);
    const sectionsSaisons = saisons.map(per => {
        const enCours = parserHorairesOsm(`${per.mois}: Mo-Su 00:00-01:00`) !== null;
        const lignes = construireLignesHoraires(parserHorairesOsm(per.horaires), enCours);
        if (!lignes) return "";
        return `<div class="popup-fiche-section"><div class="popup-fiche-section-titre">${echapperHtml(per.label)}${enCours ? " · en ce moment" : ""}</div>${lignes}</div>`;
    }).join("");
    const lignesHoraires = sectionsSaisons ? "" : construireLignesHoraires(horaires);
    const contacts = construireContacts({ ...props, phone: props.telephone || null, email: null, website: null });

    return `<div class="popup-fiche">
        <div class="popup-fiche-entete">
            <div class="popup-fiche-icon" style="background:${PALETTE.foret}"><i class="fa-solid fa-warehouse"></i></div>
            <div class="popup-fiche-titre-wrap">
                <div class="popup-fiche-tag" style="color:${PALETTE.foret}">Déchèterie</div>
                <div class="popup-fiche-titre">${echapperHtml(props.name || "Déchèterie")}</div>
                ${(props.adresse || props.com_nom) ? `<div class="popup-fiche-adresse">${echapperHtml(props.adresse || props.com_nom)}</div>` : ""}
                ${operateur ? `<div class="popup-fiche-puce" style="color:${PALETTE.foret}"><i class="fa-solid fa-building"></i>Gérée par ${echapperHtml(operateur)}</div>` : ""}
            </div>
            ${construireBadgeOuvert(horaires)}
        </div>
        ${contacts.length ? `<div class="popup-fiche-section"><div class="popup-fiche-contacts">${contacts.join("")}</div></div>` : ""}
        ${sectionsSaisons}
        ${Array.isArray(props.horaires_notes) && props.horaires_notes.length ? `<div class="popup-fiche-section">${props.horaires_notes.map(n => `<div class="popup-fiche-precision">${echapperHtml(n)}</div>`).join("")}</div>` : ""}
        ${lignesHoraires ? `<div class="popup-fiche-section"><div class="popup-fiche-section-titre">Horaires</div>${lignesHoraires}</div>` : ""}
    </div>`;
}

function construirePopupCompost(props) {
    const acces = (props.opening_hours || "").trim();
    const public_ = /^public/i.test(acces);
    const operateur = operateurDechet(props.operator);
    return `<div class="popup-fiche">
        <div class="popup-fiche-entete">
            <div class="popup-fiche-icon" style="background:${PALETTE.feuille}"><i class="fa-solid fa-seedling"></i></div>
            <div class="popup-fiche-titre-wrap">
                <div class="popup-fiche-tag" style="color:${PALETTE.feuille}">Composteur partagé</div>
                <div class="popup-fiche-titre">${echapperHtml(props.name || "Composteur partagé")}</div>
                ${props.com_nom ? `<div class="popup-fiche-adresse">${echapperHtml(props.com_nom)}</div>` : ""}
                ${operateur ? `<div class="popup-fiche-puce" style="color:${PALETTE.feuille}"><i class="fa-solid fa-building"></i>Géré par ${echapperHtml(operateur)}</div>` : ""}
            </div>
            ${acces ? `<span class="popup-fiche-badge ${public_ ? "ouvert" : "ferme"}"><span></span>${public_ ? "Public" : "Accès réservé"}</span>` : ""}
        </div>
        ${(acces && acces.toLowerCase() !== "public") ? `<div class="popup-fiche-section"><div class="popup-fiche-precision">${echapperHtml(acces)}</div></div>` : ""}
    </div>`;
}

function construirePopupApportVolontaire(props) {
    const flux = fluxPresents(props);
    const couleur = flux[0] ? flux[0].color : PALETTE.ardoise;
    const operateur = operateurDechet(props.operator);
    const chips = flux.map(f => `<span class="popup-fiche-flux" style="color:${f.color}"><span></span>${echapperHtml(f.label)}</span>`).join("");

    return `<div class="popup-fiche">
        <div class="popup-fiche-entete">
            <div class="popup-fiche-icon" style="background:${couleur}"><i class="fa-solid fa-recycle"></i></div>
            <div class="popup-fiche-titre-wrap">
                <div class="popup-fiche-tag" style="color:${couleur}">Point d'apport volontaire</div>
                <div class="popup-fiche-titre">${echapperHtml(props.name || "Point d'apport volontaire")}</div>
                ${props.com_nom ? `<div class="popup-fiche-adresse">${echapperHtml(props.com_nom)}</div>` : ""}
                ${operateur ? `<div class="popup-fiche-puce" style="color:${couleur}"><i class="fa-solid fa-building"></i>Géré par ${echapperHtml(operateur)}</div>` : ""}
            </div>
        </div>
        ${chips ? `<div class="popup-fiche-section"><div class="popup-fiche-section-titre"><i class="fa-solid fa-recycle"></i>Tri sélectif</div><div class="popup-fiche-flux-liste">${chips}</div></div>` : ""}
    </div>`;
}

/* =========================================================
   ITINÉRAIRE (Google Maps / Waze) — ajouté en pied de TOUTES les popups
   du site (voir construirePopup/ouvrirPopupParcelle), un seul point
   d'ajout plutôt qu'une implémentation par fiche.
   ========================================================= */

/* Point représentatif d'une feature pour un lien "itinéraire" : ses
   coordonnées si c'est un point, le centre de l'anneau extérieur pour
   un polygone, le point médian pour une ligne (ex. lignes ALÉOP,
   randonnées — pas de "destination" évidente pour une ligne, le milieu
   reste le choix le plus raisonnable sans info supplémentaire). */
function coordonneesPourItineraire(feature) {
    const geom = feature && feature.geometry;
    if (!geom) return null;
    const centroideAnneau = anneau => {
        let sx = 0, sy = 0;
        anneau.forEach(([x, y]) => { sx += x; sy += y; });
        return [sx / anneau.length, sy / anneau.length];
    };
    if (geom.type === "Point") return geom.coordinates;
    if (geom.type === "Polygon") return centroideAnneau(geom.coordinates[0]);
    if (geom.type === "MultiPolygon") return centroideAnneau(geom.coordinates[0][0]);
    if (geom.type === "LineString") return geom.coordinates[Math.floor(geom.coordinates.length / 2)];
    if (geom.type === "MultiLineString") { const l = geom.coordinates[0]; return l[Math.floor(l.length / 2)]; }
    return null;
}

function construireItineraire(lat, lon) {
    if (typeof lat !== "number" || typeof lon !== "number") return "";
    const gmaps = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}`;
    const waze = `https://waze.com/ul?ll=${lat},${lon}&navigate=yes`;
    return `<div class="popup-fiche-itineraire">
        <a href="${gmaps}" target="_blank" rel="noopener noreferrer"><i class="fa-brands fa-google"></i>Google Maps</a>
        <a href="${waze}" target="_blank" rel="noopener noreferrer"><i class="fa-brands fa-waze"></i>Waze</a>
    </div>`;
}

/* Insère le bloc itinéraire juste avant la balise fermante finale d'une
   fiche : toutes les popups du site (.popup-fiche comme .popup-carburant)
   se terminent par un seul </div> qui ferme le conteneur racine, donc un
   seul point d'insertion suffit plutôt que de dupliquer l'appel dans
   chacune des construirePopupXxx. */
function injecterItineraire(html, feature) {
    const coord = coordonneesPourItineraire(feature);
    if (!coord) return html;
    const bloc = construireItineraire(coord[1], coord[0]);
    if (!bloc) return html;
    return html.replace(/<\/div>\s*$/, bloc + "</div>");
}

/* =========================================================
   FICHES SUR MESURE — le reste des couches du site, une par une plutôt
   que de les laisser sur la fiche générique (voir plus bas) : champs
   humanisés en français plutôt que les noms de colonnes bruts, et
   horaires réellement interprétées (parserHorairesOsm) plutôt
   qu'affichées telles quelles.
   ========================================================= */
function estVrai(v) {
    return v === true || v === "True" || v === "true" || v === "1" || v === 1;
}
function tronquerTexte(texte, max) {
    if (!texte) return "";
    return texte.length > max ? texte.slice(0, max).trim() + "…" : texte;
}
function formaterDureeHeures(h) {
    if (typeof h !== "number" || !Number.isFinite(h)) return null;
    const totalMin = Math.round(h * 60);
    const heures = Math.floor(totalMin / 60), minutes = totalMin % 60;
    return heures ? `${heures} h${minutes ? " " + String(minutes).padStart(2, "0") : ""}` : `${minutes} min`;
}
function couleurDepuisRgb(rgb) {
    const m = String(rgb).match(/rgb\((\d+)\s*,\s*(\d+)\s*,\s*(\d+)\)/);
    if (!m) return null;
    return "#" + [m[1], m[2], m[3]].map(v => Number(v).toString(16).padStart(2, "0")).join("");
}
const LABELS_ACCESSIBILITE = { yes: "Accessible PMR", no: "Non accessible PMR", limited: "Accessibilité limitée" };
const LABELS_ACCESSIBILITE_BUS = { available: "Accessible PMR", "not available": "Non accessible PMR", limited: "Accessibilité limitée", unknown: "Accessibilité inconnue" };

/* Bornes de recharge (IRVE) : schéma national standardisé
   (data.gouv.fr), horaires en syntaxe OSM comme les autres flux, et
   plusieurs champs booléens stockés en chaînes "True"/"False". */
const PRISES_IRVE = [
    { champ: "prise_type_2", label: "Type 2" },
    { champ: "prise_type_combo_ccs", label: "Combo CCS" },
    { champ: "prise_type_chademo", label: "CHAdeMO" },
    { champ: "prise_type_ef", label: "Domestique (EF)" },
    { champ: "prise_type_autre", label: "Autre prise" }
];
function construirePopupIrve(props) {
    const nom = premierChampValide(props, ["nom_station", "nom_enseigne"]) || "Borne de recharge";
    const enseigne = props.nom_enseigne && props.nom_enseigne !== nom ? props.nom_enseigne : null;
    const horaires = parserHorairesOsm(props.horaires);
    const prises = PRISES_IRVE.filter(p => estVrai(props[p.champ])).map(p => p.label);

    const recharge = (props.nbre_pdc || props.puissance_nominale || prises.length) ? `<div class="popup-fiche-section">
        <div class="popup-fiche-section-titre"><i class="fa-solid fa-bolt"></i>Recharge</div>
        <div class="popup-fiche-ligne">${[
            props.nbre_pdc ? `${props.nbre_pdc} point${Number(props.nbre_pdc) > 1 ? "s" : ""} de charge` : "",
            props.puissance_nominale ? `${props.puissance_nominale} kW` : ""
        ].filter(Boolean).join(" · ")}</div>
        ${prises.length ? `<div class="popup-fiche-ligne" style="margin-top:6px">${prises.map(echapperHtml).join(" · ")}</div>` : ""}
    </div>` : "";

    const acces = [
        props.condition_acces,
        estVrai(props.gratuit) ? "Gratuit" : (props.gratuit === "False" ? "Payant" : null),
        estVrai(props.reservation) ? "Réservation obligatoire" : null
    ].filter(Boolean);
    const sectionAcces = acces.length ? `<div class="popup-fiche-section">
        <div class="popup-fiche-section-titre"><i class="fa-solid fa-circle-check"></i>Accès</div>
        <div class="popup-fiche-ligne">${acces.map(echapperHtml).join(" · ")}</div>
    </div>` : "";

    const contacts = construireContacts({
        ...props,
        phone: props.telephone_operateur || null,
        email: (props.contact_operateur || "").includes("@") ? props.contact_operateur : null
    });
    const lignesHoraires = construireLignesHoraires(horaires);

    return `<div class="popup-fiche">
        <div class="popup-fiche-entete">
            <div class="popup-fiche-icon" style="background:${PALETTE.terracotta}"><i class="fa-solid fa-charging-station"></i></div>
            <div class="popup-fiche-titre-wrap">
                <div class="popup-fiche-tag" style="color:${PALETTE.terracotta}">Borne de recharge</div>
                <div class="popup-fiche-titre">${echapperHtml(nom)}</div>
                ${props.adresse_station ? `<div class="popup-fiche-adresse">${echapperHtml(props.adresse_station)}</div>` : ""}
                ${enseigne ? `<div class="popup-fiche-puce" style="color:${PALETTE.terracotta}"><i class="fa-solid fa-building"></i>${echapperHtml(enseigne)}</div>` : ""}
            </div>
            ${construireBadgeOuvert(horaires)}
        </div>
        ${recharge}${sectionAcces}
        ${contacts.length ? `<div class="popup-fiche-section"><div class="popup-fiche-section-titre">Contact</div><div class="popup-fiche-contacts">${contacts.join("")}</div></div>` : ""}
        ${lignesHoraires ? `<div class="popup-fiche-section"><div class="popup-fiche-section-titre">Horaires</div>${lignesHoraires}</div>` : ""}
    </div>`;
}

/* Aires de covoiturage. */
function construirePopupCovoiturage(props) {
    const nom = premierChampValide(props, ["nom_lieu", "id_local"]) || "Aire de covoiturage";
    const adresse = [props.ad_lieu, props.com_lieu].filter(Boolean).join(" · ");
    const places = [
        props.nbre_pl ? `${props.nbre_pl} place${props.nbre_pl > 1 ? "s" : ""}` : "",
        props.nbre_pmr ? `dont ${props.nbre_pmr} PMR` : ""
    ].filter(Boolean).join(" ");
    const infos = [
        props.lumiere === true ? "Éclairée" : (props.lumiere === false ? "Non éclairée" : null),
        props.proprio ? `Gérée par ${props.proprio}` : null
    ].filter(Boolean);

    return `<div class="popup-fiche">
        <div class="popup-fiche-entete">
            <div class="popup-fiche-icon" style="background:${PALETTE.riviere}"><i class="fa-solid fa-car"></i></div>
            <div class="popup-fiche-titre-wrap">
                <div class="popup-fiche-tag" style="color:${PALETTE.riviere}">Aire de covoiturage</div>
                <div class="popup-fiche-titre">${echapperHtml(nom)}</div>
                ${adresse ? `<div class="popup-fiche-adresse">${echapperHtml(adresse)}</div>` : ""}
            </div>
            ${typeof props.ouvert === "boolean" ? `<span class="popup-fiche-badge ${props.ouvert ? "ouvert" : "ferme"}"><span></span>${props.ouvert ? "Ouverte" : "Fermée"}</span>` : ""}
        </div>
        ${places ? `<div class="popup-fiche-section"><div class="popup-fiche-section-titre"><i class="fa-solid fa-square-parking"></i>Places</div><div class="popup-fiche-ligne">${echapperHtml(places)}</div></div>` : ""}
        ${infos.length ? `<div class="popup-fiche-section"><div class="popup-fiche-ligne">${infos.map(echapperHtml).join(" · ")}</div></div>` : ""}
        ${props.comm ? `<div class="popup-fiche-section"><div class="popup-fiche-precision">${echapperHtml(props.comm)}</div></div>` : ""}
    </div>`;
}

/* Marchés : très peu de champs réellement renseignés dans la donnée
   OSM (la plupart des clés du flux sont vides pour ce territoire),
   horaires parfois hors des motifs courants (ex. "week 01,03 Fr
   17:00-20:00", une périodicité par semaine que parserHorairesOsm ne
   couvre pas) : dans ce cas le texte brut est affiché plutôt que rien,
   c'est toujours plus utile qu'une fiche vide. */
function construirePopupMarche(props) {
    const horaires = parserHorairesOsm(props.opening_hours);
    const lignesHoraires = construireLignesHoraires(horaires);
    const nom = premierChampValide(props, ["name"]) || "Marché";

    return `<div class="popup-fiche">
        <div class="popup-fiche-entete">
            <div class="popup-fiche-icon" style="background:${PALETTE.feuille}"><i class="fa-solid fa-store"></i></div>
            <div class="popup-fiche-titre-wrap">
                <div class="popup-fiche-tag" style="color:${PALETTE.feuille}">Marché</div>
                <div class="popup-fiche-titre">${echapperHtml(nom)}</div>
            </div>
            ${construireBadgeOuvert(horaires)}
        </div>
        ${lignesHoraires
            ? `<div class="popup-fiche-section"><div class="popup-fiche-section-titre">Horaires</div>${lignesHoraires}</div>`
            : (props.opening_hours ? `<div class="popup-fiche-section"><div class="popup-fiche-precision">${echapperHtml(props.opening_hours)}</div></div>` : "")}
    </div>`;
}

/* Aires de jeux. */
function construirePopupAireJeu(props) {
    const horaires = parserHorairesOsm(props.opening_hours);
    const nom = premierChampValide(props, ["name"]) || "Aire de jeux";
    const infos = [
        (props.min_age || props.max_age) ? `${props.min_age || 0} - ${props.max_age || "?"} ans` : null,
        props.surface ? `${props.surface} m²` : null,
        props.indoor === true ? "Intérieur" : (props.indoor === false ? "Extérieur" : null),
        props.fee === true ? "Payant" : (props.fee === false ? "Gratuit" : null),
        LABELS_ACCESSIBILITE[props.wheelchair] || null
    ].filter(Boolean);

    return `<div class="popup-fiche">
        <div class="popup-fiche-entete">
            <div class="popup-fiche-icon" style="background:${PALETTE.terracotta}"><i class="fa-solid fa-child-reaching"></i></div>
            <div class="popup-fiche-titre-wrap">
                <div class="popup-fiche-tag" style="color:${PALETTE.terracotta}">Aire de jeux</div>
                <div class="popup-fiche-titre">${echapperHtml(nom)}</div>
                ${props.com_nom ? `<div class="popup-fiche-adresse">${echapperHtml(props.com_nom)}</div>` : ""}
                ${props.operator ? `<div class="popup-fiche-puce" style="color:${PALETTE.terracotta}"><i class="fa-solid fa-building"></i>Gérée par ${echapperHtml(props.operator)}</div>` : ""}
            </div>
            ${construireBadgeOuvert(horaires)}
        </div>
        ${infos.length ? `<div class="popup-fiche-section"><div class="popup-fiche-ligne">${infos.map(echapperHtml).join(" · ")}</div></div>` : ""}
    </div>`;
}

/* Équipements sportifs : "type" (leisure OSM) et "sport" sont des
   valeurs anglaises en anglais brut dans la donnée — traduites via un
   petit dictionnaire des valeurs réellement présentes sur ce
   territoire, avec un repli qui met juste une majuscule pour les
   valeurs non prévues plutôt que rien. */
const LABELS_EQUIPEMENT_SPORTIF = {
    pitch: "Terrain de sport", sports_centre: "Centre sportif", track: "Piste",
    swimming_pool: "Piscine", horse_riding: "Centre équestre",
    recreation_ground: "Terrain de loisirs", fitness_station: "Station de fitness"
};
const LABELS_SPORT = {
    soccer: "Football", boules: "Boules / pétanque", tennis: "Tennis", multi: "Multisports",
    swimming: "Natation", basketball: "Basketball", table_tennis: "Tennis de table",
    athletics: "Athlétisme", equestrian: "Équitation", running: "Course à pied",
    handball: "Handball", billiards: "Billard", skateboard: "Skateboard",
    volleyball: "Volleyball", cycling: "Cyclisme", motocross: "Motocross",
    ultralight_aviation: "Aviation légère (ULM)"
};
/* Certaines valeurs OSM combinent plusieurs sports sur un même terrain
   ("basketball;handball;soccer" - vérifié en conditions réelles sur ce
   territoire) : traduit chaque partie séparément plutôt que d'afficher
   la valeur brute non reconnue dans son ensemble. */
function labelSport(valeurBrute) {
    if (!valeurBrute) return null;
    return String(valeurBrute).split(";").map(v => LABELS_SPORT[v.trim()] || capitaliserPremiere(v.trim())).join(" / ");
}
function construirePopupEquipementSportif(props) {
    const typeLabel = LABELS_EQUIPEMENT_SPORTIF[props.type] || "Équipement sportif";
    const sportLabel = labelSport(props.sport);
    const nom = premierChampValide(props, ["name"]) || sportLabel || typeLabel;
    const horaires = parserHorairesOsm(props.opening_hours);
    const infos = [sportLabel && nom !== sportLabel ? sportLabel : null, LABELS_ACCESSIBILITE[props.wheelchair] || null].filter(Boolean);

    return `<div class="popup-fiche">
        <div class="popup-fiche-entete">
            <div class="popup-fiche-icon" style="background:${PALETTE.riviere}"><i class="fa-solid fa-futbol"></i></div>
            <div class="popup-fiche-titre-wrap">
                <div class="popup-fiche-tag" style="color:${PALETTE.riviere}">${echapperHtml(typeLabel)}</div>
                <div class="popup-fiche-titre">${echapperHtml(nom)}</div>
                ${props.com_nom ? `<div class="popup-fiche-adresse">${echapperHtml(props.com_nom)}</div>` : ""}
                ${props.operator ? `<div class="popup-fiche-puce" style="color:${PALETTE.riviere}"><i class="fa-solid fa-building"></i>Géré par ${echapperHtml(props.operator)}</div>` : ""}
            </div>
            ${construireBadgeOuvert(horaires)}
        </div>
        ${infos.length ? `<div class="popup-fiche-section"><div class="popup-fiche-ligne">${infos.map(echapperHtml).join(" · ")}</div></div>` : ""}
    </div>`;
}

/* Petite enfance (assistants maternels) : téléphone/mail portent un
   retour à la ligne de tête dans la donnée source ("\n06 40...") — nettoyés
   à l'affichage plutôt que de le laisser polluer le lien tel:/mailto:. */
function construirePopupPetiteEnfance(props) {
    const nom = props.nom || "Assistant maternel";
    const contacts = construireContacts({
        ...props,
        phone: props.telephone ? props.telephone.trim() : null,
        email: props.mail ? props.mail.trim() : null,
        website: props.ficheCAF || null
    });

    return `<div class="popup-fiche">
        <div class="popup-fiche-entete">
            <div class="popup-fiche-icon" style="background:${PALETTE.terracotta}"><i class="fa-solid fa-baby"></i></div>
            <div class="popup-fiche-titre-wrap">
                <div class="popup-fiche-tag" style="color:${PALETTE.terracotta}">${echapperHtml(props.type || "Petite enfance")}</div>
                <div class="popup-fiche-titre">${echapperHtml(nom)}</div>
                ${props.adresse ? `<div class="popup-fiche-adresse">${echapperHtml(props.adresse)}</div>` : ""}
                ${props.precision ? `<div class="popup-fiche-precision">${echapperHtml(props.precision)}</div>` : ""}
            </div>
        </div>
        ${contacts.length ? `<div class="popup-fiche-section"><div class="popup-fiche-section-titre">Contact</div><div class="popup-fiche-contacts">${contacts.join("")}</div></div>` : ""}
    </div>`;
}

/* Écoles. Clés accentuées : la vraie donnée (education.geojson) porte
   "élémentaire"/"collège"/"lycée" avec accents (vérifié en conditions
   réelles) - sans ça la plupart des entrées ratent la table et
   retombent sur capitaliserPremiere(type_fr) juste en dessous (résultat
   visuellement identique par coïncidence, mais la table ne servait à
   rien pour ces trois types). */
const LABELS_TYPE_ECOLE = { primaire: "École primaire", maternelle: "École maternelle", "élémentaire": "École élémentaire", "collège": "Collège", "lycée": "Lycée", SEGPA: "SEGPA" };
function construirePopupEcole(props) {
    const typeLabel = LABELS_TYPE_ECOLE[props.type_fr] || (props.type_fr ? capitaliserPremiere(props.type_fr) : "École");
    const nom = premierChampValide(props, ["name"]) || typeLabel;

    return `<div class="popup-fiche">
        <div class="popup-fiche-entete">
            <div class="popup-fiche-icon" style="background:${PALETTE.terracotta}"><i class="fa-solid fa-graduation-cap"></i></div>
            <div class="popup-fiche-titre-wrap">
                <div class="popup-fiche-tag" style="color:${PALETTE.terracotta}">${echapperHtml(typeLabel)}</div>
                <div class="popup-fiche-titre">${echapperHtml(nom)}</div>
                ${props.com_nom ? `<div class="popup-fiche-adresse">${echapperHtml(props.com_nom)}</div>` : ""}
            </div>
            ${props.statut ? `<span class="popup-fiche-badge info">${echapperHtml(capitaliserPremiere(props.statut))}</span>` : ""}
        </div>
    </div>`;
}

/* Défibrillateurs : "2000-01-01" en date de dernière maintenance est
   une valeur-sentinelle du jeu de données (huit enregistrements
   l'ont, exactement la même date ronde) plutôt qu'une vraie date
   connue — traitée comme absente à l'affichage. */
function construirePopupDae(props) {
    const nom = props.c_nom && props.c_nom !== "DAE" ? props.c_nom : "Défibrillateur";
    const adresse = [[props.c_adr_num, props.c_adr_voie].filter(Boolean).join(" "), props.c_com_cp, props.c_com_nom].filter(Boolean).join(" · ");
    const enService = props.c_etat_fonct === "En fonctionnement";
    const infos = [props.c_acc ? `Accès ${props.c_acc.toLowerCase()}` : null, props.c_acc_complt || null].filter(Boolean);
    const maintenance = (props.c_dermnt && props.c_dermnt !== "2000-01-01") ? formaterDateSeule(props.c_dermnt) : null;

    return `<div class="popup-fiche">
        <div class="popup-fiche-entete">
            <div class="popup-fiche-icon" style="background:#8E4458"><i class="fa-solid fa-heart-pulse"></i></div>
            <div class="popup-fiche-titre-wrap">
                <div class="popup-fiche-tag" style="color:#8E4458">Défibrillateur</div>
                <div class="popup-fiche-titre">${echapperHtml(nom)}</div>
                ${adresse ? `<div class="popup-fiche-adresse">${echapperHtml(adresse)}</div>` : ""}
            </div>
            ${props.c_etat_fonct ? `<span class="popup-fiche-badge ${enService ? "ouvert" : "ferme"}"><span></span>${echapperHtml(props.c_etat_fonct)}</span>` : ""}
        </div>
        ${infos.length ? `<div class="popup-fiche-section"><div class="popup-fiche-ligne">${infos.map(echapperHtml).join(" · ")}</div></div>` : ""}
        ${maintenance ? `<div class="popup-fiche-section"><div class="popup-fiche-precision"><i class="fa-regular fa-clock"></i> Dernière maintenance le ${echapperHtml(maintenance)}</div></div>` : ""}
        <div class="popup-fiche-urgence">
            <div class="popup-fiche-urgence-titre">🚨 En cas d'arrêt cardiaque</div>
            <div class="popup-fiche-urgence-etape"><span>📞</span><span>Appelez immédiatement les secours (15 ou 112).</span></div>
            <div class="popup-fiche-urgence-etape"><span>❤️</span><span>Commencez un massage cardiaque.</span></div>
            <div class="popup-fiche-urgence-etape"><span>⚡</span><span>Demandez à quelqu'un d'aller chercher ce défibrillateur.</span></div>
            <div class="popup-fiche-urgence-etape"><span>🔊</span><span>Allumez-le et suivez ses instructions vocales.</span></div>
        </div>
    </div>`;
}

/* Monuments protégés (base Mérimée, ministère de la Culture) : source
   de données inhabituellement riche par rapport aux autres couches OSM/
   flux publics du site (~90 champs par édifice), mais très inégalement
   renseignée d'un édifice à l'autre - vérifié sur les 41 édifices réels
   du territoire avant de choisir quels champs afficher : description_de
   _l_edifice (2/41 renseignés) et historique (12/41) restent minoritaires
   mais assez informatifs quand présents pour valoir une section dédiée ;
   à l'inverse, matériaux/état de conservation/éléments remarquables
   (0/41 partout) ne sont pas montrés, une section vide n'apportant rien.
   "copyright" est un pavé légal systématique (pas une info sur
   l'édifice) volontairement jamais affiché. */

/* "classé MH" est une protection plus forte et plus rare qu'"inscrit MH"
   (droit du patrimoine français) : distingués par la couleur du badge
   plutôt qu'une même couleur "info" indifférenciée. */
function couleurProtectionMH(typologie) {
    return typologie && /class/i.test(typologie) ? "#8E4458" : "#8A7F78";
}

/* "2020/07/03 : inscrit MH" (parfois avec espace insécable avant ":")
   -> "03/07/2020 — Inscrit MH". Repli sur le texte brut si le format ne
   correspond pas à ce schéma (pas garanti à 100% sur toute la base
   nationale, mais vérifié sur les 41 édifices réels du territoire). */
function formaterDateProtectionMH(texte) {
    if (!texte) return null;
    const m = String(texte).match(/^(\d{4})\/(\d{2})\/(\d{2})\s*:\s*(.+)$/);
    if (!m) return capitaliserPremiere(texte);
    const [, annee, mois, jour, reste] = m;
    return `${jour}/${mois}/${annee} — ${capitaliserPremiere(reste.trim())}`;
}

/* "19e siècle;19e siècle" (doublon constaté sur plusieurs édifices réels
   du territoire, campagne principale = campagne secondaire dans la
   source) -> "19e siècle" : dédoublonné avant affichage plutôt que
   répété tel quel, sans quoi ça ressemble à une coquille du site. */
function listeSiecles(texte) {
    if (!texte) return null;
    const valeurs = [...new Set(String(texte).split(";").map(v => v.trim()).filter(Boolean))];
    return valeurs.join(", ") || null;
}

/* Contrairement à lien_vers_la_base_archiv_mh (toujours une seule URL),
   lien_vers_la_base_palissy porte souvent PLUSIEURS URLs jointes par
   ";" (un lien par objet mobilier protégé rattaché à l'édifice - jusqu'à
   21 sur un seul édifice du territoire) : les concaténer en un seul
   <a href> casserait le lien. Affiche au plus 3 liens cliquables, le
   reste en simple texte plutôt que de faire exploser la hauteur de la
   fiche pour un édifice à la liste inhabituellement longue. */
function liensPalissy(champ) {
    if (!champ) return [];
    const urls = [...new Set(String(champ).split(";").map(u => u.trim()).filter(Boolean))];
    const max = 3;
    const visibles = urls.slice(0, max);
    const liens = visibles.map((url, i) =>
        `<a class="popup-fiche-contact" href="${echapperHtml(url)}" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-palette"></i>${urls.length > 1 ? `Objet protégé n°${i + 1}` : "Objets & décors"} (base Palissy)</a>`
    );
    const reste = urls.length - visibles.length;
    if (reste > 0) {
        liens.push(`<div class="popup-fiche-precision">+ ${reste} autre${reste > 1 ? "s" : ""} objet${reste > 1 ? "s" : ""} protégé${reste > 1 ? "s" : ""} référencé${reste > 1 ? "s" : ""} sur la base Palissy</div>`);
    }
    return liens;
}

function construirePopupMonument(props) {
    const nom = premierChampValide(props, ["titre_editorial_de_la_notice", "denomination_de_l_edifice", "autre_appellation_de_l_edifice"]) || "Monument protégé";
    const typeEdifice = props.denomination_de_l_edifice ? capitaliserPremiere(props.denomination_de_l_edifice) : null;
    const protectionTexte = premierChampValide(props, ["typologie_de_la_protection", "nature_de_la_protection"]);
    const protection = protectionTexte ? capitaliserPremiere(protectionTexte) : null;
    const couleurBadge = couleurProtectionMH(protectionTexte);
    const lieu = [props.lieudit, props.adresse_forme_index].filter(Boolean).join(", ");

    const infos = [
        props.domaine ? capitaliserPremiere(props.domaine) : null,
        listeSiecles(props.format_abrege_du_siecle_de_construction || props.siecle_de_la_campagne_principale_de_construction),
        props.statut_juridique_de_l_edifice ? capitaliserPremiere(props.statut_juridique_de_l_edifice) : null
    ].filter(Boolean);

    const description = tronquerTexte(props.description_de_l_edifice, 380);
    const historique = tronquerTexte(props.historique, 380);
    const dateProtection = formaterDateProtectionMH(props.date_et_typologie_de_la_protection);
    const precisionProtection = tronquerTexte(props.precision_de_la_protection, 260);

    const liens = [];
    if (props.lien_vers_la_base_archiv_mh) {
        liens.push(`<a class="popup-fiche-contact" href="${echapperHtml(props.lien_vers_la_base_archiv_mh)}" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-book-open"></i>Notice complète (base Mérimée)</a>`);
    }
    liens.push(...liensPalissy(props.lien_vers_la_base_palissy));

    return `<div class="popup-fiche">
        <div class="popup-fiche-entete">
            <div class="popup-fiche-icon" style="background:#8A7F78"><i class="fa-solid fa-monument"></i></div>
            <div class="popup-fiche-titre-wrap">
                <div class="popup-fiche-tag" style="color:#8A7F78">${echapperHtml(typeEdifice || "Monument historique")}</div>
                <div class="popup-fiche-titre">${echapperHtml(nom)}</div>
                ${(lieu || props.commune_forme_index) ? `<div class="popup-fiche-adresse">${echapperHtml([lieu, props.commune_forme_index].filter(Boolean).join(" · "))}</div>` : ""}
            </div>
            ${protection ? `<span class="popup-fiche-badge info" style="color:${couleurBadge};background:${couleurBadge}1A">${echapperHtml(protection)}</span>` : ""}
        </div>
        ${infos.length ? `<div class="popup-fiche-section"><div class="popup-fiche-ligne">${infos.map(echapperHtml).join(" · ")}</div></div>` : ""}
        ${description ? `<div class="popup-fiche-section"><div class="popup-fiche-section-titre">Description</div><div class="popup-fiche-precision">${echapperHtml(description)}</div></div>` : ""}
        ${historique ? `<div class="popup-fiche-section"><div class="popup-fiche-section-titre">Historique</div><div class="popup-fiche-precision">${echapperHtml(historique)}</div></div>` : ""}
        ${dateProtection || precisionProtection ? `<div class="popup-fiche-section">
            <div class="popup-fiche-section-titre">Protection</div>
            ${dateProtection ? `<div class="popup-fiche-ligne">${echapperHtml(dateProtection)}</div>` : ""}
            ${precisionProtection ? `<div class="popup-fiche-precision">${echapperHtml(precisionProtection)}</div>` : ""}
        </div>` : ""}
        ${liens.length ? `<div class="popup-fiche-section"><div class="popup-fiche-contacts">${liens.join("")}</div></div>` : ""}
        ${(props.cadastre || props.reference) ? `<div class="popup-fiche-section"><div class="popup-fiche-precision">${[
            props.cadastre ? `Référence cadastrale : ${echapperHtml(props.cadastre)}` : null,
            props.reference ? `Référence Mérimée : ${echapperHtml(props.reference)}` : null
        ].filter(Boolean).join(" · ")}</div></div>` : ""}
    </div>`;
}

/* Randonnées. */
/* nwn/rwn/lwn/iwn : préfixe "w" (walking) contrairement à ncn/rcn/lcn/icn
   (préfixe "c", cycling) - schéma réseau OSM différent d'un mode à
   l'autre, malgré la même échelle national/régional/local/international. */
const LABELS_RESEAU_RANDONNEE = {
    iwn: "Itinéraire international", nwn: "Itinéraire national",
    rwn: "Itinéraire régional", lwn: "Itinéraire local"
};
function construirePopupRandonnee(props) {
    const duree = formaterDureeHeures(props.dureeEstim);
    const infos = [
        typeof props.distance === "number" ? `${props.distance} km` : null,
        duree ? `${duree} environ` : null,
        typeof props.denivelePo === "number" ? `+${Math.round(props.denivelePo)} m` : null,
        typeof props.deniveleNe === "number" ? `-${Math.round(Math.abs(props.deniveleNe))} m` : null
    ].filter(Boolean);
    const nom = props.name || (props.id ? "Circuit " + props.id : "Circuit de randonnée");
    const reseau = LABELS_RESEAU_RANDONNEE[props.network] || null;

    return `<div class="popup-fiche">
        <div class="popup-fiche-entete">
            <div class="popup-fiche-icon" style="background:${PALETTE.feuille}"><i class="fa-solid fa-person-hiking"></i></div>
            <div class="popup-fiche-titre-wrap">
                <div class="popup-fiche-tag" style="color:${PALETTE.feuille}">${echapperHtml(reseau || "Randonnée")}</div>
                <div class="popup-fiche-titre">${echapperHtml(nom)}</div>
            </div>
        </div>
        ${infos.length ? `<div class="popup-fiche-section"><div class="popup-fiche-ligne">${infos.join(" · ")}</div></div>` : ""}
    </div>`;
}

/* Points remarquables de la forêt de Bercé (voir config.js pour
   categoriePointRemarquableBerce/le flux Overpass + fichier manuel). */
function construirePopupPointRemarquableBerce(props) {
    const cat = categoriePointRemarquableBerce(props);
    const nom = premierChampValide(props, ["name"]) || cat.label;
    const infos = [
        /* Nom binomial (genre + espèce) : seule la première lettre se
           met en majuscule (convention botanique), pas chaque mot comme
           capitaliserMots le ferait ("Quercus Petraea" serait incorrect). */
        props.species ? capitaliserPremiere(props.species) : null,
        props.circumference ? `Circonférence ${props.circumference} m` : null,
        props.height ? `Hauteur ${props.height} m` : null
    ].filter(Boolean);
    const description = (props.description || "").trim();

    return `<div class="popup-fiche">
        <div class="popup-fiche-entete">
            <div class="popup-fiche-icon" style="background:${cat.color}"><i class="${cat.icon}"></i></div>
            <div class="popup-fiche-titre-wrap">
                <div class="popup-fiche-tag" style="color:${cat.color}">${echapperHtml(cat.label)}</div>
                <div class="popup-fiche-titre">${echapperHtml(nom)}</div>
            </div>
        </div>
        ${infos.length ? `<div class="popup-fiche-section"><div class="popup-fiche-ligne">${infos.map(echapperHtml).join(" · ")}</div></div>` : ""}
        ${description ? `<div class="popup-fiche-section"><div class="popup-fiche-precision">${echapperHtml(description)}</div></div>` : ""}
    </div>`;
}

/* Arrêts de bus ALÉOP. */
function construirePopupArretBus(props) {
    const nom = premierChampValide(props, ["name"]) || "Arrêt de bus";
    const accessibilite = LABELS_ACCESSIBILITE_BUS[props.wheelchair_boarding] || null;

    return `<div class="popup-fiche">
        <div class="popup-fiche-entete">
            <div class="popup-fiche-icon" style="background:${PALETTE.riviere}"><i class="fa-solid fa-bus"></i></div>
            <div class="popup-fiche-titre-wrap">
                <div class="popup-fiche-tag" style="color:${PALETTE.riviere}">Arrêt de bus (ALÉOP)</div>
                <div class="popup-fiche-titre">${echapperHtml(nom)}</div>
            </div>
        </div>
        ${accessibilite ? `<div class="popup-fiche-section"><div class="popup-fiche-ligne">${echapperHtml(accessibilite)}</div></div>` : ""}
        ${props.id ? `<div class="popup-fiche-section horaires-aleop" data-arret="${echapperHtml(props.id)}"><div class="popup-fiche-precision">Chargement des horaires…</div></div>` : ""}
    </div>`;
}

/* Prochains départs d'un arrêt Aléop, écrits dans la fiche à son ouverture (voir js/map.js). */
const JOURS_SEMAINE = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
function remplirHorairesAleop(element) {
    const arret = element.dataset.arret;
    chargerHorairesAleop().then(horaires => {
        const res = prochainsDepartsAleop(horaires, arret);
        if (!res) {
            element.innerHTML = `<div class="popup-fiche-precision">Pas d'horaires publiés pour cet arrêt (souvent un arrêt de car scolaire seulement). <a href="https://aleop.paysdelaloire.fr/" target="_blank" rel="noopener">aleop.paysdelaloire.fr</a></div>`;
            return;
        }
        if (!res.departs.length) {
            element.innerHTML = `<div class="popup-fiche-precision">Aucun car prévu dans les 7 prochains jours (vacances ou fin de service).</div>`;
            return;
        }
        const quand = res.decalage === 0 ? "Prochains départs aujourd'hui" : res.decalage === 1 ? "Prochains départs demain" : `Prochains départs ${JOURS_SEMAINE[res.jour.getDay()]} ${res.jour.getDate()}`;
        const lignes = res.departs.map(([heure, ligne, direction]) => {
            const couleur = (horaires.lignes || {})[ligne] || PALETTE.riviere;
            return `<div class="popup-fiche-jour"><span><b style="display:inline-block;min-width:3.2em;padding:0 6px;margin-right:6px;border-radius:6px;background:${couleur};color:#fff;text-align:center">${echapperHtml(ligne)}</b>vers ${echapperHtml(direction)}</span><strong>${echapperHtml(heure.replace(":", " h "))}</strong></div>`;
        }).join("");
        element.innerHTML = `<div class="popup-fiche-section-titre">${quand}</div>${lignes}
            <div class="popup-fiche-precision">Horaires prévus par la Région (pas le temps réel) : en cas de grève, de neige ou de travaux, vérifiez sur <a href="https://aleop.paysdelaloire.fr/" target="_blank" rel="noopener">aleop.paysdelaloire.fr</a> ou au 09 69 39 14 14.</div>`;
    });
}

/* Lignes ALÉOP : couleur reprise de la ligne réelle (route_color, un
   "rgb(r,g,b)" côté GTFS) plutôt qu'une couleur fixe, pour que la
   popup corresponde visuellement à la ligne tracée sur la carte. */
function construirePopupLigneBus(props) {
    const couleur = couleurDepuisRgb(props.route_color) || PALETTE.riviere;
    const nom = props.route_short_name ? `Ligne ${props.route_short_name}` : "Ligne ALÉOP";

    return `<div class="popup-fiche">
        <div class="popup-fiche-entete">
            <div class="popup-fiche-icon" style="background:${couleur}"><i class="fa-solid fa-route"></i></div>
            <div class="popup-fiche-titre-wrap">
                <div class="popup-fiche-tag" style="color:${couleur}">Ligne ALÉOP</div>
                <div class="popup-fiche-titre">${echapperHtml(nom)}</div>
                ${props.route_long_name ? `<div class="popup-fiche-adresse">${echapperHtml(props.route_long_name)}</div>` : ""}
            </div>
        </div>
    </div>`;
}

/* Prix immobilier par commune : "commune" ne porte que le code INSEE
   dans ce fichier, pas le nom — retrouvé via COMMUNES_TERRITOIRE
   (config.js) plutôt que d'afficher un code à 5 chiffres. Couleur
   reprise de couleurPrix (layers.js), la même échelle que la
   choroplethe de cette couche sur la carte. */
function construirePopupPrixCommune(props) {
    const nom = COMMUNES_TERRITOIRE[props.commune] || props.commune;
    const couleur = couleurPrix(props.prix_m2_median);

    return `<div class="popup-fiche">
        <div class="popup-fiche-entete">
            <div class="popup-fiche-icon" style="background:${couleur}"><i class="fa-solid fa-house-chimney"></i></div>
            <div class="popup-fiche-titre-wrap">
                <div class="popup-fiche-tag" style="color:${couleur}">Prix immobilier</div>
                <div class="popup-fiche-titre">${echapperHtml(nom)}</div>
                ${props.periode ? `<div class="popup-fiche-adresse">${echapperHtml(props.periode)}</div>` : ""}
            </div>
        </div>
        <div class="popup-fiche-section">
            <div class="popup-fiche-ligne">Prix médian : ${props.prix_median ? Math.round(props.prix_median).toLocaleString("fr-FR") + " €" : "—"}</div>
            <div class="popup-fiche-ligne">Prix/m² médian : ${props.prix_m2_median ? Math.round(props.prix_m2_median).toLocaleString("fr-FR") + " €/m²" : "—"}</div>
            ${props.prix_m2_maison_median ? `<div class="popup-fiche-ligne">Prix/m² (maisons) : ${Math.round(props.prix_m2_maison_median).toLocaleString("fr-FR")} €/m²</div>` : ""}
            ${props.nb_ventes ? `<div class="popup-fiche-ligne">${props.nb_ventes} ventes sur la période</div>` : ""}
        </div>
    </div>`;
}

/* "Mon territoire en chiffres" (démographie INSEE) : extrait Insee -
   Statistiques locales fourni par l'utilisatrice pour les 24 communes
   (voir couches/urbanisme/demographie_communes.geojson). Chaque ligne
   reste strictement conditionnelle à la présence du champ correspondant
   plutôt que de supposer que l'extrait couvre systématiquement tous les
   indicateurs (les tranches d'âge ou la vacance des logements, par
   exemple, ne sont pas dans tous les extraits Insee). */
function construirePopupDemographie(props) {
    const nom = premierChampValide(props, ["commune_nom", "commune"]) || "Commune";
    /* Couleur fixe (terracotta, déjà la couleur déclarée pour cette
       couche dans config.js) plutôt que couleurPopulation(), dont les
       teintes les plus claires (petites communes) sont illisibles en
       texte/icône sur fond blanc - couleurPopulation() reste pertinente
       pour l'aplat de la choroplèthe sur la carte (une grande zone
       remplie n'a pas ce problème de contraste), mais pas ici. */
    const couleur = PALETTE.terracotta;
    /* evolution_annuelle_2017_2023 : taux ANNUEL moyen (Insee), pas une
       variation cumulée sur 10 ans - étiqueté avec sa vraie période
       plutôt que de laisser deviner ou d'afficher "sur 10 ans" comme une
       ancienne version le faisait (avant d'avoir de vraies données). */
    const evolution = typeof props.evolution_annuelle_2017_2023 === "number" ? props.evolution_annuelle_2017_2023 : null;

    const lignes = [
        typeof props.population === "number"
            ? `<div class="popup-fiche-ligne"><i class="fa-solid fa-people-group"></i> ${props.population.toLocaleString("fr-FR")} habitants${evolution !== null ? ` <span class="popup-fiche-precision">(${evolution > 0 ? "+" : ""}${evolution}%/an en moyenne 2017-2023)</span>` : ""}</div>`
            : null,
        (typeof props.part_moins_25 === "number" || typeof props.part_25_64 === "number" || typeof props.part_65_plus === "number")
            ? `<div class="popup-fiche-ligne"><i class="fa-solid fa-child-reaching"></i> ${[
                typeof props.part_moins_25 === "number" ? `${props.part_moins_25}% de moins de 25 ans` : null,
                typeof props.part_25_64 === "number" ? `${props.part_25_64}% de 25 à 64 ans` : null,
                typeof props.part_65_plus === "number" ? `${props.part_65_plus}% de 65 ans et +` : null
            ].filter(Boolean).join(" · ")}</div>`
            : null,
        typeof props.nb_logements === "number"
            ? `<div class="popup-fiche-ligne"><i class="fa-solid fa-house"></i> ${props.nb_logements.toLocaleString("fr-FR")} logements${typeof props.part_logements_vacants === "number" ? ` <span class="popup-fiche-precision">(dont ${props.part_logements_vacants}% vacants)</span>` : ""}</div>` : null,
        typeof props.revenu_median === "number"
            ? `<div class="popup-fiche-ligne"><i class="fa-solid fa-sack-dollar"></i> Revenu médian : ${Math.round(props.revenu_median).toLocaleString("fr-FR")} €/an</div>` : null,
        typeof props.nb_entreprises === "number"
            ? `<div class="popup-fiche-ligne"><i class="fa-solid fa-building"></i> ${props.nb_entreprises.toLocaleString("fr-FR")} établissements</div>` : null
    ].filter(Boolean);

    return `<div class="popup-fiche">
        <div class="popup-fiche-entete">
            <div class="popup-fiche-icon" style="background:${couleur}"><i class="fa-solid fa-chart-column"></i></div>
            <div class="popup-fiche-titre-wrap">
                <div class="popup-fiche-tag" style="color:${couleur}">Mon territoire en chiffres</div>
                <div class="popup-fiche-titre">${echapperHtml(nom)}</div>
            </div>
        </div>
        <div class="popup-fiche-section">
            ${lignes.length ? lignes.join("") : `<div class="popup-fiche-vide">Aucun indicateur disponible pour cette commune.</div>`}
        </div>
    </div>`;
}

/* Lots de chasse (forêt de Bercé) : dates en ISO "AAAA-MM-JJ" dans
   props.dates (null = pas encore publiées par l'ONF). Comparaison sur
   la date locale du jour en texte ISO pour éviter tout décalage de
   fuseau. */
const URL_CALENDRIER_CHASSE_ONF = "https://www.onf.fr/vivre-la-foret/foret-domaniale-pres-de-chez-moi/%2B%2Bcc%2B%2Bf09431s::jours-chasses-en-foret-domaniale-de-berce.html";
const IMAGE_CALENDRIER_CHASSE = "couches/chasse/calendrier_chasse_2026-2027.webp";
function construirePopupLotChasse(props) {
    const couleur = (typeof COULEURS_LOTS_CHASSE !== "undefined" && COULEURS_LOTS_CHASSE[props.lot]) || PALETTE.terracotta;
    const dates = parserValeur(props.dates);
    const liste = Array.isArray(dates) ? dates.slice().sort() : [];
    const auj = new Date();
    const iso = `${auj.getFullYear()}-${String(auj.getMonth() + 1).padStart(2, "0")}-${String(auj.getDate()).padStart(2, "0")}`;
    const fmt = d => capitaliserPremiere(new Date(d + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }));
    const aVenir = liste.filter(d => d >= iso);

    let corps;
    if (!liste.length) {
        corps = `<div class="popup-fiche-vide">Aucun jour de chasse publié à ce jour par l'ONF pour ce lot (calendrier encore partiel). Consultez régulièrement la page de l'ONF.</div>`;
    } else {
        corps = `
            ${liste.includes(iso) ? `<div class="popup-fiche-ligne"><i class="fa-solid fa-triangle-exclamation" style="color:#8E4458"></i> <strong>Chasse prévue aujourd'hui</strong></div>` : ""}
            <div class="popup-fiche-ligne"><i class="fa-regular fa-calendar"></i> ${aVenir.length ? `${liste.length} jour${liste.length > 1 ? "s" : ""} de chasse cette saison, dont ${aVenir.length} à venir` : `Saison terminée (${liste.length} jour${liste.length > 1 ? "s" : ""} de chasse)`}</div>
            ${aVenir.slice(0, 5).map(d => `<div class="popup-fiche-ligne"><i class="fa-solid fa-crosshairs"></i> ${echapperHtml(fmt(d))}</div>`).join("")}
            <details><summary>Toutes les dates (${liste.length})</summary>
                ${liste.map(d => `<div class="popup-fiche-ligne${d < iso ? " popup-fiche-precision" : ""}">${echapperHtml(fmt(d))}</div>`).join("")}
            </details>`;
    }

    return `<div class="popup-fiche">
        <div class="popup-fiche-entete">
            <div class="popup-fiche-icon" style="background:${couleur}"><i class="fa-solid fa-crosshairs"></i></div>
            <div class="popup-fiche-titre-wrap">
                <div class="popup-fiche-tag" style="color:${couleur}">Chasse collective · forêt de Bercé</div>
                <div class="popup-fiche-titre">${echapperHtml(props.nom || "Lot de chasse")} · saison ${echapperHtml(props.saison || "2026-2027")}</div>
            </div>
        </div>
        <div class="popup-fiche-section">${corps}</div>
        <div class="popup-fiche-section">
            <a class="popup-fiche-contact" href="${IMAGE_CALENDRIER_CHASSE}" target="_blank" rel="noopener noreferrer"><i class="fa-regular fa-image"></i>Voir l'affiche du calendrier</a>
            <a class="popup-fiche-contact" href="${URL_CALENDRIER_CHASSE_ONF}" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-arrow-up-right-from-square"></i>Calendrier officiel (ONF)</a>
        </div>
        <div class="popup-fiche-section"><div class="popup-fiche-precision">Dates indicatives de l'ONF (actions collectives à tir au grand gibier), susceptibles d'évoluer : restez attentif aux panneaux sur place.</div></div>
    </div>`;
}

/* Zonage PLUi : LABELS_PLUI (recherche.js) déjà utilisé par la
   recherche foncière et la fiche parcelle, réutilisé ici pour rester
   cohérent partout où un code de zone PLUi est affiché. */
function construirePopupZonePLUi(props) {
    const label = (typeof LABELS_PLUI !== "undefined" && LABELS_PLUI[props.typezone]) || props.typezone || "Zone";
    const couleur = (TYPES_PLUI.find(t => t.id === categoriePlui({ properties: props })) || {}).color || PALETTE.ardoise;

    return `<div class="popup-fiche">
        <div class="popup-fiche-entete">
            <div class="popup-fiche-icon" style="background:${couleur}"><i class="fa-solid fa-map"></i></div>
            <div class="popup-fiche-titre-wrap">
                <div class="popup-fiche-tag" style="color:${couleur}">Zonage PLUi</div>
                <div class="popup-fiche-titre">${echapperHtml(label)}</div>
                ${(props.libelong && props.libelong !== label) ? `<div class="popup-fiche-adresse">${echapperHtml(props.libelong)}</div>` : ""}
            </div>
        </div>
        ${props.urlfic ? `<div class="popup-fiche-section"><a class="popup-fiche-contact" href="${echapperHtml(props.urlfic)}" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-file-pdf"></i>Voir le règlement</a></div>` : ""}
    </div>`;
}

/* Aléa retrait-gonflement des argiles (RGA) : LABELS_RGA
   (recherche.js), même réutilisation que pour le zonage PLUi. */
const CONSEILS_RGA = {
    1: "Sol peu sensible au retrait-gonflement : des désordres restent possibles mais peu probables.",
    2: "Sol sensible : les périodes de sécheresse puis de pluie peuvent fissurer les fondations et abîmer les canalisations enterrées (eau, assainissement). Une étude de sol est obligatoire pour vendre un terrain constructible et pour construire une maison individuelle.",
    3: "Sol très sensible : le plus exposé aux fissures du bâti et aux casses de canalisations enterrées lors des sécheresses. Une étude de sol est obligatoire pour vendre un terrain constructible et pour construire une maison individuelle."
};
function construirePopupRga(props) {
    const label = (typeof LABELS_RGA !== "undefined" && LABELS_RGA[props.niveau]) || String(props.niveau);
    const couleur = (TYPES_RGA.find(t => t.id === categorieRga({ properties: props })) || TYPES_RGA[0]).color;
    const conseil = CONSEILS_RGA[props.niveau];

    return `<div class="popup-fiche">
        <div class="popup-fiche-entete">
            <div class="popup-fiche-icon" style="background:${couleur}"><i class="fa-solid fa-triangle-exclamation"></i></div>
            <div class="popup-fiche-titre-wrap">
                <div class="popup-fiche-tag" style="color:${couleur}">Retrait-gonflement des argiles</div>
                <div class="popup-fiche-titre">Aléa ${echapperHtml(label)}</div>
            </div>
        </div>
        ${props.surf_m2 ? `<div class="popup-fiche-section"><div class="popup-fiche-ligne">Zone concernée : ${(props.surf_m2 / 10000).toFixed(1).replace(".", ",")} ha</div></div>` : ""}
        ${conseil ? `<div class="popup-fiche-section"><div class="popup-fiche-ligne"><i class="fa-solid fa-house-crack"></i> ${echapperHtml(conseil)}</div></div>` : ""}
        <div class="popup-fiche-section">
            <a class="popup-fiche-contact" href="https://www.georisques.gouv.fr/risques/retrait-gonflement-des-argiles" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-arrow-up-right-from-square"></i>En savoir plus (Géorisques)</a>
            <a class="popup-fiche-contact" href="https://www.georisques.gouv.fr/" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-map-location-dot"></i>Consulter ma parcelle (Géorisques)</a>
        </div>
        <div class="popup-fiche-section"><div class="popup-fiche-precision">Cartographie nationale de l'aléa (BRGM/Géorisques) : indicatif, à l'échelle d'une zone, pas d'un terrain précis.</div></div>
    </div>`;
}

/* =========================================================
   POPUP VIGIEAU (restrictions sécheresse)
   Depuis la refonte vers l'API officielle par commune (voir le long
   commentaire dans js/config.js au-dessus de fetchPersonnaliseVigieau) :
   une feature = UNE COMMUNE (pas une zone unique comme avant), avec
   `properties.zones` = le tableau brut renvoyé par l'API pour son
   point de référence, une entrée par type d'eau concerné (SUP/AEP/SOU
   simultanément possibles) - la popup affiche donc une section par
   type plutôt qu'une seule zone, chacune avec son propre niveau (ils
   peuvent différer d'un type à l'autre pour une même commune).
   Champs réels par entrée de `zones` (vérifiés en conditions réelles
   via l'utilisatrice sur l'API officielle - schéma différent de
   l'ancien fichier national malgré un vocabulaire proche) : type
   ("AEP"/"SUP"/"SOU"), niveauGravite (chaîne, ex. "alerte" - voir
   niveauVigieau dans config.js, partagé avec la couleur du polygone
   pour que les deux ne puissent jamais diverger), departement (chaîne,
   ex. "72" - pas d'objet {code,nom} contrairement à l'ancien schéma),
   arrete ({cheminFichier, dateDebutValidite, dateFinValidite,
   cheminFichierArreteCadre} - cheminFichier est un lien PDF vers
   l'arrêté, pas de champ "numero" contrairement à l'ancien schéma),
   usages (tableau : nom, thematique, description, et un booléen
   concerneXxx par public concerné - particulier/entreprise/
   collectivite/exploitation).
   ========================================================= */
const LABELS_TYPE_EAU_VIGIEAU = { AEP: "Eau potable", SUP: "Eaux superficielles", SOU: "Eaux souterraines" };

/* Les zones peuvent porter plusieurs dizaines d'usages réglementés (23
   sur la zone testée) : trop pour les afficher toutes en clair sans
   noyer le reste de la popup. Repliées dans un <details> (natif,
   aucun JS supplémentaire nécessaire) et limitées à celles qui
   concernent les particuliers - public de ce site, les restrictions
   qui ne concernent que les exploitations agricoles ou l'irrigation
   professionnelle n'ont pas leur place ici. Le lien vers l'arrêté PDF
   reste le repli pour le détail complet, professionnel inclus. */
/* Regroupe les usages réglementés par thématique (champ réel
   "thematique", ex. "Arrosage", "Lavage"...) plutôt qu'une liste plate :
   retour direct de l'utilisatrice, 23 lignes nom+description empilées
   sans repère visuel étaient illisibles même repliées dans le <details>.
   Ordre de première apparition (pas un tri alphabétique arbitraire) pour
   rester stable et prévisible d'une zone à l'autre. */
function grouperRestrictionsParThematique(restrictions) {
    const groupes = {};
    const ordre = [];
    restrictions.forEach(r => {
        const cle = r.thematique || "Autres usages";
        if (!groupes[cle]) { groupes[cle] = []; ordre.push(cle); }
        groupes[cle].push(r);
    });
    return ordre.map(thematique => ({ thematique, items: groupes[thematique] }));
}

/* Une section par type d'eau (props.zones) plutôt qu'une popup unique :
   une commune peut être en "alerte" pour les eaux superficielles mais
   seulement en "vigilance" pour l'eau potable, par exemple - fusionner
   les deux en un seul niveau ferait perdre cette nuance réelle. */
function sectionZoneVigieau(zone) {
    const niveau = niveauVigieau({ properties: zone });
    const typeEau = LABELS_TYPE_EAU_VIGIEAU[zone.type] || zone.type;
    const arrete = zone.arrete || {};
    const usages = Array.isArray(zone.usages) ? zone.usages : [];
    const usagesParticulier = usages.filter(u => u.concerneParticulier);
    const groupesRestrictions = grouperRestrictionsParThematique(usagesParticulier);

    const infosArrete = arrete.dateDebutValidite ? `en vigueur depuis le ${formaterDateSeule(arrete.dateDebutValidite)}` : "";
    const lienArrete = arrete.cheminFichier
        ? `<a class="popup-fiche-contact" href="${echapperHtml(arrete.cheminFichier)}" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-file-pdf"></i>Voir l'arrêté complet</a>`
        : "";

    return `<div class="popup-fiche-section">
        <div class="popup-fiche-ligne"><strong style="color:${niveau.color}">${echapperHtml(typeEau)} — ${echapperHtml(niveau.label)}</strong>${infosArrete ? ` · ${echapperHtml(infosArrete)}` : ""}</div>
        ${lienArrete ? `<div class="popup-fiche-contacts">${lienArrete}</div>` : ""}
        ${usagesParticulier.length ? `<details class="popup-fiche-repliable">
            <summary><span>${usagesParticulier.length} usage(s) réglementé(s) pour les particuliers</span><i class="fa-solid fa-chevron-right"></i></summary>
            <div class="popup-fiche-repliable-liste">
                ${groupesRestrictions.map(g => `
                    <div class="popup-fiche-restriction-groupe">
                        <div class="popup-fiche-restriction-theme">${echapperHtml(g.thematique)}</div>
                        ${g.items.map(r => `
                            <div class="popup-fiche-restriction-item">
                                <div class="popup-fiche-jour"><span>${echapperHtml(r.nom)}</span></div>
                                ${r.description ? `<div class="popup-fiche-precision">${echapperHtml(r.description.trim())}</div>` : ""}
                            </div>
                        `).join("")}
                    </div>
                `).join("")}
            </div>
        </details>` : ""}
    </div>`;
}

function construirePopupVigieau(props) {
    const niveau = niveauVigieau({ properties: props });
    const zones = Array.isArray(props.zones) ? props.zones : [];
    const typesEau = zones.map(z => LABELS_TYPE_EAU_VIGIEAU[z.type] || z.type).filter(Boolean).join(" · ");

    return `<div class="popup-fiche">
        <div class="popup-fiche-entete">
            <div class="popup-fiche-icon" style="background:${niveau.color}"><i class="fa-solid fa-droplet-slash"></i></div>
            <div class="popup-fiche-titre-wrap">
                <div class="popup-fiche-tag" style="color:${niveau.color}">Restrictions sécheresse (Vigieau)</div>
                <div class="popup-fiche-titre">${echapperHtml(props.nom || "Commune")}</div>
                <div class="popup-fiche-adresse">${echapperHtml(typesEau)}</div>
            </div>
            <span class="popup-fiche-badge" style="background:${niveau.color}20;color:${niveau.color}">${echapperHtml(niveau.label)}</span>
        </div>
        ${zones.map(sectionZoneVigieau).join("")}
    </div>`;
}

/* =========================================================
   POPUP GÉNÉRIQUE — dernier repli pour toute couche sans fiche dédiée
   déclarant titleFields/subtitleFields dans config.js (aucune
   aujourd'hui - Vigieau, seule couche à l'avoir jamais utilisée, a
   maintenant sa propre fiche ci-dessus) : même habillage visuel
   (.popup-fiche) que les fiches sur mesure plutôt qu'un style à part
   (l'ancien .popup-geo) qui détonnait par rapport au reste du site -
   gardée en repli pour une future couche au schéma non garanti.
   ========================================================= */
/* Adresse géocodée par l'API Adresse (recherche unifiée, js/search.js) :
   pas de feature/couche du site à réutiliser, juste un point avec un
   libellé — reste dans l'habillage .popup-fiche pour rester cohérent
   avec le reste du site plutôt que d'avoir un style à part. */
function construirePopupAdresse(titre, lat, lon) {
    return `<div class="popup-fiche">
        <div class="popup-fiche-entete">
            <div class="popup-fiche-icon" style="background:${PALETTE.ardoise}"><i class="fa-solid fa-location-dot"></i></div>
            <div class="popup-fiche-titre-wrap">
                <div class="popup-fiche-tag" style="color:${PALETTE.ardoise}">Adresse</div>
                <div class="popup-fiche-titre">${echapperHtml(titre)}</div>
            </div>
        </div>
        ${construireItineraire(lat, lon)}
    </div>`;
}

/* Un champ distant non documenté (voir plus haut) peut très bien être un
   objet ou un tableau imbriqué (ex. Vigieau : ArreteRestriction,
   Restrictions) plutôt qu'un simple texte/nombre - affiché tel quel via
   un template string, ça donne "[object Object]" à l'écran plutôt qu'une
   erreur qui alerterait. Filtré en amont pour ne jamais afficher ça :
   mieux vaut omettre un champ que montrer du texte incompréhensible. */
function estValeurSimple(v) {
    return typeof v === "string" || typeof v === "number" || typeof v === "boolean";
}

function construirePopupGenerique(feature, layerConf) {
    const props = feature.properties || {};
    const { icon, color } = resoudreIconeCouleur(feature, layerConf);
    const iconeAffichee = icon || (layerConf.type === "line" ? "fa-solid fa-route" : "fa-solid fa-draw-polygon");
    const couleurAffichee = color || PALETTE.ardoise;

    const titreBrut = premierChampValide(props, layerConf.titleFields || []);
    const titre = estValeurSimple(titreBrut) ? titreBrut : layerConf.label;
    const sousInfos = (layerConf.subtitleFields || [])
        .map(c => props[c])
        .filter(v => v !== undefined && v !== null && v !== "" && v !== "NULL" && estValeurSimple(v));

    const reste = Object.keys(props)
        .filter(k => !CHAMPS_MASQUES.has(k) && !(layerConf.titleFields || []).includes(k) && !(layerConf.subtitleFields || []).includes(k) && props[k] !== null && props[k] !== "" && props[k] !== "NULL" && estValeurSimple(props[k]))
        .slice(0, 6);
    const details = reste.length ? `<div class="popup-fiche-section">
        ${reste.map(k => `<div class="popup-fiche-jour"><span>${echapperHtml(humaniser(k))}</span><strong>${echapperHtml(props[k])}</strong></div>`).join("")}
    </div>` : "";

    return `<div class="popup-fiche">
        <div class="popup-fiche-entete">
            <div class="popup-fiche-icon" style="background:${couleurAffichee}"><i class="${iconeAffichee}"></i></div>
            <div class="popup-fiche-titre-wrap">
                <div class="popup-fiche-tag" style="color:${couleurAffichee}">${echapperHtml(layerConf.label)}</div>
                <div class="popup-fiche-titre">${echapperHtml(titre)}</div>
                ${sousInfos.length ? `<div class="popup-fiche-adresse">${sousInfos.map(echapperHtml).join(" · ")}</div>` : ""}
            </div>
        </div>
        ${details}
    </div>`;
}

/* Petit patrimoine rural (voir config.js pour la catégorisation) - mêmes
   aides déjà en place (adresseOsm/contactsOsm, parserHorairesOsm...).
   Parkings/points d'eau potable/antennes-relais n'ont volontairement pas
   de fiche dédiée : voir sansPopup dans config.js (données OSM trop
   pauvres la plupart du temps sur ce territoire pour justifier une
   popup, décidé avec l'utilisatrice - le marqueur seul suffit). */

/* categoriePatrimoineRural : définie dans config.js (réutilisée aussi
   par iconePatrimoineRural pour la couleur/icône du marqueur). */
function construirePopupPatrimoineRural(props) {
    const cat = categoriePatrimoineRural(props);
    const nom = premierChampValide(props, ["name"]) || cat.label;
    const description = (props.description || "").trim();

    return `<div class="popup-fiche">
        <div class="popup-fiche-entete">
            <div class="popup-fiche-icon" style="background:${cat.color}"><i class="${cat.icon}"></i></div>
            <div class="popup-fiche-titre-wrap">
                <div class="popup-fiche-tag" style="color:${cat.color}">${echapperHtml(cat.label)}</div>
                <div class="popup-fiche-titre">${echapperHtml(nom)}</div>
            </div>
        </div>
        ${description ? `<div class="popup-fiche-section"><div class="popup-fiche-precision">${echapperHtml(description)}</div></div>` : ""}
    </div>`;
}

/* ---------- Nouvelles couches data.gouv.fr (novembre 2026) ---------- */

function entetePopup(couleur, icone, tag, titre, sousTitre, badge = "") {
    return `<div class="popup-fiche-entete">
            <div class="popup-fiche-icon" style="background:${couleur}"><i class="${icone}"></i></div>
            <div class="popup-fiche-titre-wrap">
                <div class="popup-fiche-tag" style="color:${couleur}">${echapperHtml(tag)}</div>
                <div class="popup-fiche-titre">${echapperHtml(titre)}</div>
                ${sousTitre ? `<div class="popup-fiche-adresse">${echapperHtml(sousTitre)}</div>` : ""}
            </div>
            ${badge}
        </div>`;
}
function lignesInfos(paires) {
    const l = paires.filter(([, v]) => v !== undefined && v !== null && v !== "");
    return l.length ? `<div class="popup-fiche-section">${l.map(([k, v]) => `<div class="popup-fiche-jour"><span>${echapperHtml(k)}</span><strong>${echapperHtml(v)}</strong></div>`).join("")}</div>` : "";
}

/* Collectes de sang de l'EFS (fetchDonDuSang) */
function construirePopupDonSang(props) {
    const couleur = "#C62D42";
    const lien = u => !u ? "" : /^https?:/.test(u) ? u : "https://" + u;
    const h = t => t ? t.slice(0, 5).replace(":00", "h").replace(":", "h") : "";
    const plage = c => [c.matin, c.aprem].filter(x => x && x[0]).map(x => `${h(x[0])} à ${h(x[1])}`).join(" et ");
    const titreVille = t => String(t || "").toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase())
        .replace(/ (Du|De|Des|La|Le|Les|Sur|Sous|En|Et|Aux?) /g, m => m.toLowerCase());
    const jour = d => capitaliserPremiere(new Date(d + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }));
    const bouton = (u, texte) => u ? `<a class="popup-fiche-btn" href="${echapperHtml(lien(u))}" target="_blank" rel="noopener" style="display:inline-block;margin-top:6px;padding:6px 12px;border-radius:999px;background:${couleur};color:#fff;text-decoration:none;font-weight:600">${texte}</a>` : "";
    let corps;
    if (props.maison) {
        corps = `<div class="popup-fiche-section"><div>Ouverte toute l'année : sang, plasma, plaquettes.</div>
            ${props.horaires ? `<div style="white-space:pre-line;margin-top:4px">${echapperHtml(props.horaires)}</div>` : ""}
            ${props.telephone ? `<div style="margin-top:4px">📞 ${echapperHtml(String(props.telephone).trim())}</div>` : ""}
            ${bouton(props.rdv, "Prendre rendez-vous")}</div>`;
    } else {
        const c = props.collectes || [];
        corps = `<div class="popup-fiche-section">${c.slice(0, 4).map((x, i) => `<div style="margin-top:${i ? 10 : 0}px">
                <strong>${echapperHtml(jour(x.date))}</strong>${plage(x) ? `, de ${echapperHtml(plage(x))}` : ""}
                ${x.places != null ? `<div style="font-size:13px;opacity:.8">${x.places} place${x.places > 1 ? "s" : ""} libre${x.places > 1 ? "s" : ""}</div>` : ""}
                ${bouton(x.rdv, "Prendre rendez-vous")}</div>`).join("")}
            ${c.length > 4 ? `<div style="margin-top:8px;font-size:13px;opacity:.8">et ${c.length - 4} autre${c.length - 4 > 1 ? "s" : ""} date${c.length - 4 > 1 ? "s" : ""}</div>` : ""}</div>`;
    }
    return `<div class="popup-fiche">
        ${entetePopup(couleur, "fa-solid fa-droplet", props.maison ? "Maison du don" : "Collecte de sang", props.nom || "", String(props.adresse || "").replace(/(\d{5}) (.+)$/, (m, cp, v) => cp + " " + titreVille(v)))}
        ${corps}
        <div class="popup-fiche-section" style="font-size:12px;color:var(--ardoise)">De 18 à 70 ans, au moins 50 kg, pas à jeun, avec une pièce d'identité. Source : Établissement français du sang.</div>
    </div>`;
}

/* Icône Doctolib : seulement pour les professionnels et établissements dont
   la page Doctolib a été vérifiée à la main (outils/sante_doctolib.tsv). */
const COULEUR_DOCTOLIB = "#107ACA";
function lienDoctolib(url, texte) {
    if (!/^https:\/\/www\.doctolib\.fr\//.test(url || "")) return "";
    return `<a href="${echapperHtml(url)}" target="_blank" rel="noopener noreferrer" title="Prendre rendez-vous sur Doctolib"
        style="display:inline-flex;align-items:center;gap:5px;color:${COULEUR_DOCTOLIB};font-weight:700;text-decoration:none;white-space:nowrap">
        <span style="display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border-radius:50%;background:${COULEUR_DOCTOLIB};color:#fff;font-size:10px"><i class="fa-solid fa-calendar-check"></i></span>${texte || ""}</a>`;
}

/* Acteurs de santé (Annuaire Santé + FINESS), voir TYPES_SANTE */
function construirePopupSante(feature) {
    const props = feature.properties || {};
    const t = typeSante(feature);
    const adresse = [props.adresse, props.commune].filter(Boolean).join(", ");
    const personnes = props.personnes || [];
    let corps = "";
    if (personnes.length > 1) {
        /* Métier en face de chaque nom seulement s'il n'est pas le même pour tous. */
        const metier = x => x.specialite || x.profession;
        /* Métier toujours affiché : « 2 professionnels de rééducation » ne dit pas lequel. */
        const varie = true;
        corps = `<div class="popup-fiche-section"><div class="popup-fiche-section-titre">${personnes.length} professionnels à cette adresse</div>
            ${personnes.map(x => `<div class="popup-fiche-jour"><span style="display:inline-flex;align-items:center;gap:6px">${echapperHtml(x.nom)} ${lienDoctolib(x.doctolib)}${x.telephone ? ` <a href="tel:${echapperHtml(String(x.telephone).replace(/\s+/g, ""))}" style="white-space:nowrap"><i class="fa-solid fa-phone"></i> ${echapperHtml(x.telephone)}</a>` : ""}</span>${varie ? `<strong>${echapperHtml(metier(x))}</strong>` : ""}</div>`).join("")}</div>`;
    }
    /* Une seule personne, ou un établissement : bouton en entier. */
    const urlSeule = personnes.length === 1 ? personnes[0].doctolib : props.doctolib;
    if (urlSeule) corps += `<div class="popup-fiche-section">${lienDoctolib(urlSeule, "Prendre rendez-vous sur Doctolib")}</div>`;
    const contacts = construireContacts(props, { tel: "telephone" });
    if (contacts.length) corps += `<div class="popup-fiche-section"><div class="popup-fiche-section-titre">Contact</div><div class="popup-fiche-contacts">${contacts.join("")}</div></div>`;
    /* Étiquette courte (une longue était coupée « ORTHOPHONISTES, PODOLOGUES… ») : le métier
       commun s'il n'y en a qu'un, sinon « Rééducation » pour cette catégorie. */
    const metiersCabinet = [...new Set(personnes.map(x => x.specialite || x.profession))];
    const tag = props.source === "finess" ? props.type
        : metiersCabinet.length === 1 ? metiersCabinet[0]
        : t.id === "reeducation" ? "Rééducation" : t.label;
    const precision = [
        props.approximatif ? "Position approximative (centre de la commune) : l'adresse du cabinet n'a pas été trouvée." : "",
        props.source === "finess"
            ? "Source : FINESS (Agence du Numérique en Santé), mise à jour mensuelle."
            : "Professionnels libéraux, adresse et téléphone du cabinet. Source : Annuaire Santé (Agence du Numérique en Santé), mise à jour mensuelle. L'icône Doctolib n'apparaît que pour les professionnels dont la page a été vérifiée."
    ].filter(Boolean).join(" ");
    return `<div class="popup-fiche">
        ${entetePopup(t.color, t.icon, tag || t.label, props.titre || t.label, [props.lieu && !String(props.titre || "").startsWith(props.lieu) ? props.lieu : "", adresse].filter(Boolean).join(" · "))}
        ${corps}
        <div class="popup-fiche-section"><div class="popup-fiche-precision">${echapperHtml(precision)}</div></div>
    </div>`;
}

/* Chantiers sur les routes départementales (data.sarthe.fr) */
function construirePopupChantier(props) {
    const { icon, color } = iconeChantier(props);
    const route = (props.loc_txt || "").replace(/^72_D0*/, "RD ").replace(/\s*:\s*/, " · ");
    const fin = props.date_fin ? new Date(props.date_fin + "T12:00:00") : null;
    const enCours = fin && fin >= new Date(new Date().toDateString());
    const badge = chantierBarre(props)
        ? `<span class="popup-fiche-badge ferme"><span></span>Route barrée</span>`
        : `<span class="popup-fiche-badge ouvert"><span></span>Circulation maintenue</span>`;
    return `<div class="popup-fiche">
        ${entetePopup(color, icon, "Chantier sur route départementale", props.nature_trvx || "Travaux", route, badge)}
        ${lignesInfos([
            ["Circulation", props.mode_exp],
            ["Du", props.date_debut ? formaterDateSeule(props.date_debut) : null],
            ["Au", props.date_fin ? formaterDateSeule(props.date_fin) : null],
            ["Maître d'ouvrage", props.maitre_ouvrage],
            ["Longueur", props.longueur ? `${(props.longueur / 1000).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} km` : null]
        ])}
        ${props.commentaires ? `<div class="popup-fiche-section"><div class="popup-fiche-precision">${echapperHtml(props.commentaires)}</div></div>` : ""}
        ${fin && !enCours ? `<div class="popup-fiche-section"><div class="popup-fiche-precision">Date de fin dépassée : le chantier est peut-être terminé.</div></div>` : ""}
        <div class="popup-fiche-section"><div class="popup-fiche-precision">Source : Département de la Sarthe, mis à jour en continu.</div></div>
    </div>`;
}

/* Points de rencontre des secours en forêt (IGN / ONF) */
function construirePopupPrsf(props) {
    const couleur = "#B0413E";
    /* Descriptions saisies en majuscules (« RTE FORESTIERE DU ROULLEAU »,
       « RD 13 ») : les routes départementales gardent leur sigle. */
    const desc = String(props.description || "").trim();
    const titre = !desc ? "Point de rencontre"
        : /^RD\s*\d+$/i.test(desc) ? desc.toUpperCase()
        : capitaliserPremiere(desc.toLowerCase().replace(/^rte\b/, "route").replace(/\brd\s*(\d+)/g, "RD $1"));
    return `<div class="popup-fiche">
        ${entetePopup(couleur, "fa-solid fa-kit-medical", "Point de rencontre des secours", titre, props.commune ? capitaliserPremiere(String(props.commune).toLowerCase()) : "")}
        <div class="popup-fiche-urgence">
            <div class="popup-fiche-urgence-titre">🚨 Accident en forêt (chasse, chute, malaise)</div>
            <div class="popup-fiche-urgence-etape"><span>📞</span><span>Appelez le 18 ou le 112.</span></div>
            <div class="popup-fiche-urgence-etape"><span>📍</span><span>Donnez ce code : <strong>${echapperHtml(props.code || "")}</strong></span></div>
            <div class="popup-fiche-urgence-etape"><span>🚗</span><span>Les secours viennent vous chercher ici : allez-y ou envoyez quelqu'un les attendre.</span></div>
        </div>
        ${lignesInfos([
            ["Réseau téléphonique", props.reseau_tel],
            ["Accessible aux véhicules", props.accessible],
            ["Stationnement", props.stationnement],
            ["Panneau sur place", props.panneau],
            ["Carroyage DFCI", props.coord_dfci]
        ])}
    </div>`;
}

/* Zones réglementées des plans de prévention des risques (DDT 72) */
function construirePopupPpr(props) {
    const couleur = (typeof COULEURS_PPR !== "undefined" && COULEURS_PPR[props.type_reglement]) || PALETTE.ardoise;
    const icone = props.risque === "Inondation" ? "fa-solid fa-house-flood-water" : "fa-solid fa-hill-rockslide";
    return `<div class="popup-fiche">
        ${entetePopup(couleur, icone, props.plan || "Plan de prévention des risques", props.code_zone || "Zone réglementée", props.libelle_reglement)}
        ${props.nom && props.nom !== props.code_zone ? `<div class="popup-fiche-section"><div class="popup-fiche-precision">${echapperHtml(props.nom)}</div></div>` : ""}
        ${lignesInfos([["Communes", props.communes]])}
        ${props.reglement ? `<div class="popup-fiche-section"><a class="popup-fiche-contact popup-fiche-lien" href="${echapperHtml(props.reglement)}" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-file-pdf"></i>Lire le règlement de la zone</a></div>` : ""}
        <div class="popup-fiche-section"><div class="popup-fiche-precision">Source : DDT de la Sarthe. Seul le plan officiel en mairie fait foi.</div></div>
    </div>`;
}

/* Bruit des routes (classement sonore, DDT de la Sarthe) */
function construirePopupBruit(props) {
    const c = categorieBruit({ properties: props });
    const fer = props.type_voie === "Voie ferrée";
    const troncon = props.de && props.a ? `De ${props.de} à ${props.a}` : "";
    const infos = [
        ["Communes", props.communes],
        ["Trafic", props.trafic ? `${props.trafic.toLocaleString("fr-FR")} véhicules par jour` : null],
        ["Vitesse", props.vitesse ? `${props.vitesse} km/h` : null],
        ["Gestionnaire", { CD72: "Département de la Sarthe" }[props.gestionnaire] || props.gestionnaire]
    ];
    return `<div class="popup-fiche">
        ${entetePopup(c.color, fer ? "fa-solid fa-train" : "fa-solid fa-volume-high", `Bruit : catégorie ${echapperHtml(props.categorie)} sur 5`, props.voie || "Voie classée", troncon)}
        <div class="popup-fiche-section"><div class="popup-fiche-ligne"><span>Secteur affecté par le bruit : <strong>${props.largeur || "?"} m</strong> de chaque côté de la ${fer ? "voie" : "route"}</span></div></div>
        ${lignesInfos(infos)}
        <div class="popup-fiche-section"><div class="popup-fiche-precision">Catégorie 1 = la plus bruyante, 5 = la moins bruyante. Dans la bande, un logement, une école ou un établissement de santé construit après le classement doit être isolé contre le bruit (à vérifier sur le certificat d'urbanisme). Ce n'est pas une mesure du bruit chez vous. Source : DDT de la Sarthe, classement sonore ${props.arrete || ""}.</div></div>
    </div>`;
}

/* Électricité produite dans la commune (registre ODRÉ) */
function construirePopupElectricite(props) {
    const c = classeElectricite({ properties: props });
    const nb = n => Number(n || 0).toLocaleString("fr-FR");
    const puissance = kw => kw >= 1000 ? `${(kw / 1000).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} MW` : `${nb(kw)} kW`;
    const foyers = Math.round((props.mwh || 0) / 4.5);
    const icones = { "Solaire": "fa-solar-panel", "Éolien": "fa-wind", "Méthanisation et biomasse": "fa-seedling", "Hydraulique (moulins, barrages)": "fa-water" };
    const filieres = (props.filieres || []).map(f =>
        `<div class="popup-fiche-jour"><span><i class="fa-solid ${icones[f.filiere] || "fa-bolt"}"></i> ${echapperHtml(f.filiere)} (${nb(f.installations)})</span><strong>${nb(f.mwh)} MWh</strong></div>`).join("");
    const grosses = (props.grosses || []).map(g =>
        `<div class="popup-fiche-jour"><span>${echapperHtml(g.nom || (g.filiere === "Solaire" ? "Centrale solaire" : g.filiere))}${g.depuis ? ` · ${g.depuis}` : ""}</span><strong>${puissance(g.kw)}</strong></div>`).join("");
    return `<div class="popup-fiche">
        ${entetePopup(c.color, "fa-solid fa-bolt", "Électricité produite", props.commune || "Commune", props.installations ? `${nb(props.installations)} installation${props.installations > 1 ? "s" : ""} · ${puissance(props.kw)}` : "Aucune installation déclarée")}
        ${props.mwh ? `<div class="popup-fiche-section">
            <div class="popup-fiche-ligne"><span><strong>${nb(props.mwh)} MWh</strong> envoyés sur le réseau en un an${props.kwh_par_habitant ? `, soit ${nb(props.kwh_par_habitant)} kWh par habitant` : ""}</span></div>
            ${foyers >= 1 ? `<div class="popup-fiche-ligne">De quoi alimenter environ ${nb(foyers)} foyer${foyers > 1 ? "s" : ""} (4,5 MWh par an chacun en moyenne)</div>` : ""}
        </div>` : ""}
        ${filieres ? `<div class="popup-fiche-section"><div class="popup-fiche-section-titre">Par type</div>${filieres}</div>` : ""}
        ${grosses ? `<div class="popup-fiche-section"><div class="popup-fiche-section-titre">Grosses installations</div>${grosses}${props.grosses_en_plus ? `<div class="popup-fiche-precision">et ${props.grosses_en_plus} autre${props.grosses_en_plus > 1 ? "s" : ""}</div>` : ""}</div>` : ""}
        ${props.batteries ? `<div class="popup-fiche-section"><div class="popup-fiche-ligne">${props.batteries} batterie${props.batteries > 1 ? "s" : ""} de stockage raccordée${props.batteries > 1 ? "s" : ""}</div></div>` : ""}
        <div class="popup-fiche-section"><div class="popup-fiche-precision">Installations raccordées au réseau, y compris les panneaux sur les toits. L'électricité consommée sur place (autoconsommation) n'est pas comptée. Beaucoup de propriétaires ne sont pas nommés (« confidentiel »). Source : registre national des installations de production d'électricité (ODRÉ : RTE, Enedis).</div></div>
    </div>`;
}

/* Parcelles forestières publiques (ONF) */
function construirePopupParcelleForestiere(props) {
    return `<div class="popup-fiche">
        ${entetePopup("#4F7A3A", "fa-solid fa-tree", "Parcelle forestière", `Parcelle ${props.parcelle || "?"}`, props.foret)}
        <div class="popup-fiche-section"><div class="popup-fiche-precision">Les numéros des affiches de chasse de l'ONF sont ces numéros de parcelle. Source : ONF (2019).</div></div>
    </div>`;
}

/* Consultations PMI (data.sarthe.fr) */
function construirePopupPmi(props) {
    const contacts = construireContacts(props, { tel: "telephone" });
    return `<div class="popup-fiche">
        ${entetePopup(PALETTE.terracotta, "fa-solid fa-baby", "Consultation de puéricultrice (PMI)", props.centres || "Consultation PMI", [props.adresses, props.ville].filter(Boolean).join(" · "))}
        ${props.horaires ? `<div class="popup-fiche-section"><div class="popup-fiche-section-titre">Quand</div><div class="popup-fiche-ligne">${echapperHtml(props.horaires)}</div></div>` : ""}
        ${contacts.length ? `<div class="popup-fiche-section"><div class="popup-fiche-section-titre">Contact</div><div class="popup-fiche-contacts">${contacts.join("")}</div></div>` : ""}
        <div class="popup-fiche-section"><div class="popup-fiche-precision">Pesée, conseils, suivi du bébé : gratuit. Source : Département de la Sarthe.</div></div>
    </div>`;
}

/* Tarifs Tourinsoft : « libellé||min||max||précision », séparés par « ## »
   (ex. « Tarif indiv. adulte||9,00||24,00||9€ pour 9 km##Tarif indiv. enfant||0,00||0,00|| »).
   Un texte sans « || » est gardé tel quel. Au plus 4 lignes. */
function lignesTarifsEvenement(tarifs) {
    const texte = String(tarifs || "").replace(/<[^>]*>/g, " ").trim();
    if (!texte) return [];
    const prix = v => {
        const n = parseFloat(String(v || "").replace(",", "."));
        return isNaN(n) ? "" : n === 0 ? "gratuit" : n.toLocaleString("fr-FR", Number.isInteger(n) ? {} : { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €";
    };
    const lignes = texte.split("##").map(bloc => {
        if (!bloc.includes("||")) return bloc.replace(/\s+/g, " ").trim();
        const [libelle, min, max, ...reste] = bloc.split("||").map(x => x.replace(/\s+/g, " ").trim());
        const a = prix(min), b = prix(max);
        const montant = a && b && a !== b ? (a === "gratuit" ? "gratuit à " + b : `${a.replace(" €", "")} à ${b}`) : a || b;
        const nom = capitaliserPremiere(libelle.replace(/^tarifs?\s+(indiv\.?\s+)?/i, ""));
        const precision = reste.filter(Boolean).join(" ");
        return [nom && montant ? `${nom} : ${montant}` : nom || montant, precision && `(${precision})`].filter(Boolean).join(" ");
    }).filter(Boolean);
    return lignes.length > 4 ? lignes.slice(0, 4).concat(["…"]) : lignes;
}

/* Événements locaux (agendas des offices de tourisme, data.sarthe.fr) */
function construirePopupEvenement(props) {
    const type = TYPES_EVENEMENTS.find(t => t.id === categorieEvenement({ properties: props })) || TYPES_EVENEMENTS[0];
    const h = t => t ? t.replace(":00", "h").replace(":", "h") : "";
    const jour = (d, opts = { weekday: "long", day: "numeric", month: "long" }) =>
        new Date(d + "T12:00:00").toLocaleDateString("fr-FR", opts);
    const heures = p => p.heureDebut && p.heureFin && p.heureFin !== "23:59" ? `, de ${h(p.heureDebut)} à ${h(p.heureFin)}`
        : p.heureDebut ? `, à partir de ${h(p.heureDebut)}` : "";
    const ligne = p => p.debut === p.fin ? capitaliserPremiere(jour(p.debut)) + heures(p)
        : `Du ${jour(p.debut, { day: "numeric", month: "long" })} au ${jour(p.fin, { day: "numeric", month: "long", year: "numeric" })}${heures(p)}`;
    const periodes = props.periodes || [];
    const desc = String(props.descriptif || props.metadescription || "").trim();
    const descCourte = desc.length > 420 ? desc.slice(0, 400).replace(/\s+\S*$/, "") + "…" : desc;
    const tarifs = props.tarifgratuit === "oui" || props.entreegratuite === "oui" ? ["Gratuit"] : lignesTarifsEvenement(props.tarifs);
    const contacts = construireContacts(Object.assign({}, props, { tel: props.commtel || props.commmob }), { tel: "tel", email: "commmail", site: "commweb" });
    const resa = props.urlresa && /^https?:/.test(props.urlresa)
        ? `<a class="popup-fiche-btn" href="${echapperHtml(props.urlresa)}" target="_blank" rel="noopener" style="display:inline-block;margin-top:8px;padding:6px 12px;border-radius:999px;background:${type.color};color:#fff;text-decoration:none;font-weight:600">Réserver</a>` : "";
    const visuel = props.visuel && /^https:/.test(props.visuel)
        ? `<img src="${echapperHtml(props.visuel)}" alt="" loading="lazy" style="display:block;width:100%;max-height:150px;object-fit:cover;border-radius:8px;margin-top:8px" onerror="this.remove()">` : "";
    const adresse = [props.lieu, props.adresse1, props.adresse1suite, props.adresse2].filter(Boolean)
        .map(a => String(a).replace(/,?\s*\d{5}\b.*$/, "").trim()).filter(Boolean).join(", ");
    return `<div class="popup-fiche">
        ${entetePopup(type.color, type.icon, props.categories || "Événement", props.nomoffre || "Événement", [adresse, props.commune].filter(Boolean).join(" · "))}
        ${visuel}
        <div class="popup-fiche-section"><div class="popup-fiche-section-titre">Quand</div>
            ${periodes.slice(0, 4).map(p => `<div class="popup-fiche-ligne">${echapperHtml(ligne(p))}</div>`).join("")}
            ${periodes.length > 4 ? `<div class="popup-fiche-ligne" style="opacity:.8">et ${periodes.length - 4} autre${periodes.length > 5 ? "s" : ""} date${periodes.length > 5 ? "s" : ""}</div>` : ""}
            ${tarifs.length ? `<div style="margin-top:6px">${tarifs.map(t => `<div class="popup-fiche-ligne"><strong>${echapperHtml(t)}</strong></div>`).join("")}</div>` : ""}
            ${resa}</div>
        ${descCourte ? `<div class="popup-fiche-section"><div class="popup-fiche-ligne" style="white-space:pre-line">${echapperHtml(descCourte)}</div></div>` : ""}
        ${contacts.length ? `<div class="popup-fiche-section"><div class="popup-fiche-section-titre">Contact</div><div class="popup-fiche-contacts">${contacts.join("")}</div></div>` : ""}
        <div class="popup-fiche-section"><div class="popup-fiche-precision">${props.source
            ? `Source : ${echapperHtml(props.source)}.${props.lieuApproximatif ? " Emplacement sur la carte approximatif : se fier au nom du lieu." : ""}`
            : "Source : agendas des offices de tourisme de la Sarthe (data.sarthe.fr), mis à jour chaque jour. Pour qu'un événement apparaisse ici, il suffit de le déclarer à l'office de tourisme le plus proche."}</div></div>
    </div>`;
}

/* Aide au numérique (data.sarthe.fr) */
function construirePopupNumerique(props) {
    const contacts = construireContacts(props, { tel: "telephone", email: "courriel", site: "site_web" });
    return `<div class="popup-fiche">
        ${entetePopup(PALETTE.riviere, "fa-solid fa-laptop", props.service || "Aide au numérique", props.nom || "Aide au numérique", [props.adresse, props.commune].filter(Boolean).join(" · "))}
        ${props.horaires ? `<div class="popup-fiche-section"><div class="popup-fiche-section-titre">Horaires</div><div class="popup-fiche-ligne">${echapperHtml(props.horaires)}</div></div>` : ""}
        ${contacts.length ? `<div class="popup-fiche-section"><div class="popup-fiche-section-titre">Contact</div><div class="popup-fiche-contacts">${contacts.join("")}</div></div>` : ""}
    </div>`;
}

/* Internet fixe à une adresse (Arcep, Ma connexion internet) */
function trimestreLisible(t) {
    const m = /^(\d{4})_T(\d)$/.exec(t || "");
    return m ? `fin du ${m[2] === "1" ? "1er" : m[2] + "e"} trimestre ${m[1]}` : "";
}
function construirePopupInternetFixe(props) {
    const t = typeInternetFixe({ properties: props });
    const ligneOffre = o => `<div class="popup-fiche-jour"><span>${echapperHtml(TECHNOS_FIXE[o.techno] || o.techno)}</span><strong>${echapperHtml(DEBITS_FIXE[o.debit] || o.debit)}</strong></div>
        <div class="popup-fiche-precision" style="margin:0 0 6px">${echapperHtml((o.operateurs || []).join(", "))}</div>`;
    const offres = props.offres || [];
    const fibre = offres.some(o => o.techno === "FO");
    const titreOffres = fibre ? "Raccordable à la fibre" : offres.length ? "Pas de fibre à cette adresse" : "Ni fibre ni autre accès fixe déclaré";
    const sat = props.satellite;
    const date = trimestreLisible(props.trimestre);
    const precision = `Débits maximaux possibles selon la technologie (pas un débit garanti), opérateurs qui la proposent. Source : Arcep, Ma connexion internet${date ? `, données à la ${date}` : ""}.`;
    return `<div class="popup-fiche">
        ${entetePopup(t.color, "fa-solid fa-wifi", "Internet à cette adresse", props.adresse || "Adresse sans nom", [props.commune, props.locaux > 1 ? `${props.locaux} logements ou locaux` : ""].filter(Boolean).join(" · "))}
        <div class="popup-fiche-section"><div class="popup-fiche-section-titre">${titreOffres}</div>${offres.map(ligneOffre).join("")}</div>
        ${sat ? `<div class="popup-fiche-section"><div class="popup-fiche-section-titre">Partout sur le territoire</div>${ligneOffre(sat)}</div>` : ""}
        <div class="popup-fiche-section"><a href="https://maconnexioninternet.arcep.fr/" target="_blank" rel="noopener">Vérifier une adresse sur le site de l'Arcep <i class="fa-solid fa-arrow-up-right-from-square"></i></a></div>
        <div class="popup-fiche-section"><div class="popup-fiche-precision">${echapperHtml(precision)}</div></div>
    </div>`;
}

/* Couverture 4G à l'endroit touché (Arcep, Mon réseau mobile) : niveau de chaque opérateur. */
function pointDansPolygoneAvecTrous(pt, geom) {
    const polys = geom.type === "Polygon" ? [geom.coordinates] : geom.type === "MultiPolygon" ? geom.coordinates : [];
    const dans = (anneau) => {
        let d = false;
        for (let i = 0, j = anneau.length - 1; i < anneau.length; j = i++) {
            const [xi, yi] = anneau[i], [xj, yj] = anneau[j];
            if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi) d = !d;
        }
        return d;
    };
    return polys.some(p => dans(p[0]) && !p.slice(1).some(dans));
}
function construirePopupAuPoint(layerConf, latlng) {
    const pt = [latlng.lng, latlng.lat];
    const features = donneesBrutes[layerConf.id] || [];
    const lignes = OPERATEURS_MOBILES.map(op => {
        const f = features.find(x => x.properties.code === op.id && pointDansPolygoneAvecTrous(pt, x.geometry));
        const n = f ? NIVEAUX_COUVERTURE[f.properties.niveau] : null;
        const actif = op.id === layerConf.choixActif;
        return `<div class="popup-fiche-jour"${actif ? ` style="background:var(--raised);font-weight:700"` : ""}><span><i class="fa-solid fa-signal" style="color:${op.color}"></i> ${echapperHtml(op.label)}</span><strong>${n ? n.label : "Pas de 4G"}</strong></div>`;
    }).join("");
    const date = (features[0] && features[0].properties.date) || "";
    const dateTxt = date ? ` au ${new Date(date + "T12:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}` : "";
    const actif = OPERATEURS_MOBILES.find(o => o.id === layerConf.choixActif) || OPERATEURS_MOBILES[0];
    return `<div class="popup-fiche">
        ${entetePopup(actif.color, "fa-solid fa-signal", "Internet mobile", "Couverture 4G à cet endroit", "")}
        <div class="popup-fiche-section">${lignes}</div>
        <div class="popup-fiche-section"><div class="popup-fiche-precision">${echapperHtml(Object.values(NIVEAUX_COUVERTURE).map(n => `${n.label} : ${n.detail}`).join(" "))}</div></div>
        <div class="popup-fiche-section"><div class="popup-fiche-precision">${echapperHtml(`Cartes théoriques des opérateurs, vérifiées par l'Arcep (Mon réseau mobile)${dateTxt}. L'Arcep ne publie pas encore de carte de la 5G : voir la couche « Antennes 4G / 5G ».`)}</div></div>
    </div>`;
}

/* Antenne (site mobile) : opérateurs présents, 4G, 5G et bandes de la 5G (Arcep) */
function construirePopupAntenne(props) {
    const t = typeAntenne({ properties: props });
    const ops = props.operateurs || [];
    const ligne = o => {
        const techno = [o.g4 ? "4G" : "", o.g5 ? `5G${o.bandes5g && o.bandes5g.length ? ` (${o.bandes5g.join(", ")})` : ""}` : ""].filter(Boolean).join(" · ") || "2G / 3G";
        return `<div class="popup-fiche-jour"><span>${echapperHtml(o.nom)}</span><strong>${echapperHtml(techno)}</strong></div>`;
    };
    return `<div class="popup-fiche">
        ${entetePopup(t.color, t.icon, t.label, ops.length > 1 ? `Antenne partagée (${ops.length} opérateurs)` : `Antenne ${ops.length ? ops[0].nom : ""}`, props.commune || "")}
        <div class="popup-fiche-section">${ops.map(ligne).join("")}</div>
        <div class="popup-fiche-section"><div class="popup-fiche-precision">La 5G en 3,5 GHz apporte le plus de débit ; en 700 MHz, 1800 ou 2100 MHz elle va plus loin mais pas beaucoup plus vite que la 4G. Source : Arcep, Mon réseau mobile (sites ouverts au public, mis à jour chaque trimestre).</div></div>
    </div>`;
}

/* Espaces naturels sensibles (data.sarthe.fr) */
function construirePopupEns(props) {
    return `<div class="popup-fiche">
        ${entetePopup("#5E8C61", "fa-solid fa-leaf", "Espace naturel sensible", props.nom_site || "Espace naturel sensible", props.surface_ha ? `${props.surface_ha} ha` : "")}
        <div class="popup-fiche-section"><div class="popup-fiche-precision">Site naturel protégé et géré par le Département de la Sarthe. Respectez les chemins et la tranquillité de la faune.</div></div>
    </div>`;
}

/* Cultures des champs (RPG anonymisé, IGN) */
function construirePopupCulture(props) {
    const t = typeCulture({ properties: props });
    const infos = [props.ha ? `${String(props.ha).replace(".", ",")} ha` : "", props.bio ? "agriculture biologique" : "", props.prairiePermanente ? "prairie permanente" : ""].filter(Boolean);
    return `<div class="popup-fiche">
        ${entetePopup(t.color, t.icon, "Culture déclarée", props.culture || t.label, infos.join(" · "))}
        <div class="popup-fiche-section"><div class="popup-fiche-precision">Culture principale déclarée par l'agriculteur pour la PAC, la dernière année publiée. Une autre culture peut suivre dans l'année (dérobée). Source : IGN, registre parcellaire graphique anonymisé (aucun nom d'exploitant).</div></div>
    </div>`;
}

/* Poissons des rivières (OFB, Hub'eau) */
function construirePopupPoissons(props) {
    const e = etatPoissons({ properties: props });
    const date = props.date ? new Date(props.date).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : "";
    const especes = (props.especes || []).map(([nom, n, latin]) =>
        `<div class="popup-fiche-jour"><span title="${echapperHtml(latin || "")}">${echapperHtml(nom)}</span><strong>${n}</strong></div>`).join("");
    const etat = props.ipr ? `<div class="popup-fiche-ligne">Indice poissons rivière : <strong style="color:${e.color}">${echapperHtml(props.ipr)}</strong>${props.iprDate && props.iprDate !== props.date ? ` (pêche du ${new Date(props.iprDate).toLocaleDateString("fr-FR")})` : ""}</div>` : "";
    return `<div class="popup-fiche">
        ${entetePopup(e.color, "fa-solid fa-fish", "Pêche d'inventaire", props.nom || "Lieu de pêche", props.commune || "")}
        <div class="popup-fiche-section">
            <div class="popup-fiche-section-titre">Dernière pêche${date ? ` : ${echapperHtml(date)}` : ""}</div>
            <div class="popup-fiche-ligne">${props.nbPoissons || 0} poissons de ${props.nbEspeces || 0} espèce${props.nbEspeces > 1 ? "s" : ""}${props.nbPeches > 1 ? ` · ${props.nbPeches} pêches depuis ${props.premiere}` : ""}</div>
            ${etat}
        </div>
        ${especes ? `<div class="popup-fiche-section">${especes}</div>` : ""}
        <div class="popup-fiche-section"><div class="popup-fiche-precision">Pêche électrique sur un tronçon de rivière : les poissons sont comptés, mesurés puis remis à l'eau. L'indice compare les poissons trouvés à ceux qu'on attendrait dans une rivière en bonne santé. Source : OFB, Hub'eau.</div></div>
    </div>`;
}

/* Accidents de la route (BAAC, ministère de l'Intérieur) */
function construirePopupAccident(props) {
    const g = graviteAccident({ properties: props });
    const victimes = [props.tues ? `${props.tues} mort${props.tues > 1 ? "s" : ""}` : "", props.hospitalises ? `${props.hospitalises} blessé${props.hospitalises > 1 ? "s" : ""} hospitalisé${props.hospitalises > 1 ? "s" : ""}` : "", props.blesses ? `${props.blesses} blessé${props.blesses > 1 ? "s" : ""} léger${props.blesses > 1 ? "s" : ""}` : ""].filter(Boolean).join(", ");
    const route = [props.voie || props.route, props.agglo ? "en agglomération" : "hors agglomération"].filter(Boolean).join(", ");
    return `<div class="popup-fiche">
        ${entetePopup(g.color, g.icon, g.label, `Accident, ${titreAccident(props)}`, props.commune || "")}
        <div class="popup-fiche-section">
            ${victimes ? `<div class="popup-fiche-ligne">${echapperHtml(victimes)}</div>` : ""}
            ${route ? `<div class="popup-fiche-ligne">${echapperHtml(route)}${props.moment ? ` · ${echapperHtml(props.moment)}` : ""}</div>` : ""}
            ${(props.vehicules || []).length ? `<div class="popup-fiche-ligne">Véhicules : ${echapperHtml(props.vehicules.join(", "))}</div>` : ""}
        </div>
        <div class="popup-fiche-section"><div class="popup-fiche-precision">Accidents avec au moins un blessé, constatés par la gendarmerie ou la police. Position approximative. Source : ministère de l'Intérieur, fichier national des accidents corporels (BAAC).</div></div>
    </div>`;
}

function construirePopup(feature, layerConf) {
    const props = feature.properties || {};
    let html;
    if (layerConf.id === "carburants") html = construirePopupCarburant(props);
    else if (layerConf.id === "commerces") html = construirePopupCommerce(props);
    else if (layerConf.id === "banques") html = construirePopupBanque(props);
    else if (layerConf.id === "artisans") html = construirePopupArtisan(props);
    else if (layerConf.id === "associations") html = construirePopupAssociations(props);
    else if (layerConf.id === "mairies") html = construirePopupMairie(props);
    else if (layerConf.id === "bal") html = construirePopupBal(props);
    else if (layerConf.id === "cadastre") html = construirePopupCadastreBase(props);
    else if (layerConf.id === "dpe") html = construirePopupDpe(props);
    else if (layerConf.id === "mutations") html = construirePopupMutation(props, feature);
    else if (layerConf.id === "dechets") html = construirePopupDechet(props);
    else if (layerConf.id === "observationsNature") html = construirePopupObservationNature(props);
    else if (layerConf.id === "lockers") html = construirePopupLocker(props);
    else if (layerConf.id === "bibliotheques") html = construirePopupBibliotheque(props);
    else if (layerConf.id === "officesTourisme") html = construirePopupOfficeTourisme(props);
    else if (layerConf.id === "campingcar") html = construirePopupCampingCar(props);
    else if (layerConf.id === "pompiers") html = construirePopupPompiers(props);
    else if (layerConf.id === "gendarmerie") html = construirePopupGendarmerie(props);
    else if (layerConf.id === "franceServices") html = construirePopupFranceServices(props);
    else if (layerConf.id === "ehpad") html = construirePopupEhpad(props);
    else if (layerConf.id === "toilettes") html = construirePopupToilettes(props);
    else if (layerConf.id === "velo") html = construirePopupVelo(props);
    else if (layerConf.id === "catnat") html = construirePopupCatnat(props);
    else if (layerConf.id === "pointsRemarquablesBerce") html = construirePopupPointRemarquableBerce(props);
    else if (layerConf.id === "patrimoineRural") html = construirePopupPatrimoineRural(props);
    else if (layerConf.id === "irve") html = construirePopupIrve(props);
    else if (layerConf.id === "airecovoiturage") html = construirePopupCovoiturage(props);
    else if (layerConf.id === "marches") html = construirePopupMarche(props);
    else if (layerConf.id === "airesJeu") html = construirePopupAireJeu(props);
    else if (layerConf.id === "equipementSportif") html = construirePopupEquipementSportif(props);
    else if (layerConf.id === "petiteEnfance") html = construirePopupPetiteEnfance(props);
    else if (layerConf.id === "education") html = construirePopupEcole(props);
    else if (layerConf.id === "dae") html = construirePopupDae(props);
    else if (layerConf.id === "immeublesProteges") html = construirePopupMonument(props);
    else if (layerConf.id === "randonnees") html = construirePopupRandonnee(props);
    else if (layerConf.id === "arretsALEOP") html = construirePopupArretBus(props);
    else if (layerConf.id === "reseauALEOP") html = construirePopupLigneBus(props);
    else if (layerConf.id === "prixImmobilier") html = construirePopupPrixCommune(props);
    else if (layerConf.id === "demographie") html = construirePopupDemographie(props);
    else if (layerConf.id === "qualiteEau") html = construirePopupQualiteEau(props);
    else if (layerConf.id === "coursEau") html = construirePopupCoursEau(props);
    else if (layerConf.id === "lotsChasse") html = construirePopupLotChasse(props);
    else if (layerConf.id === "zonagePLUi") html = construirePopupZonePLUi(props);
    else if (layerConf.id === "rga") html = construirePopupRga(props);
    else if (layerConf.id === "vigieau") html = construirePopupVigieau(props);
    else if (layerConf.id === "chantiers") html = construirePopupChantier(props);
    else if (layerConf.id === "prsf") html = construirePopupPrsf(props);
    else if (layerConf.id === "donSang") html = construirePopupDonSang(props);
    else if (layerConf.id === "sante") html = construirePopupSante(feature);
    else if (layerConf.id === "evenements") html = construirePopupEvenement(props);
    else if (layerConf.id === "ppr") html = construirePopupPpr(props);
    else if (layerConf.id === "bruit") html = construirePopupBruit(props);
    else if (layerConf.id === "electricite") html = construirePopupElectricite(props);
    else if (layerConf.id === "parcellesForestieres") html = construirePopupParcelleForestiere(props);
    else if (layerConf.id === "pmi") html = construirePopupPmi(props);
    else if (layerConf.id === "numerique") html = construirePopupNumerique(props);
    else if (layerConf.id === "internetFixe") html = construirePopupInternetFixe(props);
    else if (layerConf.id === "antennes") html = construirePopupAntenne(props);
    else if (layerConf.id === "ens") html = construirePopupEns(props);
    else if (layerConf.id === "cultures") html = construirePopupCulture(props);
    else if (layerConf.id === "poissons") html = construirePopupPoissons(props);
    else if (layerConf.id === "accidents") html = construirePopupAccident(props);
    else html = construirePopupGenerique(feature, layerConf);
    /* Pas d'itinéraire vers un lieu d'accident ou un champ : ce ne sont pas des destinations. */
    if (layerConf.id === "accidents" || layerConf.id === "cultures" || layerConf.id === "bruit" || layerConf.id === "electricite") return html;
    return injecterItineraire(html, feature);
}
