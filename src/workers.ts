import {
  createScheduledHandler,
  EmDashRoom,
  EmDashRoomSite,
  EmDashWorker,
  handleRoomUpgrade,
  PluginBridge,
} from "@emdash-cms/cloudflare/worker";
import { syncSermons } from "./config/sermon-sync";

export { EmDashRoom, EmDashRoomSite, PluginBridge };

const emdashScheduled = createScheduledHandler({
  generalCron: "* * * * *",
  invalidateViaDefaultEntrypoint: true,
});

export default class extends EmDashWorker {
  override async fetch(request: Request): Promise<Response> {
    const upgrade = handleRoomUpgrade(request, this.env);
    if (upgrade) return upgrade;
    return super.fetch(request);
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
