// Parcours complet dans Chromium : chaque fiche, chaque atelier, sur ordinateur et téléphone.
// Nécessite Playwright. Usage : npm run e2e [-- --captures]
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { createStaticServer } from "./serve.mjs";
let pw;
try { pw = createRequire(import.meta.url)("playwright"); } catch { pw = createRequire(execSync("npm root -g").toString().trim() + "/")("playwright"); }
const shots = process.argv.includes("--captures");
if (shots) mkdirSync("captures", { recursive: true });

const server = createStaticServer().listen(0);
const base = process.env.SITE || `http://localhost:${server.address().port}`;
const browser = await pw.chromium.launch();
const errors = [];
const ok = (c, m) => { if (!c) errors.push(m); };

async function open(viewport) {
  const ctx = await browser.newContext({ viewport });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  const page = await ctx.newPage(); page.setDefaultTimeout(8000);
  page.on("pageerror", e => errors.push(`${page.url()} : ${e.message}`));
  page.on("response", r => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
  return page;
}
const overflow = p => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const snap = (p, n) => shots ? p.screenshot({ path: `captures/${n}.png` }) : null;

async function sections(sec) {
  const p = await open({ width: 390, height: 844 });
  await p.goto(`${base}/${sec}/`); await p.waitForSelector(".pp-homerow");
  await snap(p, `${sec}-accueil-mobile`);
  const urls = await p.$$eval(".pp-index a", a => a.map(x => x.getAttribute("href")));
  const links = new Set();
  for (const u of urls) {
    await p.evaluate(h => { location.hash = h; }, u);
    await p.waitForFunction(() => document.querySelector(".fp-view:not(.hidden) .pp-entry"));
    const r = await p.evaluate(() => { const v = document.querySelector(".fp-view:not(.hidden)"); return { hash: location.hash, t: v.querySelector("h1").textContent, txt: v.innerText, w: document.documentElement.scrollWidth - innerWidth, l: [...v.querySelectorAll(".pp-links a")].map(a => a.getAttribute("href")) }; });
    ok(r.hash === u && r.t, `${sec}${u} : fiche absente`);
    ok(r.w <= 0, `${sec}${u} : débordement de ${r.w}px`);
    ok(!/undefined|\*\*|\[object/.test(r.txt), `${sec}${u} : rendu brut`);
    r.l.forEach(x => links.add(x.startsWith("#") ? `${sec}/${x}` : x.replace("../", "")));
  }
  await p.context().close();
  return { urls: urls.map(u => `${sec}/${u}`), links: [...links] };
}

async function interactions() {
  const p = await open({ width: 1280, height: 860 });
  await p.goto(base); await snap(p, "accueil");
  await p.click('#demo [data-n="3"]'); ok(/interrogation/.test(await p.textContent("#note")), "accueil : annotation");
  await p.goto(`${base}/philo/#/auteurs/kant`); await p.waitForSelector(".fp-view:not(.hidden) .pp-entry"); await snap(p, "kant");
  await p.fill('[data-note="mots"]', "Ma thèse <b>test</b>"); await p.click("#pp-done"); await p.reload(); await p.waitForSelector(".fp-view:not(.hidden) .pp-entry");
  ok(await p.inputValue('[data-note="mots"]') === "Ma thèse <b>test</b>", "carnet : note perdue");
  ok(/1 \/ /.test(await p.textContent("#shell-progress-text")), "progression non mise à jour");
  await p.click('[data-view="carnet"]'); ok(/<b>test/.test(await p.innerText("#view-carnet")), "carnet : note non affichée ou non échappée");
  await p.click('.fp-nav-btn[data-view="terminale"]'); ok((await p.locator("#view-terminale .pp-list li:visible").count()) === 17, "terminale : 17 notions");
  await snap(p, "terminale");
  await p.fill("#view-terminale .pp-filter input", "Guernica"); ok((await p.locator("#view-terminale .pp-list li:visible").count()) === 1, "filtre");
  await p.goBack(); ok(/carnet/.test(p.url()), "bouton retour");
  await p.click("#shell-search-desktop"); await p.fill("#fp-search-input", "promethee"); await p.click(".fp-search-hit"); await p.waitForSelector(".fp-view:not(.hidden) .pp-entry");
  await p.click('[data-view="cartes"]'); await p.click("#fc-flip-btn"); await p.click('.fc-rate-btn[data-r="3"]'); await snap(p, "cartes");
  await p.click('[data-view="qcm"]'); await snap(p, "qcm");
  await p.click('[data-mode="qui"]'); await p.waitForSelector(".qz-option"); await p.keyboard.press("1"); await snap(p, "qcm-question");
  for (let i = 0; i < 14; i++) { await p.keyboard.press("Enter"); await p.keyboard.press("1"); }
  await p.keyboard.press("Enter"); await p.waitForSelector("#qz-casino-card"); await snap(p, "qcm-bilan");
  await p.goto(`${base}/philo/#/prepa/progres`); await p.waitForSelector(".fp-view:not(.hidden) .pp-entry"); await snap(p, "progres");
  await p.click(".fp-view:not(.hidden) .pp-subjects a"); await p.waitForSelector(".pp-marks"); ok(await p.inputValue("#sj") === "Le progrès est-il un mythe\u00a0?", "lien vers l'atelier : sujet transmis"); await snap(p, "analyser");
  await p.fill("#sj", '<img src=x onerror=alert(1)> est-il vrai ?'); await p.click(".pp-ask button"); ok(!(await p.$("#out img")), "injection HTML");
  await p.goto(`${base}/methode/#/atelier/paragraphe`); await p.waitForSelector(".pp-build");
  for (const k of ["idee", "explication", "reference", "exemple", "analyse", "utilite"]) await p.fill(`[data-f="${k}"]`, `Texte de ${k} assez long pour compter.`);
  ok(/six temps sont là/.test(await p.textContent(".pp-checks")), "paragraphe complet"); await snap(p, "paragraphe");
  await p.goto(`${base}/methode/#/atelier/plan`); for (let i = 0; i < 8; i++) { await p.click('[data-k="dialectique"]'); await p.click(".pp-answer button"); }
  ok(/sur 8/.test(await p.textContent("#pl")), "atelier plan");
  await p.goto(`${base}/methode/#/atelier/ordre`); await p.waitForSelector(".pp-order");
  const ordre = await (await p.request.get(`${base}/methode/data/ordre.json`)).json();
  for (const [, t] of ordre[0].blocs) await p.locator(".pp-order").first().getByRole("button", { name: t, exact: true }).click();
  ok(/complet/.test(await p.locator(".pp-msg").first().textContent()), "atelier ordre");
  await p.context().close();

  const m = await open({ width: 390, height: 844 });
  await m.goto(base); ok(await overflow(m) <= 0, "accueil : débordement"); await snap(m, "accueil-mobile");
  await m.goto(`${base}/methode/`); await m.waitForSelector(".pp-list");
  for (const u of [...await m.$$eval(".pp-list a", a => a.map(x => x.getAttribute("href"))), "#/atelier", "#/atelier/analyser", "#/atelier/comparer", "#/atelier/plan", "#/atelier/paragraphe", "#/atelier/ordre"]) {
    await m.evaluate(h => { location.hash = h; }, u); await m.waitForTimeout(40);
    ok(await overflow(m) <= 0, `methode${u} : débordement`);
    ok(!/undefined|\*\*/.test(await m.innerText("main")), `methode${u} : rendu brut`);
    if (u.endsWith("paragraphe") || u.endsWith("plans") || u.endsWith("ponctuation")) await snap(m, "methode-" + u.replace(/\W+/g, "-"));
  }
  await m.emulateMedia({ colorScheme: "dark" }); await m.goto(`${base}/psycho/#/experiences/milgram-obeissance`); await m.waitForSelector(".fp-view:not(.hidden) .pp-entry"); await snap(m, "milgram-sombre");
  await m.context().close();
}

const [a, b] = await Promise.all([sections("philo"), sections("psycho"), interactions()]);
const all = new Set([...a.urls, ...b.urls]);
[...a.links, ...b.links].forEach(l => ok(all.has(l), `lien mort : ${l}`));
await browser.close(); server.close();
if (errors.length) { console.error(`${errors.length} problème(s)\n  ` + [...new Set(errors)].join("\n  ")); process.exit(1); }
console.log(`Parcours OK : ${all.size} fiches, ${new Set([...a.links, ...b.links]).size} liens croisés, 5 ateliers.`);
