# OSOS governance instrument — DATASELF canonical-writer admission audience v1

**Instrument ID:** OSOS-DATASELF-ADMISSION-001  
**Version:** 1.0.0  
**Status:** PROPOSED · NOT RATIFIED · NO AUTHORITY CREATED  
**Audience:** `ourself.dataself.canonical-writer`  
**Decision ceiling:** one exact canonical DATASELF transition  
**Actuation ceiling:** none; OSOS admission is not execution authority

## 1. Purpose and constitutional boundary

This instrument proposes a distinct OSOS admission audience for the DATASELF authenticated canonical writer. It is not an extension, alias, or reuse of `ourselfd.sel-mcp`, `ourself-genesisd`, GBTSELF, AgentBridge, or any other issuer/audience. Its inclusion in source control, its tests, and any founder-level engineering approval do not ratify it or create OSOS authority.

Ratification must be performed by the OSOS authority established under the applicable constitutional instrument. The identity and authority of that ratifier must be verified independently of this repository and this execution environment. No model, runtime, repository, local host, or test fixture may sign or infer ratification.

## 2. Proposed audience and decision scope

The exact audience is `ourself.dataself.canonical-writer`. The exact policy document is `DATASELF-OSOS-ADMISSION-POLICY-v1.md`; its bytes must be included in the ratification digest set alongside this instrument.

An ADMITTED decision is limited to one event and binds all of the following exact fields:

- canonical event SHA-256 and transition ID;
- reality ID and instance ID;
- object ID and capability;
- authenticated actor ID;
- registered storage adapter;
- CREATE or UPDATE operation;
- expected object sequence;
- expected predecessor SHA-256 (or null for a valid genesis transition);
- the referenced authority instrument and policy version;
- the unique admission decision ID and bounded validity interval.

Any change to any bound field requires a new request and decision. No wildcard, standing grant, delegated owner authority, ambient permission, or cross-audience token is permitted.

## 3. Policy v1 — proposed normative rules

1. **Default DENY.** Missing, unknown, malformed, ambiguous, stale, expired, revoked, unavailable, or unverifiable evidence denies admission.
2. **Independent identity.** Actor identity is derived from an authenticated transport/client identity and independently resolved in the OSOS principal registry. A caller-supplied actor label is not identity proof.
3. **Exact transition.** The signed decision binds the complete canonical transition scope; partial or display-only target binding is insufficient.
4. **Dedicated issuer.** The decision issuer is audience-restricted to this DATASELF audience. No other OSOS audience key may be reused.
5. **Separate status signer.** Current admission/revocation status is signed by a different issuer and key under separate custody from the decision signer.
6. **Short validity.** Decisions expire no later than 120 seconds after issuance. The current status response is recontacted for every writer call and is valid for no more than 60 seconds.
7. **Revocation.** Status binds the exact decision ID, audience, status, revoked flag, and monotonic revocation sequence. Lower-than-previous sequence is a rollback denial.
8. **No self-enrollment.** Principal, client, actor, capability, storage-adapter, policy, trust-root, and key enrollment are governance transitions, not service-side self-registration.
9. **No actuation.** An admission decision does not dispatch an executor, mutate an external system, prove an effect, or attest a witness.
10. **Evidence separation.** Repository state, test results, health checks, local receipts, and this instrument are evidence only; none is itself authority.

## 4. Separate trust and custody domains

The following roles must be filled by distinct, named, verified natural persons or independently governed institutions. No role is filled by an AI agent or the same administrative principal controlling the service.

| Role | Minimum separation | Required evidence |
|---|---|---|
| OSOS ratifying authority | Authorized under constitutional instrument | Verified identity, authority reference, signed ratification event |
| Independent OSOS administrator | Not the decision-service operator | Identity, appointment, separate admin domain and access log |
| Decision-key custodian | Not status-key custodian or service operator | Hardware-backed/HSM custody attestation and key ceremony record |
| Status/revocation-key custodian | Not decision-key custodian or service operator | Separate hardware-backed/HSM custody attestation |
| Trust-root custodian | Not either subordinate-key custodian | Offline root custody, fingerprint ceremony, rotation/revocation procedure |
| Witness-key custodian | Independent from OSOS admin, writer host and executor | Distinct device/domain, custody and independence evidence |
| Independent verifier | Not the implementer or either key custodian | Independent source review and signed verification report |

Appointments are not complete until each appointee accepts the role and the separation matrix is independently verified. Names, appointments, identities, and signatures must not be fabricated or inferred from account metadata.

## 5. Required ratification record

A valid ratification record must bind:

- instrument ID and SHA-256 digest of the exact ratified bytes;
- audience string and policy version;
- constitutional authority reference and digest;
- ratifier identity, authority scope, key ID, signature algorithm and signature;
- effective time, review/expiry time, and revocation mechanism;
- independent witness/verification record;
- role appointment references for the administrator and custodians;
- the trust-root ceremony and out-of-band fingerprint delivery references.

The ratification signature must be generated by the authorized OSOS authority using its existing independently controlled signing boundary. No key is generated or used by this implementation task.

## 6. Production service and transport requirements

- A dedicated OSOS service identity and separately controlled deployment domain.
- TLS 1.3 minimum, mutual TLS, client-certificate identity allowlist, server certificate SPKI pin, and independent CA/root distribution.
- No redirects, no ambient proxy, strict request/response size limits, duplicate JSON member rejection, exact schemas, and bounded timeouts.
- Dedicated decision signer and separate status signer backed by independently controlled HSM/KMS boundaries. The service process receives sign operations, not private-key export.
- Append-only decision journal with fsync semantics, unique decision IDs/JTIs/admission references, conflict rejection, tamper-evident chaining, independent replication and recovery proof.
- Revocation/status source independently operated, signed, fresh, and monotonic. The verifier persists a monotonic checkpoint outside the OSOS response path and rejects rollback.
- Independent monitoring, key rotation, revocation, incident response, and host-loss recovery procedures.

## 7. Required conformance and operational qualification

- exact-scope ADMITTED and DENIED decision verification;
- audience substitution, event digest, object, actor, adapter, operation, sequence and predecessor substitution rejection;
- decision/status signer separation and wrong-key rejection;
- mTLS client authentication, hostname verification, SPKI pin mismatch, untrusted CA and expired certificate rejection;
- duplicate JSON member, oversized response, redirect and timeout rejection;
- stale, revoked, suspended, missing and malformed status rejection;
- revocation epoch rollback and checkpoint corruption rejection;
- journal replay, duplicate admission reference, idempotency conflict, process crash and host-loss recovery;
- independent verification from a separate administrative domain;
- production keys and real OSOS records only after ratification and custody ceremony.

## 8. Ratification and custody record — intentionally empty

```
RATIFICATION_STATUS: NOT RATIFIED
RATIFICATION_EVENT_ID: NONE
RATIFIER_IDENTITY: NOT PROVIDED / NOT VERIFIED
CONSTITUTIONAL_AUTHORITY_REFERENCE: NOT PROVIDED / NOT VERIFIED
RATIFIED_INSTRUMENT_SHA256: NOT ESTABLISHED
INDEPENDENT_ADMINISTRATOR: NOT APPOINTED
DECISION_KEY_CUSTODIAN: NOT APPOINTED
STATUS_KEY_CUSTODIAN: NOT APPOINTED
TRUST_ROOT_CUSTODIAN: NOT APPOINTED
WITNESS_KEY_CUSTODIAN: NOT APPOINTED
INDEPENDENT_VERIFIER: NOT APPOINTED
PRODUCTION_KEYS: NOT CREATED
TRUST_ROOT_FINGERPRINT: NOT PINNED
REVOCATION_CHECKPOINT: NOT ESTABLISHED
PRODUCTION_ENDPOINT: NOT DEPLOYED
LIVE_OSOS_DECISION: NOT ISSUED
LIVE_CURRENT_STATUS: NOT VERIFIED
```

These fields must be completed only from independently verified governance and ceremony receipts. This document is a ratification instrument awaiting the authorized OSOS process, not a declaration that ratification occurred.

## 9. Sign-off fields (must be completed outside this repository)

- OSOS ratifying authority: ____________________  Authority reference: ____________________
- Signed ratification event / signature reference: ____________________
- Independent administrator acceptance: ____________________
- Decision-key custodian acceptance: ____________________
- Status-key custodian acceptance: ____________________
- Trust-root custodian acceptance: ____________________
- Witness-key custodian acceptance: ____________________
- Independent verifier attestation: ____________________
- Effective UTC timestamp: ____________________


## 10. Current ratification ceremony version

The v1 envelope and ceremony specification are retained as historical design artifacts. New DATASELF ratification ceremonies must use:

- `governance/ratification-envelope-v2.schema.json`
- `governance/DATASELF-OSOS-RATIFICATION-EXECUTION-PROTOCOL-v2.md`

Version 2 binds the effective OSOS constitution, its adoption record, and the independently verified OSOS owner-authority record into the ratification payload. The v2 ceremony remains **NOT RATIFIED** until real owner, key, signature, independent-verification, and custody evidence exists.
