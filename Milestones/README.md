# Historique des milestones

Ce dossier raconte, version par version, **ce qui a été décidé et pourquoi**.
Il ne remplace ni les issues ni les pull requests : il les ordonne et les cite.
Une décision sans trace GitHub n'y entre pas, ou y entre signalée comme
reconstituée.

Les dates sont données en heure de Paris. Les auteurs sont désignés par leur
prénom d'usage dans le projet : Nolhan (agents `bertault/*`) et Harber
(agents `harber/*`).

## Les versions

| Version | Sujet | Milestone | État | Période | Issue de périmètre | Fiche |
| --- | --- | --- | --- | --- | --- | --- |
| v1.0.0 | socle technique et carte (titre d'origine, sans sujet) | [#1](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/milestone/1) | fermé | 01/12 → 08/12/2026 | [#2](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/issues/2) | [v1.0.0-socle-technique-et-carte.md](v1.0.0-socle-technique-et-carte.md) |
| v1.1.0 | Gestion de la tension et du temps | [#2](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/milestone/2) | fermé | 08/12 → 09/12/2026 | [#16](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/issues/16) | [v1.1.0-tension-et-temps.md](v1.1.0-tension-et-temps.md) |
| v1.2.0 | design | [#3](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/milestone/3) | ouvert | depuis le 08/12/2026 | [#19](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/pull/19) | [v1.2.0-design.md](v1.2.0-design.md) |
| v1.3.0 | Paramètres joueur | [#4](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/milestone/4) | fermé | 09/12 → 15/12/2026 | [#29](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/issues/29) | [v1.3.0-parametres-joueur.md](v1.3.0-parametres-joueur.md) |
| v1.4.0 | gestion du score | [#5](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/milestone/5) | fermé | 15/12 → 23/12/2026 | [#46](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/issues/46) | [v1.4.0-gestion-du-score.md](v1.4.0-gestion-du-score.md) |
| v1.5.0 | Interventions sur les manifestations | [#6](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/milestone/6) | ouvert | depuis le 23/12/2026 | [#51](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/issues/51) | [v1.5.0-interventions-sur-les-manifestations.md](v1.5.0-interventions-sur-les-manifestations.md) |
| v1.5.1 | Budget des interventions (sous-version de v1.5.0) | [#7](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/milestone/7) | ouvert | depuis le 23/12/2026 | [#52](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/issues/52) | [v1.5.0-interventions-sur-les-manifestations.md](v1.5.0-interventions-sur-les-manifestations.md) (fiche commune, sous-version déclarée) |

Les décisions qui ne dépendent d'aucune version — rôle des branches, nommage,
versionnement des agents et du rapport, licence — sont rassemblées dans
[decisions-transverses.md](decisions-transverses.md).

## Comment lire une fiche

Chaque fiche suit la même trame : identité du milestone, définition de « livrer »,
chronologie des branches, décisions structurantes avec l'alternative écartée et la
trace, alternatives abandonnées, livré et vérifié, hors périmètre assumé, points
restés ouverts, références.

Trois marqueurs reviennent :

- **actée** — la décision est écrite dans une issue, une PR ou un commit, et la
  trace est citée ;
- **assumée** — la décision est écrite, mais elle contredit une règle du dépôt ;
  la contradiction est nommée, pas masquée ;
- **reconstituée** — le fait est déduit des dates et du périmètre, faute de trace
  explicite. À traiter comme une hypothèse de lecture, pas comme une preuve.

## Limite de l'exercice

GitHub ne rattache que ce qu'on lui rattache. Le milestone v1.0.0 ne porte qu'une
seule issue (#2) alors que sa livraison s'est faite par plusieurs pull requests
non rattachées ; les premières branches n'ont laissé que des corps de PR très
courts. Ces fiches le disent à l'endroit concerné plutôt que de combler les trous.

Quand une fiche affirme une décision, la référence est dans la même ligne. Pour
vérifier un point, ouvrir la PR citée : c'est elle qui fait foi.
