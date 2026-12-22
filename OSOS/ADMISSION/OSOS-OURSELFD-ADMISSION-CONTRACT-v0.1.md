# OSOS ↔ OURSELFd · Admission Authority Contract v0.1

**Contract ID:** OSOS-OURSELFD-ADMISSION-001  
**Version:** 0.1.0  
**Status:** PROPOSED CONTRACT · NOT RATIFIED · NO RUNTIME AUTHORITY ESTABLISHED  
**Audience:** `ourselfd.sel-mcp` only  
**Decision ceiling:** one exact request, one principal, one client, one capability, one operation, one target, one argument digest  
**Execution ceiling:** admission decision only; OSOS does not actuate

## 1. Purpose

Define the OSOS-owned authority interface required by SELFMCP M4 and the OURSELFd capability plane. OSOS evaluates a bounded request and returns a signed `ADMIT` or `DENY` decision. It does not dispatch tools, invoke actuators, observe effects, write SELFGRAPH, or claim that an admitted operation succeeded.

This contract is a separate authority domain from the GENESIS-only trust boundary. The GENESIS subordinate key and its `ourself-genesisd` audience MUST NOT be reused for OURSELFd admission. OURSELFd requires its own audience-bound subordinate issuer and separately pinned trust registry.

## 2. Constitutional status and authority ceiling

This contract does not ratify the proposed OSOS↔OURSELF relationship, create a constitutional root, enroll a principal, create a key, or issue a production decision. It is an implementation proposal subordinate to the applicable OSOS constitutional amendment and owner decision process.

The service MUST:
- default to `DENY`;
- issue decisions only for the exact request digest and declared scope;
- reject unknown principals, clients, policy versions, issuers, audiences, capabilities, operations, and targets;
- never mint or delegate owner authority;
- never convert model output, repository state, health responses, local receipts, or prior admission into authority;
- never actuate or claim an external effect.

An `ADMIT` decision authorizes only the next separately governed admission stage for the exact request. It does not imply dispatch, actuation, effect, receipt, witness, or launch readiness.

## 3. Identity and principal binding

The identity chain is:

1. SELFMCP authenticates a client through its server-side credential registry.
2. SELFMCP derives `clientId` and `principalId` from that authenticated server-side client object. MCP arguments and caller-supplied JSON cannot set either identity.
3. OSOS resolves `clientId` in its own principal registry and verifies that the registered client-to-principal binding is active.
4. OSOS evaluates the request against the principal's jurisdiction, audience, capability, operation, target, and policy scope.
5. The signed decision binds both `clientId` and `principalId`.

A provider name, model name, environment variable, self-asserted principal, or client token alone is not a constitutional identity. A principal may have multiple client installations; each installation receives its own client identity and explicit binding.

## 4. Request contract

The request is the exact v1 schema in `admission-request.schema.v1.json`. Required bindings:

- `requestId`: unique UUID for this request;
- `clientId` and `principalId`: server-authenticated identities;
- `runtimeId` and `hostId`: verified execution-instance and host identities, not caller-supplied labels;
- `capabilityId` and `operationId`: exact registry identifiers;
- `targetRef`: canonical bounded target identifier, never an arbitrary URL or filesystem path;
- `targetDigest`: SHA-256 of the canonical complete target object, not merely its display/reference identifier;
- `argumentsDigest`: SHA-256 of canonical operation arguments;
- `audience`: exactly `ourselfd.sel-mcp`;
- `policyVersion`: an active OSOS policy version;
- `requestedAt`: UTC request time;
- `idempotencyKey`: unique request lifecycle key;
- `contextRefs`: unique bounded references whose digest is signed.

The service MUST reject unknown properties, duplicate JSON member names, invalid timestamps, malformed digests, noncanonical identifiers, and any request whose client/principal binding is not independently established.

## 5. Signed decision contract

The decision is the exact v1 schema in `admission-decision.schema.v1.json`. It binds every request field plus:

- `issuer`, `keyId`, and `algorithm = Ed25519`;
- `decisionId`, `jti`, and `decision in {ADMIT, DENY}`;
- `issuedAt`, `notBefore`, and `expiresAt`;
- `contextRefsDigest`;
- `signature`.

The Ed25519 signature preimage is UTF-8 bytes of the domain separator `OURSELF-OSOS-ADMISSION-V1\0` followed by deterministic key-sorted canonical JSON of every decision-envelope property except `signature`. The v1 payload contains no floating-point fields. Duplicate JSON member names, unknown fields, invalid encodings, and noncanonical values are rejected.

The v1 verifier enforces a maximum 300-second decision lifetime and maximum 30-second clock skew. A decision issued before its request beyond the configured skew is invalid. A signed `DENY` is valid evidence of denial; it is never admission.

## 6. Principal registry

The OSOS principal registry is defined by `principal-registry.schema.v1.json`. It binds each principal to:
- one or more explicitly enrolled client IDs;
- enabled/revoked state and validity interval;
- permitted audiences;
- permitted capability and operation identifiers;
- jurisdiction and governance approval reference/digest.

Enrollment, client rebinding, scope expansion, suspension, and revocation are OSOS governance transitions. They MUST NOT be self-service actions of SELFMCP, OURSELFd, an AI model, or the principal being enrolled.

The default principal decision is `DENY`. Missing, ambiguous, expired, revoked, or mismatched principal/client records fail closed.

## 7. Issuer trust and key custody

The OSOS admission trust registry is defined by `trust-registry.schema.v1.json`. It is default-deny and records issuer/key identity, Ed25519 public key, validity, revocation, and exact allowed principal/audience/capability/operation scopes.

Production requirements:
- OSOS offline root key remains outside the decision service and signs only narrowly scoped subordinate issuer certificates and trust-registry changes.
- OURSELFd admission uses a dedicated subordinate Ed25519 issuer key whose sole audience is `ourselfd.sel-mcp`.
- GENESIS keys, GBTSELF keys, AgentBridge keys, test keys, and local runtime keys are not interchangeable with this issuer.
- Private keys remain in an OS-protected or hardware-backed signing boundary. They are never committed, placed in source, exported to environment dumps, or supplied to model context.
- The trust-registry SHA-256 pin is delivered and verified out-of-band through an independent owner-controlled channel. A registry endpoint cannot authenticate its own bytes.
- Key creation, root fingerprint pinning, subordinate certification, key rotation, and revocation require the controlled OSOS key ceremony and owner decision.

No production key or registry entry is created by this proposal.

## 8. Decision and revocation APIs

The future service contract is:

- `POST /v1/admission/decisions` — evaluate one exact request and return one signed ADMIT or DENY envelope.
- `GET /v1/admission/decisions/{decisionId}` — recontact the retained decision record and its signed envelope.
- `GET /v1/admission/revocation-status` — return current key, decision, and policy-version revocation state for the exact issuer/key/decision/JTI/policy tuple.
- `GET /.well-known/osos-admission-trust-registry.json` — publish the public trust registry bytes; the independent fingerprint remains separately distributed.

The revocation response schema is `revocation-status.schema.v1.json`. The query binds issuer, keyId, decisionId, jti, and the exact policyVersion. It MUST report `keyRevoked`, `decisionRevoked`, `policyVersionAccepted`, `checkedAt`, and a nonnegative monotonic `revocationEpoch`. The verifier rejects status older than 60 seconds or future-dated beyond the 30-second clock-skew ceiling. The response must be authenticated and verified by the adapter before use. Stale, unavailable, malformed, ambiguous, or unverifiable revocation state is not PASS.

The service MUST retain an append-only, integrity-verifiable decision journal. Decision IDs and JTIs are unique. An idempotency key cannot be reused for a different request. The OURSELFd consumer separately performs atomic durable JTI/idempotency consumption before any dispatch; OSOS issuance records do not replace consumer replay protection.

A local file-backed journal candidate is implemented under `OSOS/ADMISSION/test-support/`. It uses append-only JSONL records, a SHA-256 hash chain, file and directory fsync, restrictive file mode, exact recontact, duplicate-JTI/idempotency rejection, tamper detection, and a child-process SIGKILL-after-fsync test. This candidate is plaintext, single-process and same-host. It is not production custody, does not provide multi-process atomicity, independent replication, independent key custody, or power-loss proof, and is not connected to a production consumer.

## 9. Policy evaluation

OSOS policy evaluation is deterministic and default-deny. It MUST verify:
- active principal/client binding;
- exact audience;
- exact policy version and policy digest;
- exact capability and operation;
- exact target reference and complete target digest;
- exact arguments digest and context-reference digest;
- issuer and key validity;
- request/decision temporal bounds;
- current revocation state;
- unique request, decision, JTI, and idempotency lineage.

No wildcard audience, wildcard principal, wildcard capability, arbitrary target, indefinite grant, transitive permission, or reusable bearer authority is permitted.

## 10. Required conformance tests

- valid exact-scope ADMIT;
- valid signed DENY;
- unknown, disabled, expired, and revoked principal;
- client/principal mismatch and client rebinding;
- unknown/revoked issuer key and invalid trust-registry pin;
- wrong audience, policy version, capability, operation, target, argument digest, or context digest;
- modified signature, invalid signature, and missing domain separator;
- expired/not-yet-valid decision and issue-before-request violation;
- duplicate decision ID, JTI replay, and conflicting idempotency reuse;
- revocation source unavailable, stale, malformed, or ambiguous;
- default-empty trust registry;
- no actuator invocation on every denial or verifier failure;
- independent recontact of signed decision and revocation record.

Ephemeral test keys prove verifier mechanics only. They do not establish production authority.

## 11. Founder-gated production ceremony

The following remain explicit owner/OSOS governance gates and are not authorized by this proposal:

1. Ratify the applicable OSOS constitutional relationship and this admission contract.
2. Establish the owner-controlled offline root key and verify its fingerprint out-of-band.
3. Certify a dedicated `ourselfd.sel-mcp` subordinate issuer key.
4. Approve and enroll the first principal/client binding and its exact jurisdiction.
5. Approve the first policy version and permitted capability/operation scope.
6. Publish the trust registry and independently deliver its SHA-256 pin.
7. Establish the current revocation source and durable decision/replay custody.
8. Issue real OSOS-signed ADMIT and DENY decisions and verify them independently.

No runtime, model, agent, repository, or test fixture may perform these ceremonies on behalf of the owner.

## 12. Current disposition

```
CONTRACT: PROPOSED / NOT RATIFIED
DECISION SERVICE: TEST-ONLY CANDIDATE MODULE IMPLEMENTED; NO HTTP SERVICE OR PRODUCTION CUSTODY
PRINCIPAL REGISTRY: SCHEMA DEFINED; NO GOVERNANCE-ENROLLED PRINCIPALS
PRODUCTION ISSUER: NOT CREATED
OSOS ROOT KEY: NOT GENERATED OR PINNED
OURSELFD SUBORDINATE KEY: NOT CERTIFIED
TRUST REGISTRY / INDEPENDENT PIN: NOT ESTABLISHED
REVOCATION SOURCE: NOT IMPLEMENTED
DURABLE OSOS DECISION JOURNAL: NOT IMPLEMENTED; TEST JOURNAL IS PROCESS-LOCAL ONLY
M4 VERIFIER: IMPLEMENTED AS A FAIL-CLOSED MODULE; TESTED WITH EPHEMERAL KEYS
OURSELFD ADMISSION: NOT CONNECTED
ACTUATION AUTHORITY: NONE
```

This contract defines the missing OSOS-owned interface without manufacturing authority, keys, principals, signatures, or production readiness.
