type Value = string | number | null;

interface Statement {
  bind(...values: Value[]): Statement;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<{ results: T[] }>;
}

interface Database {
  prepare(sql: string): Statement;
  batch(statements: Statement[]): Promise<unknown>;
}

// Construct this context from the verified company employee session.
export interface Actor {
  companyId: string;
  memberId: string;
  accountsRole: string;
}

export interface RecordKey {
  app: string;
  recordType: string;
  recordId: string;
}

interface Change {
  previousRevision: number;
  before: object | null;
  after: object;
  reason: string;
  // Company-scoped insert or compare-and-set update that affects exactly one row.
  write: Statement;
}

interface VerifiedSignature {
  memberId: string;
  reference: string;
  verifiedAt: number;
}

export class Forbidden extends Error {
  readonly status = 403;
}

const recordScope = 'company_id = ? AND app = ? AND record_type = ? AND record_id = ?';

function recordValues(actor: Actor, key: RecordKey): string[] {
  return [actor.companyId, key.app, key.recordType, key.recordId];
}

export function requireSystemManagement(actor: Actor): void {
  if (actor.accountsRole !== 'owner' && actor.accountsRole !== 'company_admin') {
    throw new Forbidden('System management requires an Accounts owner or company admin');
  }
}

export async function requireReleaseApproval(db: Database, actor: Actor): Promise<void> {
  const assignment = await db.prepare(
    'SELECT 1 FROM gmp_quality_responsibles WHERE company_id = ? AND member_id = ?',
  ).bind(actor.companyId, actor.memberId).first();
  if (!assignment) throw new Forbidden('Release requires a designated quality responsible');
}

export async function setQualityResponsible(
  db: Database, actor: Actor, memberId: string, assigned: boolean, reason: string,
): Promise<void> {
  requireSystemManagement(actor);
  if (!reason.trim()) throw new Error('A role change reason is required');
  const sql = assigned
    ? 'INSERT INTO gmp_quality_responsibles (company_id, member_id) VALUES (?, ?) ON CONFLICT DO NOTHING'
    : 'DELETE FROM gmp_quality_responsibles WHERE company_id = ? AND member_id = ?';
  await db.batch([
    db.prepare(sql).bind(actor.companyId, memberId),
    db.prepare(`INSERT INTO gmp_audit_events
      (id, company_id, app, record_type, record_id, action, actor_id, occurred_at, reason)
      SELECT ?, ?, 'platform', 'quality_responsible', ?, ?, ?, ?, ? WHERE changes() = 1`)
      .bind(crypto.randomUUID(), actor.companyId, memberId, assigned ? 'assigned' : 'removed',
        actor.memberId, new Date().toISOString(), reason),
  ]);
}

function changeStatements(db: Database, actor: Actor, key: RecordKey, change: Change): Statement[] {
  const revision = change.previousRevision + 1;
  const timestamp = new Date().toISOString();
  const scope = recordValues(actor, key);
  return [
    change.write,
    // A zero-row or multi-row write aborts the transaction before history can diverge.
    db.prepare(`INSERT INTO gmp_record_revisions
      (company_id, app, record_type, record_id, revision, actor_id, recorded_at, reason, before_json, after_json)
      VALUES (?, ?, ?, ?, CASE WHEN changes() = 1 THEN ? ELSE NULL END, ?, ?, ?, ?, ?)`)
      .bind(...scope, revision, actor.memberId, timestamp, change.reason,
        change.before === null ? null : JSON.stringify(change.before), JSON.stringify(change.after)),
    db.prepare(`INSERT INTO gmp_audit_events
      (id, company_id, app, record_type, record_id, revision, action, actor_id, occurred_at, reason)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(crypto.randomUUID(), ...scope, revision, revision === 1 ? 'created' : 'updated',
        actor.memberId, timestamp, change.reason),
  ];
}

export async function saveRecordChange(
  db: Database, actor: Actor, key: RecordKey, change: Change,
): Promise<void> {
  await db.batch(changeStatements(db, actor, key, change));
}

function signatureStatement(
  db: Database, actor: Actor, key: RecordKey, revision: number, meaning: string, verified: VerifiedSignature,
): Statement {
  return db.prepare(`INSERT INTO gmp_signatures
    (company_id, app, record_type, record_id, revision, meaning, signer_id, signed_at, accounts_signature_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .bind(...recordValues(actor, key), revision, meaning, verified.memberId,
      new Date(verified.verifiedAt).toISOString(), verified.reference);
}

export async function signRecordRevision(
  db: Database, actor: Actor, key: RecordKey, revision: number, meaning: string, verified: VerifiedSignature,
): Promise<void> {
  if (meaning === 'released') throw new Forbidden('Use the release approval operation');
  await db.batch([signatureStatement(db, actor, key, revision, meaning, verified)]);
}

export async function saveSignedRecordChange(
  db: Database, actor: Actor, key: RecordKey, change: Change, meaning: string, verified: VerifiedSignature,
): Promise<void> {
  if (meaning === 'released') throw new Forbidden('Use the release approval operation');
  await db.batch([
    ...changeStatements(db, actor, key, change),
    signatureStatement(db, actor, key, change.previousRevision + 1, meaning, verified),
  ]);
}

export async function approveRelease(
  db: Database, actor: Actor, key: RecordKey, change: Change, verified: VerifiedSignature,
): Promise<void> {
  await requireReleaseApproval(db, actor);
  if (verified.memberId !== actor.memberId) throw new Forbidden('Release requires the approver’s own signature');
  // The signature trigger rechecks the designation inside the same transaction as the status change.
  await db.batch([
    ...changeStatements(db, actor, key, change),
    signatureStatement(db, actor, key, change.previousRevision + 1, 'released', verified),
  ]);
}

export async function readRecordHistory(db: Database, actor: Actor, key: RecordKey) {
  const scope = recordValues(actor, key);
  const [revisions, signatures, audit] = await Promise.all([
    db.prepare(`SELECT * FROM gmp_record_revisions WHERE ${recordScope} ORDER BY revision`).bind(...scope).all(),
    db.prepare(`SELECT * FROM gmp_signatures WHERE ${recordScope} ORDER BY revision, signed_at`).bind(...scope).all(),
    db.prepare(`SELECT * FROM gmp_audit_events WHERE ${recordScope} ORDER BY revision, occurred_at`).bind(...scope).all(),
  ]);
  return { revisions: revisions.results, signatures: signatures.results, audit: audit.results };
}
