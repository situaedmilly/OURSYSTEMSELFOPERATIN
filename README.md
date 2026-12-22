# OURSYSTEMSELFOPERATIN · OSOS

Candidate OSOS root repository. This repository is under architectural formation; its existence and contents do not, by themselves, establish constitutional ratification, owner binding, implementation authority, or runtime conformance.

## Proposed operating relationship

- OSOS: constitutional operating relationship and governance root.
- OURSELF: realized operating architecture operating within those constitutional conditions.
- CHAMBOXREALITY: bounded reality model and boot lifecycle.
- THIRDEYE / SELFTELLIGENCE: evidence-grounded discovery, discernment, and compilation.
- SELFGRAPH: canonical topology references plus isolated session-specific executable graphs.
- SELFMOATS: independently governed boundary and crossing protocols.
- ACTIMANIRUN: bounded reality-to-matter execution.
- REALISELF, MODELSELFWITNESS, and RECONTACT: realization, independent evaluation, and recoverable continuity.

## Current branch status

The architecture under OURSELF/ is a proposed v0.1 contract family. It is not a ratified constitutional amendment and does not supersede the historical OURSELF-OS-2051 constitution. The main branch remains unchanged by this proposal branch.

## First implementation boundary

A fresh CHAMBOXREALITY may boot in observation-only mode. Execution remains disabled until constitutional, reality, compilation, execution, and reconciliation gates each pass with current evidence. Unknown, missing, expired, or contradictory evidence fails closed.

## Contract map

- OURSELF/CHAMBOXREALITY/BOOT/ — reality identity and boot lifecycle.
- OURSELF/THIRDEYE/ — SELFTELLIGENCE discovery and cognition boundaries.
- OURSELF/SELFGRAPH/ — session graph schema and ACTIMANIRUN interface.
- OURSELF/SELFGRAPH/REGISTRY/ — candidate canonical ecosystem registry, SHA-256-bound pointer, separate source-custody and subsystem-ownership registers, dependency graph, and fail-closed pointer resolver. The registry is explicitly not ratified and does not elevate any runtime.
- OURSELF/SELFMOATS/ — cross-reality crossing controls.
- CONFORMANCE/ — executable invariants and launch gates.

The branch is an architecture proposal, not proof that a runtime has launched.

## Runtime storage symmetry

The proposed OSOS storage contract is `OURSELF/STORAGE/RUNTIME-SYMMETRY-CONSTITUTIONAL-CONTRACT-v0.1.md`. It establishes semantic storage symmetry across platform-specific runtimes while preserving distinct identity, authority, jurisdiction, custody, durability, and witness boundaries. It is a proposal only; it does not ratify itself or provision storage.

## OSOS OURSELFd admission service candidate

**Disposition: candidate implementation only. The OSOS↔OURSELFd contract remains proposed and unratified. No production authority is established.**

`OSOS/ADMISSION/runtime/decision-service.js` implements a bounded, test-only decision-service core:

- exact-shape request validation and `ourselfd.sel-mcp` audience pinning;
- principal/client, issuer/key, policy-version, capability, operation, and validity checks;
- fail-closed revocation-status binding and freshness checks;
- Ed25519 decision-envelope signing with the contract domain separator;
- exact-request idempotent recontact and conflicting idempotency rejection;
- append-confirmation requirement before returning a decision;
- independent signature and request-scope verification helper.

## Safety boundary

The module refuses to construct unless `mode: "TEST_ONLY"` is explicit. Tests use ephemeral Ed25519 keys. `createInMemoryDecisionJournalForTests()` is process-local and non-durable. A separate file-backed test-only candidate demonstrates local fsync, hash-chain integrity and process-crash recovery, but remains plaintext, single-process and same-host; neither journal is production custody or an independent replica. The revocation callback is an injected test boundary, not an authenticated production source. This module is not an HTTP service, does not enroll principals, does not establish trust-root custody, does not issue production authority, and does not dispatch or actuate anything.

No production root or subordinate key is generated or stored here. Do not connect this candidate to OURPROCESSORSELF or the Pi executor.

## Six-stage lifecycle separation

`OSOS/ADMISSION/LIFECYCLE/` defines a test-only event contract for AUTHORITY, AUTHORIZATION, ADMISSION, ACTUATION, EFFECT and WITNESS. Each stage has its own event ID, issuer, control domain, evidence digest and exact parent lineage. A partial prefix is valid but incomplete; later-stage receipts cannot fill a missing earlier stage. The validator checks declared separation and lineage only; it does not create production authority, actuate operations, prove effects, or cryptographically prove witness independence. The file-backed journal candidate is covered by exact-recontact, tamper-detection, private-file-mode and child-process SIGKILL-after-fsync tests; it does not provide multi-process atomicity, independent custody, or power-loss proof.

Run the complete local suite with:

```sh
npm test
```

## Verification

Run:

```sh
node --test OSOS/ADMISSION/test/decision-service.test.js
```

The contract and JSON Schemas in this directory remain the interface reference. Production work still requires ratification, independently pinned trust registry, controlled root/subordinate key ceremony, governance-enrolled principal/client binding, authenticated revocation, durable decision and replay custody, independent verification, and separately authorized runtime integration.
