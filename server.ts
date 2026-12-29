import { readFile } from 'node:fs/promises';
import process from 'node:process';
import { handleDecryptSignature } from '@/handlers/decryptSignature';
import { handleGetSts } from '@/handlers/getSts';
import { handleResolveUrl } from '@/handlers/resolveUrl';
import { serveHttp } from '@/httpServer';
import { registry } from '@/metrics';
import { withMetrics } from '@/middleware';
import { withPlayer } from '@/middleware/player';
import { initializeCache } from '@/playerCache';
import type { ApiRequest, RequestContext } from '@/types';
import { withValidation } from '@/validation';
import { initializeWorkers } from '@/workerPool';

const API_TOKEN = process.env.API_TOKEN;

const baseHandler = async (req: Request): Promise<Response> => {
    const { pathname } = new URL(req.url);

    if (req.method === 'GET') {
        if (pathname === '/') {
            try {
                const file = await readFile('./docs/index.html');
                return new Response(new Uint8Array(file), {
                    status: 200,
                    headers: { 'Content-Type': 'text/html' },
                });
            } catch {
                return new Response(
                    'Homepage not found. Please refer to the API spec at https://github.com/kikkia/yt-cipher?tab=readme-ov-file#api-specification',
                    {
                        status: 404,
                        headers: { 'Content-Type': 'text/plain' },
                    },
                );
            }
        }
        if (pathname === '/swagger.yaml') {
            try {
                const file = await readFile('./docs/swagger.yaml');
                return new Response(new Uint8Array(file), {
                    status: 200,
                    headers: { 'Content-Type': 'application/yaml' },
                });
            } catch {
                return new Response('Swagger spec not found', {
                    status: 404,
                    headers: { 'Content-Type': 'text/plain' },
                });
            }
        }
    }

    if (pathname === '/metrics') {
        return new Response(registry.metrics(), {
            headers: { 'Content-Type': 'text/plain; version=0.0.4; charset=utf-8' },
        });
    }

    const authHeader = req.headers.get('authorization');
    if (API_TOKEN && API_TOKEN !== '') {
        if (authHeader !== API_TOKEN) {
            const error = authHeader ? 'Invalid API token' : 'Missing API token';
            return new Response(JSON.stringify({ error }), {
                status: 401,
                headers: { 'Content-Type': 'application/json' },
            });
        }
    }

    let handle: (ctx: RequestContext) => Promise<Response>;

    if (pathname === '/decrypt_signature') {
        handle = handleDecryptSignature;
    } else if (pathname === '/get_sts') {
        handle = handleGetSts;
    } else if (pathname === '/resolve_url') {
        handle = handleResolveUrl;
    } else {
        return new Response(JSON.stringify({ error: 'Not Found' }), {
            status: 404,
            headers: { 'Content-Type': 'application/json' },
        });
    }

    let body: ApiRequest;
    try {
        body = (await req.json()) as ApiRequest;
    } catch {
        return new Response(JSON.stringify({ error: 'Invalid JSON body' }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' },
        });
    }
    const ctx: RequestContext = { req, body };

    const composedHandler = withValidation(withPlayer(withMetrics(handle)));
    return await composedHandler(ctx);
};

const handler = baseHandler;

const port = process.env.PORT || 8001;
const host = process.env.HOST || '0.0.0.0';

await initializeCache();
initializeWorkers(new URL('./worker.ts', import.meta.url));

console.log(`Server listening on http://${host}:${port}`);
await serveHttp(handler, { port: Number(port), hostname: host });
