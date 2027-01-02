export interface IncidentStep {
  signal: string;
  question: string;
  options: string[];
  correct: number;
  explanation: string;
}
export interface Incident {
  id: string;
  title: string;
  severity: string;
  steps: IncidentStep[];
}

export const INCIDENTS: Incident[] = [
  { id: "latency", title: "L'API à genoux", severity: "P1 · Performance", steps: [
    { signal: "p95 : 120 ms → 4,8 s | CPU application : 23 % | Connexions BDD : 50/50",
      question: "Quelle est la première piste à vérifier ?",
      options: ["Doubler le nombre de serveurs HTTP", "Examiner les requêtes lentes et le pool BDD", "Désactiver les logs"],
      correct: 1, explanation: "Le pool saturé suggère une attente côté base. Les traces et les requêtes lentes permettent de confirmer avant de changer la capacité." },
    { signal: "SELECT ... WHERE player_id = ? | plan : scan complet | 2 millions de lignes",
      question: "Quelle amélioration tester en qualification ?",
      options: ["Un index adapté, puis mesurer le plan et la latence", "Supprimer toutes les contraintes", "Rejouer les requêtes à l'infini"],
      correct: 0, explanation: "Un index adapté peut réduire le scan. Vérifie sa sélectivité, le coût des écritures et le plan d'exécution." }
  ]},
  { id: "rollback", title: "La release de minuit", severity: "P1 · Livraison", steps: [
    { signal: "Release 2.4 | taux 500 : 0,2 % → 38 % | version précédente stable",
      question: "Un retour arrière compatible et documenté existe. Que faire ?",
      options: ["Attendre une heure", "Déployer une nouvelle version non testée", "Déclencher le rollback et surveiller les métriques"],
      correct: 2, explanation: "Rétablir le service rapidement limite l'impact. L'enquête peut continuer après la stabilisation." },
    { signal: "Service rétabli | le test d'intégration n'a pas couvert le changement de contrat",
      question: "Quelle action durable choisir ?",
      options: ["Ajouter un test de contrat et une vérification de déploiement", "Supprimer le test en échec", "Interdire les prochaines releases"],
      correct: 0, explanation: "Un post-mortem sans blâme doit produire des actions concrètes contre la régression." }
  ]},
  { id: "duplicate", title: "Crédits en double", severity: "P2 · Intégrité", steps: [
    { signal: "message evt-42 livré deux fois | solde +100 puis +100",
      question: "Quel mécanisme protège le crédit du joueur ?",
      options: ["Un délai aléatoire", "Une clé d'idempotence durable et unique", "Une animation plus rapide"],
      correct: 1, explanation: "L'idempotence identifie une opération déjà traitée. Une contrainte unique protège aussi contre des traitements concurrents." },
    { signal: "Un crash survient entre l'enregistrement de la clé et la mise à jour du solde.",
      question: "Comment garantir la cohérence dans une même base ?",
      options: ["Écrire les deux changements dans une transaction", "Ignorer les erreurs", "Enregistrer seulement le solde en mémoire"],
      correct: 0, explanation: "La transaction rend atomiques la déduplication et la modification du solde." }
  ]},
  { id: "migration", title: "La grande migration", severity: "P2 · Données", steps: [
    { signal: "PostgreSQL : 1 234 000 lignes | Oracle cible : 1 233 998 lignes",
      question: "Quelle décision prendre avant la bascule ?",
      options: ["Arrondir les comptages", "Basculer immédiatement", "Bloquer la bascule et réconcilier les écarts"],
      correct: 2, explanation: "Les comptages sont un premier contrôle. Il faut aussi valider les clés, les données rejetées et les invariants métier." },
    { signal: "Les applications peuvent encore modifier la base source.",
      question: "Comment obtenir un état final cohérent ?",
      options: ["Planifier un gel des écritures ou une synchronisation validée des changements", "Copier au hasard des tables", "Désactiver la sauvegarde"],
      correct: 0, explanation: "Le protocole de bascule doit couvrir les écritures concurrentes, les contrôles finaux et le retour arrière." }
  ]}
];

export function incidentPassed(incident: Incident, answers: number[]): boolean {
  return answers.length === incident.steps.length && incident.steps.every((step, i) => answers[i] === step.correct);
}

export class IncidentDesk {
  readonly dialog = document.querySelector<HTMLDialogElement>("#incident-dialog")!;
  private content = document.querySelector<HTMLElement>("#incident-content")!;
  private complete: (id: string) => void;
  private isDone: (id: string) => boolean;
  constructor(complete: (id: string) => void, isDone: (id: string) => boolean) {
    this.complete = complete;
    this.isDone = isDone;
    document.getElementById("incident-close")!.onclick = () => this.dialog.close();
  }
  open() { this.catalog(); if (!this.dialog.open) this.dialog.showModal(); }
  private button(label: string, fn: () => void) {
    const b = document.createElement("button");
    b.className = "nb-item";
    b.type = "button";
    b.textContent = label;
    b.onclick = fn;
    this.content.append(b);
    return b;
  }
  private paragraph(text: string, cls = "") {
    const p = document.createElement("p");
    p.className = cls;
    p.textContent = text;
    this.content.append(p);
    return p;
  }
  private catalog() {
    this.content.replaceChildren();
    this.paragraph("Choisis un incident, analyse les signaux et décide des actions. Récompense à la première résolution complète.");
    INCIDENTS.forEach(i => this.button((this.isDone(i.id) ? "✓ " : "") + i.severity + " — " + i.title, () => this.step(i, 0, [])));
  }
  private step(incident: Incident, index: number, answers: number[]) {
    this.content.replaceChildren();
    if (index === incident.steps.length) {
      const passed = incidentPassed(incident, answers);
      if (passed) {
        const first = !this.isDone(incident.id);
        this.complete(incident.id);
        this.paragraph(first ? "Incident résolu ! +120 XP et +180 crédits de base." : "Incident déjà résolu. Révision terminée.");
      } else {
        this.paragraph("Incident à revoir. Les explications te permettent de préparer une nouvelle tentative.");
      }
      this.button("Retour aux incidents", () => this.catalog());
      return;
    }
    const s = incident.steps[index];
    this.paragraph(incident.title + " · Étape " + (index + 1) + "/" + incident.steps.length);
    this.paragraph(s.signal, "incident-signal");
    this.paragraph(s.question);
    const buttons: HTMLButtonElement[] = [];
    s.options.forEach((op, i) => buttons.push(this.button(op, () => {
      buttons.forEach(b => b.disabled = true);
      this.paragraph((i === s.correct ? "✓ Bonne décision. " : "À revoir. ") + s.explanation, "incident-feedback");
      this.button("Continuer", () => this.step(incident, index + 1, [...answers, i]));
    })));
  }
}
