import { getPlayerFilePath } from '@/playerCache';
import { stsCache } from '@/stsCache';
import type { PlayerScript, RequestContext, StsResponse } from '@/types';

export const handleGetSts = async (ctx: RequestContext): Promise<Response> => {
    const playerFilePath = await getPlayerFilePath(ctx.playerScript as PlayerScript);

    const cachedSts = stsCache.get(playerFilePath);
    if (cachedSts) {
        const response: StsResponse = { sts: cachedSts };
        return Response.json(response, { status: 200, headers: { 'X-Cache-Hit': 'true' } });
    }

    const playerContent = await Bun.file(playerFilePath).text();

    const stsPattern = /(signatureTimestamp|sts):(\d+)/;
    const match = playerContent.match(stsPattern);

    if (match?.[2]) {
        const sts = match[2];
        stsCache.set(playerFilePath, sts);
        const response: StsResponse = { sts };
        return Response.json(response, { status: 200, headers: { 'X-Cache-Hit': 'false' } });
    } else {
        return Response.json({ error: 'Timestamp not found in player script' }, { status: 404 });
    }
};
