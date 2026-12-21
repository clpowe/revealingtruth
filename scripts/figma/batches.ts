import type { Recipe, Spec } from "./schema.ts";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { build } from "esbuild";
import type { Data } from "./extract.ts";
const root = resolve(process.env.RTM_ROOT || "../..");
export async function batches(data: Data, check: boolean) {
  const bundle = await build({
    entryPoints: ["render.ts"],
    bundle: true,
    format: "iife",
    target: "es2017",
    minify: true,
    globalName: "library",
    write: false,
  });
  const inventory = data.components.inventory;
  const available = new Set([
    "Tag",
    "Button",
    "ConnectForm",
    "Checkbox",
    "Field",
    ...Object.keys(data.components.icons).map((k) => "Icon/" + k),
  ]);
  const groups = [];
  const supplied = new Set<string>();
  for (let index = 1; index <= 6; index++) {
    const recipes: Recipe[] = (await import("./batch" + index + ".ts")).default;
    const svg: Record<string, string> = {};
    function visit(s: Spec) {
      if (s.instance && !available.has(s.instance))
        throw Error("Dependency out of order " + s.instance);
      if (
        s.image &&
        !/^https:\/\/i\.ytimg\.com\/vi_webp\/[\w-]{11}\/maxresdefault\.webp$/.test(
          s.image,
        ) &&
        !existsSync(resolve(root, s.image))
      )
        throw Error("Missing " + s.image);
      if (s.svg?.endsWith(".svg") && !supplied.has(s.svg)) {
        const content = readFileSync(resolve(root, s.svg), "utf8");
        const asset =
          "const page=figma.root.children.find(p=>p.getSharedPluginData('rtm','library')==='1');if(!page)throw Error('Run sync.js first');page.setSharedPluginData('rtm'," +
          JSON.stringify(s.svg) +
          "," +
          JSON.stringify(content) +
          ");return page.id;";
        if (asset.length > 50000) throw Error("SVG too large " + s.svg);
        if (!check)
          writeFileSync("dist/" + s.svg.split("/").pop() + ".js", asset);
        supplied.add(s.svg);
      }
      if (
        new Set(s.children?.map((child) => child.name)).size !==
        (s.children?.length || 0)
      )
        throw Error("Duplicate layers in " + s.name);
      s.children?.forEach(visit);
    }
    const entries = recipes.map((r) => {
      const source = inventory.find((c) =>
        c.source.endsWith("/" + r.name + ".astro"),
      )?.source;
      if (!source || available.has(r.name))
        throw Error("Invalid recipe " + r.name);
      if (r.root) visit(r.root);
      else
        for (const [key, v] of Object.entries(r.variants!)) {
          if (!key.includes("=")) throw Error("Invalid variant " + key);
          visit(v);
        }
      available.add(r.name);
      return { ...r, source };
    });
    if (index === 6) {
      const { createRequire } = await import("node:module");
      const require = createRequire(resolve(root, "package.json"));
      const icons = await import(
        require.resolve("@videojs/html/icons/default")
      );
      for (const name of [
        "playIcon",
        "seekIcon",
        "pauseIcon",
        "volumeHighIcon",
        "fullscreenEnterIcon",
      ]) {
        if (typeof icons[name] !== "string")
          throw Error("Missing video icon " + name);
        svg["videojs:" + name] = icons[name];
      }
    }
    groups.push(entries);
    const code =
      bundle.outputFiles[0].text +
      "\nreturn await library.render(" +
      index +
      "," +
      JSON.stringify(entries) +
      "," +
      JSON.stringify(svg) +
      ");";
    if (
      code.length > 50000 ||
      Buffer.byteLength(JSON.stringify({ code })) > 99000
    )
      throw Error("Batch too large " + index);
    if (!check) writeFileSync("dist/batch" + index + ".js", code);
  }
  const file = "manifests/batches.json";
  const json = JSON.stringify(groups, null, 2) + "\n";
  if (check) {
    if (readFileSync(file, "utf8") !== json) throw Error("Stale " + file);
  } else writeFileSync(file, json);
}
