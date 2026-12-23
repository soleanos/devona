# DEVONA — Les failles de l'Académie

**Version 0.1.0 · Prologue jouable en français.**

RPG narratif 2D original, avec illustrations anime, vie à l'académie, relations sociales et combats pédagogiques. Le joueur incarne un étudiant de la promotion 01 et enquête sur des anomalies du réseau de l'Académie.

## Jouer immédiatement

1. Décompresser l'intégralité du ZIP dans un dossier.
2. Double-cliquer sur `index.html` (Chrome, Edge, Firefox ou Safari récent).
3. Choisir « Nouvelle partie » et une classe. Cliquer sur les destinations pour se déplacer.
4. Le son démarre après la première interaction. Utiliser « Son OFF » pour le couper.

Le jeu compilé est fourni dans `devona.js`. Aucun compte, serveur, téléchargement ni installation n'est requis pour ce mode de lancement. Les vidéos MP4, musiques, illustrations et polices sont locales. La progression se sauvegarde dans localStorage si le navigateur l'autorise. En cas de restrictions sur les fichiers locaux (notamment sur mobile), préférer le serveur de développement ci-dessous.

## Développement

Prérequis : Node.js 20.19+ sur la branche 20, 22.12+ sur la branche 22, ou 24+.

```bash
npm ci
npm test
npm start
```

Ouvrir http://127.0.0.1:4200. Après une modification, relancer `npm run build` et actualiser la page. Pour un hébergement statique, publier `index.html`, `devona.js`, `src/style.css`, `assets/` et les mentions de licence.

| Technologie | Rôle |
|---|---|
| Angular 20 | Navigation, scènes, formulaires, menu de combat |
| TypeScript | Contenu des cours, moteur de combat déterministe |
| Phaser 3 | Effets visuels, particules, impacts canvas |
| esbuild | Bundle autonome |
| localStorage | Sauvegarde locale de la campagne |

## Ce qui est inclus

- Trois classes avec bonus différents (Duelliste, Architecte, Gardienne).
- Deux journées, chacune avec un cours en quatre étapes, un atelier Java en trois questions, une conversation facultative et un combat de boss.
- Choix tactiques, PV, faiblesses, compétence Rupture, victoire/défaite, nouvelle tentative.
- Carnet de révision, sauvegarde automatique, menu de reprise, musique.
- Deux vidéos de cours temporaires, sans voix, d'environ 24 secondes chacune.

## Remplacer les vidéos par tes créations Kling ou Google Flow

Exporter les vidéos au format MP4 (H.264, audio AAC si nécessaire, 16:9). Les placer à ces chemins en remplaçant les fichiers existants :

- `assets/video/strategy.mp4`
- `assets/video/hexagone.mp4`

Aucun changement de code n'est nécessaire pour remplacer ces deux vidéos. Le lecteur est disponible depuis chaque amphithéâtre, coupe la musique du jeu pendant la lecture et prévoit un retour au cours écrit en cas d'erreur. Un scénario et les indications de continuité graphique sont disponibles sous `docs/VIDEO.md`. Les vidéos actuelles sont des maquettes textuelles, pas des productions Kling ou Flow.

## Structure des sources

```text
src/
  main.ts             Composant Angular et scène d'effets Phaser
  game.html           Écrans du jeu
  style.css           Direction artistique responsive
  game/
    engine.ts         Règles de combat, héros et chapitres
assets/
  art/                Portraits et décors
  audio/              Deux musiques originales
  video/              Vidéos de démonstration remplaçables
  fonts/              Polices locales avec licences
tests/                Tests unitaires
scripts/              Build, serveur local, génération des vidéos temporaires
docs/                 Conception, pistes de développement et scénario vidéo
```

La version 0.1 est une base de jeu narrative à scènes fixes. L'exploration se fait par choix de destination, sans déplacement libre de sprite. Le backend Spring Boot, les comptes, la campagne étendue, les dialogues doublés et la carte explorable sont des étapes futures.
