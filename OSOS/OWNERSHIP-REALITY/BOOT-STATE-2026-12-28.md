# OSOS Ownership & Independent Appointment Reality — Boot State

**Reality ID:** OSOS-OWNERSHIP-APPOINTMENT-REALITY-001  
**Version:** 1.0.0  
**Boot mode:** EVIDENCE_ACQUISITION_AND_VERIFICATION  
**Authority state:** CLOSED_DEFAULT_DENY  
**As of:** 2026-12-28

## Purpose

Establish a controlled, auditable path for acquiring and verifying the executed instruments and independent appointment records required by the OSOS owner-authority protocol.

This boot record establishes the operational reality and its contracts. It does not assert that any external instrument, appointment, identity proof, signature, or custody event exists or has been verified.

## Required evidence objects

1. **Governing ownership instrument set** — complete executed instruments and amendments, parties, effective dates, supersession/revocation chain, complete owner set, decision rights, approval threshold, and evidence of execution/authenticity.
2. **Owner identity/authenticator binding** — OSOS-specific Ed25519 public key, fingerprint, identity proof reference, proofing authority, key-generation and custody statement, validity, rotation, revocation, recovery, and independent binding attestation. Private keys must never enter this repository or any intake service.
3. **Independent verifier appointment** — named legal person or entity, verified identity, appointing authority and instrument, scope, independence/conflict declaration, term, revocation, and signed acceptance.
4. **Independent custodian appointment** — named legal person or entity, verified identity, custody scope, appointing authority, custody controls, separation from issuer/verifier where required, term, revocation, and signed acceptance.
5. **Production trust evidence** — independently pinned registry trust root, decision/status signing-key records, revocation custody and checkpoint, durable journal custody/continuity evidence.
6. **Downstream ceremony** — threshold-satisfying DATASELF approvals, independent verification report, actual OSOS decision record, and signed status record.

## State machine

`DECLARED → LOCATED → INTAKED → INTEGRITY_CHECKED → AUTHENTICITY_REVIEWED → AUTHORITY_RECONCILED → INDEPENDENTLY_VERIFIED`

Separate terminal or blocking states: `REJECTED`, `SUPERSEDED`, `REVOKED`, `INCOMPLETE`, `CONFLICTED`.

No state transition may be inferred from file presence, a filename, a hash alone, a Git commit, a self-assertion, or an assistant-generated template.

## Controls

- Preserve originals byte-for-byte; derive SHA-256 at intake.
- Record source, acquisition method, acquisition time, custodian, and chain of custody.
- Keep originals in access-controlled evidence storage; repository holds schemas, redacted metadata, hashes, and references only.
- Do not put government ID images, private keys, passwords, or unredacted sensitive personal data in Git.
- A digest proves byte identity relative to the hashed bytes, not legal execution or authenticity.
- GitHub commits are engineering provenance, not legal signatures or independent custody.
- Independent verifier must not verify its own appointment or its own authority basis.
- Owner threshold is read only from a verified, effective governing instrument set; no default threshold.
- Any ambiguity, missing amendment, conflicting instrument, invalid signature, missing acceptance, or broken custody chain fails closed.

## Boot result

**BOOTED:** The evidence model, intake contract, record templates, and gate criteria are defined in this candidate branch.  
**NOT ESTABLISHED:** Executed ownership instrument set, complete owner set, decision rights, threshold, identity-to-key binding, actual appointments, acceptance receipts, production trust roots, or OSOS admission.

## Next external matter

Obtain the original executed ownership instrument set and actual verifier/custodian appointment and acceptance records from their source custodians. Intake must reference the originals; do not substitute generated forms for executed evidence.
