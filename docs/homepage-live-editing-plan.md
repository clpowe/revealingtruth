# Plan: live editing of homepage content with EmDash

Status: draft, not started. Based on EmDash 1.8.0 as installed.

## Goal

A signed-in editor opens the homepage, turns on Edit in the EmDash toolbar, clicks text or an image, changes it, and publishes. No code change or deploy.

## Where things stand

Already working:

- EmDash integration with `toolbar: "client"`, so public HTML stays cacheable and editors get a fresh `?_edit` render.
- `index.astro` loads `pages/home` and the `campuses` collection, and passes the entry to `BaseLayout`.

Gaps:

- Nearly all homepage text and images are hardcoded in `src/pages/index.astro`.
- `Hero` spreads the entry-level `homePage.edit`. The toolbar ignores entry-level refs on click, so nothing on the hero is editable. It needs field refs such as `homePage.edit.hero_poster`.
- Campus cards have no edit attributes.

## What the toolbar can edit in place

From `visual-editing/toolbar.ts` and `components/PortableText.astro`:

| Field type | On click |
| --- | --- |
| `string`, `text` | Edit on the page |
| `portableText` | Rich editor on the page |
| `image` | Image picker popover |
| `file` (hero videos), `repeater`, others | Opens the admin |

So each editable piece of text needs its own top-level field and its own element containing only that text.

## Content model

| Homepage section | Where it lives |
| --- | --- |
| Hero headline (before, accent, after), poster, videos | `pages` entry, or `home` collection (see below) |
| Mission, scripture and citation, "visit us", testimony, community, values intro, closing headline | Same entry, one field per text piece |
| Media strip, testimony and values images, with alt text from the image | Same entry, `image` fields |
| Core values (10) | New `values` collection: title before, accent, after, body, sort order |
| Ministries (4) | New `ministries` collection: title, link, code, sort order |
| Pastor cards | Existing `leaders` entries for name and photo, plus a short homepage blurb field |
| Campus cards | Existing `campuses` entries, annotated |

Stays in code: social links, giving link, button links, structured data.

**Decision 1: new `home` collection or more fields on `pages`.** Recommend a `home` collection with one entry. About 35 homepage fields on `pages` would also show on the Privacy page form. The existing hero fields move across.

**Decision 2: values and ministries as collections or repeaters.** Recommend collections. Repeaters can only be edited in the admin.

**Decision 3: blank fields.** The runbook says there is no built-in copy of CMS text. Recommend required fields for headings and body, and hiding optional elements when blank. Falling back to today's wording is the other option.

## Steps

1. **Prove the loop on one field.** Add the hero headline fields, annotate them, and check edit, save draft, publish and cache purge locally. Also check whether inline save enforces required fields, and what happens to line breaks.
2. **Hero image.** Give the poster its own edit target. Do not put the image ref on the whole `<section>`: clicks on the social links and pause button would open the image picker.
3. **Schema and seed.** Add the collections and fields to `seed/seed.json` with today's wording. Seeding runs only at setup, so add the same to existing local and staging databases with `emdash schema add-field` or a fresh setup. Regenerate `emdash-env.d.ts`.
4. **Render from the CMS.** Replace hardcoded text in `index.astro`. Add an optional `edit` prop to `Statement`, `Citation`, `Media`, `MediaStrip`, `Testimony`, `ListBItem` and `ListAItem` only where a spread cannot reach the element.
5. **Lists.** Query `values`, `ministries` and the homepage leaders. Annotate list items, including campus cards.
6. **Caching.** Add `home`, `values`, `ministries` and `leaders` tags to the `/` route rule.
7. **Docs.** Update `docs/emdash.md`: what the CMS controls, which changes take the page down, and how to edit.

## Checks

- `pnpm typecheck` and the existing tests pass.
- Signed out: no `data-emdash-ref` in the HTML and the page looks the same as today.
- Signed in with Edit on: each text and image edits in place, and a draft is invisible to visitors until published.
- Publishing updates the cached page.
- Campus card links still navigate when Edit is off.

## Risks

- **Production is not cut over.** `www.revealingtruth.org` was still on Wix as of December 21, 2026, so live editing works locally or on staging until the cutover in `docs/emdash.md`. Changing the schema before production setup means the seed covers it.
- **Staging shares the media bucket with production.** Uploads from staging land there.
- **Portable Text in dev.** An open EmDash issue ([#5538](https://github.com/emdash-cms/emdash/issues/5538)) reports rich text disappearing in `astro dev` with Edit on. Plain string fields avoid it.
- **Pastor wording differs.** The homepage says "overseeing pastor"; the leader entry says "co-founder & overseer". Pick one.

## Order of delivery

1. Steps 1 and 2 (hero), as a small first pull request.
2. Steps 3 to 7 for the rest of the page.
