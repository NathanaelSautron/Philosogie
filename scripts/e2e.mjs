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

const V = ".fp-view:not(.hidden)";
async function sections(sec) {
  const p = await open({ width: 390, height: 844 });
  await p.goto(`${base}/${sec}/`); await p.waitForSelector(`${V} .pp-card`);
  await snap(p, `${sec}-accueil-mobile`);
  const vues = await p.evaluate(async () => (await import("./config.js")).CONFIG.vues.map(v => v.id));
  const urls = [], links = new Set();
  for (const v of vues) {
    await p.evaluate(h => { location.hash = h; }, `#/${v}`); await p.waitForSelector(`${V} .pp-cards`);
    ok(await overflow(p) <= 0, `${sec}/${v} : débordement`);
    urls.push(...await p.$$eval(`${V} .pp-card`, a => a.map(x => x.getAttribute("href"))));
  }
  for (const u of urls) {
    await p.evaluate(h => { location.hash = h; }, u);
    await p.waitForFunction(() => document.querySelector(".fp-view:not(.hidden) .pp-entry"));
    const tabs = await p.$$eval(`${V} .fp-tabs a`, a => a.map(x => x.getAttribute("href")));
    ok(tabs.length >= 3, `${sec}${u} : onglets absents`);
    for (const t of tabs) {
      const r = await p.evaluate(async h => { location.hash = h; await new Promise(f => setTimeout(f, 15)); const v = document.querySelector(".fp-view:not(.hidden)"); return { hash: location.hash, on: v.querySelector(".fp-tab.is-active").getAttribute("href"), n: v.querySelector(".pp-panel").innerText.length, txt: v.innerText, w: document.documentElement.scrollWidth - innerWidth, l: [...v.querySelectorAll(".pp-links a")].map(a => a.getAttribute("href")) }; }, t);
      ok(r.hash === t && r.on === t && r.n > 40, `${sec}${t} : onglet vide ou faux`);
      ok(r.w <= 0, `${sec}${t} : débordement de ${r.w}px`);
      ok(!/undefined|\*\*|\[object/.test(r.txt), `${sec}${t} : rendu brut`);
      r.l.forEach(x => links.add(x.startsWith("#") ? `${sec}/${x}` : x.replace("../", "")));
    }
  }
  await p.context().close();
  return { urls: urls.map(u => `${sec}/${u}`), links: [...links] };
}

async function interactions() {
  const p = await open({ width: 1280, height: 860 });
  await p.goto(base); ok(await p.locator(".hub-door").count() === 2, "accueil : deux portes"); await snap(p, "accueil");
  await p.click(".hub-door--philo"); await p.waitForSelector(`${V} .pp-card`); await snap(p, "philo");
  const nav = await p.$$eval(".fp-nav-btn", b => b.map(x => x.dataset.view));
  ok(nav.join() === "accueil,histoire,terminale,prepa,auteurs,methode,ateliers,cartes,qcm,mentales,carnet", "barre latérale : " + nav);
  ok(await p.evaluate(() => { const s = document.querySelector(".fp-sidebar"); return s.scrollHeight <= s.clientHeight + 1; }), "barre latérale : il faut défiler");
  for (const v of nav) { await p.click(`.fp-nav-btn[data-view="${v}"]`); ok((await p.locator(`#view-${v}`).innerText()).length > 60, `onglet ${v} vide`); ok(p.url().endsWith(`#/${v}`) || v === "accueil", `adresse ${v}`); }
  await p.goto(`${base}/philo/#/auteurs/kant`); await p.waitForSelector(`${V} .pp-entry`); await snap(p, "kant");
  await p.click(`${V} .fp-tabs >> text=Mes notes`); await p.fill('[data-note="mots"]', "Ma thèse <b>test</b>"); await p.click(`${V} #pp-done`); await p.reload(); await p.waitForSelector('[data-note="mots"]');
  ok(await p.inputValue('[data-note="mots"]') === "Ma thèse <b>test</b>", "carnet : note perdue");
  ok(/^1\//.test(await p.textContent("#shell-progress-sub")), "progression non mise à jour");
  await p.click('.fp-nav-btn[data-view="carnet"]'); ok(/<b>test/.test(await p.innerText("#view-carnet")), "carnet : note non affichée ou non échappée");
  await p.click('.fp-nav-btn[data-view="terminale"]'); ok((await p.locator("#view-terminale .pp-card:visible").count()) === 17, "terminale : 17 notions"); await snap(p, "terminale");
  await p.fill("#view-terminale .pp-filter", "Guernica"); ok((await p.locator("#view-terminale .pp-card:visible").count()) === 1, "filtre");
  await p.goBack(); ok(/carnet/.test(p.url()), "bouton retour");
  await p.click("#shell-search-desktop"); await p.fill("#fp-search-input", "promethee"); await p.click(".fp-search-hit"); await p.waitForSelector(`${V} .pp-entry`);
  await p.click("#shell-search-desktop"); await p.fill("#fp-search-input", "virgule"); await p.click(".fp-search-hit"); ok(/#\/(methode|ateliers)\//.test(p.url()), "recherche dans la méthode");
  await p.click('.fp-nav-btn[data-view="mentales"]'); await p.waitForSelector(".mm-node"); await p.click("#mm-expand-all"); await snap(p, "mentales");
  await p.click("#mm-toggle-recall"); ok(await p.locator(".mm-recall-mask").count() > 3, "rappel actif"); await p.click("#mm-mastered-cb"); await p.click("#mm-open"); await p.waitForSelector(`${V} .pp-entry`);
  await p.goto(`${base}/philo/#/terminale/temps/carte`); await p.waitForSelector(`${V} .mm-node`); await snap(p, "temps-carte");
  await p.click('.fp-nav-btn[data-view="cartes"]'); await p.click("#fc-flip-btn"); await p.click('.fc-rate-btn[data-r="3"]'); await snap(p, "cartes");
  await p.click('.fp-nav-btn[data-view="qcm"]'); await snap(p, "qcm");
  await p.click('[data-mode="qui"]'); await p.waitForSelector(".qz-option"); await p.keyboard.press("1");
  for (let i = 0; i < 14; i++) { await p.keyboard.press("Enter"); await p.keyboard.press("1"); }
  await p.keyboard.press("Enter"); await p.waitForSelector("#qz-casino-card");
  await p.goto(`${base}/philo/#/prepa/progres`); await p.waitForSelector(`${V} .pp-entry`); await snap(p, "progres");
  await p.click(`${V} .fp-tabs >> text=Exemples`); await snap(p, "progres-exemples"); await p.click(`${V} .fp-tabs >> text=Sujets`);
  await p.click(`${V} .pp-subjects a >> nth=0`); await p.waitForSelector(".pp-marks"); ok(/#\/ateliers\/analyser/.test(p.url()) && (await p.inputValue("#sj")).length > 8 && !/fardeau/.test(await p.inputValue("#sj")), "lien vers l'atelier : sujet transmis"); await snap(p, "analyser");
  await p.fill("#sj", '<img src=x onerror=alert(1)> est-il vrai ?'); await p.click(".pp-ask button"); ok(!(await p.$("#out img")), "injection HTML");
  await p.goto(`${base}/philo/#/ateliers/paragraphe`); await p.waitForSelector(".pp-build");
  for (const k of ["idee", "explication", "reference", "exemple", "analyse", "utilite"]) await p.fill(`[data-f="${k}"]`, `Texte de ${k} assez long pour compter.`);
  ok(/six temps sont là/.test(await p.textContent(".pp-checks")), "paragraphe complet"); await snap(p, "paragraphe");
  await p.goto(`${base}/philo/#/ateliers/plan`); await p.waitForSelector("#pl [data-k]"); for (let i = 0; i < 8; i++) { await p.click('[data-k="dialectique"]'); await p.click(".pp-answer button"); }
  ok(/sur 8/.test(await p.textContent("#pl")), "atelier plan");
  await p.goto(`${base}/philo/#/ateliers/ordre`); await p.waitForSelector(".pp-order");
  const ordre = await (await p.request.get(`${base}/philo/data/ordre.json`)).json();
  for (const [, t] of ordre[0].blocs) await p.locator(".pp-order").first().getByRole("button", { name: t, exact: true }).click();
  ok(/complet/.test(await p.locator(".pp-msg").first().textContent()), "atelier ordre");
  await p.goto(`${base}/philo/#/methode/plans`); await p.waitForSelector("#ld"); await p.click("#ld"); ok(/^2\//.test(await p.textContent("#shell-progress-sub")), "leçon comptée"); await snap(p, "lecon-plans");
  await p.click('.fp-nav-btn[data-view="methode"]'); await snap(p, "methode");
  await p.goto(`${base}/methode/#/atelier/plan`); await p.waitForURL(/philo\/#\/ateliers\/plan/); await p.goto(`${base}/methode/#/lecons/plans`); await p.waitForURL(/philo\/#\/methode\/plans/);
  await p.goto(`${base}/psycho/`); await p.waitForSelector(`${V} .pp-card`); await snap(p, "psycho");
  await p.goto(`${base}/psycho/#/experiences/milgram-obeissance`); await p.waitForSelector(`${V} .pp-entry`); await snap(p, "milgram");
  await p.goto(`${base}/psycho/#/themes`); await snap(p, "themes");
  await p.context().close();

  const m = await open({ width: 390, height: 844 });
  await m.goto(base); ok(await overflow(m) <= 0, "accueil : débordement"); await snap(m, "accueil-mobile");
  await m.goto(`${base}/philo/#/methode`); await m.waitForSelector("#view-methode .pp-card");
  for (const u of [...await m.$$eval("#view-methode .pp-card", a => a.map(x => x.getAttribute("href"))), "#/ateliers/analyser", "#/ateliers/comparer", "#/ateliers/plan", "#/ateliers/paragraphe", "#/ateliers/ordre", "#/cartes", "#/qcm", "#/mentales", "#/carnet"]) {
    await m.evaluate(h => { location.hash = h; }, u); await m.waitForTimeout(40);
    ok(await overflow(m) <= 0, `philo${u} : débordement`);
    ok(!/undefined|\*\*/.test(await m.innerText("main")), `philo${u} : rendu brut`);
    if (/analyser|ponctuation|mentales/.test(u)) await snap(m, "m" + u.replace(/\W+/g, "-"));
  }
  await m.emulateMedia({ colorScheme: "dark" });
  for (const [s, u] of [["philo", "terminale/temps"], ["psycho", "experiences/milgram-obeissance"]]) { await m.goto(`${base}/${s}/#/${u}`); await m.waitForSelector(`${V} .pp-entry`); await snap(m, s + "-sombre"); }
  await m.context().close();
}

const [a, b] = await Promise.all([sections("philo"), sections("psycho"), interactions()]);
const all = new Set([...a.urls, ...b.urls]);
[...a.links, ...b.links].forEach(l => ok(all.has(l), `lien mort : ${l}`));
await browser.close(); server.close();
if (errors.length) { console.error(`${errors.length} problème(s)\n  ` + [...new Set(errors)].join("\n  ")); process.exit(1); }
console.log(`Parcours OK : ${all.size} fiches, ${new Set([...a.links, ...b.links]).size} liens croisés, 5 ateliers.`);
