# syntax=docker/dockerfile:1
# Production image: Next.js standalone output plus production node_modules for the migrate step.
ARG NODE_VERSION=26.13.1
ARG PNPM_VERSION=12.23.0

FROM node:${NODE_VERSION}-slim AS base
ARG PNPM_VERSION
RUN npm install --global pnpm@${PNPM_VERSION}
WORKDIR /app

# All dependencies, for the build.
FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

FROM deps AS build
COPY . .
RUN pnpm build

# Runtime dependencies only, for scripts/migrate.ts.
FROM base AS prod-deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile --prod

FROM node:${NODE_VERSION}-slim AS runner
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000 \
    DATABASE_PATH=/data/app.db
WORKDIR /app

# Mount a volume here; it is created owned by the non-root user so a new named volume is writable.
RUN mkdir /data && chown node:node /data

COPY --from=prod-deps --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
# The migrate service runs `node scripts/migrate.ts` from this same image.
COPY --chown=node:node drizzle ./drizzle
COPY --chown=node:node lib ./lib
COPY --chown=node:node scripts/migrate.ts ./scripts/migrate.ts

USER node
EXPOSE 3000
VOLUME /data

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD ["node", "-e", "fetch(`http://127.0.0.1:${process.env.PORT}/api/health`,{signal:AbortSignal.timeout(4000)}).then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]

CMD ["node", "server.js"]
