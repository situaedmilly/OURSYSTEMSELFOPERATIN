# REVERSELF new-build continuity track v0.2

The unresolved historical Windows ARM64 VM payload remains a separate forensic-preservation matter. It is not a prerequisite for creating a new, independently identified Windows ARM64 build.

DATASELF manifest `REVERSELF-WINARM64-GENESIS-002` declares the new-build component graph without asserting that payload bytes exist. The new build has no inherited VM UUID, disk, firmware variables, QEMU installation, UTM bundle, or broker authority. Its identity and lineage are independent of the historical VM.

The new-build track advances through its own gates:

1. Component and dependency declaration.
2. Runtime and firmware selection/pinning.
3. New disk and configuration materialization.
4. Exact-byte hashing and canonical DATASELF envelopes.
5. Transition-journal verification.
6. Storage durability, replication, and independent custody.
7. Scoped boot authority/admission.
8. Isolated boot, observation, recontact, and independent witness.

A missing historical payload does not block steps 1–6 of the new-build declaration. Conversely, a valid manifest does not make the new VM boot-ready. No disk creation, QEMU installation, boot, restoration, or broker activity is authorized by this document.
