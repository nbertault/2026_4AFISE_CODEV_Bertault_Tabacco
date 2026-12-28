#!/usr/bin/env python3
"""Vérifie le PDF du rapport et localise les titres de section.

Deux usages :

- `pages_des_sections(pdf, contenu)` : renvoie {titre: numéro de page}, utilisé
  par `generer.py` pour remplir le sommaire statique.
- `python verifier.py rapport/rapport-projet.pdf` : contrôle complet du PDF
  final (pagination, sections, mentions obligatoires, marqueurs restants).

Aucune dépendance au navigateur : uniquement `pypdf` et le JSON de contenu.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

from pypdf import PdfReader

DOSSIER = Path(__file__).resolve().parent
CONTENU = DOSSIER.parent / "contenu.json"

INTERDITS = ("HARBER", "3A Informatique")
MARQUEURS = ("à compléter", "à valider", "[URI")


def _normaliser(texte: str) -> str:
    return re.sub(r"\s+", " ", texte).strip()


def _pages(pdf: Path) -> list[str]:
    lecteur = PdfReader(str(pdf))
    return [_normaliser(page.extract_text() or "") for page in lecteur.pages]


def pages_des_sections(pdf: Path, contenu: dict) -> dict[str, int]:
    """Page de chaque titre, en ignorant la couverture et le sommaire."""
    textes = _pages(pdf)
    resultat: dict[str, int] = {}
    for section in contenu["sections"]:
        titre = _normaliser(section["titre"])
        for index in range(2, len(textes)):
            if titre in textes[index]:
                resultat[section["titre"]] = index + 1
                break
    return resultat


def verifier(pdf: Path, contenu: dict, attendu: int | None = None) -> int:
    textes = _pages(pdf)
    total = len(textes)
    complet = " ".join(textes)
    problemes: list[str] = []
    avertissements: list[str] = []

    print(f"PDF      : {pdf}")
    print(f"Pages    : {total}")

    if attendu is not None and total != attendu:
        problemes.append(f"{attendu} pages attendues, {total} obtenues")

    pages = pages_des_sections(pdf, contenu)
    for section in contenu["sections"]:
        titre = section["titre"]
        if titre in pages:
            print(f"  p.{pages[titre]:>2}  {titre}")
        else:
            problemes.append(f"section introuvable : {titre}")

    video = contenu.get("video", "")
    compact = " ".join(complet.split())
    nospace_text = "".join(complet.split())
    nospace_video = "".join(video.split())
    video_ok = video and (video in complet or video in compact or nospace_video in nospace_text)
    if video_ok:
        print(f"Vidéo    : présente ({video})")
    else:
        problemes.append("URI de la vidéo absente du PDF")

    for nom in contenu["auteurs_pied"].split("&"):
        if _normaliser(nom) not in complet:
            problemes.append(f"nom absent du PDF : {nom.strip()}")

    for mot in INTERDITS:
        if mot.casefold() in complet.casefold():
            problemes.append(f"mention interdite présente : {mot}")

    if "ODbL" not in complet:
        avertissements.append("attribution ODbL absente")

    restants = [mot for mot in MARQUEURS if mot.casefold() in complet.casefold()]
    if restants:
        avertissements.append("marqueurs à compléter : " + ", ".join(restants))

    for message in problemes:
        print(f"ERREUR   : {message}")
    for message in avertissements:
        print(f"ATTENTION: {message}")

    if not problemes:
        print("Résultat : conforme")
    return 1 if problemes else 0


def main() -> int:
    parseur = argparse.ArgumentParser(description=__doc__)
    parseur.add_argument("pdf", type=Path)
    parseur.add_argument("--contenu", type=Path, default=CONTENU)
    parseur.add_argument("--attendu", type=int, default=None)
    args = parseur.parse_args()

    contenu = json.loads(args.contenu.read_text(encoding="utf-8"))
    return verifier(args.pdf, contenu, args.attendu)


if __name__ == "__main__":
    sys.exit(main())
