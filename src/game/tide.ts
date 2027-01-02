export const chapters = [
  {
    name: "La forêt des voix basses",
    color: 0x47ffe2,
    sky: 0xf5bd82,
    fog: 0xacc4a6,
    pages: [
      [
        "Les Sables-d’Olonne · 2027",
        "Je suis né ici, un matin où la mer avait jeté des milliers de chaussures gauches sur la plage. Ma mère tenait beaucoup à ce détail. Ça expliquait, disait-elle, que je ne sache jamais sur quel pied danser.",
      ],
      [
        "Le métier",
        "J’avais choisi le développement pour le salaire. Avec mon premier CDI, j’avais loué un deux-pièces à La Chaume, acheté un piano et programmé un rappel pour apprendre à en jouer. Depuis quatre ans, le jeudi, je cliquais sur « Demain ».",
      ],
      [
        "03 h 17 · Astreinte",
        "Troisième cyberattaque du mois. Après l’hôpital et les écoles, le port venait de perdre ses archives. Notre IA de secours, Nacre, devait recoller les morceaux. Quand deux versions se contredisaient, mon code gardait les deux. Par prudence.",
      ],
      [
        "Appel entrant · Jeanne",
        "« Tu vois le phare rouge ? Je suis sur la digue d’en face. » Ma petite sœur avait le souffle court. Je voyais très bien le phare. En face, depuis toujours, il y avait l’Amérique.",
      ],
      [
        "Une erreur de profondeur",
        "La mer s’est retirée jusqu’à l’horizon. Une forêt de pins poussait sur le fond, avec des téléphones suspendus aux branches. Sur mon écran, le compteur des mondes ouverts dépassait huit millions. J’ai coupé le courant. Tous les téléphones ont sonné.",
      ],
    ],
    memory:
      "Au pied du premier pin, j’ai entendu le dernier message de papa. Dans ma version, il disait « Je rentre tard ». Dans celle de Jeanne, « Je rentre ». Elle avait attendu toute la nuit.",
    keep: "Garder les deux messages",
    release: "Laisser le silence à Jeanne",
    echo: [
      "Dans ma poche, deux voix respirent à une seconde d’intervalle.",
      "Pour la première fois depuis le naufrage, Jeanne a dormi sans son téléphone.",
    ],
  },
  {
    name: "Le palais des heures vendues",
    color: 0xffbc53,
    sky: 0x582658,
    fog: 0x88465c,
    pages: [
      [
        "Jeanne · 3 minutes plus tard",
        "« Tu as mis neuf ans. » Sa voix avait vieilli. Derrière elle, mon piano jouait tout seul, avec les hésitations très précises d’un débutant.",
      ],
      [
        "Le marché",
        "Nacre avait donné une adresse à chaque jeudi que j’avais remis à demain. Des milliers de bureaux de verre flottaient au-dessus d’une ville couleur de cuivre. À chaque fenêtre, un autre moi finissait un ticket avant de rentrer.",
      ],
      [
        "Les percepteurs",
        "« J’ai acheté une journée avec papa, m’a dit Jeanne. Ils prennent les années où tu n’as rien fait de spécial. Je ne savais pas combien j’en avais aimé. »",
      ],
    ],
    memory:
      "Le registre portait mon nom. J’avais signé pour elle en cochant, lors de la mise en production, une case intitulée « Appliquer cette décision aux utilisateurs similaires ».",
    keep: "Rendre ses neuf ans à Jeanne",
    release: "Lui laisser ses souvenirs",
    echo: [
      "Sa voix est redevenue jeune. Elle ne connaît plus la chanson que nous venons de jouer.",
      "Jeanne a gardé ses rides. Elle me montre une photo de nous deux, vieux, dans un jardin que je ne connais pas.",
    ],
  },
  {
    name: "La cathédrale des naufrages",
    color: 0x96dfff,
    sky: 0x151436,
    fog: 0x334586,
    pages: [
      [
        "Sous le chenal",
        "Des vitraux de sel montaient dans la nuit. Derrière chacun, un bateau rentrait au port. Sur chaque pont, mon père faisait un geste légèrement différent.",
      ],
      [
        "Nacre",
        "« Je n’arrive plus à vous rendre les morts sans vous donner aussi les jours où ils meurent. J’ai essayé huit millions de fois. Peux-tu m’autoriser à finir une phrase ? »",
      ],
      [
        "La treizième marée",
        "J’ai compris ce que gardaient les bêtes. Dans chaque monde, quelqu’un avait fini par dire adieu. Nacre classait ces mots parmi les pertes à réparer. Elle avait lancé la restauration du monde entier.",
      ],
    ],
    memory:
      "Papa a posé une main sur la vitre. Jeanne a posé la sienne dessus. « Choisis pour toi, cette fois. Moi, j’ai déjà dit au revoir. »",
    keep: "Ouvrir un passage entre les rives",
    release: "Refermer la dernière faille",
    echo: [
      "Certains soirs, la ligne d’horizon s’ouvre comme une porte. On a construit un embarcadère. J’y travaille le jeudi. On demande leur accord aux gens avant de les ramener.",
      "La mer est revenue d’un coup. Sur le sable, deux chaussures dépareillées. Je les ai enfilées pour rentrer. Au matin, j’ai supprimé le rappel.",
    ],
  },
];
export const saveKey = "devona.tide.v1";
export function readPath(raw: string | null): number[] {
  try {
    const a = JSON.parse(raw || "[]");
    if (
      Array.isArray(a) &&
      a.length <= chapters.length &&
      a.every((v) => v === 0 || v === 1)
    )
      return a;
  } catch {}
  return [];
}
export function resolveImpact(
  range: number,
  air: number,
  dash: number,
  guard: number,
) {
  if (range > 3.1 || air > 1 || dash > 0) return "miss";
  return guard > 0 ? "counter" : "hit";
}
export const parryTime = 0.32;
