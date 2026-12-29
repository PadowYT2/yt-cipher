import { getPlayerScript } from '@/player';
import type { RequestContext } from '@/types';

type Next = (ctx: RequestContext) => Promise<Response>;

export const withPlayer =
    (handler: Next): Next =>
    async (ctx: RequestContext) => {
        try {
            const playerScript = getPlayerScript(ctx.body.player_url);
            const newCtx = { ...ctx, playerScript };
            return await handler(newCtx);
        } catch (e) {
            const message = e instanceof Error ? e.message : String(e);
            return new Response(JSON.stringify({ error: `Player script error: ${message}` }), {
                status: 400,
                headers: { 'Content-Type': 'application/json' },
            });
        }
    };
