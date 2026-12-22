const STAGES = Object.freeze(["AUTHORITY", "AUTHORIZATION", "ADMISSION", "ACTUATION", "EFFECT", "WITNESS"]);
const SUCCESS = Object.freeze({
  AUTHORITY: "VERIFIED",
  AUTHORIZATION: "AUTHORIZED",
  ADMISSION: "ADMITTED",
  ACTUATION: "EXECUTED",
  EFFECT: "CONFIRMED",
  WITNESS: "ATTESTED"
});
const REQUIRED = Object.freeze({
  AUTHORITY: ["authorityRef", "trustRegistryDigest", "issuerKeyId", "audience"],
  AUTHORIZATION: ["parentEventId", "principalId", "clientId", "policyVersion", "policyDigest", "capabilityId", "operationId", "targetRef", "targetDigest", "argumentsDigest"],
  ADMISSION: ["parentEventId", "decisionId", "decisionDigest", "jti", "consumerId", "replayCheck", "capabilityId", "operationId", "targetDigest", "argumentsDigest", "principalId", "clientId", "decisionIssuerKeyId"],
  ACTUATION: ["parentEventId", "executorId", "operationId", "executionStatus", "actuationReceiptDigest", "admissionDecisionDigest"],
  EFFECT: ["parentEventId", "targetRef", "targetDigest", "preimageDigest", "postimageDigest", "readbackDigest", "effectStatus", "actuationReceiptDigest"],
  WITNESS: ["parentEventId", "witnessId", "witnessKeyId", "witnessCustodyEvidenceRef", "witnessIndependenceEvidenceDigest", "independenceStatus", "attestationDigest", "effectReadbackDigest"]
});
const DIGEST = /^[0-9a-f]{64}$/;
const present = (value) => typeof value === "string" && value.length > 0;
const record = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

/**
 * Validates lineage and stage separation only. It does not verify signatures,
 * trust-root custody, policy truth, actuation, effect truth, or witness
 * independence. Those require their own independently governed verifiers.
 */
export function validateLifecycleChain(events, expected = {}) {
  const errors = [];
  const byStage = new Map();
  const eventIds = new Set();
  if (!Array.isArray(events)) return { valid: false, complete: false, missingStages: [...STAGES], errors: ["EVENTS_NOT_ARRAY"] };

  for (let i = 0; i < events.length; i += 1) {
    const event = events[i];
    if (!record(event)) { errors.push(`EVENT_${i}_NOT_OBJECT`); continue; }
    if (!STAGES.includes(event.stage)) { errors.push(`EVENT_${i}_UNKNOWN_STAGE`); continue; }
    if (byStage.has(event.stage)) errors.push(`DUPLICATE_STAGE:${event.stage}`);
    byStage.set(event.stage, event);
    if (!present(event.eventId)) errors.push(`MISSING_EVENT_ID:${event.stage}`);
    else if (eventIds.has(event.eventId)) errors.push(`DUPLICATE_EVENT_ID:${event.eventId}`);
    else eventIds.add(event.eventId);
    if (!present(event.requestId)) errors.push(`MISSING_REQUEST_ID:${event.stage}`);
    if (!DIGEST.test(event.scopeDigest ?? "")) errors.push(`INVALID_SCOPE_DIGEST:${event.stage}`);
    if (!present(event.issuer) || !present(event.controlDomain)) errors.push(`MISSING_ISSUER_OR_DOMAIN:${event.stage}`);
    if (!present(event.evidenceRef) || !DIGEST.test(event.evidenceDigest ?? "")) errors.push(`INVALID_EVIDENCE_BINDING:${event.stage}`);
    if (!present(event.recordedAt) || !Number.isFinite(Date.parse(event.recordedAt))) errors.push(`INVALID_TIMESTAMP:${event.stage}`);
    for (const field of REQUIRED[event.stage]) if (!present(event[field])) errors.push(`MISSING_${field}:${event.stage}`);
    const digestFields = { AUTHORITY: ["trustRegistryDigest"], AUTHORIZATION: ["policyDigest", "targetDigest", "argumentsDigest"], ADMISSION: ["decisionDigest", "targetDigest", "argumentsDigest"], ACTUATION: ["actuationReceiptDigest", "admissionDecisionDigest"], EFFECT: ["targetDigest", "preimageDigest", "postimageDigest", "readbackDigest", "actuationReceiptDigest"], WITNESS: ["witnessIndependenceEvidenceDigest", "attestationDigest", "effectReadbackDigest"] }[event.stage];
    for (const field of digestFields) if (!DIGEST.test(event[field] ?? "")) errors.push(`INVALID_${field}:${event.stage}`);
    if (event.stage === "AUTHORITY" && event.audience !== "ourselfd.sel-mcp") errors.push("AUTHORITY_AUDIENCE_MISMATCH");
    if (event.stage === "AUTHORITY" && event.result !== SUCCESS.AUTHORITY && !["DENIED", "REVOKED", "EXPIRED"].includes(event.result)) errors.push("INVALID_AUTHORITY_RESULT");
    if (event.stage === "AUTHORIZATION" && !["AUTHORIZED", "DENIED"].includes(event.result)) errors.push("INVALID_AUTHORIZATION_RESULT");
    if (event.stage === "ADMISSION" && !["ADMITTED", "DENIED", "REJECTED"].includes(event.result)) errors.push("INVALID_ADMISSION_RESULT");
    if (event.stage === "ADMISSION" && event.result === "ADMITTED" && event.replayCheck !== "CONSUMED") errors.push("ADMISSION_REPLAY_NOT_CONSUMED");
    if (event.stage === "ACTUATION" && event.result !== SUCCESS.ACTUATION && !["FAILED", "NOT_EXECUTED"].includes(event.result)) errors.push("INVALID_ACTUATION_RESULT");
    if (event.stage === "ACTUATION" && event.executionStatus !== event.result) errors.push("ACTUATION_RESULT_STATUS_MISMATCH");
    if (event.stage === "EFFECT" && event.result !== SUCCESS.EFFECT && !["NOT_CONFIRMED", "UNKNOWN"].includes(event.result)) errors.push("INVALID_EFFECT_RESULT");
    if (event.stage === "EFFECT" && event.effectStatus !== event.result) errors.push("EFFECT_RESULT_STATUS_MISMATCH");
    if (event.stage === "WITNESS" && event.result !== SUCCESS.WITNESS) errors.push("INVALID_WITNESS_RESULT");
  }

  if (events.length > STAGES.length) errors.push("TOO_MANY_STAGE_EVENTS");
  const ordered = [...events].filter(record).map((event) => event.stage);
  for (let i = 0; i < ordered.length; i += 1) if (ordered[i] !== STAGES[i]) errors.push(`STAGE_ORDER_OR_GAP:${ordered[i]}`);

  const first = byStage.get("AUTHORITY");
  if (first?.parentEventId) errors.push("AUTHORITY_MUST_NOT_HAVE_PARENT");
  for (let i = 1; i < STAGES.length; i += 1) {
    const current = byStage.get(STAGES[i]);
    if (!current) continue;
    const predecessor = byStage.get(STAGES[i - 1]);
    if (!predecessor) errors.push(`PREDECESSOR_MISSING:${STAGES[i]}`);
    else if (current.parentEventId !== predecessor.eventId) errors.push(`PARENT_MISMATCH:${STAGES[i]}`);
  }

  const requestIds = new Set([...byStage.values()].map((event) => event.requestId));
  const scopeDigests = new Set([...byStage.values()].map((event) => event.scopeDigest));
  if (requestIds.size > 1) errors.push("REQUEST_SCOPE_MISMATCH");
  if (scopeDigests.size > 1) errors.push("SCOPE_DIGEST_MISMATCH");
  if (expected.requestId && [...requestIds][0] !== expected.requestId) errors.push("EXPECTED_REQUEST_MISMATCH");
  if (expected.scopeDigest && [...scopeDigests][0] !== expected.scopeDigest) errors.push("EXPECTED_SCOPE_MISMATCH");

  const authorization = byStage.get("AUTHORIZATION");
  const admission = byStage.get("ADMISSION");
  const actuation = byStage.get("ACTUATION");
  const effect = byStage.get("EFFECT");
  const witness = byStage.get("WITNESS");
  if (first && first.result !== "VERIFIED" && (authorization || admission || actuation || effect || witness)) errors.push("DOWNSTREAM_AFTER_AUTHORITY_FAILURE");
  if (authorization?.result !== "AUTHORIZED" && (admission || actuation || effect || witness)) errors.push("DOWNSTREAM_AFTER_AUTHORIZATION_DENIAL");
  if (admission && admission.result !== "ADMITTED" && (actuation || effect || witness)) errors.push("DOWNSTREAM_AFTER_ADMISSION_DENIAL");
  if (actuation && actuation.result !== "EXECUTED" && (effect || witness)) errors.push("DOWNSTREAM_AFTER_ACTUATION_FAILURE");
  if (effect && effect.result !== "CONFIRMED" && witness) errors.push("WITNESS_AFTER_UNCONFIRMED_EFFECT");

  if (authorization && admission) {
    for (const field of ["capabilityId", "operationId", "targetDigest", "argumentsDigest", "principalId", "clientId"]) if (authorization[field] !== admission[field]) errors.push(`ADMISSION_SCOPE_MISMATCH:${field}`);
    if (admission.decisionIssuerKeyId !== first?.issuerKeyId) errors.push("ADMISSION_ISSUER_KEY_MISMATCH");
  }
  if (admission && actuation) {
    if (admission.operationId !== actuation.operationId) errors.push("ACTUATION_OPERATION_MISMATCH");
    if (actuation.admissionDecisionDigest !== admission.decisionDigest) errors.push("ACTUATION_ADMISSION_DIGEST_MISMATCH");
  }
  if (authorization && effect && (authorization.targetRef !== effect.targetRef || authorization.targetDigest !== effect.targetDigest)) errors.push("EFFECT_TARGET_MISMATCH");
  if (actuation && effect && effect.actuationReceiptDigest !== actuation.actuationReceiptDigest) errors.push("EFFECT_ACTUATION_RECEIPT_MISMATCH");
  if (effect && witness && witness.effectReadbackDigest !== effect.readbackDigest) errors.push("WITNESS_EFFECT_READBACK_MISMATCH");
  for (let i = 1; i < events.length; i += 1) {
    const previous = events[i - 1];
    const current = events[i];
    if (record(previous) && record(current) && Number.isFinite(Date.parse(previous.recordedAt)) && Number.isFinite(Date.parse(current.recordedAt)) && Date.parse(current.recordedAt) < Date.parse(previous.recordedAt)) errors.push(`TIMESTAMP_ORDER_MISMATCH:${current.stage}`);
  }

  if (witness) {
    if (!first || !actuation) errors.push("WITNESS_PREDECESSOR_CHAIN_INCOMPLETE");
    if ([first?.controlDomain, byStage.get("AUTHORIZATION")?.controlDomain, byStage.get("ADMISSION")?.controlDomain, actuation?.controlDomain, effect?.controlDomain].includes(witness.controlDomain)) errors.push("WITNESS_CONTROL_DOMAIN_NOT_INDEPENDENT");
    if (witness.witnessKeyId === first?.issuerKeyId) errors.push("WITNESS_KEY_NOT_INDEPENDENT");
    if (witness.independenceStatus !== "VERIFIED") errors.push("WITNESS_INDEPENDENCE_NOT_VERIFIED");
    if (!present(witness.witnessCustodyEvidenceRef) || !DIGEST.test(witness.witnessIndependenceEvidenceDigest ?? "")) errors.push("WITNESS_CUSTODY_EVIDENCE_MISSING");
  }

  const missingStages = STAGES.filter((stage) => !byStage.has(stage));
  const complete = missingStages.length === 0 && errors.length === 0 && STAGES.every((stage) => byStage.get(stage)?.result === SUCCESS[stage]);
  return { valid: errors.length === 0, complete, missingStages, errors };
}
