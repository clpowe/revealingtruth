#!/usr/bin/env bash
set -euo pipefail

# Re-extracts the Tampa Bay regional basemap from the latest Protomaps daily
# build and uploads it to Cloudflare R2. Aborts without overwriting R2 if the
# download or archive verification fails.

BBOX="${MAP_BBOX:--82.88,27.65,-82.10,28.42}"
MAX_ZOOM="${MAP_MAX_ZOOM:-15}"
BUCKET="${R2_BUCKET:-revealingtruth-media}"
OBJECT_KEY="${R2_OBJECT_KEY:-maps/tampa-bay.pmtiles}"
MIN_BYTES="${MIN_ARCHIVE_BYTES:-1048576}"

command -v pmtiles >/dev/null 2>&1 || {
  echo "error: pmtiles CLI not found on PATH" >&2
  exit 1
}

command -v python3 >/dev/null 2>&1 || {
  echo "error: python3 not found on PATH" >&2
  exit 1
}

LATEST_KEY="${PROTOMAPS_BUILD_KEY:-$(
  curl -fsSL https://build-metadata.protomaps.dev/builds.json |
    python3 -c 'import json, sys; builds = json.load(sys.stdin); print(builds[-1]["key"])'
)}"

if [[ -z "${LATEST_KEY}" || "${LATEST_KEY}" != *.pmtiles ]]; then
  echo "error: failed to resolve a valid Protomaps build key (got: '${LATEST_KEY}')" >&2
  exit 1
fi

SOURCE_URL="https://build.protomaps.com/${LATEST_KEY}"
TMP_DIR="$(mktemp -d)"
trap 'rm -rf "${TMP_DIR}"' EXIT
OUT_FILE="${TMP_DIR}/tampa-bay.pmtiles"

echo "Extracting ${BBOX} (maxzoom ${MAX_ZOOM}) from ${SOURCE_URL}..."
pmtiles extract "${SOURCE_URL}" "${OUT_FILE}" --bbox="${BBOX}" --maxzoom="${MAX_ZOOM}"

FILE_SIZE="$(wc -c < "${OUT_FILE}" | tr -d ' ')"
if [[ "${FILE_SIZE}" -lt "${MIN_BYTES}" ]]; then
  echo "error: extracted archive is too small (${FILE_SIZE} bytes < ${MIN_BYTES}); aborting upload" >&2
  exit 1
fi

echo "Verifying archive header..."
pmtiles show "${OUT_FILE}" >/dev/null

echo "Uploading ${FILE_SIZE} bytes to ${BUCKET}/${OBJECT_KEY}..."
pnpm exec wrangler r2 object put "${BUCKET}/${OBJECT_KEY}" \
  --remote \
  --file "${OUT_FILE}" \
  --content-type "application/vnd.pmtiles" \
  --cache-control "public, max-age=86400, stale-while-revalidate=604800"

echo "Done: ${BUCKET}/${OBJECT_KEY} refreshed from ${LATEST_KEY}."
