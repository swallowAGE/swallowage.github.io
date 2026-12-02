#!/usr/bin/env python3
"""Prépare une image générée (Gemini, ChatGPT…) pour le jeu.

- retire le fond uni (blanc ou presque) en partant des bords, sans toucher
  aux zones claires à l'intérieur de l'objet ;
- recadre au plus près, puis pose l'objet en bas d'un carré 512 × 512
  avec une petite marge (le jeu « plante » chaque objet par le bas) ;
- enregistre un PNG transparent sous le nom attendu par le jeu.

Utilisation :  python3 outils/importer-image.py image-source.png img/cow.png
               (option --gauche pour retourner un animal tourné vers la droite)
"""
import sys
from collections import deque
from PIL import Image, ImageFilter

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
    a = Image.fromarray(__import__("numpy").minimum(__import__("numpy").array(a), __import__("numpy").array(alpha))) if _numpy() else alpha
    im.putalpha(a)
    return im


def _numpy():
    try:
        import numpy  # noqa: F401
        return True
    except ImportError:
        return False


def mettre_au_format(im):
    boite = im.getchannel("A").point(lambda v: 255 if v > 12 else 0).getbbox()
    if boite:
        im = im.crop(boite)
    place = int(TAILLE * (1 - 2 * MARGE))
    im.thumbnail((place, place), Image.LANCZOS)
    carre = Image.new("RGBA", (TAILLE, TAILLE), (0, 0, 0, 0))
    x = (TAILLE - im.width) // 2
    y = TAILLE - int(TAILLE * MARGE) - im.height  # posé en bas
    carre.alpha_composite(im, (x, y))
    return carre


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if len(args) != 2:
        sys.exit(__doc__)
    image = Image.open(args[0])
    image = image if (image.mode == "RGBA" and image.getextrema()[3][0] < 250) else retirer_fond(image)
    if "--gauche" in sys.argv:
        image = image.transpose(Image.FLIP_LEFT_RIGHT)
    mettre_au_format(image).save(args[1], optimize=True)
    print("ok :", args[1])
