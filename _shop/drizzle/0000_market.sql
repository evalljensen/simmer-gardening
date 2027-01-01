CREATE TABLE IF NOT EXISTS gardens (owner TEXT PRIMARY KEY, revision INTEGER NOT NULL, data TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS subscriptions (endpoint TEXT PRIMARY KEY, owner TEXT NOT NULL, subscription TEXT NOT NULL, last_sent TEXT NOT NULL DEFAULT '');
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS sender (id INTEGER PRIMARY KEY, keys TEXT NOT NULL);
