# Équipe d'agents — Nolhan

Jeu d'agents OpenCode personnel, versionné dans le dépôt. Les identifiants sont
préfixés par le chemin : `bertault/coder`, `bertault/committer`, etc. Ils
n'entrent donc pas en collision avec les agents globaux ni avec ceux de Harber.

Ces fichiers ont été retirés du dépôt par #26, puis remis le 14/12/2026 : un
agent qui vit hors du dépôt ne se relit plus, et ses périmètres se périment sans
que personne ne le voie.

## Les deux agents primaires — `Tab` pour passer de l'un à l'autre

| Agent | Rôle | Git |
| --- | --- | --- |
| `bertault/coder` | écrit le code, lance build/lint/test | lecture seule |
| `bertault/committer` | branches, commits, résolution de conflits, PR vers `dev` | `commit` autonome ; `push`, `pr create`, `pr merge` en `ask` ; push direct sur `dev`/`main` interdit |

Le changement d'agent primaire **conserve la session** : le committer voit le
contexte et le diff que le coder vient de produire. C'est le point de passage
normal d'une tâche : coder → `Tab` → committer → portail vert → commit
autonome → `push` → PR vers `dev` → merge squash.

## Les sous-agents

| Agent | Rôle | Droit d'écriture |
| --- | --- | --- |
| `bertault/artist` | sprites, icônes, textures | `src/assets/` |
| `bertault/reviewer` | relecture, bugs et régressions | aucun |
| `bertault/tester` | build, lint, test, vérification navigateur | aucun |
| `bertault/offline-guard` | audit hors ligne + attribution ODbL | aucun |
| `bertault/cartographer` | GeoJSON, `c_ar`, bbox, ODbL | `src/data/`, `tools/fetch-zones.mjs` |
| `bertault/game-designer` | règles et équilibrage, en données | `src/game/` |
| `bertault/docs` | README, rapport, attribution | `*.md` (racine), `rapport/*.md`, `rapport/contenu.json` |
| `bertault/ux-a11y` | clavier, contraste, lisibilité | aucun |
| `bertault/planner` | découpage en tâches | aucun |

`planner` est en mode `all` : utilisable comme agent primaire pour préparer un
milestone, ou comme sous-agent.

## Relire les agents à chaque milestone

Les agents décrivent un état du code ; le code bouge. À chaque nouveau milestone,
vérifier que les périmètres correspondent encore à l'arborescence réelle : un
dossier cité qui n'existe pas, ou un dossier né depuis (comme `src/scene/` pour
la vue de rue) est un agent qui travaille à l'aveugle.

Le nom du milestone est lui aussi une règle, pas un usage : `<version> - <sujet>`,
`v1.2.0 - design`, version choisie dans le prochain mineur libre — ou le prochain
correctif pour une sous-version d'un milestone principal — et annoncée avant
création. `committer` et `planner` la rappellent ; `AGENTS.md` la fixe.

## Utilisation

- Le coder lance lui-même `artist`, `reviewer`, `tester` et `offline-guard` ;
  il ne peut pas lancer les autres. Le committer peut lancer `tester` pour
  vérifier le rendu avant d'ouvrir une PR.
- Les sous-agents ont leur propre contexte et leurs propres permissions : leur
  donner le chemin des fichiers et l'intention, jamais « regarde mon travail ».
- Pour faire de `coder` l'agent par défaut de ce dépôt, l'ajouter dans la
  configuration **globale** (`~/.config/opencode/opencode.json`) et non dans le
  dépôt, sinon le réglage s'applique aussi à Harber :

```json
{ "default_agent": "bertault/coder" }
```

## Si un agent disparaît

Vérifier que le fichier est bien dans `.opencode/agents/bertault/` et que le
frontmatter commence par `---`. La configuration est rechargée à
l'enregistrement ; `/reload` force une relecture complète.
