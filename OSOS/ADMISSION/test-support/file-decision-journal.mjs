import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { canonicalJson } from "../runtime/decision-service.js";

const digest = (value) => crypto.createHash("sha256").update(value).digest("hex");
const clone = (value) => structuredClone(value);
const SAME_REQUEST_FIELDS = ["requestId", "clientId", "principalId", "runtimeId", "hostId", "capabilityId", "operationId", "targetRef", "targetDigest", "argumentsDigest", "audience", "policyVersion", "idempotencyKey", "contextRefsDigest"];

function fail(code) { const error = new Error(code); error.code = code; throw error; }

function readAndVerify(filePath) {
  if (!fs.existsSync(filePath)) return [];
  const bytes = fs.readFileSync(filePath, "utf8");
  if (bytes.length && !bytes.endsWith("\n")) fail("JOURNAL_TRAILING_PARTIAL_RECORD");
  const lines = bytes.split("\n").filter(Boolean);
  const records = [];
  let previousDigest = "0".repeat(64);
  const decisionIds = new Set();
  const jtis = new Set();
  const idempotencyKeys = new Set();
  for (let index = 0; index < lines.length; index += 1) {
    let record;
    try { record = JSON.parse(lines[index]); } catch { fail(`JOURNAL_INVALID_JSON:${index + 1}`); }
    if (!record || record.sequence !== index + 1 || record.previousDigest !== previousDigest || !record.envelope || typeof record.envelope !== "object") fail(`JOURNAL_CHAIN_INVALID:${index + 1}`);
    const { recordDigest, ...body } = record;
    const expected = digest(canonicalJson(body));
    if (recordDigest !== expected) fail(`JOURNAL_DIGEST_INVALID:${index + 1}`);
    const envelope = record.envelope;
    if (!envelope.decisionId || !envelope.jti || !envelope.idempotencyKey) fail(`JOURNAL_ENVELOPE_IDENTITY_INVALID:${index + 1}`);
    if (decisionIds.has(envelope.decisionId) || jtis.has(envelope.jti) || idempotencyKeys.has(envelope.idempotencyKey)) fail(`JOURNAL_DUPLICATE_IDENTITY:${index + 1}`);
    decisionIds.add(envelope.decisionId); jtis.add(envelope.jti); idempotencyKeys.add(envelope.idempotencyKey);
    records.push({ sequence: record.sequence, previousDigest: record.previousDigest, envelope: clone(envelope), recordDigest });
    previousDigest = recordDigest;
  }
  return records;
}

/**
 * Local, test-only append-only journal. It fsyncs the file and containing
 * directory, but it is plaintext, single-process, same-host storage. It is
 * not a production journal, independent custodian, or independent replica.
 */
export function createFileDecisionJournalForTests({ filePath } = {}) {
  if (typeof filePath !== "string" || !path.isAbsolute(filePath)) fail("JOURNAL_ABSOLUTE_PATH_REQUIRED");
  fs.mkdirSync(path.dirname(filePath), { recursive: true, mode: 0o700 });
  const existed = fs.existsSync(filePath);
  const fd = fs.openSync(filePath, "a", 0o600);
  fs.closeSync(fd);
  if (!existed) {
    const dirFd = fs.openSync(path.dirname(filePath), "r");
    try { fs.fsyncSync(dirFd); } finally { fs.closeSync(dirFd); }
  }
  let records = readAndVerify(filePath);

  return Object.freeze({
    async append(entry) {
      const existing = records.find((record) => record.envelope.idempotencyKey === entry.idempotencyKey);
      if (existing) {
        const sameRequest = SAME_REQUEST_FIELDS.every((key) => existing.envelope[key] === entry[key]);
        return sameRequest
          ? { persisted: true, existing: clone(existing.envelope), recordDigest: existing.recordDigest }
          : { persisted: false, reason: "IDEMPOTENCY_CONFLICT" };
      }
      if (records.some((record) => record.envelope.decisionId === entry.decisionId || record.envelope.jti === entry.jti)) return { persisted: false, reason: "DUPLICATE" };
      const body = { sequence: records.length + 1, previousDigest: records.at(-1)?.recordDigest ?? "0".repeat(64), envelope: clone(entry) };
      const recordDigest = digest(canonicalJson(body));
      const line = `${JSON.stringify({ ...body, recordDigest })}\n`;
      const fileFd = fs.openSync(filePath, "a", 0o600);
      try {
        let offset = 0;
        while (offset < Buffer.byteLength(line)) offset += fs.writeSync(fileFd, line, offset, Buffer.byteLength(line) - offset, null);
        fs.fsyncSync(fileFd);
      } finally { fs.closeSync(fileFd); }
      const dirFd = fs.openSync(path.dirname(filePath), "r");
      try { fs.fsyncSync(dirFd); } finally { fs.closeSync(dirFd); }
      records.push({ ...body, recordDigest });
      return { persisted: true, recordDigest };
    },
    async get(decisionId) {
      const record = records.find((item) => item.envelope.decisionId === decisionId);
      return record ? clone(record.envelope) : null;
    },
    async list() { return records.map((record) => clone(record.envelope)); },
    verify() {
      try {
        const verified = readAndVerify(filePath);
        return { valid: true, count: verified.length, headDigest: verified.at(-1)?.recordDigest ?? "0".repeat(64), errors: [] };
      } catch (error) { return { valid: false, count: records.length, headDigest: null, errors: [error.code ?? error.message] }; }
    }
  });
}
