import { existsSync } from "node:fs";
import { build } from "esbuild";
await build({
  entryPoints: [".build/main.js"],
  bundle: true,
  format: "iife",
  minify: true,
  outfile: "devona.js",
  define: {
    VIDEO_FLAGS: JSON.stringify(
      ["strategy", "hexagone"].map((n) =>
        existsSync("assets/video/" + n + ".mp4"),
      ),
    ),
    ngDevMode: "false",
  },
  legalComments: "eof",
});
