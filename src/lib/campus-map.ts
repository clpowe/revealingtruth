import { layers, LIGHT, type Flavor } from "@protomaps/basemaps";
import {
  addProtocol,
  Map as MapLibreMap,
  Marker,
  setWorkerUrl,
  type ErrorEvent,
  type MapLibreEvent,
  type StyleSpecification,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import { Protocol } from "pmtiles";
import {
  MAP_ZOOM_LIMITS,
  TAMPA_BAY_BOUNDS,
} from "../config/campus-maps";

export interface CampusMapOptions {
  root: HTMLElement;
  canvasHost: HTMLElement;
  controlsEl: HTMLElement | null;
  campus: string;
  lat: number;
  lng: number;
  zoom: number;
  pmtilesUrl: string;
  glyphsUrl: string;
}

type PostHogWindow = Window & {
  posthog?: {
    capture?: (event: string, properties?: Record<string, unknown>) => void;
    isFeatureEnabled?: (key: string) => boolean | undefined;
    logger?: {
      info?: (message: string, properties?: Record<string, unknown>) => void;
      warn?: (message: string, properties?: Record<string, unknown>) => void;
    };
  };
};

const LOAD_TIMEOUT_MS = 5000;
const KILL_SWITCH_FLAG = "disable-live-campus-map";

let pmtilesProtocolRegistered = false;

function ensurePMTilesProtocol() {
  if (pmtilesProtocolRegistered) return;
  setWorkerUrl(workerUrl);
  const protocol = new Protocol();
  addProtocol("pmtiles", protocol.tile);
  pmtilesProtocolRegistered = true;
}

function getPostHog() {
  return (window as PostHogWindow).posthog;
}

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function supportsWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGL2RenderingContext && canvas.getContext("webgl2"),
    ) || Boolean(canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

function createCampusStyle(
  pmtilesUrl: string,
  glyphsUrl: string,
): StyleSpecification {
  const brandFlavor: Flavor = {
    ...LIGHT,
    background: "#f4f3ef",
    earth: "#f4f3ef",
    buildings: "#e6e4de",
    park_a: "#e3ead7",
    park_b: "#dce6ce",
    wood_a: "#dde6d1",
    wood_b: "#d6e1c8",
    water: "#cfe2ee",
    highway: "#f2c6a0",
    major: "#ffffff",
    minor_a: "#ffffff",
    minor_b: "#ffffff",
    roads_label_major: "#262626",
    roads_label_minor: "#525252",
    city_label: "#171717",
    subplace_label: "#404040",
  };

  // Omit POI icon/text layers so commercial clutter doesn't distract from
  // the campus marker and zero third-party sprite sheets are needed.
  const basemapLayers = layers("protomaps", brandFlavor, {
    lang: "en",
  }).filter((layer) => !layer.id.startsWith("pois"));

  return {
    version: 8,
    glyphs: glyphsUrl,
    sources: {
      protomaps: {
        type: "vector",
        url: `pmtiles://${pmtilesUrl}`,
        attribution:
          '<a href="https://openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap</a> · <a href="https://protomaps.com" target="_blank" rel="noopener noreferrer">Protomaps</a>',
      },
    },
    layers: basemapLayers,
  };
}

function createBrandPinElement(): HTMLDivElement {
  const pin = document.createElement("div");
  pin.className = "campus-visit__map-pin";
  pin.setAttribute("aria-hidden", "true");
  return pin;
}

export function mountCampusMap(options: CampusMapOptions): void {
  const {
    root,
    canvasHost,
    controlsEl,
    campus,
    lat,
    lng,
    zoom,
    pmtilesUrl,
    glyphsUrl,
  } = options;

  const posthog = getPostHog();

  const reportFallback = (
    reason: "no_webgl" | "tile_error" | "flag_disabled",
    detail?: string,
  ) => {
    root.dataset.mapState = "fallback";
    if (controlsEl) controlsEl.hidden = true;
    posthog?.capture?.("campus_map_fallback_shown", { campus, reason });
    posthog?.logger?.warn?.("campus map fallback shown", {
      campus,
      reason,
      ...(detail ? { detail } : {}),
    });
  };

  if (posthog?.isFeatureEnabled?.(KILL_SWITCH_FLAG) === true) {
    reportFallback("flag_disabled");
    return;
  }

  if (!supportsWebGL()) {
    reportFallback("no_webgl");
    return;
  }

  ensurePMTilesProtocol();

  const startTime = performance.now();
  let settled = false;
  let interacted = false;

  const trackInteraction = (action: "zoom" | "pan" | "reset") => {
    if (interacted) return;
    interacted = true;
    posthog?.capture?.("campus_map_interacted", {
      campus,
      action,
      fired_once_per_view: true,
    });
  };

  let map: MapLibreMap;
  try {
    map = new MapLibreMap({
      container: canvasHost,
      style: createCampusStyle(pmtilesUrl, glyphsUrl),
      center: [lng, lat],
      zoom,
      minZoom: MAP_ZOOM_LIMITS.min,
      maxZoom: MAP_ZOOM_LIMITS.max,
      maxBounds: [
        [TAMPA_BAY_BOUNDS.west, TAMPA_BAY_BOUNDS.south],
        [TAMPA_BAY_BOUNDS.east, TAMPA_BAY_BOUNDS.north],
      ],
      cooperativeGestures: true,
      dragRotate: false,
      pitchWithRotate: false,
      attributionControl: { compact: true },
    });
  } catch (error) {
    reportFallback(
      "no_webgl",
      error instanceof Error ? error.message : String(error),
    );
    return;
  }

  const failAndCleanup = (detail: string) => {
    if (settled) return;
    settled = true;
    window.clearTimeout(timeoutId);
    try {
      map.remove();
    } catch {
      // Ignore cleanup errors on already-failed WebGL contexts.
    }
    canvasHost.replaceChildren();
    reportFallback("tile_error", detail);
  };

  const timeoutId = window.setTimeout(() => {
    failAndCleanup("Timed out loading map tiles");
  }, LOAD_TIMEOUT_MS);

  map.on("error", (event: ErrorEvent) => {
    if (!settled) {
      failAndCleanup(event.error?.message ?? "MapLibre error before load");
    }
  });

  map.on("load", () => {
    if (settled) return;
    settled = true;
    window.clearTimeout(timeoutId);

    new Marker({
      element: createBrandPinElement(),
      anchor: "center",
    })
      .setLngLat([lng, lat])
      .addTo(map);

    root.dataset.mapState = "ready";
    if (controlsEl) controlsEl.hidden = false;

    const loadMs = Math.round(performance.now() - startTime);
    posthog?.capture?.("campus_map_loaded", { campus, load_ms: loadMs });
    posthog?.logger?.info?.("campus map loaded", { campus, load_ms: loadMs });
  });

  map.on("dragstart", () => trackInteraction("pan"));
  map.on("zoomstart", (event: MapLibreEvent) => {
    if (event.originalEvent) trackInteraction("zoom");
  });

  const animationDuration = () => (prefersReducedMotion() ? 0 : 240);

  controlsEl?.addEventListener("click", (event) => {
    const button = (event.target as HTMLElement | null)?.closest<HTMLButtonElement>(
      "button[data-map-action]",
    );
    if (!button) return;

    const action = button.dataset.mapAction;
    if (action === "zoom-in") {
      map.zoomIn({ duration: animationDuration() });
      trackInteraction("zoom");
    } else if (action === "zoom-out") {
      map.zoomOut({ duration: animationDuration() });
      trackInteraction("zoom");
    } else if (action === "reset") {
      map.easeTo({
        center: [lng, lat],
        zoom,
        duration: animationDuration(),
      });
      trackInteraction("reset");
    }
  });
}
