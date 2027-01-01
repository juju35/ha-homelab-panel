// Refresh the two pure functions shared with ha-nas-card. No HA connection or network.
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { strict as assert } from "node:assert";

const root = process.argv[2];
if (!root) throw new Error("Usage: node scripts/sync-nas-logic.mjs ../ha-nas-card [--check]");
const read = file => readFileSync(resolve(root, file), "utf8").replaceAll("\r\n", "\n");
const pkg = JSON.parse(read("package.json"));
assert.equal(pkg.name, "ha-nas-card");
const file = new URL("../custom_components/homelab_panel/frontend/modules/nas.js", import.meta.url);
const original = readFileSync(file, "utf8").replaceAll("\r\n", "\n");
const start = "// BEGIN shared NAS logic";
const end = "// END shared NAS logic";
const from = original.indexOf(start), to = original.indexOf(end);
assert(from >= 0 && to > from);
const sources = ["packages", "arc"].map(name => {
  const text = read(`src/${name}.js`).replace(/^import \{ (?:NO_VALUE|comparePackage) \} from "\.\/(?:entity-discovery|packages)\.js";\n/gm, "")
    .replace(/^export const /gm, "const ").trim();
  assert(!/^(?:export|import) /m.test(text), "Review new dependencies before updating");
  return text;
});
const body = [start, `// juju35/ha-nas-card v${pkg.version} · src/packages.js and src/arc.js · see scripts/sync-nas-logic.mjs`,
  "/*\n" + read("LICENSE").trim() + "\n*/", ...sources, ""].join("\n\n");
const next = original.slice(0, from) + body + original.slice(to);
if (process.argv.includes("--check")) assert(next === original, "NAS logic differs from the reference checkout");
else writeFileSync(file, next);
