import { readManifest } from "./read-manifest.mjs";

const path = process.argv[2];
if (!path) throw new Error("usage: npm run validate-manifest -- <manifest.json|manifest.yaml>");
await readManifest(path);
