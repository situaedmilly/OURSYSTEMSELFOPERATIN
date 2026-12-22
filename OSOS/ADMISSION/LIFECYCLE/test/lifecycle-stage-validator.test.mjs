import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { validateLifecycleChain } from "../lifecycle-stage-validator.mjs";

const D = "a".repeat(64);
const E = "b".repeat(64);
const base = { schemaVersion: "1.0", requestId: "req-001", scopeDigest: D, issuer: "issuer", controlDomain: "authority-domain", recordedAt: "2026-12-22T12:00:00Z", evidenceRef: "evidence:base", evidenceDigest: E };
function fullChain() {
  const authority = { ...base, stage: "AUTHORITY", eventId: "ev-authority", result: "VERIFIED", authorityRef: "osos-root:pin", trustRegistryDigest: D, issuerKeyId: "osos-issuer-key-1", audience: "ourselfd.sel-mcp" };
  const authorization = { ...base, stage: "AUTHORIZATION", eventId: "ev-authorization", parentEventId: authority.eventId, result: "AUTHORIZED", principalId: "principal-1", clientId: "client-1", policyVersion: "policy-v1", policyDigest: D, capabilityId: "repo.read", operationId: "read", targetRef: "repo:one", targetDigest: D, argumentsDigest: E };
  const admission = { ...base, stage: "ADMISSION", eventId: "ev-admission", parentEventId: authorization.eventId, result: "ADMITTED", decisionId: "decision-1", decisionDigest: D, jti: "jti-1", consumerId: "ourselfd-consumer", replayCheck: "CONSUMED", principalId: "principal-1", clientId: "client-1", decisionIssuerKeyId: "osos-issuer-key-1", capabilityId: "repo.read", operationId: "read", targetDigest: D, argumentsDigest: E };
  const actuation = { ...base, stage: "ACTUATION", eventId: "ev-actuation", parentEventId: admission.eventId, issuer: "executor", controlDomain: "executor-domain", result: "EXECUTED", executorId: "executor-1", operationId: "read", executionStatus: "EXECUTED", actuationReceiptDigest: D, admissionDecisionDigest: D };
  const effect = { ...base, stage: "EFFECT", eventId: "ev-effect", parentEventId: actuation.eventId, issuer: "effect-reader", controlDomain: "effect-domain", result: "CONFIRMED", targetRef: "repo:one", targetDigest: D, preimageDigest: E, postimageDigest: D, readbackDigest: E, effectStatus: "CONFIRMED", actuationReceiptDigest: D };
  const witness = { ...base, stage: "WITNESS", eventId: "ev-witness", parentEventId: effect.eventId, issuer: "independent-witness", controlDomain: "witness-domain", result: "ATTESTED", witnessId: "witness-1", witnessKeyId: "witness-key-1", witnessCustodyEvidenceRef: "custody:witness-1", witnessIndependenceEvidenceDigest: D, independenceStatus: "VERIFIED", attestationDigest: E, effectReadbackDigest: E };
  return [authority, authorization, admission, actuation, effect, witness];
}

test("accepts a complete six-stage chain with exact lineage and independent witness domain", () => {
  const result = validateLifecycleChain(fullChain(), { requestId: "req-001", scopeDigest: D });
  assert.deepEqual(result, { valid: true, complete: true, missingStages: [], errors: [] });
});

test("an ADMIT decision is not actuation, effect or witness", () => {
  const result = validateLifecycleChain(fullChain().slice(0, 3));
  assert.equal(result.valid, true);
  assert.equal(result.complete, false);
  assert.deepEqual(result.missingStages, ["ACTUATION", "EFFECT", "WITNESS"]);
});

test("authorization is not admission", () => {
  const result = validateLifecycleChain(fullChain().slice(0, 2));
  assert.equal(result.complete, false);
  assert.deepEqual(result.missingStages, ["ADMISSION", "ACTUATION", "EFFECT", "WITNESS"]);
});

test("actuation receipt is not effect confirmation", () => {
  const result = validateLifecycleChain(fullChain().slice(0, 4));
  assert.equal(result.complete, false);
  assert.deepEqual(result.missingStages, ["EFFECT", "WITNESS"]);
});

test("effect confirmation is not independent witness attestation", () => {
  const result = validateLifecycleChain(fullChain().slice(0, 5));
  assert.equal(result.complete, false);
  assert.deepEqual(result.missingStages, ["WITNESS"]);
});

test("rejects a skipped authorization or admission stage", () => {
  const events = fullChain();
  const result = validateLifecycleChain([events[0], events[2], events[3]]);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((error) => error.startsWith("STAGE_ORDER_OR_GAP")));
});

test("rejects a mismatched parent event", () => {
  const events = fullChain();
  events[2].parentEventId = "ev-other";
  assert.ok(validateLifecycleChain(events).errors.includes("PARENT_MISMATCH:ADMISSION"));
});

test("rejects a request or scope digest substitution", () => {
  const events = fullChain();
  events[4].scopeDigest = E;
  assert.ok(validateLifecycleChain(events).errors.includes("SCOPE_DIGEST_MISMATCH"));
});

test("rejects duplicate stage or event identifiers", () => {
  const events = fullChain();
  events[5].eventId = events[4].eventId;
  assert.ok(validateLifecycleChain(events).errors.includes("DUPLICATE_EVENT_ID:ev-effect"));
  const duplicatedStage = [...fullChain(), { ...fullChain()[5], eventId: "ev-witness-2" }];
  assert.ok(validateLifecycleChain(duplicatedStage).errors.includes("DUPLICATE_STAGE:WITNESS"));
});

test("denied authorization cannot be followed by admission or actuation", () => {
  const events = fullChain();
  events[1].result = "DENIED";
  const result = validateLifecycleChain(events);
  assert.ok(result.errors.includes("DOWNSTREAM_AFTER_AUTHORIZATION_DENIAL"));
});

test("denied admission cannot be followed by actuation", () => {
  const events = fullChain();
  events[2].result = "DENIED";
  const result = validateLifecycleChain(events);
  assert.ok(result.errors.includes("DOWNSTREAM_AFTER_ADMISSION_DENIAL"));
});

test("rejects a witness in the same control domain or with the authority key", () => {
  const events = fullChain();
  events[5].controlDomain = events[0].controlDomain;
  events[5].witnessKeyId = events[0].issuerKeyId;
  const result = validateLifecycleChain(events);
  assert.ok(result.errors.includes("WITNESS_CONTROL_DOMAIN_NOT_INDEPENDENT"));
  assert.ok(result.errors.includes("WITNESS_KEY_NOT_INDEPENDENT"));
});

test("rejects a witness without independent custody evidence", () => {
  const events = fullChain();
  events[5].witnessCustodyEvidenceRef = "";
  events[5].independenceStatus = "UNVERIFIED";
  const result = validateLifecycleChain(events);
  assert.ok(result.errors.includes("WITNESS_INDEPENDENCE_NOT_VERIFIED"));
  assert.ok(result.errors.includes("WITNESS_CUSTODY_EVIDENCE_MISSING"));
});

test("schema declares six separate stages and stage-specific required fields", () => {
  const schema = JSON.parse(fs.readFileSync(new URL("../lifecycle-stage-event.schema.v1.json", import.meta.url), "utf8"));
  assert.deepEqual(schema.properties.stage.enum, ["AUTHORITY", "AUTHORIZATION", "ADMISSION", "ACTUATION", "EFFECT", "WITNESS"]);
  assert.equal(schema.additionalProperties, false);
  assert.equal(schema.allOf.length, 6);
  for (const stage of schema.properties.stage.enum) {
    const rule = schema.allOf.find((entry) => entry.if.properties.stage.const === stage);
    assert.ok(rule, `missing schema rule for ${stage}`);
    assert.ok(rule.then.required.length >= 4, `insufficient required fields for ${stage}`);
  }
});

test("authority failure blocks every downstream stage", () => {
  const events = fullChain();
  events[0].result = "REVOKED";
  assert.ok(validateLifecycleChain(events).errors.includes("DOWNSTREAM_AFTER_AUTHORITY_FAILURE"));
});

test("admission cannot change the authorized operation or target scope", () => {
  const events = fullChain();
  events[2].targetDigest = E;
  assert.ok(validateLifecycleChain(events).errors.includes("ADMISSION_SCOPE_MISMATCH:targetDigest"));
});

test("actuation result must match its explicit execution status", () => {
  const events = fullChain();
  events[3].executionStatus = "FAILED";
  assert.ok(validateLifecycleChain(events).errors.includes("ACTUATION_RESULT_STATUS_MISMATCH"));
});

test("effect result must match its independent readback status", () => {
  const events = fullChain();
  events[4].effectStatus = "UNKNOWN";
  assert.ok(validateLifecycleChain(events).errors.includes("EFFECT_RESULT_STATUS_MISMATCH"));
});

test("witness stage is present only for an attestation, never inferred from an unwitnessed marker", () => {
  const events = fullChain();
  events[5].result = "UNWITNESSED";
  assert.ok(validateLifecycleChain(events).errors.includes("INVALID_WITNESS_RESULT"));
});

test("admission preserves authenticated principal and client identity", () => {
  const events = fullChain();
  events[2].clientId = "other-client";
  assert.ok(validateLifecycleChain(events).errors.includes("ADMISSION_SCOPE_MISMATCH:clientId"));
});

test("admission decision issuer key must match the verified authority key", () => {
  const events = fullChain();
  events[2].decisionIssuerKeyId = "other-key";
  assert.ok(validateLifecycleChain(events).errors.includes("ADMISSION_ISSUER_KEY_MISMATCH"));
});

test("actuation binds the exact admitted decision digest", () => {
  const events = fullChain();
  events[3].admissionDecisionDigest = E;
  assert.ok(validateLifecycleChain(events).errors.includes("ACTUATION_ADMISSION_DIGEST_MISMATCH"));
});

test("effect binds the exact actuation receipt digest", () => {
  const events = fullChain();
  events[4].actuationReceiptDigest = E;
  assert.ok(validateLifecycleChain(events).errors.includes("EFFECT_ACTUATION_RECEIPT_MISMATCH"));
});

test("witness binds the exact effect readback digest", () => {
  const events = fullChain();
  events[5].effectReadbackDigest = D;
  assert.ok(validateLifecycleChain(events).errors.includes("WITNESS_EFFECT_READBACK_MISMATCH"));
});

test("rejects a stage chronology that moves backwards in time", () => {
  const events = fullChain();
  events[4].recordedAt = "2026-12-22T11:59:00Z";
  assert.ok(validateLifecycleChain(events).errors.includes("TIMESTAMP_ORDER_MISMATCH:EFFECT"));
});

test("witness domain must also be separate from the effect reader domain", () => {
  const events = fullChain();
  events[5].controlDomain = events[4].controlDomain;
  assert.ok(validateLifecycleChain(events).errors.includes("WITNESS_CONTROL_DOMAIN_NOT_INDEPENDENT"));
});

test("admission requires durable replay/JTI consumption before actuation", () => {
  const events = fullChain();
  events[2].replayCheck = "REJECTED";
  assert.ok(validateLifecycleChain(events).errors.includes("ADMISSION_REPLAY_NOT_CONSUMED"));
});

test("failed actuation cannot be followed by effect or witness", () => {
  const events = fullChain();
  events[3].result = "FAILED";
  events[3].executionStatus = "FAILED";
  assert.ok(validateLifecycleChain(events).errors.includes("DOWNSTREAM_AFTER_ACTUATION_FAILURE"));
});

test("unconfirmed effect cannot be followed by witness", () => {
  const events = fullChain();
  events[4].result = "NOT_CONFIRMED";
  events[4].effectStatus = "NOT_CONFIRMED";
  assert.ok(validateLifecycleChain(events).errors.includes("WITNESS_AFTER_UNCONFIRMED_EFFECT"));
});

test("authority audience must be the exact OURSELFd consumer", () => {
  const events = fullChain();
  events[0].audience = "other-audience";
  assert.ok(validateLifecycleChain(events).errors.includes("AUTHORITY_AUDIENCE_MISMATCH"));
});
