-- Only for a database that already has tables. Deploy the new code FIRST.
-- This permanently deletes the saved move logs and old boards. Results stay.
DROP TABLE IF EXISTS moves;
UPDATE games SET player_board = '[]', ai_board = '[]', called = '[]' WHERE status <> 'playing';
