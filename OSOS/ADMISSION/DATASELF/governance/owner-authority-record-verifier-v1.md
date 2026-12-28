# OSOS owner-authority semantic verifier v1

**Status:** IMPLEMENTED CANDIDATE · INCLUDED IN 69-PASS REPOSITORY RUN · NOT AN AUTHORITY DECISION

## Purpose

`owner-authority-record-verifier-v1.mjs` enforces semantic constraints that JSON Schema cannot establish on its own. It is a verifier component, not a source of ownership evidence and not an OSOS decision service.

## Required production adapters

The caller must inject all five dependencies:

- `validateSchema(record)`: a Draft 2020-12 validator with the intended format assertions enabled, bound to the exact committed schema digest.
- `canonicalizeJcs(payload)`: an RFC 8785 implementation returning the exact UTF-8 canonical bytes. The unit-test helper is a deterministic fixture only; it is not represented as an RFC 8785 implementation.
- `resolveOwnerKey(...)`: independently sourced active public key, owner/key binding, fingerprint, and custody status. No private key is accepted.
- `verifySourceEvidence(...)`: independently reconcile the complete owner set, threshold source, identity/key bindings, bootstrap evidence, custody, revocation, and verifier independence. Return every required boolean as true only when backed by evidence.
- `verifyIndependentReport(...)`: verify the independent report's signature and binding to the exact payload digest and verifier identity.

## Enforced semantic constraints

- Unique owner principal IDs, eligible owner membership, and valid threshold counts/modes.
- `SINGLE_OWNER` requires one eligible owner and one approval; `UNANIMOUS` requires every eligible owner.
- Signers must be eligible owners with a constitutional decision right; duplicate principals and key IDs are rejected.
- Each signature key ID and fingerprint must match that owner's authenticator record; Ed25519 signature encoding must decode to exactly 64 bytes and round-trip to canonical base64.
- All signatures must cover the same SHA-256 digest of the canonical payload.
- The independent verifier must not be an owner.
- Every source-evidence predicate must be positively verified.
- A valid result reports eligibility for a separate state transition; it never changes `state` or issues an authority decision.

## Execution boundary

This commit adds the verifier and test cases to the repository's existing Node test glob. No remote Node runtime was invoked during this change, so the tests are **not claimed as executed or passing**. Before production use, run the repository test command on the pinned supported runtime and wire only independently controlled evidence, trust, and key adapters. A successful unit suite still does not establish the real owner set or OSOS authority.
