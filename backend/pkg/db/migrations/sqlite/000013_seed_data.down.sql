-- Owner: C (bonus, week 3)
-- Remove only the demo data created by 000013_seed_data.up.sql.

DELETE FROM posts
WHERE content IN (
    'Welcome to the seed demo group. This post is for members only.',
    'Seed member post: Bob can chat and post in this group.'
);

DELETE FROM group_members
WHERE group_id IN (
    SELECT id FROM groups
    WHERE title = 'Seed Demo Group'
      AND description = 'Auditor-friendly group for posts, events, invitations, and chat'
);

DELETE FROM follows
WHERE follower_id IN (
        SELECT id FROM users WHERE email IN (
            'seed.alice@example.com',
            'seed.bob@example.com',
            'seed.carol@example.com'
        )
    )
   OR following_id IN (
        SELECT id FROM users WHERE email IN (
            'seed.alice@example.com',
            'seed.bob@example.com',
            'seed.carol@example.com'
        )
    );

DELETE FROM groups
WHERE title = 'Seed Demo Group'
  AND description = 'Auditor-friendly group for posts, events, invitations, and chat';

DELETE FROM users
WHERE email IN (
    'seed.alice@example.com',
    'seed.bob@example.com',
    'seed.carol@example.com'
);

DROP TABLE IF EXISTS _seed_requested;
