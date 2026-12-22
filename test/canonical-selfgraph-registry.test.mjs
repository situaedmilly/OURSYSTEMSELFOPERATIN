import test from "node:test";
import assert from "node:assert/strict";
import { readFile, writeFile, mkdtemp, rm, cp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { resolveCanonicalPointer } from "../OURSELF/SELFGRAPH/REGISTRY/resolve-canonical-pointer.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const registryPath = "OURSELF/SELFGRAPH/REGISTRY/ecosystem-registry.v1.json";
const pointerPath = "OURSELF/SELFGRAPH/REGISTRY/ecosystem-pointer.v1.json";
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");

function acyclic(nodes) {
  const byId = new Map(nodes.map((node) => [node.node_id, node]));
  const visiting = new Set();
  const visited = new Set();
  function visit(id) {
    if (visiting.has(id)) return false;
    if (visited.has(id)) return true;
    const node = byId.get(id);
    if (!node) return false;
    visiting.add(id);
    for (const dep of node.dependencies) if (!visit(dep)) return false;
    visiting.delete(id); visited.add(id); return true;
  }
  return nodes.every((node) => visit(node.node_id));
}

test("canonical ecosystem registry has unique nodes and exactly one owner reference per node", async () => {
  const registry = JSON.parse(await readFile(path.join(root, registryPath), "utf8"));
  const ids = registry.nodes.map((node) => node.node_id);
  assert.equal(new Set(ids).size, ids.length);
  const owners = new Set(registry.ownership.map((owner) => owner.owner_ref));
  for (const node of registry.nodes) {
    assert.ok(owners.has(node.source_custody_ref), `missing source custodian ${node.source_custody_ref}`);
    assert.ok(owners.has(node.ownership_ref), `missing subsystem owner ${node.ownership_ref}`);
  }
});

test("canonical ecosystem graph dependencies resolve and are acyclic", async () => {
  const registry = JSON.parse(await readFile(path.join(root, registryPath), "utf8"));
  assert.ok(acyclic(registry.nodes));
});

test("candidate registry preserves explicit unverified and not-admitted states", async () => {
  const registry = JSON.parse(await readFile(path.join(root, registryPath), "utf8"));
  assert.equal(registry.status, "CANDIDATE");
  assert.equal(registry.canonical_graph.authority_status, "PROPOSED_NOT_RATIFIED");
  const distribution = registry.nodes.find((node) => node.node_id === "OURSELF-DISTRIBUTION");
  const data = registry.nodes.find((node) => node.node_id === "DATASELF-PROCESSOR-ADAPTER");
  assert.equal(distribution.source_state, "CANDIDATE");
  assert.equal(data.runtime_state, "TEST_ONLY");
  assert.ok(registry.ownership.some((owner) => owner.owner_ref === "INDEPENDENT-CUSTODIAN-NOT-ASSIGNED"));
});

test("canonical pointer binds exact registry bytes and resolves one registry", async () => {
  const registry = JSON.parse(await readFile(path.join(root, registryPath), "utf8"));
  const pointer = JSON.parse(await readFile(path.join(root, pointerPath), "utf8"));
  const resolved = await resolveCanonicalPointer({ root });
  assert.equal(resolved.registry.registry_id, pointer.registry_id);
  assert.equal(resolved.registry.revision, registry.revision);
  assert.equal(resolved.registry_sha256, pointer.registry_sha256);
});

test("canonical pointer fails closed after registry bytes change", async () => {
  const temp = await mkdtemp(path.join(tmpdir(), "selfgraph-registry-"));
  try {
    await cp(path.join(root, "OURSELF"), path.join(temp, "OURSELF"), { recursive: true });
    const registryFile = path.join(temp, registryPath);
    const pointerFile = path.join(temp, pointerPath);
    const bytes = await readFile(registryFile);
    const pointer = { schema: "ourself.selfgraph.canonical-pointer.v1", pointer_id: "OURSELF-SELFGRAPH-POINTER-001", status: "ACTIVE_CANDIDATE", registry_id: "OURSELF-SELFGRAPH-CANONICAL-001", registry_revision: 1, registry_ref: registryPath, registry_sha256: sha(bytes) };
    await writeFile(pointerFile, JSON.stringify(pointer));
    await writeFile(registryFile, Buffer.concat([bytes, Buffer.from(" ")]));
    await assert.rejects(resolveCanonicalPointer({ root: temp }), /CANONICAL_REGISTRY_DIGEST_MISMATCH/);
  } finally { await rm(temp, { recursive: true, force: true }); }
});

test("canonical pointer rejects traversal and an authority-promoted pointer", async () => {
  const temp = await mkdtemp(path.join(tmpdir(), "selfgraph-pointer-"));
  try {
    await cp(path.join(root, "OURSELF"), path.join(temp, "OURSELF"), { recursive: true });
    const pointerFile = path.join(temp, pointerPath);
    await writeFile(pointerFile, JSON.stringify({ schema: "ourself.selfgraph.canonical-pointer.v1", status: "RATIFIED", registry_id: "x", registry_revision: 1, registry_ref: "../outside", registry_sha256: "a".repeat(64) }));
    await assert.rejects(resolveCanonicalPointer({ root: temp }), /CANONICAL_POINTER_NOT_ACTIVE/);
    const pointer = { schema: "ourself.selfgraph.canonical-pointer.v1", status: "ACTIVE_CANDIDATE", registry_id: "x", registry_revision: 1, registry_ref: "../outside", registry_sha256: "a".repeat(64) };
    await writeFile(pointerFile, JSON.stringify(pointer));
    await assert.rejects(resolveCanonicalPointer({ root: temp }), /CANONICAL_POINTER_PATH_INVALID/);
  } finally { await rm(temp, { recursive: true, force: true }); }
});

test("live-session candidate keeps provider observation separate from OSOS admission and effect", async () => {
  const registry = JSON.parse(await readFile(path.join(root, registryPath), "utf8"));
  const live = registry.nodes.find((node) => node.node_id === "OURSELF-LIVE-SESSION-LIFECYCLE");
  const media = registry.nodes.find((node) => node.node_id === "OURSELF-LIVE-DAILY-PLUGIN");
  assert.equal(live.runtime_state, "TEST_ONLY");
  assert.equal(media.runtime_state, "NOT_PROVISIONED");
  assert.match(live.role, /provider HOST_JOINED evidence.*separately admitted LIVE/);
  assert.match(live.role, /provider execution actions disabled/);
});

test("OSOS lifecycle contract resolves to the integrated mainline source revision", async () => {
  const registry = JSON.parse(await readFile(path.join(root, registryPath), "utf8"));
  for (const id of ["OSOS-ROOT", "SELFGRAPH-SESSION-CONTRACT", "OSOS-ADMISSION-LIFECYCLE"]) {
    const node = registry.nodes.find((item) => item.node_id === id);
    assert.equal(node.source.revision_ref, "main");
    assert.equal(node.source.commit, "ec6e6f5fb6fa5b9572b1a34e49891671ac4024d8");
  }
});

test("source custody and subsystem ownership remain separate", async () => {
  const registry = JSON.parse(await readFile(path.join(root, registryPath), "utf8"));
  const social = registry.nodes.find((node) => node.node_id === "SOCIAL-CORE-SELFGRAPH");
  const dataRoot = registry.nodes.find((node) => node.node_id === "DATASELF-ROOT-CUSTODY-RECONCILIATION");
  assert.equal(social.source_custody_ref, "REPOSITORY-CUSTODY-UNVERIFIED");
  assert.equal(social.ownership_ref, "SUBSYSTEM-OWNERSHIP-UNRESOLVED");
  assert.equal(dataRoot.source_custody_ref, "INDEPENDENT-CUSTODIAN-NOT-ASSIGNED");
  assert.equal(dataRoot.ownership_ref, "EXISTING-REPOSITORY-RETAINS-SOURCE-OWNERSHIP");
});

test("GENESIS and SELFPI remain explicit unverified realities", async () => {
  const registry = JSON.parse(await readFile(path.join(root, registryPath), "utf8"));
  const genesis = registry.nodes.find((node) => node.node_id === "GENESIS-REALITY-UNESTABLISHED");
  const selfpi = registry.nodes.find((node) => node.node_id === "SELFPI-DEVICE-REALITY-UNVERIFIED");
  assert.equal(genesis.source_state, "UNVERIFIED");
  assert.equal(genesis.ownership_ref, "GENESIS-OWNERSHIP-UNESTABLISHED");
  assert.equal(selfpi.source_state, "UNVERIFIED");
  assert.equal(selfpi.ownership_ref, "SELFPI-IDENTITY-OWNERSHIP-UNVERIFIED");
});

test("DATASELF root node binds the exact 10-of-10 hash recontact without promoting custody", async () => {
  const registry = JSON.parse(await readFile(path.join(root, registryPath), "utf8"));
  const node = registry.nodes.find((item) => item.node_id === "DATASELF-ROOT-CUSTODY-RECONCILIATION");
  assert.match(node.artifact, /DATASELF-HASH-RECONTACT-2026-12-22/);
  assert.equal(node.source_custody_ref, "INDEPENDENT-CUSTODIAN-NOT-ASSIGNED");
  assert.equal(node.runtime_state, "NOT_ADMITTED");
});

test("canonical registry follows the current pinned OSOS, social-core, OURSELFD and ODG candidate heads", async () => {
  const registry = JSON.parse(await readFile(path.join(root, registryPath), "utf8"));
  const expected = {
    "OSOS-ROOT": "ec6e6f5fb6fa5b9572b1a34e49891671ac4024d8",
    "OSOS-ADMISSION-LIFECYCLE": "ec6e6f5fb6fa5b9572b1a34e49891671ac4024d8",
    "SOCIAL-CORE-SELFGRAPH": "3f0c2303b3c2d7bab765f0d06c919aa67f4ddd2b",
    "POINTERSELF-RESOLVER": "3f0c2303b3c2d7bab765f0d06c919aa67f4ddd2b",
    "OURSELFD-DAEMON": "f3f8c9024f623a3fd464fc60c0c910841c8382e6",
    "BOOTWITNESS-OBSERVER": "f3f8c9024f623a3fd464fc60c0c910841c8382e6",
    "ALCHEMYGENESIS-GRAPH": "93e47617029d23cf95c2776559026f9a29c9bac6",
    "OURSELF-DISTRIBUTION": "e699d77e7651bca4acd134ea95004f77ba49e557"
  };
  for (const [id, commit] of Object.entries(expected)) {
    const node = registry.nodes.find((item) => item.node_id === id);
    assert.equal(node.source.commit, commit, `stale source pin for ${id}`);
  }
});

test("streaming product remains test-only and provider join cannot promote LIVE", async () => {
  const registry = JSON.parse(await readFile(path.join(root, registryPath), "utf8"));
  const app = registry.nodes.find((node) => node.node_id === "OURSELF-LIVE-APP");
  const media = registry.nodes.find((node) => node.node_id === "OURSELF-LIVE-DAILY-PLUGIN");
  const lifecycle = registry.nodes.find((node) => node.node_id === "OURSELF-LIVE-SESSION-LIFECYCLE");
  assert.equal(app.runtime_state, "NOT_DEPLOYED");
  assert.equal(media.runtime_state, "NOT_PROVISIONED");
  assert.equal(lifecycle.runtime_state, "TEST_ONLY");
  assert.match(lifecycle.role, /provider event never sets LIVE/);
  assert.match(lifecycle.artifact, /bTGNT.*bTGUd999/);
});
