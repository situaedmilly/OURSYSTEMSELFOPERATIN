import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { verifyOwnerAuthorityRecordV1 } from '../governance/owner-authority-record-verifier-v1.mjs';

const stableJson = (value) => value === null || typeof value !== 'object' ? JSON.stringify(value) : Array.isArray(value) ? '[' + value.map(stableJson).join(',') + ']' : '{' + Object.keys(value).sort().map(key => JSON.stringify(key) + ':' + stableJson(value[key])).join(',') + '}';
const canonicalizeJcs = (value) => Buffer.from(stableJson(value));
function fixture() {
  const pair = crypto.generateKeyPairSync('ed25519');
  const owner = {
    principal_id: 'founder-principal',
    identity_evidence_refs: ['identity-proof-a'],
    decision_rights: ['constitutional_authorship','constitutional_amendment_approval','audience_policy_ratification','threshold_definition'],
    authenticator: {
      key_id: 'founder-approval-key',
      algorithm: 'Ed25519',
      public_key_fingerprint_sha256: 'a'.repeat(64),
      identity_key_binding_ref: 'binding-proof',
      custody_ref: 'custody-proof'
    }
  };
  const record = {
    record_type: 'OSOS_OWNER_AUTHORITY_RECORD',
    record_version: '1.0.0',
    record_id: 'test-record',
    governed_subject: { subject_id: 'OSOS', constitution_id: 'OURSELF-OS-2051', constitution_sha256: 'b'.repeat(64), jurisdiction: 'OURSELF / OSOS' },
    constitutional_basis: { article_references: ['Article II.3','Article III.1'], authority_contract_ref: 'authority-contract', threshold_source_ref: 'threshold-source' },
    owners: [owner],
    approval_threshold: { mode: 'SINGLE_OWNER', eligible_owner_ids: ['founder-principal'], required_approvals: 1, source_ref: 'threshold-source' },
    key_management: { generation_ceremony_ref: 'generation', custody_and_access_ref: 'custody', rotation_ref: 'rotation', revocation_ref: 'revocation', compromise_response_ref: 'compromise', recovery_ref: 'recovery', separation_matrix_ref: 'separation' },
    bootstrap_evidence: { evidence_refs: ['ownership-source-a','ownership-source-b'], provenance_digest_sha256: 'c'.repeat(64), scope_and_conflict_statement_ref: 'scope-conflicts' },
    signatures: [],
    independent_verification: { verifier_principal_id: 'independent-verifier', authority_basis_ref: 'verifier-authority', identity_verification_ref: 'verifier-identity', verification_report_ref: 'verification-report', verified_at: '2026-12-28T00:00:00.000Z', signature_ref: 'report-signature' },
    state: 'PROPOSED'
  };
  const payload = structuredClone(record);
  delete payload.signatures;
  delete payload.independent_verification;
  const bytes = canonicalizeJcs(payload);
  const digest = crypto.createHash('sha256').update(bytes).digest('hex');
  record.signatures.push({
    principal_id: owner.principal_id,
    key_id: owner.authenticator.key_id,
    algorithm: 'Ed25519',
    signed_payload_sha256: digest,
    signature_base64: crypto.sign(null, bytes, pair.privateKey).toString('base64'),
    signed_at: '2026-12-28T00:00:00.000Z'
  });
  const deps = {
    validateSchema: async () => true,
    canonicalizeJcs,
    resolveOwnerKey: async () => ({ principalId: owner.principal_id, keyId: owner.authenticator.key_id, fingerprintSha256: owner.authenticator.public_key_fingerprint_sha256, active: true, publicKey: pair.publicKey }),
    verifySourceEvidence: async () => ({
      completeOwnerSetVerified: true, thresholdMatchesSource: true,
      identityAndKeyBindingsVerified: true, bootstrapEvidenceVerified: true,
      keyCustodyCurrent: true, revocationCurrent: true, verifierIndependenceVerified: true
    }),
    verifyIndependentReport: async ({payloadSha256,verifierPrincipalId}) => ({valid:true,payloadSha256,verifierPrincipalId}),
    now: () => Date.parse('2026-12-28T16:00:00.000Z')
  };
  return {record,deps};
}

test('verifies signer binding, source evidence, threshold and independent report without mutating state', async () => {
  const {record,deps}=fixture();
  const result=await verifyOwnerAuthorityRecordV1(record,deps);
  assert.equal(result.valid,true);
  assert.equal(result.eligibleForVerifiedStateTransition,true);
  assert.equal(result.stateMutationPerformed,false);
  assert.equal(record.state,'PROPOSED');
});

test('rejects an eligible owner list that does not match the actual owner set', async () => {
  const {record,deps}=fixture();
  record.approval_threshold.eligible_owner_ids=['unknown-owner'];
  await assert.rejects(()=>verifyOwnerAuthorityRecordV1(record,deps),/OSOS_OWNER_THRESHOLD_ELIGIBILITY_INVALID/);
});

test('rejects signer key substitution', async () => {
  const {record,deps}=fixture();
  record.signatures[0].key_id='other-key';
  await assert.rejects(()=>verifyOwnerAuthorityRecordV1(record,deps),/OSOS_OWNER_SIGNATURE_BINDING_INVALID/);
});

test('rejects an unverified owner set even when the signature is valid', async () => {
  const {record,deps}=fixture();
  deps.verifySourceEvidence=async()=>({completeOwnerSetVerified:false});
  await assert.rejects(()=>verifyOwnerAuthorityRecordV1(record,deps),/OSOS_OWNER_SOURCE_EVIDENCE_UNVERIFIED:completeOwnerSetVerified/);
});

test('rejects a verifier who is also an owner', async () => {
  const {record,deps}=fixture();
  record.independent_verification.verifier_principal_id='founder-principal';
  await assert.rejects(()=>verifyOwnerAuthorityRecordV1(record,deps),/OSOS_OWNER_VERIFIER_NOT_INDEPENDENT/);
});
