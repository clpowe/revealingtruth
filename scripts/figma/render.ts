import type { Recipe, Spec } from "./schema.ts";
type Parent = FrameNode | ComponentNode | ComponentSetNode;
type Owner = ComponentNode | ComponentSetNode;

export async function render(
  batch: number,
  recipes: (Recipe & { source: string })[],
  svg: Record<string, string>,
) {
  const page = figma.root.children.find(
    (p) => p.getSharedPluginData("rtm", "library") === "1",
  );
  if (!page) throw Error("Run sync.js first");
  if (page.id !== figma.currentPage.id) await figma.setCurrentPageAsync(page);
  const api = figma.variables;
  const groups = await api.getLocalVariableCollectionsAsync();
  const theme = groups.find((g) => g.name === "RTM Theme")!;
  const vars: Record<string, Variable> = {};
  for (const v of await api.getLocalVariablesAsync())
    if (
      groups.some(
        (g) => g.id === v.variableCollectionId && g.name.startsWith("RTM "),
      )
    )
      vars[v.name.replace("/", "-")] = v;
  const styles: Record<string, TextStyle> = {};
  for (const s of await figma.getLocalTextStylesAsync())
    if (s.name.startsWith("RTM/")) {
      styles[s.name.slice(4)] = s;
      await figma.loadFontAsync(s.fontName);
    }
  function paint(key: string, consumer: SceneNode = board) {
    if (!vars[key]) throw Error("Unknown paint " + key);
    const { r, g, b } = vars[key].resolveForConsumer(consumer).value as RGBA;
    return api.setBoundVariableForPaint(
      { type: "SOLID", color: { r, g, b } },
      "color",
      vars[key],
    );
  }
  const shadow = (await figma.getLocalEffectStylesAsync()).find(
    (s) => s.name === "RTM/Connect widget",
  );
  const key = (n: SceneNode) => n.getSharedPluginData("rtm", "key");
  const find = (parent: Parent | PageNode, id: string) =>
    parent.children.find((n) => key(n) === id);
  const touched: string[] = [];
  const uploads: { path: string; id: string }[] = [];
  function own<T extends SceneNode>(
    parent: Parent | PageNode,
    id: string,
    make: () => T,
  ): T {
    let n = find(parent, id) as T | undefined;
    if (!n) {
      n = make();
      parent.appendChild(n);
      n.setSharedPluginData("rtm", "key", id);
    }
    n.name = id;
    touched.push(n.id);
    return n;
  }
  const defaults = new Set<string>();
  function prop(owner: Owner, name: string, initial: string | boolean) {
    const id =
      Object.keys(owner.componentPropertyDefinitions).find(
        (k) => k.split("#")[0] === name,
      ) ||
      owner.addComponentProperty(
        name,
        typeof initial === "boolean" ? "BOOLEAN" : "TEXT",
        initial,
      );
    if (
      !defaults.has(id) &&
      owner.componentPropertyDefinitions[id].defaultValue !== initial
    )
      owner.editComponentProperty(id, { defaultValue: initial });
    defaults.add(id);
    return id;
  }
  const images = new Map<string, string>();
  const crops: {
    node: FrameNode | ComponentNode | InstanceNode;
    spec: Spec;
    hash: string;
  }[] = [];
  function collectImages(n: SceneNode) {
    const file = n.getSharedPluginData("rtm", "image");
    if (file && "fills" in n && Array.isArray(n.fills)) {
      const fill = n.fills.find((p) => p.type === "IMAGE");
      if (fill?.imageHash) images.set(file, fill.imageHash);
    }
    if (
      n.type === "FRAME" ||
      n.type === "COMPONENT" ||
      n.type === "COMPONENT_SET"
    )
      for (const c of n.children) collectImages(c);
  }
  for (const n of page.children)
    if ((n.type === "COMPONENT" || n.type === "COMPONENT_SET") && key(n))
      collectImages(n);
  function fade(stops: number[][], side = false): GradientPaint {
    return {
      type: "GRADIENT_LINEAR",
      gradientTransform: side
        ? [
            [1, 0, 0],
            [0, 1, 0],
          ]
        : [
            [0, 1, 0],
            [-1, 0, 1],
          ],
      gradientStops: stops.map(([position, a]) => ({
        position,
        color: { r: 0, g: 0, b: 0, a },
      })),
    };
  }
  function photo(n: ComponentNode | FrameNode | InstanceNode, s: Spec) {
    const path = s.image!;
    const hash = images.get(path);
    n.setSharedPluginData("rtm", "image", path);
    if (!hash) {
      n.fills = [paint("border-subtle", n)];
      uploads.push({ path, id: n.id });
    } else crops.push({ node: n, spec: s, hash });
  }
  async function applyImages() {
    for (const { node: n, spec: s, hash } of crops.splice(0)) {
      let fill: ImagePaint = {
        type: "IMAGE",
        imageHash: hash,
        scaleMode: "FILL",
      };
      if (s.focus) {
        const { width, height } = await figma
          .getImageByHash(hash)!
          .getSizeAsync();
        const ratio = (n.width * height) / (n.height * width);
        const x = Math.min(ratio, 1),
          y = Math.min(1 / ratio, 1);
        fill = {
          ...fill,
          scaleMode: "CROP",
          imageTransform: [
            [x, 0, (1 - x) * s.focus[0]],
            [0, y, (1 - y) * s.focus[1]],
          ],
        };
      }
      const layers: Paint[] = [fill];
      if (s.gradient === "campus")
        layers.push(
          fade(
            [
              [0, 1],
              [0.06, 1],
              [0.2, 0.86],
              [0.44, 0.35],
              [0.78, 0.15],
              [1, 0.33],
            ],
            true,
          ),
        );
      else if (s.dark && s.name !== "SermonPlayer" && s.children?.length)
        layers.push(
          fade([
            [0, 0],
            [0.5, 0.2],
            [1, 0.75],
          ]),
        );
      n.fills = layers;
    }
  }
  function frame(n: FrameNode | ComponentNode, s: Spec) {
    n.layoutMode = s.row ? "HORIZONTAL" : "VERTICAL";
    n.primaryAxisAlignItems = s.justify || "MIN";
    n.counterAxisAlignItems = s.align || (s.row ? "CENTER" : "MIN");
    n.layoutSizingHorizontal = "HUG";
    n.layoutSizingVertical = "HUG";
    if (s.dark !== undefined)
      n.setExplicitVariableModeForCollection(
        theme,
        theme.modes[s.dark ? 1 : 0].modeId,
      );
    n.clipsContent = s.clip ?? false;
    const [py, px] = Array.isArray(s.pad) ? s.pad : [s.pad || 0, s.pad || 0];
    const dims = {
      paddingTop: py,
      paddingBottom: py,
      paddingLeft: px,
      paddingRight: px,
      itemSpacing: s.gap || 0,
      cornerRadius: s.radius || 0,
    };
    for (const k of Object.keys(dims) as (keyof typeof dims)[]) {
      const v = dims[k];
      if (typeof v === "string") {
        if (!vars[v]) throw Error("Unknown dimension " + v);
        n.setBoundVariable(k, vars[v]);
      } else {
        n.setBoundVariable(k, null);
        n[k] = v;
      }
    }
    if (s.image) photo(n, s);
    else n.fills = s.bg && s.bg !== "transparent" ? [paint(s.bg, n)] : [];
    if (s.gradient === true)
      n.fills = [
        fade([
          [0, 0],
          [1, 0.85],
        ]),
      ];
    if (s.tint !== undefined)
      n.fills = [
        {
          type: "SOLID",
          color: paint("text-high-contrast", n).color,
          opacity: s.tint,
        },
      ];
    if (s.name === "LiveDot")
      n.effects = [
        {
          type: "DROP_SHADOW",
          color: { ...paint("background-accent", n).color, a: 0.35 },
          offset: { x: 0, y: 0 },
          spread: 4,
          radius: 0,
          visible: true,
          blendMode: "NORMAL",
        },
      ];
    else if (s.ring)
      n.effects = [
        {
          type: "DROP_SHADOW",
          color: { ...paint("background-main", n).color, a: 1 },
          offset: { x: 0, y: 0 },
          spread: 2,
          radius: 0,
          visible: true,
          blendMode: "NORMAL",
        },
        {
          type: "DROP_SHADOW",
          color: { ...paint("text-high-contrast", n).color, a: 1 },
          offset: { x: 0, y: 0 },
          spread: 4,
          radius: 0,
          visible: true,
          blendMode: "NORMAL",
        },
      ];
    else n.effects = [];
    n.strokes = s.border ? [paint(s.border, n)] : [];
    if (s.border) {
      n.strokeAlign = "INSIDE";
      n.setBoundVariable("strokeWeight", vars["border-width-hairline"]);
      if (s.edge === "left") {
        n.strokeTopWeight = n.strokeBottomWeight = n.strokeRightWeight = 0;
        n.strokeLeftWeight = 1;
      } else if (s.edge === "block") {
        n.strokeLeftWeight = n.strokeRightWeight = 0;
        n.strokeTopWeight = n.strokeBottomWeight = 1;
      } else if (s.edge !== "all" && (s.border === "border-subtle" || s.edge)) {
        n.strokeLeftWeight = 0;
        n.strokeRightWeight = 0;
        if (s.edge === "bottom") n.strokeTopWeight = 0;
        else n.strokeBottomWeight = 0;
      }
    }
    if (typeof s.width === "number" || s.height)
      n.resize(
        typeof s.width === "number" ? s.width : n.width,
        s.height || n.height,
      );
    if (typeof s.width === "number") n.layoutSizingHorizontal = "FIXED";
    if (s.height) n.layoutSizingVertical = "FIXED";
    if (s.width === "fill") n.layoutSizingHorizontal = "FILL";
  }
  function accents(t: TextNode, s: Spec) {
    const base =
      s.instance === "ListBItem" ? 32 : (t.getRangeFontSize(0, 1) as number);
    for (const phrase of s.accents || []) {
      const start = t.characters.indexOf(phrase);
      if (start < 0) continue;
      const end = start + phrase.length;
      t.setRangeFontName(start, end, styles.Tag.fontName);
      t.setRangeFontSize(start, end, base * 1.1);
      if (s.accentColor) t.setRangeFills(start, end, [paint(s.accentColor, t)]);
    }
  }
  async function label(t: TextNode, s: Spec) {
    const style = styles[s.italic ? "Tag" : s.style || "Body"];
    await t.setTextStyleIdAsync(style.id);
    t.characters = s.text!;
    if (s.weight) {
      const font = {
        family: style.fontName.family,
        style: (
          {
            400: "Regular",
            500: "Medium",
            600: "SemiBold",
            700: "Bold",
            800: "ExtraBold",
            900: "Black",
          } as Record<number, string>
        )[s.weight],
      };
      await figma.loadFontAsync(font);
      t.fontName = font;
    }
    if (s.line) t.lineHeight = { unit: "PERCENT", value: s.line * 100 };
    t.letterSpacing = { unit: "PERCENT", value: (s.tracking || 0) * 100 };
    t.textAlignHorizontal = s.textAlign || "LEFT";

    t.textAutoResize = "WIDTH_AND_HEIGHT";
    if (s.size) t.fontSize = s.size;
    t.fills = [paint(s.color || "text-high-contrast", t)];
    if (s.accents) accents(t, s);
    if (s.width) {
      t.textAutoResize = "HEIGHT";
      if (s.width === "fill") t.layoutSizingHorizontal = "FILL";
      else t.resize(s.width, t.height);
    }
  }
  async function children(
    parent: FrameNode | ComponentNode,
    s: Spec,
    owner: Owner,
    path: string,
  ) {
    const names = new Set<string>();
    for (const child of s.children || []) {
      const name = child.name;
      if (names.has(name)) throw Error("Duplicate " + path + "/" + name);
      names.add(name);
      const prior = find(parent, name);
      const expected = child.instance
        ? "INSTANCE"
        : child.text !== undefined
          ? "TEXT"
          : "FRAME";
      if (prior && prior.type !== expected) prior.remove();

      let node: SceneNode;
      if (child.instance) {
        const source = find(page!, child.instance);
        if (
          !source ||
          (source.type !== "COMPONENT" && source.type !== "COMPONENT_SET")
        )
          throw Error("Missing " + child.instance);
        const main =
          source.type === "COMPONENT_SET" ? source.defaultVariant : source;
        const n = own(parent, name, () => main.createInstance());
        if (child.instance === "ConnectForm") {
          n.resetOverrides();
          n.setSharedPluginData("rtm", "key", name);
          n.name = name;
        }
        const props: Record<string, string | boolean> = {};
        for (const [p, v] of Object.entries(child.props || {})) {
          const id = Object.keys(n.componentProperties).find(
            (k) => k.split("#")[0] === p,
          );
          if (!id) throw Error("Invalid property " + child.instance + " " + p);
          props[id] = v;
        }
        if (Object.keys(props).length) n.setProperties(props);
        if (typeof child.width === "number" || child.height)
          n.resize(
            typeof child.width === "number" ? child.width : n.width,
            child.height ||
              (child.instance === "ConnectForm" ? main.height : n.height),
          );
        if (child.accents) {
          const title = n.findOne(
            (x) => x.type === "TEXT" && x.name === "Title",
          );
          if (title?.type === "TEXT") accents(title, child);
        }
        if (child.archive) archive(n);
        if (child.image) photo(n, child);
        if (child.width === "fill") n.layoutSizingHorizontal = "FILL";
        node = n;
      } else if (child.text !== undefined) {
        const t = own(parent, name, () => figma.createText());
        const rich = child.accents?.length && owner.type === "COMPONENT_SET";
        if (rich) t.componentPropertyReferences = {};
        await label(t, child);
        if (!child.textAlign && s.align === "CENTER" && !s.row)
          t.textAlignHorizontal = "CENTER";
        if (!rich)
          t.componentPropertyReferences = {
            characters: prop(owner, path + name, child.text),
          };
        node = t;
      } else if (child.svg) {
        const raw =
          svg[child.svg] ||
          (child.svg.endsWith(".svg")
            ? page!.getSharedPluginData("rtm", child.svg)
            : child.svg);
        if (!raw) throw Error("Run the SVG asset scripts first");
        const previous = find(parent, name);
        if (
          previous &&
          previous.getSharedPluginData("rtm", "source") !== child.svg
        )
          previous.remove();
        const icon = own(parent, name, () => {
          return figma.createNodeFromSvg(
            raw.replace(/currentColor/g, "#000000"),
          );
        });
        icon.setSharedPluginData("rtm", "source", child.svg);
        if (
          typeof child.width === "number" &&
          Math.abs(icon.width - child.width) > 0.01
        )
          icon.rescale(child.width / icon.width);
        if (child.name === "Back")
          icon.relativeTransform = [
            [-1, 0, icon.width],
            [0, 1, 0],
          ];
        if (raw.includes("currentColor"))
          for (const v of icon.findAllWithCriteria({ types: ["VECTOR"] })) {
            if (Array.isArray(v.strokes) && v.strokes.length)
              v.strokes = [paint(child.color || "text-high-contrast", v)];
            if (Array.isArray(v.fills) && v.fills.length)
              v.fills = [paint(child.color || "text-high-contrast", v)];
          }
        node = icon;
      } else {
        const n = own(parent, name, () => figma.createFrame());
        frame(n, child);
        await children(n, child, owner, path + name + " / ");
        node = n;
      }
      if (child.at) {
        node.layoutPositioning = "ABSOLUTE";
        node.x = child.at[0];
        node.y = child.at[1];
        if (child.name === "Current week" && node.type === "FRAME") {
          node.resize(parent.width + 6, parent.height + 6);
          node.strokeAlign = "CENTER";
          node.setBoundVariable("strokeWeight", vars["border-width-2"]);
          node.constraints = { horizontal: "STRETCH", vertical: "STRETCH" };
        }
      }
      if (child.opacity !== undefined) node.opacity = child.opacity;
      if (parent.children[names.size - 1]?.id !== node.id)
        parent.insertChild(names.size - 1, node);
      if (child.toggle)
        node.componentPropertyReferences = {
          ...node.componentPropertyReferences,
          visible: prop(owner, child.toggle, true),
        };
    }
    // Only reconcile recipe-owned children of this managed parent.
    for (const old of parent.children)
      if (key(old) && !names.has(key(old))) old.remove();
    if (typeof s.width === "number") {
      parent.layoutSizingHorizontal = "FIXED";
      parent.resize(s.width, s.height || parent.height);
      if (!s.height) parent.layoutSizingVertical = "HUG";
    }
  }
  function archive(grid: InstanceNode) {
    const weeks = grid
      .findAllWithCriteria({ types: ["FRAME"] })
      .filter((f) => /^Week [0-9]+$/.test(f.name))
      .map((f) => ({ label: f.name, service: f.parent!.name }));
    for (const item of weeks) {
      const row = grid.findOne(
        (x) =>
          x.type === "FRAME" &&
          x.name === item.label &&
          x.parent?.name === item.service,
      );
      if (row?.type !== "FRAME") throw Error("Missing week " + item.label);
      const match = /^Week (\d+)$/.exec(row.name);
      if (!match) continue;
      const week = Number(match[1]);
      const sunday = row.parent?.name === "Sun & special";
      const current = week === 36;
      row.fills =
        current || (week === 37 && sunday)
          ? [paint(current && sunday ? "background-accent" : "text-main", row)]
          : [
              {
                type: "SOLID",
                color: paint("text-high-contrast", row).color,
                opacity: 0.08,
              },
            ];
      row.strokes = [];
      row.effects = [];
      for (const dot of row.children)
        if (dot.name === "Dot") dot.visible = false;
    }
  }
  const title = [
    "",
    "Essentials",
    "Directory rows",
    "Collections",
    "Campus and hero",
    "Navigation and events",
    "Sermons",
  ][batch];
  const board = own(page, "RTM · 0" + batch + " / " + title, () =>
    figma.createFrame(),
  );
  // Stack the review boards and their masters in separate columns.
  let top = 1800;
  for (const node of page.children) {
    const previous = Number(node.getSharedPluginData("rtm", "batch"));
    if (previous > 0 && previous < batch)
      top = Math.max(top, Math.ceil(node.y + node.height + 220));
  }
  board.setSharedPluginData("rtm", "batch", String(batch));
  board.x = 0;
  board.y = top;
  frame(board, {
    name: title,
    dark: false,
    pad: 56,
    gap: 36,
    bg: "background-main",
  });
  await label(
    own(board, "Title", () => figma.createText()),
    {
      name: "Title",
      text: "0" + batch + "    /    " + title,
      style: "Display",
    },
  );
  const owners: Record<string, string> = {};
  let y = board.y;
  for (const r of recipes) {
    const entries = Object.entries(r.variants || { [r.name]: r.root! });
    const owner: Owner = r.variants
      ? own(page, r.name, () => {
          const nodes = entries.map(([name]) =>
            own(page, r.name + " / " + name, () => figma.createComponent()),
          );
          nodes.forEach((n, i) => {
            n.name = entries[i][0];
            n.setSharedPluginData("rtm", "key", n.name);
          });
          return figma.combineAsVariants(nodes, page);
        })
      : own(page, r.name, () => figma.createComponent());
    owner.setSharedPluginData("rtm", "batch", String(batch));
    owner.x = 1900;
    owner.y = y;
    owner.description = r.source;
    owners[r.name] = owner.id;
    const block = own(board, r.name, () => figma.createFrame());
    frame(block, { name: r.name, gap: 20 });
    await label(
      own(block, "Name", () => figma.createText()),
      { name: "Name", text: r.name, style: "Heading", color: "text-brand" },
    );
    let offset = 32,
      max = 0;
    for (const [name, s] of entries) {
      const main =
        owner.type === "COMPONENT_SET"
          ? own(owner, name, () => figma.createComponent())
          : owner;
      frame(main, s);
      await children(main, s, owner, "");
      await applyImages();
      if (shadow && r.name === "ConnectWidget" && name === "State=Open")
        await main.setEffectStyleIdAsync(shadow.id);
      if (owner.type === "COMPONENT_SET") {
        main.x = 32;
        main.y = offset;
        offset += main.height + 32;
        max = Math.max(max, main.width);
      }
      const preview = own(block, name, () => main.createInstance());
      preview.resetOverrides();
      preview.setSharedPluginData("rtm", "key", name);
      preview.name = name;
      if (r.variants) {
        const overrides: Record<string, string> = {};
        function samples(spec: Spec, prefix: string) {
          for (const child of spec.children || []) {
            if (child.text !== undefined && !child.accents?.length)
              overrides[prop(owner, prefix + child.name, child.text)] =
                child.text;
            else if (child.children)
              samples(child, prefix + child.name + " / ");
          }
        }
        samples(s, "");
        if (Object.keys(overrides).length) preview.setProperties(overrides);
      }
      if (preview.width !== main.width || preview.height !== main.height)
        preview.resize(main.width, main.height);
    }
    if (
      owner.type === "COMPONENT_SET" &&
      owner.children.length !== entries.length
    )
      throw Error("Review stale variants in " + r.name);
    if (owner.type === "COMPONENT_SET") {
      owner.resize(max + 64, offset);
      owner.fills = [paint("background-main")];
    }
    y += owner.height + 100;
  }

  if (board.height > 6900 || board.width > 1800 || y - board.y > 7000)
    throw Error("Batch exceeded its canvas allocation");
  return {
    owners,
    review: board.id,
    top,
    dimensions: [board.width, board.height],
    uploads,
    touched,
  };
}
