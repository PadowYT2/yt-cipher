import process from 'node:process';
import { InstrumentedLRU } from '@/instrumentedCache';
import type { Solvers } from '@/types';

// key = hash of the player url
const cacheSizeEnv = process.env.SOLVER_CACHE_SIZE;
const maxCacheSize = cacheSizeEnv ? parseInt(cacheSizeEnv, 10) : 50;
export const solverCache = new InstrumentedLRU<Solvers>('solver', maxCacheSize);
