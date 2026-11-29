class Forbidden extends Error {
  status = 403;
}
const recordScope = "company_id = ? AND app = ? AND record_type = ? AND record_id = ?";
function recordValues(actor, key) {
  return [actor.companyId, key.app, key.recordType, key.recordId];
}
function requireSystemManagement(actor) {
  if (actor.accountsRole !== "owner" && actor.accountsRole !== "company_admin") {
    throw new Forbidden("System management requires an Accounts owner or company admin");
  }
}
async function requireReleaseApproval(db, actor) {
  const assignment = await db.prepare(
    "SELECT 1 FROM gmp_quality_responsibles WHERE company_id = ? AND member_id = ?"
  ).bind(actor.companyId, actor.memberId).first();
  if (!assignment) throw new Forbidden("Release requires a designated quality responsible");
}
async function setQualityResponsible(db, actor, memberId, assigned, reason) {
  requireSystemManagement(actor);
  if (!reason.trim()) throw new Error("A role change reason is required");
  const sql = assigned ? "INSERT INTO gmp_quality_responsibles (company_id, member_id) VALUES (?, ?) ON CONFLICT DO NOTHING" : "DELETE FROM gmp_quality_responsibles WHERE company_id = ? AND member_id = ?";
  await db.batch([
    db.prepare(sql).bind(actor.companyId, memberId),
    db.prepare(`INSERT INTO gmp_audit_events
      (id, company_id, app, record_type, record_id, action, actor_id, occurred_at, reason)
      SELECT ?, ?, 'platform', 'quality_responsible', ?, ?, ?, ?, ? WHERE changes() = 1`).bind(
      crypto.randomUUID(),
      actor.companyId,
      memberId,
      assigned ? "assigned" : "removed",
      actor.memberId,
      (/* @__PURE__ */ new Date()).toISOString(),
      reason
    )
  ]);
}
function changeStatements(db, actor, key, change) {
  const revision = change.previousRevision + 1;
  const timestamp = (/* @__PURE__ */ new Date()).toISOString();
  const scope = recordValues(actor, key);
  return [
    change.write,
    // A zero-row or multi-row write aborts the transaction before history can diverge.
    db.prepare(`INSERT INTO gmp_record_revisions
      (company_id, app, record_type, record_id, revision, actor_id, recorded_at, reason, before_json, after_json)
      VALUES (?, ?, ?, ?, CASE WHEN changes() = 1 THEN ? ELSE NULL END, ?, ?, ?, ?, ?)`).bind(
      ...scope,
      revision,
      actor.memberId,
      timestamp,
      change.reason,
      change.before === null ? null : JSON.stringify(change.before),
      JSON.stringify(change.after)
    ),
    db.prepare(`INSERT INTO gmp_audit_events
      (id, company_id, app, record_type, record_id, revision, action, actor_id, occurred_at, reason)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).bind(
      crypto.randomUUID(),
      ...scope,
      revision,
      revision === 1 ? "created" : "updated",
      actor.memberId,
      timestamp,
      change.reason
    )
  ];
}
async function saveRecordChange(db, actor, key, change) {
  await db.batch(changeStatements(db, actor, key, change));
}
function signatureStatement(db, actor, key, revision, meaning, verified) {
  return db.prepare(`INSERT INTO gmp_signatures
    (company_id, app, record_type, record_id, revision, meaning, signer_id, signed_at, accounts_signature_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`).bind(
    ...recordValues(actor, key),
    revision,
    meaning,
    verified.memberId,
    new Date(verified.verifiedAt).toISOString(),
    verified.reference
  );
}
async function signRecordRevision(db, actor, key, revision, meaning, verified) {
  if (meaning === "released") throw new Forbidden("Use the release approval operation");
  await db.batch([signatureStatement(db, actor, key, revision, meaning, verified)]);
}
async function saveSignedRecordChange(db, actor, key, change, meaning, verified) {
  if (meaning === "released") throw new Forbidden("Use the release approval operation");
  await db.batch([
    ...changeStatements(db, actor, key, change),
    signatureStatement(db, actor, key, change.previousRevision + 1, meaning, verified)
  ]);
}
async function approveRelease(db, actor, key, change, verified) {
  await requireReleaseApproval(db, actor);
  if (verified.memberId !== actor.memberId) throw new Forbidden("Release requires the approver\u2019s own signature");
  await db.batch([
    ...changeStatements(db, actor, key, change),
    signatureStatement(db, actor, key, change.previousRevision + 1, "released", verified)
  ]);
}
async function readRecordHistory(db, actor, key) {
  const scope = recordValues(actor, key);
  const [revisions, signatures, audit] = await Promise.all([
    db.prepare(`SELECT * FROM gmp_record_revisions WHERE ${recordScope} ORDER BY revision`).bind(...scope).all(),
    db.prepare(`SELECT * FROM gmp_signatures WHERE ${recordScope} ORDER BY revision, signed_at`).bind(...scope).all(),
    db.prepare(`SELECT * FROM gmp_audit_events WHERE ${recordScope} ORDER BY revision, occurred_at`).bind(...scope).all()
  ]);
  return { revisions: revisions.results, signatures: signatures.results, audit: audit.results };
}
export {
  Forbidden,
  approveRelease,
  readRecordHistory,
  requireReleaseApproval,
  requireSystemManagement,
  saveRecordChange,
  saveSignedRecordChange,
  setQualityResponsible,
  signRecordRevision
};
