# Ludothèque

Application de ludothèque familiale (armoire en bois, jeux, parties, badges, soirées).

- `index.html` : version famille. Les données restent dans le navigateur de chaque personne.
- `armoire/` : version à deux, avec connexion et synchronisation Firebase.
- `outils/` : scripts qui fabriquent ces deux versions.

## Source de l'appli
`source/appli-source.html` : l'appli complète nettoyée (sans données personnelles). Les versions publiées se fabriquent avec :
`python3 outils/build-gh.py famille|couple source/appli-source.html sortie.html cfg.json` (les chemins des shims sont dans le script).
