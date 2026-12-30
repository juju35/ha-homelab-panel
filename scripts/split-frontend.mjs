// Splits the translations of the integration's frontend files (scripts/i18n-split.mjs): English stays in each
// file, every other language goes to `<file>.i18n.<lang>.js` next to it. The release runs it before building the
// zip, so the repository keeps every language in the sources; with --check it splits a copy and changes nothing.
// Only the views of frontend/modules/ carry their languages (the panel reads frontend/i18n/). A split view exports
// languageReady(language), which the panel waits for before it creates it (src/homelab-panel/modules.js).
// Usage: node scripts/split-frontend.mjs [--check]
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { splitI18n } from "./i18n-split.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const integration = `${root}custom_components/homelab_panel`;
const { version } = JSON.parse(readFileSync(`${integration}/manifest.json`, "utf8"));
const check = process.argv.includes("--check");
const source = `${integration}/frontend/modules`;
const dir = check ? mkdtempSync(`${tmpdir()}/split-frontend-`) : source;
if (check) cpSync(source, dir, { recursive: true });

const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
try {
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".js") && !f.includes(".i18n."))) {
    const stem = file.replace(/\.js$/, "");
    for (const f of readdirSync(dir)) if (f.startsWith(`${stem}.i18n.`)) rmSync(`${dir}/${f}`);
    const code = readFileSync(`${dir}/${file}`, "utf8");
    const r = splitI18n(code, { stem, version, outDir: dir, module: true });
    if (!r.tables) {
      console.log(`${file}: no translation table to split`);
      continue;
    }
    const ns = `__i18n_${stem.replace(/[^\w$]/g, "_")}`;
    writeFileSync(`${dir}/${file}`, `${r.code}\nexport const languageReady = ${ns}.languageReady;\n`);
    console.log(`${file}: ${r.tables} tables split into ${r.langs.length} language files, ${kb(code.length)} → ${kb(r.code.length)}`);
  }
} finally {
  if (check) rmSync(dir, { recursive: true, force: true });
}
