import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { verifyDataSelfRatificationEnvelopeV3 } from '../governance/dataself-ratification-envelope-verifier-v3.mjs';

const stable = value => value === null || typeof value !== 'object' ? JSON.stringify(value) :
  Array.isArray(value) ? '[' + value.map(stable).join(',') + ']' :
  '{' + Object.keys(value).sort().map(k => JSON.stringify(k) + ':' + stable(value[k])).join(',') + '}';
const canonicalizeJcs = value => Buffer.from(stable(value));

function fixture(mode='UNANIMOUS') {
  const pairs = ['owner-a','owner-b'].map(() => crypto.generateKeyPairSync('ed25519'));
  const owners = ['owner-a','owner-b'].map((id,i)=>({
    principal_id:id,identity_evidence_refs:['identity-'+id],decision_rights:['audience_policy_ratification'],
    authenticator:{key_id:'key-'+id,public_key_fingerprint_sha256:(i?'b':'a').repeat(64),custody_ref:'custody-'+id}
  }));
  const eligible = mode === 'SINGLE_OWNER' ? ['owner-a'] : owners.map(o=>o.principal_id);
  const requiredApprovals = mode === 'SINGLE_OWNER' ? 1 : mode === 'FIXED_QUORUM' ? 1 : eligible.length;
  const record={state:'VERIFIED',record_id:'owner-record-1',owners,approval_threshold:{
    mode,eligible_owner_ids:eligible,required_approvals:requiredApprovals,source_ref:'threshold-source'
  }};
  const envelope={
    record_type:'OSOS_DATASELF_AUDIENCE_RATIFICATION',record_version:'3.0.0',
    instrument_id:'OSOS-DATASELF-ADMISSION-001',audience:'ourself.dataself.canonical-writer',
    policy_id:'OSOS-DATASELF-CANONICAL-WRITER-POLICY',policy_version:'dself-policy-v1',
    instrument_sha256:'1'.repeat(64),policy_sha256:'2'.repeat(64),
    constitutional_authority:{instrument_id:'OURSELF-OS-2051',reference:'constitution',sha256:'3'.repeat(64),scope:'OSOS DATASELF ratification',effective_at:'2026-12-28T00:00:00.000Z',adoption_record_ref:'adoption',adoption_record_sha256:'4'.repeat(64)},
    owner_authority_record:{record_id:'owner-record-1',reference:'owner-record',sha256:'5'.repeat(64),state:'VERIFIED',eligible_owner_ids:eligible,required_approvals:record.approval_threshold.required_approvals,threshold_source_ref:'threshold-source',verified_report_ref:'owner-report'},
    ratifier:{principal_id:'owner-a',identity_verification_ref:'identity-owner-a',authority_verification_ref:'authority-owner-a',key_id:'key-owner-a',key_fingerprint:'a'.repeat(64)},
    effective_at:'2026-12-28T00:00:00.000Z',review_at:'2027-01-28T00:00:00.000Z',
    independent_verification:{verifier_principal_id:'independent',verification_report_ref:'report',verified_at:'2026-12-28T00:00:00.000Z',signature_ref:'report-signature'},
    approvals:[]
  };
  const payload=structuredClone(envelope);delete payload.approvals;delete payload.independent_verification;
  const bytes=canonicalizeJcs(payload);
  const approvalOwners = owners.filter(owner => eligible.includes(owner.principal_id)).slice(0, requiredApprovals);
  envelope.approvals=approvalOwners.map(owner=>{ const i=owners.indexOf(owner); return ({
    principal_id:owner.principal_id,
    identity_verification_ref:'identity-'+owner.principal_id,
    authority_verification_ref:'authority-'+owner.principal_id,
    key_id:owner.authenticator.key_id,
    key_fingerprint:owner.authenticator.public_key_fingerprint_sha256,
    algorithm:'Ed25519',encoding:'base64',
    value:crypto.sign(null,bytes,pairs[i].privateKey).toString('base64'),
    signed_payload_profile:'RFC8785-JCS-EXCLUDING-APPROVALS-AND-INDEPENDENT-VERIFICATION-v3'
  }); });
  const keys=new Map(owners.map((o,i)=>[o.principal_id,{principalId:o.principal_id,keyId:o.authenticator.key_id,fingerprintSha256:o.authenticator.public_key_fingerprint_sha256,active:true,publicKey:pairs[i].publicKey}]));
  const deps={
    validateSchema:async()=>true,canonicalizeJcs,
    resolveDataSelfArtifacts:async()=>({instrumentBytes:Buffer.from('instrument'),policyBytes:Buffer.from('policy')}),
    resolveConstitutionChain:async()=>({effective:true,constitionSha256:'3'.repeat(64),constitutionSha256:'3'.repeat(64),adoptionRecordSha256:'4'.repeat(64),instrumentId:'OURSELF-OS-2051'}),
    resolveVerifiedOwnerRecord:async()=>({verified:true,record,recordSha256:'5'.repeat(64)}),
    resolveOwnerKey:async({principalId})=>keys.get(principalId),
    verifyOwnerApprovalAuthority:async({owner,approval})=>({valid:true,principalId:owner.principal_id}),
    verifyAppointmentsAndTrust:async()=>({administratorAppointmentsVerified:true,witnessAppointmentsVerified:true,decisionAndStatusKeyCustodyVerified:true,trustRootsIndependentlyPinned:true,revocationCurrent:true,journalCustodyVerified:true}),
    verifyIndependentReport:async({payloadSha256})=>({valid:true,payloadSha256,reportSha256:'6'.repeat(64),verifierPrincipalId:'independent'}),
    now:()=>Date.parse('2026-12-28T16:00:00.000Z')
  };
  const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
  envelope.instrument_sha256=sha(Buffer.from('instrument'));envelope.policy_sha256=sha(Buffer.from('policy'));
  // Re-sign after the exact artifact digests are set.
  const signedPayload=structuredClone(envelope);delete signedPayload.approvals;delete signedPayload.independent_verification;
  const signedBytes=canonicalizeJcs(signedPayload);
  envelope.approvals=envelope.approvals.map(approval=>{ const i=owners.findIndex(owner=>owner.principal_id===approval.principal_id); return {...approval,value:crypto.sign(null,signedBytes,pairs[i].privateKey).toString('base64')}; });
  return {envelope,deps,record};
}

test('accepts a complete unanimous owner approval set without mutating state',async()=>{
 const {envelope,deps}=fixture();const result=await verifyDataSelfRatificationEnvelopeV3(envelope,deps);
 assert.equal(result.valid,true);assert.equal(result.stateMutationPerformed,false);assert.equal(result.ososDecisionIssued,false);
});
test('rejects missing co-owner approval under unanimous threshold',async()=>{
 const {envelope,deps}=fixture();envelope.approvals.pop();
 await assert.rejects(()=>verifyDataSelfRatificationEnvelopeV3(envelope,deps),/OSOS_DATASELF_UNANIMOUS_THRESHOLD_NOT_MET/);
});
test('rejects duplicate signer identities',async()=>{
 const {envelope,deps}=fixture();envelope.approvals[1].principal_id=envelope.approvals[0].principal_id;
 await assert.rejects(()=>verifyDataSelfRatificationEnvelopeV3(envelope,deps),/OSOS_DATASELF_APPROVAL_DUPLICATE_OR_EMPTY/);
});
test('rejects a signer without DATASELF ratification rights',async()=>{
 const {envelope,deps,record}=fixture();deps.resolveVerifiedOwnerRecord=async()=>({verified:true,record:{...record,owners:record.owners.map(o=>({...o,decision_rights:[]}))},recordSha256:'5'.repeat(64)});
 await assert.rejects(()=>verifyDataSelfRatificationEnvelopeV3(envelope,deps),/OSOS_DATASELF_APPROVAL_RIGHT_OR_KEY_BINDING_INVALID/);
});
test('rejects unavailable trust custody even with valid owner signatures',async()=>{
 const {envelope,deps}=fixture();deps.verifyAppointmentsAndTrust=async()=>({administratorAppointmentsVerified:false});
 await assert.rejects(()=>verifyDataSelfRatificationEnvelopeV3(envelope,deps),/OSOS_DATASELF_CUSTODY_UNVERIFIED:administratorAppointmentsVerified/);
});


test('accepts a source-verified SINGLE_OWNER threshold with exactly one eligible owner',async()=>{
 const {envelope,deps}=fixture('SINGLE_OWNER');
 const result=await verifyDataSelfRatificationEnvelopeV3(envelope,deps);
 assert.equal(result.valid,true);
 assert.deepEqual(result.approvalPrincipalIds,['owner-a']);
 assert.equal(result.requiredApprovals,1);
});

test('accepts a source-verified FIXED_QUORUM with exact cardinality',async()=>{
 const {envelope,deps}=fixture('FIXED_QUORUM');
 const result=await verifyDataSelfRatificationEnvelopeV3(envelope,deps);
 assert.equal(result.valid,true);
 assert.equal(result.thresholdMode,'FIXED_QUORUM');
 assert.equal(result.approvalPrincipalIds.length,1);
});

test('fails closed with a named dependency error when approval-authority resolver is absent',async()=>{
 const {envelope,deps}=fixture();
 delete deps.verifyOwnerApprovalAuthority;
 await assert.rejects(()=>verifyDataSelfRatificationEnvelopeV3(envelope,deps),
  /OSOS_DATASELF_RATIFICATION_DEPENDENCY_REQUIRED:verifyOwnerApprovalAuthority/);
});

test('rejects surplus approvals under an exact FIXED_QUORUM',async()=>{
 const {envelope,deps}=fixture('FIXED_QUORUM');
 envelope.approvals.push({
   ...envelope.approvals[0],
   principal_id:'owner-b',
   identity_verification_ref:'identity-owner-b',
   authority_verification_ref:'authority-owner-b',
   key_id:'key-owner-b',
   key_fingerprint:'b'.repeat(64)
 });
 await assert.rejects(()=>verifyDataSelfRatificationEnvelopeV3(envelope,deps),
  /OSOS_DATASELF_FIXED_QUORUM_NOT_MET/);
});
