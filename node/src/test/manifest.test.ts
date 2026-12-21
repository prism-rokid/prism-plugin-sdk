import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = new URL("../../../../../", import.meta.url);
const base = JSON.parse(readFileSync(new URL("conformance/manifest.valid.json", root), "utf8"));
const shared = { kind: "desktop-app", shared_window: "chatgpt-single-window-v2" };

function validate(specs: object[], official = false, yaml?: string) {
  const dir = mkdtempSync(join(tmpdir(), "sdk-manifest-"));
  try {
    const path = join(dir, yaml ? "manifest.yaml" : "manifest.json");
    writeFileSync(path, yaml ?? JSON.stringify({ ...base, runtime_modes: ["desktop"], managed_launch_specs: specs }));
    const script = official ? "validate-official-manifest.mjs" : "validate-manifest.mjs";
    const result = spawnSync(process.execPath, [fileURLToPath(new URL("node/scripts/" + script, root)), path], { encoding: "utf8" });
    if (result.error) throw result.error;
    return result;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test("both manifest checks accept the default app and require shared window ownership", () => {
  for (const official of [false, true]) {
    const valid = validate([shared], official);
    assert.equal(valid.status, 0, valid.stderr);
    const mismatch = validate([{ ...shared, app: "another-agent" }], official);
    assert.equal(mismatch.status, 1);
    assert.match(mismatch.stderr, /shared_window app must match/);
  }
});

test("managed launch specs follow Hub runtime, readiness and command constraints", () => {
  const service = { kind: "service", start: ["./server"], ready: "exit_ok" };
  const valid = validate([{ ...shared, app: base.id, ready: "probe", runtime_modes: ["desktop"] }, service]);
  assert.equal(valid.status, 0, valid.stderr);
  for (const specs of [
    [{ ...shared, ready: "exit_ok" }],
    [{ ...shared, runtime_modes: ["other"] }],
    [{ ...shared, start: ["./server"] }],
    [{ ...service, shared_window: shared.shared_window, ready: "probe" }],
    [{ ...service, stop: ["stop; exit"] }],
    [service, service],
  ]) {
    const invalid = validate(specs);
    assert.equal(invalid.status, 1, JSON.stringify(specs));
    assert.match(invalid.stderr, /invalid manifest|undeclared managed launch|only one service/);
  }
});

test("both manifest checks reject duplicate YAML keys before validating the final value", () => {
  const yaml = Object.entries(base).map(([key, value]) => `${key}: ${JSON.stringify(value)}`).join("\n");
  for (const official of [false, true]) {
    const result = validate([], official, `id: another-agent\n${yaml}\n`);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Map keys must be unique/);
  }
});
