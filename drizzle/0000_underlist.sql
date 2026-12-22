CREATE TABLE reports (
  id TEXT PRIMARY KEY,
  payload TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE leads (
  id TEXT PRIMARY KEY,
  report_id TEXT NOT NULL REFERENCES reports(id),
  email TEXT NOT NULL,
  company TEXT NOT NULL,
  role TEXT NOT NULL,
  spend TEXT NOT NULL,
  purpose TEXT NOT NULL CHECK (purpose IN ('report', 'alert', 'call')),
  created_at INTEGER NOT NULL,
  emailed_at INTEGER,
  UNIQUE (report_id, email, purpose)
);
--> statement-breakpoint
CREATE TABLE request_counters (
  scope TEXT NOT NULL,
  bucket INTEGER NOT NULL,
  count INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (scope, bucket)
);
--> statement-breakpoint
CREATE INDEX request_counters_bucket ON request_counters(bucket);
