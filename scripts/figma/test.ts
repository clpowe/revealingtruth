import test from "node:test";
import assert from "node:assert/strict";
import { extract, extractTokens } from "./extract.ts";
import { literal, px } from "./foundations.ts";
import { readFileSync } from "node:fs";
const data = extract();
test("CSS cascade and separate theme and viewport axes", () => {
  const token = (key: string) => data.tokens.find((t) => t.key === key)!;
  assert.deepEqual(token("background-main").values, [
    "var(--clr-neutral-100)",
    "var(--clr-neutral-1000)",
  ]);
  assert.deepEqual(token("font-size-heading-md").values, [
    "var(--fs-600)",
    "var(--fs-600)",
    "var(--fs-800)",
  ]);
  assert.deepEqual(token("wrapper-padding").values, [
    "var(--size-500)",
    "var(--size-600)",
    "var(--size-800)",
  ]);
  assert.equal(token("ff-ui").values[0], "var(--font-dm-sans)");
  for (const t of data.tokens)
    t.values.forEach((v, i) => {
      if (v.startsWith("var(")) return;
      const x = literal(v, i);
      assert.equal(
        typeof x,
        {
          COLOR: "object",
          FLOAT: "number",
          STRING: "string",
          BOOLEAN: "boolean",
        }[t.type],
        t.key,
      );
      if (typeof x === "number") assert.ok(Number.isFinite(x));
    });
});
test("cycle, dangling reference and breakpoint drift stop generation", () => {
  for (const css of [
    ":root{--a:var(--b);--b:var(--a)}",
    ":root{--a:var(--missing)}",
    "@media (width > 850px){:root{--a:1px}}",
  ])
    assert.throws(() => extractTokens(css, ""));
});
test("dimensions, fluid spacing and effects use site units", () => {
  assert.equal(px("2.5rem"), 40);
  assert.equal(px("0.85em", 14), 11.9);
  assert.deepEqual(
    [0, 1, 2].map((i) => literal("clamp(2.5rem, 1.5rem + 3.5vw, 4.5rem)", i)),
    [40, 53.19, 72],
  );
  assert.deepEqual(data.components.shadow, [
    [4, 12, 0, 0.06],
    [32, 64, -24, 0.35],
  ]);
});
test("source paths and recipe inventory match live mappings", () => {
  const { mappings } = JSON.parse(readFileSync("code-connect.json", "utf8"));
  assert.equal(
    new Set(mappings.map((m: { nodeId: string }) => m.nodeId)).size,
    mappings.length,
  );
  for (const { source } of mappings)
    assert.ok(data.components.inventory.some((c) => c.source === source));
  assert.deepEqual(Object.keys(data.components.icons), [
    "youtube",
    "instagram",
    "facebook",
  ]);
  assert.equal(data.components.labels[3], "How can we help?");
  assert.deepEqual(
    Object.values(data.components.families).map((axes) =>
      Object.values(axes).reduce((n, v) => n * v.length, 1),
    ),
    [6, 6, 2, 2],
  );
});

import type { Recipe, Spec } from "./schema.ts";
const groups: (Recipe & { source: string })[][] = JSON.parse(
  readFileSync("manifests/batches.json", "utf8"),
);
test("batch sizes and exact visual Astro coverage", () => {
  assert.deepEqual(
    groups.map((batch) => batch.length),
    [5, 5, 5, 5, 5, 2],
  );
  const base = [
    "Button",
    "Checkbox",
    "ConnectForm",
    "Field",
    "Icon",
    "Tag",
  ].map((name) => "src/components/" + name + ".astro");
  const actual = base.concat(groups.flat().map((r) => r.source));
  const expected = data.components.inventory
    .map((r) => r.source)
    .filter((file) => !/(SEO|posthog)\.astro$/.test(file));
  assert.deepEqual(actual.sort(), expected.sort());
});
test("all recipes have unique properties, valid dimensions and design tokens", () => {
  const keys = new Set(data.tokens.map((t) => t.key));
  function visit(s: Spec) {
    const pad = Array.isArray(s.pad) ? s.pad : [s.pad];
    for (const v of [
      s.color,
      s.accentColor,
      s.bg,
      s.border,
      s.gap,
      s.radius,
      ...pad,
    ]) {
      if (typeof v === "string") assert.ok(keys.has(v), s.name + " " + v);
    }
    assert.ok(
      [s.instance, s.svg, s.text].filter((x) => x !== undefined).length <= 1,
    );
    if (s.instance || s.svg || s.text !== undefined)
      assert.ok(!s.children?.length, s.name);
    for (const child of s.children || []) visit(child);
  }
  for (const recipe of groups.flat()) {
    assert.ok(Boolean(recipe.root) !== Boolean(recipe.variants));
    if (recipe.root) visit(recipe.root);
    else {
      const variants = Object.entries(recipe.variants!);
      assert.ok(variants.length > 1);
      assert.equal(new Set(variants.map(([key]) => key.split("=")[0])).size, 1);
      for (const [, v] of variants) visit(v);
    }
  }
});

test("each generated master has a saved source mapping", () => {
  const { mappings } = JSON.parse(
    readFileSync("code-connect.json", "utf8"),
  ) as { mappings: { source: string; componentName: string }[] };
  for (const r of groups.flat()) {
    assert.equal(
      mappings.filter(
        (m) => m.source === r.source && m.componentName === r.name,
      ).length,
      1,
      r.name,
    );
  }
});

test("calendar has two complete service rows and an outline for the selected week", () => {
  const grid = groups.flat().find((r) => r.name === "WeekGrid")!.root!;
  const year = grid.children!.find((c) => c.name === "Year")!;
  for (const label of ["Sun & special", "Wednesday"]) {
    const weeks = year
      .children!.find((c) => c.name === label)!
      .children!.filter((c) => /^Week \d+$/.test(c.name));
    assert.equal(weeks.length, 53);
    const selected = weeks.filter((w) =>
      w.children?.some((c) => c.name === "Current week"),
    );
    assert.deepEqual(
      selected.map((c) => c.name),
      ["Week 36"],
    );
  }
});
