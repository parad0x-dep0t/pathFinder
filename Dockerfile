# syntax=docker/dockerfile:1

# ─────────────────────────────────────────────────────────────
# Pathfinder — production image (Next.js standalone output)
# Build:  docker build -t pathfinder .
# Run:    docker run -p 3000:3000 pathfinder
# ─────────────────────────────────────────────────────────────

# 1) Install dependencies (cached layer)
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# 2) Build the app. The `prebuild` hook compiles content/*.yaml and
#    content/guides/**/*.md into src/lib/*.generated.ts, then `next build`
#    bundles everything (output: 'standalone').
FROM node:22-alpine AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# 3) Minimal runtime image — only the standalone server + static assets.
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

# Run as an unprivileged user
RUN addgroup -g 1001 -S nodejs && adduser -S nextjs -u 1001

# Standalone bundle traces exactly the node_modules it needs
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 3000

CMD ["node", "server.js"]
