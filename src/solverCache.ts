import { InstrumentedLRU } from '@/instrumentedCache';
import type { Solvers } from '@/types';

// key = hash of the player url
const cacheSizeEnv = parseInt(Bun.env.SOLVER_CACHE_SIZE || '', 10);
const maxCacheSize = cacheSizeEnv >= 0 ? cacheSizeEnv : 50;
export const solverCache = new InstrumentedLRU<Solvers>('solver', maxCacheSize);
