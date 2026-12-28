import crypto from 'node:crypto';

const fail = (code) => { const error = new Error(code); error.code = code; throw error; };
const isText = (value) => typeof value === 'string' && value.trim().length > 0;
const unique = (values) => new Set(values).size === values.length;

/**
 * Semantic verifier for OSOS_OWNER_AUTHORITY_RECORD v1.
 *
 * Cryptographic canonicalization, schema validation, source-evidence resolution,
 * and independent-report verification are injected deliberately. This module
 * never creates keys, trusts repository metadata, or promotes a record's state.
 */
export async function verifyOwnerAuthorityRecordV1(record, {
  validateSchema,
  canonicalizeJcs,
  resolveOwnerKey,
  verifySourceEvidence,
  verifyIndependentReport,
  now = () => Date.now()
} = {}) {
  if (typeof validateSchema !== 'function' ||
      typeof canonicalizeJcs !== 'function' ||
      typeof resolveOwnerKey !== 'function' ||
      typeof verifySourceEvidence !== 'function' ||
      typeof verifyIndependentReport !== 'function') {
    fail('OSOS_OWNER_VERIFIER_DEPENDENCIES_REQUIRED');
  }
  if (await validateSchema(record) !== true) fail('OSOS_OWNER_RECORD_SCHEMA_INVALID');
  if (!record || record.record_type !== 'OSOS_OWNER_AUTHORITY_RECORD' ||
      record.record_version !== '1.0.0' || record.state !== 'PROPOSED') {
    fail('OSOS_OWNER_RECORD_NOT_PROPOSED');
  }

  const owners = record.owners;
  const threshold = record.approval_threshold;
  const signatures = record.signatures;
  if (!Array.isArray(owners) || owners.length === 0 ||
      !Array.isArray(signatures) || signatures.length === 0 ||
      !Array.isArray(record.bootstrap_evidence?.evidence_refs) ||
      record.bootstrap_evidence.evidence_refs.length < 2 ||
      !unique(record.bootstrap_evidence.evidence_refs)) {
    fail('OSOS_OWNER_RECORD_EVIDENCE_OR_COLLECTION_INVALID');
  }

  const ownerById = new Map();
  for (const owner of owners) {
    if (!isText(owner?.principal_id) || ownerById.has(owner.principal_id)) {
      fail('OSOS_OWNER_ID_DUPLICATE_OR_INVALID');
    }
    ownerById.set(owner.principal_id, owner);
  }

  const eligible = threshold?.eligible_owner_ids;
  if (!Array.isArray(eligible) || eligible.length === 0 || !unique(eligible) ||
      eligible.some(id => !ownerById.has(id))) {
    fail('OSOS_OWNER_THRESHOLD_ELIGIBILITY_INVALID');
  }
  if (!Number.isInteger(threshold.required_approvals) ||
      threshold.required_approvals < 1 ||
      threshold.required_approvals > eligible.length) {
    fail('OSOS_OWNER_THRESHOLD_COUNT_INVALID');
  }
  if (threshold.mode === 'SINGLE_OWNER' &&
      (eligible.length !== 1 || threshold.required_approvals !== 1)) {
    fail('OSOS_OWNER_SINGLE_OWNER_THRESHOLD_INVALID');
  }
  if (threshold.mode === 'UNANIMOUS' &&
      threshold.required_approvals !== eligible.length) {
    fail('OSOS_OWNER_UNANIMOUS_THRESHOLD_INVALID');
  }
  if (!['SINGLE_OWNER', 'UNANIMOUS', 'FIXED_QUORUM'].includes(threshold.mode)) {
    fail('OSOS_OWNER_THRESHOLD_MODE_INVALID');
  }

  const verifierId = record.independent_verification?.verifier_principal_id;
  if (!isText(verifierId) || ownerById.has(verifierId)) {
    fail('OSOS_OWNER_VERIFIER_NOT_INDEPENDENT');
  }

  const payload = structuredClone(record);
  delete payload.signatures;
  delete payload.independent_verification;
  payload.state = 'PROPOSED';
  const canonical = await canonicalizeJcs(payload);
  const canonicalBytes = Buffer.isBuffer(canonical) ? canonical : Buffer.from(canonical);
  if (canonicalBytes.length === 0) fail('OSOS_OWNER_CANONICAL_PAYLOAD_EMPTY');
  const payloadSha256 = crypto.createHash('sha256').update(canonicalBytes).digest('hex');

  const signedPrincipals = new Set();
  const signedKeys = new Set();
  for (const signature of signatures) {
    const owner = ownerById.get(signature?.principal_id);
    if (!owner || !eligible.includes(signature.principal_id) ||
        !owner.decision_rights.includes('constitutional_authorship') &&
        !owner.decision_rights.includes('constitutional_amendment_approval') &&
        !owner.decision_rights.includes('audience_policy_ratification') &&
        !owner.decision_rights.includes('threshold_definition')) {
      fail('OSOS_OWNER_SIGNER_NOT_ELIGIBLE');
    }
    if (signedPrincipals.has(signature.principal_id) || signedKeys.has(signature.key_id)) {
      fail('OSOS_OWNER_SIGNATURE_DUPLICATE');
    }
    signedPrincipals.add(signature.principal_id);
    signedKeys.add(signature.key_id);
    if (signature.algorithm !== 'Ed25519' ||
        signature.signed_payload_sha256 !== payloadSha256 ||
        signature.key_id !== owner.authenticator?.key_id) {
      fail('OSOS_OWNER_SIGNATURE_BINDING_INVALID');
    }
    const signatureBytes = Buffer.from(signature.signature_base64, 'base64');
    if (signatureBytes.length !== 64 || signatureBytes.toString('base64') !== signature.signature_base64) {
      fail('OSOS_OWNER_SIGNATURE_ENCODING_INVALID');
    }
    const key = await resolveOwnerKey({
      principalId: owner.principal_id,
      keyId: owner.authenticator.key_id,
      fingerprintSha256: owner.authenticator.public_key_fingerprint_sha256,
      custodyRef: owner.authenticator.custody_ref
    });
    if (!key || key.active !== true ||
        key.principalId !== owner.principal_id ||
        key.keyId !== owner.authenticator.key_id ||
        key.fingerprintSha256 !== owner.authenticator.public_key_fingerprint_sha256 ||
        !key.publicKey ||
        !crypto.verify(null, canonicalBytes, key.publicKey, signatureBytes)) {
      fail('OSOS_OWNER_SIGNATURE_CRYPTO_INVALID');
    }
  }

  if (signedPrincipals.size !== threshold.required_approvals ||
      (threshold.mode === 'UNANIMOUS' && threshold.required_approvals !== eligible.length) ||
      (threshold.mode === 'SINGLE_OWNER' && (eligible.length !== 1 || threshold.required_approvals !== 1))) {
    fail('OSOS_OWNER_THRESHOLD_NOT_SATISFIED');
  }

  const evidence = await verifySourceEvidence({
    record,
    ownerIds: [...ownerById.keys()],
    eligibleOwnerIds: eligible,
    thresholdSourceRef: threshold.source_ref,
    bootstrapEvidenceRefs: record.bootstrap_evidence.evidence_refs
  });
  for (const field of [
    'completeOwnerSetVerified',
    'thresholdMatchesSource',
    'identityAndKeyBindingsVerified',
    'bootstrapEvidenceVerified',
    'keyCustodyCurrent',
    'revocationCurrent',
    'verifierIndependenceVerified'
  ]) {
    if (evidence?.[field] !== true) fail('OSOS_OWNER_SOURCE_EVIDENCE_UNVERIFIED:' + field);
  }

  const independent = await verifyIndependentReport({
    record,
    payloadSha256,
    verifierPrincipalId: verifierId,
    evidence
  });
  if (independent?.valid !== true ||
      independent.payloadSha256 !== payloadSha256 ||
      independent.verifierPrincipalId !== verifierId) {
    fail('OSOS_OWNER_INDEPENDENT_REPORT_INVALID');
  }

  const currentTime = now();
  if (!Number.isFinite(currentTime)) fail('OSOS_OWNER_VERIFIER_CLOCK_INVALID');
  return Object.freeze({
    valid: true,
    eligibleForVerifiedStateTransition: true,
    payloadSha256,
    signedPrincipalIds: [...signedPrincipals],
    requiredApprovals: threshold.required_approvals,
    verifierPrincipalId: verifierId,
    checkedAt: new Date(currentTime).toISOString(),
    stateMutationPerformed: false
  });
}
