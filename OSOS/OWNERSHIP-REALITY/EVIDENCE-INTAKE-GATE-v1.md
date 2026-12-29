# Evidence Intake Gate v1

The runtime gate enforces structural intake requirements and ordered state transitions. It is not a legal-authenticity oracle and does not independently authenticate identity, signatures, appointing authority, or custody.

## Required integration contract

Production callers must obtain each verification result from a separately governed adapter and persist the exact report reference. A caller-supplied boolean is not a cryptographic proof; production adapters must return signed, digest-bound attestations verified against independently pinned trust roots. The current module is a deterministic policy gate only.

## Security properties

- A submitted record cannot self-assert VERIFIED.
- State transitions are ordered; skipping required review stages is denied.
- Independent digest reproduction is required before integrity progression.
- Authenticity and authority reconciliation reports are required before downstream review.
- The final VERIFIED transition requires independent verifier identity, authority, independence, source authenticity, and authority-basis evidence.
- The verifier cannot be the appointee or issuer.
- No private key material is accepted or stored.
- The gate does not issue OSOS admission or a DATASELF decision.

## Test

Run with Node.js: `node --test OSOS/OWNERSHIP-REALITY/test/evidence-intake-gate-v1.test.mjs`.
