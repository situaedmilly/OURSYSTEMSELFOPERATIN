import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { createAdmissionDecisionService, createInMemoryDecisionJournalForTests, verifyCandidateDecision } from "../runtime/decision-service.js";
import { createFileDecisionJournalForTests } from "../test-support/file-decision-journal.mjs";

const now = Date.parse("2026-12-18T22:00:00.000Z");
const { privateKey, publicKey } = crypto.generateKeyPairSync("ed25519");
const privateKeyPem = privateKey.export({ type: "pkcs8", format: "pem" });
const publicKeyPem = publicKey.export({ type: "spki", format: "pem" });
const request = {
  requestId: "9c2f3d6e-5e34-4b3f-9c8b-7f2b6b1c4d11", clientId: "client-01", principalId: "principal-01",
  runtimeId: "runtime-01", hostId: "host-01", capabilityId: "file.read", operationId: "file.read_bounded",
  targetRef: "target-01", targetDigest: "a".repeat(64), argumentsDigest: "b".repeat(64),
  audience: "ourselfd.sel-mcp", policyVersion: "policy-v1", requestedAt: new Date(now).toISOString(),
  idempotencyKey: "idem-01", contextRefs: ["context-01"]
};
const principal = { principalId: "principal-01", clientIds: ["client-01"], enabled: true, jurisdiction: "test-only",
  validFrom: "2026-01-01T00:00:00.000Z", validUntil: "2027-01-01T00:00:00.000Z", revokedAt: null,
  allowedAudiences: ["ourselfd.sel-mcp"], allowedCapabilities: ["file.read"], allowedOperations: ["file.read_bounded"],
  governanceApprovalRef: "TEST_FIXTURE_ONLY", governanceApprovalDigest: "c".repeat(64) };
const issuerRecord = { issuer: "issuer-test", keyId: "key-test", algorithm: "Ed25519", publicKeyPem, enabled: true,
  validFrom: "2026-01-01T00:00:00.000Z", validUntil: "2027-01-01T00:00:00.000Z", revokedAt: null,
  allowedPrincipals: ["principal-01"], allowedAudiences: ["ourselfd.sel-mcp"],
  allowedCapabilities: ["file.read"], allowedOperations: ["file.read_bounded"] };
function make({ revocationOverride, journal = createInMemoryDecisionJournalForTests() } = {}) {
  const service = createAdmissionDecisionService({ mode: "TEST_ONLY", issuer: "issuer-test", keyId: "key-test", privateKeyPem,
    principalRegistry: { defaultDecision: "DENY", principals: [principal] },
    trustRegistry: { defaultDecision: "DENY", issuers: [issuerRecord] }, acceptedPolicyVersions: ["policy-v1"], journal,
    now: () => now,
    revocationStatus: async q => ({ issuer: q.issuer, keyId: q.keyId, decisionId: q.decisionId, jti: q.jti,
      policyVersion: q.policyVersion, keyRevoked: false, decisionRevoked: false, policyVersionAccepted: true,
      checkedAt: new Date(now).toISOString(), revocationEpoch: 1, ...revocationOverride })
  });
  return { service, journal };
}

test("issues a signed, exact-scope ADMIT only for an enrolled principal/client and active policy", async () => {
  const { service } = make();
  const decision = await service.decide(request);
  assert.equal(decision.decision, "ADMIT");
  assert.equal(verifyCandidateDecision(decision, publicKeyPem, request, now), true);
  assert.equal(decision.audience, "ourselfd.sel-mcp");
});

test("issues signed DENY for an unknown principal", async () => {
  const { service } = make();
  const decision = await service.decide({ ...request, principalId: "unknown-principal" });
  assert.equal(decision.decision, "DENY");
  assert.equal(verifyCandidateDecision(decision, publicKeyPem, { ...request, principalId: "unknown-principal" }, now), true);
});

test("denies stale, revoked, or unverified revocation status", async () => {
  for (const revocationOverride of [{ keyRevoked: true }, { decisionRevoked: true }, { policyVersionAccepted: false }, { issuer: "other-issuer" }, { checkedAt: "2026-12-18T20:00:00.000Z" }]) {
    const { service } = make({ revocationOverride });
    assert.equal((await service.decide(request)).decision, "DENY");
  }
});

test("rejects a mismatched client, audience, or malformed request", async () => {
  const { service } = make();
  assert.equal((await service.decide({ ...request, clientId: "other-client" })).decision, "DENY");
  await assert.rejects(() => service.decide({ ...request, audience: "wrong-audience" }), /OSOS_REQUEST_SCOPE_INVALID/);
  await assert.rejects(() => service.decide({ ...request, extra: true }), /OSOS_REQUEST_SHAPE_INVALID/);
});

test("fails closed when the journal cannot confirm append", async () => {
  const { service } = make({ journal: { append: async () => ({ persisted: false }), get: async () => null } });
  await assert.rejects(() => service.decide(request), /OSOS_DECISION_JOURNAL_APPEND_NOT_CONFIRMED/);
});

test("recontacts the same decision for exact idempotent retry and rejects conflicting reuse", async () => {
  const { service, journal } = make();
  const first = await service.decide(request);
  const retry = await service.decide(request);
  assert.equal(retry.decisionId, first.decisionId);
  assert.equal((await journal.list()).length, 1);
  await assert.rejects(() => service.decide({ ...request, targetDigest: "d".repeat(64) }), /OSOS_DECISION_JOURNAL_APPEND_NOT_CONFIRMED/);
});

test("requires explicit test mode and refuses an untrusted issuer", () => {
  assert.throws(() => createAdmissionDecisionService({}), /OSOS_CANDIDATE_TEST_MODE_REQUIRED/);
  assert.throws(() => createAdmissionDecisionService({ mode: "TEST_ONLY", issuer: "x", keyId: "y", privateKeyPem,
    principalRegistry: { defaultDecision: "DENY", principals: [] }, trustRegistry: { defaultDecision: "DENY", issuers: [] },
    acceptedPolicyVersions: ["v1"], revocationStatus: async () => ({}), journal: createInMemoryDecisionJournalForTests() }), /OSOS_TEST_ISSUER_NOT_TRUSTED/);
});

test("independent verifier rejects modified signatures and request-scope substitution", async () => {
  const { service } = make();
  const decision = await service.decide(request);
  assert.equal(verifyCandidateDecision({ ...decision, targetDigest: "e".repeat(64) }, publicKeyPem, request, now), false);
  assert.equal(verifyCandidateDecision(decision, publicKeyPem, { ...request, operationId: "file.write" }, now), false);
  const signature = `${decision.signature.slice(0, -1)}${decision.signature.endsWith("A") ? "B" : "A"}`;
  assert.equal(verifyCandidateDecision({ ...decision, signature }, publicKeyPem, request, now), false);
});

test("verifier rejects an expired decision", async () => {
  const { service } = make();
  const decision = await service.decide(request);
  assert.equal(verifyCandidateDecision(decision, publicKeyPem, request, now + 121_000), false);
});


test("request and signed decision objects conform to the checked-in schema key sets", async () => {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const requestSchema = JSON.parse(await readFile(resolve(root, "admission-request.schema.v1.json"), "utf8"));
  const decisionSchema = JSON.parse(await readFile(resolve(root, "admission-decision.schema.v1.json"), "utf8"));
  assert.deepEqual(Object.keys(request).sort(), [...requestSchema.required].sort());
  const { service } = make();
  const decision = await service.decide(request);
  assert.deepEqual(Object.keys(decision).sort(), [...decisionSchema.required].sort());
});

test("admission service recontacts the same signed decision from the fsync file journal after reopen", async () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "osos-service-journal-"));
  const filePath = path.join(directory, "decisions.jsonl");
  try {
    const journal = createFileDecisionJournalForTests({ filePath });
    const { service } = make({ journal });
    const first = await service.decide(request);
    assert.equal(first.decision, "ADMIT");
    const reopened = createFileDecisionJournalForTests({ filePath });
    assert.deepEqual(await reopened.get(first.decisionId), first);
    const retry = await make({ journal: reopened }).service.decide(request);
    assert.equal(retry.decisionId, first.decisionId);
    assert.equal((await reopened.list()).length, 1);
    assert.equal(reopened.verify().valid, true);
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});
