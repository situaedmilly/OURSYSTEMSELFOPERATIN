import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { createFileDecisionJournalForTests } from "../test-support/file-decision-journal.mjs";

const D = "a".repeat(64);
function envelope(overrides = {}) {
  return { decisionId: "decision-1", jti: "jti-1", idempotencyKey: "idem-1", requestId: "request-1", clientId: "client-1", principalId: "principal-1", runtimeId: "runtime-1", hostId: "host-1", capabilityId: "repo.read", operationId: "read", targetRef: "repo:one", targetDigest: D, argumentsDigest: D, audience: "ourselfd.sel-mcp", policyVersion: "policy-v1", contextRefsDigest: D, signature: "test-signature", ...overrides };
}
function tempJournal(t) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "osos-decision-journal-"));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  return { directory, filePath: path.join(directory, "decision-journal.jsonl") };
}

test("file journal fsyncs and recontacts a decision after journal reopen", async (t) => {
  const { filePath } = tempJournal(t);
  const firstJournal = createFileDecisionJournalForTests({ filePath });
  assert.equal((await firstJournal.append(envelope())).persisted, true);
  const reopened = createFileDecisionJournalForTests({ filePath });
  assert.deepEqual(await reopened.get("decision-1"), envelope());
  assert.equal((await reopened.list()).length, 1);
  assert.equal(reopened.verify().valid, true);
});

test("file journal survives child-process SIGKILL after fsync and recontacts exact decision", async (t) => {
  const { filePath } = tempJournal(t);
  const moduleUrl = new URL("../test-support/file-decision-journal.mjs", import.meta.url).href;
  const script = `import { createFileDecisionJournalForTests } from ${JSON.stringify(moduleUrl)};\nconst filePath=process.argv[1];\nconst entry=JSON.parse(process.argv[2]);\nconst journal=createFileDecisionJournalForTests({filePath});\nawait journal.append(entry);\nprocess.kill(process.pid, "SIGKILL");`;
  const child = spawnSync(process.execPath, ["--input-type=module", "-e", script, filePath, JSON.stringify(envelope())], { encoding: "utf8" });
  assert.equal(child.signal, "SIGKILL");
  const reopened = createFileDecisionJournalForTests({ filePath });
  assert.equal((await reopened.get("decision-1")).jti, "jti-1");
  assert.equal(reopened.verify().valid, true);
});

test("file journal rejects conflicting idempotency and duplicate JTI", async (t) => {
  const { filePath } = tempJournal(t);
  const journal = createFileDecisionJournalForTests({ filePath });
  assert.equal((await journal.append(envelope())).persisted, true);
  assert.deepEqual(await journal.append(envelope({ targetDigest: "b".repeat(64) })), { persisted: false, reason: "IDEMPOTENCY_CONFLICT" });
  assert.deepEqual(await journal.append(envelope({ decisionId: "decision-2", idempotencyKey: "idem-2" })), { persisted: false, reason: "DUPLICATE" });
});

test("file journal detects tampered record bytes on reopen", async (t) => {
  const { filePath } = tempJournal(t);
  const journal = createFileDecisionJournalForTests({ filePath });
  await journal.append(envelope());
  const bytes = fs.readFileSync(filePath, "utf8").replace('"decision-1"', '"decision-x"');
  fs.writeFileSync(filePath, bytes);
  assert.throws(() => createFileDecisionJournalForTests({ filePath }), /JOURNAL_DIGEST_INVALID/);
});

test("file journal rejects an incomplete trailing record", async (t) => {
  const { filePath } = tempJournal(t);
  const journal = createFileDecisionJournalForTests({ filePath });
  await journal.append(envelope());
  fs.appendFileSync(filePath, "{partial");
  assert.throws(() => createFileDecisionJournalForTests({ filePath }), /JOURNAL_TRAILING_PARTIAL_RECORD/);
});

test("file journal creates a private 0600 append-only file", (t) => {
  const { filePath } = tempJournal(t);
  createFileDecisionJournalForTests({ filePath });
  assert.equal(fs.statSync(filePath).mode & 0o777, 0o600);
});
