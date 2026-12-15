import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("./verify-payload-migrations.mjs", import.meta.url));
const existing = "20261105_212538_initial_payload";
const added = "20261214_170000_new_collection";
const upstream = "20261213_000000_upstream";
const header = "│ Name │ Batch │ Ran │";
const row = (name, status = "Yes") => `│ ${name} │ 1 │ ${status} │`;

test("verifies the migration IDs added by the pinned PR", async (t) => {
  const cwd = mkdtempSync(join(tmpdir(), "payload-migration-status-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const git = (...args) => execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
  const migrationDir = join(cwd, "client", "src", "cms", "migrations");
  const addFile = (name) => writeFileSync(join(migrationDir, name), "");
  const commit = (message) => {
    git("add", ".");
    git("-c", "user.name=Test", "-c", "user.email=test@example.org", "commit", "-qm", message);
    return git("rev-parse", "HEAD");
  };

  git("init", "-q");
  mkdirSync(migrationDir, { recursive: true });
  addFile(`${existing}.ts`);
  const branchPoint = commit("Initial migration");
  addFile(`${upstream}.ts`);
  const base = commit("Upstream-only migration");
  git("checkout", "-qb", "pr", branchPoint);
  addFile(`${added}.ts`);
  addFile(`${added}.json`);
  addFile("index.ts");
  commit("PR migration");

  const verify = (...lines) => spawnSync(process.execPath, [script, base], {
    cwd: join(cwd, "client"),
    input: [header, ...lines].join("\n"),
    encoding: "utf8",
  });

  await t.test("accepts applied migrations and ignores snapshots and upstream-only files", () => {
    const result = verify(row(existing), `\x1b[32m${row(added)}\x1b[0m`);
    assert.equal(result.status, 0, result.stderr);
  });

  await t.test("rejects a status table that only lists earlier migrations", () => {
    const result = verify(row(existing));
    assert.equal(result.status, 1);
    assert.match(result.stderr, new RegExp(`missing from Payload status: ${added}`));
  });

  await t.test("rejects a newly added migration that did not run", () => {
    const result = verify(row(existing), row(added, "No"));
    assert.equal(result.status, 1);
    assert.match(result.stderr, new RegExp(`still pending: ${added}`));
  });

  await t.test("rejects an older migration that is still pending", () => {
    const result = verify(row(existing, "No"), row(added));
    assert.equal(result.status, 1);
    assert.match(result.stderr, new RegExp(`still pending: ${existing}`));
  });
});
