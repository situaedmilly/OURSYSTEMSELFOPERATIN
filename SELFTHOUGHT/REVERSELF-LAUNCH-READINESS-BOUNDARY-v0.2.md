# REVERSELF launch-readiness boundary v0.2

**Constitutional placement:** OSOS remains the constitutional authority. DATASELF defines canonical objects and transition contracts. OURPROCESSORSELF validates and evaluates evidence. No processor result can amend OSOS or create authority.

## Versioned contract alignment

- DATASELF continuity profile v1 is preserved as historical contract.
- DATASELF continuity profile v2 introduces operation-scoped restoration authority and target-instance/preimage/nonce bindings.
- Profile v2 remains subordinate to canonical DATASELF envelope v1 and transition-event v1.
- The DATASELF transition-v1 errata clarifies phase-scoped authority/admission references and the canonicalization rules without silently accepting the incompatible governance-branch schema under the same v1 identifier.

## Gate 8.3 — schema and processor correction integrated

The original DATASELF and OURPROCESSORSELF continuity source branches now include their Gate 8.3 corrective commits as fast-forward descendants; their respective main branches remain unchanged.

- DATASELF correction: commit 3309c70ebfa38b50e4098767ba9d4ffe32050fa5. It bounds schema integers to JavaScript's safe-integer range, corrects operation-specific CREATE versus non-CREATE preimage semantics, binds the expected object sequence, and adds the DISK_BACKING_FILE manifest role.
- OURPROCESSORSELF correction: commit 0f21db4b52dce10234ce16665e2b24d43cb6b442. It pins the corrected DATASELF schemas by blob identity; enforces operation, nonce, preimage, sequence, target, capability, and phase-scoped authority/admission bindings; validates manifest dependency identity and acyclic structure; and adds canonical DATASELF envelope/payload/journal reconciliation plus independent signed-authority/revocation resolution and durable one-use nonce reservation.
- Local isolated execution on OURSELFMAC.local at the exact processor correction head: npm ci completed with zero reported vulnerabilities; npm test passed 118/118; git diff --check passed; the temporary validation worktree was clean afterward.
- GitHub combined status and pull-request workflow-run lookups returned no status records or workflow runs for the correction head. The local test result is not represented as hosted CI.

These changes close the identified structural and processor semantic gaps within the versioned software contract. They do not prove external OSOS trust-root availability, live canonical DATASELF storage admission, original VM payload existence or integrity, independent custody, or witnessed recovery.

## Launch-state distinctions

The following are separate states and MUST NOT be promoted into one another:

1. Structural profile validity.
2. Canonical envelope and transition-event resolution.
3. Exact payload-byte integrity.
4. Complete anchored transition-journal verification.
5. Scoped authority and admission for a named operation and target.
6. Independent storage custody and replication.
7. Runtime, disk-chain, firmware, and dependency compatibility.
8. Restoration to an isolated target.
9. Independent observation and recontact.
10. Independent witnessing.

A PASS at one gate is not a PASS at a later gate. A declaration, receipt, schema-valid profile, hash, or processor verdict does not independently establish truth, authority, effect, or recovery.

## Operational prohibitions

- Original sources remain immutable during discovery and acquisition.
- No broker or trading actuation is included in recovery admission.
- No VM restoration or boot is inferred from software tests.
- No automatic promotion from RESTORE_READY or RECOVERED profile strings is permitted.
- Restoration requires its own scoped authority and admission; actual recovery requires independent observation, recontact, and witness evidence.

**Current implementation claim:** processor structural and journal enforcement is testable in isolation. Production payload custody, independent admission, and witnessed recovery remain separate evidence gates.
