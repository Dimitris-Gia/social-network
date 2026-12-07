# Social Network

Owner: A — fill in during week 3.

## Run in development

```bash
# backend (from backend/)
go run .

# frontend (from frontend/)
npm install
npm run dev
```

## Run with Docker

```bash
./build.sh                 # build both images, start both containers (with seed data)
SEED_DB=false ./build.sh   # same, but start with an empty database
./build.sh down            # stop the containers, keep the data
./build.sh reset           # stop the containers and delete the DB + uploaded images
```

| Container | Image | Port | What it does |
| --- | --- | --- | --- |
| `frontend` | `social-network-frontend` | 8000 → 80 | Caddy serves the React build and forwards `/api`, `/ws`, `/uploads` to the backend |
| `backend` | `social-network-backend` | 8080 → 8080 | Go server, runs the migrations on start, SQLite DB in the `db-data` volume |

Open http://localhost:8000. Check both containers are running and not empty with `docker ps -a -s`.

In Docker the seed data is on by default (`SEED_DB=true` in `docker-compose.yml`), so the test users below exist straight away.

## Database (for auditors)

Inside the backend container the database lives at `/app/data/social.db`:

```bash
docker exec -it backend sqlite3 /app/data/social.db .tables
```

See [docs/folder-structure.md](docs/folder-structure.md) for the project layout.

## Test users / seed data

The project includes optional seed data for testing with two or three browsers. Seed data is not added by default.

All seed accounts use the same password:

```text
password123
```

They are:

```text
seed.alice@example.com  public profile
seed.bob@example.com    private profile
seed.carol@example.com  public profile
```

The seed also creates accepted-follow relationships and a group called `Seed Demo Group` with two demo posts.

### Add the test users locally

From `backend/`:

```bash
SEED_DB=true go run .
```

The server must start successfully before the data is available. You can confirm the users with:

```bash
sqlite3 data/social.db "SELECT email, first_name, last_name FROM users WHERE email LIKE 'seed.%';"
```

### Remove the test users locally

From `backend/`, after stopping or while the server is running:

```bash
sqlite3 data/social.db ".read pkg/db/migrations/sqlite/000013_seed_data.down.sql"
```

Confirm the seed data was removed:

```bash
sqlite3 data/social.db "SELECT COUNT(*) AS seed_users FROM users WHERE email LIKE 'seed.%'; SELECT COUNT(*) AS seed_groups FROM groups WHERE title='Seed Demo Group'; SELECT COUNT(*) AS seed_posts FROM posts WHERE content LIKE 'Seed member post%' OR content LIKE 'Welcome to the seed demo group%';"
```

The down migration removes only the seed users, seed follows, seed group, seed memberships and seed posts. Users and data you created yourself are preserved.

To add the seed data again, run:

```bash
SEED_DB=true go run .
```
