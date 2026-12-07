# Social Network

A Facebook-like social network with Discord-like chat, built for the Zone01 Athens / 01-edu [`social-network`](https://github.com/01-edu/public/tree/master/subjects/social-network) project.

Users can register, follow each other, publish posts with three privacy levels, join groups, create events and chat in real time, with notifications on every page.

---

## Features

| Area | What it does |
| --- | --- |
| **Accounts** | Register (email, password, first name, last name, date of birth; avatar, nickname and "about me" optional), login, logout. Sessions survive a refresh and stay separate per browser. |
| **Profiles** | Public or private. A private profile's info, posts and follower lists are hidden from non-followers **on the server**, not only in the UI. |
| **Followers** | Following a public profile is instant. Following a private profile sends a request that the owner accepts or declines. |
| **Posts & comments** | Text plus an optional JPEG / PNG / GIF image. Privacy: **public**, **almost private** (followers only), **private** (chosen followers only). |
| **Groups** | Anyone can create a group. Members invite their followers; invitees accept or decline. Join requests are approved only by the creator. Group posts, comments and chat are members-only. |
| **Events** | Group events with title, description, date/time and **Going / Not going**. |
| **Chat** | Private chat over WebSockets between users where at least one follows the other, and a chat room per group. Emoji picker included. |
| **Notifications** | A bell on every page, separate from the chat badge: follow requests, group invites, join requests and new group events. Requests can be accepted or declined from the notification. |

---

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React (Vite), react-router-dom |
| Web server | Caddy: serves the React build and reverse-proxies `/api`, `/ws` and `/uploads` to the backend |
| Backend | Go (1.22+ `net/http` routing) |
| Database | SQLite, with migrations applied on every start |
| Real-time | WebSockets |
| Containers | Docker, two images: `backend` and `frontend` |

### Go packages used

Only the packages allowed by the subject:

- Go standard library
- `github.com/gorilla/websocket`: WebSocket connections
- `github.com/golang-migrate/migrate`: database migrations
- `github.com/mattn/go-sqlite3`: SQLite driver
- `golang.org/x/crypto/bcrypt`: password hashing
- `github.com/google/uuid` (or `gofrs/uuid`): session IDs and image file names

Caddy runs as its own program in the frontend container. It is **not** imported as a Go module.

---

## Running the project

### With Docker (recommended)

Requirements: Docker and Docker Compose.

If `docker` on your machine is actually Podman (rootless), start the Podman API socket once first. Otherwise `docker compose` fails with `podman.sock: no such file or directory`. `--now` starts it right away, and `enable` keeps it starting after every reboot:

```bash
systemctl --user enable --now podman.socket
```

```bash
./build.sh
# or, equivalently:
docker compose up --build
```

Then open **http://localhost:8000**.

```bash
docker ps -a              # both containers: backend and frontend
docker compose down       # stop
docker compose down -v    # stop and delete the database and uploaded images
```

| Container | Port | Role |
| --- | --- | --- |
| `frontend` | 8000 → 80 | Caddy: React build + reverse proxy to the backend |
| `backend` | 8080 | Go API, WebSocket hub, migrations, uploaded images |

### Without Docker (development)

Requirements: Go 1.22+, a C compiler (gcc, needed by `go-sqlite3`), Node.js 18+.

```bash
# terminal 1: backend on :8080
cd backend
go run .

# terminal 2: frontend on :5173
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173**. The Vite dev server proxies `/api`, `/ws` and `/uploads` to `localhost:8080`, so the browser only ever talks to one origin: the session cookie is always sent and no CORS setup is needed.

---

## Database

The database file is created and migrated automatically on the first start.

| | Path |
| --- | --- |
| Local | `backend/data/social.db` |
| Docker | `/app/data/social.db` in the `backend` container (Docker volume `db-data`) |
| Migrations | `backend/pkg/db/migrations/sqlite/` |

To inspect it:

```bash
# local
sqlite3 backend/data/social.db ".tables"

# Docker
docker exec -it backend sqlite3 /app/data/social.db ".tables"
```

### Migrations

Every table has a numbered `.up.sql` and `.down.sql` pair. `backend/pkg/db/sqlite/sqlite.go` opens the connection (with foreign keys on) and runs golang-migrate from `file://pkg/db/migrations/sqlite` on every start, so the schema is always up to date.

| # | Table |
| --- | --- |
| 000001 | users |
| 000002 | sessions |
| 000003 | follows |
| 000004 | posts |
| 000005 | post_allowed_viewers |
| 000006 | comments |
| 000007 | groups |
| 000008 | group_members |
| 000009 | events |
| 000010 | event_responses |
| 000011 | messages |
| 000012 | notifications |
| 000013 | seed data (demo users, posts and a group) |

---

## Project structure

```
social-network/
├── backend/
│   ├── server.go              # SERVER: opens the DB, runs migrations, registers routes, listens on :8080
│   ├── Dockerfile
│   └── pkg/
│       ├── db/                # DATABASE
│       │   ├── migrations/sqlite/   numbered .up.sql / .down.sql files
│       │   └── sqlite/sqlite.go     connection + migration runner
│       ├── models/            # DATABASE: SQL queries per entity
│       ├── handlers/          # APP: HTTP handlers, permission checks
│       ├── middleware/        # APP: session authentication
│       ├── websocket/         # APP: chat + live notification hub
│       └── utils/             # APP: JSON helpers, image upload
├── frontend/
│   ├── Dockerfile
│   ├── Caddyfile
│   └── src/
│       ├── api/               # one fetch module per area
│       ├── context/           # AuthContext, WebSocketContext
│       ├── hooks/
│       ├── components/
│       └── pages/
├── docs/
│   ├── API.md                 # endpoint contract
│   └── ERD.md                 # database diagram
├── docker-compose.yml
└── build.sh
```

**Server / App / Database separation**

- **Server:** `backend/server.go` (plus Caddy in the frontend container)
- **App:** `pkg/handlers`, `pkg/middleware`, `pkg/websocket`, `pkg/utils`
- **Database:** `pkg/db` and `pkg/models`

Handlers never write SQL; models never touch the HTTP request. A handler reads the user ID from the request context, asks a model whether that user may see or change something, and answers with JSON.

The full endpoint list is in [`docs/API.md`](docs/API.md) and the schema in [`docs/ERD.md`](docs/ERD.md).

---

## Security

- **Passwords** are hashed with bcrypt and never stored, logged or returned.
- **Sessions:** a random UUID in an `HttpOnly`, `SameSite=Lax` cookie, stored in the `sessions` table with a 7-day expiry. Logout deletes the session row.
- **Login** returns one generic error for an unknown email or a wrong password.
- **SQL injection:** every query uses `?` placeholders; user input is never concatenated into SQL.
- **XSS:** React escapes all rendered text; `dangerouslySetInnerHTML` is not used.
- **Authorization on the backend:** private profiles, post privacy, group membership and the chat follow rule are checked on every request, not only hidden in the UI.
- **Ownership in the query:** "is this mine?" checks are part of the `WHERE` clause, so guessing another ID returns `404`.
- **Images:** the type is detected from the file's bytes (JPEG, PNG, GIF only), size is capped at 5 MB, and files get a UUID name, so uploads can't overwrite files or smuggle HTML/JS.

---

## License

This project is released under the MIT License – see [LICENSE](LICENSE).