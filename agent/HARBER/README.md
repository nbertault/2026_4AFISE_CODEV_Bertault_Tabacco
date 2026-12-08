# agent/HARBER — design des policiers et des armes

Espace de travail de l'agent de Harber. Tout le contenu de design vit ici ; les
seuls fichiers hors de ce dossier sont les définitions d'agents
(`.opencode/agents/harber/`) et les deux fiches de périmètre (`AGENTS`/`agents/`).

## Ce qu'il y a dedans

| Chemin | Contenu |
| --- | --- |
| `data/police.json` | les 12 unités (stats, coût, effectif, visuel) |
| `data/armes.json` | 11 familles d'armes × 3 tiers (bonus, coût, escalade, trait) |
| `data/escalade.json` | seuils de tension et exemples de compositions |
| `docs/art-direction.md` | direction artistique 2D : proportions, palette, 12 silhouettes, sprites |
| `docs/police.md` | schéma des unités, formules dérivées, règle de saturation |
| `docs/armes.md` | évolution des armes, compatibilités, jauge d'escalade |
| `docs/stats.md` | tableaux **générés**, ne pas éditer à la main |
| `art/Render-Sprites.ps1` | génère les sprites pixel art (PNG + SVG) |
| `art/police-pixel-roster.png` | planche des 12 unités |
| `art/police-pixel-roster.svg` | même planche en vectoriel |
| `art/police/<id>.png` | un sprite par unité, fond transparent |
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
```

`Validate-Data.ps1` et `Show-Stats.ps1` sont écrits en **ASCII pur** : Windows
PowerShell 5.1 lit les `.ps1` en ANSI et casse les accents et les tirets longs. Si tu
ajoutes du texte dans ces scripts, reste en ASCII ou enregistre en UTF-8 avec BOM.

## Statut

- **Données** : complètes et validées (`12 unités`, `11 familles`, `33 tiers`,
  `3 seuils`).
- **Documentation** : direction artistique écrite ; variante pixel art produite
  (`art/police-pixel-roster.png`, `art/police/<id>.png`). Les SVG de production
  restent à faire.
- **Code de jeu** : rien. Aucun composant React, aucune mécanique.

Ce dossier est une **spécification**. Il ne contient volontairement pas de `.tsx` :
la phase d'intégration n'est pas commencée, et `src/data/` appartient à Nolhan
(voir `agents/harber.md`).

## Décisions à trancher

1. `agent/HARBER/` est-il un emplacement **définitif** ou une **zone de transit** vers
   `src/game/` ? Aujourd'hui, rien ne le consomme : c'est un dossier de conception.
2. **GIGN et RAID** sont `jouable: false` (NPC). À confirmer.
3. **11 familles d'armes** : correct, ou on taille à 7 essentielles pour un prototype
   plus rapide ?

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

## Suite logique

1. Valider les 3 décisions ci-dessus.
2. Produire les SVG des 12 unités à partir de `docs/art-direction.md`.
3. Écrire `src/game/` (types TypeScript dérivés des JSON, formules, jauge d'escalade)
   sur une branche dédiée, avec des tests Vitest sur les valeurs dérivées.
