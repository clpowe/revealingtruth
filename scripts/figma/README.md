# Revealing Truth design library

[Open the core components](https://www.figma.com/design/EZ0pVxnbr6Pobo1xeij1mK/?node-id=5-15). The Astro working tree is the source of truth. The generator covers all 33 visual Astro component files. SEO and posthog are excluded.

| Review in Figma | Masters and component sets |
| --- | --- |
| [Core](https://www.figma.com/design/EZ0pVxnbr6Pobo1xeij1mK/?node-id=5-15) | Button, Checkbox, ConnectForm, Field, Icon (three masters), Tag |
| [01 Essentials](https://www.figma.com/design/EZ0pVxnbr6Pobo1xeij1mK/?node-id=9-57) | Media, Milestone, Citation, Statement, MenuToggle |
| [02 Directory rows](https://www.figma.com/design/EZ0pVxnbr6Pobo1xeij1mK/?node-id=9-112) | ListAItem, ListBItem, ListCItem, SocialFollow, Ledger |
| [03 Collections](https://www.figma.com/design/EZ0pVxnbr6Pobo1xeij1mK/?node-id=10-123) | ListA, ListB, ListC, MediaStrip, Testimony |
| [04 Campus and hero](https://www.figma.com/design/EZ0pVxnbr6Pobo1xeij1mK/?node-id=10-238) | CampusHero, CampusGallery, CampusLeadership, CampusVisit, Hero |
| [05 Navigation and events](https://www.figma.com/design/EZ0pVxnbr6Pobo1xeij1mK/?node-id=10-406) | SiteHeader, SiteFooter, ConnectWidget, WeekGrid, WeekPanel |
| [06 Sermons](https://www.figma.com/design/EZ0pVxnbr6Pobo1xeij1mK/?node-id=10-920) | SermonPlayer, SermonArchive |

## Regenerate

Use Node 24. Install the website dependencies from the repository root with pnpm so the generator can read the same Video.js icons as the site. The generator has its own npm dependencies.

```sh
cd scripts/figma
npm ci
npm run build
npm run check
```

The build writes three manifests and the Figma scripts locally. The check compares the manifests against fresh extraction without overwriting them, type-checks the Plugin API, compiles the bundles and runs the tests. Include changed manifests alongside the source changes.

## Sync the existing file

1. Use Figma MCP with the file key in `code-connect.json`. Pass each generated script as the entire async function body to `use_figma`. Run `dist/sync.js` first for the core library, then run `dist/revealing-truth-logo.svg.js` to store the site logo on the library page. Finally run `dist/batch1.js` through `dist/batch6.js` in order. Batches reuse earlier masters, the Testimony logo, and the Media photograph.
2. Check the returned owner IDs against `code-connect.json`. Each batch returns its review frame and an uploads list. For each missing photograph, use Figma MCP `upload_assets` targeting the returned node ID. POST the matching local file from its repository-relative path with its image MIME type. For the recorded sermon, use the [poster referenced by the site](https://i.ytimg.com/vi_webp/s_ns8jEYAzk/maxresdefault.webp) with image/webp. Re-run that batch to bind overlays and verify an empty uploads list. Existing photos are reused by path. To replace an image at an unchanged path, upload it to its existing image node explicitly.
3. Inspect the review frames for clipping, contrast, missing images and nested instance overrides. Masters sit to the right. Run subsequent batches after any size change to reposition the boards. The scripts never publish the library. The local Code Connect map uses the Javascript category for Astro and requires an eligible plan to register.

The generator owns RTM collections, RTM styles and tagged layers. Keep manual experiments as separate instances. It reuses tagged nodes, removes obsolete tagged children inside managed compositions and resets generated review instances. Edit mixed-font headlines directly in their text layers to preserve the italic spans. Review renamed and removed assets manually. Back up the file before structural migrations.

## Source coverage and limits

- `extract.ts` reads global CSS with PostCSS, Astro font definitions, the component inventory, selected scoped styles, form labels and SVGs. `foundations.ts` creates aliases, web syntax, typography styles, a widget shadow and an icon context variable for currentColor. Theme and Viewport are independent. Fluid padding uses 390, 834 and 1440 px samples. The rem base is 16 px and the pill radius uses 9999.
- `generate.ts` builds core controls. `batch1.ts` through `batch6.ts` describe the additional editable compositions. `batches.ts` checks dependency order, asset paths and bundle sizes. `render.ts` creates the native components, variants, properties, nested instances and review boards. Edit these recipes when Astro markup or state axes change. Layouts and example copy are curated and do not automatically track every scoped CSS change.
- These are static examples at representative widths. Maps, gallery navigation, menus, video playback, form submission and transitions have no live behavior. The recorded sermon uses its YouTube poster. The live example uses a local worship photo. Service history and calendar cells are sample data. The navigation example uses text for partner links. The desktop comparison used the local Astro site at 1440 × 1000 px, including the Tampa location page for campus leadership. Archivo ExtraBold with adjusted tracking approximates the site's 125% font stretch. Fluid sizes are sampled.
