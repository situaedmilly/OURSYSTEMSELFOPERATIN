# DATASELF OSOS ratification execution protocol v1

**State:** EXECUTABLE CEREMONY SPECIFICATION · NOT A RATIFICATION  
**Audience:** `ourself.dataself.canonical-writer`  
**Authority boundary:** Only the independently verified OSOS constitutional ratifier can create the ratification signature.

## 1. Immutable subject set

The ratifier must approve exactly these two byte sequences, not branch names or mutable URLs:

- Instrument: `OSOS/ADMISSION/DATASELF/governance/DATASELF-OSOS-AUDIENCE-RATIFICATION-v1.md`
- Policy: `OSOS/ADMISSION/DATASELF/DATASELF-OSOS-ADMISSION-POLICY-v1.md`

An independent ceremony operator computes SHA-256 over the exact UTF-8 file bytes, records both 64-character lowercase digests, and gives the ratifier the files and digests through an authenticated channel. Any byte change invalidates the ceremony package and requires new digests and renewed approval.

## 2. Ratifier qualification

Before signing, an independent verifier must establish:
1. The ratifier's natural-person or institution identity through an authoritative identity source.
2. The constitutional instrument that grants OSOS ratification authority.
3. That the authority is current, unrevoked, and covers this audience and policy.
4. That the signing key is controlled by the ratifying authority and is not generated, exported, or operated by the DATASELF writer, this repository, the service operator, or an AI agent.

Identity and authority references are evidence pointers, not substitutes for the verifier's underlying evidence and conclusion.

## 3. Signed payload

Construct a JSON object containing every ratification-envelope field except `signature`. Canonicalize using RFC 8785 JSON Canonicalization Scheme, encode as UTF-8, and sign those exact bytes with the ratifier's independently controlled Ed25519 key. The detached signature is base64 encoded. The signed payload binds both content digests, audience, policy version, constitutional authority reference, ratifier principal and key identity, effective time, review time, and independent-verification record.

No alternate serialization, omitted field, field reordering outside canonicalization, or detached digest substitution is accepted.

## 4. Verification order

The independent verifier must:
1. Validate the envelope against `ratification-envelope.schema.json`.
2. Recompute both content SHA-256 digests from the exact instrument and policy bytes.
3. Resolve and validate the constitutional authority reference independently.
4. Resolve the ratifier identity and signing-key fingerprint through the authority's trust path.
5. Reconstruct the RFC 8785 payload by excluding only `signature`; verify Ed25519.
6. Verify effective/review times, revocation mechanism and that the ratifier's authority was valid at signing and remains valid now.
7. Produce a separately signed verification report referencing the envelope digest and both source digests.

Any missing, stale, conflicting, unverifiable or revoked fact yields **NOT RATIFIED**.

## 5. State transition

The repository status remains `NOT RATIFIED` until a complete envelope and independent verification report are supplied by the real principals and verified by the independent verifier. A schema-valid file alone does not ratify. A valid signature alone does not establish constitutional authority. A Git commit, founder directive, model output, or test fixture cannot transition the state.

## 6. Prohibited shortcuts

- Do not create placeholder signatures or fictional people, keys, appointments, or references.
- Do not use a test key, writer-host key, service key, or model-generated key as the ratifier.
- Do not let the decision-service operator verify their own authority.
- Do not infer constitutional authority from GitHub ownership or repository permissions.
- Do not interpret this protocol as admission, writer authorization, or actuation.

## 7. Completion evidence

The ceremony is complete only when the exact signed envelope, authority evidence reference, independent verifier report, and revocation reference are retained in the designated OSOS governance custody domain. The DATASELF writer consumes the resulting authenticated OSOS decision/status; it does not create or ratify it.
