# Source Lead Qualification — Ownership and Independent Appointments

**Record:** `OSOS-SOURCE-LEAD-QUALIFICATION-2026-12-29-001`  
**Scope:** Locate and qualify executed governing ownership instruments and actual independent verifier/custodian appointments for OSOS.  
**Disposition:** `SOURCE_LOCATORS_NOT_YET_ESTABLISHED / NO_QUALIFYING_EXECUTED_INSTRUMENT_OR_OSOS_APPOINTMENT_ACQUIRED`  
**Authority:** `CLOSED_DEFAULT_DENY`

## Result

The local RAWMAC search and connected Dropbox/Dropbox Sign search surfaced historical governance and appointment-related artifacts. None of the inspected artifacts qualifies as the executed OSOS governing ownership instrument set or a current OSOS independent verifier/custodian appointment.

This is a bounded search result, not proof that the asserted external records do not exist. The search did not establish the external repository, legal provider, counterparty, or custodian holding the asserted executed records.

## Qualified source leads

| Lead | SHA-256 | Observed content | Qualification |
|---|---|---|---|
| Local `OURSELF_Declaration.md` (June 2026) | `16c4149d28563c2c136786e9206d92bbfa7b9ef577b2b9ce91a4a8f8cbea4e0e` | Names four human constituents; covenant says it begins on the day all four sign; signature line is typed names and date is blank. | `UNEXECUTED_DECLARATION / NOT_OWNERSHIP_INSTRUMENT` |
| Founder conditional custodian acceptance (2026-11-11) | `5c99f1c767bb6a76cf015bc1000dfe8fb9c3c10c3b5378e40ec017e11850350d` | Explicitly records authentication pending, no cryptographic signature, other constituent assent not received/verified, appointment not issued. | `CONDITIONAL_ACCEPTANCE_ONLY` |
| Custodian eligibility amendment v0.1 | `61a8ae767268156045d04cde64b9bcaad9f92d70de97e878cd4c973e6af4d9ff` | Founder-directed draft; constitutional ratification pending; not an appointment; requires unanimous authenticated assent from other eligible constituents. | `UNRATIFIED_DRAFT` |
| OURSELF authority-lineage v0.1 | `ba6c1e0e642f35ca771c57fcfa2e6e346426009098786a4d5cf07b3f5c28e4c1` | Declares four-person council and unanimous authenticated-signature rule; records typed names, no verified signatures, no delegation, no root key, no custodian, no reviewer. | `DESIGN_AND_NEGATIVE_STATUS_EVIDENCE` |
| PROBE-003 appointment preimage (2026-09-16) | `4fe1a4c642331a47cd4293352995587bb7e64635da0646ebad00a8cbba47fe0e` | Historical external-observer probe appointment candidate with narrow metadata-probe scope and 30-minute validity window. | `UNRELATED_SCOPE / EXPIRED` |
| PROBE-003 appointment signature artifact | `0e2953059881f4605fadf82cbf7b2d42421f4b199054f5cd8d65bfc8d86a3371` | Signature bytes exist. This intake did not re-verify the signature cryptographically. | `SIGNATURE_ARTIFACT_PRESENT / NOT_QUALIFIED` |
| PROBE-003 postimage | `a59e6ab035bf43bd22879802f7874b2dbdbd1148bfa795547900c5b274c87e2e` | Explicitly records `appointment: NOT_FORMED_SECURITY_GATE_FALSE`; observer slot admitted but appointment not formed; probe not executed. | `EXPLICITLY_NOT_AN_ISSUED_APPOINTMENT` |
| Control-domain-B formation statement | `654f3501f0d510b003f0fa93cd28879f8e787025343205fb95a0d9344f834796` | Historical separate control-domain formation with a signer fingerprint and bounded powers. | `CONTROL_DOMAIN_EVIDENCE / NOT_OSOS_VERIFIER_OR_CUSTODIAN_APPOINTMENT` |
| Control-domain-B postimage | `e28a14139abdd8ae401779244b5d5f562c826fa2105f7994009045d3c6676765` | Records formation signature verified and control separation realized, but observer not admitted and probe not executed. | `HISTORICAL_CONTROL_SEPARATION_ONLY` |
| Operating Agreement Outline PDF (2025-12-01) | `342ec9fde130ffd05dd453236d345af994cae7d74a9a16951da7072e2bea3869` | Outline for Master Community Holding LLC; proposes member names, percentages, voting and signatures as fields to be completed. It is not an executed agreement. | `OUTLINE_ONLY / NOT_EXECUTED` |

## Search actions performed

- Searched local RAWMAC Desktop, Documents, Downloads, OURSELF project directories, and Spotlight-indexed content for operating agreements, ownership instruments, member/shareholder agreements, founder/custodian/verifier appointments, acceptance records, and related terms.
- Inspected the local OURSELF Declaration, authority-lineage design, conditional custodian acceptance, eligibility amendment, historical PROBE-003 appointment package, and control-domain formation/postimage.
- Searched connected Dropbox for operating agreements, ownership instruments, founder appointments, custodian appointments, verifier appointments, shareholder/member agreements, and the OURSELF founding covenant. No matching executed instrument or appointment file was returned.
- Listed the connected Dropbox OURSELF folder; returned contents were software packages, archives, and SELFPI preservation artifacts, not the asserted executed governance records.
- Queried connected Dropbox Sign signature requests; the returned list was empty.

## Disposition and next admissible transition

1. Do not promote the four-constituent declaration or founder-custodian conditional acceptance into a verified OSOS ownership record.
2. Do not reuse the expired PROBE-003 appointment or historical control-domain-B signer as an OSOS verifier/custodian appointment.
3. Keep all originals at their source locations. This repository stores only this redacted lead register and digests; no private keys or sensitive identity documents are copied here.
4. The next transition requires the source locator for the executed ownership instruments and the actual independent verifier/custodian appointment plus acceptance records. On receipt, preserve originals, compute digests independently, build chain of custody, reconcile effective amendments/threshold, and obtain independent verification.
5. OSOS owner set, approval threshold, current independent appointments, production trust, and DATASELF ratification remain unverified. Production admission remains `DENY`.

**Integrity note:** SHA-256 digests establish byte identity for the local files as observed during this acquisition pass. They do not establish legal execution, identity, authority, appointment, or authenticity.
