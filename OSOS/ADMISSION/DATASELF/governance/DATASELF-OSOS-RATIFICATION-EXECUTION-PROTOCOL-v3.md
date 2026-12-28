# DATASELF OSOS ratification execution protocol v3

**State:** THRESHOLD-AWARE CEREMONY SPECIFICATION · NOT A RATIFICATION  
**Audience:** `ourself.dataself.canonical-writer`  
**Authority boundary:** Only eligible owners in a verified OSOS owner-authority record may approve. The envelope is not valid unless its approval set satisfies the source-derived threshold.

## 1. Immutable subject set

Bind exact bytes and records for:
1. DATASELF audience ratification instrument.
2. DATASELF admission policy.
3. The currently effective OSOS constitution and its adoption record.
4. The verified OSOS owner-authority record and source-derived approval threshold.
5. Every intervening amendment, revocation, supersession, and appointment/custody record necessary to prove current authority.

Recompute SHA-256 from retrieved bytes. A path, branch, URL, or commit label is only a locator.

## 2. Eligible approval set

The `approvals` array is the complete set of signatures submitted for this ratification. For every entry, independently verify:
- principal belongs to the verified owner set and is eligible under the record's threshold;
- principal holds `audience_policy_ratification` for this exact DATASELF scope;
- identity evidence, key ID, public-key fingerprint, active status, and custody match the owner record;
- signature is valid Ed25519 over the same canonical payload digest;
- principal and key IDs are unique and not revoked.

The `ratifier` object identifies the initiating/primary ratifier and must exactly match one approval entry. It does not reduce or replace the threshold.

Threshold enforcement:
- `SINGLE_OWNER`: exactly one eligible owner is named by the source record and exactly one valid approval is present.
- `UNANIMOUS`: every eligible owner must provide one valid approval.
- `FIXED_QUORUM`: the number and eligibility of approvals must satisfy the exact count and eligible set specified by the cited governing source.
- No default quorum, majority, or single-owner assumption is permitted.

## 3. Signed payload

Construct the envelope with all immutable subject fields, `ratifier`, effective/review times, and threshold reference. Exclude exactly `approvals` and `independent_verification`. Canonicalize the remaining object using RFC 8785 JCS and UTF-8. Every approval signs the same exact canonical byte sequence.

Profile identifier: `RFC8785-JCS-EXCLUDING-APPROVALS-AND-INDEPENDENT-VERIFICATION-v3`.

Any change to any included field invalidates every approval and requires a new ceremony.

## 4. Independent verification order

1. Validate the envelope against `ratification-envelope-v3.schema.json`.
2. Recompute instrument, policy, constitution, adoption, and owner-record digests.
3. Verify constitution effectiveness and amendment lineage.
4. Verify owner record state is `VERIFIED`, owner set is complete, rights and threshold match primary ownership evidence, signatures and revocation state are valid.
5. Resolve the exact DATASELF scope and ensure the ratification authority covers only that audience/policy transition.
6. Verify each approval's owner eligibility, decision right, identity/key binding, custody, status, uniqueness, and Ed25519 signature.
7. Enforce the source-derived threshold exactly; reject surplus or insufficient signers if the source specifies exact cardinality.
8. Verify the primary `ratifier` equals one of the approval entries.
9. Verify independent appointments, trust roots, custody, and current revocation status.
10. Produce a separately signed report binding all source digests, the approval set, threshold result, and conclusion.

Missing, stale, conflicting, unverifiable, superseded, or revoked evidence yields **NOT RATIFIED**.

## 5. State transition and activation

A schema-valid envelope is not ratification. Valid signatures without a verified owner record are not ratification. A verified owner record without the required DATASELF approvals is not ratification.

After independent verification, the actual OSOS authority service must issue the DATASELF-specific decision and current status. The writer consumes those records; it does not create them.

Production activation remains blocked until independently controlled decision/status keys, trust roots, revocation custody, administrator/witness custody, authenticated service deployment, durable journal, and live writer-boundary verification are established.

## 6. Prohibited shortcuts

- No fictional owners, placeholder approvals, synthetic production keys, or invented appointments.
- No reuse of `ourselfd.sel-mcp` issuer or unrelated legacy OURSELF keys without verified OSOS owner binding.
- No model, repository, writer host, service operator, executor, or record author may verify their own authority.
- No repository commit, test fixture, health check, or chat declaration changes constitutional state.

**Current state:** owner set, rights, authenticator binding, threshold, effective successor, and DATASELF ratification remain unverified. This protocol cannot be used to claim a ratification until those predicates are independently established.
