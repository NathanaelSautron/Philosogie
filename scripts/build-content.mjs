// Compile content/**/*.md en data/*.json et vérifie la structure.
// Usage : node scripts/build-content.mjs [--check]   (--check : échoue si data/ n'est pas à jour)
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CHECK = process.argv.includes("--check");
const errors = [];

const HIST = ["enjeu", "recit", "idees", "confusion", "dissertation", "auteurs", "lire", "cartes", "qcm"];
const EX = ["definition", "mots", "probleme", "theses", "exemples", "sujets", "piege"];
const AUT = ["question", "these", "concepts", "argument", "exemple", "usage", "contresens", "objection", "lire", "notions", "cartes"];
const FILES = [
  { src: "philo/histoire", section: "philo", vue: "histoire", required: HIST },
  { src: "philo/terminale", section: "philo", vue: "terminale", required: [...EX, "psycho"] },
  { src: "philo/prepa", section: "philo", vue: "prepa", required: [...EX, "psycho"] },
  { src: "philo/auteurs", section: "philo", vue: "auteurs", required: [...AUT, "citation"] },
  { src: "psycho/histoire", section: "psycho", vue: "histoire", required: HIST },
  { src: "psycho/themes", section: "psycho", vue: "themes", required: [...EX, "philo"] },
  { src: "psycho/experiences", section: "psycho", vue: "experiences", required: ["protocole", "resultat", "montre", "limite", "notions", "phrase"] },
  { src: "psycho/auteurs", section: "psycho", vue: "auteurs", required: AUT },
  { src: "methode/lecons", section: "methode", vue: "lecons", required: ["essentiel", "lecon", "exercice"] }
];

const slugify = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/œ/g, "oe").trim().replace(/[^a-z0-9]+/g, "-");
// Typographie française : apostrophes courbes, espaces insécables.
export const typo = s => s
  .replace(/'/g, "’").replace(/\.\.\./g, "…")
  .replace(/« /g, "«\u00a0").replace(/ »/g, "\u00a0»").replace(/ ([;:?!%])/g, "\u00a0$1");

function parseFile(def) {
  const file = path.join(ROOT, "content", def.src + ".md");
  const fail = msg => errors.push(`content/${def.src}.md : ${msg}`);
  const entries = readFileSync(file, "utf8").replace(/\r/g, "").split(/^# /m).slice(1).map(block => {
    const [head, ...rest] = block.split("\n");
    const [id, titre, sous] = head.split("::").map(x => x.trim());
    const e = { id, titre: typo(titre || ""), sous: typo(sous || "") };
    rest.join("\n").split(/^## /m).slice(1).forEach(f => {
      const nl = f.indexOf("\n");
      const key = f.slice(0, nl).trim();
      if (key in e) fail(`${id} : champ « ${key} » en double`);
      e[key] = f.slice(nl + 1).trim();
    });
    if (!/^[a-z0-9-]+$/.test(id)) fail(`identifiant invalide « ${id} »`);
    if (!titre || !sous) fail(`${id} : l'en-tête doit être « # id :: Titre :: Sous-titre »`);
    def.required.forEach(k => { if (!e[k]) fail(`${id} : champ « ${k} » manquant`); });
    Object.keys(e).forEach(k => { if (!["id", "titre", "sous", "citation", "philo", "psycho", ...def.required].includes(k)) fail(`${id} : champ inconnu « ${k} »`); });

    ["auteurs", "notions"].forEach(k => { if (e[k]) e[k] = e[k].split(",").map(slugify); });
    if (e.cartes) e.cartes = e.cartes.split("\n").filter(Boolean).map(l => {
      const [q, r] = l.split(" => ");
      if (!r) fail(`${id} : carte sans « => » : ${l}`);
      return { q: typo(q), r: typo(r || "") };
    });
    if (e.qcm) e.qcm = e.qcm.split(/^\? /m).slice(1).map(b => {
      const lines = b.trim().split("\n");
      const opts = lines.filter(l => /^[+-] /.test(l));
      const good = opts.filter(l => l[0] === "+").length;
      const exp = lines.find(l => l.startsWith("> "));
      if (good !== 1 || opts.length < 3 || !exp) fail(`${id} : QCM mal formé : ${lines[0]}`);
      return { q: typo(lines[0]), o: opts.map(l => typo(l.slice(2))), a: opts.findIndex(l => l[0] === "+"), e: typo((exp || "").slice(2)) };
    });
    if (e.exemples) e.exemples = e.exemples.split(/^### /m).slice(1).map(b => {
      const [t, ...ls] = b.trim().split("\n");
      const get = k => { const l = ls.find(x => x.startsWith(k + " : ")); if (!l) fail(`${id} : exemple « ${t} » sans « ${k} : »`); return typo((l || "").slice(k.length + 3)); };
      return { t: typo(t), fait: get("Fait"), montre: get("Montre"), limite: get("Limite") };
    });
    if (e.sujets) e.sujets = e.sujets.split("\n").map(l => typo(l.replace(/^- /, "")));
    if (e.citation) {
      const [t, s] = e.citation.split(" | ");
      if (!s) fail(`${id} : citation sans source (« texte | source »)`);
      e.citation = { t: typo(t), s: typo(s || "") };
    }
    Object.keys(e).forEach(k => { if (typeof e[k] === "string" && k !== "id") e[k] = typo(e[k]); });
    return e;
  });
  const ids = entries.map(e => e.id);
  ids.forEach((x, i) => { if (ids.indexOf(x) !== i) fail(`identifiant en double « ${x} »`); });
  return entries;
}

const data = Object.fromEntries(FILES.map(d => [d.src, parseFile(d)]));

// Liens croisés : auteurs, notions, expériences.
const ref = (def, e) => ({ s: def.section, v: def.vue, id: e.id, t: e.titre });
const defOf = src => FILES.find(f => f.src === src);
const notionIds = new Set(data["philo/terminale"].map(e => e.id));
const auteurs = ["philo/auteurs", "psycho/auteurs"].flatMap(src => data[src].map(e => ({ e, r: ref(defOf(src), e), nom: e.titre.split(" ").pop() })));
const nameRe = nom => new RegExp(`(?<!\\p{L})${nom}(?!\\p{L})`, "u");

for (const def of FILES) for (const e of data[def.src]) {
  (e.notions || []).forEach(n => { if (!notionIds.has(n)) errors.push(`content/${def.src}.md : ${e.id} : notion inconnue « ${n} »`); });
  (e.auteurs || []).forEach(a => { if (!data[`${def.section}/auteurs`].some(x => x.id === a)) errors.push(`content/${def.src}.md : ${e.id} : auteur inconnu « ${a} »`); });
  const liens = [];
  const add = r => { if (!liens.some(x => x.s === r.s && x.v === r.v && x.id === r.id)) liens.push(r); };
  if (e.notions) e.notions.forEach(n => { const t = data["philo/terminale"].find(x => x.id === n); if (t) add(ref(defOf("philo/terminale"), t)); });
  if (e.auteurs) e.auteurs.forEach(a => { const t = data[`${def.section}/auteurs`].find(x => x.id === a); if (t) add(ref(defOf(`${def.section}/auteurs`), t)); });
  if (e.theses) {
    auteurs.filter(a => nameRe(a.nom).test([e.theses, e.piege, e.psycho, e.philo, ...e.exemples.flatMap(x => [x.t, x.fait, x.limite])].join(" "))).forEach(a => add(a.r));
    if (def.src === "philo/terminale") {
      auteurs.filter(a => a.e.notions.includes(e.id)).forEach(a => add(a.r));
      data["psycho/experiences"].filter(x => x.notions.map(slugify).includes(e.id)).forEach(x => add(ref(defOf("psycho/experiences"), x)));
    }
  }
  e.liens = liens;
}

if (errors.length) { console.error(`Contenu : ${errors.length} erreur(s)\n  ` + errors.join("\n  ")); process.exit(1); }

const typoDeep = v => typeof v === "string" ? typo(v) : Array.isArray(v) ? v.map(typoDeep) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, typoDeep(x)])) : v;
const outputs = FILES.map(d => [`${d.section}/data/${d.vue}.json`, data[d.src]]);
for (const n of ["plans", "comparer", "ordre"]) outputs.push([`methode/data/${n}.json`, typoDeep(JSON.parse(readFileSync(path.join(ROOT, `content/methode/${n}.json`), "utf8")))]);
const stats = Object.fromEntries(FILES.map(d => [d.src, data[d.src].length]));
const count = (sec, k) => FILES.filter(f => f.section === sec).flatMap(f => data[f.src]).reduce((n, e) => n + (e[k] || []).length, 0);
["philo", "psycho"].forEach(s => { stats[`${s}/cartes`] = count(s, "cartes"); stats[`${s}/qcm`] = count(s, "qcm"); });
outputs.push(["shared/stats.json", stats]);

let stale = 0;
for (const [rel, val] of outputs) {
  const file = path.join(ROOT, rel), txt = JSON.stringify(val, null, 1) + "\n";
  if (CHECK) { if (!existsSync(file) || readFileSync(file, "utf8") !== txt) { stale++; console.error(`${rel} n'est pas à jour : lance « npm run content ».`); } }
  else writeFileSync(file, txt);
}
if (stale) process.exit(1);
console.log("Contenu OK :", Object.entries(stats).map(([k, v]) => `${k} ${v}`).join(" · "));
