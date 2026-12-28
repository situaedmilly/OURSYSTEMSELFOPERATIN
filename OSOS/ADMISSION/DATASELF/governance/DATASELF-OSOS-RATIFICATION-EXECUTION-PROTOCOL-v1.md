# DATASELF OSOS ratification execution protocol v1 — historical

**State:** HISTORICAL · SUPERSEDED FOR NEW CEREMONIES BY v2 · NOT A RATIFICATION  
**Audience:** `ourself.dataself.canonical-writer`  
**Authority boundary:** Only the independently verified OSOS constitutional ratifier can create the ratification signature.

## 0. Supersession notice

This v1 protocol is retained as historical design provenance. Do not use it for a new ratification ceremony. Use `ratification-envelope-v2.schema.json` and `DATASELF-OSOS-RATIFICATION-EXECUTION-PROTOCOL-v2.md`, which bind the effective constitution and verified owner-authority record into the signed subject set.

## 1. Immutable subject set

The ratifier must approve exactly these two byte sequences, not branch names or mutable URLs:

- Instrument: `OSOS/ADMISSION/DATASELF/governance/DATASELF-OSOS-AUDIENCE-RATIFICATION-v1.md`
- Policy: `OSOS/ADMISSION/DATASELF/DATASELF-OSOS-ADMISSION-POLICY-v1.md`

An independent ceremony operator computes SHA-256 over the exact UTF-8 file bytes, records both 64-character lowercase digests, and gives the ratifier the files and digests through an authenticated channel. Any byte change invalidates the ceremony package and requires new digests and renewed approval.

## 2. Ratifier qualification

Before signing, an independent verifier must establish:
1. The ratifier's identity through an authoritative identity source.
2. The constitutional instrument that grants OSOS ratification authority.
3. That the authority is current, unrevoked, and covers this audience and policy.
4. That the signing key is controlled by the ratifying authority and is not generated, exported, or operated by the DATASELF writer, this repository, the service operator, or an AI agent.

Identity and authority references are evidence pointers, not substitutes for the verifier's underlying evidence and conclusion.

## 3. Signed payload and non-circular verification

The envelope has two phases so the ratifier's signature does not depend on a verification report that can only be created after that signature:

1. **Ratifier payload:** Construct the envelope object with all ratification fields except both `signature` and `independent_verification`. Canonicalize that object using RFC 8785 JSON Canonicalization Scheme, encode as UTF-8, and sign those exact bytes with the ratifier's independently controlled Ed25519 key. Store the detached base64 signature in `signature`.
2. **Independent verification attestation:** After validating the ratifier signature and the authority evidence, the independent verifier creates a separately signed report. The report binds the SHA-256 of the exact canonical ratifier-payload bytes, the ratifier signature, both source-file digests, the authority evidence references, and the verification conclusion. Its reference, verifier identity, timestamp and signature reference are then placed in `independent_verification`.

The signed-payload profile is exactly `RFC8785-JCS-EXCLUDING-SIGNATURE-AND-INDEPENDENT-VERIFICATION-v1`. No other field may be excluded. The independent-verification report must not claim to sign a digest that includes itself.

## 4. Verification order

The independent verifier must:
1. Validate the envelope against `ratification-envelope.schema.json`.
2. Recompute both content SHA-256 digests from the exact instrument and policy bytes.
3. Reconstruct the ratifier payload by excluding exactly `signature` and `independent_verification`; canonicalize with RFC 8785 and verify Ed25519.
4. Resolve and validate the constitutional authority reference independently, including scope, validity and revocation.
5. Resolve the ratifier identity and signing-key fingerprint through the authority's trust path.
6. Verify effective/review times and that the ratifier's authority was valid at signing and remains valid now.
7. Produce a separately signed report binding the canonical ratifier-payload digest, ratifier signature and both source digests. Add the report reference and verifier attestation to `independent_verification`.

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
