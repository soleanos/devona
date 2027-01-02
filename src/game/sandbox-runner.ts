import type { SandboxChallenge, SandboxRunReport } from "./sandbox";
export function executeSandbox(challenge: SandboxChallenge, code: string): Promise<SandboxRunReport> {
  return new Promise(resolve => {
    let worker: Worker;
    const failure = (message: string): SandboxRunReport => ({allPassed: false, compileError: message, results: []});
    try {
      worker = new Worker(new URL("./sandbox.worker.ts", import.meta.url), {type: "module"});
    } catch { resolve(failure("Impossible de démarrer le moteur de code.")); return; }
    const finish = (report: SandboxRunReport) => {
      clearTimeout(timer);
      worker.terminate();
      resolve(report);
    };
    const timer = window.setTimeout(() => finish(failure("Temps limite dépassé (3 s). Vérifie les boucles.")), 3000);
    worker.addEventListener("message", (event: MessageEvent<SandboxRunReport>) => finish(event.data), {once:true});
    worker.addEventListener("error", () => finish(failure("Erreur d’exécution du moteur.")), {once:true});
    worker.postMessage({challenge, code});
  });
}
