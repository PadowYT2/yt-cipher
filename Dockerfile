FROM oven/bun:1.5.0-alpine AS deps

WORKDIR /app

COPY package.json bun.lock ./
COPY patches ./patches

RUN bun install --frozen-lockfile --production --no-progress

FROM oven/bun:1.5.0-alpine AS builder

WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

RUN bun build --compile server.ts worker.ts --outfile server

FROM oven/bun:1.5.0-alpine AS runner

WORKDIR /app

RUN addgroup -S yt-cipher && \
    adduser -S yt-cipher -G yt-cipher && \
    mkdir -p /app/.cache && \
    chown -R yt-cipher:yt-cipher /app/.cache

COPY --from=builder /app/server /usr/local/bin/yt-cipher
COPY --from=builder --chown=yt-cipher:yt-cipher /app/docs /app/docs

ARG PORT=8001
ENV PORT=$PORT
ENV XDG_CACHE_HOME=/app/.cache
EXPOSE $PORT

USER yt-cipher

CMD ["yt-cipher"]
