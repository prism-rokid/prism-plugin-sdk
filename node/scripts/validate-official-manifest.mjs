import { readManifest } from "./read-manifest.mjs";

const path = process.argv[2];
if (!path) throw new Error("usage: validate-official-manifest <pluginbridge-plugin.yaml>");

const manifest = await readManifest(path);
if (manifest.schema_version !== 1) {
  throw new Error("official plugin manifest requires schema_version: 1");
}
for (const field of ["plugin_protocol_version", "icon_url", "icon_svg_url"]) {
  if (typeof manifest[field] !== "string" || manifest[field].trim() === "") {
    throw new Error(`official plugin manifest requires ${field}`);
  }
}
