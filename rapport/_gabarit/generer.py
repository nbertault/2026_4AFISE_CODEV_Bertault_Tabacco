#!/usr/bin/env python3
"""Génère le rapport : DOCX, sommaire statique en deux passes, PDF, contrôle.

Le sommaire ne peut pas reposer sur un champ TOC : LibreOffice l'exporte vide.
On construit donc le DOCX une première fois avec des numéros vides, on lit les
pages réelles des titres dans le PDF, puis on reconstruit le DOCX avec les bons
numéros. La seconde passe est vérifiée : si une section a changé de page, le
script échoue au lieu de livrer un sommaire faux.

    python rapport/_gabarit/generer.py

Options utiles :

    --attendu 5      nombre de pages attendu (défaut : 5)
    --sans-pdf       ne produit que le DOCX
"""

from __future__ import annotations

import argparse
import json
import subprocess
import sys
import tempfile
import time
from pathlib import Path

from charte import DOSSIER as GABARIT, construire
from verifier import pages_des_sections, verifier

RAPPORT = GABARIT.parent
CONTENU = RAPPORT / "contenu.json"
DOCX = RAPPORT / "rapport-projet.docx"
PDF = RAPPORT / "rapport-projet.pdf"
PAGES = RAPPORT / "_gabarit" / "pages.json"

SOFFICE = Path(r"C:\Program Files\LibreOffice\program\soffice.exe")


def convertir(docx: Path, pdf: Path) -> None:
    if not SOFFICE.exists():
        raise SystemExit(f"LibreOffice introuvable : {SOFFICE}")

    pdf.unlink(missing_ok=True)
    profil = Path(tempfile.gettempdir()) / "opencode" / "lo-rapport"
    profil.mkdir(parents=True, exist_ok=True)
    url = "file:///" + str(profil).replace("\\", "/")

    commande = [
        str(SOFFICE),
        "--headless",
        "--norestore",
        f"-env:UserInstallation={url}",
        "--convert-to",
        "pdf",
        "--outdir",
        str(pdf.parent),
        str(docx),
    ]
    resultat = subprocess.run(commande, capture_output=True, text=True, timeout=240)
    if resultat.returncode != 0:
        raise SystemExit(
            "échec de la conversion LibreOffice :\n"
            + (resultat.stdout or "")
            + (resultat.stderr or "")
        )

    limite = time.monotonic() + 60
    while not pdf.exists() and time.monotonic() < limite:
        time.sleep(0.5)
    if not pdf.exists():
        raise SystemExit("LibreOffice n'a produit aucun PDF")


def main() -> int:
    parseur = argparse.ArgumentParser(description=__doc__)
    parseur.add_argument("--contenu", type=Path, default=CONTENU)
    parseur.add_argument("--docx", type=Path, default=DOCX)
    parseur.add_argument("--pdf", type=Path, default=PDF)
    parseur.add_argument("--attendu", type=int, default=5)
    parseur.add_argument("--sans-pdf", action="store_true")
    args = parseur.parse_args()

    contenu = json.loads(args.contenu.read_text(encoding="utf-8"))

    construire(contenu, args.docx, pages={})
    print(f"passe 1 : {args.docx}")

    if args.sans_pdf:
        return 0

    convertir(args.docx, args.pdf)
    pages = pages_des_sections(args.pdf, contenu)
    manquants = [s["titre"] for s in contenu["sections"] if s["titre"] not in pages]
    if manquants:
        raise SystemExit("titres introuvables dans le PDF : " + ", ".join(manquants))

    PAGES.write_text(
        json.dumps(pages, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    print("pages relevées : " + ", ".join(f"{t} → {p}" for t, p in pages.items()))

    construire(contenu, args.docx, pages=pages)
    print(f"passe 2 : {args.docx}")

    convertir(args.docx, args.pdf)
    apres = pages_des_sections(args.pdf, contenu)
    if apres != pages:
        raise SystemExit(
            "le sommaire a décalé la pagination : "
            f"{pages} puis {apres}. Raccourcir le texte ou ajuster la mise en page."
        )

    print()
    return verifier(args.pdf, contenu, attendu=args.attendu)


if __name__ == "__main__":
    sys.exit(main())
