# DATASELF OSOS admission — execution state

**Snapshot:** 2026-12-28  
**Branch:** `founder/osos-dataself-admission-v1`  
**State:** ENGINEERING CANDIDATE ADVANCED · CONSTITUTIONAL OWNER BINDING UNVERIFIED · PRODUCTION CLOSED

## 1. Predecessor recovery

The canonical predecessor source identified by the local OSOS doctrine root README has been recovered:

- Instrument: `OURSELF-OS-2051`
- Source: `/Users/millysituated/Desktop/OURSELF-ECOSYSTEM/OURSELF-OS/CONSTITUTION/OURSELF-OS-2051.md`
- SHA-256: `5c665056dfa46a9e39ea9566f5aecf1bb32b991346a556adeadec93ad2c9e457`
- Constitution file commit: `05c9c7c0a832a06cf9d81bdb0624e922712b1338`
- Source repo HEAD at observation: `cd02e3adbf00683024241977677746687e375967`
- No remote or tags were configured in the local doctrine root.

Controlling requirements: Article II.3 and Article III require documented ownership, a complete owner set, explicit decision rights, authenticator binding, and key-management procedures. Article VII requires exact amendment text, rationale, affected-contract and implementation inventory, compatibility impact, approving owners, and verification evidence.

The source file was not modified.

## 2. Founder declaration and successor draft

- FOUNDERSELF declaration remains a first-party declaration of claimed founder/owner identity and rights. It is not cryptographic authentication or proof of the owner set.
- Successor draft v0.2 binds the recovered predecessor digest and explicitly defers to the verified owner set and threshold. It is not signed or effective.
- No sole-owner threshold is assumed.
- The v0.1 successor draft is retained as historical draft lineage; v0.2 is the current working draft.

## 3. Owner-authority record artifacts

- `CONSTITUTION/OSOS-OWNER-AUTHORITY-RECORD-v1.schema.json`
- `CONSTITUTION/OSOS-OWNER-AUTHORITY-RECORD-PROTOCOL-v1.md`

The schema and protocol require owner identity evidence, exact decision rights, identity-to-key binding, a cited threshold source, key custody/rotation/revocation/recovery, signatures, and independent verification. The verifier must enforce cross-field owner/signature/threshold consistency.

A founder-declaration owner-authority record has been established and committed as a first-party declaration artifact. No owner-authority record has reached VERIFIED state; the complete owner set, effective decision rights, threshold, owner-specific key bindings, and independent custody remain unverified.

## 4. DATASELF ratification artifacts

Current ceremony:
- `OSOS/ADMISSION/DATASELF/governance/ratification-envelope-v2.schema.json`
- `OSOS/ADMISSION/DATASELF/governance/DATASELF-OSOS-RATIFICATION-EXECUTION-PROTOCOL-v2.md`

Version 2 binds:
- exact DATASELF instrument and policy bytes;
- effective OSOS constitution and adoption record;
- verified OSOS owner-authority record and threshold;
- ratifier identity, decision right, authenticator, and signature;
- independent verification report and custody evidence.

The v1 envelope schema and v1 protocol are retained but marked historical/superseded for new ceremonies. The DATASELF audience instrument now references v2.

## 5. Six-workstream gate matrix

| Workstream | Engineering state | Institutional / production state |
|---|---|---|
| 1. Ratify DATASELF audience and policy | Audience, policy, v2 envelope and ceremony protocol prepared | NOT RATIFIED; owner record and signatures absent |
| 2. Authoritative OSOS decision service and authenticated transport | Dedicated service core and optional mTLS adapter implemented in candidate repo | NOT DEPLOYED as production OSOS service; no live endpoint |
| 3. Independent decision/status signing keys | Separate signer interfaces implemented | No production decision/status keys or independent custodian ceremony |
| 4. Trust roots and revocation custody | SPKI pinning and monotonic checkpoint interfaces implemented in DATASELF writer | No production trust-root pins or independently operated revocation checkpoint |
| 5. Independent administrator and witness-key custody | Appointment/role schemas and separation requirements prepared | No verified appointments, acceptance receipts, or independent custody evidence |
| 6. Real OSOS decisions and current status | Local ephemeral integration fixtures exist | No live OSOS decision or current-status record verified |

## 6. Historical engineering qualification

Previously recorded qualification, before the v2 governance-artifact changes:

- DATASELF writer/verifier/resolver: 103 tests × 5 runs × 2 hosts = 1,030 passing executions.
- OSOS DATASELF service package: 53 tests on Mac and 53 on SELFPI = 106 passing executions.
- Combined historical total: 1,136 passing executions, zero failures, zero skips.
- These results qualify the tested candidate code and synthetic fixtures only. They do not prove owner authority, production key custody, production deployment, live OSOS decisions, or admission.

The v2 JSON Schema file was parsed as JSON and fetched back from the repository. A full JSON Schema validator run for v2 has not yet been completed.

## 7. Current hard boundary

- Constitutional owner set: UNVERIFIED.
- Decision rights / threshold: UNVERIFIED.
- Founder authenticator binding: UNVERIFIED.
- Independent custodian: NOT IDENTIFIED in the existing bounded custody record.
- Production OSOS endpoint: NOT DEPLOYED.
- Real OSOS decision/status: NOT VERIFIED.
- DATASELF formal ratification: NOT ESTABLISHED.
- DATASELF production admission: **CLOSED / DEFAULT DENY**.

## 8. Next executable sequence

1. Obtain and independently verify the OSOS ownership instrument(s) that establish the complete owner set and decision rights.
2. Bind each eligible owner to an independently controlled authenticator and document key custody.
3. Verify the approval threshold from its source instrument; do not infer one.
4. Finalize and sign the successor amendment under Article VII, if the owner record and threshold require it.
5. Complete independent trust-root, decision/status-key, administrator, and witness custody.
6. Deploy the authoritative OSOS service in its separately controlled domain.
7. Issue a real DATASELF-specific decision and current-status record; verify it from the writer boundary.

No repository mutation, test pass, founder declaration, or local service health result changes the constitutional or production state by itself.


## 9. New semantic-verifier implementation increment

Added on this branch:

- `OSOS/ADMISSION/DATASELF/governance/owner-authority-record-verifier-v1.mjs`
- `OSOS/ADMISSION/DATASELF/test/owner-authority-record-verifier-v1.test.mjs`
- `OSOS/ADMISSION/DATASELF/governance/owner-authority-record-verifier-v1.md`

The verifier enforces owner-ID uniqueness, eligible-owner membership, threshold mode/count semantics, signer eligibility, duplicate signer/key rejection, owner-to-key ID/fingerprint binding, common canonical-payload digest, cryptographic signature verification through resolved public keys, verifier separation, positive source-evidence predicates, and independent-report binding. It returns an eligibility result only; it does not mutate the record state or issue an OSOS decision.

The verifier deliberately injects the Draft 2020-12 schema validator, RFC 8785 canonicalizer, owner-key resolver, source-evidence verifier, and independent-report verifier. This keeps trust and evidence resolution outside the repository code and avoids pretending a test helper is a production JCS implementation.

The new test file is covered by the existing `npm test` glob. Files were fetched back from the target branch; both owner-record and ratification-envelope schema files parse as JSON. **The Node test suite has not been executed in this increment**, and no runtime test pass is claimed. This verifier is an engineering candidate only; it does not change the owner-authority or DATASELF admission state.


## 10. Owner evidence intake and threshold-aware ratification v3

### Owner record intake

Added `CONSTITUTION/OSOS-OWNER-AUTHORITY-RECORD-INTAKE-2026-12-28.md`. The bounded repository/Library search surfaced the recovered predecessor constitution, FOUNDERSELF first-party declaration, candidate governance artifacts, and historical OURSELFD/AETHERNET signer-recovery material. It did not surface an executed OSOS ownership instrument, complete owner register, signed decision-rights schedule, threshold source, or independent OSOS identity-to-key custody report sufficient to establish the owner record.

The intake explicitly classifies FOUNDERSELF as a declared claim whose identity/ownership/rights remain unverified. Historical OURSELFD authority material is a separate authority domain and is excluded from OSOS owner authenticator binding. No sole-owner threshold is inferred. No VERIFIED owner record is issued.

### DATASELF ratification v3

Added:
- `governance/ratification-envelope-v3.schema.json`
- `governance/DATASELF-OSOS-RATIFICATION-EXECUTION-PROTOCOL-v3.md`
- `governance/dataself-ratification-envelope-verifier-v3.mjs`
- `governance/dataself-ratification-envelope-verifier-v3.md`
- `test/dataself-ratification-envelope-verifier-v3.test.mjs`

V3 replaces the v2 single-signature envelope with a threshold-aware approval array. It requires every submitted approval to bind an eligible owner, exact DATASELF ratification right, identity and authority evidence, owner-bound key ID/fingerprint, and Ed25519 signature over one shared JCS payload. It enforces SINGLE_OWNER, UNANIMOUS, and FIXED_QUORUM against the verified owner record and requires independent custody/trust/revocation and report checks. V2 is marked deprecated/superseded; README points to v3.

The v3 verifier is an injected-adapter candidate and performs no state mutation or OSOS decision. The schema file was created from the v2 schema with the single-signature field replaced by approvals; JSON parse validation and full Draft 2020-12 validation are still pending. The Node test suite has not been executed. No runtime test pass is claimed.

### Current establishment result

- Complete eligible owner set: UNKNOWN / NOT ESTABLISHED.
- FOUNDERSELF: first-party declaration only; not independently authenticated as owner.
- Owner decision rights: NOT ESTABLISHED.
- OSOS owner-specific authenticators and custody: NOT ESTABLISHED.
- Governing approval threshold: UNKNOWN; no quorum inferred.
- Constitutional successor: DRAFT / NOT SIGNED / NOT EFFECTIVE.
- DATASELF ratification: NOT RATIFIED.
- Production authority chain: NOT DEPLOYED / NOT VERIFIED.
- DATASELF production admission: **CLOSED / DEFAULT DENY**.


## 11. Founder declaration establishment and enforcement increment

The FOUNDERSELF declaration is now recorded as an established first-party owner-authority declaration, separately from the formal Article II.3 / Article III verified owner record:

- CONSTITUTION/OSOS-OWNER-AUTHORITY-RECORD-FOUNDER-DECLARATION-2026-12-28.md
- CONSTITUTION/OSOS-FOUNDER-OWNER-AUTHORITY-DECLARATION-2026-12-28.json
- CONSTITUTION/OSOS-FOUNDER-OWNER-AUTHORITY-DECLARATION-v1.schema.json

Declaration state: ESTABLISHED_BY_FOUNDER_DECLARATION. Identity, complete owner set, constitutional decision rights, threshold, identity-to-key binding, and independent custody remain explicitly unverified/not established. This declaration does not change the predecessor constitution or create a production admission.

### Verifier corrections and runtime enforcement

- DATASELF v3 verifier now requires the verifyOwnerApprovalAuthority adapter at the dependency boundary; absence fails with a named dependency error.
- DATASELF v3 verifier now requires an independently verified report digest and returns the owner-record and independent-report digests in its eligibility result.
- Formal owner-authority schema strict-compilation defect in its SINGLE_OWNER conditional was corrected (explicit object/array/integer types); owner-authority verifier rejects malformed/noncanonical Ed25519 signature encodings and requires exact approval cardinality for all threshold modes, including FIXED_QUORUM.
- DATASELF decision service now issues ADMITTED only when the authority registry supplies a RATIFIED record, VERIFIED owner-record state, exact DATASELF audience/policy version, and a valid independent verification result containing owner-record, payload, and report digests plus a threshold-consistent unique approval set.
- The service additionally requires a separate authority-proof verifier to verify the registry record signature against independently pinned trust roots, check key custody/revocation and verifier separation, and bind the exact authority payload digest. Missing or malformed proof produces DENIED.
- Service tests now prove that an otherwise active registry authority is denied when ratification/owner verification evidence is absent or malformed.

### Executed qualification on OURSELFMAC

Environment: Node v22.23.0, macOS ARM64; temporary clone of branch founder/osos-dataself-admission-v1.

- Full repository test command after authority-proof signature enforcement: 71 passed, 0 failed, 0 skipped.
- Strict Draft 2020-12 compilation with date-time format assertions: founder-declaration schema valid; formal owner-authority record schema valid; DATASELF ratification v3 schema valid. The machine-readable founder declaration validates against its schema.
- Ajv format assertions were loaded for schema compilation.
- These are candidate-code and fixture qualifications only. Test keys are ephemeral synthetic fixtures. No real owner key, independent custodian, external identity proof, production trust root, production service, or live OSOS decision was created or verified.

### Current authority state

- FOUNDERSELF declaration: ESTABLISHED.
- Formal owner record: NOT VERIFIED.
- Complete owner set and threshold: NOT ESTABLISHED.
- DATASELF v3 ratification: NOT RATIFIED.
- Production authority/admission: CLOSED / DEFAULT DENY.
