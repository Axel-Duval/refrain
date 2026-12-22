# Refrain

Carnet de chansons pour guitare : paroles et accords, lisibles sans réseau.
Tu donnes le lien d'une chanson, Refrain la garde.

## Fonctions

- **Import par lien** : Ultimate Guitar et La Boîte à chansons. Sur Android, l'app installée apparaît aussi dans le menu Partager.
- **Hors ligne** : tout le carnet est copié sur l'appareil, même les chansons jamais ouvertes, et reste lisible si la session expire.
- **Lecture** : accords au-dessus de la bonne syllabe, transposition, taille du texte, défilement automatique, écran toujours allumé.
- **Saisie à la main** : un texte collé avec les accords au-dessus des paroles est converti.
- **Recherche** par titre, artiste ou paroles.
- **Comptes** : connexion OpenID Connect, un carnet privé par personne.
- **Sauvegarde** : export et import JSON.
- **Langues** : français et anglais.

Ajouter, modifier ou supprimer une chanson demande une connexion.

## Essayer en local

```sh
pnpm install
pnpm run local   # http://localhost:4343, avec un faux service de connexion
```

Les chansons vont dans `data/local.db`.

## Installation

Dans le fournisseur OpenID Connect (Pocket ID, Authelia, Keycloak...), crée un client confidentiel avec l'adresse de retour `<PUBLIC_URL>/api/auth/oidc/callback`.
Toute personne que le fournisseur laisse entrer obtient un compte.

```sh
cp .env.example .env   # puis remplir PUBLIC_URL et OIDC_*
docker compose up -d --build
```

Le mode hors ligne et l'installation sur le téléphone exigent une adresse **https** (ou `localhost`).
Les données sont dans `refrain.db`, sur le volume `refrain-data`.

## Format d'une chanson

```text
[Couplet 1]
[Am]Les accords entre crochets, [G]juste avant la syllabe

[Am]  [G]  [F]  x2

e|---0---3---|
B|-1---0-----|
```

## Développement

Node.js 24 ou plus récent, et pnpm.

```sh
pnpm install
pnpm run dev:server   # API, port 4343
pnpm run dev:web      # interface, avec proxy vers l'API
pnpm run typecheck && pnpm run lint && pnpm run format:check && pnpm test
pnpm run test:e2e     # demande : pnpm exec playwright install chromium
```

Pour prendre en charge un nouveau site, ajoute son lecteur dans `src/server/sites/`.
