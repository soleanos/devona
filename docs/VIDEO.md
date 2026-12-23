# Cinématiques de l'Académie

## Identité visuelle commune

Académie flottante inspirée d'une ville atlantique futuriste, tours claires sur la mer, passerelles, hologrammes, ciel bleu, écrans d'enseignement sombres. Style animé 2D original, contours encrés, ombrage en aplats, nuances turquoise, marine et vermillon. Utiliser les images de référence locales `assets/art/p3.webp` (professeure Strategia) et `b1.webp` (salle de cours). La professeure est une femme adulte aux cheveux roux coiffés en chignon, lunettes dorées, manteau marine et détail de cravate orange.

Générer des plans distincts pour conserver le cadrage, le costume et les expressions. Créer les dialogues, sous-titres ou schémas en postproduction pour conserver des textes exacts. Filmer en 16:9 et prévoir des plans d'environ 6 à 10 secondes à assembler. Les durées suivantes sont des suggestions de montage.

## Cours 1 — Strategy

| Plan | Visuel | Dialogue français suggéré |
|---|---|---|
| 1 | Professeure en plan moyen devant le tableau de classe. Un guerrier holographique apparaît. | « Imagine que tu veuilles ajouter un arc à ton combattant. Faut-il réécrire sa méthode d'attaque ? » |
| 2 | Démonstration : le guerrier utilise une lame, puis un arc, puis une impulsion. | « Les trois armes remplissent le même rôle, mais chacune possède son propre comportement. » |
| 3 | Diagramme ajouté au montage : Combattant → Attaque, trois implémentations Lame, Arc et Impulsion. | « On définit un contrat commun. Le combattant délègue à une stratégie concrète. » |
| 4 | Le guerrier change d'arme tandis que la caméra reste sur lui. | « On équipe une autre stratégie à l'exécution sans modifier le combattant. Ce soir, tu devras choisir la bonne face à l'Hydre. » |

Texte à ajouter : `interface Attaque { int frapper(); }` puis `arme = new Arc();`. Une nouvelle arme qui respecte le contrat ne nécessite pas de changer la logique du combattant. Pour une seule règle simple, Strategy peut être superflu.

## Cours 2 — Architecture hexagonale

| Plan | Visuel | Dialogue français suggéré |
|---|---|---|
| 1 | Professeure dans la même salle : un cœur lumineux représente le registre des badges. | « Trois victoires donnent droit à un badge. Cette règle doit rester valable même si le serveur s'arrête. » |
| 2 | Des portes et prises de connexion holographiques apparaissent autour du cœur. | « Un port entrant expose une action. Un port sortant définit ce dont le cœur a besoin, sans le lier à une technologie. » |
| 3 | Le montage affiche les trois adaptateurs mémoire, fichier et SQL branchés au contrat Scores. | « Les adaptateurs concrétisent ces contrats. Le cœur ne dépend pas du pilote de la base. » |
| 4 | Une panne rend deux sources inactives. Un étudiant rebranche la source restante. | « En test, on pourra injecter une implémentation en mémoire. Ce soir, branche le stockage qui a survécu, en vérifiant que ses données sont valides. » |

Ajouter les diagrammes et le code en montage. Dans la vraie vie, la bascule nécessite des garanties de cohérence et de disponibilité des données. Dans le combat du jeu, les répliques sont volontairement supposées synchronisées avant chaque tour.

Les vidéos fournies par défaut sont de simples maquettes textuelles. Pour les remplacer, suivre le README.
