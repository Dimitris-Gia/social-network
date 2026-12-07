# Backend image: Go server + app + SQLite database.
# Multi-stage: stage 1 has the Go compiler, stage 2 only has the binary,
# so the final image is small (~25 MB) but still non-empty for `docker ps -a -s`.

# ---- Stage 1: build ----
# Must match the `go` line in go.mod (1.26), otherwise Go tries to download
# a newer toolchain during the build.
FROM golang:1.26-alpine AS build

# mattn/go-sqlite3 is C code wrapped in Go (CGO), so it needs a C compiler.
RUN apk add --no-cache gcc musl-dev

WORKDIR /src

# Copy only go.mod/go.sum first: Docker caches this layer, so dependencies
# are downloaded again only when they change, not on every code edit.
COPY go.mod go.sum ./
RUN go mod download

COPY . .
# -s -w strips debug symbols to make the binary smaller.
RUN CGO_ENABLED=1 GOOS=linux go build -ldflags="-s -w" -o /out/server .

# ---- Stage 2: run ----
# Same libc (musl) as the build stage, so the CGO binary runs here.
FROM alpine:3.22

# sqlite: lets auditors run `docker exec -it backend sqlite3 /app/data/social.db .tables`
# tzdata: correct times for events if TZ is set
# A non-root user: if someone ever broke into the app, they would not be root.
RUN apk add --no-cache sqlite tzdata \
    && addgroup -S app && adduser -S -G app app

# Working directory /app, so the relative migrations path
# file://pkg/db/migrations/sqlite works the same as when running from backend/.
WORKDIR /app

COPY --from=build /out/server ./server
# Migrations are read from disk on every start, so they must be in the image.
COPY pkg/db/migrations ./pkg/db/migrations

# data/ and uploads/ become Docker volumes. Creating them here owned by `app`
# means a fresh named volume starts with the right owner.
RUN mkdir -p data uploads && chown -R app:app data uploads
USER app

ENV DB_PATH=data/social.db \
    UPLOADS_DIR=uploads \
    PORT=8080

EXPOSE 8080

# GET /api/health pings the DB. docker-compose waits for this before
# starting the frontend. (wget comes with Alpine's busybox.)
HEALTHCHECK --interval=10s --timeout=3s --start-period=10s --retries=5 \
    CMD wget -qO- http://127.0.0.1:8080/api/health >/dev/null || exit 1

CMD ["./server"]
