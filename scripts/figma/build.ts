import { batches } from "./batches.ts";
import { build } from "esbuild";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { extract } from "./extract.ts";
const data = extract();
const check = process.argv.includes("--check");
if (!check) mkdirSync("manifests", { recursive: true });
for (const [key, value] of Object.entries(data)) {
  const path = "manifests/" + key + ".json";
  const json = JSON.stringify(value, null, 2) + "\n";
  if (check) {
    if (readFileSync(path, "utf8") !== json) throw Error("Stale " + path);
  } else writeFileSync(path, json);
}
const result = await build({
  entryPoints: ["generate.ts"],
  bundle: true,
  format: "iife",
  globalName: "rtm",
  target: "es2017",
  write: false,
});
const code =
  result.outputFiles[0].text +
  "\nreturn await rtm.generate(" +
  JSON.stringify(data) +
  ");";
new Function("return async function(){" + code + "}");
if (!check) {
  mkdirSync("dist", { recursive: true });
  writeFileSync("dist/sync.js", code);
}
console.log(
  data.tokens.length,
  "variables,",
  data.components.inventory.length,
  "Astro files,",
  Buffer.byteLength(JSON.stringify({ code })),
  "request bytes",
);
await batches(data, check);
