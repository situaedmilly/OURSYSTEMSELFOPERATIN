# OSOS DATASELF admission service candidate

This is a separate audience and policy package. It does not modify or reuse the `ourselfd.sel-mcp` candidate. Its current state is PROPOSED / NOT RATIFIED / NOT DEPLOYED. The governance instrument and policy are the source artifacts for the future OSOS ratification process.

The package is not production authority. Production activation requires a valid OSOS ratification event, independently accepted role appointments, hardware-backed decision/status signers under separate custody, out-of-band trust-root pins, an authenticated mTLS endpoint, independently replicated durable journal, monotonic revocation checkpoint, and independent verification. No production key or principal is created by the repository.


## Service implementation boundary

`runtime/dataself-admission-service-v1.mjs` provides the DATASELF-only decision/status service core and optional HTTPS mTLS adapter. The service accepts externally injected principal/authority registries, policy evaluator, append-only decision journal, and two signer adapters. Signers must be backed by distinct, independently custodied HSM/KMS boundaries; private keys are not loaded by this module. The HTTPS listener does not start on import and requires explicit TLS server identity, CA trust, and a client-certificate identity resolver. Decision/status recontact is restricted to the authenticated principal bound to the transition actor.

The service core is not yet connected to a production registry, HSM, replicated journal, revocation checkpoint store, or deployed endpoint. Its tests use ephemeral in-memory fixtures and keys only.
