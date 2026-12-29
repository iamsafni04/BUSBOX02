// Cloudflare Workers entry point adapting the shared BusBox Express API via cloudflare:node httpServerHandler.
// @ts-expect-error cloudflare:node is provided natively by the Cloudflare Workers runtime.
import { httpServerHandler } from "cloudflare:node";
import { app } from "./app.js";

const server = app.listen(8080);
const nodeHandler = httpServerHandler(server) as {
  fetch: (request: Request, env: Record<string, unknown>, ctx: unknown) => Promise<Response>;
};

export default {
  async fetch(request: Request, workerEnv: Record<string, unknown>, ctx: unknown): Promise<Response> {
    // Expose Worker plain-text vars and secrets to Express handlers reading process.env.
    if (workerEnv && typeof workerEnv === "object") {
      for (const [key, value] of Object.entries(workerEnv)) {
        if (typeof value === "string") {
          process.env[key] = value;
        }
      }
    }
    return nodeHandler.fetch(request, workerEnv, ctx);
  },
};
