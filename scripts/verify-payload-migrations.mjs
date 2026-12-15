import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { stripVTControlCharacters } from "node:util";

const base = process.argv[2];
if (!/^[a-f0-9]{40}$/.test(base)) {
  console.error("Expected the default branch commit SHA.");
  process.exit(1);
}

// Compare with the PR's merge base so newer migrations on main are not
// mistaken for migrations introduced by the selected PR.
const addedFiles = execFileSync("git", [
  "diff", "--diff-filter=A", "--no-renames", "--no-relative", "--name-only", "-z",
  `${base}...HEAD`, "--", ":(top)client/src/cms/migrations/",
], { encoding: "utf8" }).split("\0");

const expected = addedFiles
  .map((file) => /^client\/src\/cms\/migrations\/([^/]+)\.[jt]s$/.exec(file)?.[1])
  .filter((name) => name && name !== "index")
  .map((name) => name.split(".")[0]);

const output = stripVTControlCharacters(readFileSync(0, "utf8"));
const statuses = new Map();
for (const line of output.split("\n")) {
  const row = /^\s*│\s*([^│]+?)\s*│[^│]*│\s*(Yes|No)\s*│\s*$/.exec(line);
  if (row) statuses.set(row[1], row[2]);
}

const missing = expected.filter((name) => !statuses.has(name));
const pending = [...statuses].filter(([, status]) => status !== "Yes").map(([name]) => name);
if (missing.length) console.error(`Migrations missing from Payload status: ${missing.join(", ")}`);
if (pending.length) console.error(`Migrations still pending: ${pending.join(", ")}`);
if (statuses.size === 0 || missing.length || pending.length) {
  console.error("Could not verify that all Payload migrations are applied.");
  process.exit(1);
}

console.log("Verified all Payload migrations, including those added by the PR.");
