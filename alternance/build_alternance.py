"""Construit les données de hirundage.fr/alternance.

1. cfa.json : centres de formation d'apprentis (CFA) de la Sarthe et leurs sites
   (Région des Pays de la Loire, data.paysdelaloire.fr, ODbL). Sans clé.
2. offres.json : offres d'alternance et entreprises susceptibles de recruter des apprentis autour
   du Sud Sarthe (API La bonne alternance, api.apprentissage.beta.gouv.fr). Demande une clé
   d'API gratuite dans la variable d'environnement LBA_API_KEY (secret GitHub du même nom) :
   sans clé, offres.json n'est pas touché.

Usage : python3 alternance/build_alternance.py
"""
import json
import math
import os
import re
import time
import urllib.parse
import urllib.request

ICI = os.path.dirname(os.path.abspath(__file__))
CFA_URL = ("https://data.paysdelaloire.fr/api/explore/v2.1/catalog/datasets/"
           "234400034_cfa-et-sites-satellites-des-cfa-des-pays-de-la-loire/exports/json")
LBA_URL = "https://api.apprentissage.beta.gouv.fr/api/job/v1/search"
# Points de recherche couvrant GéoBercé, GéoBelinois et GéoSudSarthe (rayon 30 km chacun).
CENTRES = {
    "Montval-sur-Loir": (47.696, 0.404),
    "La Chartre-sur-le-Loir": (47.731, 0.576),
    "Le Grand-Lucé": (47.862, 0.469),
    "Écommoy": (47.826, 0.274),
    "Mayet": (47.760, 0.272),
    "Le Lude": (47.646, 0.157),
}
RAYON_KM = 30


def lire(url, entetes=None, essais=4):
    req = urllib.request.Request(url, headers=entetes or {})
    for essai in range(essais):
        try:
            with urllib.request.urlopen(req, timeout=180) as r:
                return json.load(r)
        except urllib.error.HTTPError:
            raise
        except OSError:
            if essai == essais - 1:
                raise
            time.sleep(10 * (essai + 1))


def joli(texte):
    """« SABLE SUR SARTHE » -> « Sable sur Sarthe » (les accents manquent dans la source)."""
    if not texte or not texte.isupper():
        return texte
    petits = {"sur", "le", "la", "les", "de", "du", "des", "en", "et", "aux", "sous", "l", "d"}
    mots = re.split(r"(\s+|-)", texte.lower())
    return "".join(m if m in petits and i else m.capitalize() for i, m in enumerate(mots))


def construire_cfa():
    lignes = lire(CFA_URL)
    cfa = []
    for l in lignes:
        cp = str(l.get("code_posta") or "").split(".")[0]
        if not cp.startswith("72") or l.get("x") is None:
            continue
        nom = (l.get("nom_usuel") or l.get("nom_site") or l.get("nom_cfa") or "").strip()
        if not nom or nom.lower() == "none":
            nom = (l.get("nom_cfa") or "CFA").strip()
        cfa.append({"nom": nom, "adresse": l.get("adresse"), "cp": cp, "ville": joli(l.get("ville")),
                    "lat": round(l["y"], 5), "lon": round(l["x"], 5), "uai": l.get("uai_site")})
    if len(cfa) < 10:
        raise SystemExit(f"Seulement {len(cfa)} CFA : cfa.json gardé")
    cfa.sort(key=lambda c: (c["ville"] or "", c["nom"]))
    with open(os.path.join(ICI, "cfa.json"), "w", encoding="utf-8") as f:
        json.dump({"source": "CFA et sites des CFA des Pays de la Loire, Région des Pays de la Loire (ODbL)",
                   "cfa": cfa}, f, ensure_ascii=False, separators=(",", ":"))
    print(f"cfa : {len(cfa)} sites en Sarthe")


def chemin(d, *cles):
    for c in cles:
        if not isinstance(d, dict):
            return None
        d = d.get(c)
    return d


def point(obj):
    g = chemin(obj, "workplace", "location", "geopoint") or chemin(obj, "workplace", "geopoint") or {}
    coords = g.get("coordinates") if isinstance(g, dict) else None
    if coords and len(coords) == 2:
        return round(coords[1], 5), round(coords[0], 5)
    return None, None


def lieu(obj):
    lat, lon = point(obj)
    return {
        "entreprise": chemin(obj, "workplace", "name") or chemin(obj, "workplace", "legal_name") or chemin(obj, "workplace", "brand"),
        "siret": chemin(obj, "workplace", "siret"),
        "activite": chemin(obj, "workplace", "domain", "naf", "label"),
        "taille": chemin(obj, "workplace", "size"),
        "adresse": chemin(obj, "workplace", "location", "address"),
        "lat": lat, "lon": lon,
    }


def construire_offres(cle):
    entetes = {"Authorization": f"Bearer {cle}", "Accept": "application/json"}
    offres, entreprises = {}, {}
    for nom, (lat, lon) in CENTRES.items():
        url = LBA_URL + "?" + urllib.parse.urlencode({"latitude": lat, "longitude": lon, "radius": RAYON_KM})
        rep = lire(url, entetes)
        for job in rep.get("jobs") or []:
            ident = chemin(job, "identifier", "id") or job.get("id")
            if not ident or ident in offres:
                continue
            o = lieu(job)
            o.update({
                "titre": chemin(job, "offer", "title"),
                "diplome": chemin(job, "offer", "target_diploma", "label"),
                "debut": (chemin(job, "contract", "start") or "")[:10] or None,
                "duree": chemin(job, "contract", "duration"),
                "lien": chemin(job, "apply", "url"),
                "partenaire": chemin(job, "identifier", "partner_label"),
            })
            if o["lat"] is not None:
                offres[ident] = o
        for rec in rep.get("recruiters") or []:
            e = lieu(rec)
            cle_e = e["siret"] or (e["entreprise"], e["adresse"])
            if e["lat"] is not None and e["entreprise"]:
                e["lien"] = chemin(rec, "apply", "url")
                entreprises[str(cle_e)] = e
        time.sleep(1)
    if not offres and not entreprises:
        raise SystemExit("La bonne alternance : aucune réponse exploitable, offres.json gardé")
    with open(os.path.join(ICI, "offres.json"), "w", encoding="utf-8") as f:
        json.dump({"source": "La bonne alternance (API apprentissage, DGEFP)", "maj": time.strftime("%Y-%m-%d"),
                   "offres": list(offres.values()), "entreprises": list(entreprises.values())},
                  f, ensure_ascii=False, separators=(",", ":"))
    print(f"la bonne alternance : {len(offres)} offres, {len(entreprises)} entreprises")


def main():
    construire_cfa()
    cle = os.environ.get("LBA_API_KEY", "").strip()
    if cle:
        construire_offres(cle)
    else:
        print("LBA_API_KEY absente : offres.json non mis à jour")


if __name__ == "__main__":
    main()
