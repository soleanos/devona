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
];

function deepEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== typeof b || a === null || b === null) return false;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    return a.every((v, i) => deepEqual(v, b[i]));
  }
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
