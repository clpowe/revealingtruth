import {
  createScheduledHandler,
  EmDashRoom,
  EmDashRoomSite,
  EmDashWorker,
  handleRoomUpgrade,
  PluginBridge,
} from "@emdash-cms/cloudflare/worker";
import { syncSermons } from "./config/sermon-sync";
import { hasEditorCookie, isPrivateCacheControl } from "./lib/edge-cache";

export { EmDashRoom, EmDashRoomSite, PluginBridge };

const cachedPages: Record<string, number> = {
  "/sermons": 5 * 60,
};

// The DOM lib's CacheStorage (pulled in by Astro's tsconfig) lacks Workers' `default`
const edgeCache = () => (caches as unknown as { default: Cache }).default;

const emdashScheduled = createScheduledHandler({
  generalCron: "* * * * *",
  invalidateViaDefaultEntrypoint: true,
});

export default class extends EmDashWorker {
  override async fetch(request: Request): Promise<Response> {
    const upgrade = handleRoomUpgrade(request, this.env);
    if (upgrade) return upgrade;

    const url = new URL(request.url);
    const ttl = cachedPages[url.pathname.replace(/\/$/, "")];
    if (
      request.method !== "GET" ||
      !ttl ||
      hasEditorCookie(request.headers.get("cookie"))
    ) {
      return super.fetch(request);
    }

    // Keyed by URL alone: ?v=, ?week= and ?year= each get their own copy
    const key = new Request(url.toString());
    const cached = await edgeCache().match(key);
    if (cached) return cached;

    const response = await super.fetch(request);
    // A cookie may mean the page was personal
    if (
      response.status !== 200 ||
      response.headers.has("Set-Cookie") ||
      isPrivateCacheControl(response.headers.get("Cache-Control"))
    ) {
      return response;
    }

    const fresh = new Response(response.body, response);
    // The edge keeps it; browsers check back each visit
    fresh.headers.set("Cache-Control", `public, max-age=0, s-maxage=${ttl}`);
    // The adapter stamps no-store on pages without route-cache intent
    fresh.headers.set("Cloudflare-CDN-Cache-Control", `public, max-age=${ttl}`);
    fresh.headers.set("X-Rendered-At", new Date().toISOString());
    this.ctx.waitUntil(edgeCache().put(key, fresh.clone()));
    return fresh;
  }

  override async scheduled(controller: ScheduledController): Promise<void> {
    const env = this.env as Env;

    // Keep the sermon archive up to date (daily cron only)
    if (controller.cron === "0 10 * * *") {
      try {
        await syncSermons(env.PRAYER_DB, env.YOUTUBE_API_KEY);
      } catch (error) {
        console.error("sermons: refresh failed", error instanceof Error ? error.message : error);
      }
      return;
    }

    await emdashScheduled(controller, this.env, this.ctx);
  }
}
