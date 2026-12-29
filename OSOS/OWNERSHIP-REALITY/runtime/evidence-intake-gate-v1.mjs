/**
 * OSOS evidence intake gate v1.
 * Structural/integrity checks only. It cannot determine legal authenticity,
 * identity, authority, independence, or appointment validity without external
 * evidence and independent verifier adapters.
 */
export const BLOCKED_STATES = new Set(["REJECTED","INCOMPLETE","CONFLICTED","SUPERSEDED","REVOKED"]);
export const ALLOWED_TRANSITIONS = Object.freeze({
  LOCATED:["INTAKED","INCOMPLETE","REJECTED"],
  INTAKED:["INTEGRITY_CHECKED","INCOMPLETE","REJECTED"],
  INTEGRITY_CHECKED:["AUTHENTICITY_REVIEW_PENDING","INCOMPLETE","CONFLICTED","REJECTED"],
  AUTHENTICITY_REVIEW_PENDING:["AUTHORITY_RECONCILIATION_PENDING","INCOMPLETE","CONFLICTED","REJECTED"],
  AUTHORITY_RECONCILIATION_PENDING:["INDEPENDENT_VERIFICATION_PENDING","INCOMPLETE","CONFLICTED","REJECTED"],
  INDEPENDENT_VERIFICATION_PENDING:["VERIFIED","INCOMPLETE","CONFLICTED","REJECTED"],
  VERIFIED:["SUPERSEDED","REVOKED"]
});
const fail=(code,details={})=>({ok:false,code,...details});
export function validateIntakeRecord(r) {
  if (!r || typeof r!=="object" || Array.isArray(r)) return fail("INTAKE_NOT_OBJECT");
  for (const k of ["record_type","record_id","evidence_class","source","artifact","chain_of_custody","review_state"])
    if (!(k in r)) return fail("REQUIRED_FIELD_MISSING",{field:k});
  if (r.record_type!=="OSOS_EVIDENCE_INTAKE") return fail("RECORD_TYPE_INVALID");
  if (typeof r.record_id!=="string" || r.record_id.length<8) return fail("RECORD_ID_INVALID");
  if (!/^[a-f0-9]{64}$/.test(r.artifact?.sha256||"")) return fail("ARTIFACT_DIGEST_INVALID");
  if (!Number.isSafeInteger(r.artifact?.byte_length) || r.artifact.byte_length<1) return fail("ARTIFACT_LENGTH_INVALID");
  if (r.artifact?.original_preserved!==true) return fail("ORIGINAL_NOT_PRESERVED");
  if (!r.artifact?.storage_ref) return fail("CONTROLLED_STORAGE_REFERENCE_REQUIRED");
  if (!r.source?.source_locator || !r.source?.acquired_by || !r.source?.acquired_at) return fail("SOURCE_PROVENANCE_INCOMPLETE");
  if (!Array.isArray(r.chain_of_custody)||r.chain_of_custody.length<1) return fail("CHAIN_OF_CUSTODY_REQUIRED");
  for (const [i,e] of r.chain_of_custody.entries()) {
    if (!e.event||!e.actor||!e.timestamp||!e.evidence_ref) return fail("CUSTODY_EVENT_INCOMPLETE",{index:i});
  }
  if (!Object.hasOwn(ALLOWED_TRANSITIONS,r.review_state) && r.review_state!=="VERIFIED" && !BLOCKED_STATES.has(r.review_state))
    return fail("REVIEW_STATE_INVALID");
  if (r.review_state==="VERIFIED") return fail("VERIFIED_STATE_REQUIRES_INDEPENDENT_GATE");
  return {ok:true,code:"INTAKE_STRUCTURALLY_VALID",eligible_next_state:r.review_state==="LOCATED"?"INTAKED":null};
}
export function authorizeTransition({record, nextState, checks={}}) {
  const structural=validateIntakeRecord({...record,review_state:record?.review_state==="VERIFIED"?"INDEPENDENT_VERIFICATION_PENDING":record?.review_state});
  if (!structural.ok) return structural;
  if (BLOCKED_STATES.has(record.review_state)) return fail("BLOCKED_RECORD_IMMUTABLE",{state:record.review_state});
  if (!(ALLOWED_TRANSITIONS[record.review_state]||[]).includes(nextState))
    return fail("TRANSITION_NOT_ALLOWED",{from:record.review_state,to:nextState});
  if (nextState==="INTEGRITY_CHECKED" && checks.independentDigestMatch!==true)
    return fail("INDEPENDENT_DIGEST_REPRODUCTION_REQUIRED");
  if (nextState==="AUTHENTICITY_REVIEW_PENDING" && checks.integrityReportRef==null)
    return fail("INTEGRITY_REPORT_REQUIRED");
  if (nextState==="AUTHORITY_RECONCILIATION_PENDING" && checks.authenticityReportRef==null)
    return fail("AUTHENTICITY_REPORT_REQUIRED");
  if (nextState==="INDEPENDENT_VERIFICATION_PENDING" && checks.authorityReconciliationRef==null)
    return fail("AUTHORITY_RECONCILIATION_REQUIRED");
  if (nextState==="VERIFIED") {
    const required=["independentVerifierReportRef","verifierIdentityVerified","verifierAuthorityVerified","verifierIndependenceVerified","sourceAuthenticityVerified","authorityBasisVerified"];
    const missing=required.filter(k=>checks[k]!==true && !String(checks[k]||"").trim());
    if (missing.length) return fail("INDEPENDENT_VERIFICATION_EVIDENCE_INCOMPLETE",{missing});
    if (checks.verifierIsAppointee===true) return fail("SELF_VERIFICATION_PROHIBITED");
    if (checks.verifierIsIssuer===true) return fail("ISSUER_VERIFICATION_PROHIBITED");
  }
  return {ok:true,code:"TRANSITION_ELIGIBLE",from:record.review_state,to:nextState,requiresExternalAttestation:nextState==="VERIFIED"};
}
