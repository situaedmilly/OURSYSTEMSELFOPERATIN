# OURSELF / OSOS · Six-stage lifecycle separation v0.1

**Status:** test-only candidate contract; not ratified and not connected to production execution.  
**Purpose:** make six lifecycle stages independently representable and prevent one stage from being inferred from another.

## The six distinct stages

| Stage | Meaning | Minimum evidence | Does not imply |
|---|---|---|---|
| AUTHORITY | Trust root, issuer and scoped authority instrument are verified | Pinned trust-registry digest, issuer key ID, audience and authority reference | Policy approval, admission, execution or effect |
| AUTHORIZATION | Policy evaluation permits one principal/client and exact operation scope | Principal/client binding, policy digest, capability, operation and target/argument digests | Consumer acceptance or admission |
| ADMISSION | The consumer verifies and consumes the exact signed decision and replay/JTI state | Decision digest, decision ID, JTI and durable consumer-side replay-consumption receipt | Actuation or success |
| ACTUATION | A separately governed executor performs the admitted operation | Executor identity, operation binding and actuation receipt digest | The intended external state changed |
| EFFECT | A readback observes the exact postcondition | Target binding, preimage/postimage and readback digest | Independent witness attestation |
| WITNESS | A separate control domain attests to the exact effect evidence | Witness key/custody evidence, independence evidence and attestation digest | New authority or permission to repeat the operation |

## Chain rules

1. Every stage is a separate event with its own event ID, issuer, control domain, timestamp and evidence digest.
2. Every event binds the same request ID and scope digest.
3. The parent chain is exact: AUTHORITY → AUTHORIZATION → ADMISSION → ACTUATION → EFFECT → WITNESS.
4. A missing stage is not inferred from a later receipt. A partial prefix is valid but incomplete; a skipped stage is invalid.
5. DENIED authorization or admission prevents all downstream actuation/effect/witness events.
6. An actuation receipt is not effect confirmation. Effect requires a separate readback.
7. Effect confirmation is not witness attestation. Witness requires a separate control domain from the authority, executor and effect-reader domains, a distinct key and custody evidence.
8. The validator checks declared domain separation only. It does not cryptographically prove independent custody or truth of the witnessed effect.

## Implementation boundary

`lifecycle-stage-event.schema.v1.json` defines the stage-specific event shape. `lifecycle-stage-validator.mjs` checks request/scope continuity, event uniqueness, parent lineage, stage ordering, denial propagation and declared witness separation. It does not sign or verify OSOS decisions, create keys, perform admission, dispatch operations, observe target systems, or issue witness attestations.

The existing OSOS decision-service candidate remains `TEST_ONLY`, uses ephemeral test keys and a process-local journal. This lifecycle validator does not elevate it. Production closure still requires ratified policy, independently pinned trust-root/key custody, enrolled principal/client binding, authenticated revocation, durable decision/replay storage, a separately governed executor, actual effect readback and an independent witness.
