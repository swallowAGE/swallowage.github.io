"""Construit impots.json à partir de « Fiscalité locale des particuliers » (DGFiP, data.economie.gouv.fr).

Taux votés chaque année par commune (Sarthe) : taxe foncière sur les propriétés bâties (commune,
intercommunalité, taxe GEMAPI, taxe spéciale d'équipement), taxe d'enlèvement des ordures ménagères
(taux plein), taxe d'habitation (résidences secondaires) et taxe foncière sur le non bâti.

Usage : python3 impots/build_impots.py
"""
import json
import os
import time
import urllib.parse
import urllib.request

API = ("https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets/"
       "fiscalite-locale-des-particuliers/exports/json")
DEPARTEMENTS = ["72"]
PREMIERE_ANNEE = 2020


def telecharger():
    filtre = " or ".join(f'dep="{d}"' for d in DEPARTEMENTS)
    url = API + "?" + urllib.parse.urlencode({"where": filtre})
    for essai in range(5):
        try:
            with urllib.request.urlopen(url, timeout=300) as r:
                return json.load(r)
        except OSError:
            if essai == 4:
                raise
            time.sleep(10 * (essai + 1))


NOMS_IGN = ("https://data.geopf.fr/wfs/ows?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature"
            "&TYPENAMES=ADMINEXPRESS-COG.LATEST:commune&OUTPUTFORMAT=application/json"
            "&PROPERTYNAME=nom_officiel,code_insee&COUNT=5000&CQL_FILTER=")


def noms_officiels():
    """Nom officiel avec accents (IGN, Admin Express) : la DGFiP écrit « TELOCHE »."""
    noms = {}
    for d in DEPARTEMENTS:
        url = NOMS_IGN + urllib.parse.quote(f"code_insee_du_departement='{d}'")
        with urllib.request.urlopen(url, timeout=120) as r:
            for f in json.load(r)["features"]:
                noms[f["properties"]["code_insee"]] = f["properties"]["nom_officiel"]
    return noms


def t(v):
    return round(float(v), 3) if v not in (None, "") else 0.0


def main():
    communes = {}
    noms = noms_officiels()
    for l in telecharger():
        if int(l["exercice"]) < PREMIERE_ANNEE:
            continue
        code = l.get("insee_com") or (l["dep"] + l["com"])
        c = communes.setdefault(code, {"n": l["libcom"].title().replace("-Sur-", "-sur-").replace("-Le-", "-le-")
                                         .replace("-La-", "-la-").replace("-Les-", "-les-").replace("-En-", "-en-")
                                         .replace("-Du-", "-du-").replace("-De-", "-de-").replace("-Des-", "-des-")
                                         .replace("-Sous-", "-sous-").replace("-Aux-", "-aux-"),
                                    "epci": l.get("q03"), "a": {}})
        # [TFB global, TFB commune, TFB interco, GEMAPI + TSE + TASA, TEOM taux plein, TH global, TFNB global]
        c["a"][l["exercice"]] = [
            t(l.get("taux_global_tfb")), t(l.get("e12vote")), t(l.get("e32vote")),
            round(t(l.get("e52")) + t(l.get("e52a")) + t(l.get("e52tasa")) + t(l.get("e52ggemapi")), 3),
            t(l.get("taux_plein_teom")), t(l.get("taux_global_th")), t(l.get("taux_global_tfnb")),
        ]
        if int(l["exercice"]) >= max(int(a) for a in c["a"]):
            c["epci"] = l.get("q03")
    for code, c in communes.items():
        c["n"] = noms.get(code, c["n"])
    if len(communes) < 300:
        raise SystemExit(f"Seulement {len(communes)} communes : fichier existant gardé")
    annee = max(a for c in communes.values() for a in c["a"])
    sortie = os.path.join(os.path.dirname(os.path.abspath(__file__)), "impots.json")
    with open(sortie, "w", encoding="utf-8") as f:
        json.dump({"source": "Fiscalité locale des particuliers, DGFiP (data.economie.gouv.fr)", "derniere": annee,
                   "communes": communes}, f, ensure_ascii=False, separators=(",", ":"))
    print(f"{len(communes)} communes, dernière année {annee} -> {sortie}")


if __name__ == "__main__":
    main()
