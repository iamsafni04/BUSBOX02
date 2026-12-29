// Bundles apps/api/src/worker.ts into Cloudflare Pages Advanced Mode output (cf-dist/_worker.js).
import esbuild from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const apiRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(apiRoot, "cf-dist");
const outFile = path.join(outDir, "_worker.js");

fs.mkdirSync(outDir, { recursive: true });

await esbuild.build({
  entryPoints: [path.join(apiRoot, "src", "worker.ts")],
  bundle: true,
  minify: true,
  format: "esm",
  platform: "node",
  target: "es2022",
  conditions: ["workerd", "worker", "import"],
  external: ["cloudflare:*", "node:*"],
  outfile: outFile,
  banner: {
    js: 'import { createRequire as __busboxCreateRequire } from "node:module"; const require = __busboxCreateRequire(import.meta.url);',
  },
});

// Route every incoming request directly to the Express Worker handler.
fs.writeFileSync(
  path.join(outDir, "_routes.json"),
  JSON.stringify({ version: 1, include: ["/*"], exclude: [] }, null, 2)
);
fs.writeFileSync(path.join(outDir, "robots.txt"), "User-agent: *\nDisallow: /\n");

const bytes = fs.statSync(outFile).size;
console.log(`Built Cloudflare API bundle: ${outFile} (${(bytes / 1024).toFixed(1)} KB)`);
