import crypto from 'node:crypto';
import https from 'node:https';

export const DATASELF_AUDIENCE='ourself.dataself.canonical-writer';
const DECISION_DOMAIN=Buffer.from('OURSELF-OSOS-DATASELF-ADMISSION-V1\0');
const STATUS_DOMAIN=Buffer.from('OURSELF-OSOS-DATASELF-STATUS-V1\0');
const fail=(code,status=403)=>{const e=new Error(code);e.code=code;e.status=status;throw e;};
const text=v=>typeof v==='string'&&v.trim().length>0;
const digest=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const iso=v=>typeof v==='string'&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString()===v;
const exact=(v,keys)=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
export function canonicalDataSelfJson(v){
 if(v===null||typeof v==='string'||typeof v==='boolean')return JSON.stringify(v);
 if(typeof v==='number'){if(!Number.isSafeInteger(v))fail('OSOS_DATASELF_UNSAFE_NUMBER',400);return String(v);}
 if(Array.isArray(v))return '['+v.map(canonicalDataSelfJson).join(',')+']';
 if(v&&typeof v==='object')return '{'+Object.keys(v).sort((a,b)=>Buffer.compare(Buffer.from(a),Buffer.from(b))).map(k=>JSON.stringify(k)+':'+canonicalDataSelfJson(v[k])).join(',')+'}';
 fail('OSOS_DATASELF_VALUE_INVALID',400);
}
const sha=v=>crypto.createHash('sha256').update(v).digest('hex');
function eventScope(e){return {event_sha256:e.event_sha256,transition_id:e.transition_id,reality_id:e.reality_id,instance_id:e.instance_id,object_id:e.object_id,capability:e.authority.capability,actor_id:e.actor_id,storage_adapter:e.target.storage_adapter,operation:e.operation,expected_sequence:e.preimage.expected_object_sequence,predecessor_sha256:e.preimage.expected_sha256};}
const EVENT_KEYS=['schema','event_id','transition_id','reality_id','instance_id','object_id','event_type','operation','journal_sequence','previous_event_sha256','nonce','target','preimage','result','authority','actor_id','occurred_at','evidence','event_sha256'];
const EVENT_OPTIONAL=['attestation_ref'];
const SCOPE_KEYS=['event_sha256','transition_id','reality_id','instance_id','object_id','capability','actor_id','storage_adapter','operation','expected_sequence','predecessor_sha256'];
function validateEvent(e){
 if(!e||typeof e!=='object'||Array.isArray(e)||!EVENT_KEYS.every(k=>Object.hasOwn(e,k))||Object.keys(e).some(k=>!EVENT_KEYS.includes(k)&&!EVENT_OPTIONAL.includes(k)))fail('OSOS_DATASELF_EVENT_SHAPE_INVALID',400);
 if(e.schema!=='ourdata.transition-event.v1'||e.event_type!=='ADMITTED'||!text(e.event_id)||!text(e.transition_id)||!text(e.reality_id)||!text(e.instance_id)||!text(e.object_id)||!text(e.actor_id)||!text(e.occurred_at)||!iso(e.occurred_at)||!Number.isSafeInteger(e.journal_sequence)||e.journal_sequence<0||!(e.previous_event_sha256===null||digest(e.previous_event_sha256))||!digest(e.nonce))fail('OSOS_DATASELF_EVENT_IDENTITY_INVALID',400);
 if(!e.authority||!text(e.authority.authority_ref)||!text(e.authority.admission_ref)||!text(e.authority.capability)||!e.target||!text(e.target.storage_adapter)||!text(e.target.object_key)||!text(e.target.envelope_id))fail('OSOS_DATASELF_EVENT_AUTHORITY_INVALID',400);
 if(!e.preimage||!Number.isSafeInteger(e.preimage.expected_object_sequence)||e.preimage.expected_object_sequence<0||!(e.preimage.expected_sha256===null||digest(e.preimage.expected_sha256)))fail('OSOS_DATASELF_EVENT_PREIMAGE_INVALID',400);
 if(!['CREATE','UPDATE'].includes(e.operation)||(e.operation==='CREATE'&&(e.preimage.expected_object_sequence!==0||e.preimage.expected_sha256!==null))||(e.operation==='UPDATE'&&(e.preimage.expected_object_sequence<1||!digest(e.preimage.expected_sha256))))fail('OSOS_DATASELF_EVENT_OPERATION_INVALID',400);
 if(!e.result||!digest(e.result.payload_sha256)||!digest(e.result.envelope_sha256)||e.result.object_sequence!==e.preimage.expected_object_sequence+1||e.target.object_key!=='sha256:'+e.result.payload_sha256)fail('OSOS_DATASELF_EVENT_RESULT_INVALID',400);
 if(!e.evidence||!Array.isArray(e.evidence.observation_refs)||!Array.isArray(e.evidence.receipt_refs)||!Array.isArray(e.evidence.witness_refs))fail('OSOS_DATASELF_EVENT_EVIDENCE_INVALID',400);
 const unsigned={...e};delete unsigned.event_sha256;if(!digest(e.event_sha256)||sha(Buffer.from(canonicalDataSelfJson(unsigned)))!==e.event_sha256)fail('OSOS_DATASELF_EVENT_DIGEST_INVALID',400);
 return eventScope(e);
}
function signedBytes(domain,body){return Buffer.concat([domain,Buffer.from(canonicalDataSelfJson(body))]);}

/**
 * OSOS DATASELF audience-specific decision service core. It accepts only signer
 * adapters backed by external HSM/KMS custody and an independently durable
 * journal. This module creates no keys and is not a deployment or authority.
 */
export function createDataSelfAdmissionServiceV1({decisionSigner,statusSigner,authorityRegistry,principalRegistry,policy,journal,verifyAuthorityProof,clock=()=>Date.now(),decisionLifetimeMs=120000,statusLifetimeMs=60000}={}){
 if(!decisionSigner||typeof decisionSigner.sign!=='function'||!text(decisionSigner.issuerId)||!text(decisionSigner.keyId)||decisionSigner.audience!==DATASELF_AUDIENCE)fail('OSOS_DATASELF_DECISION_SIGNER_REQUIRED',500);
 if(!statusSigner||typeof statusSigner.sign!=='function'||!text(statusSigner.issuerId)||!text(statusSigner.keyId)||statusSigner.audience!==DATASELF_AUDIENCE)fail('OSOS_DATASELF_STATUS_SIGNER_REQUIRED',500);
 if(decisionSigner.issuerId===statusSigner.issuerId||decisionSigner.keyId===statusSigner.keyId)fail('OSOS_DATASELF_SIGNER_CUSTODY_NOT_SEPARATED',500);
 if(!authorityRegistry||!principalRegistry||!policy||policy.audience!==DATASELF_AUDIENCE||policy.defaultDecision!=='DENY'||!text(policy.version)||!journal||typeof journal.append!=='function'||typeof journal.getByAdmissionRef!=='function'||typeof journal.getByDecisionId!=='function')fail('OSOS_DATASELF_SERVICE_CONFIGURATION_INVALID',500);
 if(typeof verifyAuthorityProof!=='function')fail('OSOS_DATASELF_AUTHORITY_PROOF_VERIFIER_REQUIRED',500);
 if(decisionLifetimeMs<1000||decisionLifetimeMs>120000||statusLifetimeMs<1000||statusLifetimeMs>60000)fail('OSOS_DATASELF_LIFETIME_INVALID',500);
 async function decide({authenticatedClient,event}){
  const scope=validateEvent(event);const now=clock();if(!Number.isFinite(now))fail('OSOS_DATASELF_CLOCK_INVALID',500);
  const client=authenticatedClient;
  if(!client||client.authenticated!==true||!text(client.clientId)||!text(client.principalId)||!text(client.certificateFingerprint))fail('OSOS_DATASELF_MTLS_IDENTITY_REQUIRED',401);
  const principal=await principalRegistry.resolve?.({clientId:client.clientId,principalId:client.principalId,at:new Date(now).toISOString()});
  const authority=await authorityRegistry.resolve?.({authorityRef:event.authority.admission_ref,at:new Date(now).toISOString()});
  let authorityProofVerified=false;
  if(authority&&typeof authority==='object'&&!Array.isArray(authority)&&authority.proof&&typeof authority.proof==='object'){
   const {proof,...authorityPayload}=authority;
   const authorityPayloadBytes=Buffer.from(canonicalDataSelfJson(authorityPayload));
   const authorityPayloadSha256=sha(authorityPayloadBytes);
   const proofResult=await verifyAuthorityProof({authority,authorityPayloadSha256,expectedAuthorityRef:event.authority.admission_ref,expectedAudience:DATASELF_AUDIENCE,at:new Date(now).toISOString()});
   authorityProofVerified=proofResult?.valid===true&&proofResult.payloadSha256===authorityPayloadSha256&&
    proofResult.authorityRef===event.authority.admission_ref&&proofResult.audience===DATASELF_AUDIENCE&&
    proofResult.independent===true&&text(proofResult.verifierPrincipalId)&&
    text(authority.proof.keyId)&&proofResult.proofKeyId===authority.proof.keyId&&
    proofResult.verifierPrincipalId!==authority.proof.issuerId;
  }
  const policyResult=await policy.evaluate?.({scope,principal,authority,authenticatedClient:client,at:new Date(now).toISOString()});
  const ratification=authority?.ratification;
  const verification=ratification?.verification;
  const eligibleOwnerIds=verification?.eligibleOwnerIds;
  const approvalPrincipalIds=verification?.approvalPrincipalIds;
  const thresholdShape=Array.isArray(eligibleOwnerIds)&&eligibleOwnerIds.length>0&&new Set(eligibleOwnerIds).size===eligibleOwnerIds.length&&
   Array.isArray(approvalPrincipalIds)&&approvalPrincipalIds.length===verification.requiredApprovals&&new Set(approvalPrincipalIds).size===approvalPrincipalIds.length&&
   approvalPrincipalIds.every(id=>eligibleOwnerIds.includes(id))&&text(verification.thresholdSourceRef)&&
   (verification.thresholdMode==='SINGLE_OWNER'?eligibleOwnerIds.length===1&&verification.requiredApprovals===1&&approvalPrincipalIds.length===1:
    verification.thresholdMode==='UNANIMOUS'?verification.requiredApprovals===eligibleOwnerIds.length&&approvalPrincipalIds.length===eligibleOwnerIds.length:
    verification.thresholdMode==='FIXED_QUORUM'?verification.requiredApprovals>=1&&verification.requiredApprovals<=eligibleOwnerIds.length:false);
  const ratificationVerified=ratification?.state==='RATIFIED'&&ratification.audience===DATASELF_AUDIENCE&&
   ratification.policyId==='OSOS-DATASELF-CANONICAL-WRITER-POLICY'&&ratification.policyVersion===policy.version&&authority.ownerAuthorityRecordState==='VERIFIED'&&
   verification?.valid===true&&digest(verification.payloadSha256)&&digest(verification.ownerRecordSha256)&&
   digest(verification.independentReportSha256)&&text(verification.verifierPrincipalId)&&
   ['SINGLE_OWNER','UNANIMOUS','FIXED_QUORUM'].includes(verification.thresholdMode)&&
   Number.isSafeInteger(verification.requiredApprovals)&&verification.requiredApprovals>=1&&thresholdShape;
  const admitted=principal?.active===true&&principal.clientId===client.clientId&&principal.principalId===client.principalId&&principal.actorId===scope.actor_id&&
   authority?.active===true&&authority.authorityRef===event.authority.admission_ref&&authority.audience===DATASELF_AUDIENCE&&authorityProofVerified&&ratificationVerified&&
   policyResult?.decision==='ADMITTED'&&canonicalDataSelfJson(policyResult.scope)===canonicalDataSelfJson(scope);
  const admissionRef=event.authority.admission_ref;const existing=await journal.getByAdmissionRef(admissionRef);
  if(existing){if(existing.event_sha256!==scope.event_sha256||canonicalDataSelfJson(existing.scope)!==canonicalDataSelfJson(scope))fail('OSOS_DATASELF_ADMISSION_REF_CONFLICT',409);return existing.decision;}
  const body={schema:'ourself.osos-dataself-admission-decision.v1',admission_ref:admissionRef,admission_decision_id:`dself-dec-${crypto.randomUUID()}`,audience:DATASELF_AUDIENCE,decision:admitted?'ADMITTED':'DENIED',policy_version:policy.version,issuer_id:decisionSigner.issuerId,key_id:decisionSigner.keyId,issued_at:new Date(now).toISOString(),expires_at:new Date(now+decisionLifetimeMs).toISOString(),scope};
  const signature=await decisionSigner.sign(signedBytes(DECISION_DOMAIN,body));
  if(typeof signature!=='string'||Buffer.from(signature,'base64').length!==64||Buffer.from(signature,'base64').toString('base64')!==signature)fail('OSOS_DATASELF_DECISION_SIGNATURE_INVALID',500);
  const decision={...body,signature};
  const persisted=await journal.append({admission_ref:admissionRef,event_sha256:scope.event_sha256,scope,decision,created_at:new Date(now).toISOString()});
  if(persisted?.persisted!==true)fail('OSOS_DATASELF_DECISION_JOURNAL_UNCONFIRMED',503);
  return decision;
 }
 async function authorizeRead(authenticatedClient,r){
  const now=clock();const client=authenticatedClient;if(!client||client.authenticated!==true||!text(client.clientId)||!text(client.principalId))fail('OSOS_DATASELF_MTLS_IDENTITY_REQUIRED',401);
  const principal=await principalRegistry.resolve?.({clientId:client.clientId,principalId:client.principalId,at:new Date(now).toISOString()});
  if(principal?.active!==true||principal.clientId!==client.clientId||principal.principalId!==client.principalId||principal.actorId!==r.scope.actor_id)fail('OSOS_DATASELF_DECISION_READ_SCOPE_DENIED',403);
 }
 async function getDecision(admissionDecisionId,{authenticatedClient}={}){const r=await journal.getByDecisionId(admissionDecisionId);if(!r)return null;await authorizeRead(authenticatedClient,r);return r.decision??null;}
 async function getDecisionByAdmissionRef(admissionRef,{authenticatedClient}={}){const r=await journal.getByAdmissionRef(admissionRef);if(!r)return null;await authorizeRead(authenticatedClient,r);return r.decision??null;}
 async function getCurrentStatus(admissionDecisionId,{authenticatedClient}={}){
  const r=await journal.getByDecisionId(admissionDecisionId);if(!r)fail('OSOS_DATASELF_DECISION_NOT_FOUND',404);await authorizeRead(authenticatedClient,r);
  const now=clock();const current=await authorityRegistry.currentStatus?.({authorityRef:r.admission_ref,decisionId:admissionDecisionId,at:new Date(now).toISOString()});
  if(!current||!['ACTIVE','SUSPENDED','REVOKED','EXPIRED'].includes(current.status)||!Number.isSafeInteger(current.revocationSequence)||current.revocationSequence<0)fail('OSOS_DATASELF_STATUS_UNAVAILABLE',503);
  const body={schema:'ourself.osos-dataself-admission-status.v1',admission_decision_id:admissionDecisionId,audience:DATASELF_AUDIENCE,status:current.status,revoked:current.revoked===true,revocation_sequence:current.revocationSequence,issuer_id:statusSigner.issuerId,key_id:statusSigner.keyId,checked_at:new Date(now).toISOString(),valid_until:new Date(now+statusLifetimeMs).toISOString()};
  const signature=await statusSigner.sign(signedBytes(STATUS_DOMAIN,body));
  if(typeof signature!=='string'||Buffer.from(signature,'base64').length!==64||Buffer.from(signature,'base64').toString('base64')!==signature)fail('OSOS_DATASELF_STATUS_SIGNATURE_INVALID',500);
  return {...body,signature};
 }
 return Object.freeze({decide,getDecision,getDecisionByAdmissionRef,getCurrentStatus});
}

/**
 * mTLS HTTPS adapter. TLS cert/key and client-identity resolver are injected
 * from separately managed deployment custody. No listener starts on import.
 */
function assertNoDuplicateJsonMembers(source){
 let i=0;
 const ws=()=>{while(i<source.length&&/\s/.test(source[i]))i++;};
 const string=()=>{const start=i++;while(i<source.length){if(source[i]==='\\'){i+=2;continue;}if(source[i++]==='"')return JSON.parse(source.slice(start,i));}fail('OSOS_DATASELF_JSON_STRING_INVALID',400);};
 const value=()=>{ws();if(source[i]==='"'){string();return;}if(source[i]==='{'){i++;ws();const keys=new Set();if(source[i]==='}'){i++;return;}while(i<source.length){ws();if(source[i]!=='"')fail('OSOS_DATASELF_JSON_OBJECT_KEY_INVALID',400);const key=string();if(keys.has(key))fail('OSOS_DATASELF_DUPLICATE_JSON_MEMBER',400);keys.add(key);ws();if(source[i++]!==':')fail('OSOS_DATASELF_JSON_COLON_INVALID',400);value();ws();if(source[i]==='}'){i++;return;}if(source[i++]!==',')fail('OSOS_DATASELF_JSON_SEPARATOR_INVALID',400);}}else if(source[i]==='['){i++;ws();if(source[i]===']'){i++;return;}while(i<source.length){value();ws();if(source[i]===']'){i++;return;}if(source[i++]!==',')fail('OSOS_DATASELF_JSON_SEPARATOR_INVALID',400);}}else{const start=i;while(i<source.length&&!/[\s,\]}]/.test(source[i]))i++;if(i===start)fail('OSOS_DATASELF_JSON_VALUE_INVALID',400);}};
 value();ws();if(i!==source.length)fail('OSOS_DATASELF_JSON_TRAILING_BYTES',400);
}

export function createDataSelfAdmissionHttpsServer({service,tlsOptions,clientIdentityResolver,maxBodyBytes=65536}={}){
 if(!service||!tlsOptions||!Buffer.isBuffer(tlsOptions.key)&&typeof tlsOptions.key!=='string'||!Buffer.isBuffer(tlsOptions.cert)&&typeof tlsOptions.cert!=='string'||!tlsOptions.ca||!clientIdentityResolver||typeof clientIdentityResolver.resolve!=='function')fail('OSOS_DATASELF_HTTPS_CONFIGURATION_INVALID',500);
 const server=https.createServer({...tlsOptions,minVersion:'TLSv1.3',requestCert:true,rejectUnauthorized:true},async(req,res)=>{
  const send=(status,obj)=>{const bytes=Buffer.from(JSON.stringify(obj));res.writeHead(status,{'content-type':'application/json','content-length':bytes.length,'cache-control':'no-store','x-content-type-options':'nosniff'});res.end(bytes);};
  try{
   if(req.socket.authorized!==true)fail('OSOS_DATASELF_MTLS_UNAUTHORIZED',401);
   const cert=req.socket.getPeerCertificate(true);if(!cert?.raw)fail('OSOS_DATASELF_CLIENT_CERT_MISSING',401);
   const identity=await clientIdentityResolver.resolve({fingerprint256:cert.fingerprint256,subjectAltName:cert.subjectaltname,issuer:cert.issuer});
   if(!identity||identity.authenticated!==true)fail('OSOS_DATASELF_CLIENT_IDENTITY_DENIED',401);
   const u=new URL(req.url,'https://osos.invalid');if(u.origin!=='https://osos.invalid')fail('OSOS_DATASELF_PATH_INVALID',400);
   if(req.method==='POST'&&u.pathname==='/v1/dataself/admissions/decisions'){
    if(req.headers['content-type']!=='application/json')fail('OSOS_DATASELF_CONTENT_TYPE_REQUIRED',415);
    const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>maxBodyBytes)fail('OSOS_DATASELF_REQUEST_TOO_LARGE',413);chunks.push(chunk);}
    const raw=new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks));assertNoDuplicateJsonMembers(raw);let payload;try{payload=JSON.parse(raw);}catch{fail('OSOS_DATASELF_REQUEST_JSON_INVALID',400);}
    if(!payload||typeof payload!=='object'||Object.keys(payload).sort().join(',')!=='event')fail('OSOS_DATASELF_REQUEST_SHAPE_INVALID',400);
    return send(200,{decision:await service.decide({authenticatedClient:identity,event:payload.event})});
   }
   if(req.method==='GET'&&u.pathname==='/v1/dataself/admissions/decision'){
    if([...u.searchParams.entries()].length!==1)fail('OSOS_DATASELF_DECISION_QUERY_INVALID',400);
    const byAdmissionRef=u.searchParams.get('admission_ref');const byDecisionId=u.searchParams.get('admission_decision_id');
    if(Boolean(byAdmissionRef)===Boolean(byDecisionId))fail('OSOS_DATASELF_DECISION_QUERY_INVALID',400);
    const decision=byAdmissionRef?await service.getDecisionByAdmissionRef(byAdmissionRef,{authenticatedClient:identity}):await service.getDecision(byDecisionId,{authenticatedClient:identity});
    if(!decision)fail('OSOS_DATASELF_DECISION_NOT_FOUND',404);return send(200,{decision});
   }
   if(req.method==='GET'&&u.pathname==='/v1/dataself/admissions/current-status'){
    const ref=u.searchParams.get('admission_decision_id');if(!text(ref)||[...u.searchParams.entries()].length!==1)fail('OSOS_DATASELF_STATUS_QUERY_INVALID',400);
    return send(200,{status:await service.getCurrentStatus(ref,{authenticatedClient:identity})});
   }
   fail('OSOS_DATASELF_ROUTE_NOT_FOUND',404);
  }catch(e){if(!res.headersSent)send(e.status??403,{error:e.code??'OSOS_DATASELF_DENIED'});else res.destroy();}
 });
 return server;
}
