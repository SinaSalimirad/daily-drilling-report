FROM oven/bun:1.5.0-slim AS build
WORKDIR /app

ENV NEXT_TELEMETRY_DISABLED=1

COPY package.json bun.lock .npmrc ./
COPY --parents apps/*/package.json packages/*/package.json ./

RUN --mount=type=cache,target=/root/.bun/install/cache \
    bun install --frozen-lockfile

COPY tsconfig.base.json ./
COPY packages ./packages
COPY apps/api/src ./apps/api/src
COPY apps/web ./apps/web

WORKDIR /app/apps/web

RUN --mount=type=cache,target=/app/apps/web/.next/cache \
    bun --bun run build

FROM node:26.15-bookworm-slim AS runtime
WORKDIR /app

ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000

COPY --from=build --chown=node:node /app/apps/web/.next/standalone ./

WORKDIR /app/apps/web

COPY --from=build /app/apps/web/.next/static ./.next/static
COPY --from=build /app/apps/web/public ./public

USER node
EXPOSE 3000
CMD ["node", "server.js"]
