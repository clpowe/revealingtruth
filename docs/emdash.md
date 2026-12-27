# EmDash runbook

EmDash 1.8.0 is the CMS pilot. It runs inside the `revealingtruth` Worker,
uses the `revealingtruth-prayer` D1 database (binding `PRAYER_DB`) and the
`revealingtruth-media` R2 bucket (binding `MEDIA`), as set in `astro.config.mjs`
and `wrangler.jsonc`.

## What the CMS controls

Managed in EmDash:

- Homepage: hero, mission, visit-us, testimony, community, values intro, closing
  CTA and optional photos (the `home` collection), core values (`values`),
  ministries (`ministries`), homepage pastor cards (`leaders` with
  `homepage_order` and `homepage_blurb`), and campus cards (`campuses`).
- `/privacy` (Pages > Privacy).
- `/locations/*` (campuses collection, including campus pastors and leaders).
- Campus leadership blocks.

Still in code, not the CMS:

- `src/config/locations.ts` drives the site header and `/about`, `/live`. A campus time or
  address change must be made both there and in the CMS.
- `src/config/campus-artwork.ts` supplies campus photos, and
  `src/config/hero-video.ts` the hero video, while those optional fields are
  blank in the CMS. Gallery captions and photo descriptions come with the photos.
  Bundled leader photos are matched by entry id, so a leader created in the admin
  needs an uploaded photo.
  St. Petersburg has no map image, so it needs one there before "rotates weekly"
  is turned off, or its page shows the error page.
- A new campus also needs a new option in the `code` field and artwork in
  `src/config/campus-artwork.ts`.

The wording of the dark banner near the bottom of each campus page is in the CMS.
Blank banner fields show a general Sunday invitation.

## When the CMS fails

There is no built-in copy of CMS text. If a query fails or required content is
missing, the homepage, `/privacy` and `/locations/*` show the error page
(`src/pages/500.astro`) with status 500, which is never cached. The cause is in
the Worker logs. It is a 500 and not a 404 so search engines treat it as
temporary and don't drop the page. A campus address that doesn't exist is a 404.

These therefore take pages down until they are put right:

- Unpublishing the Home entry, the Privacy page, all campuses, all core values,
  all ministries, or every leader shown on the homepage.
- Blanking any required text or rich-text field on the Home entry.
- Leaving a campus with no published pastors.
- Blanking the gathering label, an address line, latitude or longitude of a campus
  that doesn't rotate weekly.
- Turning off "rotates weekly" for a campus with no map image in
  `src/config/campus-artwork.ts`.

Hero video details: `docs/hero-video.md`.

## Local setup

1. `pnpm install`
2. `pnpm exec wrangler types` after changing bindings in `wrangler.jsonc`.
3. Put `EMDASH_ENCRYPTION_KEY` in `.dev.vars` for local runs. Do not commit it.
4. `pnpm dev`, then open `/_emdash/admin` and finish setup locally.

## Editing the homepage on the page

1. Sign in at `/_emdash/admin`, then open the homepage.
2. Turn on Edit in the EmDash toolbar.
3. Click any tag, statement, quote, core value, ministry row, campus card field,
   pastor card field, or standalone photo to edit it in place.
4. For styled headlines and statements (`portableText`), italic text renders in
   the accent style (brand colour on hero, community, values intro and closing
   CTA). Pressing Enter starts a new line cleanly.
5. Use "Change poster" (hero) and "Change photo" (testimony) to swap background
   images that sit behind the dark scrim. A playing hero video covers the poster.
6. Publish. Until then, visitors see the previous version.

Videos, ministry links (`href`), and leader homepage ordering (`homepage_order`)
are edited in the admin (see `docs/hero-video.md` for video details).

`astro.config.mjs` excludes two EmDash admin modules from Vite's optimizer so
rich text doesn't vanish in Edit mode under `pnpm dev`
(https://github.com/emdash-cms/emdash/issues/5538).

## Updating an existing site for full homepage live editing

Seeding only happens at setup. On a site that is already set up (such as staging
or production), add these schema changes and populate their entries **before**
deploying code that reads them, or `/` returns the 500 error page.

1. **`home` collection** — add the remaining homepage fields (all text/rich-text
   fields required; images optional with bundled fallbacks):

| Field | Type | Required |
| --- | --- | --- |
| `title` | string | yes |
| `headline` | portableText | yes |
| `hero_poster` | image | no |
| `hero_video_desktop` | file (`video/mp4`, `video/webm`) | no |
| `hero_video_mobile` | file (`video/mp4`, `video/webm`) | no |
| `mission_tag` | string | yes |
| `mission_statement` | portableText | yes |
| `mission_citation_ref` | string | yes |
| `mission_citation_text` | text | yes |
| `media_strip_image` | image | no |
| `visit_tag` | string | yes |
| `visit_statement` | portableText | yes |
| `testimony_image` | image | no |
| `testimony_quote` | text | yes |
| `community_tag` | string | yes |
| `community_statement` | portableText | yes |
| `values_tag` | string | yes |
| `values_statement` | portableText | yes |
| `values_image` | image | no |
| `closing_headline` | portableText | yes |

2. **`leaders` collection** — add `homepage_blurb` (`text`, optional) and
   `homepage_order` (`integer`, optional, indexed). Set `homepage_order` (`1` for
   Pastors Bryan & Rashida Powe, `2` for Pastor Deborah H. Powe) and
   `homepage_blurb` on the leaders shown on the homepage.
3. **`values` collection** (not routable, drafts + revisions, `titleField: "label"`):
   `label` (`string`), `title` (`portableText`, required), `body` (`text`,
   required), `sort_order` (`integer`, indexed). Seed the 10 values from
   `seed/seed.json`.
4. **`ministries` collection** (not routable, drafts + revisions,
   `titleField: "title"`): `title` (`string`, required), `code` (`string`,
   required), `href` (`string`, required), `sort_order` (`integer`, indexed).
   Seed the 4 ministries from `seed/seed.json`.
5. Publish the updated `home` entry, leaders, values and ministries. Old hero
   fields and the legacy `home` entry on `pages` can be removed once verified.

## Adding the campus banner fields to an existing site

Seeding only happens at setup. On a site that is already set up, add these seven
fields to `campuses`. Use the admin's content type editor, or:

```sh
pnpm exec emdash schema add-field campuses <field> --type=<type> --label "<label>" --url <site>
```

| Field | Type | Label |
| --- | --- | --- |
| `note_tag` | string | Note Tag (small label above the note; blank shows none) |
| `callout_hosts` | string | Banner Hosts (e.g. Pastors Benjamin and Greta; blank says We) |
| `callout_tag` | string | Banner Tag (blank says Sunday at the service time) |
| `callout_heading` | string | Banner Heading (blank says Join us) |
| `callout_heading_accent` | string | Banner Heading Accent (blank says this Sunday) |
| `callout_text` | text | Banner Text (blank writes the Sunday invitation) |
| `callout_social` | boolean | Banner Shows YouTube and Facebook Buttons |

Then fill in the campuses. Do this before deploying the code that reads these
fields. Otherwise the pages show the general defaults until you do: Tampa loses
its Wednesday banner and the tag above each note is missing.

Do the same locally. `pnpm dev` regenerates `emdash-env.d.ts` from the local
database, so without the fields it drops their types and `pnpm typecheck` fails.

- Tampa: `note_tag` "creative kids", `callout_tag` "midweek online",
  `callout_heading` "Wednesdays at", `callout_heading_accent` "7:00 PM",
  `callout_text` "Let’s get into the Word together, right where you are! Join RTC
  Tampa Wednesdays at 7:00 PM for our fully online midweek service.",
  `callout_social` on.
- Wesley Chapel: `note_tag` "campus pastors", `callout_hosts` "Pastors Benjamin
  and Greta".
- St. Petersburg: `note_tag` "weekly updates".

## Staging

1. Set the secrets on the Preview, not with plain `wrangler secret put`, which
   changes production:
   `pnpm wrangler preview secret put EMDASH_ENCRYPTION_KEY --name staging`
   and the same for `EMDASH_SITE_URL`.
2. `EMDASH_SITE_URL` must equal the staging origin exactly. Passkeys are bound
   to a domain (WebAuthn rpId), so a mismatch makes sign-in fail. The stored
   site URL is also write-once: it is set during the first setup request, so
   fix the variable before running setup.
3. Passkeys are per domain. A passkey registered on staging does not work on
   production, and the reverse. Register again on each domain.
4. Cron Triggers do not run on Worker Previews (see Limitations in
   https://developers.cloudflare.com/workers/previews/resources/), so scheduled
   publishing and the sermon sync cannot be verified on staging.
5. Test scheduled work locally: run `pnpm exec wrangler dev`, then request
   `http://localhost:8787/cdn-cgi/local/scheduled?cron=0+10+*+*+*` for the sermon
   sync, or `?cron=*+*+*+*+*` for EmDash publishing. Use the port
   `wrangler dev` prints.
6. Test production scheduling with `pnpm exec wrangler tail` after a deploy, and
   check the logs for the next cron run.

Staging shares the `revealingtruth-media` bucket with production. Do not
delete media from a staging preview without checking which objects it uses.

## Production cutover

As of December 21, 2026, `www.revealingtruth.org` is still served by Wix and the
domain's nameservers are Wix's. `wrangler.jsonc` has no custom domain. Admin setup
has to happen on the real domain, because passkeys are bound to it.

Do these in order.

1. Prepare DNS. A Worker custom domain needs `revealingtruth.org` to be an active
   zone in Cloudflare. Add the zone and copy every existing DNS record first,
   especially the MX, SPF, DKIM and DMARC records, or church email stops
   working when the nameservers change. Keep the Wix site's records pointing at
   Wix for now and set them to "DNS only", so Cloudflare does not proxy the live
   site. Then switch the nameservers.
2. Record a restore point and keep the bookmark:
   `pnpm wrangler d1 time-travel info revealingtruth-prayer`
3. Before deploying, put Cloudflare Access in front of the whole site on every
   hostname that reaches the Worker: `www.revealingtruth.org`,
   `revealingtruth.org` and its `workers.dev` address. Protecting only
   `/_emdash/admin` is not enough: setup is claimed through
   `/_emdash/api/setup`, which EmDash leaves open until setup is finished.
4. Set the production secrets with `pnpm wrangler secret put <NAME>`:
   - `EMDASH_ENCRYPTION_KEY`
   - `EMDASH_SITE_URL` = `https://www.revealingtruth.org`
5. Deploy: `pnpm run deploy`. Until setup is finished, the homepage, `/privacy`
   and `/locations/*` return the error page.
6. Replace Wix. Pick a quiet time and do steps 6 to 9 in one sitting: visitors
   see the Access login until step 9.
   - Note the `www` CNAME (`cdn3.wixdns.net` as of December 21, 2026) and the
     `revealingtruth.org` A records. Restoring them, DNS only, brings Wix back.
   - Delete the `www` CNAME. Cloudflare refuses a custom domain on a hostname
     that has one.
   - Attach `www.revealingtruth.org` to the Worker as a custom domain.
   - Redirect `revealingtruth.org` to `www.revealingtruth.org`.
7. Open `https://www.revealingtruth.org/_emdash/admin/setup`, sign in through
   Access, include the seed content and register the admin passkey. Without the
   seed content the pages stay on the error page.
8. In the admin, choose "Go live". Setup always starts the site in staging mode,
   which puts `noindex` on the homepage, `/privacy` and `/locations/*`.
9. Load the homepage, `/privacy` and each campus page while signed in to Access.
   When they show real content, open the site: narrow Access to
   `/_emdash/admin*`, or remove it and rely on passkeys.
10. Confirm this is the new site and none of those pages has `noindex`:

    ```sh
    for p in / /privacy/ /locations/tampa/ /locations/wesley-chapel/ /locations/st-petersburg/; do
      echo "$p"; curl -s "https://www.revealingtruth.org$p" | grep -oiE '<meta name="(generator|robots)"[^>]*>'
    done
    ```

    Each page should list an EmDash generator (not Wix) and no robots tag. If a
    page still shows `noindex`, purge with
    `pnpm exec emdash cache invalidate --all --url https://www.revealingtruth.org`
    and check again. Run `emdash login` first; it needs `cloudflared` installed
    while Access covers the admin. Redeploying also starts with an empty cache.

11. Check the hero video, campus cards and maps, `/sermons`, `/live` and
    `/connect`. Use `pnpm wrangler tail` to see both crons run: `* * * * *`
    (EmDash) and `0 10 * * *` (sermon sync).

`/sitemap-campuses.xml` lists the campuses live from the CMS, so a campus added
there appears without a deploy.

## Storage and backups

`revealingtruth-media` is publicly readable at its `r2.dev` URL. Anything in
the bucket is public, including EmDash files under `backups/` and `transfers/`.

What EmDash writes there (confirmed in `node_modules/emdash/src`):

- Scheduled and manual backups are written to `backups/` (`BACKUP_STORAGE_PREFIX`
  in `api/handlers/backup.ts`).
- Site export and import staging is written to `transfers/`
  (`transfer/staging/keys.ts`).

What the backup JSON contains (confirmed in `api/handlers/snapshot.ts` and
`api/handlers/backup.ts`):

- Included: all EmDash content tables (`ec_*`, including drafts and trashed
  entries), schema and taxonomy definitions, menus, widgets, SEO, media metadata,
  and site settings (`site:*`, site title, tagline, locale).
- Not included: users, sessions, credentials, API and OAuth tokens, plugin
  secrets, passkey challenges, the site URL, and media files.
- The app's own `prayer_requests` and `sermons` tables are not in that allowlist,
  so backups should not contain prayer requests. I checked the code, not a
  real backup file.

What the site export contains (confirmed in `transfer/format/columns.ts`):

- Only EmDash's portable tables. `prayer_requests` and `sermons` are not among
  them. The `options` table is listed as portable. I did not confirm whether
  secret rows are filtered out of it, so treat that as unverified.

Rules until the `r2.dev` URL is disabled:

1. Do not create EmDash backups or run site export/import.
2. Attach a custom domain to the bucket, add a WAF rule there blocking
   `/backups/` and `/transfers/`, then set `PUBLIC_HERO_VIDEO_BASE_URL` to that
   domain in the build variables and redeploy. The campus maps and the fallback
   hero video load from `r2.dev` by default and stop working without this.
3. Disable the bucket's `r2.dev` URL in the Cloudflare dashboard. The WAF rule
   does not cover `r2.dev`, so this step cannot be skipped.
4. Only then use backups and export/import.

## Recovery

- D1 Time Travel restores the whole database. It covers the last 30 days.
  `pnpm wrangler d1 time-travel restore revealingtruth-prayer --bookmark=<bookmark>`
  (use the bookmark from step 2 of cutover, or from `time-travel info`).
- A restore also discards any prayer requests received after that bookmark.
  Decide whether that is acceptable before restoring. Prefer exporting the
  prayer rows first if you need them.

## Once stable

1. Set `migrations: { runtime: "check" }` in `astro.config.mjs` (currently `"auto"`).
   In `auto`, migrations run on the first request, which is not safe for
   production traffic.
2. Before each deploy, run:
   `pnpm exec emdash migrate --wrangler-config wrangler.jsonc`
   Add `--check` for a dry run that reports pending migrations without changing
   the database. Run `pnpm exec emdash migrate --help` to confirm the flags.
3. Then deploy.
