# DATASELF OSOS ratification execution protocol v2

**State:** EXECUTABLE CEREMONY SPECIFICATION · NOT A RATIFICATION  
**Audience:** `ourself.dataself.canonical-writer`  
**Authority boundary:** Only a ratifier whose identity, owner status, decision rights, and authenticator are independently verified under the controlling OSOS constitution may sign.

## 1. Immutable subject set

The ceremony binds these exact byte sequences and records:

1. DATASELF audience ratification instrument.
2. DATASELF admission policy.
3. The currently effective OSOS constitution (predecessor or validly adopted successor).
4. The verified OSOS owner-authority record, including its approval threshold and owner-to-authenticator bindings.
5. The constitutional adoption record that makes the referenced constitution effective.
6. Any intervening amendment, revocation, or supersession records necessary to prove the current chain.

Record exact SHA-256 digests for each source. A branch name, GitHub URL, commit label, or mutable file path is a locator, not the digest.

## 2. Ratifier qualification

Before signing, the independent verifier must establish all of the following:

- Ratifier identity is independently verified.
- The ratifier appears in the verified owner-authority record's eligible owner set.
- The owner record grants the exact `audience_policy_ratification` decision right.
- The owner record's approval threshold source is valid and current.
- The ratifier's key ID and fingerprint match the verified identity-to-authenticator binding.
- The key is active, properly controlled, and not revoked or compromised.
- Any required co-owner approvals or quorum are satisfied.

A founder declaration, chat statement, GitHub repository permission, local key file, or commit author field does not satisfy these predicates by itself.

## 3. Signed payload and non-circular verification

The envelope is signed in two phases:

1. Construct all ratification fields, including exact instrument/policy digests, effective constitutional authority, verified owner-record reference/digest, threshold source, ratifier identity, and effective/review times. Exclude only `signature` and `independent_verification`.
2. Canonicalize with RFC 8785 JCS, encode as UTF-8, and sign those exact bytes with the ratifier's independently controlled Ed25519 key.
3. The independent verifier validates the signature and all authority evidence, then creates a separately signed report binding the canonical payload digest, ratifier signature, all immutable subject digests, owner-record digest, threshold satisfaction, and conclusion.
4. Place the report reference and verifier signature reference in `independent_verification`.

The signed-payload profile is exactly `RFC8785-JCS-EXCLUDING-SIGNATURE-AND-INDEPENDENT-VERIFICATION-v2`. No other field may be excluded.

## 4. Independent verification order

The verifier must:

1. Validate the envelope against `ratification-envelope-v2.schema.json`.
2. Recompute the exact instrument and policy SHA-256 digests.
3. Recompute the effective constitution, adoption record, and owner-authority record digests.
4. Verify that the constitution is currently effective and has not been superseded or revoked.
5. Verify the owner-authority record state is `VERIFIED`, its signatures are valid, its owner set and threshold match the source evidence, and its revocation state is current.
6. Verify the ratifier is eligible and holds `audience_policy_ratification`.
7. Verify all required approvals satisfy the exact owner threshold; reject duplicate owner IDs, duplicate signatures, unbound keys, and signer/key mismatches.
8. Reconstruct the ratifier payload by excluding exactly `signature` and `independent_verification`; canonicalize with RFC 8785 and verify Ed25519.
9. Verify appointment receipts, custody references, status/revocation freshness, and current trust roots.
10. Produce a separately signed report binding every source digest and the final conclusion.

Any missing, stale, conflicting, unverifiable, superseded, or revoked fact yields **NOT RATIFIED**.

## 5. State transition

The DATASELF instrument remains `NOT RATIFIED` until the complete v2 envelope and independent report are supplied by real principals and verified. A schema-valid record is not ratification. A valid signature without a verified owner record is not ratification. A verified owner record without the required DATASELF signature is not ratification.

The DATASELF writer consumes the resulting authenticated OSOS decision and current status. It does not create the owner record, constitution, or ratification.

## 6. Prohibited shortcuts

- No placeholder signatures, fictional owners, invented appointments, or synthetic keys in production records.
- No reuse of the `ourselfd.sel-mcp` issuer or audience.
- No use of a legacy OURSELF/OURSELFD key unless its exact OSOS owner binding and role are independently established.
- No model, repository, writer host, service operator, or executor may ratify its own authority.
- No production key is generated, exported, or signed by this engineering workflow.
- No test fixture, unit-test result, Git commit, or health response changes constitutional state.

## 7. Completion evidence

Completion requires the exact signed v2 envelope, effective constitutional instrument, adoption record, verified owner-authority record, independent verifier report, appointment/custody receipts, and current revocation reference retained in the designated OSOS governance custody domain.

**Current state:** owner set, decision rights, authenticator binding, and approval threshold are not established. Therefore no DATASELF ratification can be produced at this time.
