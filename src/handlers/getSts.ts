import { readFile } from 'node:fs/promises';
import { getPlayerFilePath } from '@/playerCache';
import { stsCache } from '@/stsCache';
import type { PlayerScript, RequestContext, StsResponse } from '@/types';

export const handleGetSts = async (ctx: RequestContext): Promise<Response> => {
    const playerFilePath = await getPlayerFilePath(ctx.playerScript as PlayerScript);

    const cachedSts = stsCache.get(playerFilePath);
    if (cachedSts) {
        const response: StsResponse = { sts: cachedSts };
        return new Response(JSON.stringify(response), {
            status: 200,
            headers: { 'Content-Type': 'application/json', 'X-Cache-Hit': 'true' },
        });
    }

    const playerContent = await readFile(playerFilePath, 'utf-8');

    const stsPattern = /(signatureTimestamp|sts):(\d+)/;
    const match = playerContent.match(stsPattern);

    if (match?.[2]) {
        const sts = match[2];
        stsCache.set(playerFilePath, sts);
        const response: StsResponse = { sts };
        return new Response(JSON.stringify(response), {
            status: 200,
            headers: { 'Content-Type': 'application/json', 'X-Cache-Hit': 'false' },
        });
    } else {
        return new Response(JSON.stringify({ error: 'Timestamp not found in player script' }), {
            status: 404,
            headers: { 'Content-Type': 'application/json' },
        });
    }
};
