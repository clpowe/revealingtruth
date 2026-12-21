import { px } from "./foundations.ts";
import postcss from "postcss";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(process.env.RTM_ROOT || "../..");
const read = (path: string) => readFileSync(resolve(root, path), "utf8");
type Table = Record<string, string>;
export const alias = (value: string) => /^var\(--([\w-]+)\)$/.exec(value)?.[1];

export function extractTokens(css: string, config: string) {
  const fonts: Table = Object.fromEntries(
    [
      ...config.matchAll(/name:\s*"([^"]+)",\s*cssVariable:\s*"--([^"]+)"/g),
    ].map((m) => [m[2], m[1]]),
  );
  const base: Table = { ...fonts },
    tablet: Table = {},
    desktop: Table = {},
    light: Table = {},
    dark: Table = {};
  postcss.parse(css).walkRules((rule) => {
    const parent = rule.parent;
    let target =
      rule.selector === ":root"
        ? base
        : rule.selector === '[data-theme="dark"]'
          ? dark
          : rule.selector === '[data-theme="light"]'
            ? light
            : null;
    if (!target) return;
    if (parent?.type === "atrule" && parent.name === "media") {
      if (parent.params === "(width > 720px)") target = tablet;
      else if (parent.params === "(width > 1080px)") target = desktop;
      else throw Error("New breakpoint " + parent.params);
    }
    rule.each((d) => {
      if (d.type === "decl" && d.prop.startsWith("--"))
        target[d.prop.slice(2)] = d.value;
    });
  });
  for (const group of [tablet, desktop, light, dark])
    for (const key in group)
      if (!(key in base)) throw Error("Missing base " + key);
  const sizes = [
    base,
    { ...base, ...tablet },
    { ...base, ...tablet, ...desktop },
  ];
  const themes = [
    { ...base, ...light },
    { ...base, ...dark },
  ];
  const tokens = Object.keys(base).map((key) => {
    const themed =
      key in dark ||
      key in light ||
      /^(text-|background-|focus-ring|border-subtle)/.test(key);
    const responsive =
      key in tablet ||
      key in desktop ||
      /^(fs-|font-size-|section-padding)/.test(key);
    if (themed && responsive) throw Error("Mixed modes " + key);
    const group = themed ? "Theme" : responsive ? "Viewport" : "Primitives";
    const rows = themed ? themes : responsive ? sizes : [base];
    function resolveValue(
      row: Table,
      name: string,
      path: string[] = [],
    ): string {
      if (path.includes(name) || !row[name])
        throw Error("Invalid alias " + [...path, name].join(" -> "));
      const ref = alias(row[name]);
      return ref ? resolveValue(row, ref, [...path, name]) : row[name];
    }
    const values = rows.map((row) => row[key]);
    const types = rows.map<"COLOR" | "STRING" | "FLOAT">((row) => {
      const v = resolveValue(row, key);
      if (/^#|^rgb\(/.test(v)) return "COLOR";
      if (/^[\d.]+(rem|px|vmax)?$|^clamp\(/.test(v)) return "FLOAT";
      if (
        key.startsWith("font-") ||
        key.startsWith("ff-") ||
        /ms$|^cubic-bezier/.test(v)
      )
        return "STRING";
      throw Error("Unsupported token " + key + " " + v);
    });
    if (new Set(types).size !== 1) throw Error("Mixed types " + key);
    return { key, group, type: types[0], values };
  });
  return tokens;
}

export function extract() {
  const tokens = extractTokens(
    read("src/styles/global.css"),
    read("astro.config.mjs"),
  );
  const files = readdirSync(resolve(root, "src/components"), {
    recursive: true,
  })
    .map(String)
    .filter((p) => p.endsWith(".astro"))
    .sort();
  const inventory = files.map((file) => {
    const source = "src/components/" + file;
    const code = read(source);
    return {
      source,
      slots: code.includes("<slot"),
      dependencies: [...code.matchAll(/import (\w+) from "[^"]+\.astro"/g)].map(
        (m) => m[1],
      ),
    };
  });
  function rule(name: string, selector: string) {
    const code = read("src/components/" + name + ".astro");
    const result: Table = {};
    postcss
      .parse(code.split("<style>")[1].split("</style>")[0])
      .walkRules((r) => {
        if (r.selectors.includes(selector))
          r.each((d) => {
            if (d.type === "decl") result[d.prop] = d.value;
          });
      });
    if (!Object.keys(result).length) throw Error(name + selector);
    return result;
  }
  const icons = Object.fromEntries(
    [...read("src/components/Icon.astro").matchAll(/data-icon="(\w+)"/g)].map(
      (m) => [m[1], read("src/assets/icons/" + m[1] + ".svg")],
    ),
  );
  const button = rule("Button", ".button"),
    field = rule("Field", ".field__control");
  const checkbox = rule("Checkbox", ".checkbox"),
    tag = rule("Tag", ".tag");
  const title = rule("ConnectForm", ".connect__title");
  const shadow = rule("ConnectWidget", ".connect__panel")
    ["box-shadow"].split(",")
    .map((part) => {
      const m = /^0 (\S+) (\S+)(?: (-?\S+))? rgb\(0 0 0 \/ ([\d.]+)\)$/.exec(
        part.trim(),
      );
      if (!m) throw Error("Review widget shadow");
      return [
        px(m[1]),
        px(m[2]),
        m[3] ? Math.sign(parseFloat(m[3])) * px(m[3].replace(/^-/, "")) : 0,
        Number(m[4]),
      ];
    });
  const components = {
    shadow,
    properties: {
      Button: { Label: "TEXT", Icon: "INSTANCE_SWAP" },
      Field: { Placeholder: "TEXT" },
      Checkbox: { Label: "TEXT", "Show label": "BOOLEAN" },
      Tag: { Label: "TEXT" },
    } as const,
    inventory,
    icons,
    button,
    field,
    checkbox,
    tag,
    title,
    outline: rule("Button", '.button[data-type="outline"]'),
    accent: rule("Button", '.button[data-type="accent"]'),
    circle: rule("Button", '.button[data-shape="circle"]'),
    box: rule("Checkbox", ".checkbox__input"),
    tick: rule("Checkbox", ".checkbox__input::before")["clip-path"],
    area: rule("Field", "textarea.field__control"),
    form: rule("ConnectForm", ".connect__form"),
    labels: [
      ...read("src/components/ConnectForm.astro").matchAll(
        /<Field\s+label="([^"]+)"/g,
      ),
    ].map((m) => m[1]),
    families: {
      Button: {
        Type: ["default", "accent", "outline"],
        Shape: ["pill", "circle"],
      },
      Field: {
        Multiline: ["False", "True"],
        State: ["Default", "Hover", "Focus"],
      },
      Checkbox: { Checked: ["False", "True"] },
      ConnectForm: { Sent: ["False", "True"] },
    },
  };
  if (components.labels.length !== 4 || !Object.keys(icons).length)
    throw Error("Review form or icon recipe");
  return { tokens, components };
}
export type Data = ReturnType<typeof extract>;
