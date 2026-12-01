# Campus live maps

Fixed-address campus pages (`/locations/tampa` and `/locations/wesley-chapel`) render a lazy-loaded `maplibre-gl` vector map backed by a regional Protomaps `.pmtiles` archive and Noto Sans font glyphs stored in the `revealingtruth-media` Cloudflare R2 bucket.

St. Petersburg (`/locations/st-petersburg`) omits coordinates and renders no map while its weekly meeting venue rotates.

## How assets are served

- **Tiles**: `maps/tampa-bay.pmtiles` (bounding box `-82.88,27.65,-82.10,28.42`, zoom `0–15`)
- **Glyphs**: `maps/fonts/{fontstack}/{range}.pbf` (`Noto Sans Regular`, `Noto Sans Medium`, `Noto Sans Italic`)
- **Origin**: Resolved in `src/config/campus-maps.ts` from `PUBLIC_MAP_ASSETS_BASE_URL` (falling back to `PUBLIC_HERO_VIDEO_BASE_URL`, then the `revealingtruth-media` public preview origin). Setting `PUBLIC_MAP_ASSETS_BASE_URL=` to an empty string disables live maps and renders the static WebP fallback images only.
- **Privacy**: Because both tiles and glyphs live in Cloudflare R2, loading a campus map makes zero requests to third-party map or font hosts and sets zero cookies.

## Refreshing map tiles

A `.pmtiles` archive is a point-in-time OpenStreetMap snapshot. To refresh roads manually:

```sh
bash scripts/refresh-map-tiles.sh
```

The script fetches the latest daily build key from `build-metadata.protomaps.dev/builds.json`, extracts only the Tampa Bay bounding box, verifies the archive size and header, and uploads to `revealingtruth-media/maps/tampa-bay.pmtiles`. If extraction fails or produces an undersized archive, it aborts without overwriting the live object.

### Automated monthly refresh

`.github/workflows/refresh-map-tiles.yml` runs `scripts/refresh-map-tiles.sh` on the 1st of each month (`0 9 1 * *`) and supports manual runs via **Actions → Refresh Campus Map Tiles → Run workflow**.

Configure these repository secrets in GitHub for the workflow:
- `CLOUDFLARE_ACCOUNT_ID`
- `CLOUDFLARE_API_TOKEN` (with **Workers R2 Storage: Edit** permission on `revealingtruth-media`)

## Kill-switch & fallback

The existing static WebP map images stay mounted underneath the canvas as a zero-CLS placeholder and automatic fallback if JavaScript or WebGL is unavailable, if tile loading times out (`5s`), or if the PostHog feature flag `disable-live-campus-map` is enabled.
