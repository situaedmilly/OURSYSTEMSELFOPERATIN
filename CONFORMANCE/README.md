# Conformance fixtures

The files under fixtures/ are structural test inputs only. Their syntactically valid SHA-256 values are sentinel values unless a fixture explicitly identifies a recontactable evidence source and a matching digest. They are not live host measurements, model inference receipts, authority grants, admission decisions, execution receipts, or effect witnesses.

The session graph tests validate the stated invariants for the tested inputs. Passing tests does not certify a platform, constitutional ratification, production launch, or any untested adapter.

## Local schema-conformance implementation candidate

The local branch `selttelligence/chamboxreality-schema-conformance-v0.1` now binds `validate-session-selfgraph.mjs` directly to `session-selfgraph.schema.v0.1.json`. The validator checks the schema keywords currently used by that file and fails closed if a future schema introduces an unsupported keyword; it is not represented as a complete JSON Schema 2020-12 implementation.

The focused local suite completed **15/15 passing**. Coverage includes the observation-only fixture, authority/execution isolation, exact authority/admission requirements, schema version, unknown properties, nested types/enums, strict date-time validation, and receipt-to-transition binding.

This is a local candidate branch only. It has not been pushed, merged, or deployed. The fixture remains structural test input, not live reality evidence.
