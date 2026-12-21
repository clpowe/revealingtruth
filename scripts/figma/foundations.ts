import type { Data } from "./extract.ts";
export const modes = {
  Theme: ["Light", "Dark"],
  Viewport: ["Mobile", "Tablet", "Desktop"],
  Primitives: ["Value"],
};
export function px(value: string, em = 16) {
  const match = /^([\d.]+)(rem|em|px)?$/.exec(value);
  if (!match) throw Error("Unsupported dimension " + value);
  return (
    Number(match[1]) * (match[2] === "rem" ? 16 : match[2] === "em" ? em : 1)
  );
}
export function literal(v: string, index: number) {
  if (/^#[\da-f]{6}$/i.test(v))
    return {
      r: parseInt(v.slice(1, 3), 16) / 255,
      g: parseInt(v.slice(3, 5), 16) / 255,
      b: parseInt(v.slice(5), 16) / 255,
    };
  const overlay = /^rgb\(0 0 0 \/ ([\d.]+)\)$/.exec(v);
  if (overlay) return { r: 0, g: 0, b: 0, a: Number(overlay[1]) };
  if (v === "100vmax") return 9999;
  const clamp = /^clamp\((\S+), (\S+) \+ ([\d.]+)vw, (\S+)\)$/.exec(v);
  if (clamp)
    return Math.max(
      px(clamp[1]),
      Math.min(
        px(clamp[4]),
        px(clamp[2]) + (Number(clamp[3]) * [390, 834, 1440][index]) / 100,
      ),
    );
  if (/^[\d.]+(rem|px)?$/.test(v)) return px(v);
  if (/^rgb|^#|^clamp/.test(v)) throw Error("Unsupported value " + v);
  return v;
}
function scopes(key: string, type: string): VariableScope[] {
  if (type === "COLOR")
    return key.startsWith("text-")
      ? ["TEXT_FILL", "SHAPE_FILL", "STROKE_COLOR"]
      : key.startsWith("border-") || key === "focus-ring"
        ? ["STROKE_COLOR"]
        : ["ALL_FILLS", "STROKE_COLOR", "EFFECT_COLOR"];
  if (/^ff-|^font-(?!stretch|size)/.test(key)) return ["FONT_FAMILY"];
  if (type === "STRING" || key.startsWith("lh-")) return [];
  if (/^fw-/.test(key)) return ["FONT_WEIGHT"];
  if (/^fs-|^font-size/.test(key)) return ["FONT_SIZE"];
  if (/^border-radius/.test(key)) return ["CORNER_RADIUS"];
  if (/^border-width/.test(key)) return ["STROKE_FLOAT"];
  return ["GAP", "WIDTH_HEIGHT"];
}
export async function foundations({ tokens, components: c }: Data) {
  const api = figma.variables;
  const groups = await api.getLocalVariableCollectionsAsync();
  const local = await api.getLocalVariablesAsync();
  const collections = {} as Record<string, VariableCollection>;
  const vars: Record<string, Variable> = {};
  for (const [key, names] of Object.entries(modes)) {
    const name = "RTM " + key;
    const group =
      groups.find((g) => g.name === name) || api.createVariableCollection(name);
    collections[key] = group;
    if (group.modes.length === 1)
      group.renameMode(group.defaultModeId, names[0]);
    names.forEach((mode, i) => {
      if (!group.modes[i]) group.addMode(mode);
      if (group.modes[i].name !== mode) throw Error("Mode conflict " + mode);
    });
  }
  for (const t of tokens) {
    const group = collections[t.group];
    const name = t.key.replace("-", "/");
    const variable =
      local.find(
        (v) => v.variableCollectionId === group.id && v.name === name,
      ) || api.createVariable(name, group, t.type);
    if (variable.resolvedType !== t.type) throw Error("Changed type " + name);
    variable.scopes = scopes(t.key, t.type);
    variable.setVariableCodeSyntax("WEB", "var(--" + t.key + ")");
    variable.description = t.values.join(" · ");
    vars[t.key] = variable;
  }
  for (const t of tokens)
    t.values.forEach((v, i) => {
      const ref = /^var\(--([\w-]+)\)$/.exec(v)?.[1];
      vars[t.key].setValueForMode(
        collections[t.group].modes[i].modeId,
        ref ? api.createVariableAlias(vars[ref]) : literal(v, i),
      );
    });
  // A nested SVG must inherit CSS currentColor even after an instance swap.
  const inkName = "RTM Icon context";
  const inkGroup =
    groups.find((g) => g.name === inkName) ||
    api.createVariableCollection(inkName);
  collections.Icon = inkGroup;
  const ink =
    local.find(
      (v) =>
        v.variableCollectionId === inkGroup.id && v.name === "currentColor",
    ) || api.createVariable("currentColor", inkGroup, "COLOR");
  ink.scopes = ["SHAPE_FILL"];
  ink.setVariableCodeSyntax("WEB", "currentColor");
  vars.currentColor = ink;
  for (const [i, key] of [
    "text-high-contrast",
    "background-main",
    "text-on-accent",
  ].entries()) {
    const mode = ["Default", "Inverted", "Accent"][i];
    if (!inkGroup.modes[i]) inkGroup.addMode(mode);
    const id = inkGroup.modes[i].modeId;
    inkGroup.renameMode(id, mode);
    ink.setValueForMode(id, api.createVariableAlias(vars[key]));
  }
  const existing = await figma.getLocalTextStylesAsync();
  const styles: Record<string, TextStyle> = {};
  const ref = (css: string) => css.slice(6, -1);
  function value(key: string): string {
    const raw = tokens.find((t) => t.key === key)!.values[0];
    return raw.startsWith("var(") ? value(ref(raw)) : raw;
  }
  const recipes: Record<string, Record<string, string>> = {
    Button: c.button,
    Field: c.field,
    Tag: c.tag,
    Heading: c.title,
    Body: {
      "font-family": "var(--ff-body)",
      "font-size": "var(--font-size-regular)",
      "line-height": "var(--lh-body)",
    },
    Display: {
      "font-family": "var(--ff-heading)",
      "font-size": "var(--font-size-heading-xl)",
      "font-weight": "var(--fw-bold)",
      "line-height": "var(--lh-display)",
    },
  };
  for (const [label, r] of Object.entries(recipes)) {
    const name = "RTM/" + label;
    const family = ref(r["font-family"]),
      size = r["font-size"],
      weight = ref(r["font-weight"] || "var(--fw-regular)");
    const style =
      r["font-style"] === "italic"
        ? "Italic"
        : (
            {
              "400": "Regular",
              "600": "SemiBold",
              "700": "Bold",
              "800": "ExtraBold",
            } as Record<string, string>
          )[value(weight)];
    const fontName = { family: value(family), style };
    await figma.loadFontAsync(fontName);
    const s = existing.find((x) => x.name === name) || figma.createTextStyle();
    styles[label] = s;
    s.name = name;
    s.fontName = fontName;
    s.fontSize = px(size.startsWith("var(") ? value(ref(size)) : size);
    const line = r["line-height"];
    s.lineHeight = {
      unit: "PERCENT",
      value: 100 * Number(line.startsWith("var(") ? value(ref(line)) : line),
    };
    s.setBoundVariable("fontFamily", vars[family]);
    if (style !== "Italic") s.setBoundVariable("fontWeight", vars[weight]);
    if (size.startsWith("var("))
      s.setBoundVariable("fontSize", vars[ref(size)]);
  }
  const name = "RTM/Connect widget";
  const shadow =
    (await figma.getLocalEffectStylesAsync()).find((s) => s.name === name) ||
    figma.createEffectStyle();
  shadow.name = name;
  shadow.effects = c.shadow.map(([y, radius, spread, a]) => ({
    type: "DROP_SHADOW",
    color: { r: 0, g: 0, b: 0, a },
    offset: { x: 0, y },
    radius,
    spread,
    visible: true,
    blendMode: "NORMAL",
  }));
  return { vars, collections, styles, shadow, ref, value };
}
