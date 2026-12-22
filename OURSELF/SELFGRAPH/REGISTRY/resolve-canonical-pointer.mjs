import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";

const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

export async function resolveCanonicalPointer({ root, pointerPath = "OURSELF/SELFGRAPH/REGISTRY/ecosystem-pointer.v1.json" } = {}) {
  if (typeof root !== "string" || !path.isAbsolute(root)) throw new TypeError("ABSOLUTE_REGISTRY_ROOT_REQUIRED");
  const pointerBytes = await readFile(path.join(root, pointerPath));
  const pointer = JSON.parse(pointerBytes.toString("utf8"));
  if (pointer.schema !== "ourself.selfgraph.canonical-pointer.v1" || pointer.status !== "ACTIVE_CANDIDATE") throw new Error("CANONICAL_POINTER_NOT_ACTIVE");
  if (typeof pointer.registry_ref !== "string" || !pointer.registry_ref || path.isAbsolute(pointer.registry_ref) || pointer.registry_ref.split(path.sep).includes("..")) throw new Error("CANONICAL_POINTER_PATH_INVALID");
  if (!/^[0-9a-f]{64}$/.test(pointer.registry_sha256 ?? "")) throw new Error("CANONICAL_POINTER_DIGEST_INVALID");
  const registryBytes = await readFile(path.join(root, pointer.registry_ref));
  const actual = sha256(registryBytes);
  if (actual !== pointer.registry_sha256) throw new Error("CANONICAL_REGISTRY_DIGEST_MISMATCH");
  const registry = JSON.parse(registryBytes.toString("utf8"));
  if (registry.registry_id !== pointer.registry_id || registry.revision !== pointer.registry_revision) throw new Error("CANONICAL_POINTER_IDENTITY_MISMATCH");
  return { pointer, registry, registry_sha256: actual, pointer_sha256: sha256(pointerBytes) };
}

export { sha256 };
