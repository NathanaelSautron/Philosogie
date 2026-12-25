// Vérifie qu'aucun livre ni extrait de livre ne se trouve dans ce dépôt public.
// 1. Aucun fichier PDF ou EPUB suivi par git.
// 2. Aucune suite de 10 mots commune entre content/ et les livres de ../philo-psycho-sources (si le dossier est présent),
//    hors citations courtes signalées par des guillemets.
// Usage : node scripts/check-no-source.mjs [dossier-des-sources]
import { execFile, execFileSync } from "node:child_process";
import { promisify } from "node:util";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.resolve(process.argv[2] || path.join(ROOT, "..", "philo-psycho-sources", "livres"));
const N = 10;
const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(e => e.name === ".git" ? [] : e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const words = t => t.normalize("NFKC").toLowerCase().replace(/-\n\s*/g, "").match(/[\p{L}\p{N}]+/gu) || [];
const grams = w => Array.from({ length: Math.max(0, w.length - N + 1) }, (_, i) => w.slice(i, i + N).join(" "));

const bad = execFileSync("git", ["ls-files", "-co", "--exclude-standard"], { cwd: ROOT, encoding: "utf8" }).split("\n").filter(f => /\.(pdf|epub|mobi|azw3?|djvu|docx?)$/i.test(f));
if (bad.length) { console.error("Livres présents dans le dépôt :\n  " + bad.join("\n  ")); process.exit(1); }
if (!existsSync(SRC)) { console.log("Aucun livre dans le dépôt. Comparaison des textes ignorée : sources absentes ici."); process.exit(0); }

const mine = new Map();
for (const f of walk(path.join(ROOT, "content"))) for (const g of grams(words(readFileSync(f, "utf8").replace(/«[^»]*»/g, " \u2022 ")))) mine.set(g, path.relative(ROOT, f));
// Index par les deux premiers mots : on ne construit une suite que si elle peut correspondre.
const debuts = new Set([...mine.keys()].map(g => g.split(" ", 2).join(" ")));
const run = promisify(execFile);
const hits = [];
const tmp = mkdtempSync(path.join(tmpdir(), "src-"));
let read = 0;
await Promise.all(walk(SRC).map(async (f, id) => {
  let txt;
  if (/\.pdf$/i.test(f)) txt = (await run("pdftotext", ["-q", f, "-"], { maxBuffer: 1 << 28, encoding: "utf8" })).stdout;
  else if (/\.epub$/i.test(f)) {
    // EPUB = archive zip de fichiers XHTML
    const d = path.join(tmp, String(id));
    await run("unzip", ["-q", "-o", f, "-d", d]);
    txt = walk(d).filter(x => /\.x?html?$/i.test(x)).map(x => readFileSync(x, "utf8").replace(/<[^>]+>/g, " ")).join(" ");
  } else return;
  read++;
  const w = words(txt);
  if (w.length < 2000) console.warn(`Peu de texte lisible dans ${path.basename(f)} (${w.length} mots).`);
  for (let i = 0; i + N <= w.length; i++) {
    if (!debuts.has(w[i] + " " + w[i + 1])) continue;
    const g = w.slice(i, i + N).join(" ");
    if (mine.has(g)) hits.push(`${mine.get(g)} ↔ ${path.basename(f)} : ${g}`);
  }
}));
rmSync(tmp, { recursive: true, force: true });
if (hits.length) { console.error(`${hits.length} suite(s) de ${N} mots commune(s) :\n  ` + [...new Set(hits)].slice(0, 40).join("\n  ")); process.exit(1); }
console.log(`Aucun extrait : ${mine.size} suites de ${N} mots comparées à ${read} livres.`);
