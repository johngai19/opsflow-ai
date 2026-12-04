# OpsFlow AI — container image (server mode: `next start`, so the Claude
# server module in lib/claude.ts can run with ANTHROPIC_API_KEY set).
# For the static GitHub Pages demo use `npm run build` with output: 'export' instead.
# NOTE: no package-lock.json is tracked in this repo, so install with
# `npm install` (not `npm ci`, which requires a lockfile and fails in CI).
# BUILD_ID is passed by CI (the image tag) and written to out/build-id.txt
# so a deployed version flip is observable from the public internet.
FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm install --no-audit --no-fund

FROM node:20-alpine AS builder
ARG BUILD_ID=dev-unset
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Build the static export by default; comment out to keep the server build.
RUN npm run build
RUN echo "$BUILD_ID" > /app/out/build-id.txt

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/out ./out
COPY --from=builder /app/package.json ./package.json
RUN npm install --omit=dev --no-audit --no-fund serve@14
EXPOSE 3000
CMD ["npx", "serve", "-s", "out", "-l", "3000"]
