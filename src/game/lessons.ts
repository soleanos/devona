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
  tag: string;
  title: string;
  filename: string;
  crashLog: string;
  successLog: string;
  briefing: string;
  takeaway: string;
  video?: string;
  lines: CodeLine[];
}

export const CODE_REVIEW_MISSIONS: CodeReviewMission[] = [
  {
    id: 0,
    tag: "PATTERN STRATEGY",
    title: "PR #101 · Arme Impulsion ignorée en combat",
    filename: "CombatService.java",
    crashLog:
      "❌ FAIL CombatTest.frapperAvecImpulsion — Expected: 55, Actual: 10 (arme codée en dur !)",
    successLog:
      "✅ PASS 4/4 tests · Pattern Strategy actif — toutes les armes fonctionnent !",
    briefing:
      "Le combat de l'Académie crashe quand un joueur équipe une nouvelle arme. Trouve les 2 lignes couplées en dur et patche-les en Strategy.",
    takeaway:
      "Dépendre de l'interface Arme + déléguer via arme.frapper() élimine les if/else rigides.",
    video: "assets/video/strategy.mp4",
    lines: [
      {
        num: 1,
        text: "public class CombatService {",
        hintIfClicked: "Déclaration de classe normale.",
      },
      {
        num: 2,
        text: "  private Epee armeEquipee; // ← Suspect ?",
        hintIfClicked: "",
        bug: {
          issueTitle: "Couplage fort à la classe concrète Epee",
          badPatch: "private Object armeEquipee;",
          goodPatch: "private Arme armeEquipee;",
          fixedLine: "  private Arme armeEquipee; // ✅ Interface Strategy",
          why: "En typant sur l'interface Arme, le héros peut équiper Épée, Arc ou Impulsion sans modifier CombatService.",
        },
      },
      {
        num: 3,
        text: "  public void equiper(Arme a) {",
        hintIfClicked: "La signature accepte déjà l'interface Arme, c'est bien !",
      },
      {
        num: 4,
        text: "    this.armeEquipee = a;",
        hintIfClicked: "L'affectation sera valide dès que le champ ligne 2 est typé Arme.",
      },
      {
        num: 5,
        text: "  }",
        hintIfClicked: "Simple accolade fermante.",
      },
      {
        num: 6,
        text: "  public int attaquer() {",
        hintIfClicked: "Signature de méthode correcte.",
      },
      {
        num: 7,
        text: "    if (armeEquipee == null) return 0;",
        hintIfClicked: "Bonne garde contre NullPointerException !",
      },
      {
        num: 8,
        text: "    return new Epee().frapper(); // toujours 10 dégâts !",
        hintIfClicked: "",
        bug: {
          issueTitle: "Instanciation en dur au lieu de déléguer",
          badPatch: "return 55;",
          goodPatch: "return armeEquipee.frapper();",
          fixedLine: "    return armeEquipee.frapper(); // ✅ Délégation polymorphe",
          why: "new Epee() ignorait l'arme choisie par le joueur ! On délègue directement à armeEquipee.frapper().",
        },
      },
      {
        num: 9,
        text: "  }",
        hintIfClicked: "Accolade fermante.",
      },
      {
        num: 10,
        text: "}",
        hintIfClicked: "Fin du fichier.",
      },
    ],
  },
  {
    id: 1,
    tag: "HEXAGONALE",
    title: "PR #104 · Panne SQL fait planter le Domaine",
    filename: "ServiceBadge.java",
    crashLog:
      "❌ HTTP 500 ConnectionRefused: PostgreSQL unreachable inside Domain (impossible à tester hors-ligne !)",
    successLog:
      "✅ PASS 5/5 tests · Domaine découplé via ScoresPort — fonctionne même sans SQL !",
    briefing:
      "La base SQL de l'Académie est coupée, mais la règle métier des badges ne devrait jamais importer PostgreSQL. Repère les 2 violations hexagonales !",
    takeaway:
      "Le cœur métier ne dépend que de ses Ports (interfaces). Les adaptateurs SQL/Mémoire restent à l'extérieur.",
    video: "assets/video/hexagone.mp4",
    lines: [
      {
        num: 1,
        text: "import org.postgresql.Driver; // dans le domaine !",
        hintIfClicked: "",
        bug: {
          issueTitle: "Fuite d'infrastructure SQL dans le Domaine pur",
          badPatch: "import com.mysql.cj.jdbc.Driver;",
          goodPatch: "import devona.domain.port.ScoresPort;",
          fixedLine: "import devona.domain.port.ScoresPort; // ✅ Port sortant",
          why: "Le Domaine ne doit jamais importer un pilote de base de données : il ne connaît que son Port.",
        },
      },
      {
        num: 2,
        text: "public class ServiceBadge {",
        hintIfClicked: "Déclaration de classe propre.",
      },
      {
        num: 3,
        text: "  private final ScoresPort scores;",
        hintIfClicked: "Parfait ! Le champ utilise bien le Port sortant.",
      },
      {
        num: 4,
        text: "  public ServiceBadge(ScoresPort scores) {",
        hintIfClicked: "Injection par constructeur propre !",
      },
      {
        num: 5,
        text: "    this.scores = scores;",
        hintIfClicked: "Affectation propre.",
      },
      {
        num: 6,
        text: "  }",
        hintIfClicked: "Accolade fermante.",
      },
      {
        num: 7,
        text: "  public boolean aObtenuBadge() {",
        hintIfClicked: "Règle métier claire.",
      },
      {
        num: 8,
        text: "    int v = PostgresSql.query(\"SELECT count FROM scores\");",
        hintIfClicked: "",
        bug: {
          issueTitle: "Requête SQL directe au lieu d'appeler le Port",
          badPatch: "int v = 3;",
          goodPatch: "int v = scores.lireVictoires();",
          fixedLine: "    int v = scores.lireVictoires(); // ✅ Appel via le Port",
          why: "En appelant scores.lireVictoires(), on peut brancher un adaptateur Mémoire ou Fichier quand SQL tombe.",
        },
      },
      {
        num: 9,
        text: "    return v >= 3;",
        hintIfClicked: "La règle métier pure (>= 3 victoires) est juste !",
      },
      {
        num: 10,
        text: "  }",
        hintIfClicked: "Accolade fermante.",
      },
    ],
  },
  {
    id: 2,
    tag: "SOLID · SÉCURITÉ",
    title: "PR #109 · Fuite de token & couplage SMTP",
    filename: "AlerteService.java",
    crashLog:
      "🚨 SECURITY ALERT: API secret leaked in stdout + AlerteTest impossible à mocker (SMTP hardcodé)",
    successLog:
      "✅ PASS 6/6 tests · Secrets protégés & CanalEnvoi injecté (SOLID - DIP) !",
    briefing:
      "Une PR urgente bloque la mise en prod : elle logue un secret en clair et instancie SmtpClient en dur. Trouve les 2 lignes critiques !",
    takeaway:
      "Ne jamais logger de secrets, et toujours injecter les dépendances externes (Dependency Inversion).",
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
          issueTitle: "Violation DIP : SmtpClient instancié en dur",
          badPatch: "private final SmtpClient canal = null;",
          goodPatch: "private final CanalEnvoi canal; // injecté via constructeur",
          fixedLine: "  private final CanalEnvoi canal; // ✅ Injecté (DIP)",
          why: "Instancier new SmtpClient() empêche de tester sans envoyer de vrais emails ! On injecte l'interface.",
        },
      },
      {
        num: 3,
        text: "  public AlerteService(CanalEnvoi canal) { this.canal = canal; }",
        hintIfClicked: "Le constructeur est déjà prêt pour l'injection !",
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
          issueTitle: "Faille de sécurité : token secret écrit dans les logs",
          badPatch: "System.out.println(apiToken);",
          goodPatch: "logger.info(\"Envoi alerte sécurisée (token masqué)\");",
          fixedLine: "    logger.info(\"Envoi alerte sécurisée (token masqué)\"); // ✅ Safe",
          why: "Logger un token ou mot de passe expose immédiatement les accès en production !",
        },
      },
      {
        num: 6,
        text: "    if (msg == null || msg.isBlank()) return;",
        hintIfClicked: "Bonne validation d'entrée.",
      },
      {
        num: 7,
        text: "    canal.envoyer(msg);",
        hintIfClicked: "Délégation propre vers l'interface CanalEnvoi.",
      },
      {
        num: 8,
        text: "  }",
        hintIfClicked: "Fin de méthode.",
      },
    ],
  },
  {
    id: 3,
    tag: "BUG MÉTIER · TDD",
    title: "PR #114 · Coups critiques à 0 dégâts !",
    filename: "DegatsCalculator.java",
    crashLog:
      "❌ FAIL CritTest.calculerCritique — Expected: 75, Actual: 0 (division entière & condition inversée)",
    successLog:
      "✅ PASS 5/5 tests · Calcul des critiques exact (75 dégâts) !",
    briefing:
      "Les joueurs se plaignent que leurs coups critiques infligent 0 dégâts ! Repère les 2 bugs vicieux dans ce calculateur.",
    takeaway:
      "Attention à la division entière en Java (3 / 2 == 1, 1 / 2 == 0) et aux bornes strictes (> vs >=).",
    lines: [
      {
        num: 1,
        text: "public class DegatsCalculator {",
        hintIfClicked: "Classe normale.",
      },
      {
        num: 2,
        text: "  public int calculer(int baseAtk, boolean faiblesse) {",
        hintIfClicked: "Signature propre.",
      },
      {
        num: 3,
        text: "    if (baseAtk <= 0) return 0;",
        hintIfClicked: "Bonne protection contre les valeurs négatives.",
      },
      {
        num: 4,
        text: "    if (!faiblesse) return baseAtk;",
        hintIfClicked: "Si pas de faiblesse, dégâts normaux : OK.",
      },
      {
        num: 5,
        text: "    int bonus = (1 / 2) * baseAtk; // +50% attendu",
        hintIfClicked: "",
        bug: {
          issueTitle: "Piège Java : division entière (1 / 2) vaut 0 !",
          badPatch: "int bonus = (baseAtk / 0);",
          goodPatch: "int bonus = (int) Math.round(baseAtk * 0.5);",
          fixedLine: "    int bonus = (int) Math.round(baseAtk * 0.5); // ✅ +50%",
          why: "En Java, 1 / 2 entre deux int est tronqué à 0 ! Utiliser 0.5 (double) évite le zéro silencieux.",
        },
      },
      {
        num: 6,
        text: "    int total = baseAtk + bonus;",
        hintIfClicked: "L'addition est correcte une fois le bonus réparé.",
      },
      {
        num: 7,
        text: "    if (total > 999) total = 0; // plafond max 999",
        hintIfClicked: "",
        bug: {
          issueTitle: "Le plafond remet les dégâts à 0 au lieu de 999 !",
          badPatch: "if (total > 999) total = -999;",
          goodPatch: "if (total > 999) total = 999;",
          fixedLine: "    if (total > 999) total = 999; // ✅ Cap correct",
          why: "Clamper une valeur max doit la fixer au plafond (999), pas la réinitialiser à 0 !",
        },
      },
      {
        num: 8,
        text: "    return total;",
        hintIfClicked: "Retour propre.",
      },
      {
        num: 9,
        text: "  }",
        hintIfClicked: "Fin de méthode.",
      },
    ],
  },
  {
    id: 4,
    tag: "FACTORY · NULL SAFETY",
    title: "PR #121 · Crash NullPointerException dans le Donjon",
    filename: "BossFactory.java",
    crashLog:
      "❌ NullPointerException at Donjon.start: boss is null for key 'NEANT'",
    successLog:
      "✅ PASS 4/4 tests · Factory sûre et comparaison de String corrigée !",
    briefing:
      "Le Donjon 2 crashe au chargement du Boss ! Deux bugs classiques Java se cachent dans cette Factory.",
    takeaway:
      "En Java, toujours comparer les Strings avec .equals() (jamais ==) et lever une exception claire au lieu de retourner null.",
    lines: [
      {
        num: 1,
        text: "public class BossFactory {",
        hintIfClicked: "Classe OK.",
      },
      {
        num: 2,
        text: "  public static Boss creer(String nom) {",
        hintIfClicked: "Signature Factory OK.",
      },
      {
        num: 3,
        text: "    if (nom == \"HYDRE\") return new HydreBoss(240);",
        hintIfClicked: "",
        bug: {
          issueTitle: "Comparaison de String par référence (==) au lieu de .equals()",
          badPatch: "if (nom != \"HYDRE\") return new HydreBoss(240);",
          goodPatch: "if (\"HYDRE\".equals(nom)) return new HydreBoss(240);",
          fixedLine: "    if (\"HYDRE\".equals(nom)) return new HydreBoss(240); // ✅ Null-safe",
          why: "== compare les adresses mémoire en Java ! \"HYDRE\".equals(nom) compare le texte ET évite un NPE si nom est null.",
        },
      },
      {
        num: 4,
        text: "    if (\"NEANT\".equals(nom)) return new NeantBoss(320);",
        hintIfClicked: "Celle-ci est bien écrite avec .equals() !",
      },
      {
        num: 5,
        text: "    return null; // silencieux si nom inconnu",
        hintIfClicked: "",
        bug: {
          issueTitle: "Retourner null propage des NullPointerException ailleurs",
          badPatch: "return new HydreBoss(-1);",
          goodPatch: "throw new IllegalArgumentException(\"Boss inconnu: \" + nom);",
          fixedLine: "    throw new IllegalArgumentException(\"Boss inconnu: \" + nom); // ✅ Fail-fast",
          why: "Fail-fast : une Factory doit signaler explicitement une entrée invalide plutôt que renvoyer null en silence.",
        },
      },
      {
        num: 6,
        text: "  }",
        hintIfClicked: "Fin de méthode.",
      },
    ],
  },
  {
    id: 5,
    tag: "OBSERVER · CONCURRENCE",
    title: "PR #128 · Crash ConcurrentModificationException",
    filename: "EventBus.java",
    crashLog:
      "❌ ConcurrentModificationException at EventBus.publier() + fuite mémoire sur les anciens abonnés",
    successLog:
      "✅ PASS 5/5 tests · EventBus thread-safe et propre !",
    briefing:
      "Quand un abonné se désinscrit pendant un événement de victoire, tout le bus crashe. Trouve les 2 bugs !",
    takeaway:
      "Toujours copier la liste (ou utiliser CopyOnWriteArrayList) avant de notifier, et prévoir la désinscription.",
    lines: [
      {
        num: 1,
        text: "public class EventBus {",
        hintIfClicked: "Classe OK.",
      },
      {
        num: 2,
        text: "  private final List<Listener> abonnes = new ArrayList<>();",
        hintIfClicked: "ArrayList est ok si on itère sur une copie lors de la publication.",
      },
      {
        num: 3,
        text: "  public void abonner(Listener l) { abonnes.add(l); }",
        hintIfClicked: "Inscription simple et correcte.",
      },
      {
        num: 4,
        text: "  public void desabonner(Listener l) { /* TODO */ }",
        hintIfClicked: "",
        bug: {
          issueTitle: "Désinscription vide → fuite mémoire d'abonnés morts",
          badPatch: "abonnes.clear();",
          goodPatch: "abonnes.remove(l);",
          fixedLine: "  public void desabonner(Listener l) { abonnes.remove(l); } // ✅ Clean",
          why: "Sans abonnes.remove(l), les écrans fermés restent en mémoire et continuent de recevoir des événements !",
        },
      },
      {
        num: 5,
        text: "  public void publier(String evt) {",
        hintIfClicked: "Signature OK.",
      },
      {
        num: 6,
        text: "    for (Listener l : abonnes) l.onEvent(evt);",
        hintIfClicked: "",
        bug: {
          issueTitle: "Itération directe pendant une modification → Crash !",
          badPatch: "for (int i = 0; i < 99; i++) abonnes.get(i).onEvent(evt);",
          goodPatch: "for (Listener l : List.copyOf(abonnes)) l.onEvent(evt);",
          fixedLine: "    for (Listener l : List.copyOf(abonnes)) l.onEvent(evt); // ✅ Safe",
          why: "Si un listener appelle desabonner() dans onEvent(), itérer sur List.copyOf(abonnes) évite ConcurrentModificationException.",
        },
      },
      {
        num: 7,
        text: "  }",
        hintIfClicked: "Fin de méthode.",
      },
    ],
  },
];
