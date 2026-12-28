# DATASELF OSOS admission policy v1 — proposed

**Audience:** `ourself.dataself.canonical-writer`  
**Policy ID:** `OSOS-DATASELF-CANONICAL-WRITER-POLICY`  
**Version:** `dself-policy-v1`  
**Status:** PROPOSED · NOT RATIFIED · DEFAULT DENY

## Admission predicate

An event may receive ADMITTED only when every predicate below is true:

1. The transport client certificate maps to an active OSOS-enrolled principal and client record. The actor ID in the event equals the principal bound to that authenticated client.
2. The referenced authority instrument exists in the OSOS authority registry, is active, unrevoked, and explicitly permits this audience, reality, instance, capability, actor, adapter and operation.
3. The canonical event digest is computed from the exact event bytes and matches the verifier-produced event digest. Duplicate JSON members, noncanonical bytes, invalid UTF-8 and unknown fields deny.
4. The transition is CREATE or UPDATE; the target adapter is explicitly registered; sequence and predecessor are current and exact.
5. The decision signer is active, audience-restricted and rooted in the pinned OSOS decision trust chain.
6. A separately signed current-status response is available, fresh, active and unrevoked; its revocation sequence is not lower than the independently persisted checkpoint.
7. The durable decision journal confirms append/read-back and the request/idempotency lineage is unique.

If any predicate is unknown, unavailable or false, return a signed DENY only if the denial itself can be durably journaled; otherwise return an unavailable/denied transport response and do not imply a signed decision exists.

## Decision lifetime and status freshness

- Decision lifetime: at most 120 seconds.
- Maximum accepted future clock skew: 30 seconds.
- Current status maximum age: 60 seconds.
- Current status `valid_until`: no later than 60 seconds after `checked_at`.
- Status recontact: every canonical writer invocation; no cache-based admission.
- Revocation epoch: monotonically non-decreasing; lower epoch is a rollback denial.

## Scope fields

`event_sha256`, `transition_id`, `reality_id`, `instance_id`, `object_id`, `capability`, `actor_id`, `storage_adapter`, `operation`, `expected_sequence`, `predecessor_sha256`.

No wildcard or transitive scope is permitted.
