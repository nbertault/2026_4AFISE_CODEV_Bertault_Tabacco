# Équipe d'agents — Harber

Jeu d'agents OpenCode personnel, versionné dans le dépôt. Les identifiants sont
préfixés par le chemin : `harber/committer`, `harber/character-designer`,
`harber/animator`. Aucune collision avec les agents globaux ni avec ceux de
Nolhan (`bertault/…`).

## Les trois agents primaires — `Tab` pour passer de l'un à l'autre

| Agent | Rôle | Git |
| --- | --- | --- |
| `harber/committer` | branches, commits, conflits, push, PR vers `dev`, milestones | `commit` autorisé (aperçu obligatoire avant exécution) ; `--no-verify` interdit ; `push`, `gh pr create`, `gh pr merge`, `gh api` en `ask` ; force-push et push direct sur `dev`/`main` interdits |
| `harber/character-designer` | silhouettes, sprites et fiches des personnages et de leurs props | lecture seule ; il affiche les commandes `git` utiles mais ne commite jamais |
| `harber/animator` | états d'animation, transitions et comportements des personnages selon la situation | lecture seule ; il écrit dans `agent/HARBER/art/**` et `agent/HARBER/docs/**` et ne commite jamais |

Le changement d'agent primaire **conserve la session** : le committer voit le
contexte et le diff que le designer ou l'animateur vient de produire. Le trajet
normal est designer/animateur → `Tab` → committer → portail vert → aperçu →
accord → commit → push → PR → merge.

## Différence avec `bertault/committer`

Les deux committers font le même métier sur le même dépôt. La règle : chacun
livre le travail de sa zone (`agent/HARBER/` et les docs Harber d'un côté,
`src/`, Docker et les données de l'autre). Un diff qui mélange les deux se scinde
en deux commits, pas en deux PR contradictoires.

## Le milestone courant

Le milestone **`design`** ([#3](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/milestone/3)) est celui de la période en cours (décision d'équipe du
08/12/2026). Tant qu'il est ouvert, toute PR et toute issue créées par Harber y
sont rattachées : `gh pr create --base dev --milestone "design"`. C'est une
exception temporaire à la règle « un milestone = une version » d'`AGENTS.md`.

## Utilisation

- Les trois agents sont primaires : `Tab` les fait tourner, aucun ne lance l'autre.
- Aucun des trois n'a de sous-agent : ils travaillent seuls et rapportent.
- Pour faire de `harber/committer` l'agent par défaut de ce dépôt, l'ajouter dans
  la configuration **globale** (`~/.config/opencode/opencode.json`) et non dans le
  dépôt, sinon le réglage s'applique aussi à Nolhan :

```json
{ "default_agent": "harber/committer" }
```

## Prérequis de la machine

- `gh` n'est pas installé : les milestones et les PR sont proposés en commandes
  mais ne peuvent pas être créés tant que `gh auth login` n'a pas été fait.
- `git` n'est pas dans le `PATH` du shell : utiliser
  `C:\Program Files\Git\cmd\git.exe` avec `-c safe.directory=<racine>`.

## Si un agent disparaît

Vérifier que le fichier est bien dans `.opencode/agents/harber/` et que le
frontmatter commence par `---`. La configuration est rechargée à l'enregistrement ;
`/reload` force une relecture complète.
