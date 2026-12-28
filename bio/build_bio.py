"""Construit bio.json : producteurs et commerces bio certifiés de la Sarthe et des environs.

Source : annuaire des professionnels bio de l'Agence Bio (API ouverte opendata.agencebio.org,
Licence Ouverte). Seuls les opérateurs engagés et certifiés sont gardés, avec leur lieu d'activité.
On ne garde ni le nom du gérant, ni les e-mails, ni les téléphones : seulement le nom de l'entreprise,
sa commune, ce qu'elle produit ou vend, ses façons de vendre et son site web.

Usage : python3 bio/build_bio.py
"""
import json
import os
import time
import urllib.parse
import urllib.request

API = "https://opendata.agencebio.org/api/gouv/operateurs/"
DEPARTEMENTS = ["72", "37", "41", "49", "53", "61", "28"]
# Sarthe élargie d'une dizaine de kilomètres
LAT, LON = (47.48, 48.53), (-0.60, 0.99)


def page(dep, debut):
    url = API + "?" + urllib.parse.urlencode({"departements": dep, "nb": 1000, "debut": debut, "filtrerEngages": 1})
    for essai in range(5):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "hirundage-bio/1.0", "Accept": "application/json"})
            with urllib.request.urlopen(req, timeout=120) as r:
                return json.load(r)
        except OSError:
            if essai == 4:
                raise
            time.sleep(10 * (essai + 1))


def tous(dep):
    items, debut = [], 0
    while True:
        j = page(dep, debut)
        items += j["items"]
        debut += 1000
        if debut >= j["nbTotal"] or not j["items"]:
            return items


NOMS_IGN = ("https://data.geopf.fr/wfs/ows?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature"
            "&TYPENAMES=ADMINEXPRESS-COG.LATEST:commune&OUTPUTFORMAT=application/json"
            "&PROPERTYNAME=nom_officiel,code_insee&COUNT=5000&CQL_FILTER=")


def noms_officiels():
    """Nom officiel des communes avec accents (IGN, Admin Express)."""
    noms = {}
    for d in DEPARTEMENTS:
        url = NOMS_IGN + urllib.parse.quote(f"code_insee_du_departement='{d}'")
        with urllib.request.urlopen(url, timeout=120) as r:
            for f in json.load(r)["features"]:
                noms[f["properties"]["code_insee"]] = f["properties"]["nom_officiel"]
    return noms


def propre(nom):
    nom = " ".join((nom or "").split())
    if nom.isupper():
        nom = nom.title().replace("Earl", "EARL").replace("Gaec", "GAEC").replace("Scea", "SCEA").replace("Sarl", "SARL") \
            .replace("Sas ", "SAS ").replace("Eurl", "EURL").replace("Sca ", "SCA ").replace("Sa ", "SA ")
    return nom


def main():
    vus, sortie = set(), []
    noms = noms_officiels()
    for dep in DEPARTEMENTS:
        for o in tous(dep):
            if o["id"] in vus:
                continue
            certifie = any(c.get("etatCertification") in ("ENGAGEE", "CERTIFIEE") for c in o.get("certificats") or [])
            if not certifie:
                continue
            for a in o.get("adressesOperateurs") or []:
                if not a.get("active") or a.get("lat") is None or "Lieux d'activité" not in (a.get("typeAdresseOperateurs") or []):
                    continue
                lat, lon = float(a["lat"]), float(a["long"])
                if dep != "72" and not (LAT[0] <= lat <= LAT[1] and LON[0] <= lon <= LON[1]):
                    continue
                if dep == "72" and not str(a.get("codeCommune") or "").startswith("72"):
                    continue
                v = o.get("venteAnnuaire") or {}
                cats = [c["nom"] for c in o.get("categories") or []]
                vente = (1 if v.get("venteParticuliers") or "Vente aux consommateurs" in cats else 0)
                nom = o.get("denominationcourante") or o.get("raisonSociale")
                vus.add(o["id"])
                sortie.append({
                    "n": propre(nom),
                    "c": noms.get(a.get("codeCommune") or "", (a.get("ville") or "").title()),
                    "i": a.get("codeCommune") or "",
                    "y": round(lat, 3), "x": round(lon, 3),
                    "a": sorted({x["nom"] for x in o.get("annuaireActivites") or []}),
                    "p": sorted({p["nom"] for p in o.get("productions") or []})[:8],
                    "v": vente,
                    "w": next((s.get("url") for s in o.get("siteWebs") or [] if s.get("url")), None),
                })
                break
    if len(sortie) < 400:
        raise SystemExit(f"Seulement {len(sortie)} opérateurs : fichier existant gardé")
    sortie.sort(key=lambda o: o["n"])
    chemin = os.path.join(os.path.dirname(os.path.abspath(__file__)), "bio.json")
    with open(chemin, "w", encoding="utf-8") as f:
        json.dump({"source": "Annuaire des professionnels bio, Agence Bio", "maj": time.strftime("%Y-%m-%d"),
                   "operateurs": sortie}, f, ensure_ascii=False, separators=(",", ":"))
    print(f"{len(sortie)} opérateurs -> {chemin}")


if __name__ == "__main__":
    main()
