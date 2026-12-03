-- Owner: A/B
-- Add the group_message notification type without losing existing notifications.
PRAGMA foreign_keys=OFF;

ALTER TABLE notifications RENAME TO notifications_before_group_messages;

CREATE TABLE notifications (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    actor_id   INTEGER REFERENCES users(id) ON DELETE CASCADE,
    type       TEXT    NOT NULL CHECK (type IN (
                   'follow_request', 'group_invite', 'group_join_request', 'group_event',
                   'group_message', 'follow_accepted', 'new_follower')),
    group_id   INTEGER REFERENCES groups(id) ON DELETE CASCADE,
    event_id   INTEGER REFERENCES events(id) ON DELETE CASCADE,
    is_read    INTEGER NOT NULL DEFAULT 0 CHECK (is_read IN (0, 1)),
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO notifications (id, user_id, actor_id, type, group_id, event_id, is_read, created_at)
SELECT id, user_id, actor_id, type, group_id, event_id, is_read, created_at
FROM notifications_before_group_messages;

DROP TABLE notifications_before_group_messages;

CREATE INDEX idx_notifications_user_read ON notifications(user_id, is_read);

PRAGMA foreign_keys=ON;
