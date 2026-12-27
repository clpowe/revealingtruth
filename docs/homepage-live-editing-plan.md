# Plan: live editing of homepage content with EmDash

Status: wired end-to-end on branch `feat/homepage-live-editing` (hero + all remaining homepage sections, collections, components, cache tags, seed, and docs). Typecheck, unit tests, production build, and signed-out browser layout verified locally; signed-in Edit mode + publish/cache-purge verification remains in the browser. Based on EmDash 1.8.0 as installed.

## Goal

A signed-in editor opens the homepage, turns on Edit in the EmDash toolbar, clicks text or an image, changes it, and publishes. No code change or deploy.

## Done: hero

- `home` collection with one `home` entry, seeded in `seed/seed.json`.
- Headline is one `portableText` field. Italic text renders in the accent style.
- "Change poster" button in edit mode, since the poster sits under the scrim.
- `/` route cache tagged `home`.
- Vite optimizer exclusions for [emdash#5538](https://github.com/emdash-cms/emdash/issues/5538).

Still to verify:

- Edit, save draft, publish and cache purge.
- Pressing Enter in the headline. `HeadlineBlock` drops the paragraph wrapper, so two paragraphs are likely to run together.
- Whether inline save enforces required fields.

## What the toolbar can edit in place

| Field type | On click |
| --- | --- |
| `string`, `text` | Edit on the page |
| `portableText` | Rich editor on the page |
| `image` | Image picker popover |
| `file`, `repeater`, others | Opens the admin |

## Content model for the rest

Styled text follows the hero: one `portableText` field per block, italic for the accent. Short labels and plain sentences are `string` or `text` fields.

| Homepage section | Where it lives |
| --- | --- |
| Mission, "visit us", community, values intro, closing headline | `home` entry, one `portableText` field each |
| Section tags, scripture and citation, testimony | `home` entry, `string` or `text` fields |
| Media strip, testimony and values images, with alt text from the image | `home` entry, `image` fields |
| Core values (10) | New `values` collection: title (`portableText`), body, sort order |
| Ministries (4) | New `ministries` collection: title, link, code, sort order |
| Pastor cards | Existing `leaders` entries for name and photo, plus a short homepage blurb field |
| Campus cards | Existing `campuses` entries, annotated |

Stays in code: social links, giving link, button links, structured data.

Decisions made:

- **Values and ministries:** separate `values` and `ministries` collections so every item can be edited inline on the page.
- **Blank fields:** required CMS fields with no fallback text in code (`assertHomeContent` throws -> 500 page); optional images still fall back to bundled artwork.
- **Pastor wording:** reuse existing `leaders` entries with `homepage_blurb` and `homepage_order`, using each leader's `role` ("co-founder & overseer") as the single source of truth.

## Steps

1. **Verify the hero** with the list above.
2. **Share the accent style.** The `em` styling lives in `Hero.astro`. Move it where other sections can use it. Not every accent uses the brand colour.
3. **Try one statement.** `Statement` runs the tag and the text in one line. Check that rich text still flows after the tag, both published and with Edit on, before converting the others.
4. **Schema and seed.** Add the fields and collections to `seed/seed.json` with today's wording. Add the same to existing databases in the admin. Regenerate `emdash-env.d.ts`.
5. **Render from the CMS.** Replace hardcoded text in `index.astro`. Add an `edit` prop to a component only where a spread cannot reach the element.
6. **Lists.** Query `values`, `ministries` and the homepage leaders. Annotate list items, including campus cards.
7. **Caching.** Add `values`, `ministries` and `leaders` tags to the `/` route rule.
8. **Cleanup.** Remove the old `home` entry and hero fields from `pages` once the hero is verified.
9. **Docs.** Keep `docs/emdash.md` current.

## Checks

- `pnpm typecheck` and `pnpm test` pass.
- Signed out: no `data-emdash-ref` in the HTML and the page looks as intended.
- Signed in with Edit on: each text and image edits in place, and a draft is invisible to visitors until published.
- Publishing updates the cached page.
- Campus card links still navigate when Edit is off.

## Risks

- **Production is not cut over.** Live editing works locally or on staging until the cutover in `docs/emdash.md`.
- **Existing databases** need new collections and fields before the code is deployed.
- **Staging shares the media bucket with production.** Uploads from staging land there.
