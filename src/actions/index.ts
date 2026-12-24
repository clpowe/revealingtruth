import { ActionError, defineAction } from "astro:actions";
import { z } from "astro/zod";
import { getPublicPluginApiRouteHandler, isRecord } from "emdash/plugin-utils";
import { connectInput } from "../config/prayers.ts";

const CONNECT_FORM = "connect";

export const server = {
  submit_prayer_request: defineAction({
    accept: "form",
    input: connectInput.extend({
      _hp: z.string().optional(),
    }),
    handler: async (input, context) => {
      try {
        const submit = getPublicPluginApiRouteHandler(context.locals);
        if (!submit) throw new Error("EmDash is not available");
        const request = new Request(
          new URL("/_emdash/api/plugins/emdash-forms/submit", context.url),
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ formId: CONNECT_FORM, data: input }),
          },
        );
        const result = await submit("emdash-forms", "POST", "/submit", request);
        if (!result.success) throw new Error(result.error?.message ?? "Plugin error");
        if (!isRecord(result.data) || result.data.success !== true) {
          const errors = isRecord(result.data) ? result.data.errors : undefined;
          throw new Error(`Rejected by the form: ${JSON.stringify(errors)}`);
        }
      } catch (error) {
        console.error(
          "prayer request: submit failed",
          error instanceof Error ? error.message : "unknown error",
        );
        throw new ActionError({ code: "INTERNAL_SERVER_ERROR", message: "Submit failed" });
      }
      return { ok: true };
    },
  }),
};
