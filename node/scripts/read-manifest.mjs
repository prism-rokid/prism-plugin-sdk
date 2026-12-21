import { readFile } from "node:fs/promises";
import Ajv from "ajv/dist/2020.js";
import { parseDocument } from "yaml";

const schema = JSON.parse(await readFile(new URL("../../conformance/manifest.schema.json", import.meta.url), "utf8"));
const validate = new Ajv({ allErrors: true, strict: true }).compile(schema);

export async function readManifest(path) {
  const text = await readFile(path, "utf8");
  const manifest = path.endsWith(".json")
    ? JSON.parse(text)
    : parseDocument(text, { uniqueKeys: true }).toJS();
  if (!validate(manifest)) {
    throw new Error(`invalid manifest: ${JSON.stringify(validate.errors)}`);
  }

  // Hub fills in these defaults before checking managed launch targets.
  const modes = manifest.runtime_modes?.length ? manifest.runtime_modes : [manifest.mode || manifest.transport];
  let hasService = false;
  for (const spec of manifest.managed_launch_specs ?? []) {
    if (spec.shared_window && (spec.app ?? manifest.id) !== manifest.id) {
      throw new Error("shared_window app must match the plugin ID");
    }
    for (const mode of spec.runtime_modes ?? []) {
      if (!modes.includes(mode)) throw new Error(`undeclared managed launch runtime mode: ${mode}`);
    }
    if (spec.kind === "service") {
      if (hasService) throw new Error("managed_launch_specs allows only one service target");
      hasService = true;
    }
  }
  return manifest;
}
