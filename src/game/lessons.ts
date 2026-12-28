export interface DevLesson {
  id: number;
  tag: string;
  title: string;
  summary: string;
  keyPoints: string[];
  code: string;
  takeaway: string;
  video?: string;
  classQuestion: {
    prompt: string;
    choices: string[];
    correctIndex: number;
    explanation: string;
  };
}

export const DEV_LESSONS: DevLesson[] = [
  {
    id: 0,
    tag: "DESIGN PATTERN",
    title: "Le Pattern Strategy",
    summary:
      "Séparer une action (ex: attaquer) de ses différentes implémentations (Épée, Arc, Choc) grâce à une interface commune, pour pouvoir changer de comportement à la volée sans multiplier les if/else.",
    keyPoints: [
      "Une interface définit le contrat commun : interface Arme { int frapper(); }",
      "Chaque stratégie concrète (Epee, Arc, Choc) fournit son propre calcul.",
      "Le Héros délègue simplement le coup à l'arme équipée : arme.frapper().",
    ],
    code: `interface Arme {
  int frapper();
}

class Epee implements Arme {
  public int frapper() { return 45; }
}

class Heros {
  private Arme arme;
  void equiper(Arme nouvelleArme) { this.arme = nouvelleArme; }
  int attaquer() { return arme.frapper(); } // Délégation propre
}`,
    takeaway:
      "Idéal quand plusieurs algorithmes ou règles métier doivent évoluer indépendamment.",
    video: "assets/video/strategy.mp4",
    classQuestion: {
      prompt:
        "« Si demain on ajoute une 4e arme (Lance), comment éviter de modifier la classe Heros ? »",
      choices: [
        "Ajouter un nouveau else if dans Heros.attaquer()",
        "Créer class Lance implements Arme sans toucher à Heros",
        "Dupliquer la classe Heros en HerosLance",
      ],
      correctIndex: 1,
      explanation:
        "Exact ! Comme Heros dépend uniquement de l'interface Arme, ajouter une nouvelle stratégie concrète ne demande aucune modification dans Heros.",
    },
  },
  {
    id: 1,
    tag: "ARCHITECTURE",
    title: "L'Architecture Hexagonale",
    summary:
      "Isoler le cœur métier (les règles de ton application) du monde extérieur (base SQL, API REST, fichiers, interface) grâce à des Ports (interfaces) et des Adaptateurs interchangeables.",
    keyPoints: [
      "Le Domaine ne contient que les règles métier pures (zéro import SQL ou HTTP).",
      "Un Port sortant est une interface déclarée par le cœur (ex: ScoresPort).",
      "Un Adaptateur (SqlScores, MemoireScores) implémente le port et s'injecte au démarrage.",
    ],
    code: `// Port sortant (dans le Domaine)
interface ScoresPort {
  int lireVictoires();
}

// Règle métier pure
record ServiceBadge(ScoresPort scores) {
  boolean aLeBadge() { return scores.lireVictoires() >= 3; }
}

// Adaptateur interchangeable pour les tests
record MemoireScores(int nb) implements ScoresPort {
  public int lireVictoires() { return nb; }
}`,
    takeaway:
      "Si PostgreSQL tombe ou change demain, tu remplaces l'adaptateur sans réécrire le métier.",
    video: "assets/video/hexagone.mp4",
    classQuestion: {
      prompt:
        "« Dans une architecture hexagonale, de quoi doit dépendre le service métier ServiceBadge ? »",
      choices: [
        "Directement du pilote PostgreSQL",
        "De l'interface Port (ScoresPort)",
        "Du contrôleur HTTP / bouton de l'interface",
      ],
      correctIndex: 1,
      explanation:
        "Parfait ! Le cœur définit ce dont il a besoin via un Port (interface). La base de données vient se brancher dessus depuis l'extérieur.",
    },
  },
  {
    id: 2,
    tag: "QUALITÉ CODE",
    title: "Les Principes SOLID (S · O · D)",
    summary:
      "Cinq règles d'or pour garder un code modulaire et facile à faire évoluer. Les 3 plus utiles au quotidien : Responsabilité Unique (S), Ouvert/Fermé (O) et Inversion de Dépendance (D).",
    keyPoints: [
      "S (Single Responsibility) : une classe = une seule raison de changer.",
      "O (Open/Closed) : ouvert à l'extension (nouvelles classes), fermé à la modification.",
      "D (Dependency Inversion) : dépendre d'abstractions (interfaces), pas de détails concrets.",
    ],
    code: `// ❌ Mauvais : Notification crée elle-même SmtpClient (couplage fort)
// ✅ Bon (DIP) : on injecte l'abstraction CanalEnvoi
interface CanalEnvoi {
  void envoyer(String message);
}

class AlerteService {
  private final CanalEnvoi canal;
  AlerteService(CanalEnvoi canal) { this.canal = canal; }
  void alerter(String msg) { canal.envoyer(msg); }
}`,
    takeaway:
      "Des petites classes focalisées + des interfaces injectées = zéro effet domino quand tu modifies ton code.",
    classQuestion: {
      prompt:
        "« Une classe GestionUtilisateur calcule les factures, envoie les emails et écrit en SQL. Quel principe viole-t-elle d'abord ? »",
      choices: [
        "S — Responsabilité Unique (Single Responsibility)",
        "Le polymorphisme d'héritage",
        "La récursivité terminale",
      ],
      correctIndex: 0,
      explanation:
        "Bien vu ! Elle cumule 3 responsabilités différentes : il faut découper en services séparés (Facturation, Notification, UtilisateurRepository).",
    },
  },
  {
    id: 3,
    tag: "DESIGN PATTERN",
    title: "Factory & Injection de Dépendances",
    summary:
      "Centraliser la création d'objets complexes dans une Factory et injecter les dépendances par le constructeur plutôt que de faire des 'new' partout dans la logique métier.",
    keyPoints: [
      "Évite de disperser la logique de construction (new Boss(), config, clés) dans tout le code.",
      "L'Injection par constructeur rend les dépendances explicites et faciles à tester.",
      "En Spring Boot / Angular, le conteneur IoC joue ce rôle automatiquement.",
    ],
    code: `class BossFactory {
  static Boss creer(String type) {
    return switch (type) {
      case "HYDRE" -> new HydreBoss(240);
      case "NEANT" -> new NeantBoss(320);
      default -> throw new IllegalArgumentException(type);
    };
  }
}`,
    takeaway:
      "Sépare toujours 'construire l'objet' de 'utiliser l'objet'.",
    classQuestion: {
      prompt:
        "« Pourquoi préfère-t-on injecter une dépendance par le constructeur plutôt que d'écrire new SqlRepo() dans la méthode ? »",
      choices: [
        "Parce que le mot-clé new est interdit en Java",
        "Pour pouvoir facilement substituer l'implémentation (ex: un fake en test)",
        "Pour rendre le fichier plus long",
      ],
      correctIndex: 1,
      explanation:
        "Exactement ! Injecter par le constructeur découple la classe et permet de passer un adaptateur en mémoire pendant les tests unitaires.",
    },
  },
  {
    id: 4,
    tag: "FIABILITÉ",
    title: "Tests Unitaires & Cycle TDD",
    summary:
      "Vérifier automatiquement chaque règle métier en quelques millisecondes. En TDD (Test-Driven Development), on suit la boucle Rouge → Vert → Refactor.",
    keyPoints: [
      "1. ROUGE : écris un test qui décrit le comportement attendu (il échoue).",
      "2. VERT : écris le code minimal pour faire passer le test.",
      "3. REFACTOR : nettoie et améliore le code en gardant les tests au vert.",
    ],
    code: `@Test
void degatsDoublesSurFaiblesse() {
  // Arrange
  Combat combat = new Combat(new Epee());
  // Act
  int degats = combat.frapper(Posture.AU_SOL);
  // Assert
  assertEquals(45, degats);
}`,
    takeaway:
      "Des bons tests unitaires (Arrange / Act / Assert) te donnent la liberté de refactorer sans peur de tout casser.",
    classQuestion: {
      prompt:
        "« Dans la méthode TDD, que fait-on juste après avoir fait passer le test au VERT ? »",
      choices: [
        "On supprime le test pour gagner de la place",
        "On passe en phase REFACTOR pour nettoyer le code en sécurité",
        "On déploie directement sans relire",
      ],
      correctIndex: 1,
      explanation:
        "Bravo ! Le filet de sécurité des tests verts permet de refactorer sereinement avant d'attaquer la fonctionnalité suivante.",
    },
  },
  {
    id: 5,
    tag: "DESIGN PATTERN",
    title: "Le Pattern Observer (Événements)",
    summary:
      "Permettre à plusieurs composants (HUD, audio, succès) de réagir automatiquement à un événement (ex: BossVaincu) sans que l'émetteur n'ait besoin de tous les connaître.",
    keyPoints: [
      "Le Sujet (émetteur) maintient une liste d'abonnés (Listeners / Observers).",
      "Quand l'état change, il publie un événement : notify(event).",
      "Base des événements DOM, RxJS, WebSockets et architectures événementielles.",
    ],
    code: `interface CombatListener {
  void onVictoire(String boss);
}

class EventBus {
  private final List<CombatListener> abonnes = new ArrayList<>();
  void abonner(CombatListener l) { abonnes.add(l); }
  void publierVictoire(String boss) {
    abonnes.forEach(l -> l.onVictoire(boss));
  }
}`,
    takeaway:
      "Observer découple l'émetteur de ses réactions : tu peux brancher le son, les stats ou les trophées séparément.",
    classQuestion: {
      prompt:
        "« Quel est l'avantage principal du pattern Observer quand un boss est vaincu ? »",
      choices: [
        "Le moteur de combat n'a pas besoin de connaître l'audio, les trophées et le HUD",
        "Il supprime le besoin d'avoir des variables",
        "Il double automatiquement les FPS de la carte graphique",
      ],
      correctIndex: 0,
      explanation:
        "Impeccable ! Le moteur émet juste un événement ; chaque système abonné réagit de son côté sans couplage.",
    },
  },
];
