# DATASELF ratification envelope verifier v3

**Status:** IMPLEMENTED CANDIDATE · INCLUDED IN 71-PASS REPOSITORY RUN · NO RATIFICATION

`dataself-ratification-envelope-verifier-v3.mjs` validates the threshold-aware envelope without mutating constitutional state or issuing an OSOS decision.

## Required injected adapters

- `validateSchema`: Draft 2020-12 validation against the exact v3 schema with format assertions.
- `canonicalizeJcs`: RFC 8785 JCS canonical bytes.
- `resolveDataSelfArtifacts`: exact immutable instrument and policy bytes.
- `resolveConstitutionChain`: effective constitution, adoption, amendments, and revocation lineage.
- `resolveVerifiedOwnerRecord`: independently verified owner record and exact digest.
- `resolveOwnerKey`: independently sourced active Ed25519 public key and owner/key custody binding.
- `verifyOwnerApprovalAuthority`: independent confirmation of each approver's identity, exact DATASELF ratification right, and scope.
- `verifyAppointmentsAndTrust`: independent administrator/witness appointments, decision/status key custody, trust-root pinning, revocation, and journal custody.
- `verifyIndependentReport`: independent signed report bound to the exact canonical payload digest and approval set.

## Enforced rules

- Exact DATASELF audience and immutable instrument/policy digests.
- Effective constitution and adoption record.
- Owner-authority record must be VERIFIED and digest-bound.
- Envelope owner set, eligible set, threshold source, and required approval count must match the verified owner record.
- SINGLE_OWNER, UNANIMOUS, and FIXED_QUORUM are enforced exactly; no implicit majority or single-owner default.
- Every approver must hold `audience_policy_ratification`, be eligible, have independently verified identity/authority evidence, and use the exact owner-bound active key.
- Duplicate principal/key IDs and invalid signatures are rejected.
- Independent custody, trust roots, revocation, and signed verification report with a SHA-256 digest are mandatory.

## Safety boundary

The verifier returns `ratificationEligibleForOSOSDecision` only. It never changes an envelope state, never creates owner keys, never signs on behalf of an owner, and never issues an OSOS decision. The test helper's canonicalizer is a fixture, not a production RFC 8785 implementation.

The test file is included in the repository's existing Node test glob, but the test suite has **not** been run in this increment. No test pass or production authority is claimed.


## Decision-service enforcement

The DATASELF decision service now requires its external authority registry to provide all of the following before it can issue ADMITTED:

- ratification state RATIFIED for the exact DATASELF audience and active policy version;
- owner-authority record state VERIFIED;
- a valid independent verification result containing payload, owner-record, and independent-report SHA-256 digests plus the exact eligible-owner list and threshold source;
- a recognized source-derived threshold mode, exact required approval count, and unique approval principal set.

The registry is the trust boundary for this proof object and must be independently operated. The service requires a separate verifyAuthorityProof adapter that cryptographically verifies the registry signature against independently pinned trust roots, checks revocation/custody, and binds the exact payload digest; a boolean active flag or self-asserted proof result is insufficient. The service does not infer ratification from active=true alone. Missing or malformed proof results in DENIED.
