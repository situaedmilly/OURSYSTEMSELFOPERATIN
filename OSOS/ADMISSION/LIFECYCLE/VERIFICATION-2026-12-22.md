# OSOS lifecycle candidate verification · 2026-12-22

**Source commit tested:** `3ee169ae1f0998ac1d0e0d15fdb025de83fb2a19`  
**Branch:** `founder/osos-six-stage-lifecycle-v0.1`  
**Host:** OURSELFMAC.local · Apple Silicon M4 · macOS 27.0.1  
**Node:** v22.23.0

## Results

| Check | Result |
|---|---:|
| `npm test` | **47 passed / 47 total** |
| Existing OSOS decision-service tests | 10 passed |
| Six-stage lifecycle validator tests | 30 passed |
| File-journal adapter tests | 6 passed |
| Service + file-journal integration | 1 passed |
| JSON Schema 2020-12 compilation with AJV 8.20.0 | PASS |
| Positive AUTHORITY fixture | PASS |
| AUTHORITY fixture with forbidden parent event | REJECTED |
| `git diff --check` | PASS |

The AJV compilation used the already available local AJV 8.20.0 and ajv-formats 3.0.1 cache. No project dependency was installed for this one-off schema compilation.

## Recovery evidence

The test-only file journal writes append-only JSONL records with a SHA-256 hash chain, fsyncs the journal file and containing directory, and creates the journal file with mode `0600`. A child-process test appends and fsyncs a signed test decision, terminates the child with SIGKILL, then reopens the journal in the parent process and verifies exact recontact and chain integrity.

This is evidence of same-host process-crash recovery after fsync. It is **not** evidence of host/power-loss durability, independent replication, independent custody, multi-process atomicity, application-level encryption, or production key custody. The test journal is plaintext and test-only.

## Authority boundary

The six-stage validator distinguishes AUTHORITY, AUTHORIZATION, ADMISSION, ACTUATION, EFFECT and WITNESS. It checks exact parent lineage, request/scope continuity, decision-to-actuation binding, actuation-receipt-to-effect binding, effect-readback-to-witness binding, denial propagation, timestamp order and declared witness-domain separation.

It does not verify production signatures, ratify policy, establish trust-root custody, perform admission, dispatch operations, prove external effects, or cryptographically prove witness independence. The OSOS decision service remains `TEST_ONLY` and uses ephemeral test keys. No production service, Pi, Bubble app or DATASELF root was changed by this branch.

No GitHub Actions workflow was invoked and no pull request was opened for this branch.
