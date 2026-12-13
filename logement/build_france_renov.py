"""Conseillers France Rénov' de la Sarthe : logement/france-renov.json.

Source : Anah, « Liste des communes et Espaces Conseil France Rénov' associés » (data.gouv.fr,
Licence Ouverte 2.0, mise à jour chaque jour). On ne garde que la Sarthe : pour chaque commune,
l'espace conseil qui la couvre, avec ses coordonnées publiques.

Usage : python3 logement/build_france_renov.py
"""
import csv
import io
import json
import os
import re
import sys
import time
import urllib.request

JEU = "https://www.data.gouv.fr/api/1/datasets/6a1d5761c0e706be4aaef8e4/"
DEP = "72"
SORTIE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "france-renov.json")


def lire(url, timeout=300):
    for essai in range(5):
        try:
            with urllib.request.urlopen(url, timeout=timeout) as r:
                return r.read()
        except Exception as e:
            print(f"essai {essai + 1} : {e}", flush=True)
            time.sleep(5 * (essai + 1))
    sys.exit(f"Injoignable : {url}")


def tel(t):
    t = re.sub(r"\D", "", t or "")
    return " ".join(t[i:i + 2] for i in range(0, 10, 2)) if len(t) == 10 else ""


def horaires(h):
    try:
        lignes = [x.strip() for x in json.loads(h or "[]") if x and x.strip()]
    except ValueError:
        lignes = [h.strip()] if h and h.strip() else []
    return lignes


VILLES = {"MANS": "Le Mans", "LE MANS": "Le Mans", "FLECHE": "La Flèche", "LA FLECHE": "La Flèche", "ALENCON": "Alençon"}


def ville(v):
    v = (v or "").strip()
    return VILLES.get(v.upper(), v.title().replace("-Sur-", "-sur-").replace(" En ", "-en-"))


def site(s):
    s = (s or "").strip()
    if not s:
        return ""
    return s if s.startswith("http") else "https://" + s


def main():
    jeu = json.loads(lire(JEU, 120))
    url = next(r["url"] for r in jeu["resources"] if r["format"] == "csv" and "dictionnaire" not in r["title"].lower())
    texte = lire(url).decode("utf-8-sig")
    structures, communes = {}, {}
    for r in csv.DictReader(io.StringIO(texte)):
        if r["Code Insee Departement"] != DEP:
            continue
        sid = r["Id Structure"]
        if sid not in structures:
            structures[sid] = {
                "nom": r["Nom Structure"].strip(),
                "tel": tel(r["Telephone Structure"]),
                "email": (r["Email Structure"] or "").strip(),
                "site": site(r["Site Internet Structure"]),
                "adresse": " ".join(x for x in [r["Adresse Structure"].strip(), r["Code Postal Structure"].strip(),
                                                ville(r["Commune Structure"])] if x),
                "horaires": horaires(r["Horaires Structure"]),
            }
        communes[r["Code Insee Commune"]] = sid
    if len(communes) < 100:
        sys.exit(f"Seulement {len(communes)} communes : fichier existant gardé")
    # Identifiants courts pour un fichier plus léger.
    ids = {sid: str(i) for i, sid in enumerate(sorted(structures, key=lambda s: structures[s]["nom"]))}
    sortie = {"source": "Anah, Espaces Conseil France Rénov' (data.gouv.fr)",
              "structures": {ids[s]: v for s, v in structures.items()},
              "communes": {c: ids[s] for c, s in sorted(communes.items())}}
    with open(SORTIE, "w", encoding="utf-8") as f:
        json.dump(sortie, f, ensure_ascii=False, separators=(",", ":"), sort_keys=True)
        f.write("\n")
    print(f"{SORTIE} : {len(communes)} communes, {len(structures)} espaces conseil")


if __name__ == "__main__":
    main()
