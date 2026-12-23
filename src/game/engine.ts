export const heroes = [
  {
    name: "Kaï",
    role: "Duelliste",
    hp: 90,
    perk: "Inflige 6 dégâts supplémentaires à chaque frappe juste.",
  },
  {
    name: "Soren",
    role: "Architecte",
    hp: 120,
    perk: "Son rempart absorbe 4 dégâts à chaque riposte.",
  },
  {
    name: "Mina",
    role: "Gardienne",
    hp: 100,
    perk: "Récupère 7 PV après chaque frappe juste.",
  },
];
export const chapters = [
  {
    title: "L’Hydre aux trois visages",
    topic: "Le pattern Strategy",
    boss: "Hydre polymorphe",
    life: 130,
    video: "strategy",
    intro:
      "Cette nuit, une créature a traversé le réseau de l’école. Elle change de forme à chaque coup. Tu as jusqu’au coucher du soleil pour préparer ta riposte.",
    slides: [
      [
        "Un seul geste",
        "Imagine une touche « attaquer ». Au sol, tu tranches. En vol, tu tires. Si chaque nouvelle arme te force à réécrire le combattant, les règles se mélangent.",
        "Combattant → attaquer()",
      ],
      [
        "Un contrat commun",
        "Une interface décrit ce que toutes les attaques savent faire. Chaque arme fournit sa propre manière d’exécuter cette opération.",
        "interface Attaque { int frapper(); }",
      ],
      [
        "Un comportement interchangeable",
        "Le combattant délègue le calcul des dégâts à l’objet reçu. Tu peux remplacer cet objet en plein combat. C’est le principe de Strategy.",
        "attaque = new Arc();\nint degats = attaque.frapper();",
      ],
      [
        "Le bon moment",
        "Ce découpage devient utile quand plusieurs algorithmes évoluent séparément. Pour une seule règle stable, une méthode simple peut suffire.",
        "Lame  /  Arc  /  Impulsion",
      ],
    ],
    code: "interface Attaque { int frapper(); }\nclass Arc implements Attaque {\n  public int frapper() { return 20; }\n}\nclass Combattant {\n  private Attaque arme;\n  Combattant(Attaque a) { arme = a; }\n  void equiper(Attaque a) { arme = a; }\n  int attaquer() { return arme.frapper(); }\n}",
    task: "Reconstitue la délégation. Sélectionne la bonne pièce à chaque étape.",
    steps: [
      [
        "Quel type doit accepter le combattant pour manier toutes les armes ?",
        ["Arc", "Attaque", "Lame"],
        1,
        "Arc et Lame sont des cas particuliers. Cherche le contrat commun.",
      ],
      [
        "Quelle pièce fournit le calcul du tir à distance ?",
        [
          "class Arc implements Attaque",
          "class Arc extends Combattant",
          "interface Attaque",
        ],
        0,
        "Une stratégie concrète implémente le contrat et fournit le calcul.",
      ],
      [
        "Une arme est déjà équipée. Comment lui déléguer le coup ?",
        ["return 10;", "return new Arc().frapper();", "return arme.frapper();"],
        2,
        "Utilise la référence équipée pour respecter le choix du joueur.",
      ],
    ],
    moves: [
      ["Lame", "Au sol", "L’Hydre rampe entre les dalles."],
      ["Arc", "En vol", "L’Hydre survole les tours."],
      ["Impulsion", "Blindage", "Une carapace de métal recouvre l’Hydre."],
    ],
    friend:
      "J’ai passé la nuit à ajouter des conditions dans mon code. Si une quatrième arme arrive demain, tu ferais quoi ?",
    answers: [
      "Je créerais une nouvelle stratégie.",
      "Je testerais chaque arme séparément.",
    ],
    outro:
      "Une tête après l’autre, l’Hydre se dissout. Sous ses écailles, tu retrouves un fragment du registre de l’école. Tous les noms ont disparu, sauf le tien.",
  },
  {
    title: "Le cœur de la faille",
    topic: "L’architecture hexagonale",
    boss: "Hydre du néant",
    life: 170,
    video: "hexagone",
    intro:
      "Le registre est coupé du réseau. L’Hydre a survécu dans une copie des archives. Si on change de stockage, les règles de l’école doivent rester intactes.",
    slides: [
      [
        "Le cœur du système",
        "L’école accorde un badge après trois victoires. Cette règle métier ne dépend ni du réseau ni du format de stockage.",
        "victoires >= 3",
      ],
      [
        "Les ports",
        "Un port décrit une interaction avec le cœur. Un port entrant expose une action, comme consulter un badge. Un port sortant indique ce dont l’application a besoin.",
        "interface Scores { int lire(); }",
      ],
      [
        "Les adaptateurs",
        "Un contrôleur appelle le port entrant. Côté sortie, un adaptateur SQL ou fichier implémente Scores. Le cœur connaît le contrat sans importer le pilote SQL.",
        "Contrôleur → Application → Scores\n                         ↑\n                       SqlScores",
      ],
      [
        "Le remplacement",
        "Au démarrage, on fournit un adaptateur au cœur. On peut en injecter un autre pour les tests. En combat, les répliques sont synchronisées avant chaque tour.",
        "new Badges(new Memoire(4))",
      ],
    ],
    code: "interface Scores { int lire(); }\nrecord Memoire(int valeur) implements Scores {\n  public int lire() { return valeur; }\n}\nrecord Badges(Scores scores) {\n  boolean obtenu() {\n    return scores.lire() >= 3;\n  }\n}",
    task: "Rebranche le registre sans coupler la règle métier à une base de données.",
    steps: [
      [
        "Où placer la règle des trois victoires ?",
        ["Dans le pilote SQL", "Dans le bouton", "Dans le domaine"],
        2,
        "La règle doit survivre à un changement de stockage ou d’écran.",
      ],
      [
        "De quoi le service Badges doit-il dépendre ?",
        ["Du port Scores", "De PostgreSQL", "Du fichier CSV"],
        0,
        "Le cœur définit ce dont il a besoin avec une interface.",
      ],
      [
        "Quel objet injecter pour tester sans disque ni réseau ?",
        ["Un contrôleur web", "new Memoire(4)", "Un pilote SQL distant"],
        1,
        "Une implémentation en mémoire peut fournir une valeur connue.",
      ],
    ],
    moves: [
      ["Mémoire", "Cache actif", "La base et le disque sont hors service."],
      ["Fichier", "Disque actif", "Le réseau et le cache sont coupés."],
      ["SQL", "Base active", "L’Hydre efface le cache et bloque le fichier."],
    ],
    friend:
      "J’ai une copie des scores. Si le serveur tombe, comment on continue à distribuer les badges ?",
    answers: [
      "Je branche un adaptateur local.",
      "Je vérifie la copie avec un test.",
    ],
    outro:
      "Le registre se rallume. Les noms des élèves défilent sur les murs de l’Académie. Nox te montre une ligne étrange au bas du fichier. « Promotion 00 — accès autorisé ». Qui était là avant nous ?",
  },
] as const;
export type Run = {
  hero: number;
  day: number;
  stage: "intro" | "hub" | "fight" | "won" | "end";
  step: number;
  lesson: boolean;
  bond: number;
  hp: number;
  boss: number;
  turn: number;
  focus: number;
  log: string;
};
export function fresh(hero: number, day = 0): Run {
  return {
    hero,
    day,
    stage: "intro",
    step: 0,
    lesson: false,
    bond: 0,
    hp: heroes[hero].hp + day * 10,
    boss: chapters[day].life,
    turn: 0,
    focus: 0,
    log: "",
  };
}
export function intent(r: Run) {
  return (r.day ? [2, 0, 1, 0, 2, 1, 2] : [1, 2, 0, 2, 1, 0, 1])[r.turn % 7];
}
export function attack(r: Run, move: number): Run {
  if (
    r.stage !== "fight" ||
    r.hp <= 0 ||
    !Number.isInteger(move) ||
    move < 0 ||
    move > 3 ||
    (move === 3 && r.focus < 2)
  )
    return r;
  const good = move === intent(r),
    special = move === 3;
  const damage = special
    ? 50
    : good
      ? 26 + (r.hero === 0 ? 6 : 0) + (r.bond === 1 ? 4 : 0)
      : 4;
  const boss = Math.max(0, r.boss - damage);
  const counter =
    !boss || special
      ? 0
      : Math.max(
          0,
          (good ? 10 : 36) +
            r.day * 3 -
            (r.hero === 1 ? 4 : 0) -
            (r.bond === 2 ? 3 : 0),
        );
  const hp = Math.max(
    0,
    Math.min(
      heroes[r.hero].hp + r.day * 10,
      r.hp - counter + (good && r.hero === 2 ? 7 : 0),
    ),
  );
  const log =
    (special
      ? "Rupture !"
      : good
        ? "Bien joué !"
        : "Il fallait choisir " + chapters[r.day].moves[intent(r)][0] + ".") +
    "  −" +
    damage +
    " PV ennemis · " +
    (counter ? "Riposte de " + counter + " PV" : "Aucune riposte");
  return {
    ...r,
    turn: r.turn + 1,
    boss,
    hp,
    focus: special ? 0 : Math.min(2, r.focus + Number(good)),
    stage: boss ? "fight" : "won",
    log,
  };
}
