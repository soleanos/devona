export type CourseCategory = "solid" | "hexagonal" | "acid" | "clean";

export const COURSE_CATEGORIES: {
  id: CourseCategory;
  icon: string;
  label: string;
  colorHex: string;
  summary: string;
}[] = [
  {
    id: "solid",
    icon: "🧱",
    label: "SOLID",
    colorHex: "#38bdf8",
    summary: "Les 5 principes objet (S·O·L·I·D) pour un code extensible et testable.",
  },
  {
    id: "hexagonal",
    icon: "⬡",
    label: "Hexagonale",
    colorHex: "#c084fc",
    summary: "Ports & Adapters : isoler le cœur métier de la BDD et du HTTP.",
  },
  {
    id: "acid",
    icon: "🗄️",
    label: "ACID BDD",
    colorHex: "#ffc300",
    summary: "Atomicité, Cohérence, Isolation et Durabilité des transactions.",
  },
  {
    id: "clean",
    icon: "✨",
    label: "Clean Code",
    colorHex: "#00f5d4",
    summary: "Nommage clair, garde-clauses, immutabilité et erreurs explicites.",
  },
];

export interface CodeLine {
  num: number;
  text: string;
  hintIfClicked: string;
  bug?: {
    issueTitle: string;
    badPatch: string;
    goodPatch: string;
    fixedLine: string;
    why: string;
  };
}

export interface CodeReviewMission {
  id: number;
  category: CourseCategory;
  tag: string;
  title: string;
  filename: string;
  conceptTitle: string;
  courseMemo: [string, string, string];
  crashLog: string;
  successLog: string;
  briefing: string;
  takeaway: string;
  video?: string;
  lines: CodeLine[];
}

export const CODE_REVIEW_MISSIONS: CodeReviewMission[] = [
  // =========================================================================
  // 1. PRINCIPES SOLID (S, O, L, I, D) — 5 COURS COMPLETS
  // =========================================================================
  {
    id: 0,
    category: "solid",
    tag: "SOLID · S (SRP)",
    title: "S · Responsabilité Unique : la classe qui fait tout",
    filename: "FactureService.ts",
    conceptTitle: "S — Single Responsibility Principle (SRP)",
    courseMemo: [
      "Une classe ou un module ne doit avoir qu'une seule raison métier de changer.",
      "Mélanger calcul métier, SQL et envoi d'e-mail rend chaque modification risquée et difficile à tester.",
      "Solution : séparer le calcul pur, la persistance (Repository) et la notification (Mailer).",
    ],
    crashLog:
      "❌ FAIL FactureTest.calculerTotal — Impossible de tester le calcul sans base SQL et serveur SMTP actifs !",
    successLog:
      "✅ PASS 5/5 tests · Responsabilités séparées : calcul pur, sauvegarde et e-mail découplés !",
    briefing:
      "FactureService calcule la TVA, écrit en SQL et envoie un e-mail dans la même méthode ! Repère les 2 responsabilités parasites à déléguer.",
    takeaway:
      "SRP : chaque classe fait UNE chose bien. Un changement d'outil d'e-mail ne doit jamais toucher le calcul des factures.",
    lines: [
      {
        num: 1,
        text: "export class FactureService {",
        hintIfClicked: "Déclaration de classe correcte.",
      },
      {
        num: 2,
        text: "  constructor(private repo: FactureRepo, private mailer: Mailer) {}",
        hintIfClicked: "Parfait : les collaborateurs dédiés sont déjà injectés !",
      },
      {
        num: 3,
        text: "  calculerTTC(montantHT: number): number {",
        hintIfClicked: "Méthode de calcul métier pure.",
      },
      {
        num: 4,
        text: "    const ttc = Math.round(montantHT * 1.2 * 100) / 100;",
        hintIfClicked: "Calcul TVA 20% propre et déterministe.",
      },
      {
        num: 5,
        text: "    sql.exec(`INSERT INTO factures VALUES (${ttc})`); // SQL ici !",
        hintIfClicked: "",
        bug: {
          issueTitle: "Violation SRP : écriture SQL directe dans un calcul métier",
          badPatch: "localStorage.setItem('facture', String(ttc));",
          goodPatch: "this.repo.sauvegarder(ttc);",
          fixedLine: "    this.repo.sauvegarder(ttc); // ✅ Délégué au Repository",
          why: "Le calcul ne doit pas gérer les requêtes SQL : on délègue la persistance à un Repository dédié.",
        },
      },
      {
        num: 6,
        text: "    smtp.send('client@mail.fr', 'Facture: ' + ttc); // SMTP ici !",
        hintIfClicked: "",
        bug: {
          issueTitle: "Violation SRP : envoi SMTP codé en dur dans FactureService",
          badPatch: "console.log('Email envoyé');",
          goodPatch: "this.mailer.notifierClient(ttc);",
          fixedLine: "    this.mailer.notifierClient(ttc); // ✅ Délégué au Mailer",
          why: "L'envoi d'e-mail est une responsabilité séparée : déléguer au Mailer rend la classe claire et testable.",
        },
      },
      {
        num: 7,
        text: "    return ttc;",
        hintIfClicked: "Retourne le montant TTC calculé.",
      },
      {
        num: 8,
        text: "  }",
        hintIfClicked: "Fin de méthode.",
      },
    ],
  },
  {
    id: 1,
    category: "solid",
    tag: "SOLID · O (OCP)",
    title: "O · Ouvert / Fermé : ajouter une arme sans tout casser",
    filename: "CombatService.java",
    conceptTitle: "O — Open / Closed Principle (OCP)",
    courseMemo: [
      "Un module doit être OUVERT à l'extension (ajouter un comportement) mais FERMÉ à la modification.",
      "Évite les gros if/else ou classes concrètes en dur : utilise le polymorphisme (interface Strategy).",
      "Ajouter une nouvelle arme crée simplement une nouvelle classe qui implémente l'interface Arme.",
    ],
    crashLog:
      "❌ FAIL CombatTest.frapperAvecImpulsion — Expected: 55, Actual: 10 (classe Epee codée en dur !)",
    successLog:
      "✅ PASS 4/4 tests · Principe Ouvert/Fermé respecté — toute nouvelle arme fonctionne sans modifier CombatService !",
    briefing:
      "CombatService est bloqué sur la classe concrète Epee. Trouve les 2 lignes qui empêchent d'étendre le jeu avec de nouvelles armes.",
    takeaway:
      "OCP : dépendre de l'interface Arme + appeler armeEquipee.frapper() permet d'ajouter 20 armes sans toucher CombatService.",
    video: "assets/video/strategy.mp4",
    lines: [
      {
        num: 1,
        text: "public class CombatService {",
        hintIfClicked: "Déclaration de classe normale.",
      },
      {
        num: 2,
        text: "  private Epee armeEquipee; // ← Type concret bloquant !",
        hintIfClicked: "",
        bug: {
          issueTitle: "Violation OCP : champ typé sur la classe concrète Epee",
          badPatch: "private Object armeEquipee;",
          goodPatch: "private Arme armeEquipee;",
          fixedLine: "  private Arme armeEquipee; // ✅ Interface extensible (OCP)",
          why: "En typant sur l'interface Arme, on peut brancher Épée, Arc ou Faux sans jamais modifier CombatService.",
        },
      },
      {
        num: 3,
        text: "  public void equiper(Arme a) {",
        hintIfClicked: "La méthode accepte déjà l'interface Arme, c'est parfait !",
      },
      {
        num: 4,
        text: "    this.armeEquipee = a;",
        hintIfClicked: "Valide dès que la ligne 2 utilise l'interface Arme.",
      },
      {
        num: 5,
        text: "  }",
        hintIfClicked: "Accolade fermante.",
      },
      {
        num: 6,
        text: "  public int attaquer() {",
        hintIfClicked: "Signature propre.",
      },
      {
        num: 7,
        text: "    if (armeEquipee == null) return 0;",
        hintIfClicked: "Bonne garde-clause contre un état vide.",
      },
      {
        num: 8,
        text: "    return new Epee().frapper(); // ignore l'arme équipée !",
        hintIfClicked: "",
        bug: {
          issueTitle: "Instanciation en dur au lieu de déléguer à l'interface",
          badPatch: "return 55;",
          goodPatch: "return armeEquipee.frapper();",
          fixedLine: "    return armeEquipee.frapper(); // ✅ Polymorphisme OCP",
          why: "Déléguer via armeEquipee.frapper() laisse chaque nouvelle arme définir ses propres dégâts.",
        },
      },
      {
        num: 9,
        text: "  }",
        hintIfClicked: "Fin de méthode.",
      },
    ],
  },
  {
    id: 2,
    category: "solid",
    tag: "SOLID · L (LSP)",
    title: "L · Substitution de Liskov : le Pingouin qui plante le vol",
    filename: "OiseauService.ts",
    conceptTitle: "L — Liskov Substitution Principle (LSP)",
    courseMemo: [
      "Un sous-type doit toujours pouvoir remplacer son type parent sans surprendre ni faire planter le programme.",
      "Si une classe fille lève 'UnsupportedError' sur une méthode héritée, la hiérarchie d'héritage est mauvaise !",
      "Solution : modéliser les capacités réelles (Oiseau vs OiseauVolant) au lieu de forcer un faux héritage.",
    ],
    crashLog:
      "❌ Error: Pingouin ne peut pas voler ! — Crash dans faireVolerTous(oiseaux) (violation LSP)",
    successLog:
      "✅ PASS 4/4 tests · Contrat Liskov respecté : seuls les OiseauxVolants sont passés à faireVolerTous() !",
    briefing:
      "Pingouin hérite de OiseauVolant mais lance une erreur quand on appelle voler(). Corrige les 2 violations du principe de Liskov !",
    takeaway:
      "LSP : ne fais jamais hériter une classe d'un contrat qu'elle ne peut pas honorer. Préfère des interfaces par capacité.",
    lines: [
      {
        num: 1,
        text: "interface Oiseau { manger(): void; }",
        hintIfClicked: "Tous les oiseaux mangent : contrat de base sain.",
      },
      {
        num: 2,
        text: "interface OiseauVolant extends Oiseau { voler(): string; }",
        hintIfClicked: "Interface spécialisée pour les oiseaux qui volent vraiment.",
      },
      {
        num: 3,
        text: "class Pingouin implements OiseauVolant { // ← Peut-il voler ?",
        hintIfClicked: "",
        bug: {
          issueTitle: "Violation LSP : Pingouin promet le contrat OiseauVolant qu'il ne peut pas tenir",
          badPatch: "class Pingouin implements Object {",
          goodPatch: "class Pingouin implements Oiseau {",
          fixedLine: "class Pingouin implements Oiseau { // ✅ Contrat honnête (LSP)",
          why: "Un Pingouin est un Oiseau, pas un OiseauVolant : il ne doit implémenter que les contrats qu'il respecte.",
        },
      },
      {
        num: 4,
        text: "  manger() { /* mange du poisson */ }",
        hintIfClicked: "Méthode manger() parfaitement valide.",
      },
      {
        num: 5,
        text: "  voler() { throw new Error('Un pingouin ne vole pas !'); }",
        hintIfClicked: "",
        bug: {
          issueTitle: "Méthode piège qui plante au runtime au lieu de respecter le contrat",
          badPatch: "voler() { return null as any; }",
          goodPatch: "nager() { return 'Le pingouin nage vite !'; }",
          fixedLine: "  nager() { return 'Le pingouin nage vite !'; } // ✅ Vraie capacité",
          why: "Une classe fille ne doit jamais piéger l'appelant avec un throw Unsupported : remplace par sa vraie capacité.",
        },
      },
      {
        num: 6,
        text: "}",
        hintIfClicked: "Fin de la classe Pingouin.",
      },
      {
        num: 7,
        text: "function faireVoler(escadrille: OiseauVolant[]) {",
        hintIfClicked: "La fonction exige bien des OiseauVolant : le compilateur protège tout !",
      },
      {
        num: 8,
        text: "  return escadrille.map((o) => o.voler());",
        hintIfClicked: "Garanti sans crash grâce à LSP !",
      },
      {
        num: 9,
        text: "}",
        hintIfClicked: "Fin de fonction.",
      },
    ],
  },
  {
    id: 3,
    category: "solid",
    tag: "SOLID · I (ISP)",
    title: "I · Ségrégation d'Interfaces : le Robot forcé de manger",
    filename: "DroneWorker.ts",
    conceptTitle: "I — Interface Segregation Principle (ISP)",
    courseMemo: [
      "Mieux vaut plusieurs petites interfaces précises qu'une seule grosse interface 'fourre-tout'.",
      "Aucun client ne doit être forcé d'implémenter des méthodes dont il n'a pas besoin.",
      "Découper Travailleur en Travailleur + EtreVivant évite les méthodes vides ou inutiles.",
    ],
    crashLog:
      "❌ FAIL DroneTest — DroneBot implémente pauseDejeuner() avec une exception vide (interface trop grosse !)",
    successLog:
      "✅ PASS 4/4 tests · Interfaces découpées (ISP) : DroneBot n'implémente que ce qu'il sait faire !",
    briefing:
      "L'interface MembreEquipe oblige même les robots drones à implémenter manger(). Découpe et nettoie les 2 violations ISP !",
    takeaway:
      "ISP : garde tes interfaces fines et centrées sur un rôle précis pour éviter le code mort et les dépendances inutiles.",
    lines: [
      {
        num: 1,
        text: "interface Travailleur { executerTache(): void; }",
        hintIfClicked: "Petite interface ciblée : parfait !",
      },
      {
        num: 2,
        text: "interface MembreComplet { executerTache(): void; manger(): void; dormir(): void; }",
        hintIfClicked: "Grosse interface qui mélange travail et besoins biologiques.",
      },
      {
        num: 3,
        text: "interface Humain extends Travailleur { manger(): void; }",
        hintIfClicked: "Interface composée proprement pour les humains.",
      },
      {
        num: 4,
        text: "export class DroneBot implements MembreComplet {",
        hintIfClicked: "",
        bug: {
          issueTitle: "Violation ISP : DroneBot dépend de la grosse interface MembreComplet",
          badPatch: "export class DroneBot implements Humain {",
          goodPatch: "export class DroneBot implements Travailleur {",
          fixedLine: "export class DroneBot implements Travailleur { // ✅ Interface fine (ISP)",
          why: "DroneBot n'a besoin que de Travailleur : il ne dépend plus de manger() ni dormir().",
        },
      },
      {
        num: 5,
        text: "  executerTache() { console.log('Collecte des orbes...'); }",
        hintIfClicked: "Tâche réelle du Drone : très bien !",
      },
      {
        num: 6,
        text: "  manger() { throw new Error('N/A'); } dormir() {}",
        hintIfClicked: "",
        bug: {
          issueTitle: "Méthodes factices imposées par une interface trop large",
          badPatch: "manger() { return; } dormir() { return; }",
          goodPatch: "rechargerBatterie() { console.log('Batterie 100%'); }",
          fixedLine: "  rechargerBatterie() { console.log('Batterie 100%'); } // ✅ Utile & propre",
          why: "Une fois l'interface découpée, on supprime le code mort et on ne garde que le comportement réel du Drone.",
        },
      },
      {
        num: 7,
        text: "}",
        hintIfClicked: "Fin de classe.",
      },
    ],
  },
  {
    id: 4,
    category: "solid",
    tag: "SOLID · D (DIP)",
    title: "D · Inversion de Dépendance : injecter au lieu de new()",
    filename: "AlerteService.java",
    conceptTitle: "D — Dependency Inversion Principle (DIP)",
    courseMemo: [
      "Les modules métier (haut niveau) ne doivent pas dépendre des détails techniques (SMTP, Stripe, MySQL).",
      "Les deux doivent dépendre d'une ABSTRACTION (interface) injectée via le constructeur.",
      "Bonus : en test unitaire, tu peux injecter un faux CanalEnvoi instantané sans envoyer de vrais e-mails !",
    ],
    crashLog:
      "❌ FAIL AlerteTest — Impossible de tester hors-ligne : new SmtpClient('prod.mail') + fuite de secret !",
    successLog:
      "✅ PASS 6/6 tests · Dépendance inversée (DIP) : CanalEnvoi injecté et secrets masqués !",
    briefing:
      "AlerteService instancie SmtpClient en dur et expose un token dans les logs. Repère les 2 défauts critiques !",
    takeaway:
      "DIP : injecte toujours les dépendances techniques via une interface, jamais de 'new ClientReseau()' au cœur du service.",
    lines: [
      {
        num: 1,
        text: "public class AlerteService {",
        hintIfClicked: "Classe OK.",
      },
      {
        num: 2,
        text: "  private final CanalEnvoi canal = new SmtpClient(\"prod.mail\");",
        hintIfClicked: "",
        bug: {
          issueTitle: "Violation DIP : dépendance concrète SmtpClient créée en dur",
          badPatch: "private final SmtpClient canal = null;",
          goodPatch: "private final CanalEnvoi canal;",
          fixedLine: "  private final CanalEnvoi canal; // ✅ Abstraction injectée (DIP)",
          why: "Déclarer l'interface sans 'new SmtpClient()' permet d'injecter SMTP en prod et un Mock en test.",
        },
      },
      {
        num: 3,
        text: "  public AlerteService(CanalEnvoi canal) { this.canal = canal; }",
        hintIfClicked: "Le constructeur injecte déjà l'interface CanalEnvoi : super !",
      },
      {
        num: 4,
        text: "  public void alerter(String msg, String apiToken) {",
        hintIfClicked: "Signature OK.",
      },
      {
        num: 5,
        text: "    logger.info(\"Envoi alerte avec token=\" + apiToken);",
        hintIfClicked: "",
        bug: {
          issueTitle: "Fuite de secret : le token API est écrit en clair dans les logs",
          badPatch: "System.out.println(apiToken);",
          goodPatch: "logger.info(\"Envoi alerte sécurisée (token masqué)\");",
          fixedLine: "    logger.info(\"Envoi alerte sécurisée (token masqué)\"); // ✅ Sécurisé",
          why: "Un secret ne doit jamais apparaître dans les logs, même en mode debug.",
        },
      },
      {
        num: 6,
        text: "    if (msg == null || msg.isBlank()) return;",
        hintIfClicked: "Bonne garde-clause sur le message.",
      },
      {
        num: 7,
        text: "    canal.envoyer(msg);",
        hintIfClicked: "Appel propre via l'interface abstraite.",
      },
      {
        num: 8,
        text: "  }",
        hintIfClicked: "Fin de méthode.",
      },
    ],
  },

  // =========================================================================
  // 2. ARCHITECTURE HEXAGONALE (PORTS & ADAPTERS) — 3 COURS COMPLETS
  // =========================================================================
  {
    id: 5,
    category: "hexagonal",
    tag: "HEXAGONALE · PORTS",
    title: "Ports & Adapters : isoler le Domaine de PostgreSQL",
    filename: "ServiceBadge.java",
    conceptTitle: "Architecture Hexagonale — Cœur Domaine & Ports Sortants",
    courseMemo: [
      "Le Domaine (règles métier) est au centre de l'hexagone : il ignore totalement SQL, HTTP ou React.",
      "Le Domaine définit des PORTS (interfaces) exprimés en langage métier (ex: ScoresPort.lireVictoires()).",
      "Les ADAPTERS techniques (PostgreSQL, Mémoire, API) vivent à l'extérieur et implémentent ces Ports.",
    ],
    crashLog:
      "❌ HTTP 500 ConnectionRefused: PostgreSQL importé dans le Domaine (tests impossibles sans BDD !)",
    successLog:
      "✅ PASS 5/5 tests · Domaine 100% indépendant via ScoresPort — testable en 2ms sans SQL !",
    briefing:
      "La règle métier des badges importe directement le driver PostgreSQL ! Corrige les 2 fuites d'infrastructure hors de l'hexagone.",
    takeaway:
      "Architecture Hexagonale : toutes les flèches de dépendance pointent VERS le Domaine, jamais vers la base de données.",
    video: "assets/video/hexagone.mp4",
    lines: [
      {
        num: 1,
        text: "import org.postgresql.Driver; // ← Infra SQL dans le Domaine !",
        hintIfClicked: "",
        bug: {
          issueTitle: "Violation Hexagonale : driver PostgreSQL importé dans le Domaine",
          badPatch: "import com.mysql.cj.jdbc.Driver;",
          goodPatch: "import devona.domain.port.ScoresPort;",
          fixedLine: "import devona.domain.port.ScoresPort; // ✅ Port métier pur",
          why: "Le Domaine ne doit importer que ses propres types et Ports, jamais de bibliothèque SQL.",
        },
      },
      {
        num: 2,
        text: "public class ServiceBadge {",
        hintIfClicked: "Service métier au cœur de l'hexagone.",
      },
      {
        num: 3,
        text: "  private final ScoresPort scores;",
        hintIfClicked: "Champ correctement typé sur le Port sortant.",
      },
      {
        num: 4,
        text: "  public ServiceBadge(ScoresPort scores) { this.scores = scores; }",
        hintIfClicked: "Injection propre de l'adapter derrière le Port.",
      },
      {
        num: 5,
        text: "  public boolean aObtenuBadge() {",
        hintIfClicked: "Règle métier claire.",
      },
      {
        num: 6,
        text: "    int v = PostgresSql.query(\"SELECT count FROM scores\");",
        hintIfClicked: "",
        bug: {
          issueTitle: "Requête SQL directe au lieu d'utiliser le Port sortant",
          badPatch: "int v = 3;",
          goodPatch: "int v = scores.lireVictoires();",
          fixedLine: "    int v = scores.lireVictoires(); // ✅ Appel via le Port",
          why: "Passer par scores.lireVictoires() permet de brancher Postgres en prod et un fake en mémoire dans les tests.",
        },
      },
      {
        num: 7,
        text: "    return v >= 3;",
        hintIfClicked: "Règle métier pure (>= 3 victoires) : parfaite !",
      },
      {
        num: 8,
        text: "  }",
        hintIfClicked: "Fin de méthode.",
      },
    ],
  },
  {
    id: 6,
    category: "hexagonal",
    tag: "HEXAGONALE · ADAPTER HTTP",
    title: "Adapter Entrant : sortir le métier du Controller HTTP",
    filename: "CommandeController.ts",
    conceptTitle: "Architecture Hexagonale — Adapters Entrants & Use Cases",
    courseMemo: [
      "Un Controller HTTP (Adapter entrant) ne fait que traduire la requête HTTP en appel de Cas d'Usage (Use Case).",
      "Si tu mets le calcul de remise ou la vérification de stock dans Express/HTTP, impossible de réutiliser la règle en CLI ou cron !",
      "Règle d'or : Controller fin (validation HTTP + status code), Cas d'Usage riche dans le Domaine.",
    ],
    crashLog:
      "❌ ARCH-LINT FAIL — Règle métier 'remise VIP -20%' dupliquée dans le Controller HTTP et absente du Use Case !",
    successLog:
      "✅ PASS ArchCheck · Controller HTTP fin : toute la logique vit dans PasserCommandeUseCase !",
    briefing:
      "Le Controller HTTP calcule lui-même les remises VIP et parle directement à la BDD ! Repère les 2 violations d'Adapter entrant.",
    takeaway:
      "Un Controller HTTP ne connaît ni le SQL ni les règles de calcul : il délègue tout au Port entrant (Use Case).",
    lines: [
      {
        num: 1,
        text: "export class CommandeController {",
        hintIfClicked: "Adapter entrant (côté gauche de l'hexagone).",
      },
      {
        num: 2,
        text: "  constructor(private passerCommande: PasserCommandePort) {}",
        hintIfClicked: "Parfait : le Port entrant (Use Case) est déjà injecté !",
      },
      {
        num: 3,
        text: "  async postCommande(req: HttpReq, res: HttpRes) {",
        hintIfClicked: "Point d'entrée HTTP.",
      },
      {
        num: 4,
        text: "    const total = req.body.isVip ? req.body.prix * 0.8 : req.body.prix;",
        hintIfClicked: "",
        bug: {
          issueTitle: "Règle métier (remise VIP) codée dans le Controller HTTP !",
          badPatch: "const total = req.body.prix - 10;",
          goodPatch: "const cmd = { userId: req.body.userId, prix: req.body.prix };",
          fixedLine: "    const cmd = { userId: req.body.userId, prix: req.body.prix }; // ✅ DTO propre",
          why: "La remise VIP est une règle métier qui appartient au Domaine, pas au transport HTTP.",
        },
      },
      {
        num: 5,
        text: "    await db.insert('orders', { total }); // SQL dans le Controller !",
        hintIfClicked: "",
        bug: {
          issueTitle: "Accès direct à la BDD depuis le Controller (court-circuite l'hexagone)",
          badPatch: "await db.query('COMMIT');",
          goodPatch: "const resultat = await this.passerCommande.executer(cmd);",
          fixedLine: "    const resultat = await this.passerCommande.executer(cmd); // ✅ Délégué au Use Case",
          why: "Le Controller appelle uniquement le Port entrant : le Use Case orchestre domaine et sauvegarde.",
        },
      },
      {
        num: 6,
        text: "    return res.status(201).json(resultat);",
        hintIfClicked: "Traduction propre en réponse HTTP 201 Created.",
      },
      {
        num: 7,
        text: "  }",
        hintIfClicked: "Fin de méthode.",
      },
    ],
  },
  {
    id: 7,
    category: "hexagonal",
    tag: "HEXAGONALE · MAPPING",
    title: "DTO vs Entité Domaine : ne pas exposer la BDD",
    filename: "AgentSqlAdapter.ts",
    conceptTitle: "Architecture Hexagonale — Frontière ORM / Domaine",
    courseMemo: [
      "Les tables SQL / entités ORM (ex: colonnes snake_case, password_hash) ne doivent jamais fuiter dans le Domaine.",
      "L'Adapter sortant convertit (Map) la ligne SQL en véritable objet Domaine propre et protégé.",
      "Si tu changes de base de données (SQL → Mongo), seul l'Adapter et son Mapper changent : le Domaine reste intact.",
    ],
    crashLog:
      "🚨 DATA LEAK — password_hash SQL renvoyé directement dans l'objet Domaine Agent !",
    successLog:
      "✅ PASS MappingTest · L'Adapter convertit proprement la ligne SQL en entité Domaine sans fuite !",
    briefing:
      "AgentSqlAdapter renvoie la ligne brute PostgreSQL (avec password_hash) au Domaine ! Trouve les 2 erreurs de frontière.",
    takeaway:
      "Toujours mapper les modèles techniques (Row/Entity ORM) vers des objets Domaine propres dans l'Adapter.",
    lines: [
      {
        num: 1,
        text: "export class AgentSqlAdapter implements AgentPort {",
        hintIfClicked: "Adapter sortant qui implémente le Port du Domaine.",
      },
      {
        num: 2,
        text: "  async trouverParId(id: string): Promise<Agent | null> {",
        hintIfClicked: "Signature métier propre retournant l'entité Domaine Agent.",
      },
      {
        num: 3,
        text: "    const row = await sql.oneOrNone('SELECT * FROM agents WHERE id = $1', [id]);",
        hintIfClicked: "Requête SQL paramétrée, bien confinée dans l'Adapter.",
      },
      {
        num: 4,
        text: "    if (!row) return null;",
        hintIfClicked: "Bonne garde si l'agent n'existe pas.",
      },
      {
        num: 5,
        text: "    return row as unknown as Agent; // ← Fuite colonnes SQL + password_hash !",
        hintIfClicked: "",
        bug: {
          issueTitle: "Cast brutal de la ligne SQL brute (expose password_hash et snake_case)",
          badPatch: "return { ...row };",
          goodPatch: "return new Agent(row.id, row.pseudo, row.niveau);",
          fixedLine: "    return new Agent(row.id, row.pseudo, row.niveau); // ✅ Mapping explicite",
          why: "Construire explicitement new Agent(...) garantit qu'aucune colonne technique (password_hash) ne fuit.",
        },
      },
      {
        num: 6,
        text: "  }",
        hintIfClicked: "Fin de trouverParId.",
      },
      {
        num: 7,
        text: "  async sauvegarder(agent: AgentSqlRow) { // ← Mauvais type en paramètre !",
        hintIfClicked: "",
        bug: {
          issueTitle: "Le Port sortant attend l'entité Domaine Agent, pas un type SQL",
          badPatch: "async sauvegarder(agent: any) {",
          goodPatch: "async sauvegarder(agent: Agent) {",
          fixedLine: "  async sauvegarder(agent: Agent) { // ✅ Contrat Domaine respecté",
          why: "La signature du Port parle le langage du Domaine (Agent), jamais le format interne de la BDD.",
        },
      },
      {
        num: 8,
        text: "    await sql.exec('UPDATE agents SET niveau = $1 WHERE id = $2', [agent.niveau, agent.id]);",
        hintIfClicked: "Traduction propre vers SQL à l'intérieur de l'Adapter.",
      },
      {
        num: 9,
        text: "  }",
        hintIfClicked: "Fin de classe.",
      },
    ],
  },

  // =========================================================================
  // 3. PROPRIÉTÉS ACID DES BASES DE DONNÉES (A, C, I, D) — 4 COURS COMPLETS
  // =========================================================================
  {
    id: 8,
    category: "acid",
    tag: "ACID · A (ATOMICITÉ)",
    title: "A · Atomicité : tout passe ou tout est annulé (ROLLBACK)",
    filename: "VirementService.ts",
    conceptTitle: "A — Atomicité (Tout ou Rien)",
    courseMemo: [
      "Atomicité = une transaction est indivisible : soit TOUTES les opérations réussissent, soit AUCUNE n'est appliquée.",
      "Sans BEGIN / COMMIT / ROLLBACK, un crash entre un débit et un crédit fait disparaître l'argent !",
      "Dans un bloc try/catch, toute erreur doit déclencher un ROLLBACK pour revenir exactement à l'état initial.",
    ],
    crashLog:
      "❌ CRITICAL DATA LOSS — Compte A débité de ¥500 mais Compte B jamais crédité après panne réseau !",
    successLog:
      "✅ PASS AcidTest.atomicite · Transaction BEGIN/COMMIT/ROLLBACK garantie : 0 crédit perdu !",
    briefing:
      "Un virement de Crédits ¥ entre deux joueurs perd de l'argent si le crédit échoue ! Répare les 2 failles d'Atomicité.",
    takeaway:
      "Atomicité : regroupe toujours les écritures liées dans BEGIN ... COMMIT avec un ROLLBACK systématique en cas d'erreur.",
    lines: [
      {
        num: 1,
        text: "export async function transfererCredits(db: Db, de: string, vers: string, montant: number) {",
        hintIfClicked: "Signature de virement entre deux comptes.",
      },
      {
        num: 2,
        text: "  // Pas de transaction démarrée ici !",
        hintIfClicked: "",
        bug: {
          issueTitle: "Violation Atomicité : requêtes exécutées hors transaction (auto-commit)",
          badPatch: "await db.exec('TRUNCATE comptes');",
          goodPatch: "await db.exec('BEGIN');",
          fixedLine: "  await db.exec('BEGIN'); // ✅ Début de transaction atomique",
          why: "BEGIN ouvre une transaction unique : les opérations suivantes seront validées ou annulées ensemble.",
        },
      },
      {
        num: 3,
        text: "  try {",
        hintIfClicked: "Bloc try pour sécuriser les opérations.",
      },
      {
        num: 4,
        text: "    await db.exec('UPDATE comptes SET solde = solde - $1 WHERE id = $2', [montant, de]);",
        hintIfClicked: "Débit du compte émetteur dans la transaction.",
      },
      {
        num: 5,
        text: "    await db.exec('UPDATE comptes SET solde = solde + $1 WHERE id = $2', [montant, vers]);",
        hintIfClicked: "Crédit du compte destinataire dans la même transaction.",
      },
      {
        num: 6,
        text: "    await db.exec('COMMIT');",
        hintIfClicked: "Validation atomique des 2 opérations ensemble.",
      },
      {
        num: 7,
        text: "  } catch (err) { console.log(err); throw err; } // ← Le débit reste !",
        hintIfClicked: "",
        bug: {
          issueTitle: "Aucun ROLLBACK en cas d'erreur : la transaction reste corrompue !",
          badPatch: "} catch (err) { await db.exec('COMMIT'); }",
          goodPatch: "} catch (err) { await db.exec('ROLLBACK'); throw err; }",
          fixedLine: "  } catch (err) { await db.exec('ROLLBACK'); throw err; } // ✅ Annule tout",
          why: "ROLLBACK annule le débit si le crédit échoue : l'état de la base reste 100% intègre.",
        },
      },
      {
        num: 8,
        text: "}",
        hintIfClicked: "Fin de fonction.",
      },
    ],
  },
  {
    id: 9,
    category: "acid",
    tag: "ACID · C (COHÉRENCE)",
    title: "C · Cohérence : interdire les stocks négatifs et orphelins",
    filename: "schema_boutique.sql",
    conceptTitle: "C — Cohérence (Invariants & Contraintes)",
    courseMemo: [
      "Cohérence = la base passe toujours d'un état valide à un autre état valide respectant toutes les règles métier.",
      "Les contraintes SQL (CHECK, FOREIGN KEY, NOT NULL, UNIQUE) protègent les données même si un bug applicatif survient.",
      "Si une transaction viole une contrainte (ex: stock = -3), le SGBD rejette la transaction automatiquement.",
    ],
    crashLog:
      "❌ DATA CORRUPTION — Stock à -4 sérums et commandes liées à un hero_id inexistant !",
    successLog:
      "✅ PASS SchemaCheck · Contraintes CHECK & FOREIGN KEY actives — données toujours cohérentes !",
    briefing:
      "Le schéma SQL de la Boutique laisse passer des stocks négatifs et des achats sur des héros inexistants ! Ajoute les 2 garanties de Cohérence.",
    takeaway:
      "Cohérence : encode tes invariants critiques directement dans la BDD (CHECK, FOREIGN KEY) pour empêcher toute corruption.",
    lines: [
      {
        num: 1,
        text: "CREATE TABLE produits (",
        hintIfClicked: "Création de la table produits.",
      },
      {
        num: 2,
        text: "  id SERIAL PRIMARY KEY,",
        hintIfClicked: "Clé primaire unique : OK.",
      },
      {
        num: 3,
        text: "  nom TEXT NOT NULL UNIQUE,",
        hintIfClicked: "Nom obligatoire et unique : bonne contrainte.",
      },
      {
        num: 4,
        text: "  stock INT -- ← Accepte NULL et -99 !",
        hintIfClicked: "",
        bug: {
          issueTitle: "Violation Cohérence : aucune contrainte n'interdit un stock négatif ou NULL",
          badPatch: "stock TEXT,",
          goodPatch: "stock INT NOT NULL CHECK (stock >= 0)",
          fixedLine: "  stock INT NOT NULL CHECK (stock >= 0) -- ✅ Invariant garanti",
          why: "CHECK (stock >= 0) force PostgreSQL/SQL à refuser toute écriture qui ferait passer le stock sous 0.",
        },
      },
      {
        num: 5,
        text: ");",
        hintIfClicked: "Fin de la table produits.",
      },
      {
        num: 6,
        text: "CREATE TABLE achats (",
        hintIfClicked: "Création de la table achats.",
      },
      {
        num: 7,
        text: "  id SERIAL PRIMARY KEY,",
        hintIfClicked: "Clé primaire OK.",
      },
      {
        num: 8,
        text: "  produit_id INT -- ← Aucun lien vérifié avec produits !",
        hintIfClicked: "",
        bug: {
          issueTitle: "Violation d'intégrité référentielle : achats orphelins possibles",
          badPatch: "produit_id INT DEFAULT 0",
          goodPatch: "produit_id INT NOT NULL REFERENCES produits(id)",
          fixedLine: "  produit_id INT NOT NULL REFERENCES produits(id) -- ✅ Clé étrangère",
          why: "REFERENCES (FOREIGN KEY) garantit qu'un achat pointe toujours vers un produit réellement existant.",
        },
      },
      {
        num: 9,
        text: ");",
        hintIfClicked: "Fin du schéma.",
      },
    ],
  },
  {
    id: 10,
    category: "acid",
    tag: "ACID · I (ISOLATION)",
    title: "I · Isolation : stopper la double vente simultanée",
    filename: "AchatStockService.ts",
    conceptTitle: "I — Isolation (Transactions Concurrentes)",
    courseMemo: [
      "Isolation = deux transactions qui s'exécutent en même temps ne doivent pas se corrompre mutuellement.",
      "Classique piège 'Lost Update' : 2 joueurs lisent stock=1 en parallèle et achètent tous les deux le dernier objet !",
      "Solution : verrouiller la ligne avec SELECT ... FOR UPDATE ou faire un UPDATE atomique avec WHERE stock >= 1.",
    ],
    crashLog:
      "❌ RACE CONDITION — 2 joueurs ont acheté le dernier Katana Plasma en même temps (stock passé à -1) !",
    successLog:
      "✅ PASS ConcurrencyTest (50 threads) · Isolation verrouillée : 1 seul acheteur servi, stock = 0 !",
    briefing:
      "Sous forte charge, deux requêtes simultanées lisent stock = 1 avant qu'aucune ne décrémente ! Répare les 2 failles d'Isolation.",
    takeaway:
      "Isolation : ne te fie jamais à un SELECT suivi d'un UPDATE sans verrou (FOR UPDATE) ou condition atomique en base.",
    lines: [
      {
        num: 1,
        text: "export async function acheterDernierItem(db: Db, itemId: number) {",
        hintIfClicked: "Achat d'un objet en stock limité.",
      },
      {
        num: 2,
        text: "  await db.exec('BEGIN');",
        hintIfClicked: "La transaction est bien ouverte.",
      },
      {
        num: 3,
        text: "  const row = await db.one('SELECT stock FROM produits WHERE id = $1', [itemId]);",
        hintIfClicked: "",
        bug: {
          issueTitle: "Lecture non verrouillée : 2 transactions lisent stock=1 en même temps !",
          badPatch: "const row = await db.one('SELECT * FROM produits LIMIT 1');",
          goodPatch: "const row = await db.one('SELECT stock FROM produits WHERE id = $1 FOR UPDATE', [itemId]);",
          fixedLine: "  const row = await db.one('SELECT stock FROM produits WHERE id = $1 FOR UPDATE', [itemId]); // ✅ Verrou ligne",
          why: "FOR UPDATE verrouille la ligne jusqu'au COMMIT : la 2e transaction attend et lit le stock à jour (0).",
        },
      },
      {
        num: 4,
        text: "  if (row.stock < 1) { await db.exec('ROLLBACK'); return false; }",
        hintIfClicked: "Bonne sortie propre avec ROLLBACK si stock épuisé.",
      },
      {
        num: 5,
        text: "  await db.exec('UPDATE produits SET stock = $1 WHERE id = $2', [row.stock - 1, itemId]);",
        hintIfClicked: "",
        bug: {
          issueTitle: "Écriture basée sur une valeur lue en mémoire (risque de Lost Update)",
          badPatch: "await db.exec('UPDATE produits SET stock = 0');",
          goodPatch: "await db.exec('UPDATE produits SET stock = stock - 1 WHERE id = $1 AND stock >= 1', [itemId]);",
          fixedLine: "  await db.exec('UPDATE produits SET stock = stock - 1 WHERE id = $1 AND stock >= 1', [itemId]); // ✅ Atomique",
          why: "Décrémenter directement côté SQL (stock = stock - 1 AND stock >= 1) renforce encore l'isolation.",
        },
      },
      {
        num: 6,
        text: "  await db.exec('COMMIT'); return true;",
        hintIfClicked: "Validation et libération du verrou FOR UPDATE.",
      },
      {
        num: 7,
        text: "}",
        hintIfClicked: "Fin de fonction.",
      },
    ],
  },
  {
    id: 11,
    category: "acid",
    tag: "ACID · D (DURABILITÉ)",
    title: "D · Durabilité : ne jamais confirmer avant le COMMIT disque",
    filename: "CommandePersistence.ts",
    conceptTitle: "D — Durabilité (Survivre aux Pannes)",
    courseMemo: [
      "Durabilité = une fois qu'une transaction est validée (COMMIT), ses données survivent même à une coupure de courant.",
      "Les BDD utilisent le WAL (Write-Ahead Log) sur disque pour rejouer les commits validés après un crash.",
      "Piège classique : répondre '200 OK' au client AVANT la fin du COMMIT ou ne sauvegarder qu'en mémoire RAM !",
    ],
    crashLog:
      "❌ CRASH RECOVERY FAIL — 12 commandes confirmées 'OK' aux joueurs ont disparu après redémarrage serveur !",
    successLog:
      "✅ PASS CrashTest · Durabilité garantie : chaque commande confirmée est bien écrite et COMMIT sur disque !",
    briefing:
      "Le serveur répond 'Confirmé' avant d'attendre le COMMIT disque et stocke les reçus en RAM ! Corrige les 2 erreurs de Durabilité.",
    takeaway:
      "Durabilité : attends TOUJOURS le await COMMIT sur stockage persistant (WAL/disque) avant de confirmer un succès à l'utilisateur.",
    lines: [
      {
        num: 1,
        text: "const cacheRam = new Map<string, number>();",
        hintIfClicked: "Un cache RAM disparaît totalement au moindre redémarrage !",
      },
      {
        num: 2,
        text: "export async function validerAchat(db: Db, id: string, prix: number) {",
        hintIfClicked: "Signature async OK.",
      },
      {
        num: 3,
        text: "  cacheRam.set(id, prix); // ← Stocké uniquement en RAM volatile !",
        hintIfClicked: "",
        bug: {
          issueTitle: "Violation Durabilité : sauvegarde uniquement en RAM (perdue au redémarrage)",
          badPatch: "window.sessionStorage.setItem(id, String(prix));",
          goodPatch: "await db.exec('BEGIN'); await db.exec('INSERT INTO achats VALUES ($1, $2)', [id, prix]);",
          fixedLine: "  await db.exec('BEGIN'); await db.exec('INSERT INTO achats VALUES ($1, $2)', [id, prix]); // ✅ Persistant",
          why: "Les transactions critiques doivent être écrites sur la base de données persistante, jamais seulement en RAM.",
        },
      },
      {
        num: 4,
        text: "  db.exec('COMMIT'); // ← Sans await ! Répond avant écriture disque !",
        hintIfClicked: "",
        bug: {
          issueTitle: "COMMIT non attendu (fire-and-forget) : succès renvoyé avant persistance !",
          badPatch: "setTimeout(() => db.exec('COMMIT'), 500);",
          goodPatch: "await db.exec('COMMIT');",
          fixedLine: "  await db.exec('COMMIT'); // ✅ Confirmé sur disque (WAL)",
          why: "Sans await, si le serveur coupe 5ms plus tard, le client croit avoir payé alors que le COMMIT n'a jamais atteint le disque.",
        },
      },
      {
        num: 5,
        text: "  return { status: 'CONFIRME', id };",
        hintIfClicked: "Sûr une fois que le COMMIT est bien attendu !",
      },
      {
        num: 6,
        text: "}",
        hintIfClicked: "Fin de fonction.",
      },
    ],
  },

  // =========================================================================
  // 4. CLEAN CODE — 4 COURS COMPLETS
  // =========================================================================
  {
    id: 12,
    category: "clean",
    tag: "CLEAN CODE · NOMMAGE",
    title: "Nommage Explicite & Chasse aux Magic Numbers",
    filename: "TarifBoutique.ts",
    conceptTitle: "Clean Code — Révéler l'Intention",
    courseMemo: [
      "Un bon code se lit comme du français : le nom d'une variable doit expliquer POURQUOI elle existe.",
      "Bannis les noms cryptiques (d, x, f2) et les 'Magic Numbers' (0.85, 86400) sans explication.",
      "Remplace les chiffres bruts par des constantes nommées (ex: REMISE_MEMBRE = 0.15).",
    ],
    crashLog:
      "⚠️ CODE REVIEW BLOCKED — Personne ne comprend ce que font 'p * 0.85' et 't > 86400' !",
    successLog:
      "✅ PASS CleanCodeCheck · Constantes nommées & noms explicites — lisible en 2 secondes !",
    briefing:
      "Un dev pressé a laissé des noms d'une lettre et des nombres magiques mystérieux. Rends ces 2 lignes limpides !",
    takeaway:
      "Clean Code : on lit du code 10x plus souvent qu'on ne l'écrit. Nommer clairement élimine 80% des bugs d'incompréhension.",
    lines: [
      {
        num: 1,
        text: "const TAUX_REMISE_ETUDIANT = 0.15;",
        hintIfClicked: "Constante métier parfaitement nommée !",
      },
      {
        num: 2,
        text: "const SECONDES_PAR_JOUR = 86400;",
        hintIfClicked: "Beaucoup plus parlant que 86400 !",
      },
      {
        num: 3,
        text: "export function calc(p: number, flag: boolean, d: number) {",
        hintIfClicked: "",
        bug: {
          issueTitle: "Noms cryptiques (calc, p, flag, d) qui cachent l'intention métier",
          badPatch: "export function f1(a: number, b: boolean, c: number) {",
          goodPatch: "export function calculerPrixFinal(prixBase: number, estEtudiant: boolean, dureeSec: number) {",
          fixedLine: "export function calculerPrixFinal(prixBase: number, estEtudiant: boolean, dureeSec: number) { // ✅ Clair",
          why: "Un lecteur comprend immédiatement les paramètres sans jamais devoir fouiller ailleurs dans le projet.",
        },
      },
      {
        num: 4,
        text: "  if (dureeSec > 86400) return prixBase; // ← Magic number !",
        hintIfClicked: "",
        bug: {
          issueTitle: "Nombre magique 86400 au lieu de la constante SECONDES_PAR_JOUR",
          badPatch: "if (dureeSec > 24 * 60 * 60 * 1) return prixBase;",
          goodPatch: "if (dureeSec > SECONDES_PAR_JOUR) return prixBase;",
          fixedLine: "  if (dureeSec > SECONDES_PAR_JOUR) return prixBase; // ✅ Zéro magic number",
          why: "Utiliser la constante SECONDES_PAR_JOUR rend la règle ('offre valable 24h') immédiatement évidente.",
        },
      },
      {
        num: 5,
        text: "  return estEtudiant ? Math.round(prixBase * (1 - TAUX_REMISE_ETUDIANT)) : prixBase;",
        hintIfClicked: "Calcul limpide grâce à la constante !",
      },
      {
        num: 6,
        text: "}",
        hintIfClicked: "Fin de fonction.",
      },
    ],
  },
  {
    id: 13,
    category: "clean",
    tag: "CLEAN CODE · GARDE-CLAUSES",
    title: "Early Return : aplatir la Pyramide de la Mort",
    filename: "AccesDonjon.ts",
    conceptTitle: "Clean Code — Garde-Clauses & Lisibilité",
    courseMemo: [
      "Des if imbriqués sur 4 niveaux ('Pyramide de la mort') fatiguent le cerveau et cachent des bugs.",
      "Utilise des garde-clauses (Early Return) : traite et renvoie vite les cas d'erreur en haut de la fonction.",
      "Extrait les conditions composées en variables booléennes parlantes (ex: const estPretPourBoss = ...).",
    ],
    crashLog:
      "⚠️ COMPLEXITY ALERT — Profondeur d'imbrication 4/3 et condition illisible dans peutEntrerDonjon() !",
    successLog:
      "✅ PASS CleanCodeCheck · Garde-clauses plates + intention cristalline !",
    briefing:
      "peutEntrerDonjon() empile des if/else illisibles et une condition obscure. Applique les 2 réflexes Clean Code !",
    takeaway:
      "Early Return : valide les refus tôt, puis garde le chemin principal (Happy Path) plat et sans indentation inutile.",
    lines: [
      {
        num: 1,
        text: "export function peutEntrerDonjon(hero: Hero | null, niveauMin: number): boolean {",
        hintIfClicked: "Signature claire.",
      },
      {
        num: 2,
        text: "  if (hero != null) { if (hero.pv > 0) { // ← Pyramide imbriquée !",
        hintIfClicked: "",
        bug: {
          issueTitle: "Double if imbriqué inutile (Pyramide de la mort)",
          badPatch: "if (hero != null) { if (hero.pv > 0) { if (true) {",
          goodPatch: "if (!hero || hero.pv <= 0) return false;",
          fixedLine: "  if (!hero || hero.pv <= 0) return false; // ✅ Garde-clause (Early Return)",
          why: "Rejeter les cas invalides dès le début garde le reste de la fonction plat et facile à lire.",
        },
      },
      {
        num: 3,
        text: "  if ((hero.niv >= niveauMin && hero.arme != null) || hero.estAdmin) {",
        hintIfClicked: "",
        bug: {
          issueTitle: "Condition booléenne complexe non expliquée",
          badPatch: "if (hero.niv > 0 || !hero.arme) {",
          goodPatch: "const aEquipementValide = hero.niv >= niveauMin && hero.arme !== null;\n  return aEquipementValide || hero.estAdmin;",
          fixedLine: "  const aEquipementValide = hero.niv >= niveauMin && hero.arme !== null; return aEquipementValide || hero.estAdmin; // ✅ Explicite",
          why: "Nommer le prédicat 'aEquipementValide' documente la règle métier sans même avoir besoin de commentaire !",
        },
      },
      {
        num: 4,
        text: "}",
        hintIfClicked: "Fin de fonction.",
      },
    ],
  },
  {
    id: 14,
    category: "clean",
    tag: "CLEAN CODE · IMMUTABILITÉ",
    title: "Zéro Effet de Bord : ne pas muter les paramètres",
    filename: "PanierService.ts",
    conceptTitle: "Clean Code — Fonctions Pures & CQS",
    courseMemo: [
      "Principe CQS : une fonction qui répond à une question (calculerTotal) ne doit JAMAIS modifier l'état !",
      "Muter un tableau ou un objet passé en paramètre crée des bugs fantômes ailleurs dans l'application.",
      "Retourne toujours un nouvel objet/tableau ({ ...obj }, [...arr]) pour garder un code prévisible.",
    ],
    crashLog:
      "❌ FAIL PanierTest — Appeler appliquerRemise(panier) 2 fois corrompt le panier d'origine !",
    successLog:
      "✅ PASS PureTest · Aucune mutation cachée : fonctions 100% pures et prévisibles !",
    briefing:
      "PanierService modifie directement le panier d'entrée et le trie sur place ! Élimine les 2 effets de bord cachés.",
    takeaway:
      "Clean Code : privilégie l'immutabilité ([...items].sort, { ...panier }) — les fonctions pures sont triviales à tester et déboguer.",
    lines: [
      {
        num: 1,
        text: "export function appliquerRemise(panier: { total: number }, taux: number) {",
        hintIfClicked: "Signature propre.",
      },
      {
        num: 2,
        text: "  panier.total = Math.round(panier.total * (1 - taux)); return panier;",
        hintIfClicked: "",
        bug: {
          issueTitle: "Effet de bord caché : l'objet panier d'origine est écrasé !",
          badPatch: "panier.total = 0; return panier;",
          goodPatch: "return { ...panier, total: Math.round(panier.total * (1 - taux)) };",
          fixedLine: "  return { ...panier, total: Math.round(panier.total * (1 - taux)) }; // ✅ Immuable",
          why: "Créer une copie avec { ...panier } protège l'appelant contre toute modification inattendue.",
        },
      },
      {
        num: 3,
        text: "}",
        hintIfClicked: "Fin de appliquerRemise.",
      },
      {
        num: 4,
        text: "export function trierScoresDesc(scores: number[]): number[] {",
        hintIfClicked: "Signature claire.",
      },
      {
        num: 5,
        text: "  return scores.sort((a, b) => b - a); // ← .sort() mute le tableau d'entrée !",
        hintIfClicked: "",
        bug: {
          issueTitle: "Array.prototype.sort() modifie le tableau original sur place !",
          badPatch: "return scores.reverse();",
          goodPatch: "return [...scores].sort((a, b) => b - a);",
          fixedLine: "  return [...scores].sort((a, b) => b - a); // ✅ Copie avant tri",
          why: "En JS/TS, .sort() et .reverse() mutent le tableau : [...scores].sort(...) (ou toSorted) garde l'original intact.",
        },
      },
      {
        num: 6,
        text: "}",
        hintIfClicked: "Fin du fichier.",
      },
    ],
  },
  {
    id: 15,
    category: "clean",
    tag: "CLEAN CODE · ERREURS",
    title: "Fail-Fast : ne jamais avaler une erreur en silence",
    filename: "BossLoader.ts",
    conceptTitle: "Clean Code — Gestion d'Erreurs Explicite",
    courseMemo: [
      "Un bloc 'catch (e) {}' vide cache les pannes et transforme un bug de 2 minutes en enquête de 3 heures.",
      "Évite de renvoyer null silencieusement sur une entrée invalide : lève une erreur explicite (Fail-Fast).",
      "Logue toujours le contexte utile (id, opération) quand tu interceptes une exception.",
    ],
    crashLog:
      "❌ SILENT BUG — Le Donjon reste figé sur écran noir : erreur avalée dans un catch vide + retour null !",
    successLog:
      "✅ PASS ErrorHandlingTest · Erreurs explicites & Fail-Fast : diagnostic instantané !",
    briefing:
      "BossLoader avale les exceptions en silence et renvoie null si l'ID est inconnu. Corrige ces 2 anti-patterns Clean Code !",
    takeaway:
      "Clean Code : Fail-Fast ! Une erreur claire au bon endroit vaut toujours mieux qu'un null silencieux ou un catch vide.",
    lines: [
      {
        num: 1,
        text: "export async function chargerBoss(bossId: string): Promise<Boss> {",
        hintIfClicked: "Signature typée Promise<Boss> (non-null).",
      },
      {
        num: 2,
        text: "  if (!bossId) return null as any; // ← Masque l'erreur !",
        hintIfClicked: "",
        bug: {
          issueTitle: "Retour null forcé au lieu d'échouer clairement (Fail-Fast)",
          badPatch: "if (!bossId) return {} as Boss;",
          goodPatch: "if (!bossId) throw new Error('bossId obligatoire');",
          fixedLine: "  if (!bossId) throw new Error('bossId obligatoire'); // ✅ Fail-Fast",
          why: "Lever une erreur explicite empêche un objet invalide de faire planter l'arène 3D plus loin.",
        },
      },
      {
        num: 3,
        text: "  try {",
        hintIfClicked: "Début du try.",
      },
      {
        num: 4,
        text: "    return await api.fetchBoss(bossId);",
        hintIfClicked: "Appel async propre.",
      },
      {
        num: 5,
        text: "  } catch (err) {} // ← Exception avalée en silence !",
        hintIfClicked: "",
        bug: {
          issueTitle: "Anti-pattern Clean Code : bloc catch totalement vide",
          badPatch: "} catch (err) { return null as any; }",
          goodPatch: "} catch (err) { throw new Error(`Échec chargement boss ${bossId}`, { cause: err }); }",
          fixedLine: "  } catch (err) { throw new Error(`Échec chargement boss ${bossId}`, { cause: err }); } // ✅ Contexte conservé",
          why: "Ne jamais avaler une erreur : enrichis-la avec le contexte métier (bossId) et conserve { cause: err }.",
        },
      },
      {
        num: 6,
        text: "}",
        hintIfClicked: "Fin de fonction.",
      },
    ],
  },
];
