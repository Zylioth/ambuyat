-- id is a hash of the key kept on the player's phone, so the database alone cannot be used to post as someone.
CREATE TABLE players (id TEXT PRIMARY KEY, name TEXT NOT NULL, plain TEXT NOT NULL UNIQUE, joined INTEGER NOT NULL);
-- One best score per player, dish and week.
CREATE TABLE scores (player TEXT NOT NULL, dish TEXT NOT NULL, week INTEGER NOT NULL, score INTEGER NOT NULL, seconds REAL NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (player, dish, week));
CREATE INDEX scores_by_week ON scores (week, dish);
-- A cooking session that has started and not been scored yet.
CREATE TABLE runs (id TEXT PRIMARY KEY, dish TEXT NOT NULL, started INTEGER NOT NULL);
CREATE INDEX runs_by_start ON runs (started);
