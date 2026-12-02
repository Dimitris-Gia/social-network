-- Owner: C (bonus, week 3)
-- Demo accounts all use password: password123
-- SEED_DB=true enables these rows in sqlite.Open before migrations run.

INSERT OR IGNORE INTO users
    (email, password_hash, first_name, last_name, date_of_birth, nickname, about_me, is_private)
SELECT 'seed.alice@example.com', '$2a$10$NSDftS1eXniFMNPtIRV7ZuK2GPQFCevCwC9c7Oh5WH5kNi7tIgsam', 'Alice', 'Seed', '1998-04-12', 'alice_seed', 'Seed account for public-profile testing', 0
WHERE EXISTS (SELECT 1 FROM _seed_requested WHERE enabled = 1);

INSERT OR IGNORE INTO users
    (email, password_hash, first_name, last_name, date_of_birth, nickname, about_me, is_private)
SELECT 'seed.bob@example.com', '$2a$10$NSDftS1eXniFMNPtIRV7ZuK2GPQFCevCwC9c7Oh5WH5kNi7tIgsam', 'Bob', 'Seed', '1999-08-23', 'bob_seed', 'Seed account for private-profile testing', 1
WHERE EXISTS (SELECT 1 FROM _seed_requested WHERE enabled = 1);

INSERT OR IGNORE INTO users
    (email, password_hash, first_name, last_name, date_of_birth, nickname, about_me, is_private)
SELECT 'seed.carol@example.com', '$2a$10$NSDftS1eXniFMNPtIRV7ZuK2GPQFCevCwC9c7Oh5WH5kNi7tIgsam', 'Carol', 'Seed', '2001-01-17', 'carol_seed', 'Seed account for group and chat testing', 0
WHERE EXISTS (SELECT 1 FROM _seed_requested WHERE enabled = 1);

INSERT OR IGNORE INTO follows (follower_id, following_id, status)
SELECT a.id, b.id, 'accepted'
FROM users a
JOIN users b ON b.email = 'seed.bob@example.com'
WHERE a.email = 'seed.alice@example.com'
  AND EXISTS (SELECT 1 FROM _seed_requested WHERE enabled = 1);

INSERT OR IGNORE INTO follows (follower_id, following_id, status)
SELECT b.id, a.id, 'accepted'
FROM users b
JOIN users a ON a.email = 'seed.alice@example.com'
WHERE b.email = 'seed.bob@example.com'
  AND EXISTS (SELECT 1 FROM _seed_requested WHERE enabled = 1);

INSERT OR IGNORE INTO follows (follower_id, following_id, status)
SELECT c.id, a.id, 'accepted'
FROM users c
JOIN users a ON a.email = 'seed.alice@example.com'
WHERE c.email = 'seed.carol@example.com'
  AND EXISTS (SELECT 1 FROM _seed_requested WHERE enabled = 1);

INSERT INTO groups (creator_id, title, description)
SELECT id, 'Seed Demo Group', 'Auditor-friendly group for posts, events, invitations, and chat'
FROM users
WHERE email = 'seed.alice@example.com'
  AND EXISTS (SELECT 1 FROM _seed_requested WHERE enabled = 1)
  AND NOT EXISTS (
      SELECT 1 FROM groups
      WHERE title = 'Seed Demo Group'
        AND description = 'Auditor-friendly group for posts, events, invitations, and chat'
  );

INSERT OR IGNORE INTO group_members (group_id, user_id, status)
SELECT g.id, u.id, 'member'
FROM groups g
JOIN users u ON u.email IN (
    'seed.alice@example.com',
    'seed.bob@example.com',
    'seed.carol@example.com'
)
WHERE g.title = 'Seed Demo Group'
  AND g.description = 'Auditor-friendly group for posts, events, invitations, and chat'
  AND EXISTS (SELECT 1 FROM _seed_requested WHERE enabled = 1);

INSERT INTO posts (user_id, group_id, content, privacy)
SELECT u.id, g.id, 'Welcome to the seed demo group. This post is for members only.', 'public'
FROM users u
JOIN groups g ON g.title = 'Seed Demo Group'
WHERE u.email = 'seed.alice@example.com'
  AND g.description = 'Auditor-friendly group for posts, events, invitations, and chat'
  AND EXISTS (SELECT 1 FROM _seed_requested WHERE enabled = 1)
  AND NOT EXISTS (
      SELECT 1 FROM posts p
      WHERE p.group_id = g.id
        AND p.content = 'Welcome to the seed demo group. This post is for members only.'
  );

INSERT INTO posts (user_id, group_id, content, privacy)
SELECT u.id, g.id, 'Seed member post: Bob can chat and post in this group.', 'public'
FROM users u
JOIN groups g ON g.title = 'Seed Demo Group'
WHERE u.email = 'seed.bob@example.com'
  AND g.description = 'Auditor-friendly group for posts, events, invitations, and chat'
  AND EXISTS (SELECT 1 FROM _seed_requested WHERE enabled = 1)
  AND NOT EXISTS (
      SELECT 1 FROM posts p
      WHERE p.group_id = g.id
        AND p.content = 'Seed member post: Bob can chat and post in this group.'
  );
