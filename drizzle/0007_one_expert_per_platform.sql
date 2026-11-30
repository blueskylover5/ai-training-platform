-- One expert per platform (EXP-13, owner's request of 30 November 2026). Demo expert addresses
-- such as "outlier-07" (50 per platform) become the platform's own address, "outlier".
-- 1. Linked expert accounts: the first account linked to any of a platform's experts keeps the
--    platform's expert; any others become ordinary member accounts again.
WITH mapped AS (
  SELECT id,
         regexp_replace(expert_slug, '-[0-9]{2}$', '') AS slug,
         row_number() OVER (PARTITION BY regexp_replace(expert_slug, '-[0-9]{2}$', '') ORDER BY id) AS n
  FROM users
  WHERE expert_slug ~ '-[0-9]{2}$'
)
UPDATE users AS u
SET expert_slug = CASE WHEN m.n = 1 THEN m.slug ELSE NULL END,
    role = CASE WHEN m.n = 1 THEN u.role ELSE 'member' END
FROM mapped AS m
WHERE u.id = m.id;
--> statement-breakpoint
-- 2. Conversations: a member may have written to several experts of one platform. Their messages
--    move into the oldest of those conversations, which stays; the others are removed.
WITH mapped AS (
  SELECT id,
         first_value(id) OVER (PARTITION BY member_id, regexp_replace(expert_slug, '-[0-9]{2}$', '') ORDER BY id) AS keep
  FROM conversations
  WHERE expert_slug ~ '-[0-9]{2}$'
)
UPDATE chat_messages AS cm
SET conversation_id = m.keep
FROM mapped AS m
WHERE cm.conversation_id = m.id AND m.id <> m.keep;
--> statement-breakpoint
WITH mapped AS (
  SELECT id,
         first_value(id) OVER (PARTITION BY member_id, regexp_replace(expert_slug, '-[0-9]{2}$', '') ORDER BY id) AS keep
  FROM conversations
  WHERE expert_slug ~ '-[0-9]{2}$'
)
DELETE FROM conversations AS c
USING mapped AS m
WHERE c.id = m.id AND m.id <> m.keep;
--> statement-breakpoint
UPDATE conversations
SET expert_slug = regexp_replace(expert_slug, '-[0-9]{2}$', '')
WHERE expert_slug ~ '-[0-9]{2}$';
--> statement-breakpoint
-- 3. Each conversation's newest message and its writer, after the merge.
UPDATE conversations AS c
SET last_message_at = latest.created_at,
    last_sender = latest.sender
FROM (
  SELECT DISTINCT ON (conversation_id) conversation_id, created_at, sender
  FROM chat_messages
  ORDER BY conversation_id, id DESC
) AS latest
WHERE latest.conversation_id = c.id;
