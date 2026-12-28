"""Construit associations/communes/<insee>.json et associations/index.json pour hirundage.fr/associations.

Source : Répertoire national des associations (RNA, ministère de l'Intérieur, Licence Ouverte), fichier
« Waldec » mensuel publié sur data.gouv.fr. Seules les associations actives (ni dissoutes ni supprimées)
dont le siège est en Sarthe sont gardées. Les associations politiques (thème 001) sont écartées.
On ne garde que le nom, l'objet, le thème, la commune du siège, le site web et les dates de création et
de dernière déclaration en préfecture : jamais l'adresse du siège (souvent celle d'un bénévole) ni le
nom des dirigeants.

Usage : python3 associations/build_associations.py [chemin/vers/rna_waldec_AAAAMMJJ.zip]
"""
import csv
import io
import json
import os
import re
import shutil
import sys
import tempfile
import time
import urllib.request
import zipfile

DATASET = "https://www.data.gouv.fr/api/1/datasets/repertoire-national-des-associations/"
DEP = "72"
ICI = os.path.dirname(os.path.abspath(__file__))

# Thèmes de la nomenclature Waldec (3 premiers chiffres de objet_social1), regroupés en familles.
FAMILLES = {
    "011": "sport", "013": "chasse",
    "006": "culture", "005": "culture", "016": "culture",
    "007": "loisirs", "009": "loisirs", "034": "loisirs",
    "010": "patrimoine", "038": "patrimoine",
    "014": "amicales", "002": "amicales", "036": "amicales",
    "015": "education", "018": "education",
    "017": "sante", "021": "social", "019": "social", "020": "social", "003": "social", "004": "social", "032": "social",
    "024": "environnement",
    "022": "economie", "023": "economie", "030": "economie",
    "040": "spiritualite",
}
ECARTES = {"001"}  # activités politiques


def dernier_zip():
    with urllib.request.urlopen(DATASET, timeout=60) as r:
        res = json.load(r)["resources"]
    waldec = sorted((x for x in res if re.search(r"rna_waldec_\d{8}\.zip$", x["url"])), key=lambda x: x["url"])
    return waldec[-1]["url"]


def telecharger(url, dest):
    for essai in range(8):
        try:
            deja = os.path.getsize(dest) if os.path.exists(dest) else 0
            req = urllib.request.Request(url, headers={"Range": f"bytes={deja}-"} if deja else {})
            with urllib.request.urlopen(req, timeout=300) as r, open(dest, "ab" if deja else "wb") as f:
                shutil.copyfileobj(r, f, 1 << 20)
            return
        except OSError:
            if essai == 7:
                raise
            time.sleep(10 * (essai + 1))


PETITS = {"de", "du", "des", "la", "le", "les", "et", "en", "sur", "sous", "aux", "au", "à", "d", "l", "pour", "par", "dans"}
SIGLES = {"ADMR", "FNACA", "UNC", "AFN", "APE", "APEL", "USEP", "UFOLEP", "MJC", "FC", "AS", "US", "ESC", "CCAS", "ACPG", "CATM",
          "VTT", "BMX", "ASPTT", "FNATH", "ADAPEI", "UNRPA", "CLIC", "AAPPMA", "ACCA", "OGEC", "AFR", "GDA", "CUMA", "SNSM",
          "CFA", "IME", "EHPAD", "MAM", "RAM", "ESAT", "UNSS", "GV", "ASC", "AJ", "CSM", "JSP", "AMAP", "SEL", "BD", "CE",
          "CAF", "MSA", "ACM", "ALSH", "GEM", "AFM", "APF", "CGT", "CFDT", "FO", "FNSEA", "JA", "GAEC", "SCI", "AG", "TT",
          "ADPEP", "PEP", "FCPE", "DDEN", "UDAF", "ADMR", "AVF", "FFR", "FFF", "OMS", "CDOS", "ESL", "ACL", "RC", "HB", "BB"}


def joli(t):
    """Remet en minuscules les noms écrits tout en capitales, en gardant les sigles connus ou pointés."""
    t = " ".join((t or "").replace("''", "'").split())
    mots = t.split(" ")
    if len(mots) > 1 and mots[0].upper() == mots[1].upper():  # « ASSOCIATION ASSOCIATION … » des vieux fichiers
        mots = mots[1:]
        t = " ".join(mots)
    if sum(c.isupper() for c in t) < 0.6 * max(1, sum(c.isalpha() for c in t)):
        return t[:1].upper() + t[1:]
    sortie = []
    for i, m in enumerate(mots):
        nu = m.strip("()'\",.:;!?«»")
        if nu.upper() in SIGLES or "." in nu.strip(".") or (m.startswith("(") and m.endswith(")") and len(nu) <= 8) \
                or (nu.isalpha() and len(nu) >= 2 and not re.search(r"[AEIOUYÉÈÊÀÂÎÔÛ]", nu)):
            sortie.append(m)
            continue
        b = m.lower()
        b = re.sub(r"(^|[-'(\"])(\w)", lambda x: x.group(1) + x.group(2).upper(), b)
        if i and m.lower() in PETITS:
            b = m.lower()
        sortie.append(b)
    r = " ".join(sortie)
    r = re.sub(r"\b(D|L)'", lambda x: x.group(1).lower() + "'", r)
    r = re.sub(r"-(Sur|Sous|Le|La|Les|De|Du|Des|En|Et|Aux)-", lambda x: "-" + x.group(1).lower() + "-", r)
    return r[:1].upper() + r[1:]


def date(s):
    return s[:10] if s and not s.startswith("0001") else ""


def main():
    tmp = tempfile.mkdtemp()
    try:
        if len(sys.argv) > 1:
            zpath = sys.argv[1]
        else:
            url = dernier_zip()
            zpath = os.path.join(tmp, "rna.zip")
            print("Téléchargement", url)
            telecharger(url, zpath)
        with zipfile.ZipFile(zpath) as z:
            nom = next(n for n in z.namelist() if n.endswith(f"_dpt_{DEP}.csv"))
            stamp = re.search(r"(\d{8})", nom).group(1)
            texte = io.TextIOWrapper(z.open(nom), encoding="utf-8-sig", newline="")
            lignes = list(csv.DictReader(texte, delimiter=";"))
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

    communes = {}
    for r in lignes:
        if r["position"] != "A" or not date(r["date_creat"]) and not date(r["date_decla"]):
            continue
        if date(r["date_disso"]):
            continue
        insee = r["adrs_codeinsee"].strip()
        if not insee.startswith(DEP):
            continue
        theme = (r["objet_social1"] or "").strip()[:3]
        if theme in ECARTES:
            continue
        derniere = max(date(r["date_decla"]), date(r["date_publi"]), date(r["date_creat"]))
        site = (r["siteweb"] or "").strip()
        if site and not site.lower().startswith("http"):
            site = "https://" + site
        if not re.match(r"^https?://[\w.-]+\.[a-z]{2,}(/\S*)?$", site, re.I):
            site = ""
        objet = " ".join((r["objet"] or "").split())
        if len(objet) > 260:
            objet = objet[:257].rsplit(" ", 1)[0] + "…"
        communes.setdefault(insee, []).append({
            "id": r["id"], "n": joli(r["titre"]), "o": objet[:1].upper() + objet[1:], "f": FAMILLES.get(theme, "autres"),
            "c": date(r["date_creat"])[:4], "d": derniere[:4], "w": site or None,
        })
    if sum(len(v) for v in communes.values()) < 15000:
        raise SystemExit("Trop peu d'associations : fichiers existants gardés")

    dossier = os.path.join(ICI, "communes")
    shutil.rmtree(dossier, ignore_errors=True)
    os.makedirs(dossier)
    index = {}
    for insee, liste in communes.items():
        liste.sort(key=lambda a: (-int(a["d"] or 0), a["n"]))
        with open(os.path.join(dossier, insee + ".json"), "w", encoding="utf-8") as f:
            json.dump(liste, f, ensure_ascii=False, separators=(",", ":"))
        recentes = sum(1 for a in liste if int(a["d"] or 0) >= int(stamp[:4]) - 10)
        index[insee] = [len(liste), recentes]
    with open(os.path.join(ICI, "index.json"), "w", encoding="utf-8") as f:
        json.dump({"source": "Répertoire national des associations (RNA), ministère de l'Intérieur",
                   "fichier": f"{stamp[:4]}-{stamp[4:6]}-{stamp[6:]}", "communes": index}, f, ensure_ascii=False, separators=(",", ":"))
    print(f"{sum(len(v) for v in communes.values())} associations dans {len(communes)} communes (fichier du {stamp})")


if __name__ == "__main__":
    main()
