FROM oven/bun:1.5.0-slim AS build
WORKDIR /app

COPY package.json bun.lock .npmrc ./
COPY --parents apps/*/package.json packages/*/package.json ./

RUN --mount=type=cache,target=/root/.bun/install/cache \
    bun install --frozen-lockfile --production --filter '@daily-drilling-report/api'

COPY tsconfig.base.json ./
COPY packages ./packages
COPY apps/api/src ./apps/api/src

RUN bun build apps/api/src/index.ts --target=bun --outfile=server.js

FROM oven/bun:1.5.0-slim AS runtime
WORKDIR /app

ENV NODE_ENV=production PORT=3001

RUN mkdir logs && chown bun:bun logs

COPY --from=build /app/server.js ./

USER bun

EXPOSE 3001
CMD ["bun", "server.js"]
