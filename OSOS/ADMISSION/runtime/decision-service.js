import crypto from "node:crypto";

const AUDIENCE = "ourselfd.sel-mcp";
const DOMAIN = Buffer.from("OURSELF-OSOS-ADMISSION-V1\0", "utf8");
const ID = /^[A-Za-z0-9][A-Za-z0-9:._-]{0,127}$/;
const HEX256 = /^[0-9a-f]{64}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const REQUEST_KEYS = ["requestId", "clientId", "principalId", "runtimeId", "hostId", "capabilityId", "operationId", "targetRef", "targetDigest", "argumentsDigest", "audience", "policyVersion", "requestedAt", "idempotencyKey", "contextRefs"].sort();
const DECISION_KEYS = ["algorithm", "issuer", "argumentsDigest", "audience", "capabilityId", "clientId", "contextRefsDigest", "decision", "decisionId", "expiresAt", "idempotencyKey", "issuedAt", "jti", "keyId", "notBefore", "operationId", "policyVersion", "principalId", "requestId", "runtimeId", "hostId", "signature", "targetRef", "targetDigest"].sort();
const fail = (code) => { const e = new Error(code); e.code = code; throw e; };
const record = (x) => x !== null && typeof x === "object" && !Array.isArray(x) && Object.getPrototypeOf(x) === Object.prototype;
export function canonicalJson(value) {
  if (value === null || typeof value === "string" || typeof value === "boolean") return JSON.stringify(value);
  if (typeof value === "number" && Number.isSafeInteger(value)) return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  if (!record(value)) fail("OSOS_CANONICAL_VALUE_INVALID");
  return `{${Object.keys(value).sort().map(k => `${JSON.stringify(k)}:${canonicalJson(value[k])}`).join(",")}}`;
}
const digest = (x) => crypto.createHash("sha256").update(x).digest("hex");
const date = (x) => typeof x === "string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?Z$/.test(x) && Number.isFinite(Date.parse(x)) && new Date(Date.parse(x)).toISOString().slice(0,19) === x.slice(0,19);
const unique = (xs) => Array.isArray(xs) && new Set(xs).size === xs.length;
function validateRequest(r) {
  if (!record(r) || Object.keys(r).sort().join("\0") !== REQUEST_KEYS.join("\0")) fail("OSOS_REQUEST_SHAPE_INVALID");
  if (!UUID.test(r.requestId ?? "")) fail("OSOS_REQUEST_ID_INVALID");
  for (const k of ["clientId", "principalId", "runtimeId", "hostId", "capabilityId", "operationId", "targetRef", "policyVersion", "idempotencyKey"]) if (!ID.test(r[k] ?? "")) fail("OSOS_REQUEST_IDENTIFIER_INVALID");
  if (!HEX256.test(r.targetDigest ?? "") || !HEX256.test(r.argumentsDigest ?? "")) fail("OSOS_REQUEST_DIGEST_INVALID");
  if (r.audience !== AUDIENCE || !date(r.requestedAt) || !unique(r.contextRefs) || r.contextRefs.some(x => !ID.test(x))) fail("OSOS_REQUEST_SCOPE_INVALID");
}
function within(value, from, until, now) { const t=Date.parse(value); return date(value) && t <= now && now < Date.parse(until) && t >= Date.parse(from); }

// Explicitly test-only, process-local journal. It provides neither crash durability nor production custody.
export function createInMemoryDecisionJournalForTests() {
  const entries = new Map();
  return Object.freeze({
    async append(entry) {
      const existing = [...entries.values()].find(x => x.idempotencyKey === entry.idempotencyKey);
      if (existing) {
        const sameRequest = ["requestId", "clientId", "principalId", "runtimeId", "hostId", "capabilityId", "operationId", "targetRef", "targetDigest", "argumentsDigest", "audience", "policyVersion", "idempotencyKey", "contextRefsDigest"].every(k => existing[k] === entry[k]);
        return sameRequest ? { persisted: true, existing: structuredClone(existing), recordDigest: digest(canonicalJson(existing)) } : { persisted: false, reason: "IDEMPOTENCY_CONFLICT" };
      }
      if (entries.has(entry.decisionId) || [...entries.values()].some(x => x.jti === entry.jti)) return { persisted: false, reason: "DUPLICATE" };
      entries.set(entry.decisionId, structuredClone(entry));
      return { persisted: true, recordDigest: digest(canonicalJson(entry)) };
    },
    async get(decisionId) { const x=entries.get(decisionId); return x ? structuredClone(x) : null; },
    async list() { return [...entries.values()].map(x => structuredClone(x)); }
  });
}

export function createAdmissionDecisionService({
  mode, issuer, keyId, privateKeyPem, principalRegistry, trustRegistry,
  acceptedPolicyVersions, revocationStatus, journal, now = () => Date.now(),
  decisionLifetimeMs = 120_000, maxClockSkewMs = 30_000
} = {}) {
  if (mode !== "TEST_ONLY") fail("OSOS_CANDIDATE_TEST_MODE_REQUIRED");
  if (!ID.test(issuer ?? "") || !ID.test(keyId ?? "") || typeof privateKeyPem !== "string" ||
      !principalRegistry || !trustRegistry || !Array.isArray(acceptedPolicyVersions) || acceptedPolicyVersions.length === 0 ||
      typeof revocationStatus !== "function" || typeof journal?.append !== "function" || typeof journal?.get !== "function") fail("OSOS_DECISION_SERVICE_CONFIGURATION_INCOMPLETE");
  const signingKey = crypto.createPrivateKey(privateKeyPem);
  if (signingKey.asymmetricKeyType !== "ed25519") fail("OSOS_SIGNING_KEY_MUST_BE_ED25519");
  if (principalRegistry.defaultDecision !== "DENY" || trustRegistry.defaultDecision !== "DENY" ||
      !Array.isArray(principalRegistry.principals) || !Array.isArray(trustRegistry.issuers)) fail("OSOS_REGISTRY_INVALID");
  const issuerRecord = trustRegistry.issuers.find(x => x.issuer === issuer && x.keyId === keyId && x.algorithm === "Ed25519");
  if (!issuerRecord || issuerRecord.enabled !== true || issuerRecord.revokedAt !== null ||
      !Array.isArray(issuerRecord.allowedAudiences) || !issuerRecord.allowedAudiences.includes(AUDIENCE)) fail("OSOS_TEST_ISSUER_NOT_TRUSTED");
  const publicKey = crypto.createPublicKey(issuerRecord.publicKeyPem);
  if (publicKey.asymmetricKeyType !== "ed25519" ||
      !crypto.createPublicKey(signingKey).export({ type: "spki", format: "der" }).equals(publicKey.export({ type: "spki", format: "der" }))) fail("OSOS_TEST_SIGNING_KEY_MISMATCH");

  async function decide(request) {
    validateRequest(request);
    const current = now();
    if (!Number.isFinite(current)) fail("OSOS_CLOCK_INVALID");
    const requested = Date.parse(request.requestedAt);
    if (requested > current + maxClockSkewMs || current - requested > 24 * 60 * 60 * 1000) fail("OSOS_REQUEST_TIME_INVALID");
    const principal = principalRegistry.principals.find(x => x.principalId === request.principalId);
    const exactPrincipal = principal && principal.enabled === true && principal.revokedAt === null &&
      principal.clientIds?.includes(request.clientId) && within(principal.validFrom, principal.validFrom, principal.validUntil, current) &&
      current < Date.parse(principal.validUntil) && principal.allowedAudiences?.includes(AUDIENCE) &&
      principal.allowedCapabilities?.includes(request.capabilityId) && principal.allowedOperations?.includes(request.operationId);
    const issuerScope = issuerRecord.enabled === true && current >= Date.parse(issuerRecord.validFrom) && current < Date.parse(issuerRecord.validUntil) &&
      issuerRecord.allowedPrincipals?.includes(request.principalId) && issuerRecord.allowedCapabilities?.includes(request.capabilityId) &&
      issuerRecord.allowedOperations?.includes(request.operationId);
    const policyAccepted = acceptedPolicyVersions.includes(request.policyVersion);
    const decisionId = `dec-${crypto.randomUUID()}`;
    const jti = `jti-${crypto.randomUUID()}`;
    let revocation = null;
    try { revocation = await revocationStatus({ issuer, keyId, decisionId, jti, policyVersion: request.policyVersion }); } catch {}
    const revocationValid = record(revocation) && revocation.issuer === issuer && revocation.keyId === keyId &&
      revocation.decisionId === decisionId && revocation.jti === jti && revocation.policyVersion === request.policyVersion &&
      revocation.keyRevoked === false && revocation.decisionRevoked === false && revocation.policyVersionAccepted === true &&
      Number.isSafeInteger(revocation.revocationEpoch) && revocation.revocationEpoch >= 0 && date(revocation.checkedAt) &&
      current - Date.parse(revocation.checkedAt) <= 60_000 && Date.parse(revocation.checkedAt) <= current + maxClockSkewMs;
    const decision = exactPrincipal && issuerScope && policyAccepted && revocationValid ? "ADMIT" : "DENY";
    const contextRefsDigest = digest(canonicalJson(request.contextRefs));
    const issuedAt = new Date(current).toISOString();
    const body = {
      algorithm: "Ed25519", issuer, argumentsDigest: request.argumentsDigest, audience: AUDIENCE,
      capabilityId: request.capabilityId, clientId: request.clientId, contextRefsDigest, decision,
      decisionId, expiresAt: new Date(current + decisionLifetimeMs).toISOString(),
      idempotencyKey: request.idempotencyKey, issuedAt, jti, keyId,
      notBefore: issuedAt, operationId: request.operationId, policyVersion: request.policyVersion,
      principalId: request.principalId, requestId: request.requestId, runtimeId: request.runtimeId,
      hostId: request.hostId, targetRef: request.targetRef, targetDigest: request.targetDigest
    };
    const signature = crypto.sign(null, Buffer.concat([DOMAIN, Buffer.from(canonicalJson(body))]), signingKey).toString("base64url");
    const envelope = Object.freeze({ ...body, signature });
    if (Object.keys(envelope).sort().join("\0") !== DECISION_KEYS.join("\0")) fail("OSOS_DECISION_SHAPE_INTERNAL_ERROR");
    const persisted = await journal.append(envelope);
    if (!persisted?.persisted) fail("OSOS_DECISION_JOURNAL_APPEND_NOT_CONFIRMED");
    return persisted.existing ?? envelope;
  }
  return Object.freeze({ decide, async getDecision(decisionId) { return journal.get(decisionId); } });
}

export function verifyCandidateDecision(envelope, trustedPublicKeyPem, expectedRequest, now = Date.now()) {
  if (!record(envelope) || Object.keys(envelope).sort().join("\0") !== DECISION_KEYS.join("\0")) return false;
  const { signature, ...body } = envelope;
  if (envelope.algorithm !== "Ed25519" || envelope.audience !== AUDIENCE || !["ADMIT", "DENY"].includes(envelope.decision)) return false;
  if (!date(envelope.issuedAt) || !date(envelope.notBefore) || !date(envelope.expiresAt) || Date.parse(envelope.notBefore) > now || Date.parse(envelope.expiresAt) <= now || Date.parse(envelope.expiresAt)-Date.parse(envelope.issuedAt)>300_000) return false;
  if (expectedRequest) {
    for (const [a,b] of [["requestId","requestId"],["clientId","clientId"],["principalId","principalId"],["runtimeId","runtimeId"],["hostId","hostId"],["capabilityId","capabilityId"],["operationId","operationId"],["targetRef","targetRef"],["targetDigest","targetDigest"],["argumentsDigest","argumentsDigest"],["audience","audience"],["policyVersion","policyVersion"],["idempotencyKey","idempotencyKey"]]) if (envelope[a] !== expectedRequest[b]) return false;
    if (envelope.contextRefsDigest !== digest(canonicalJson(expectedRequest.contextRefs))) return false;
  }
  try {
    const raw = Buffer.from(signature, "base64url");
    if (raw.length !== 64 || raw.toString("base64url") !== signature) return false;
    return crypto.verify(null, Buffer.concat([DOMAIN, Buffer.from(canonicalJson(body))]), crypto.createPublicKey(trustedPublicKeyPem), raw);
  } catch { return false; }
}
