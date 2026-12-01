# 2026_4AFISE_CODEV_Bertault_Tabacco

Serious game dockerisé consacré à la sécurité publique et au maintien de l'ordre
(projet CoDevIA, ENSIM S7).

GitHub: nbertault/2026_4AFISE_CODEV_Bertault_Tabacco (public).

## Git workflow

- `main` — état stable / rendu. **Protégée** : aucun push direct, administrateurs
  inclus ; merge uniquement via pull request ; pas d'approbation obligatoire ;
  force-push et suppression de la branche interdits.
- `dev` — branche d'intégration. Tout changement y arrive en premier.
- Cycle : `feature/<sujet>` depuis `dev` → PR vers `dev` → squash-merge, puis
  `dev` → `main` par PR pour figer une version stable.
- Ne jamais travailler directement sur `main`.

## Stack

Webapp conteneurisée (Docker). `.gitignore`, `.gitattributes` et `.dockerignore`
sont en place ; le `Dockerfile`, la configuration Compose et le code applicatif
restent à définir.
