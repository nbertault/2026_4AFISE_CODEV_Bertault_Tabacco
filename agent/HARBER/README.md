# agent/HARBER — design des policiers et des armes

Espace de travail de l'agent de Harber. Tout le contenu de design vit ici ; les
seuls fichiers hors de ce dossier sont les définitions d'agents
(`.opencode/agents/harber/`) et les deux fiches de périmètre (`AGENTS`/`agents/`).

## Ce qu'il y a dedans

| Chemin | Contenu |
| --- | --- |
| `data/police.json` | unités (stats, coût, effectif, visuel) — contient encore les 12 anciennes unités ; migration des 3 nouvelles proposée dans `docs/personnages.md` |
| `data/armes.json` | 11 familles d'armes × 3 tiers (bonus, coût, escalade, trait) |
| `data/escalade.json` | seuils de tension et exemples de compositions |
| `docs/art-direction.md` | direction artistique 2D : proportions, palette, 3 silhouettes, sprites |
| `docs/personnages.md` | fiches des 3 policiers (flashball, fumigène, fusil) et des 3 manifestants (isolé, casseur, échauffeur) ; propositions de données |
| `docs/police.md` | schéma des unités, formules dérivées, règle de saturation (suit le JSON) |
| `docs/armes.md` | évolution des armes, compatibilités, jauge d'escalade |
| `docs/armes-manifestants.md` | 5 familles d'armes des manifestants (proposition, 3 tiers chacune) |
| `docs/regles/` | **règles et déroulement d'une partie** : combat, vagues, escalade, exemple chiffré (`README.md`, `01-combat.md`, `02-vagues-escalade-victoire.md`, `03-deroulement-partie.md`, `04-exemple-partie.md`) |
| `docs/stats.md` | tableaux **générés**, ne pas éditer à la main |
| `docs/animation-comportements.md` | états, transitions, comportements par situation et `deplacement` pixel 2D `[proposé]` |
| `art/Render-Sprites.ps1` | génère les sprites pixel art des 3 unités (PNG + SVG) ; `-Animate` lance les animations `[proposé]` |
| `art/Animate-Deplacement.ps1` | génère `deplacement_01..08.svg`, `deplacement.svg`, `deplacement_sheet.*` par personnage `[proposé]` |
| `art/apercu-deplacement.html` | aperçu local hors ligne des 6 déplacements pixel art animés `[proposé]` |
| `art/deplacement-preview.png` | planche de contrôle 6 personnages × 8 temps (pixel art `[proposé]`) |
| `art/police-pixel-roster.png` | planche des 3 unités |
| `art/police-pixel-roster.svg` | même planche en vectoriel |
| `art/police/<id>.png` | un sprite par unité (`flashball`, `fumigene`, `fusil`) |
| `art/police/<id>/<etat>_<frame>.svg` | SVG de production (`idle_01.svg` et `deplacement_01..08.svg` `[proposé]` pour chacune des 3) |
| `tools/Validate-Data.ps1` | contrôle d'intégrité des données |
| `tools/Show-Stats.ps1` | régénère `docs/stats.md` |

## Lancer les outils

```powershell
# Contrôle : sort en code 1 si une donnée est incohérente
powershell -NoProfile -ExecutionPolicy Bypass -File agent/HARBER/tools/Validate-Data.ps1

# Regénère les tableaux
powershell -NoProfile -ExecutionPolicy Bypass -File agent/HARBER/tools/Show-Stats.ps1 `
    -OutFile agent/HARBER/docs/stats.md

# Détail d'une unité avec ses armes au tier III
powershell -NoProfile -ExecutionPolicy Bypass -File agent/HARBER/tools/Show-Stats.ps1 -Detail crs

# Régénère les sprites pixel art
powershell -NoProfile -ExecutionPolicy Bypass -File agent/HARBER/art/Render-Sprites.ps1

# Régénère les animations de déplacement pixel art [proposé] (sans toucher aux sprites statiques)
powershell -NoProfile -ExecutionPolicy Bypass -File agent/HARBER/art/Render-Sprites.ps1 -Animate
```

`Validate-Data.ps1` et `Show-Stats.ps1` sont écrits en **ASCII pur** : Windows
PowerShell 5.1 lit les `.ps1` en ANSI et casse les accents et les tirets longs. Si tu
ajoutes du texte dans ces scripts, reste en ASCII ou enregistre en UTF-8 avec BOM.

## Statut

- **Character design** : les 12 anciennes silhouettes sont **remplacées par 3 types** —
  `flashball` (lanceur flashball), `fumigene` (pavois + lanceur de fumigènes), `fusil`
  (fusil d'assaut). Fiches dans `docs/personnages.md` et `docs/art-direction.md` §3 ;
  variante pixel art régénérée (`art/police-pixel-roster.*`, `art/police/<id>.png`) ;
  une frame de production `idle_01.svg` par unité (SVG fait main).
- **Manifestants** : 3 types (`isole`, `casseur`, `echauffeur`) et 5 armes
  (`molotov`, `batte_cloutee`, `cle_molette`, `bouteille_cassee`, `tuyau_affute`)
  proposés dans `docs/personnages.md` et `docs/armes-manifestants.md` ; assets
  produits (1 `idle_01.svg` par personnage, 15 props d'armes, variantes pixel art
  régénérées par `Render-Sprites.ps1`).
- **Animation `deplacement` pixel art 2D `[proposé]`** : 6 personnages × 8
  frames (`art/<police|manifestants>/<id>/deplacement_01..08.svg`, grille 48 × 56
  ×4 sans lissage, calques `corps`/`tete`/`prop`/`fx`), aperçus animés
  `deplacement.svg`, planches `deplacement_sheet.svg/.png`, aperçu local
  `art/apercu-deplacement.html` et planche de contrôle `art/deplacement-preview.png`.
  Spécification et tables par situation dans `docs/animation-comportements.md` ;
  `deplacement` reste `[proposé]` (non défini dans `art-direction.md` §5).
- **Règles et déroulement** : dossier `docs/regles/` — combat, vagues, escalade,
  conditions de fin, déroulé pas à pas et partie exemple chiffrée. Spécification de
  game design (propositions marquées `[proposé]`), **aucun code** : l'implémentation
  dans `src/game/` reste à faire côté développement.
- **Données** : **pas encore migrées** — `data/police.json`, `data/escalade.json`,
  `docs/police.md` et `docs/stats.md` décrivent toujours les 12 anciennes unités
  (migration proposée dans `docs/personnages.md`, hors périmètre character designer ;
  `Validate-Data.ps1` reste vert sur l'état actuel).
- **Code de jeu** : rien. Aucun composant React, aucune mécanique.

Ce dossier est une **spécification**. Il ne contient volontairement pas de `.tsx` :
la phase d'intégration n'est pas commencée, et `src/data/` appartient à Nolhan
(voir `agents/harber.md`).

## Décisions à trancher

1. `agent/HARBER/` est-il un emplacement **définitif** ou une **zone de transit** vers
   `src/game/` ? Aujourd'hui, rien ne le consomme : c'est un dossier de conception.
2. **Migration des données** : remplacer les 12 unités par les 3 nouvelles dans
   `data/police.json` (+ `armes.json` : famille flashball ? + `escalade.json` :
   exemples), créer `data/manifestants.json` et ajouter les 5 familles d'armes
   manifestantes (`docs/personnages.md`, `docs/armes-manifestants.md`), puis
   régénérer `docs/stats.md` (proposition chiffrée dans `docs/personnages.md`).
3. **11 familles d'armes** : correct, ou on taille à 7 essentielles pour un prototype
   plus rapide ?
4. **Règles (`docs/regles/`)** : valider les points marqués `[proposé]` (round = 10 s,
   PV remis à plein entre vagues, percée = défaite, conditions de fin) et trancher
   déplacement, portée, échelle d'opinion et multi-unités par file.

## Contraintes projet respectées

- Zéro dépendance ajoutée, zéro modification de `package.json`.
- Aucun fichier hors de `agent/HARBER/` touché.
- `src/data/`, `src/components/ParisMap.tsx` et les fichiers Docker : intacts.
- Pas de ressource distante : les outils sont locaux, les données sont versionnées.

## Références visuelles (externes)

Le style des sprites s'inspire des références suivantes (inspiration/annotation seulement — **aucun asset importé** dans le dépôt, et la licence de chaque pack doit être vérifiée avant tout usage) :

| Cible | Référence | Annotation |
| --- | --- | --- |
| Policiers | <https://free-game-assets.itch.io/swat-2d-pixel-art-character-sprite-pack> | Le style des policiers s'inspire de ce pack (équipement, posture, gabarit SWAT). À adapter à la direction artistique du projet et à la palette fermée (pas d'import direct). |
| Manifestants | <https://free-game-assets.itch.io/free-homeless-character-sprite-sheets-pixel-art> | Le style des manifestants s'inspire de ce pack (silhouette civile, posture, lisibilité pixel art). À adapter au style du projet (pas d'import direct). |

Les planches déposées par Harber (`policier_falshball.png`, `policier_fumigene_1.png`,
`policier_fumigene_2.png`, `policier_fusil_1.png`, `policier_fusil_2.png`) servent de
référence de design pour les 3 nouveaux types ; elles ne sont **pas versionnées** dans
le dépôt et aucun de leurs pixels n'est importé : les assets livrés sont des SVG faits
main et un pixel art régénéré par `Render-Sprites.ps1`.

## Suite logique

1. Valider la migration des données (3 unités, comptage des points) côté game design.
2. Compléter les frames des 3 unités (`idle_02..08`, `spawn_01..06`, `attaque_01..06`,
   `touche_01..02`, `mort_01..08`).
3. Écrire `src/game/` (types TypeScript dérivés des JSON, formules, jauge d'escalade)
   sur une branche dédiée, avec des tests Vitest sur les valeurs dérivées.
