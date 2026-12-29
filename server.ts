import { Elysia, status, t } from 'elysia';
import { handleDecryptSignature } from '@/handlers/decryptSignature';
import { handleGetSts } from '@/handlers/getSts';
import { handleResolveUrl } from '@/handlers/resolveUrl';
import { registry } from '@/metrics';
import { withMetrics } from '@/middleware';
import { withPlayer } from '@/middleware/player';
import { initializeCache } from '@/playerCache';
import { initializeWorkers } from '@/workerPool';

const API_TOKEN = Bun.env.API_TOKEN;

await initializeCache();
initializeWorkers();

const app = new Elysia()
    .onError(({ code, error }) => {
        if (code === 'NOT_FOUND') {
            return status(404, { error: 'Not Found' });
        }
        if (code === 'PARSE') {
            return status(400, { error: 'Invalid JSON body' });
        }
        if (code === 'VALIDATION') {
            return status(400, {
                error: `Invalid request body: ${error.all.map((item) => item.summary ?? item.message).join(', ')}`,
            });
        }
        return;
    })
    .get('/', async ({ status }) => {
        const file = Bun.file('./docs/index.html');
        if (!(await file.exists())) {
            return status(404, {
                error: 'Homepage not found. Please refer to the API spec at https://github.com/kikkia/yt-cipher?tab=readme-ov-file#api-specification',
            });
        }
        return file;
    })
    .get('/swagger.yaml', async ({ status }) => {
        const file = Bun.file('./docs/swagger.yaml');
        if (!(await file.exists())) {
            return status(404, { error: 'Swagger spec not found' });
        }
        return new Response(file, { headers: { 'Content-Type': 'application/yaml' } });
    })
    .get(
        '/metrics',
        () =>
            new Response(registry.metrics(), {
                headers: { 'Content-Type': 'text/plain; version=0.0.4; charset=utf-8' },
            }),
    )
    .onBeforeHandle(({ request, status }) => {
        const authHeader = request.headers.get('authorization');
        if (API_TOKEN && authHeader !== API_TOKEN) {
            return status(401, { error: authHeader ? 'Invalid API token' : 'Missing API token' });
        }
        return;
    })
    .post(
        '/decrypt_signature',
        async ({ body, request }) => withPlayer(withMetrics(handleDecryptSignature))({ req: request, body }),
        {
            body: t.Object({
                player_url: t.String(),
                encrypted_signature: t.Optional(t.String()),
                n_param: t.Optional(t.String()),
            }),
        },
    )
    .post('/get_sts', async ({ body, request }) => withPlayer(withMetrics(handleGetSts))({ req: request, body }), {
        body: t.Object({
            player_url: t.String(),
        }),
    })
    .post(
        '/resolve_url',
        async ({ body, request }) => withPlayer(withMetrics(handleResolveUrl))({ req: request, body }),
        {
            body: t.Object({
                player_url: t.String(),
                stream_url: t.String(),
                encrypted_signature: t.Optional(t.String()),
                signature_key: t.Optional(t.String()),
                n_param: t.Optional(t.String()),
            }),
        },
    )
    .listen({
        port: Bun.env.PORT || 8001,
        hostname: Bun.env.HOST || '0.0.0.0',
    });

console.log(`Server listening on http://${app.server?.hostname}:${app.server?.port}`);
