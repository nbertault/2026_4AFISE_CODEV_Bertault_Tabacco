#!/usr/bin/env python3
"""Construit le rapport de projet CoDevIA au format DOCX, selon la charte ENSIM.

Charte « groupe » : turquoise #31ABC2, couverture pleine page (logos ENSIM et
Le Mans Université), bandeau logo + auteurs à gauche, « 4A Informatique | S7 »
à droite, pied de page en trois zones avec la pagination « n/N ».

Le contenu vient d'un fichier JSON : chaque section porte un titre et une
liste de blocs (`p`, `ul`, `table`, `note`, `encadre`). Aucun texte n'est
inventé ici.

Le sommaire est statique : le champ TOC ressort vide à l'export LibreOffice.
Les numéros de page sont fournis par `pages.json` (voir `generer.py`).

    python rapport/_gabarit/charte.py \
        --contenu rapport/contenu.json \
        --sortie rapport/rapport-projet.docx

La couverture compte comme page 1, le sommaire comme page 2.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_TAB_ALIGNMENT, WD_TAB_LEADER
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

DOSSIER = Path(__file__).resolve().parent
LOGOS = DOSSIER / "logos"

ACCENT = "31ABC2"
ACCENT_FONCE = "1B7F90"
BORDURE_TABLE = "C9DDE1"
FOND_ENCADRE = "F1F9FA"
GRIS = RGBColor(0x5A, 0x5A, 0x5A)
NOIR = RGBColor(0x1A, 0x1A, 0x1A)

LARGEUR_TEXTE = Cm(21 - 3.6)

SUCCESSEURS_PBDR = (
    "w:shd", "w:tabs", "w:suppressAutoHyphens", "w:kinsoku", "w:wordWrap",
    "w:overflowPunct", "w:topLinePunct", "w:autoSpaceDE", "w:autoSpaceDN",
    "w:bidi", "w:adjustRightInd", "w:snapToGrid", "w:spacing", "w:ind",
    "w:contextualSpacing", "w:mirrorIndents", "w:suppressOverlap", "w:jc",
    "w:textDirection", "w:textAlignment", "w:textboxTightWrap",
    "w:outlineLvl", "w:divId", "w:cnfStyle", "w:rPr", "w:sectPr",
    "w:pPrChange",
)


# ---------------------------------------------------------------------
#  Utilitaires XML
# ---------------------------------------------------------------------
def _bordure(paragraphe, cote: str, couleur: str, taille: int = 8, espace: int = 4):
    """Filet sur un côté d'un paragraphe (couleur hexadécimale, taille en 1/8 pt)."""
    pPr = paragraphe._p.get_or_add_pPr()
    pBdr = pPr.find(qn("w:pBdr"))
    if pBdr is None:
        pBdr = OxmlElement("w:pBdr")
        pPr.insert_element_before(pBdr, *SUCCESSEURS_PBDR)
    bord = OxmlElement(f"w:{cote}")
    bord.set(qn("w:val"), "single")
    bord.set(qn("w:sz"), str(taille))
    bord.set(qn("w:space"), str(espace))
    bord.set(qn("w:color"), couleur)
    pBdr.append(bord)


def _bordure_bas(paragraphe, couleur: str, taille: int = 8, espace: int = 4):
    _bordure(paragraphe, "bottom", couleur, taille, espace)


def _fond(paragraphe, couleur: str):
    pPr = paragraphe._p.get_or_add_pPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), couleur)
    pPr.insert_element_before(shd, *SUCCESSEURS_PBDR)


def _champ(paragraphe, instruction: str, valeur: str = "1", taille: float | None = None):
    """Insère un champ Word (PAGE, NUMPAGES)."""
    run = paragraphe.add_run()
    if taille:
        _police_run(run, taille)
    debut = OxmlElement("w:fldChar")
    debut.set(qn("w:fldCharType"), "begin")
    instr = OxmlElement("w:instrText")
    instr.set(qn("xml:space"), "preserve")
    instr.text = instruction
    sep = OxmlElement("w:fldChar")
    sep.set(qn("w:fldCharType"), "separate")
    texte = OxmlElement("w:t")
    texte.text = valeur
    fin = OxmlElement("w:fldChar")
    fin.set(qn("w:fldCharType"), "end")
    for noeud in (debut, instr, sep, texte, fin):
        run._r.append(noeud)
    return run


def _police_run(run, taille: float, gras: bool = False, couleur=None):
    run.font.name = "Arial"
    run.font.size = Pt(taille)
    run.font.bold = gras
    if couleur is not None:
        run.font.color.rgb = couleur
    rPr = run._r.get_or_add_rPr()
    rFonts = rPr.find(qn("w:rFonts"))
    if rFonts is None:
        rFonts = OxmlElement("w:rFonts")
        rPr.append(rFonts)
    for attribut in ("w:ascii", "w:hAnsi", "w:cs"):
        rFonts.set(qn(attribut), "Arial")


def _maj_champs_a_ouverture(doc: Document):
    """Demande à Word de rafraîchir les numéros à l'ouverture du DOCX."""
    settings = doc.settings.element
    maj = OxmlElement("w:updateFields")
    maj.set(qn("w:val"), "true")
    settings.insert_element_before(
        maj,
        "w:hdrShapeDefaults", "w:footnotePr", "w:endnotePr", "w:compat",
        "w:docVars", "w:rsids", "m:mathPr", "w:themeFontLang",
        "w:clrSchemeMapping", "w:doNotIncludeSubdocsInStats",
        "w:doNotAutoCompressPictures", "w:forceUpgrade", "w:captions",
        "w:readModeInkLockDown", "w:smartTagType", "w:schemaLibrary",
        "w:shapeDefaults", "w:doNotEmbedSmartTags", "w:decimalSymbol",
        "w:listSeparator",
    )


def _image_pleine_page(paragraphe, chemin: Path):
    """Image ancrée à la page, derrière le texte, sans marge."""
    run = paragraphe.add_run()
    run.add_picture(str(chemin), width=Cm(21), height=Cm(29.7))
    inline = run._r.find(qn("w:drawing")).find(qn("wp:inline"))

    ancre = OxmlElement("wp:anchor")
    for cle, valeur in {
        "distT": "0", "distB": "0", "distL": "0", "distR": "0",
        "simplePos": "0", "relativeHeight": "1", "behindDoc": "1",
        "locked": "0", "layoutInCell": "1", "allowOverlap": "1",
    }.items():
        ancre.set(cle, valeur)

    simple = OxmlElement("wp:simplePos")
    simple.set("x", "0")
    simple.set("y", "0")
    ancre.append(simple)

    for balise in ("wp:positionH", "wp:positionV"):
        pos = OxmlElement(balise)
        pos.set("relativeFrom", "page")
        offset = OxmlElement("wp:posOffset")
        offset.text = "0"
        pos.append(offset)
        ancre.append(pos)

    for balise in ("wp:extent", "wp:effectExtent"):
        element = inline.find(qn(balise))
        if element is not None:
            ancre.append(element)

    ancre.append(OxmlElement("wp:wrapNone"))

    for balise in ("wp:docPr", "a:graphic"):
        element = inline.find(qn(balise))
        if element is not None:
            ancre.append(element)

    inline.getparent().replace(inline, ancre)


# ---------------------------------------------------------------------
#  Styles
# ---------------------------------------------------------------------
def _regler_police(style, taille: float, gras: bool = False, couleur=None):
    style.font.name = "Arial"
    style.font.size = Pt(taille)
    style.font.bold = gras
    if couleur is not None:
        style.font.color.rgb = couleur
    rPr = style.element.get_or_add_rPr()
    rFonts = rPr.find(qn("w:rFonts"))
    if rFonts is None:
        rFonts = OxmlElement("w:rFonts")
        rPr.append(rFonts)
    for attribut in ("w:ascii", "w:hAnsi", "w:cs"):
        rFonts.set(qn(attribut), "Arial")


def _preparer_styles(doc: Document):
    accent = RGBColor.from_string(ACCENT_FONCE)

    for nom in ("Header", "Footer"):
        pPr = doc.styles[nom].element.get_or_add_pPr()
        tabs = pPr.find(qn("w:tabs"))
        if tabs is not None:
            pPr.remove(tabs)

    normal = doc.styles["Normal"]
    _regler_police(normal, 10.5)
    normal.paragraph_format.space_before = Pt(0)
    normal.paragraph_format.space_after = Pt(5)
    normal.paragraph_format.line_spacing = 1.1

    titre1 = doc.styles["Heading 1"]
    _regler_police(titre1, 15, True, accent)
    titre1.paragraph_format.space_before = Pt(12)
    titre1.paragraph_format.space_after = Pt(6)
    titre1.paragraph_format.keep_with_next = True
    pPr = titre1.element.get_or_add_pPr()
    pBdr = OxmlElement("w:pBdr")
    bas = OxmlElement("w:bottom")
    bas.set(qn("w:val"), "single")
    bas.set(qn("w:sz"), "8")
    bas.set(qn("w:space"), "3")
    bas.set(qn("w:color"), ACCENT)
    pBdr.append(bas)
    pPr.insert_element_before(pBdr, *SUCCESSEURS_PBDR)

    titre2 = doc.styles["Heading 2"]
    _regler_police(titre2, 12, True, accent)
    titre2.paragraph_format.space_before = Pt(9)
    titre2.paragraph_format.space_after = Pt(3)
    titre2.paragraph_format.keep_with_next = True

    sommaire = doc.styles.add_style("TitreSommaire", 1)
    sommaire.base_style = doc.styles["Normal"]
    _regler_police(sommaire, 16, True, accent)
    sommaire.paragraph_format.space_before = Pt(0)
    sommaire.paragraph_format.space_after = Pt(10)
    pPr = sommaire.element.get_or_add_pPr()
    pBdr = OxmlElement("w:pBdr")
    bas = OxmlElement("w:bottom")
    bas.set(qn("w:val"), "single")
    bas.set(qn("w:sz"), "8")
    bas.set(qn("w:space"), "3")
    bas.set(qn("w:color"), ACCENT)
    pBdr.append(bas)
    pPr.insert_element_before(pBdr, *SUCCESSEURS_PBDR)

    puce = doc.styles["List Bullet"]
    _regler_police(puce, 10.5)
    puce.paragraph_format.space_before = Pt(0)
    puce.paragraph_format.space_after = Pt(2)
    puce.paragraph_format.line_spacing = 1.1

    note = doc.styles.add_style("Note", 1)
    note.base_style = doc.styles["Normal"]
    _regler_police(note, 9.5)
    note.font.italic = True
    note.font.color.rgb = RGBColor(0x80, 0x80, 0x80)
    note.paragraph_format.space_before = Pt(2)
    note.paragraph_format.space_after = Pt(8)
    note.paragraph_format.keep_together = True

    encadre = doc.styles.add_style("Encadre", 1)
    encadre.base_style = doc.styles["Normal"]
    _regler_police(encadre, 10)
    encadre.paragraph_format.space_before = Pt(4)
    encadre.paragraph_format.space_after = Pt(10)
    encadre.paragraph_format.left_indent = Cm(0.2)
    encadre.paragraph_format.right_indent = Cm(0.2)
    encadre.paragraph_format.keep_together = True


# ---------------------------------------------------------------------
#  Couverture
# ---------------------------------------------------------------------
def _couverture(doc: Document, contenu: dict):
    section = doc.sections[0]
    section.page_width = Cm(21)
    section.page_height = Cm(29.7)
    for cote in ("left_margin", "right_margin", "top_margin", "bottom_margin"):
        setattr(section, cote, Cm(0))
    section.header_distance = Cm(0)
    section.footer_distance = Cm(0)

    vide = doc.add_paragraph()
    vide.paragraph_format.space_before = Pt(0)
    vide.paragraph_format.space_after = Pt(0)
    vide.paragraph_format.line_spacing = Pt(1)
    _image_pleine_page(vide, LOGOS / "groupe-couverture.png")

    titre = doc.add_paragraph()
    titre.paragraph_format.space_before = Cm(6.2)
    titre.paragraph_format.space_after = Cm(0.6)
    titre.paragraph_format.line_spacing = 1.0
    titre.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = titre.add_run(contenu["titre"])
    _police_run(run, 24, True)

    sous_titre = doc.add_paragraph()
    sous_titre.paragraph_format.space_before = Pt(0)
    sous_titre.paragraph_format.space_after = Pt(0)
    sous_titre.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = sous_titre.add_run(contenu.get("sous_titre", ""))
    _police_run(run, 12.5)
    run.font.color.rgb = GRIS

    auteurs = doc.add_paragraph()
    auteurs.paragraph_format.space_before = Cm(0.5)
    auteurs.paragraph_format.space_after = Pt(0)
    auteurs.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = auteurs.add_run(contenu["auteurs_couverture"])
    _police_run(run, 10.5)

    video = doc.add_paragraph()
    video.paragraph_format.space_before = Cm(0.35)
    video.paragraph_format.space_after = Pt(0)
    video.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = video.add_run("Vidéo de démonstration : " + contenu["video"])
    _police_run(run, 9)
    run.font.color.rgb = GRIS

    filet = doc.add_paragraph()
    filet.paragraph_format.space_before = Cm(0.7)
    filet.paragraph_format.space_after = Pt(0)
    filet.paragraph_format.left_indent = Cm(7.75)
    filet.paragraph_format.right_indent = Cm(7.75)
    _bordure_bas(filet, ACCENT, taille=8, espace=0)


# ---------------------------------------------------------------------
#  Bandeau et pied de page
# ---------------------------------------------------------------------
def _bandeau(section, contenu: dict):
    section.header.is_linked_to_previous = False
    p = section.header.paragraphs[0]
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(4)
    demi = Cm((21 - 3.6) / 2)
    p.paragraph_format.tab_stops.add_tab_stop(demi, WD_TAB_ALIGNMENT.CENTER)
    p.paragraph_format.tab_stops.add_tab_stop(LARGEUR_TEXTE, WD_TAB_ALIGNMENT.RIGHT)

    run = p.add_run()
    run.add_picture(str(LOGOS / "ensim-logo.png"), height=Cm(0.85))
    p.add_run("\t")
    run = p.add_run(contenu.get("entete_centre", "Co Dev IA"))
    _police_run(run, 10, True)
    p.add_run("\t")
    run = p.add_run(contenu["mention_droite"])
    _police_run(run, 10)
    _bordure_bas(p, ACCENT, taille=8, espace=2)


def _pied(section, contenu: dict):
    section.footer.is_linked_to_previous = False
    p = section.footer.paragraphs[0]
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(0)
    demi = Cm((21 - 3.6) / 2)
    p.paragraph_format.tab_stops.add_tab_stop(demi, WD_TAB_ALIGNMENT.CENTER)
    p.paragraph_format.tab_stops.add_tab_stop(LARGEUR_TEXTE, WD_TAB_ALIGNMENT.RIGHT)

    run = p.add_run(contenu["auteurs_pied"] + " ")
    _police_run(run, 9)
    run = p.add_run("|")
    _police_run(run, 9, False, GRIS)
    p.add_run("\t")
    run = p.add_run(contenu["titre_pied"])
    _police_run(run, 9)
    p.add_run("\t")
    run = p.add_run("| ")
    _police_run(run, 9, False, GRIS)
    _champ(p, " PAGE ", "2", taille=9)
    run = p.add_run("/")
    _police_run(run, 9)
    _champ(p, " NUMPAGES ", "2", taille=9)


# ---------------------------------------------------------------------
#  Sommaire et blocs
# ---------------------------------------------------------------------
def _sommaire(doc: Document, contenu: dict, pages: dict[str, int]):
    doc.add_paragraph("Sommaire", style="TitreSommaire")
    for section in contenu["sections"]:
        p = doc.add_paragraph()
        p.paragraph_format.space_before = Pt(2)
        p.paragraph_format.space_after = Pt(7)
        p.paragraph_format.tab_stops.add_tab_stop(
            LARGEUR_TEXTE, WD_TAB_ALIGNMENT.RIGHT, WD_TAB_LEADER.DOTS
        )
        run = p.add_run(section["titre"])
        _police_run(run, 11)
        p.add_run("\t")
        run = p.add_run(str(pages.get(section["titre"], "")))
        _police_run(run, 11)


def _tableau(doc: Document, bloc: dict):
    entetes = bloc["entetes"]
    lignes = bloc["lignes"]
    table = doc.add_table(rows=1, cols=len(entetes))
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False

    largeurs = bloc.get("largeurs")
    total = 21 - 3.6
    if not largeurs:
        largeurs = [total / len(entetes)] * len(entetes)
    else:
        somme = sum(largeurs)
        largeurs = [valeur * total / somme for valeur in largeurs]

    tblPr = table._tbl.tblPr
    bordures = OxmlElement("w:tblBorders")
    for cote in ("top", "left", "bottom", "right", "insideH", "insideV"):
        bord = OxmlElement(f"w:{cote}")
        bord.set(qn("w:val"), "single")
        bord.set(qn("w:sz"), "4")
        bord.set(qn("w:space"), "0")
        bord.set(qn("w:color"), BORDURE_TABLE)
        bordures.append(bord)
    tblPr.append(bordures)

    marges = OxmlElement("w:tblCellMar")
    for cote, valeur in (("top", 50), ("left", 90), ("bottom", 50), ("right", 90)):
        marge = OxmlElement(f"w:{cote}")
        marge.set(qn("w:w"), str(valeur))
        marge.set(qn("w:type"), "dxa")
        marges.append(marge)
    tblPr.append(marges)

    disposition = OxmlElement("w:tblLayout")
    disposition.set(qn("w:type"), "fixed")
    tblPr.append(disposition)

    def _remplir(cellule, texte: str, gras: bool, couleur=None, taille: float = 9.5):
        cellule.text = ""
        paragraphe = cellule.paragraphs[0]
        paragraphe.paragraph_format.space_before = Pt(0)
        paragraphe.paragraph_format.space_after = Pt(0)
        paragraphe.paragraph_format.line_spacing = 1.05
        run = paragraphe.add_run(texte)
        _police_run(run, taille, gras, couleur)

    def _fond_cellule(cellule, couleur: str):
        tcPr = cellule._tc.get_or_add_tcPr()
        shd = OxmlElement("w:shd")
        shd.set(qn("w:val"), "clear")
        shd.set(qn("w:color"), "auto")
        shd.set(qn("w:fill"), couleur)
        tcPr.append(shd)

    entete = table.rows[0]
    trPr = entete._tr.get_or_add_trPr()
    trPr.append(OxmlElement("w:cantSplit"))
    trPr.append(OxmlElement("w:tblHeader"))
    for index, texte in enumerate(entetes):
        cellule = entete.cells[index]
        cellule.width = Cm(largeurs[index])
        _remplir(cellule, texte, True, RGBColor(0xFF, 0xFF, 0xFF), 9.5)
        _fond_cellule(cellule, ACCENT)

    for valeurs in lignes:
        ligne = table.add_row()
        ligne._tr.get_or_add_trPr().append(OxmlElement("w:cantSplit"))
        for index, texte in enumerate(valeurs):
            cellule = ligne.cells[index]
            cellule.width = Cm(largeurs[index])
            _remplir(cellule, texte, False)

    doc.add_paragraph().paragraph_format.space_after = Pt(0)


def _blocs(doc: Document, blocs: list[dict]):
    precedent = None
    for bloc in blocs:
        genre = bloc.get("type", "p")
        if genre == "p":
            paragraphe = doc.add_paragraph(bloc["texte"])
            if precedent in ("ul", "table"):
                paragraphe.paragraph_format.space_before = Pt(5)
        elif genre == "ul":
            for item in bloc["items"]:
                doc.add_paragraph(item, style="List Bullet")
        elif genre == "table":
            _tableau(doc, bloc)
        elif genre == "note":
            p = doc.add_paragraph(bloc["texte"], style="Note")
            _bordure(p, "left", ACCENT, taille=12, espace=6)
        elif genre == "encadre":
            p = doc.add_paragraph(bloc["texte"], style="Encadre")
            _fond(p, FOND_ENCADRE)
            _bordure(p, "left", ACCENT, taille=18, espace=8)
        else:
            raise ValueError(f"type de bloc inconnu : {genre}")
        precedent = genre


# ---------------------------------------------------------------------
#  Construction
# ---------------------------------------------------------------------
def construire(contenu: dict, sortie: Path, pages: dict[str, int] | None = None) -> Path:
    pages = pages or {}
    doc = Document()
    _preparer_styles(doc)
    _couverture(doc, contenu)

    section = doc.add_section(WD_SECTION.NEW_PAGE)
    section.page_width = Cm(21)
    section.page_height = Cm(29.7)
    section.left_margin = Cm(1.8)
    section.right_margin = Cm(1.8)
    section.top_margin = Cm(2.1)
    section.bottom_margin = Cm(1.8)
    section.header_distance = Cm(0.6)
    section.footer_distance = Cm(0.6)
    _bandeau(section, contenu)
    _pied(section, contenu)

    _sommaire(doc, contenu, pages)
    doc.add_page_break()

    for bloc in contenu.get("avant_propos", []):
        _blocs(doc, [bloc])

    for section_contenu in contenu["sections"]:
        doc.add_paragraph(section_contenu["titre"], style="Heading 1")
        _blocs(doc, section_contenu.get("blocs", []))

    _maj_champs_a_ouverture(doc)
    sortie.parent.mkdir(parents=True, exist_ok=True)
    doc.save(sortie)
    return sortie


def main():
    parseur = argparse.ArgumentParser(description=__doc__)
    parseur.add_argument("--contenu", type=Path,
                         default=DOSSIER.parent / "contenu.json")
    parseur.add_argument("--sortie", type=Path,
                         default=DOSSIER.parent / "rapport-projet.docx")
    parseur.add_argument("--pages", type=Path,
                         help="JSON {titre de section: numéro de page}")
    args = parseur.parse_args()

    contenu = json.loads(args.contenu.read_text(encoding="utf-8"))
    pages = json.loads(args.pages.read_text(encoding="utf-8")) if args.pages else {}
    construire(contenu, args.sortie, pages)
    print(f"écrit : {args.sortie}")


if __name__ == "__main__":
    main()
