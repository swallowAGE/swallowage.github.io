"""Construit budget.json : les comptes des communes de la Sarthe, année par année, pour hirundage.fr/budget.

Source : « Comptes individuels des communes » de la DGFiP (data.economie.gouv.fr, Licence Ouverte),
budget principal de chaque commune. Montants en milliers d'euros ; la population est celle retenue par
la DGFiP (population DGF). La moyenne de la strate (communes de même taille en France, même régime
fiscal) est gardée pour l'année la plus récente.

Usage : python3 budget/build_budget.py
"""
import json
import os
import time
import urllib.parse
import urllib.error
import urllib.request

API = "https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets/{}/exports/json"
JEUX = ["comptes-individuels-des-communes-fichier-global-2019-2020",
        "comptes-individuels-des-communes-fichier-global-2021",
        "comptes-individuels-des-communes-fichier-global-2022",
        "comptes-individuels-des-communes-fichier-global-2023-2024",
        "comptes-individuels-des-communes-fichier-global-2025",
        "comptes-individuels-des-communes-fichier-global-2026"]
PREMIERE_ANNEE = 2020
DEP = "072"
# Postes gardés (milliers d'euros). Ordre = ordre des colonnes dans le JSON.
POSTES = [
    "prod",    # recettes de fonctionnement
    "impo1",   # impôts locaux
    "dgf",     # dotation globale de fonctionnement (État)
    "charge",  # dépenses de fonctionnement
    "perso",   # charges de personnel
    "achat",   # achats et charges externes
    "subv",    # subventions versées (associations…)
    "fin",     # intérêts de la dette
    "depinv",  # dépenses d'investissement
    "equip",   # dépenses d'équipement
    "subr",    # subventions d'investissement reçues
    "emp",     # emprunts de l'année
    "dette",   # encours de la dette au 31/12
    "annu",    # annuité de la dette
    "caf",     # capacité d'autofinancement brute
    "cafn",    # CAF nette du remboursement de la dette
    "fdr",     # fonds de roulement
]


def telecharger(jeu):
    url = API.format(jeu) + "?" + urllib.parse.urlencode({"where": f'dep="{DEP}"'})
    for essai in range(5):
        try:
            with urllib.request.urlopen(url, timeout=300) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return []  # jeu de l'année pas encore publié
            if essai == 4:
                raise
        except OSError:
            if essai == 4:
                raise
        time.sleep(10 * (essai + 1))


NOMS_IGN = ("https://data.geopf.fr/wfs/ows?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature"
            "&TYPENAMES=ADMINEXPRESS-COG.LATEST:commune&OUTPUTFORMAT=application/json"
            "&PROPERTYNAME=nom_officiel,code_insee&COUNT=5000&CQL_FILTER=")


def noms_officiels():
    noms = {}
    url = NOMS_IGN + urllib.parse.quote("code_insee_du_departement='72'")
    with urllib.request.urlopen(url, timeout=120) as r:
        for f in json.load(r)["features"]:
            noms[f["properties"]["code_insee"]] = f["properties"]["nom_officiel"]
    return noms


def n(v):
    return round(float(v), 1) if v not in (None, "") else 0.0


def main():
    communes, strates = {}, {}
    for jeu in JEUX:
        for l in telecharger(jeu):
            an = int(l["an"])
            if an < PREMIERE_ANNEE:
                continue
            code = "72" + str(l["icom"]).zfill(3)
            c = communes.setdefault(code, {"n": l["inom"].title(), "a": {}})
            c["a"][str(an)] = [int(l.get("pop1") or 0)] + [n(l.get(k)) for k in POSTES]
            # Moyenne de la strate, en euros par habitant (champs « m… »)
            strates.setdefault(code, {})[str(an)] = {"t": l.get("nomsst1") or "",
                                                     "m": [n(l.get("m" + k)) for k in POSTES]}
    noms = noms_officiels()
    for code, c in communes.items():
        c["n"] = noms.get(code, c["n"])
        derniere = max(strates[code])
        c["s"] = strates[code][derniere]
    if len(communes) < 300:
        raise SystemExit(f"Seulement {len(communes)} communes : fichier existant gardé")
    annee = max(a for c in communes.values() for a in c["a"])
    sortie = os.path.join(os.path.dirname(os.path.abspath(__file__)), "budget.json")
    with open(sortie, "w", encoding="utf-8") as f:
        json.dump({"source": "Comptes individuels des communes, DGFiP (data.economie.gouv.fr)", "derniere": annee,
                   "postes": ["pop"] + POSTES, "communes": communes}, f, ensure_ascii=False, separators=(",", ":"))
    print(f"{len(communes)} communes, dernière année {annee} -> {sortie}")


if __name__ == "__main__":
    main()
