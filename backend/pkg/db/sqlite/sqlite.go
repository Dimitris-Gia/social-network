// Owner: C
// Package sqlite opens the SQLite database and applies the migrations in
// pkg/db/migrations/sqlite on every start.
package sqlite

import (
	"database/sql"
	"errors"
	"fmt"
	"os"
	"path/filepath"

	"github.com/golang-migrate/migrate/v4"
	sqlite3migrate "github.com/golang-migrate/migrate/v4/database/sqlite3"
	_ "github.com/golang-migrate/migrate/v4/source/file"
	_ "github.com/mattn/go-sqlite3"
)

// MigrationsPath is relative to the backend's working directory, which is
// backend/ locally and /app in Docker.
const MigrationsPath = "file://pkg/db/migrations/sqlite"

// Open connects to the database at path (creating its folder if needed),
// turns on foreign keys and applies every pending migration.
func Open(path string) (*sql.DB, error) {
	if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
		return nil, fmt.Errorf("create db folder: %w", err)
	}

	// Foreign keys are off by default in SQLite; without _foreign_keys=on no
	// ON DELETE CASCADE happens. busy_timeout avoids "database is locked"
	// errors when two requests write at the same time.
	dsn := fmt.Sprintf("file:%s?_foreign_keys=on&_busy_timeout=5000", path)
	db, err := sql.Open("sqlite3", dsn)
	if err != nil {
		return nil, fmt.Errorf("open db: %w", err)
	}
	if err := db.Ping(); err != nil {
		db.Close()
		return nil, fmt.Errorf("ping db: %w", err)
	}

	// Migration 000013 is opt-in. Tests and normal local starts do not seed;
	// Docker or a local `SEED_DB=true` start sets the marker to 1 before migrate.
	if _, err := db.Exec(`CREATE TABLE IF NOT EXISTS _seed_requested (
		enabled INTEGER NOT NULL CHECK (enabled IN (0, 1))
	)`); err != nil {
		db.Close()
		return nil, fmt.Errorf("create seed marker: %w", err)
	}
	if _, err := db.Exec(`DELETE FROM _seed_requested`); err != nil {
		db.Close()
		return nil, fmt.Errorf("reset seed marker: %w", err)
	}
	seedEnabled := 0
	if os.Getenv("SEED_DB") == "true" {
		seedEnabled = 1
	}
	if _, err := db.Exec(`INSERT INTO _seed_requested (enabled) VALUES (?)`, seedEnabled); err != nil {
		db.Close()
		return nil, fmt.Errorf("set seed marker: %w", err)
	}

	if err := Migrate(db); err != nil {
		db.Close()
		return nil, err
	}
	if os.Getenv("SEED_DB") == "true" {
		if err := ensureSeedData(db); err != nil {
			db.Close()
			return nil, fmt.Errorf("apply seed data: %w", err)
		}
	}
	return db, nil
}

// Migrate applies every migration that has not run yet.
func Migrate(db *sql.DB) error {
	driver, err := sqlite3migrate.WithInstance(db, &sqlite3migrate.Config{})
	if err != nil {
		return fmt.Errorf("migrate driver: %w", err)
	}
	m, err := migrate.NewWithDatabaseInstance(MigrationsPath, "sqlite3", driver)
	if err != nil {
		return fmt.Errorf("load migrations: %w", err)
	}
	if err := m.Up(); err != nil && !errors.Is(err, migrate.ErrNoChange) {
		return fmt.Errorf("apply migrations: %w", err)
	}
	return nil
}

// ensureSeedData makes the bonus seed repeatable for databases that reached
// migration 13 before SEED_DB=true was used. It is intentionally never called
// unless SEED_DB=true, so tests and normal starts stay seed-free.
func ensureSeedData(db *sql.DB) error {
	tx, err := db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()

	const hash = "$2a$10$NSDftS1eXniFMNPtIRV7ZuK2GPQFCevCwC9c7Oh5WH5kNi7tIgsam"
	seedUsers := []struct {
		email, firstName, lastName, dob, nickname, about string
		private                                          int
	}{
		{"seed.alice@example.com", "Alice", "Seed", "1998-04-12", "alice_seed", "Seed account for public-profile testing", 0},
		{"seed.bob@example.com", "Bob", "Seed", "1999-08-23", "bob_seed", "Seed account for private-profile testing", 1},
		{"seed.carol@example.com", "Carol", "Seed", "2001-01-17", "carol_seed", "Seed account for group and chat testing", 0},
	}

	for _, u := range seedUsers {
		if _, err := tx.Exec(`INSERT OR IGNORE INTO users
			(email, password_hash, first_name, last_name, date_of_birth, nickname, about_me, is_private)
			VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, u.email, hash, u.firstName, u.lastName, u.dob, u.nickname, u.about, u.private); err != nil {
			return err
		}
	}

	var alice, bob, carol, groupID int64
	for email, target := range map[string]*int64{
		"seed.alice@example.com": &alice,
		"seed.bob@example.com":   &bob,
		"seed.carol@example.com": &carol,
	} {
		if err := tx.QueryRow(`SELECT id FROM users WHERE email = ?`, email).Scan(target); err != nil {
			return err
		}
	}

	for _, relation := range [][2]int64{{alice, bob}, {bob, alice}, {carol, alice}} {
		if _, err := tx.Exec(`INSERT OR IGNORE INTO follows (follower_id, following_id, status)
			VALUES (?, ?, 'accepted')`, relation[0], relation[1]); err != nil {
			return err
		}
	}

	if _, err := tx.Exec(`INSERT INTO groups (creator_id, title, description)
		SELECT ?, 'Seed Demo Group', 'Auditor-friendly group for posts, events, invitations, and chat'
		WHERE NOT EXISTS (
			SELECT 1 FROM groups
			WHERE title = 'Seed Demo Group'
			  AND description = 'Auditor-friendly group for posts, events, invitations, and chat'
		)`, alice); err != nil {
		return err
	}
	if err := tx.QueryRow(`SELECT id FROM groups
		WHERE title = 'Seed Demo Group'
		  AND description = 'Auditor-friendly group for posts, events, invitations, and chat'`).Scan(&groupID); err != nil {
		return err
	}

	for _, memberID := range []int64{alice, bob, carol} {
		if _, err := tx.Exec(`INSERT OR IGNORE INTO group_members (group_id, user_id, status)
			VALUES (?, ?, 'member')`, groupID, memberID); err != nil {
			return err
		}
	}

	seedPosts := []struct {
		userID  int64
		content string
	}{
		{alice, "Welcome to the seed demo group. This post is for members only."},
		{bob, "Seed member post: Bob can chat and post in this group."},
	}
	for _, post := range seedPosts {
		if _, err := tx.Exec(`INSERT INTO posts (user_id, group_id, content, privacy)
			SELECT ?, ?, ?, 'public'
			WHERE NOT EXISTS (
				SELECT 1 FROM posts
				WHERE group_id = ? AND content = ?
			)`, post.userID, groupID, post.content, groupID, post.content); err != nil {
			return err
		}
	}

	return tx.Commit()
}
