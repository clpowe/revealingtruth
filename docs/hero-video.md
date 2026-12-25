# Hero video

## Where the hero video comes from

Hero videos are managed in EmDash: the Home collection, entry `home`. The fields
are defined in `seed/seed.json` (the `home` collection):

- `hero_video_desktop`: 1080p MP4 for desktop (file field, `video/mp4` or `video/webm`)
- `hero_video_mobile`: 720p MP4 for viewports up to 767px (optional)
- `hero_poster`: image shown before playback starts (also the reduced-motion and Save-Data image)

When the Home entry has a published video, the homepage uses it. Uploads made in
EmDash are served from `/_emdash/api/media/file/` through the Worker, which reads
the `revealingtruth-media` R2 bucket through the `MEDIA` binding in `wrangler.jsonc`.

`src/config/hero-video.ts` is the fallback. It is used only when the Home entry
has no published video, and it points at the public `r2.dev` files under
`hero/`. Changing it does not change the CMS video.

Note: if only `hero_video_mobile` is set, desktop viewers get no video, because
the code only adds a desktop source when `hero_video_desktop` is set. Set both.

The encode and upload steps below still apply to the fallback files. CMS
uploads can use the same encoded MP4s.

The hero still uses the existing styling and priority image. The browser selects
a 720p rendition on viewports up to 767px and a 1080p rendition otherwise, once
per page load. It never switches downloads when the viewport resizes.

Current fallback public origin:
`https://pub-67c32fbe2c6e4b858c94913f928e6e5f.r2.dev`.
The bucket's development URL is enabled for these public media files.

## Encode and upload (fallback files)

FFmpeg and FFprobe are required. Encode from the original 1080p source:

```sh
bash scripts/encode-hero.sh /path/to/hero.mp4 /tmp/hero-encoded
pnpm exec wrangler r2 object put revealingtruth-media/hero/hero-desktop-v1.mp4 --remote --file /tmp/hero-encoded/hero-desktop-v1.mp4 --content-type video/mp4 --cache-control 'public, max-age=31536000, immutable'
pnpm exec wrangler r2 object put revealingtruth-media/hero/hero-mobile-v1.mp4 --remote --file /tmp/hero-encoded/hero-mobile-v1.mp4 --content-type video/mp4 --cache-control 'public, max-age=31536000, immutable'
```

Use new versioned filenames when changing video content, and update
`src/config/hero-video.ts`; do not overwrite files cached as immutable.
The exports contain no audio and use MP4 faststart for progressive playback.
Review compression quality before publishing a different source.

## Configure playback

The public preview origin is the default in `src/config/hero-video.ts`, so
clean staging builds work without the gitignored local `.env` file.
To override it, copy `.env.example` to `.env` and set
`PUBLIC_HERO_VIDEO_BASE_URL` to the media origin. On Cloudflare Builds, set
this in the build environment variables, not just Worker runtime variables.
This is a public build-time setting; restart development or rebuild after
changing it. An explicitly empty value renders only the existing image.

The bucket must permit public reads for the browser to play the fallback files.
For previews, its public `r2.dev` URL can be enabled. That endpoint is rate
limited and has no Cloudflare CDN cache. Before launch, attach a custom domain
to the bucket, configure caching, and replace the environment value with that
domain. Disable the development URL when it is no longer needed.

The `r2.dev` URL exposes the whole bucket, including EmDash `backups/` and
`transfers/` objects. See `docs/emdash.md` before relying on it.

Fallback files need no Worker proxy: the browser requests them directly from
`r2.dev` (no R2 binding involved). CMS uploads are the opposite: they go through
`/_emdash/api/media/file/`, which needs the Worker and the `MEDIA` binding.
Ordinary video playback does not require cross-origin credentials.

## Playback behavior

- Video URLs are held in `data-src` until initial page loading finishes and
  the hero is visible, so the priority image loads first.
- Reduced motion and Save-Data leave the image visible without starting video.
- Native looping reuses buffered frames, with no end-of-loop reload.
- Scrolling away or hiding the tab pauses playback; returning resumes unless
  the visitor manually paused or autoplay was denied.
- The existing button offers Play when autoplay is denied. Media failures
  return to the image and hide the unusable control.

References: [R2 public buckets](https://developers.cloudflare.com/r2/buckets/public-buckets/),
[R2 uploads](https://developers.cloudflare.com/r2/objects/upload-objects/).
