#!/usr/bin/env python3
"""Prépare une image générée (Gemini, ChatGPT…) pour le jeu.

- retire le fond uni (blanc ou presque) en partant des bords, sans toucher
  aux zones claires à l'intérieur de l'objet ;
- recadre au plus près, puis pose l'objet en bas d'un carré 512 × 512
  avec une petite marge (le jeu « plante » chaque objet par le bas) ;
- enregistre un PNG transparent sous le nom attendu par le jeu.

Utilisation :  python3 outils/importer-image.py image-source.png img/cow.png
               (option --gauche pour retourner un animal tourné vers la droite,
                --centre pour une icône : centrée au lieu de posée en bas)

Planche de plusieurs dessins (lus de haut en bas, de gauche à droite ;
« - » pour sauter un dessin) :
               python3 outils/importer-image.py --planche planche.jpg cat dog - cow
"""
import sys
from collections import deque
from PIL import Image, ImageChops, ImageFilter

TAILLE, MARGE = 512, 0.05


def retirer_fond(im, tolerance=38):
    im = im.convert("RGBA")
    w, h = im.size
    px = im.load()
    # couleur du fond : moyenne des quatre coins
    coins = [px[0, 0], px[w - 1, 0], px[0, h - 1], px[w - 1, h - 1]]
    fond = tuple(sum(c[i] for c in coins) // 4 for i in range(3))
    proche = lambda c: c[3] < 20 or sum(abs(c[i] - fond[i]) for i in range(3)) <= tolerance
    masque = Image.new("L", (w, h), 255)
    m = masque.load()
    file = deque([(x, y) for x in range(w) for y in (0, h - 1)] + [(x, y) for y in range(h) for x in (0, w - 1)])
    while file:
        x, y = file.popleft()
        if not (0 <= x < w and 0 <= y < h) or m[x, y] == 0 or not proche(px[x, y]):
            continue
        m[x, y] = 0
        file.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
    # bord adouci : un léger flou sur le masque, puis on garde l'alpha d'origine si plus petit
    masque = masque.filter(ImageFilter.GaussianBlur(1.2))
    alpha = Image.eval(Image.merge("L", [masque]), lambda v: v)
    r, g, b, a = im.split()
    im.putalpha(ImageChops.darker(a, alpha))
    return im


def decouper_planche(im, seuil=0.004):
    """Sépare une planche de plusieurs dessins : renvoie une image par dessin,
    rangées de haut en bas puis de gauche à droite."""
    alpha = im.getchannel("A").point(lambda v: 255 if v > 128 else 0)
    gros = alpha.filter(ImageFilter.MaxFilter(7))  # relie pattes, queue, cornes…
    w, h = gros.size
    g = gros.load()
    vu = set()
    boites = []
    for y0 in range(0, h, 3):
        for x0 in range(0, w, 3):
            if g[x0, y0] == 0 or (x0, y0) in vu:
                continue
            file, bx = deque([(x0, y0)]), [x0, y0, x0, y0]
            vu.add((x0, y0))
            n = 0
            while file:
                x, y = file.popleft()
                n += 1
                bx = [min(bx[0], x), min(bx[1], y), max(bx[2], x), max(bx[3], y)]
                for v in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                    if 0 <= v[0] < w and 0 <= v[1] < h and v not in vu and g[v]:
                        vu.add(v)
                        file.append(v)
            if n > seuil * w * h:
                boites.append((bx[0], bx[1], bx[2] + 1, bx[3] + 1))
    # regroupe en rangées (centres verticaux proches), puis tri gauche → droite
    boites.sort(key=lambda b: (b[1] + b[3]) / 2)
    rangees = []
    for b in boites:
        c = (b[1] + b[3]) / 2
        if rangees and abs(c - rangees[-1][0]) < (b[3] - b[1]) / 2:
            rangees[-1][1].append(b)
        else:
            rangees.append([c, [b]])
    ordre = [b for _, r in rangees for b in sorted(r)]
    return [im.crop(b) for b in ordre]


def mettre_au_format(im, centre=False):
    boite = im.getchannel("A").point(lambda v: 255 if v > 12 else 0).getbbox()
    if boite:
        im = im.crop(boite)
    place = int(TAILLE * (1 - 2 * MARGE))
    k = place / max(im.size)  # agrandit aussi les petits dessins d'une planche
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    carre = Image.new("RGBA", (TAILLE, TAILLE), (0, 0, 0, 0))
    x = (TAILLE - im.width) // 2
    y = (TAILLE - im.height) // 2 if centre else TAILLE - int(TAILLE * MARGE) - im.height  # posé en bas (objets) ou centré (icônes)
    carre.alpha_composite(im, (x, y))
    return carre


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if "--planche" in sys.argv and len(args) >= 2:
        dessins = decouper_planche(retirer_fond(Image.open(args[0])))
        noms = args[1:]
        if len(dessins) != len(noms):
            sys.exit(f"{len(dessins)} dessins trouvés, {len(noms)} noms donnés")
        for nom, d in zip(noms, dessins):
            if nom != "-":
                mettre_au_format(d, "--centre" in sys.argv).save(f"img/{nom}.png", optimize=True)
                print("ok :", f"img/{nom}.png")
        sys.exit()
    if len(args) != 2:
        sys.exit(__doc__)
    image = Image.open(args[0])
    image = image if (image.mode == "RGBA" and image.getextrema()[3][0] < 250) else retirer_fond(image)
    if "--gauche" in sys.argv:
        image = image.transpose(Image.FLIP_LEFT_RIGHT)
    mettre_au_format(image, "--centre" in sys.argv).save(args[1], optimize=True)
    print("ok :", args[1])
