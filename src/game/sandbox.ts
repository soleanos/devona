export interface SandboxTestCase {
  label: string;
  args: unknown[];
  expected: unknown;
}

export interface SandboxChallenge {
  id: string;
  tag: string;
  title: string;
  fnName: string;
  briefing: string;
  starterCode: string;
  hint: string;
  solutionCode: string;
  rewardXp: number;
  rewardCredits: number;
  rewardAtk: number;
  tests: SandboxTestCase[];
}

export interface SandboxTestResult {
  label: string;
  passed: boolean;
  actual?: string;
  expected: string;
  error?: string;
}

export interface SandboxRunReport {
  allPassed: boolean;
  compileError?: string;
  results: SandboxTestResult[];
}

export const SANDBOX_CHALLENGES: SandboxChallenge[] = [
  {
    id: "sb-sum",
    tag: "ALGO · TABLEAUX",
    title: "Défi #1 · Total des dégâts de combo",
    fnName: "totalDegats",
    briefing:
      "Écris la fonction totalDegats(coups) qui additionne tous les nombres positifs d'un tableau (ignore les valeurs négatives ou nulles).",
    starterCode: `function totalDegats(coups) {
  // Retourne la somme des nombres > 0 dans coups
  return 0;
}`,
    hint: "Utilise coups.filter(n => n > 0).reduce((acc, n) => acc + n, 0) ou une boucle for.",
    solutionCode: `function totalDegats(coups) {
  return coups.filter((n) => n > 0).reduce((acc, n) => acc + n, 0);
}`,
    rewardXp: 85,
    rewardCredits: 180,
    rewardAtk: 8,
    tests: [
      { label: "totalDegats([12, 20, 35])", args: [[12, 20, 35]], expected: 67 },
      { label: "totalDegats([15, -5, 10, 0])", args: [[15, -5, 10, 0]], expected: 25 },
      { label: "totalDegats([])", args: [[]], expected: 0 },
    ],
  },
  {
    id: "sb-palindrome",
    tag: "STRINGS",
    title: "Défi #2 · Code secret Palindrome",
    fnName: "estPalindrome",
    briefing:
      "Écris estPalindrome(mot) qui retourne true si le mot se lit pareil dans les deux sens (insensible aux majuscules et aux espaces).",
    starterCode: `function estPalindrome(mot) {
  // Ignore la casse et les espaces
  return false;
}`,
    hint: "Nettoie avec mot.toLowerCase().replace(/\\s+/g, '') puis compare à sa version inversée.",
    solutionCode: `function estPalindrome(mot) {
  const clean = mot.toLowerCase().replace(/\\s+/g, "");
  return clean === clean.split("").reverse().join("");
}`,
    rewardXp: 95,
    rewardCredits: 200,
    rewardAtk: 9,
    tests: [
      { label: 'estPalindrome("Radar")', args: ["Radar"], expected: true },
      { label: 'estPalindrome("esope reste ici et se repose")', args: ["esope reste ici et se repose"], expected: true },
      { label: 'estPalindrome("Devona")', args: ["Devona"], expected: false },
    ],
  },
  {
    id: "sb-unique",
    tag: "SETS & TRI",
    title: "Défi #3 · Scores uniques triés",
    fnName: "scoresUniquesTries",
    briefing:
      "Écris scoresUniquesTries(scores) qui supprime les doublons d'un tableau de nombres et le trie par ordre décroissant (du plus grand au plus petit).",
    starterCode: `function scoresUniquesTries(scores) {
  // Supprime les doublons et trie du plus grand au plus petit
  return [];
}`,
    hint: "Utilise [...new Set(scores)].sort((a, b) => b - a).",
    solutionCode: `function scoresUniquesTries(scores) {
  return [...new Set(scores)].sort((a, b) => b - a);
}`,
    rewardXp: 105,
    rewardCredits: 210,
    rewardAtk: 10,
    tests: [
      { label: "scoresUniquesTries([10, 40, 10, 25, 40])", args: [[10, 40, 10, 25, 40]], expected: [40, 25, 10] },
      { label: "scoresUniquesTries([100, 2, 9])", args: [[100, 2, 9]], expected: [100, 9, 2] },
      { label: "scoresUniquesTries([5, 5, 5])", args: [[5, 5, 5]], expected: [5] },
    ],
  },
  {
    id: "sb-group",
    tag: "OBJETS · REDUCE",
    title: "Défi #4 · Compter l'inventaire par type",
    fnName: "compterParType",
    briefing:
      "Écris compterParType(items) qui reçoit un tableau de chaînes (ex: ['soin', 'atb', 'soin']) et retourne un objet comptant chaque occurrence.",
    starterCode: `function compterParType(items) {
  // Ex: ['soin', 'atb', 'soin'] -> { soin: 2, atb: 1 }
  return {};
}`,
    hint: "Dans une boucle ou reduce : map[item] = (map[item] || 0) + 1.",
    solutionCode: `function compterParType(items) {
  const out = {};
  for (const item of items) {
    out[item] = (out[item] || 0) + 1;
  }
  return out;
}`,
    rewardXp: 115,
    rewardCredits: 230,
    rewardAtk: 11,
    tests: [
      { label: "compterParType(['soin','atb','soin'])", args: [["soin", "atb", "soin"]], expected: { soin: 2, atb: 1 } },
      { label: "compterParType(['puce'])", args: [["puce"]], expected: { puce: 1 } },
      { label: "compterParType([])", args: [[]], expected: {} },
    ],
  },
  {
    id: "sb-flatten",
    tag: "STRUCTURES",
    title: "Défi #5 · Fusionner les vagues du Donjon",
    fnName: "aplatirVagues",
    briefing:
      "Écris aplatirVagues(vagues) qui aplatit un tableau de tableaux de boss en un seul tableau et retire les éléments null ou undefined.",
    starterCode: `function aplatirVagues(vagues) {
  // Ex: [["Hydre", null], ["Dragon"]] -> ["Hydre", "Dragon"]
  return [];
}`,
    hint: "Utilise vagues.flat().filter((x) => x != null).",
    solutionCode: `function aplatirVagues(vagues) {
  return vagues.flat().filter((x) => x != null);
}`,
    rewardXp: 120,
    rewardCredits: 240,
    rewardAtk: 12,
    tests: [
      { label: 'aplatirVagues([["Hydre", null], ["Dragon"]])', args: [[["Hydre", null], ["Dragon"]]], expected: ["Hydre", "Dragon"] },
      { label: 'aplatirVagues([[1, undefined], [], [2, 3]])', args: [[[1, undefined], [], [2, 3]]], expected: [1, 2, 3] },
    ],
  },
  {
    id: "sb-query",
    tag: "WEB · PARSING",
    title: "Défi #6 · Parser une URL Query String",
    fnName: "parseQuery",
    briefing:
      "Écris parseQuery(qs) qui transforme une chaîne comme '?zone=rooftop&mode=rush' (ou sans '?') en objet clé/valeur.",
    starterCode: `function parseQuery(qs) {
  // Ex: "?zone=rooftop&mode=rush" -> { zone: "rooftop", mode: "rush" }
  return {};
}`,
    hint: "Retire le '?' initial, découpe sur '&', puis sur '=' pour chaque paire non vide.",
    solutionCode: `function parseQuery(qs) {
  const res = {};
  const clean = qs.startsWith("?") ? qs.slice(1) : qs;
  if (!clean) return res;
  for (const part of clean.split("&")) {
    const [k, v = ""] = part.split("=");
    if (k) res[k] = v;
  }
  return res;
}`,
    rewardXp: 135,
    rewardCredits: 260,
    rewardAtk: 14,
    tests: [
      { label: 'parseQuery("?zone=rooftop&mode=rush")', args: ["?zone=rooftop&mode=rush"], expected: { zone: "rooftop", mode: "rush" } },
      { label: 'parseQuery("hero=kai")', args: ["hero=kai"], expected: { hero: "kai" } },
      { label: 'parseQuery("")', args: [""], expected: {} },
    ],
  },
  {
    id: "sb-regex-handle",
    tag: "REGEX · VALIDATION",
    title: "Défi #7 · Valider un pseudo Agent Devona",
    fnName: "validerIdentifiant",
    briefing:
      "Écris validerIdentifiant(tag) qui retourne true si tag commence par une lettre, contient uniquement lettres/chiffres/_/- et fait entre 3 et 16 caractères.",
    starterCode: `function validerIdentifiant(tag) {
  // Lettre au début, puis lettres/chiffres/_/-, longueur 3 à 16
  return false;
}`,
    hint: "Utilise une RegExp ancrée : /^[a-zA-Z][a-zA-Z0-9_-]{2,15}$/.test(tag).",
    solutionCode: `function validerIdentifiant(tag) {
  return /^[a-zA-Z][a-zA-Z0-9_-]{2,15}$/.test(tag);
}`,
    rewardXp: 130,
    rewardCredits: 250,
    rewardAtk: 12,
    tests: [
      { label: 'validerIdentifiant("Kai_07")', args: ["Kai_07"], expected: true },
      { label: 'validerIdentifiant("99bot")', args: ["99bot"], expected: false },
      { label: 'validerIdentifiant("ab")', args: ["ab"], expected: false },
    ],
  },
  {
    id: "sb-anagram",
    tag: "ALGO · STRINGS",
    title: "Défi #8 · Détecteur d'Anagrammes",
    fnName: "sontAnagrammes",
    briefing:
      "Écris sontAnagrammes(a, b) qui vérifie si deux chaînes contiennent exactement les mêmes lettres (ignore les espaces et majuscules).",
    starterCode: `function sontAnagrammes(a, b) {
  // Ex: "Niche" et "Chien" -> true
  return false;
}`,
    hint: "Normalise chaque chaîne (toLowerCase, retire les espaces, split, sort, join) et compare !",
    solutionCode: `function sontAnagrammes(a, b) {
  const norm = (s) => s.toLowerCase().replace(/\\s+/g, "").split("").sort().join("");
  return norm(a) === norm(b);
}`,
    rewardXp: 135,
    rewardCredits: 260,
    rewardAtk: 13,
    tests: [
      { label: 'sontAnagrammes("Niche", "Chien")', args: ["Niche", "Chien"], expected: true },
      { label: 'sontAnagrammes("Astronomer", "Moon starer")', args: ["Astronomer", "Moon starer"], expected: true },
      { label: 'sontAnagrammes("Code", "Mode")', args: ["Code", "Mode"], expected: false },
    ],
  },
  {
    id: "sb-brackets",
    tag: "PILE · STACK",
    title: "Défi #9 · Parenthèses & Accolades équilibrées",
    fnName: "parenthesesValides",
    briefing:
      "Écris parenthesesValides(str) qui vérifie que tous les symboles (), [] et {} d'une expression sont correctement ouverts et fermés dans le bon ordre.",
    starterCode: `function parenthesesValides(str) {
  // Ex: "({[]})" -> true, "([)]" -> false
  return false;
}`,
    hint: "Empile chaque ouvrant dans un tableau stack ; sur un fermant, vérifie que stack.pop() correspond.",
    solutionCode: `function parenthesesValides(str) {
  const stack = [];
  const pairs = { ")": "(", "]": "[", "}": "{" };
  for (const ch of str) {
    if ("([{".includes(ch)) stack.push(ch);
    else if (ch in pairs && stack.pop() !== pairs[ch]) return false;
  }
  return stack.length === 0;
}`,
    rewardXp: 150,
    rewardCredits: 290,
    rewardAtk: 15,
    tests: [
      { label: 'parenthesesValides("({[]})")', args: ["({[]})"], expected: true },
      { label: 'parenthesesValides("([)]")', args: ["([)]"], expected: false },
      { label: 'parenthesesValides("fn(a[0])")', args: ["fn(a[0])"], expected: true },
    ],
  },
  {
    id: "sb-sql-filter",
    tag: "SQL · PIPELINE",
    title: "Défi #10 · Requête Top 3 Agents (WHERE + ORDER BY)",
    fnName: "filtrerJoueurs",
    briefing:
      "Simule une requête SQL : filtre les joueurs avec niveau >= minNiv, trie par score décroissant, garde le Top 3 et retourne leurs noms.",
    starterCode: `function filtrerJoueurs(rows, minNiv) {
  // rows = [{ nom, niveau, score }, ...] -> tableau des 3 meilleurs noms
  return [];
}`,
    hint: "Chaîne .filter(r => r.niveau >= minNiv).sort((a,b) => b.score - a.score).slice(0, 3).map(r => r.nom).",
    solutionCode: `function filtrerJoueurs(rows, minNiv) {
  return rows
    .filter((r) => r.niveau >= minNiv)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((r) => r.nom);
}`,
    rewardXp: 155,
    rewardCredits: 300,
    rewardAtk: 15,
    tests: [
      {
        label: "filtrerJoueurs(4 agents, minNiv=5)",
        args: [
          [
            { nom: "Kai", niveau: 8, score: 420 },
            { nom: "Nox", niveau: 3, score: 900 },
            { nom: "Mina", niveau: 6, score: 510 },
            { nom: "Soren", niveau: 5, score: 310 },
          ],
          5,
        ],
        expected: ["Mina", "Kai", "Soren"],
      },
      {
        label: "filtrerJoueurs(aucun >= 10)",
        args: [[{ nom: "Kai", niveau: 4, score: 100 }], 10],
        expected: [],
      },
    ],
  },
  {
    id: "sb-chunk",
    tag: "STRUCTURES · BATCH",
    title: "Défi #11 · Découper une liste en paquets (Chunk)",
    fnName: "decouperPaquets",
    briefing:
      "Écris decouperPaquets(arr, taille) qui découpe un tableau en sous-tableaux de longueur maximale taille (taille >= 1).",
    starterCode: `function decouperPaquets(arr, taille) {
  // Ex: decouperPaquets([1,2,3,4,5], 2) -> [[1,2],[3,4],[5]]
  return [];
}`,
    hint: "Fais une boucle for (let i = 0; i < arr.length; i += taille) avec arr.slice(i, i + taille).",
    solutionCode: `function decouperPaquets(arr, taille) {
  const out = [];
  for (let i = 0; i < arr.length; i += taille) {
    out.push(arr.slice(i, i + taille));
  }
  return out;
}`,
    rewardXp: 145,
    rewardCredits: 280,
    rewardAtk: 14,
    tests: [
      { label: "decouperPaquets([1,2,3,4,5], 2)", args: [[1, 2, 3, 4, 5], 2], expected: [[1, 2], [3, 4], [5]] },
      { label: "decouperPaquets(['a','b','c'], 3)", args: [["a", "b", "c"], 3], expected: [["a", "b", "c"]] },
      { label: "decouperPaquets([], 2)", args: [[], 2], expected: [] },
    ],
  },
  {
    id: "sb-top-freq",
    tag: "ALGO AVANCÉ · MAP",
    title: "Défi #12 · Élément le plus fréquent",
    fnName: "topElement",
    briefing:
      "Écris topElement(arr) qui retourne l'élément apparaissant le plus souvent dans arr (ou null si le tableau est vide).",
    starterCode: `function topElement(arr) {
  // Ex: ["ts", "rust", "ts", "sql"] -> "ts"
  return null;
}`,
    hint: "Utilise une Map pour compter les occurrences tout en mémorisant le meilleur élément rencontré.",
    solutionCode: `function topElement(arr) {
  if (arr.length === 0) return null;
  const counts = new Map();
  let best = arr[0];
  let bestCount = 0;
  for (const item of arr) {
    const c = (counts.get(item) || 0) + 1;
    counts.set(item, c);
    if (c > bestCount) {
      bestCount = c;
      best = item;
    }
  }
  return best;
}`,
    rewardXp: 165,
    rewardCredits: 320,
    rewardAtk: 16,
    tests: [
      { label: 'topElement(["ts","rust","ts","sql"])', args: [["ts", "rust", "ts", "sql"]], expected: "ts" },
      { label: "topElement([7, 3, 3, 3, 7])", args: [[7, 3, 3, 3, 7]], expected: 3 },
      { label: "topElement([])", args: [[]], expected: null },
    ],
  },
  {
    id: "sb-p95",
    tag: "OBSERVABILITÉ · LATENCE",
    title: "Défi #13 · Calculer le p95 de l'API",
    fnName: "percentile95",
    briefing: "Retourne le percentile 95 (rang supérieur : ceil(0,95 × n)) des latences en ms, ou null si le tableau est vide.",
    starterCode: "function percentile95(latences) { return null; }",
    hint: "Trie une copie puis prends l'indice Math.ceil(0.95 * longueur) - 1.",
    solutionCode: "function percentile95(latences) { if (!latences.length) return null; const sorted=[...latences].sort((a,b)=>a-b); return sorted[Math.ceil(sorted.length*0.95)-1]; }",
    rewardXp: 125, rewardCredits: 230, rewardAtk: 10,
    tests: [
      {label:"p95 de 1 à 20",args:[Array.from({length:20},(_,i)=>20-i)],expected:19},
      {label:"latence unique",args:[[82]],expected:82},
      {label:"aucune mesure",args:[[]],expected:null},
    ]
  },
  {
    id: "sb-idempotence",
    tag: "MESSAGING · IDEMPOTENCE",
    title: "Défi #14 · Dédupliquer des événements",
    fnName: "dedupliquer",
    briefing: "Retourne la liste des événements uniques par id, en conservant la première occurrence et l'ordre d'arrivée.",
    starterCode: "function dedupliquer(events) { return []; }",
    hint: "Utilise un Set d'identifiants déjà rencontrés.",
    solutionCode: "function dedupliquer(events) { const seen=new Set(); return events.filter(e=>{if(seen.has(e.id))return false; seen.add(e.id);return true;}); }",
    rewardXp: 125, rewardCredits: 230, rewardAtk: 10,
    tests:[
      {label:"doublon de message",args:[[{id:"a",v:1},{id:"b",v:2},{id:"a",v:3}]],expected:[{id:"a",v:1},{id:"b",v:2}]},
      {label:"aucun message",args:[[]],expected:[]},
      {label:"ordre conservé",args:[[{id:3},{id:1},{id:2}]],expected:[{id:3},{id:1},{id:2}]}
    ]
  },
  {
    id: "sb-reconciliation",
    tag: "BDD · MIGRATION",
    title: "Défi #15 · Réconcilier deux bases",
    fnName: "reconcilier",
    briefing: "À partir des tableaux de clés source et cible, retourne {manquants, inattendus}, deux listes de clés uniques triées numériquement.",
    starterCode: "function reconcilier(source, cible) { return {manquants: [], inattendus: []}; }",
    hint: "Deux Set et une différence dans chaque sens, puis un tri numérique.",
    solutionCode: "function reconcilier(source,cible) {const s=new Set(source),c=new Set(cible);return {manquants:[...s].filter(k=>!c.has(k)).sort((a,b)=>a-b),inattendus:[...c].filter(k=>!s.has(k)).sort((a,b)=>a-b)};}",
    rewardXp: 140, rewardCredits: 260, rewardAtk: 12,
    tests:[
      {label:"écarts dans les deux sens",args:[[1,2,3],[2,3,4]],expected:{manquants:[1],inattendus:[4]}},
      {label:"clés identiques",args:[[2,1,1],[1,2]],expected:{manquants:[],inattendus:[]}},
      {label:"tri numérique",args:[[10,2,2],[]],expected:{manquants:[2,10],inattendus:[]}}
    ]
  },
  {
    id: "sb-circuit",
    tag: "RESILIENCE · CIRCUIT BREAKER",
    title: "Défi #16 · Protéger le service",
    fnName: "decisionCircuit",
    briefing: "Retourne OPEN si le nombre d'échecs consécutifs atteint le seuil et que le délai de refroidissement n'est pas écoulé ; HALF_OPEN après ce délai ; CLOSED sous le seuil.",
    starterCode: "function decisionCircuit(echecs, seuil, elapsedMs, cooldownMs) { return 'CLOSED'; }",
    hint: "Traite d'abord le seuil puis compare elapsedMs à cooldownMs.",
    solutionCode: "function decisionCircuit(echecs,seuil,elapsedMs,cooldownMs) {if(echecs<seuil)return 'CLOSED';return elapsedMs>=cooldownMs?'HALF_OPEN':'OPEN';}",
    rewardXp: 140, rewardCredits: 260, rewardAtk: 12,
    tests:[
      {label:"service sain",args:[2,3,0,10000],expected:"CLOSED"},
      {label:"circuit ouvert",args:[3,3,2000,10000],expected:"OPEN"},
      {label:"sonde permise",args:[5,3,10000,10000],expected:"HALF_OPEN"}
    ]
  },

];

function deepEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== typeof b || a === null || b === null) return false;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    return a.every((v, i) => deepEqual(v, b[i]));
  }
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (typeof a === "object" && typeof b === "object") {
    const ka = Object.keys(a as Record<string, unknown>);
    const kb = Object.keys(b as Record<string, unknown>);
    if (ka.length !== kb.length) return false;
    return ka.every(
      (k) =>
        Object.prototype.hasOwnProperty.call(b, k) &&
        deepEqual(
          (a as Record<string, unknown>)[k],
          (b as Record<string, unknown>)[k],
        ),
    );
  }
  return false;
}

export function runSandboxCode(
  challenge: SandboxChallenge,
  userCode: string,
): SandboxRunReport {
  let compiledFn: (...args: unknown[]) => unknown;
  try {
    // Compile user function in strict mode without exposing outer closure
    const factory = new Function(
      `"use strict";\n${userCode}\nif (typeof ${challenge.fnName} !== "function") { throw new Error("La fonction ${challenge.fnName} est introuvable."); }\nreturn ${challenge.fnName};`,
    );
    compiledFn = factory() as (...args: unknown[]) => unknown;
  } catch (err) {
    return {
      allPassed: false,
      compileError: err instanceof Error ? err.message : String(err),
      results: [],
    };
  }

  const results: SandboxTestResult[] = challenge.tests.map((tc) => {
    try {
      const clonedArgs = tc.args.map((arg) =>
        typeof arg === "object" && arg !== null
          ? JSON.parse(JSON.stringify(arg))
          : arg,
      );
      const actual = compiledFn(...clonedArgs);
      const passed = deepEqual(actual, tc.expected);
      return {
        label: tc.label,
        passed,
        actual: JSON.stringify(actual),
        expected: JSON.stringify(tc.expected),
      };
    } catch (err) {
      return {
        label: tc.label,
        passed: false,
        expected: JSON.stringify(tc.expected),
        error: err instanceof Error ? err.message : String(err),
      };
    }
  });

  return {
    allPassed: results.length > 0 && results.every((r) => r.passed),
    results,
  };
}
