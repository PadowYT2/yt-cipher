ARG EJS_REPO=https://github.com/kikkia/ejs.git
ARG EJS_COMMIT=5c66ee48f345b8b47d6ecb26c578e38386fed27f

FROM alpine/git:latest AS ejs-src
ARG EJS_REPO
ARG EJS_COMMIT
WORKDIR /work
RUN git init ejs && \
    cd ejs && \
    git remote add origin "$EJS_REPO" && \
    git fetch --depth 1 origin "$EJS_COMMIT" && \
    git checkout --detach FETCH_HEAD && \
    rm -rf .git node_modules

FROM oven/bun:1-debian AS bun-builder
WORKDIR /usr/src/app
COPY package.json ./
RUN bun install --production
COPY --from=ejs-src /work/ejs ./ejs
COPY server.ts worker.ts ./
COPY src ./src
COPY docs ./docs
RUN bun build --compile server.ts worker.ts --outfile server && \
    mkdir -p /usr/src/app/.cache

FROM gcr.io/distroless/cc-debian12 AS bun
WORKDIR /app
ENV XDG_CACHE_HOME=/app/.cache
COPY --from=bun-builder /usr/src/app/server /app/server
COPY --from=bun-builder --chown=nonroot:nonroot /usr/src/app/.cache /app/.cache
COPY --from=bun-builder --chown=nonroot:nonroot /usr/src/app/docs /app/docs
USER nonroot
EXPOSE 8001
ENTRYPOINT ["/app/server"]
