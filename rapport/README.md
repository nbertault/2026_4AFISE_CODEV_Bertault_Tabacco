# Rapport de projet — dossier `rapport/`

Rapport du groupe **Bertault Nolhan & Hugo Tabacco** (ENSIM 4A, S7), produit
pour le projet CoDevIA.

| Fichier | Rôle |
| --- | --- |
| `rapport-projet.pdf` | livrable attendu par la consigne |
| `rapport-projet.docx` | source modifiable, même contenu |
| `contenu.json` | texte du rapport, en blocs typés |
| `_gabarit/charte.py` | construction du DOCX selon la charte |
| `_gabarit/generer.py` | génération, sommaire en deux passes, conversion PDF |
| `_gabarit/verifier.py` | contrôle du PDF (pages, sections, mentions) |
| `_gabarit/pages.json` | pages relevées pour le sommaire |
| `_gabarit/logos/` | couverture groupe et logo ENSIM de bandeau |
| `points-ouverts.txt` | décisions encore à trancher |
| `compte-rendu.txt` | trace de ce qui a été produit et vérifié |

## Modifier le texte

Tout le contenu vit dans `contenu.json`. Chaque section porte un titre et des
blocs :

- `{"type": "p", "texte": "…"}` — paragraphe ;
- `{"type": "ul", "items": ["…"]}` — liste à puces ;
- `{"type": "table", "entetes": [], "largeurs": [], "lignes": [[]]}` — tableau ;
- `{"type": "note", "texte": "…"}` — remarque grise en italique ;
- `{"type": "encadre", "texte": "…"}` — encadré turquoise clair.

Les titres de section alimentent le sommaire : leur libellé doit rester unique.

## Régénérer

```powershell
python -X utf8 rapport/_gabarit/generer.py
```

Prérequis : Python 3 avec `python-docx` et `pypdf`, et LibreOffice installé
(`C:\Program Files\LibreOffice\program\soffice.exe`). La conversion utilise un
profil utilisateur dédié — sans lui, LibreOffice ne produit aucun PDF en mode
headless sur cette machine.

Le script construit le DOCX une première fois, en déduit les pages réelles des
titres, reconstruit le DOCX avec les bons numéros, reconvertit, puis vérifie.
Il échoue si le sommaire décale la pagination ou si une section manque. Le nombre
de pages attendu vaut 7 par défaut (`--attendu` pour le surcharger).

## Charte

Turquoise `#31ABC2`, Arial, couverture pleine page (`groupe-couverture.png`),
bandeau logo ENSIM à gauche, « Co Dev IA » au centre et « 4A Informatique | S7 »
à droite, pied en trois zones avec `n/N`, tableaux à en-tête turquoise. La
couverture compte comme page 1, le sommaire comme page 2.

La charte vient du gabarit DOCX du paquet de révision ET de `AGENTS.md` ; elle
est reprise ici pour que le rendu reste reproductible sans dépendre d'un dossier
externe au dépôt.

## Avant la livraison

- Renseigner l'URI de la vidéo dans `contenu.json` (champ `video`).
- Trancher les points de `points-ouverts.txt`.
- Vérifier le PDF, puis copier `rapport/` dans le dépôt GitHub.
- Retirer ou archiver `points-ouverts.txt` et `compte-rendu.txt` si le rendu ne
  doit contenir que le rapport.
