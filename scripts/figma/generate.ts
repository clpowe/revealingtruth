import { foundations, px } from "./foundations.ts";
import type { Data } from "./extract.ts";
type Container = FrameNode | ComponentNode | ComponentSetNode;
type Owner = ComponentNode | ComponentSetNode;
export async function generate(data: Data) {
  const managed = figma.root.children.filter(
    (p) => p.getSharedPluginData("rtm", "library") === "1",
  );
  if (managed.length > 1) throw Error("Multiple generated library pages");
  const page = managed[0] || figma.currentPage;
  if (page.id !== figma.currentPage.id) await figma.setCurrentPageAsync(page);
  if (
    !managed.length &&
    page.children.length &&
    !page.children.some((n) => n.getSharedPluginData("rtm", "key") === "Button")
  )
    throw Error("Start on an empty page");
  page.setSharedPluginData("rtm", "library", "1");
  if (!page.children.length && page.name === "Page 1")
    page.name = "Revealing Truth · Library";
  const { vars, collections, styles, shadow, ref, value } =
    await foundations(data);
  const c = data.components;
  const ids: string[] = [];
  function paint(key: string, consumer: SceneNode | undefined = undefined) {
    if (!vars[key]) throw Error("Missing color " + key);
    const { r, g, b } = vars[key].resolveForConsumer(
      consumer ?? page.children[0],
    ).value as RGBA;
    return figma.variables.setBoundVariableForPaint(
      { type: "SOLID", color: { r, g, b } },
      "color",
      vars[key],
    );
  }
  function item<T extends SceneNode>(
    parent: Container | PageNode,
    key: string,
    create: () => T,
  ): T {
    let n = parent.children.find(
      (x) => x.getSharedPluginData("rtm", "key") === key,
    ) as T | undefined;
    if (!n) {
      n = create();
      parent.appendChild(n);
      n.setSharedPluginData("rtm", "key", key);
    }
    n.name = key;
    ids.push(n.id);
    return n;
  }
  function layout(n: Container, vertical = false, gap = 0) {
    n.layoutMode = vertical ? "VERTICAL" : "HORIZONTAL";
    n.primaryAxisSizingMode = "AUTO";
    n.counterAxisSizingMode = "AUTO";
    n.counterAxisAlignItems = vertical ? "MIN" : "CENTER";
    n.primaryAxisAlignItems = "CENTER";
    n.itemSpacing = gap;
    n.fills = [];
    n.clipsContent = false;
    n.strokesIncludedInLayout = false;
  }
  function pad(n: Container, y: number, x = y) {
    n.paddingTop = n.paddingBottom = y;
    n.paddingLeft = n.paddingRight = x;
  }
  function property(
    owner: Owner,
    name: string,
    type: "BOOLEAN" | "TEXT" | "INSTANCE_SWAP",
    initial: string | boolean,
  ) {
    return (
      Object.keys(owner.componentPropertyDefinitions).find(
        (k) => k.split("#")[0] === name,
      ) || owner.addComponentProperty(name, type, initial)
    );
  }
  async function text(
    parent: Container,
    key: string,
    label: string,
    style: string,
    color = "text-high-contrast",
    owner?: Owner,
  ) {
    const t = item(parent, key, () => figma.createText());
    await t.setTextStyleIdAsync(styles[style].id);
    t.characters = label;
    t.textAutoResize = "WIDTH_AND_HEIGHT";
    t.fills = [paint(color, t)];
    if (owner)
      t.componentPropertyReferences = {
        characters: property(owner, key, "TEXT", label),
      };
    return t;
  }
  // Figma resets the instance's shared data to the master's key as well.
  function resetSample(n: InstanceNode) {
    const key = n.getSharedPluginData("rtm", "key");
    n.resetOverrides();
    n.setSharedPluginData("rtm", "key", key);
    n.name = key;
  }
  function instance(parent: Container, key: string, main: ComponentNode) {
    const n = item(parent, key, () => main.createInstance());
    return n;
  }
  const owners: Record<string, Owner> = {};
  function main(name: string, x: number, y: number) {
    const n = item(page, name, () => figma.createComponent());
    n.x = x;
    n.y = y;
    layout(n);
    owners[name] = n;
    return n;
  }
  function family(
    name: keyof typeof c.families,
    x: number,
    y: number,
    cols: number,
  ) {
    const axes = Object.entries(c.families[name]);
    const names = axes.reduce(
      (names, [axis, values]) =>
        names.flatMap((p) =>
          values.map((v) => p + (p ? ", " : "") + axis + "=" + v),
        ),
      [""],
    );
    const set = item(page, name, () => {
      const variants = names.map((key) => {
        const n = figma.createComponent();
        n.name = key;
        n.setSharedPluginData("rtm", "key", key);
        return n;
      });
      return figma.combineAsVariants(variants, page);
    });
    owners[name] = set;
    set.x = x;
    set.y = y;
    set.fills = [paint("background-main")];
    set.clipsContent = false;
    const nodes = names.map((key) => {
      const n = item(set, key, () => figma.createComponent());
      layout(n);
      return n;
    });
    if (nodes.length !== set.children.length)
      throw Error("Review obsolete variants of " + name);
    function arrange() {
      let top = 32;
      for (let i = 0; i < nodes.length; i += cols) {
        const row = nodes.slice(i, i + cols);
        let left = 32;
        for (const n of row) {
          n.x = left;
          n.y = top;
          left += n.width + 32;
        }
        top += Math.max(...row.map((n) => n.height)) + 32;
      }
      set.resize(Math.max(...nodes.map((n) => n.x + n.width)) + 32, top);
    }
    return { set, nodes, arrange };
  }
  const icons: ComponentNode[] = [];
  for (const [key, svg] of Object.entries(c.icons)) {
    const icon = main("Icon/" + key, 1320 + icons.length * 120, 0);
    // Reimport only changed source paths.
    if (icon.getSharedPluginData("rtm", "svg") !== svg) {
      const graphic = figma.createNodeFromSvg(svg);
      graphic.rescale(14 / graphic.width);
      for (const vector of graphic.findAllWithCriteria({ types: ["VECTOR"] }))
        vector.fills = [paint("text-high-contrast")];
      const prior = icon.children.find((n) => n.name === "Glyph");
      graphic.name = "Glyph";
      icon.appendChild(graphic);
      prior?.remove();
      icon.setSharedPluginData("rtm", "svg", svg);
    }
    for (const v of icon.findAllWithCriteria({ types: ["VECTOR"] }))
      v.fills = [paint("currentColor")];
    icons.push(icon);
  }
  const tag = main("Tag", 1750, 0);
  tag.fills = [paint("text-high-contrast")];
  tag.setBoundVariable("cornerRadius", vars[ref(c.tag["border-radius"])]);
  const [ty, tx] = c.tag.padding
    .split(" ")
    .map((v) => px(v, styles.Tag.fontSize));
  pad(tag, ty, tx);
  await text(tag, "Label", "connect", "Tag", "background-main", tag);
  const buttons = family("Button", 1320, 120, 2);
  const [by, bx] = c.button.padding
    .split(" ")
    .map((v) => px(v, styles.Button.fontSize));
  for (const n of buttons.nodes) {
    const circle = n.name.includes("circle"),
      outline = n.name.includes("outline"),
      accent = n.name.includes("accent");
    const fg = accent
      ? ref(c.accent["--button-color"])
      : outline
        ? ref(c.outline["--button-color"])
        : "background-main";
    n.fills = outline
      ? []
      : [
          paint(
            accent
              ? ref(c.accent["--button-background"])
              : "text-high-contrast",
          ),
        ];
    n.strokes = outline ? [paint(circle ? "border-subtle" : fg)] : [];
    n.strokeAlign = "INSIDE";
    n.setBoundVariable(
      "strokeWeight",
      vars[circle ? "border-width-hairline" : "border-width-2"],
    );
    n.setBoundVariable("cornerRadius", vars[ref(c.button["border-radius"])]);
    if (circle) {
      n.primaryAxisSizingMode = n.counterAxisSizingMode = "FIXED";
      n.resize(px(c.circle["inline-size"]), px(c.circle["block-size"]));
      const icon = instance(n, "Icon", icons[0]);
      icon.componentPropertyReferences = {
        visible: property(buttons.set, "Show icon", "BOOLEAN", true),
        mainComponent: property(
          buttons.set,
          "Icon",
          "INSTANCE_SWAP",
          icons[0].id,
        ),
      };
      const arrow = await text(n, "Arrow", "→", "Button", fg, buttons.set);
      arrow.componentPropertyReferences = {
        ...arrow.componentPropertyReferences,
        visible: property(buttons.set, "Show arrow", "BOOLEAN", false),
      };
      arrow.fontSize = 17;
      n.setExplicitVariableModeForCollection(
        collections.Icon,
        collections.Icon.modes[accent ? 2 : outline ? 0 : 1].modeId,
      );
      for (const v of icon.findAllWithCriteria({ types: ["VECTOR"] }))
        v.fills = [paint("currentColor")];
    } else {
      const border = px(value("border-width-2"));
      pad(n, by + border, bx + border);
      await text(n, "Label", "Send", "Button", fg, buttons.set);
    }
  }
  buttons.arrange();
  const fields = family("Field", 1320, 550, 3);
  for (const n of fields.nodes) {
    const area = n.name.includes("True"),
      focus = n.name.includes("Focus");
    n.fills = [paint("background-main")];
    n.strokes = [
      paint(
        focus
          ? "text-high-contrast"
          : n.name.includes("Hover")
            ? "text-main"
            : "border-subtle",
      ),
    ];
    n.strokeAlign = "INSIDE";
    n.setBoundVariable("strokeWeight", vars["border-width-hairline"]);
    n.setBoundVariable(
      "cornerRadius",
      vars[ref((area ? c.area : c.field)["border-radius"])],
    );
    const [y, x] = c.field.padding
      .split(" ")
      .map((v) => px(v, styles.Field.fontSize));
    pad(
      n,
      (area ? px(c.area["padding-block"], styles.Field.fontSize) : y) + 1,
      x + 1,
    );
    n.primaryAxisAlignItems = "MIN";
    n.primaryAxisSizingMode = "FIXED";
    n.counterAxisAlignItems = "MIN";
    n.resize(320, n.height);
    if (area) {
      n.minHeight = px(c.area["min-block-size"]);
      n.counterAxisSizingMode = "FIXED";
      n.resize(
        320,
        Math.max(
          px(c.area["min-block-size"]),
          styles.Field.fontSize * 4 * 1.2 + 2 * n.paddingTop,
        ),
      );
    }
    await text(n, "Placeholder", "Name", "Field", "text-main", fields.set);
    if (focus) {
      const ring = item(n, "Focus ring", () => figma.createRectangle());
      ring.layoutPositioning = "ABSOLUTE";
      ring.fills = [];
      ring.strokes = [paint("focus-ring")];
      ring.setBoundVariable("strokeWeight", vars["border-width-2"]);
      ring.setBoundVariable(
        "cornerRadius",
        vars[ref((area ? c.area : c.field)["border-radius"])],
      );
      ring.x = ring.y = -5;
      ring.resize(n.width + 10, n.height + 10);
      ring.constraints = { horizontal: "STRETCH", vertical: "STRETCH" };
    }
  }
  fields.arrange();
  const checks = family("Checkbox", 1840, 120, 1);
  for (const n of checks.nodes) {
    const checked = n.name.includes("True");
    n.setBoundVariable("itemSpacing", vars[ref(c.checkbox.gap)]);
    const box = item(n, "Box", () => figma.createFrame());
    layout(box);
    box.primaryAxisSizingMode = box.counterAxisSizingMode = "FIXED";
    box.resize(px(c.box["inline-size"]), px(c.box["block-size"]));
    box.fills = [paint(checked ? "text-high-contrast" : "background-main")];
    box.strokes = [paint(checked ? "text-high-contrast" : "text-main")];
    box.strokeAlign = "INSIDE";
    box.setBoundVariable("strokeWeight", vars["border-width-hairline"]);
    box.setBoundVariable("cornerRadius", vars[ref(c.box["border-radius"])]);
    if (checked) {
      const tick = item(box, "Tick", () => figma.createVector());
      tick.vectorPaths = [
        {
          windingRule: "NONZERO",
          data:
            "M " +
            c.tick
              .slice(8, -1)
              .replace(/([\d.]+)%/g, (_, v) => String(Number(v) * 0.12))
              .split(",")
              .join(" L ") +
            " Z",
        },
      ];
      tick.fills = [paint("background-main")];
      tick.strokes = [];
    }
    const label = await text(
      n,
      "Label",
      "Remember me",
      "Field",
      "text-main",
      checks.set,
    );
    label.componentPropertyReferences = {
      ...label.componentPropertyReferences,
      visible: property(checks.set, "Show label", "BOOLEAN", true),
    };
  }
  checks.arrange();
  const forms = family("ConnectForm", 1320, 980, 2);
  for (const [i, n] of forms.nodes.entries()) {
    layout(n, true);
    n.setBoundVariable("itemSpacing", vars[ref(c.form.gap)]);
    n.counterAxisSizingMode = "FIXED";
    n.resize(352, n.height);
    n.setExplicitVariableModeForCollection(
      collections.Viewport,
      collections.Viewport.modes[2].modeId,
    );
    instance(n, "Tag", tag);
    const heading = await text(
      n,
      "Title",
      i ? "Thank you. We’ll be in touch." : "We’d love to meet you.",
      "Heading",
    );
    heading.fontSize = 32;
    const start = heading.characters.indexOf(i ? "We’ll" : "meet");
    heading.setRangeFontName(
      start,
      heading.characters.length - 1,
      styles.Tag.fontName,
    );
    heading.setRangeFontSize(start, heading.characters.length - 1, 35.2);
    heading.textAutoResize = "HEIGHT";
    heading.resize(352, heading.height);
    heading.layoutSizingHorizontal = "FILL";
    if (i)
      await text(
        n,
        "Note",
        "Your message reached our team.",
        "Field",
        "text-main",
      );
    else {
      for (const [j, label] of c.labels.entries()) {
        const field = instance(n, "Field " + j, fields.nodes[j === 3 ? 3 : 0]);
        resetSample(field);
        field.setProperties({
          [property(fields.set, "Placeholder", "TEXT", "Name")]: label,
        });
        const height = j === 3 ? 112 : 45.5;
        field.minHeight = height;
        field.layoutSizingVertical = "FIXED";
        field.resize(352, height);
        field.layoutSizingHorizontal = "FILL";
      }
      const submit = instance(n, "Submit", buttons.nodes[2]);
      submit.minHeight = 47.5;
      submit.layoutSizingVertical = "FIXED";
      submit.resize(352, 47.5);
      submit.layoutSizingHorizontal = "FILL";
    }
  }
  forms.arrange();
  for (const [key, n] of Object.entries(owners))
    n.description = "src/components/" + key.split("/")[0] + ".astro";
  const review = item(page, "Revealing Truth Ministries", () =>
    figma.createFrame(),
  );
  review.x = review.y = 0;
  layout(review, true, 0);
  review.fills = [paint("background-main")];
  function group(
    parent: Container,
    key: string,
    vertical: boolean,
    gap: number,
  ) {
    const n = item(parent, key, () => figma.createFrame());
    layout(n, vertical, gap);
    return n;
  }
  const header = group(review, "Masthead", true, 20);
  header.setExplicitVariableModeForCollection(
    collections.Theme,
    collections.Theme.modes[1].modeId,
  );
  header.fills = [paint("background-main", header)];
  pad(header, 44, 48);
  await text(
    header,
    "Kicker",
    "RTM     /     DESIGN SYSTEM",
    "Button",
    "text-brand",
  );
  await text(header, "Name", "Revealing Truth Ministries", "Display");
  const swatches = group(header, "Palette", false, 6);
  for (const t of data.tokens.filter(
    (t) =>
      t.key.startsWith("clr-") &&
      !["clr-overlay", "clr-accent-400"].includes(t.key),
  )) {
    const chip = item(swatches, t.key, () => figma.createRectangle());
    chip.resize(84, 24);
    chip.fills = [paint(t.key, chip)];
    chip.strokes = [
      { type: "SOLID", color: { r: 1, g: 1, b: 1 }, opacity: 0.2 },
    ];
    chip.strokeAlign = "INSIDE";
  }
  const body = group(review, "Controls and forms", false, 64);
  body.counterAxisAlignItems = "MIN";
  pad(body, 48);
  const left = group(body, "Controls", true, 20);
  await text(left, "Actions", "Actions", "Heading");
  const row = group(left, "Buttons", false, 16);
  for (const i of [0, 2, 4])
    instance(row, buttons.nodes[i].name, buttons.nodes[i]);
  const glyphs = group(left, "Icon buttons", false, 16);
  for (const [j, i] of [1, 3, 5].entries()) {
    const glyph = instance(glyphs, buttons.nodes[i].name, buttons.nodes[i]);
    glyph.setProperties({
      [property(buttons.set, "Icon", "INSTANCE_SWAP", icons[0].id)]:
        icons[j].id,
    });
  }
  await text(left, "Inputs", "Fields and selection", "Heading");
  for (const [i, n] of fields.nodes.entries()) {
    const field = instance(left, n.name, n);
    field.setProperties({
      [property(fields.set, "Placeholder", "TEXT", "Name")]: [
        "Default",
        "Hover",
        "Focus",
      ][i % 3],
    });
  }
  const choices = group(left, "Options", false, 24);
  for (const [i, n] of checks.nodes.entries()) {
    const box = instance(choices, n.name, n);
    box.setProperties({
      [property(checks.set, "Label", "TEXT", "Remember me")]: i
        ? "Checked"
        : "Unchecked",
    });
  }
  const right = group(body, "Contact", true, 24);
  await text(right, "Form heading", "Connect form", "Heading");
  resetSample(instance(right, "Request", forms.nodes[0]));
  const dark = group(right, "Confirmation", true, 16);
  dark.setExplicitVariableModeForCollection(
    collections.Theme,
    collections.Theme.modes[1].modeId,
  );
  dark.fills = [paint("background-main", dark)];
  pad(dark, 28);
  dark.setBoundVariable("cornerRadius", vars["border-radius-3"]);
  resetSample(instance(dark, "Sent", forms.nodes[1]));
  const footer = group(review, "Typography", false, 32);
  pad(footer, 32, 48);
  footer.fills = [paint("background-accent")];
  await text(footer, "Heading font", "Archivo", "Heading", "text-on-accent");
  await text(
    footer,
    "Accent font",
    "Instrument Serif",
    "Tag",
    "text-on-accent",
  );
  await text(footer, "UI font", "DM Sans", "Button", "text-on-accent");
  header.layoutSizingHorizontal = footer.layoutSizingHorizontal = "FILL";

  for (const [name, properties] of Object.entries(c.properties)) {
    const defs = owners[name].componentPropertyDefinitions;
    for (const [key, type] of Object.entries(properties)) {
      if (
        !Object.keys(defs).some(
          (k) => k.split("#")[0] === key && defs[k].type === type,
        )
      )
        throw Error("Missing property " + name + "/" + key);
    }
  }
  if (new Set(ids).size !== ids.length) throw Error("Duplicate managed node");
  if (
    !(
      [
        "topLeftRadius",
        "topRightRadius",
        "bottomLeftRadius",
        "bottomRightRadius",
      ] as const
    ).every(
      (k) =>
        tag.boundVariables?.[k]?.id === vars[ref(c.tag["border-radius"])].id,
    ) ||
    !styles.Button.boundVariables?.fontSize
  )
    throw Error("Missing variable binding");
  return {
    review: review.id,
    ids,
    owners: Object.fromEntries(
      Object.entries(owners).map(([k, n]) => [k, n.id]),
    ),
    variables: Object.values(vars).map((v) => v.id),
    styles: Object.values(styles).map((s) => s.id),
    effect: shadow.id,
  };
}
