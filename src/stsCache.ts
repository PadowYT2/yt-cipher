import { InstrumentedLRU } from '@/instrumentedCache';

// key = hash of player URL
const cacheSizeEnv = parseInt(Bun.env.STS_CACHE_SIZE || '', 10);
const maxCacheSize = cacheSizeEnv >= 0 ? cacheSizeEnv : 150;
export const stsCache = new InstrumentedLRU<string>('sts', maxCacheSize);
