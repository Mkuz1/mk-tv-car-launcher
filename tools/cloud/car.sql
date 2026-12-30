-- Cloudflare D1 database "mk-launcher-car" (bound as CAR in wrangler.toml): "Control from my phone".
-- Encrypted blocks and hashes only. Run once: wrangler d1 execute mk-launcher-car --remote --file tools/cloud/car.sql
CREATE TABLE IF NOT EXISTS box (id TEXT PRIMARY KEY, car TEXT NOT NULL, ctl TEXT NOT NULL, state BLOB, at INTEGER NOT NULL, seen INTEGER NOT NULL DEFAULT 0, fails INTEGER NOT NULL DEFAULT 0, lock INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS cmd (box TEXT NOT NULL, n TEXT NOT NULL, at INTEGER NOT NULL, body BLOB NOT NULL, PRIMARY KEY (box, n));
