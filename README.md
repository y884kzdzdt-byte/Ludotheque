# Ludothèque

Application de ludothèque familiale (armoire en bois, jeux, parties, badges, soirées).

- `index.html` : version famille. En mode invité, les données restent dans le navigateur de chaque personne. Avec un compte (créé grâce à un code d'invitation), elles sont enregistrées dans ce compte.
- `armoire/` : version à deux, avec connexion et synchronisation Firebase : les données du couple sont enregistrées dans leur compte, protégé par un code d'invitation.
- `outils/` : scripts qui fabriquent ces deux versions.

## Source de l'appli
`source/appli-source.html` : l'appli complète nettoyée (sans données personnelles). Tout ce qu'il faut pour refabriquer les pages publiées est dans `outils/` (scripts, fichiers communs, configuration Firebase publique) :

```
python3 outils/build-gh.py famille source/appli-source.html index.html
python3 outils/build-gh.py couple  source/appli-source.html armoire/index.html
```

Les remplacements personnels (noms, exemples) ne sont pas publiés : ils restent dans un fichier local `outils/build-local.json`, ignoré par git. Une source déjà nettoyée se fabrique sans lui.
