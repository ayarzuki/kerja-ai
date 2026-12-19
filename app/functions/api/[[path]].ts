// Cloudflare Pages Function: semua /api/* ditangani server/api.ts.
import { handle } from "../../server/api";
import type { Env } from "../../server/types";

export const onRequest = (ctx: { request: Request; env: Env }) => handle(ctx.request, ctx.env);
