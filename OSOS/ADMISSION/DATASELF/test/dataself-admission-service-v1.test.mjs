import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {createDataSelfAdmissionServiceV1,DATASELF_AUDIENCE,canonicalDataSelfJson,createDataSelfAdmissionHttpsServer} from '../runtime/dataself-admission-service-v1.mjs';

const makeSigner=(issuerId,keyId)=>{const {privateKey,publicKey}=crypto.generateKeyPairSync('ed25519');return {issuerId,keyId,audience:DATASELF_AUDIENCE,publicKey,async sign(bytes){return crypto.sign(null,bytes,privateKey).toString('base64');}};};
const eventBase={schema:'ourdata.transition-event.v1',event_id:'event-00000001',transition_id:'tr-1',reality_id:'reality-1',instance_id:'instance-1',object_id:'object-1',event_type:'ADMITTED',operation:'CREATE',journal_sequence:2,previous_event_sha256:'b'.repeat(64),nonce:'c'.repeat(64),target:{storage_adapter:'posix-fs-v1',object_key:'sha256:'+'d'.repeat(64),envelope_id:'envelope-0001'},preimage:{expected_object_sequence:0,expected_sha256:null},result:{payload_sha256:'d'.repeat(64),envelope_sha256:'e'.repeat(64),object_sequence:1},authority:{authority_ref:'urn:authority:instrument:1',admission_ref:'urn:osos:dataself:admission:1',capability:'dataself.object.write'},actor_id:'actor-1',occurred_at:'2026-12-27T23:29:00.000Z',evidence:{observation_refs:[],receipt_refs:[],witness_refs:[]}};
const event={...eventBase,event_sha256:crypto.createHash('sha256').update(canonicalDataSelfJson(eventBase)).digest('hex')};
function fixture({principalOverride={},authorityOverride={},policyOverride={},statusOverride={}}={}){
 const decisionSigner=makeSigner('decision-issuer','decision-key');const statusSigner=makeSigner('status-issuer','status-key');const rows=[];
 const journal={async getByAdmissionRef(ref){return rows.find(x=>x.admission_ref===ref)??null;},async getByDecisionId(id){return rows.find(x=>x.decision.admission_decision_id===id)??null;},async append(row){if(rows.some(x=>x.admission_ref===row.admission_ref))return {persisted:false};rows.push(structuredClone(row));return {persisted:true};}};
 const proofPair=crypto.generateKeyPairSync('ed25519');
 const authority={active:true,authorityRef:event.authority.admission_ref,audience:DATASELF_AUDIENCE,ownerAuthorityRecordState:'VERIFIED',ratification:{state:'RATIFIED',audience:DATASELF_AUDIENCE,policyId:'OSOS-DATASELF-CANONICAL-WRITER-POLICY',policyVersion:'dself-policy-v1',verification:{valid:true,payloadSha256:'1'.repeat(64),ownerRecordSha256:'2'.repeat(64),independentReportSha256:'3'.repeat(64),verifierPrincipalId:'independent-verifier',thresholdMode:'SINGLE_OWNER',eligibleOwnerIds:['founder-principal'],thresholdSourceRef:'executed-owner-instrument',requiredApprovals:1,approvalPrincipalIds:['founder-principal']}},...authorityOverride};
 const proofPayload=Buffer.from(canonicalDataSelfJson(authority));
 authority.proof={issuerId:'authority-registry',keyId:'authority-registry-key',signature:crypto.sign(null,Buffer.concat([Buffer.from('OURSELF-OSOS-DATASELF-AUTHORITY-PROOF-V1\0'),proofPayload]),proofPair.privateKey).toString('base64')};
 if(authorityOverride.proofInvalid===true)authority.proof.signature=Buffer.from('invalid').toString('base64');
 const service=createDataSelfAdmissionServiceV1({decisionSigner,statusSigner,journal,clock:()=>Date.parse('2026-12-27T23:30:00.000Z'),
  verifyAuthorityProof:async({authority,authorityPayloadSha256,expectedAuthorityRef,expectedAudience})=>{
   const {proof,...payload}=authority;const bytes=Buffer.from(canonicalDataSelfJson(payload));const signature=Buffer.from(proof.signature,'base64');
   return {valid:signature.length===64&&signature.toString('base64')===proof.signature&&crypto.verify(null,Buffer.concat([Buffer.from('OURSELF-OSOS-DATASELF-AUTHORITY-PROOF-V1\0'),bytes]),proofPair.publicKey,signature),payloadSha256:crypto.createHash('sha256').update(bytes).digest('hex'),authorityRef:payload.authorityRef,audience:payload.audience,independent:true,verifierPrincipalId:'independent-authority-proof-verifier',proofKeyId:proof.keyId};
  },
  principalRegistry:{resolve(){return {active:true,clientId:'client-1',principalId:'principal-1',actorId:'actor-1',...principalOverride};}},
  authorityRegistry:{resolve(){return authority;},async currentStatus(){return {status:'ACTIVE',revoked:false,revocationSequence:4,...statusOverride};}},
  policy:{audience:DATASELF_AUDIENCE,version:'dself-policy-v1',defaultDecision:'DENY',evaluate({scope}){return {decision:'ADMITTED',scope,...policyOverride};}}
 });
 const authenticatedClient={authenticated:true,clientId:'client-1',principalId:'principal-1',certificateFingerprint:'AA:BB:CC'};
 return {service,decisionSigner,statusSigner,journal,rows,authenticatedClient};
}

test('issues an exact DATASELF-only decision using the dedicated signer and recontacts by admission ref',async()=>{
 const f=fixture();const decision=await f.service.decide({authenticatedClient:f.authenticatedClient,event});
 assert.equal(decision.audience,DATASELF_AUDIENCE);assert.equal(decision.decision,'ADMITTED');assert.equal(decision.scope.event_sha256,event.event_sha256);
 const body={...decision};delete body.signature;const bytes=Buffer.concat([Buffer.from('OURSELF-OSOS-DATASELF-ADMISSION-V1\0'),Buffer.from(canonicalDataSelfJson(body))]);
 assert.equal(crypto.verify(null,bytes,f.decisionSigner.publicKey,Buffer.from(decision.signature,'base64')),true);
 assert.deepEqual(await f.service.getDecisionByAdmissionRef(event.authority.admission_ref,{authenticatedClient:f.authenticatedClient}),decision);
});

test('denies mismatched principal, authority, or policy scope',async()=>{
 const f=fixture({principalOverride:{actorId:'another-actor'}});const d=await f.service.decide({authenticatedClient:f.authenticatedClient,event});assert.equal(d.decision,'DENIED');
 const g=fixture({authorityOverride:{active:false}});assert.equal((await g.service.decide({authenticatedClient:g.authenticatedClient,event})).decision,'DENIED');
 const h=fixture({policyOverride:{scope:{...{event_sha256:'f'.repeat(64)}}}});assert.equal((await h.service.decide({authenticatedClient:h.authenticatedClient,event})).decision,'DENIED');
});

test('requires separate decision and status signer identities',()=>{
 const f=fixture();assert.throws(()=>createDataSelfAdmissionServiceV1({decisionSigner:f.decisionSigner,statusSigner:f.decisionSigner,authorityRegistry:{},principalRegistry:{},policy:{},journal:{}}),/OSOS_DATASELF_SIGNER_CUSTODY_NOT_SEPARATED/);
});

test('signs a separately keyed, current status record after recontact',async()=>{
 const f=fixture();const d=await f.service.decide({authenticatedClient:f.authenticatedClient,event});const status=await f.service.getCurrentStatus(d.admission_decision_id,{authenticatedClient:f.authenticatedClient});
 assert.equal(status.audience,DATASELF_AUDIENCE);assert.equal(status.status,'ACTIVE');assert.notEqual(status.key_id,d.key_id);
 const body={...status};delete body.signature;const bytes=Buffer.concat([Buffer.from('OURSELF-OSOS-DATASELF-STATUS-V1\0'),Buffer.from(canonicalDataSelfJson(body))]);
 assert.equal(crypto.verify(null,bytes,f.statusSigner.publicKey,Buffer.from(status.signature,'base64')),true);
});

test('does not create an HTTPS listener without explicit mTLS deployment custody',()=>{
 assert.throws(()=>createDataSelfAdmissionHttpsServer({service:{}}),/OSOS_DATASELF_HTTPS_CONFIGURATION_INVALID/);
});


test('denies decision/status recontact to a different authenticated actor',async()=>{
 const f=fixture();const d=await f.service.decide({authenticatedClient:f.authenticatedClient,event});
 const stranger={authenticated:true,clientId:'client-2',principalId:'principal-2',certificateFingerprint:'11:22'};
 await assert.rejects(()=>f.service.getDecisionByAdmissionRef(event.authority.admission_ref,{authenticatedClient:stranger}),/OSOS_DATASELF_DECISION_READ_SCOPE_DENIED/);
 await assert.rejects(()=>f.service.getCurrentStatus(d.admission_decision_id,{authenticatedClient:stranger}),/OSOS_DATASELF_DECISION_READ_SCOPE_DENIED/);
});


test('denies an active registry authority when verified owner record or ratification proof is absent',async()=>{
 const f=fixture({authorityOverride:{ratification:null}});
 const decision=await f.service.decide({authenticatedClient:f.authenticatedClient,event});
 assert.equal(decision.decision,'DENIED');
 const g=fixture({authorityOverride:{ownerAuthorityRecordState:'PROPOSED'}});
 const other=await g.service.decide({authenticatedClient:g.authenticatedClient,event});
 assert.equal(other.decision,'DENIED');
});

test('denies malformed independent ratification evidence even when registry says active',async()=>{
 const f=fixture({authorityOverride:{ratification:{state:'RATIFIED',audience:DATASELF_AUDIENCE,policyId:'OSOS-DATASELF-CANONICAL-WRITER-POLICY',policyVersion:'dself-policy-v1',verification:{valid:true,payloadSha256:'bad',ownerRecordSha256:'2'.repeat(64),independentReportSha256:'3'.repeat(64),verifierPrincipalId:'independent-verifier',thresholdMode:'SINGLE_OWNER',eligibleOwnerIds:['founder-principal'],thresholdSourceRef:'executed-owner-instrument',requiredApprovals:1,approvalPrincipalIds:['founder-principal']}}}});
 const decision=await f.service.decide({authenticatedClient:f.authenticatedClient,event});
 assert.equal(decision.decision,'DENIED');
});


test('denies authority registry responses without a valid independent proof signature',async()=>{
 const f=fixture({authorityOverride:{proofInvalid:true}});
 const decision=await f.service.decide({authenticatedClient:f.authenticatedClient,event});
 assert.equal(decision.decision,'DENIED');
});

test('requires an independent authority-proof verifier at service construction',()=>{
 const f=fixture();
 assert.throws(()=>createDataSelfAdmissionServiceV1({decisionSigner:f.decisionSigner,statusSigner:f.statusSigner,authorityRegistry:{},principalRegistry:{},policy:{audience:DATASELF_AUDIENCE,defaultDecision:'DENY',version:'x'},journal:{append(){},getByAdmissionRef(){},getByDecisionId(){}}}),/OSOS_DATASELF_AUTHORITY_PROOF_VERIFIER_REQUIRED/);
});
