# OpsFlow AI — container image: static export served by nginx on :80.
# (The old runner used `serve -s`, which falls back to index.html for every
# path, so per-route prerendered HTML was never served. nginx with
# try_files serves each route's own exported file instead.)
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

FROM nginx:alpine
COPY --from=builder /app/out /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
