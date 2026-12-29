import { readFile } from 'node:fs/promises';
import { getFromPrepared } from 'ejs/src/yt/solver/solvers';
import { sanitizeLabelValue, workerErrors } from '@/metrics';
import type { PlayerScript } from '@/player';
import { getPlayerFilePath } from '@/playerCache';
import { preprocessedCache } from '@/preprocessedCache';
import { solverCache } from '@/solverCache';
import type { Solvers } from '@/types';
import { execInPool } from '@/workerPool';

export const getSolvers = async (playerScript: PlayerScript): Promise<Solvers | null> => {
    const playerCacheKey = await getPlayerFilePath(playerScript);

    let solvers = solverCache.get(playerCacheKey);

    if (solvers) {
        return solvers;
    }

    let preprocessedPlayer = preprocessedCache.get(playerCacheKey);
    if (!preprocessedPlayer) {
        const rawPlayer = await readFile(playerCacheKey, 'utf-8');
        try {
            preprocessedPlayer = await execInPool(rawPlayer);
        } catch (e) {
            const message = sanitizeLabelValue(e instanceof Error ? e.message : String(e), 120);
            workerErrors.labels({ player_id: playerScript.id, player_type: playerScript.variant, message }).inc();
            throw e;
        }
        preprocessedCache.set(playerCacheKey, preprocessedPlayer);
    }

    solvers = getFromPrepared(preprocessedPlayer);
    if (solvers) {
        solverCache.set(playerCacheKey, solvers);
        return solvers;
    }

    return null;
};
