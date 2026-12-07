# Frontend image: the React build served by Caddy.
# Caddy is also the "server" in front of the app: it forwards /api, /ws and
# /uploads to the backend container (see Caddyfile).

# ---- Stage 1: build the React app ----
FROM node:22-alpine AS build
WORKDIR /app

# Copy the lock file first so `npm ci` is cached until dependencies change.
# npm ci installs exactly what package-lock.json says (reproducible builds).
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
# Vite writes static HTML/CSS/JS to dist/
RUN npm run build

# ---- Stage 2: serve it ----
# Node is not in the final image: only Caddy and the static files.
FROM caddy:2-alpine

COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist /srv

EXPOSE 80

HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=5 \
    CMD wget -qO- http://127.0.0.1:80/ >/dev/null || exit 1

# The caddy image's default command already runs /etc/caddy/Caddyfile.
