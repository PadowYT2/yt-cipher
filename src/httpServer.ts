export type FetchHandler = (req: Request) => Response | Promise<Response>;

export interface ServeOptions {
    port: number;
    hostname: string;
}

interface BunLike {
    serve(options: { port: number; hostname: string; fetch: FetchHandler }): unknown;
}

export const normalizeHostname = (hostname: string): string => hostname.replace(/^\[(.*)\]$/, '$1');

export const serveHttp = async (handler: FetchHandler, options: ServeOptions): Promise<void> => {
    const bun = (globalThis as { Bun?: BunLike }).Bun;
    if (!bun || typeof bun.serve !== 'function') {
        throw new Error('Bun runtime is required to serve HTTP requests.');
    }

    const hostname = normalizeHostname(options.hostname);
    bun.serve({ port: options.port, hostname, fetch: handler });
};
