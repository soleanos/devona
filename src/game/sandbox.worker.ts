import { runSandboxCode, type SandboxChallenge } from "./sandbox";
self.addEventListener("message", (event: MessageEvent<{challenge: SandboxChallenge; code: string}>) => {
  const { challenge, code } = event.data;
  const report = runSandboxCode(challenge, code);
  self.postMessage(report);
});
