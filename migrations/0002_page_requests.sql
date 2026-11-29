CREATE TABLE IF NOT EXISTS daily_page_requests (
 site_id TEXT NOT NULL,
 day TEXT NOT NULL,
 page TEXT NOT NULL,
 requests INTEGER NOT NULL DEFAULT 0,
 PRIMARY KEY(site_id,day,page)
);
