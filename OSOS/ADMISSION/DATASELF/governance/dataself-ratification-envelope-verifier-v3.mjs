import crypto from 'node:crypto';

const fail = (code) => { const error = new Error(code); error.code = code; throw error; };
const isText = value => typeof value === 'string' && value.trim().length > 0;
const unique = values => new Set(values).size === values.length;
const isDigest = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const sha256 = bytes => crypto.createHash('sha256').update(bytes).digest('hex');

export async function verifyDataSelfRatificationEnvelopeV3(envelope, {
  validateSchema,
  canonicalizeJcs,
  resolveDataSelfArtifacts,
  resolveConstitutionChain,
  resolveVerifiedOwnerRecord,
  resolveOwnerKey,
  verifyOwnerApprovalAuthority,
  verifyAppointmentsAndTrust,
  verifyIndependentReport,
  now = () => Date.now()
} = {}) {
  for (const [name, fn] of Object.entries({
    validateSchema, canonicalizeJcs, resolveDataSelfArtifacts,
    resolveConstitutionChain, resolveVerifiedOwnerRecord, resolveOwnerKey,
    verifyOwnerApprovalAuthority, verifyAppointmentsAndTrust, verifyIndependentReport
  })) if (typeof fn !== 'function') fail('OSOS_DATASELF_RATIFICATION_DEPENDENCY_REQUIRED:' + name);

  if (await validateSchema(envelope) !== true) fail('OSOS_DATASELF_RATIFICATION_SCHEMA_INVALID');
  if (envelope?.record_type !== 'OSOS_DATASELF_AUDIENCE_RATIFICATION' ||
      envelope.record_version !== '3.0.0' ||
      envelope.audience !== 'ourself.dataself.canonical-writer') {
    fail('OSOS_DATASELF_RATIFICATION_IDENTITY_INVALID');
  }

  const artifacts = await resolveDataSelfArtifacts({
    instrumentId: envelope.instrument_id,
    policyId: envelope.policy_id,
    policyVersion: envelope.policy_version
  });
  if (!artifacts?.instrumentBytes || !artifacts?.policyBytes ||
      sha256(artifacts.instrumentBytes) !== envelope.instrument_sha256 ||
      sha256(artifacts.policyBytes) !== envelope.policy_sha256) {
    fail('OSOS_DATASELF_RATIFICATION_ARTIFACT_DIGEST_MISMATCH');
  }

  const constitution = await resolveConstitutionChain(envelope.constitutional_authority);
  if (constitution?.effective !== true ||
      constitution.constitutionSha256 !== envelope.constitutional_authority.sha256 ||
      constitution.adoptionRecordSha256 !== envelope.constitutional_authority.adoption_record_sha256 ||
      constitution.instrumentId !== envelope.constitutional_authority.instrument_id) {
    fail('OSOS_DATASELF_CONSTITUTION_CHAIN_UNVERIFIED');
  }

  const ownerResult = await resolveVerifiedOwnerRecord(envelope.owner_authority_record);
  const ownerRecord = ownerResult?.record;
  if (ownerResult?.verified !== true || !ownerRecord ||
      envelope.owner_authority_record.state !== 'VERIFIED' || ownerRecord.state !== 'VERIFIED' ||
      ownerResult.recordSha256 !== envelope.owner_authority_record.sha256 ||
      ownerRecord.record_id !== envelope.owner_authority_record.record_id) {
    fail('OSOS_DATASELF_OWNER_RECORD_NOT_VERIFIED');
  }
  const threshold = ownerRecord.approval_threshold;
  const owners = ownerRecord.owners;
  if (!Array.isArray(owners) || !Array.isArray(threshold?.eligible_owner_ids) ||
      !unique(threshold.eligible_owner_ids) ||
      threshold.eligible_owner_ids.length !== envelope.owner_authority_record.eligible_owner_ids.length ||
      threshold.eligible_owner_ids.some((id, i) => id !== envelope.owner_authority_record.eligible_owner_ids[i]) ||
      threshold.required_approvals !== envelope.owner_authority_record.required_approvals ||
      threshold.source_ref !== envelope.owner_authority_record.threshold_source_ref) {
    fail('OSOS_DATASELF_THRESHOLD_SOURCE_MISMATCH');
  }
  const ownerById = new Map(owners.map(owner => [owner.principal_id, owner]));
  const eligible = threshold.eligible_owner_ids;
  const approvals = envelope.approvals;
  if (!Array.isArray(approvals) || approvals.length === 0 ||
      !unique(approvals.map(a => a.principal_id)) ||
      !unique(approvals.map(a => a.key_id))) {
    fail('OSOS_DATASELF_APPROVAL_DUPLICATE_OR_EMPTY');
  }
  if (approvals.some(a => !eligible.includes(a.principal_id))) {
    fail('OSOS_DATASELF_APPROVER_NOT_ELIGIBLE');
  }
  if (threshold.mode === 'SINGLE_OWNER' &&
      (eligible.length !== 1 || threshold.required_approvals !== 1 || approvals.length !== 1)) {
    fail('OSOS_DATASELF_SINGLE_OWNER_THRESHOLD_NOT_MET');
  }
  if (threshold.mode === 'UNANIMOUS' &&
      (threshold.required_approvals !== eligible.length || approvals.length !== eligible.length ||
       eligible.some(id => !approvals.some(a => a.principal_id === id)))) {
    fail('OSOS_DATASELF_UNANIMOUS_THRESHOLD_NOT_MET');
  }
  if (threshold.mode === 'FIXED_QUORUM' &&
      (threshold.required_approvals < 1 || threshold.required_approvals > eligible.length ||
       approvals.length !== threshold.required_approvals)) {
    fail('OSOS_DATASELF_FIXED_QUORUM_NOT_MET');
  }
  if (!['SINGLE_OWNER','UNANIMOUS','FIXED_QUORUM'].includes(threshold.mode)) {
    fail('OSOS_DATASELF_THRESHOLD_MODE_INVALID');
  }

  const primary = approvals.find(a => a.principal_id === envelope.ratifier.principal_id);
  if (!primary ||
      primary.key_id !== envelope.ratifier.key_id ||
      primary.key_fingerprint !== envelope.ratifier.key_fingerprint ||
      primary.identity_verification_ref !== envelope.ratifier.identity_verification_ref ||
      primary.authority_verification_ref !== envelope.ratifier.authority_verification_ref) {
    fail('OSOS_DATASELF_PRIMARY_RATIFIER_NOT_IN_APPROVAL_SET');
  }

  const payload = structuredClone(envelope);
  delete payload.approvals;
  delete payload.independent_verification;
  const canonical = await canonicalizeJcs(payload);
  const bytes = Buffer.isBuffer(canonical) ? canonical : Buffer.from(canonical);
  if (bytes.length === 0) fail('OSOS_DATASELF_RATIFICATION_CANONICAL_PAYLOAD_EMPTY');
  const payloadSha256 = sha256(bytes);

  for (const approval of approvals) {
    const owner = ownerById.get(approval.principal_id);
    if (!owner ||
        !owner.decision_rights?.includes('audience_policy_ratification') ||
        owner.authenticator?.key_id !== approval.key_id ||
        owner.authenticator?.public_key_fingerprint_sha256 !== approval.key_fingerprint) {
      fail('OSOS_DATASELF_APPROVAL_RIGHT_OR_KEY_BINDING_INVALID');
    }
    if (!owner.identity_evidence_refs?.includes(approval.identity_verification_ref)) {
      fail('OSOS_DATASELF_APPROVAL_IDENTITY_REFERENCE_INVALID');
    }
    const authorityEvidence = await verifyOwnerApprovalAuthority({
      owner, approval, ownerRecord, audience: envelope.audience,
      policyId: envelope.policy_id, policyVersion: envelope.policy_version
    });
    if (authorityEvidence?.valid !== true || authorityEvidence.principalId !== owner.principal_id) {
      fail('OSOS_DATASELF_APPROVAL_AUTHORITY_EVIDENCE_INVALID');
    }
    const key = await resolveOwnerKey({
      principalId: owner.principal_id,
      keyId: approval.key_id,
      fingerprintSha256: approval.key_fingerprint,
      custodyRef: owner.authenticator.custody_ref
    });
    const signature = Buffer.from(approval.value, 'base64');
    if (!key || key.active !== true ||
        key.principalId !== owner.principal_id ||
        key.keyId !== approval.key_id ||
        key.fingerprintSha256 !== approval.key_fingerprint ||
        !key.publicKey || signature.length !== 64 ||
        signature.toString('base64') !== approval.value ||
        !crypto.verify(null, bytes, key.publicKey, signature)) {
      fail('OSOS_DATASELF_APPROVAL_SIGNATURE_INVALID');
    }
  }

  const custody = await verifyAppointmentsAndTrust({
    envelope,
    ownerRecord,
    constitution,
    approvals,
    payloadSha256
  });
  for (const predicate of [
    'administratorAppointmentsVerified',
    'witnessAppointmentsVerified',
    'decisionAndStatusKeyCustodyVerified',
    'trustRootsIndependentlyPinned',
    'revocationCurrent',
    'journalCustodyVerified'
  ]) if (custody?.[predicate] !== true) fail('OSOS_DATASELF_CUSTODY_UNVERIFIED:' + predicate);

  const independent = await verifyIndependentReport({
    envelope,
    payloadSha256,
    approvals,
    custody
  });
  if (independent?.valid !== true ||
      !isDigest(independent.reportSha256) ||
      independent.payloadSha256 !== payloadSha256 ||
      independent.verifierPrincipalId !== envelope.independent_verification.verifier_principal_id ||
      approvals.some(a => a.principal_id === independent.verifierPrincipalId)) {
    fail('OSOS_DATASELF_INDEPENDENT_REPORT_INVALID');
  }

  const time = now();
  if (!Number.isFinite(time)) fail('OSOS_DATASELF_VERIFIER_CLOCK_INVALID');
  return Object.freeze({
    valid: true,
    ratificationEligibleForOSOSDecision: true,
    payloadSha256,
    ownerRecordSha256: ownerResult.recordSha256,
    independentReportSha256: independent.reportSha256,
    approvalPrincipalIds: approvals.map(a => a.principal_id),
    thresholdMode: threshold.mode,
    eligibleOwnerIds: [...eligible],
    thresholdSourceRef: threshold.source_ref,
    requiredApprovals: threshold.required_approvals,
    verifierPrincipalId: independent.verifierPrincipalId,
    checkedAt: new Date(time).toISOString(),
    stateMutationPerformed: false,
    ososDecisionIssued: false
  });
}
