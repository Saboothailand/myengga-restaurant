CREATE TABLE gmp_quality_responsibles (
  company_id TEXT NOT NULL,
  member_id TEXT NOT NULL,
  PRIMARY KEY (company_id, member_id)
);

CREATE TABLE gmp_record_revisions (
  company_id TEXT NOT NULL,
  app TEXT NOT NULL,
  record_type TEXT NOT NULL,
  record_id TEXT NOT NULL,
  revision INTEGER NOT NULL CHECK (revision > 0),
  actor_id TEXT NOT NULL,
  recorded_at TEXT NOT NULL,
  reason TEXT NOT NULL CHECK (length(trim(reason)) > 0),
  before_json TEXT CHECK (before_json IS NULL OR json_valid(before_json)),
  after_json TEXT NOT NULL CHECK (json_valid(after_json)),
  CHECK ((revision = 1 AND before_json IS NULL) OR (revision > 1 AND before_json IS NOT NULL)),
  PRIMARY KEY (company_id, app, record_type, record_id, revision)
);

CREATE TRIGGER gmp_revisions_require_previous
BEFORE INSERT ON gmp_record_revisions
WHEN NEW.revision > 1 AND NOT EXISTS (
  SELECT 1 FROM gmp_record_revisions
  WHERE company_id = NEW.company_id AND app = NEW.app
    AND record_type = NEW.record_type AND record_id = NEW.record_id
    AND revision = NEW.revision - 1
)
BEGIN
  SELECT RAISE(ABORT, 'Previous record revision is missing');
END;

CREATE TABLE gmp_signatures (
  company_id TEXT NOT NULL,
  app TEXT NOT NULL,
  record_type TEXT NOT NULL,
  record_id TEXT NOT NULL,
  revision INTEGER NOT NULL,
  meaning TEXT NOT NULL CHECK (length(trim(meaning)) > 0),
  signer_id TEXT NOT NULL,
  signed_at TEXT NOT NULL,
  accounts_signature_id TEXT NOT NULL UNIQUE,
  FOREIGN KEY (company_id, app, record_type, record_id, revision)
    REFERENCES gmp_record_revisions (company_id, app, record_type, record_id, revision)
);

CREATE INDEX gmp_signatures_by_revision
  ON gmp_signatures (company_id, app, record_type, record_id, revision);

CREATE TRIGGER gmp_release_requires_quality_responsible
BEFORE INSERT ON gmp_signatures
WHEN NEW.meaning = 'released' AND NOT EXISTS (
  SELECT 1 FROM gmp_quality_responsibles
  WHERE company_id = NEW.company_id AND member_id = NEW.signer_id
)
BEGIN
  SELECT RAISE(ABORT, 'Release requires a designated quality responsible');
END;

CREATE TABLE gmp_audit_events (
  id TEXT PRIMARY KEY NOT NULL,
  company_id TEXT NOT NULL,
  app TEXT NOT NULL,
  record_type TEXT NOT NULL,
  record_id TEXT NOT NULL,
  revision INTEGER,
  action TEXT NOT NULL,
  actor_id TEXT NOT NULL,
  occurred_at TEXT NOT NULL,
  reason TEXT NOT NULL,
  FOREIGN KEY (company_id, app, record_type, record_id, revision)
    REFERENCES gmp_record_revisions (company_id, app, record_type, record_id, revision)
);

CREATE INDEX gmp_audit_by_record
  ON gmp_audit_events (company_id, app, record_type, record_id, occurred_at);

CREATE TRIGGER gmp_revisions_no_update BEFORE UPDATE ON gmp_record_revisions
BEGIN SELECT RAISE(ABORT, 'Record revisions are append-only'); END;
CREATE TRIGGER gmp_revisions_no_delete BEFORE DELETE ON gmp_record_revisions
BEGIN SELECT RAISE(ABORT, 'Record revisions are append-only'); END;
CREATE TRIGGER gmp_signatures_no_update BEFORE UPDATE ON gmp_signatures
BEGIN SELECT RAISE(ABORT, 'Signatures are append-only'); END;
CREATE TRIGGER gmp_signatures_no_delete BEFORE DELETE ON gmp_signatures
BEGIN SELECT RAISE(ABORT, 'Signatures are append-only'); END;
CREATE TRIGGER gmp_audit_no_update BEFORE UPDATE ON gmp_audit_events
BEGIN SELECT RAISE(ABORT, 'Audit events are append-only'); END;
CREATE TRIGGER gmp_audit_no_delete BEFORE DELETE ON gmp_audit_events
BEGIN SELECT RAISE(ABORT, 'Audit events are append-only'); END;

-- Guard against INSERT OR REPLACE even when recursive DELETE triggers are disabled.
CREATE TRIGGER gmp_revisions_no_replace BEFORE INSERT ON gmp_record_revisions
WHEN EXISTS (
  SELECT 1 FROM gmp_record_revisions
  WHERE company_id = NEW.company_id AND app = NEW.app
    AND record_type = NEW.record_type AND record_id = NEW.record_id
    AND revision = NEW.revision
)
BEGIN SELECT RAISE(ABORT, 'Record revision already exists'); END;

CREATE TRIGGER gmp_signatures_no_replace BEFORE INSERT ON gmp_signatures
WHEN EXISTS (
  SELECT 1 FROM gmp_signatures WHERE accounts_signature_id = NEW.accounts_signature_id
)
BEGIN SELECT RAISE(ABORT, 'Signature already exists'); END;

CREATE TRIGGER gmp_audit_no_replace BEFORE INSERT ON gmp_audit_events
WHEN EXISTS (SELECT 1 FROM gmp_audit_events WHERE id = NEW.id)
BEGIN SELECT RAISE(ABORT, 'Audit event already exists'); END;

CREATE TABLE pos_records(company_id TEXT NOT NULL,site_id TEXT NOT NULL,id TEXT NOT NULL,kind TEXT NOT NULL,body TEXT NOT NULL CHECK(json_valid(body)),revision INTEGER NOT NULL DEFAULT 1,created_at TEXT NOT NULL,updated_at TEXT NOT NULL,deleted_at TEXT,PRIMARY KEY(company_id,site_id,id));
CREATE INDEX pos_records_kind ON pos_records(company_id,site_id,kind,deleted_at);
CREATE UNIQUE INDEX pos_employee_code ON pos_records(company_id,site_id,json_extract(body,'$.code')) WHERE kind='employee' AND deleted_at IS NULL;
CREATE UNIQUE INDEX pos_table_number ON pos_records(company_id,site_id,json_extract(body,'$.floor'),json_extract(body,'$.number')) WHERE kind='table' AND deleted_at IS NULL;
CREATE UNIQUE INDEX pos_active_table_order ON pos_records(company_id,site_id,json_extract(body,'$.tableId')) WHERE kind='order' AND deleted_at IS NULL AND json_extract(body,'$.status') IN ('pending','confirmed');
CREATE INDEX pos_order_date ON pos_records(company_id,site_id,json_extract(body,'$.date')) WHERE kind='order';
