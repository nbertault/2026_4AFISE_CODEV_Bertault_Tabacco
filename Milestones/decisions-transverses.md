# Décisions transverses

Ce fichier rassemble les décisions qui ne dépendent d'aucune version : rôle des
branches, nommage, permissions de l'outillage, versionnement des agents et du
rapport, forme du dépôt, licence. Elles s'appliquent à tous les milestones et
survivent à leur fermeture.

Deux d'entre elles ont été **inversées** en cours de projet. Elles sont racontées
avec leur cycle complet, pas réduites à leur état final : la raison du revirement
est souvent plus utile que la règle.

## 1. `main` ne porte que la gestion de projet, `dev` porte le code

**Décision (01/12)** — `main` devient la branche de gestion de projet :
consignes agents, README, conventions. Aucun code applicatif. Le code vit sur
`dev` et sur les branches qui en dérivent. `.dockerignore` est retiré de `main`
au passage : c'est un fichier de build, il n'a rien à y faire.

*Trace* : PR [#6](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/pull/6),
PR [#7](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/pull/7).

**Contradiction (08/12)** — la PR [#15](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/pull/15)
remonte `dev` sur `main`. Le code entre dans la branche censée ne pas en contenir.

**Aggravation assumée (13/12)** — la PR [#39](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/pull/39)
fusionne `dev` dans `main` en résolvant **onze conflits**, tous en faveur de
`dev`. Le corps de la PR nomme la contradiction :

> Ce merge fait entrer le code dans `main`, alors que la convention du dépôt
> réserve `main` à la gestion de projet. La contradiction est connue et assumée
> par l'équipe au moment du merge ; elle reste à trancher.

**État réel** — `main` et `dev` partagent le même arbre. Le README le dit
désormais sans détour : « `main` ne bouge qu'à une release, par pull request
depuis `dev` ». La règle d'origine n'est pas abolie, elle est **amendée** : `main`
n'est plus une branche de documentation, c'est une branche de release alimentée
par `dev`.

**Ce qui reste à trancher** — soit `AGENTS.project.md` et `AGENTS.md` décrivent
`main` comme branche de release, soit on revient à un `main` sans code. En l'état,
un nouvel arrivant lit une règle que l'historique contredit.

## 2. Nommage des branches

Format `<type>/<slug-minuscule>`, types admis `feature`, `feat`, `fix`, `chore`,
`docs`. Le préfixe `feature/` est officialisé le 01/12 (PR
[#8](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/pull/8),
[#9](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/pull/9))
parce que c'est celui qu'utilise Harber.

Limite écrite et acceptée : les scripts `git-feature` ne connaissent que `feat/`,
`fix/`, `chore/` et `docs/`. Livrer une branche `feature/` demande donc soit de la
renommer, soit d'ouvrir la pull request à la main. La règle est dans `AGENTS.md`,
la limite aussi — plutôt que d'imposer un renommage à un contributeur.

## 3. Un milestone = une version, et une version a un nom

**Décision (13/12)** — tout milestone porte `<version> - <sujet>`. L'agent qui le
crée choisit le prochain mineur libre, l'annonce, et ne laisse jamais la version
« à définir ». Le découpage reste une décision d'équipe. Un milestone ne se ferme
que lorsque toutes ses issues sont closes, et l'issue de périmètre se ferme avant
lui.

*Trace* : PR [#40](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/pull/40).

**Pourquoi cette règle existe** — le premier milestone né après v1.1.0 s'appelait
`design`, sans version, avec une exception écrite dans sa description. Le résidu
est visible dans la PR [#19](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/pull/19) :
« Milestone : `design` (#3), exception temporaire à la règle “un milestone = une
version” ». La PR #40 supprime l'exception et le milestone est renommé
`v1.2.0 - design` via l'API.

**Corollaire (13/12)** — les issues rattachées à un milestone reprennent son
préfixe. La règle ne couvrait que les milestones, si bien que #16, #18 et #29
avaient intégré un milestone versionné avec un titre sans version. Elles sont
renommées hors PR. Une issue sans version reste hors milestone, et ne s'y rattache
jamais sans être renommée d'abord.

*Trace* : PR [#41](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/pull/41).

**Sous-versions (23/12)** — le correctif n'est plus figé à `0`. À côté des
milestones principaux, qui prennent le prochain mineur libre (`v1.5.0`), une
sous-version (`v1.5.1`) peut découper une sous-partie d'un milestone principal
existant — par exemple le budget à l'intérieur des interventions. GitHub ne gère
pas les milestones imbriqués : le lien est déclaratif, et la description de la
sous-version nomme son parent (`Sous-milestone de v1.5.0 - Interventions sur les
manifestations`). Le découpage reste une décision d'équipe.

*Trace* : PR [#50](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/pull/50).

**Limite assumée** — les agents de Harber vivent sur son poste, hors dépôt : la
règle ne les contraint que s'ils lisent `AGENTS.md` et `docs/agents/harber.md`.

## 4. Les agents : versionnés, retirés, re-versionnés

C'est le cycle de décision le plus net du projet, et il vaut d'être lu en entier.

**Versionnés (01/12)** — onze agents OpenCode entrent dans le dépôt
(PR [#12](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/pull/12)).

**Retirés (08/12)** — la PR [#26](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/pull/26)
constate qu'un `.gitignore` interne déclarait le dossier privé et non versionné,
mais que **ce fichier n'était lui-même pas suivi** : les douze agents étaient donc
versionnés et publics, avec des versions divergentes entre `dev` et `main`. Les
fichiers sortent de l'index (`git rm -r --cached`), restent sur le disque, et la
règle d'ignore passe dans le `.gitignore` **racine**, qui est suivi. La PR
[#27](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/pull/27)
applique la même sortie à `main`.

Limite assumée à l'époque : l'historique conserve les agents (`2f24156` et
suivants) ; les effacer demanderait une réécriture d'historique, interdite par les
règles du dépôt.

**Re-versionnés (15/12)** — la PR [#42](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/pull/42)
les fait revenir, avec cet argument :

> Un agent hors dépôt ne se relit pas, et ses périmètres se périment sans témoin.

Le retour exige de lever deux verrous : la ligne du `.gitignore` racine et le
`.gitignore` interne dont le motif `*` bloquait tout le dossier. La même PR étend
le périmètre de l'agent `docs` au rapport et ajoute une section « Nommage » au
`committer`.

**Ce que le cycle enseigne** — la première décision a été prise pour retirer des
fichiers publics par erreur ; la seconde pour que les contrats d'agents restent
relus. Les deux sont justes dans leur contexte, et la conclusion retenue est la
seconde : un outillage qui pilote le travail doit être visible dans la revue.

## 5. Les permissions de l'outillage se corrigent dans la livraison qui bloque

**Décision (08/12)** — l'agent `committer` reçoit `gh issue*` et un `gh api`
restreint aux milestones de ce dépôt : sans cela, aucun agent ne pouvait fermer
une version, le `deny *` par défaut attrapant tout ce qui n'était pas `gh pr *`.
Le comportement est documenté : on ferme l'issue de périmètre avant le milestone,
et **jamais avec `-Force`**.

*Trace* : PR [#17](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/pull/17).

**Décision (08/12)** — `git rm` est ajouté à la table, au même niveau que
`git add`. La suppression de `src/dev/tension.ts`, pourtant dans le périmètre
accepté de la PR #21, était impossible : une opération banale du trajet de
livraison manquait. Ce qui ne change pas est énuméré : `git push` sur `main` et
`dev` reste interdit, le force-push reste interdit, aucune autre permission n'est
élargie.

*Trace* : PR [#23](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/pull/23).

**Principe** — une permission manquante n'est pas une dette séparée : elle est
corrigée dans la livraison qu'elle bloque, avec le périmètre négatif écrit.

## 6. Le rapport de projet entre dans le dépôt

**Décision (15/12)** — la consigne impose `/rapport/` dans le dépôt : le livrable
(`rapport-projet.pdf`, `rapport-projet.docx`), ses sources (`contenu.json`, seul
fichier à éditer) et le gabarit qui le produit (`_gabarit/`) y entrent. `Consignes.pdf`,
l'énoncé du professeur, reste hors dépôt via `.gitignore`.

Deux conséquences techniques sont tranchées dans la même PR :

- `*.docx` rejoint `*.pdf` dans `.gitattributes` : un OOXML est une archive
  zippée, la normalisation `text=auto eol=lf` peut le corrompre ;
- le rapport est régénérable (`py rapport/_gabarit/generer.py`), donc les chiffres
  qu'il cite doivent rester vérifiables — la section 5 est réécrite pour citer les
  trois milestones réels et les PR #30 à #41, au lieu de décrire l'organisation de
  mémoire.

*Trace* : PR [#42](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/pull/42).

**Points ouverts** : le PDF fait 5 pages alors que la consigne en demande 3, et sa
régénération est bloquée par la politique shell de l'agent (refus de `py`,
`python3` et `pip`). Les deux points sont suivis dans `rapport/points-ouverts.txt`.

## 7. La racine ne garde que ce qui est imposé

**Décision (15/12)** — tout ce qui n'est pas imposé par npm, Vite, TypeScript,
ESLint, Docker, GitHub ou la consigne part dans un dossier thématique :

| Avant | Après |
| --- | --- |
| `nginx.conf` | `docker/nginx.conf` |
| `agents/` | `docs/agents/` |
| `scripts/` | `tools/` |

Restent à la racine : `README.md`, `AGENTS.md`, `AGENTS.project.md`,
`index.html`, `package.json`, `package-lock.json`, `vite.config.ts`,
`eslint.config.js`, `tsconfig*.json`, `Dockerfile`, `docker-compose.yml`, les
fichiers d'ignore, plus `src/`, `rapport/` (imposé par la consigne) et
`Milestones/`. Un seul commit porte les renommages et toutes les références, pour
que la racine ne soit jamais dans un état mixte.

*Trace* : PR [#43](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/pull/43).

**Effet de bord signalé** — `agents/harber.md` devient `docs/agents/harber.md`.
Si la configuration locale de l'agent de Harber lit l'ancien chemin, elle échouera
**silencieusement** : rien ne casse dans le dépôt, mais son prompt ne chargera plus
son contrat.

## 8. Le hors-ligne et la licence ne se négocient pas

Ces deux contraintes traversent toutes les versions ; elles sont détaillées dans
la fiche v1.0.0 et rappelées ici parce qu'elles expliquent des refus récurrents.

**Hors-ligne** — aucune tuile de fond de carte, aucune police distante, aucun
CSS/JS depuis un CDN, aucun appel d'API au runtime. Le GeoJSON est versionné dans
`src/data/`, l'API OpenData Paris ne sert qu'au développement via
`npm run data:zones`. Vérification : zéro requête hors `localhost` dans l'onglet
Réseau. C'est ce qui a fait refuser WebGL, les tuiles et les polices embarquées
depuis un CDN, et c'est encore la contrainte qui décide de la forme des sprites en
v1.2.0.

**ODbL** — les données d'arrondissements viennent de la Ville de Paris (Direction
de l'Urbanisme) sous licence ODbL. L'attribution est obligatoire dans l'interface
**et** dans le README, et toute base dérivée reste sous ODbL. Le code du projet
est à usage académique, sur dépôt public.

*Trace* : `AGENTS.project.md` § Contraintes hors ligne et § Données, `AGENTS.md`
§ Licence.

## 9. L'équilibrage est un réglage, pas une règle

**Décision (08/12)** — toutes les valeurs réglables vivent dans
`src/game/balance.ts` : bornes et valeurs de départ des statistiques, cran maximum,
probabilités, graine, minutes par pas, intervalle, heure de départ, facteurs de
vitesse. Les modules ré-exportent les constantes sous leurs anciens noms, donc
aucun appelant ne change.

La règle de projet qui en découle est écrite dans l'en-tête du fichier : modifier
`balance.ts` **ne rouvre pas un milestone** — c'est un réglage. Si un test casse
après une modification, c'est que la valeur sort des invariants documentés, pas
que la mécanique est fausse.

*Trace* : PR [#24](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/pull/24),
`src/game/balance.ts`, fiche v1.1.0.

## 10. Les consignes des agents se relisent à chaque milestone

**Décision (01/12 puis 06/12)** — un contrat par personne (`docs/agents/bertault.md`,
`docs/agents/harber.md`), et une relecture à chaque version. La PR
[#13](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/pull/13)
en donne la démonstration : après la vue de rue, six agents décrivaient encore des
fichiers inexistants (`src/assets/`, `public/`, `docs/**`) ou ignoraient
`src/scene/`. La PR
[#22](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/pull/22)
refait le même travail après le retrait de `src/dev/tension.ts`.

**Pourquoi c'est une décision et pas de l'entretien** — un agent qui travaille sur
un état disparu produit du travail faux avec assurance. La relecture est donc
traitée comme une tâche de version, pas comme du confort.

## Ce qui reste ouvert

| Point | Où c'est suivi |
| --- | --- |
| `main` décrite à la fois comme gestion de projet et comme branche de release | ce fichier, § 1 |
| Rapport à 5 pages pour 3 demandées | `rapport/points-ouverts.txt`, point 1 |
| Système de score non implémenté | `rapport/points-ouverts.txt`, point 2 |
| URI de la vidéo de démonstration | `rapport/points-ouverts.txt`, point 3 |
| PR [#44](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/pull/44) (`dev` → `main`) ouverte, corps vide | GitHub |
| GIGN et RAID en PNJ, 11 ou 7 familles d'armes | fiche v1.2.0 |

## Références

PR [#6](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/pull/6),
[#7](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/pull/7),
[#8](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/pull/8),
[#9](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/pull/9),
[#12](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/pull/12),
[#13](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/pull/13),
[#15](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/pull/15),
[#17](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/pull/17),
[#22](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/pull/22),
[#23](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/pull/23),
[#24](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/pull/24),
[#26](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/pull/26),
[#27](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/pull/27),
[#39](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/pull/39),
[#40](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/pull/40),
[#41](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/pull/41),
[#42](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/pull/42),
[#43](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/pull/43),
[#44](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/pull/44),
[#50](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/pull/50)
