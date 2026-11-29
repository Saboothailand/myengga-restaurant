CREATE TABLE IF NOT EXISTS documents(site_id TEXT NOT NULL,key TEXT NOT NULL,body TEXT NOT NULL,revision INTEGER NOT NULL DEFAULT 1,updated_at TEXT NOT NULL,updated_by TEXT NOT NULL,PRIMARY KEY(site_id,key));
CREATE TABLE IF NOT EXISTS revisions(id TEXT PRIMARY KEY,site_id TEXT NOT NULL,key TEXT NOT NULL,body TEXT NOT NULL,revision INTEGER NOT NULL,created_at TEXT NOT NULL,actor TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS reservations(id TEXT PRIMARY KEY,site_id TEXT NOT NULL,body TEXT NOT NULL,status TEXT NOT NULL CHECK(status IN('pending','confirmed','cancelled')),created_at TEXT NOT NULL,updated_at TEXT NOT NULL,deleted_at TEXT);
CREATE TABLE IF NOT EXISTS mail_jobs(id TEXT PRIMARY KEY,reservation_id TEXT NOT NULL,kind TEXT NOT NULL,recipient TEXT NOT NULL,payload TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'pending',provider_id TEXT,last_error TEXT,updated_at TEXT NOT NULL,UNIQUE(reservation_id,kind,recipient));
CREATE TABLE IF NOT EXISTS daily_visits(site_id TEXT NOT NULL,day TEXT NOT NULL,page TEXT NOT NULL,country TEXT NOT NULL,device TEXT NOT NULL,views INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(site_id,day,page,country,device));
CREATE TABLE IF NOT EXISTS rate_limits(key TEXT PRIMARY KEY,count INTEGER NOT NULL,expires INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS reservations_date ON reservations(site_id,created_at);
