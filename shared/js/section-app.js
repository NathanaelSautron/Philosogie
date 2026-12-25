/* Application commune aux versants philosophie et psychologie.
   Une section = config (vues) + data/<vue>.json. Navigation par adresse : #/vue/identifiant */
import { initTheme } from "./theme.js";
import { createStore } from "./storage.js";
import { mountAppShell } from "./app-shell.js";
import { createFlashcardEngine } from "./flashcard-engine.js";
import { createQuizEngine } from "./quiz-engine.js";
import { $, $$, esc, norm } from "./utils.js";
import { createMindMapEngine } from "./mindmap-engine.js";
import { createMethode } from "./methode-app.js";
import { rich, inline, plain } from "./rich.js";

const FIELDS = {
  histoire: [["recit", "Le récit", "rich"], ["idees", "Idées à retenir", "rich"], ["confusion", "À ne pas confondre", "alert"], ["dissertation", "Dans ta dissertation", "use"], ["lire", "Pour aller plus loin", "rich"]],
  theme: [["probleme", "Le problème", "rich"], ["definition", "Définir", "rich"], ["mots", "Distinguer", "chips"], ["theses", "Positions des auteurs", "rich"], ["piege", "Le piège", "alert"], ["psycho", "Le regard de la psychologie", "use"], ["philo", "Le regard de la philosophie", "use"]],
  auteurs: [["these", "Sa thèse", "rich"], ["concepts", "Son vocabulaire", "chips"], ["argument", "Son argument, pas à pas", "rich"], ["exemple", "Son image ou son exemple", "rich"], ["citation", "À citer", "quote"], ["usage", "Quand le mobiliser", "use"], ["contresens", "Le contresens à éviter", "alert"], ["objection", "Ce qu’on peut lui répondre", "rich"], ["lire", "À lire en premier", "rich"]],
  experiences: [["protocole", "Protocole", "rich"], ["resultat", "Résultat", "rich"], ["montre", "Ce que cela montre", "use"], ["limite", "Ce que cela ne prouve pas", "alert"], ["phrase", "Une phrase pour ta copie", "rich"]]
};
const KIND = { histoire: "histoire", terminale: "theme", prepa: "theme", themes: "theme", auteurs: "auteurs", experiences: "experiences" };
const TABS = { synthese: "Synthèse", exemples: "Exemples", sujets: "Sujets", carte: "Carte mentale", notes: "Mes notes" };

function field(entry, [key, label, type], n) {
  const v = entry[key];
  const body = {
    chips: () => `<ul class="pp-chips">${v.replace(/\.$/, "").split(/[\u00a0 ]; /).map(c => `<li class="fp-badge fp-badge-primary">${inline(c)}</li>`).join("")}</ul>`,
    quote: () => `<blockquote class="pp-quote"><p>${inline(v.t)}</p><footer>${inline(v.s)}</footer></blockquote>`,
    alert: () => `<div class="pp-box pp-box--alert">${rich(v)}</div>`,
    use: () => `<div class="pp-box">${rich(v)}</div>`
  }[type]?.() ?? rich(v);
  return `<details class="fp-card fp-card-sm pp-fold" open><summary><span class="pp-num">${String(n + 1).padStart(2, "0")}</span>${label}</summary><div class="pp-text">${body}</div></details>`;
}

/* Carte mentale d'une fiche, au format du moteur : [libellé, [enfants]] */
function carte(e, kind) {
  const leaf = s => [plain(s).trim(), []];
  const lines = s => String(s || "").split("\n").filter(l => /^(- |\d+\. )/.test(l)).map(l => leaf(l.replace(/^(- |\d+\. )/, "")));
  const bullets = s => { const l = lines(s); return l.length ? l : [leaf(s)]; };
  const pairs = s => bullets(s).map(([t]) => { const i = t.search(/[\u00a0 ]: /); return i > 0 && i < 45 ? [t.slice(0, i), [leaf(t.slice(i + 3))]] : [t, []]; });
  const chips = s => s.replace(/\.$/, "").split(/[\u00a0 ]; /).map(leaf);
  const branches = {
    histoire: () => [["La question", [leaf(e.enjeu)]], ["Idées à retenir", pairs(e.idees)], ["À ne pas confondre", bullets(e.confusion)], ["En dissertation", bullets(e.dissertation)]],
    theme: () => [["Problème", [leaf(e.probleme)]], ["Positions", pairs(e.theses)], ["Exemples", e.exemples.map(x => [plain(x.t), [leaf(x.montre)]])], ["Distinguer", chips(e.mots)], ["Piège", [leaf(e.piege)]]],
    auteurs: () => [["Sa question", [leaf(e.question)]], ["Sa thèse", [leaf(e.these)]], ["Son argument", bullets(e.argument)], ["Vocabulaire", chips(e.concepts)], ["Son exemple", [leaf(e.exemple)]], ["Contresens et objection", [leaf(e.contresens), leaf(e.objection)]]],
    experiences: () => [["Protocole", [leaf(e.protocole)]], ["Résultat", [leaf(e.resultat)]], ["Ce que cela montre", [leaf(e.montre)]], ["Limite", [leaf(e.limite)]]]
  }[kind]();
  return [e.titre, branches];
}

export async function startSection(config) {
  initTheme(config.id);
  const root = $("#app");
  let data, methode = null, shell;
  try {
    data = Object.fromEntries(await Promise.all(config.vues.map(async v => {
      const r = await fetch(`./data/${v.id}.json`);
      if (!r.ok) throw new Error(`${v.id}.json (HTTP ${r.status})`);
      return [v.id, await r.json()];
    })));
    if (config.methode) methode = await createMethode({ onProgress: () => updateChrome() });
  } catch (e) {
    root.innerHTML = `<div class="pp-fail"><h1>Le contenu n’a pas pu être chargé</h1><p>${esc(e.message)}. En local, lance <code>npm run serve</code> au lieu d’ouvrir le fichier directement.</p></div>`;
    return;
  }

  const store = createStore(config.storageKey, () => ({ done: {}, notes: {}, mapMastered: {}, fcRating: {}, qcmSeen: {}, qcmMissed: {}, qcmByMod: {}, manualRates: [], quizHistory: [], mockExams: {} }));
  const entries = config.vues.flatMap(v => data[v.id].map(e => ({ ...e, vue: v.id, key: `${v.id}/${e.id}` })));

  // Cartes et QCM ; un « module » par vue.
  const modules = config.vues.map((v, i) => ({ id: v.id, number: i + 1, name: v.label, shortCode: v.court }));
  const cards = entries.flatMap(e => (e.cartes || []).map((c, i) => ({ id: `${e.key}#${i}`, m: modules.findIndex(m => m.id === e.vue), question: c.q, answer: c.r, key: e.key, deckTitle: e.titre })));
  const auteurs = data.auteurs;
  const quizModules = config.vues.filter(v => v.id === "histoire" || v.id === "auteurs").map((v, i) => ({ id: v.id, number: i + 1, name: v.label, shortCode: v.court }));
  const qcm = entries.flatMap(e => (e.qcm || []).map((q, i) => ({ ...q, id: `${e.key}?${i}`, m: 0, topicSub: e.titre, key: e.key })))
    .concat(auteurs.map((a, i) => {
      const others = [5, 11, 17].map(k => auteurs[(i + k) % auteurs.length]);
      return { id: `auteurs/${a.id}?qui`, m: 1, topicSub: "Qui parle ?", key: `auteurs/${a.id}`, q: `Quel auteur soutient cette idée ? ${plain(a.these)}`, o: [a, ...others].map(x => x.titre), a: 0, e: `${a.titre}. Sa question : ${plain(a.question)}` };
    }));

  const go = (vue, id) => { location.hash = id ? `#/${vue}/${id}` : `#/${vue}`; };
  function updateChrome() {
    const st = store.get();
    const n = entries.filter(e => st.done[e.key]).length + (methode ? methode.faites() : 0);
    const total = entries.length + (methode ? methode.lecons.length : 0);
    const pct = Math.round(100 * n / total);
    shell?.updateProgress(pct, `${pct} %`, `${n}/${total} fiches · ${Object.keys(st.qcmSeen).length}/${qcm.length} QCM`);
  }
  const openKey = c => go(...c.key.split("/"));
  const flash = createFlashcardEngine({
    modules, cards, store, defaultDeck: "all",
    decks: [
      { id: "all", label: "Toutes", filter: cs => cs },
      { id: "review", label: "À revoir", filter: (cs, { state }) => cs.filter(c => state.fcRating[c.id] === 1) },
      ...modules.filter(m => cards.some(c => modules[c.m] === m)).map(m => ({ id: m.id, label: m.name, filter: cs => cs.filter(c => modules[c.m] === m) }))
    ],
    onProgressChange: updateChrome, onOpenContext: openKey
  });
  const quiz = createQuizEngine({
    modules: quizModules, qcmBank: qcm, store,
    heroExam: { badge: "Entraînement", meta: `${qcm.length} questions corrigées`, title: `QCM de ${config.nom}`, descHtml: "Chaque réponse est expliquée. Les questions manquées reviennent en premier.", buttons: [{ mode: "mix", label: "Série de 15 questions", primary: true }] },
    cardsConfig: () => [
      { badge: "Histoire", badgeClass: "fp-badge-primary", countText: `${qcm.filter(q => !q.id.endsWith("qui")).length} questions`, title: "Contresens classiques", desc: "Vérifie que tu évites les erreurs que les correcteurs voient le plus.", buttons: [{ mode: "hist", label: "Lancer", primary: true, flex: true }] },
      { badge: "Auteurs", badgeClass: "fp-badge-primary", countText: `${auteurs.length} questions`, title: "Qui parle ?", desc: "Une idée, quatre noms. Retrouve qui la soutient.", buttons: [{ mode: "qui", label: "Lancer", primary: true, flex: true }] }
    ],
    buildPool: (mode, { allIdx, qcmBank, prioritizeIndices }) => {
      const f = { hist: q => !q.id.endsWith("qui"), qui: q => q.id.endsWith("qui") }[mode] || (() => true);
      return { indices: prioritizeIndices(allIdx.filter(i => f(qcmBank[i]))).slice(0, 15), label: { hist: "Contresens classiques", qui: "Qui parle ?" }[mode] || "Série mélangée", timerMinutes: null };
    },
    evaluateResult: ({ pct }) => ({ pass: pct >= 70, headline: pct >= 70 ? "C’est solide. Essaie maintenant d’expliquer une de ces idées à voix haute." : "Relis les fiches liées à tes erreurs, puis recommence.", badges: [] }),
    onOpenContext: openKey, onProgressChange: updateChrome
  });

  const mapModules = config.vues.map(v => ({ name: v.label, maps: data[v.id].map(e => ({ t: e.titre, key: `${v.id}/${e.id}`, r: carte(e, KIND[v.id]) })) }));
  const maps = createMindMapEngine({ modules: mapModules, store, onProgressChange: updateChrome, onOpenEntry: key => go(...key.split("/")) });
  const subjectUrl = s => `${config.methode ? "" : "../philo/"}#/ateliers/analyser?s=${encodeURIComponent(s)}`;

  const lienUrl = l => l.s === config.id ? `#/${l.v}/${l.id}` : `../${l.s}/#/${l.v}/${l.id}`;

  function renderHome(el) {
    const st = store.get();
    const last = st.last && entries.find(e => e.key === st.last);
    const exemples = entries.reduce((n, e) => n + (e.exemples || []).length, 0) + (data.experiences || []).length;
    const tuile = (href, badge, titre, detail, n, total) => `<a class="fp-card fp-card-sm pp-card" href="${href}"><span class="fp-row-between"><span class="fp-badge fp-badge-primary">${badge}</span>${total ? `<span class="fp-xs fp-muted tabular-nums">${n}/${total}</span>` : ""}</span><strong class="fp-h3">${titre}</strong>${total ? `<span class="fp-progress-bar"><span class="fp-progress-fill" style="display:block;width:${100 * n / total}%"></span></span>` : ""}<span class="pp-card-foot"><span>${detail}</span><span class="pp-go">Étudier →</span></span></a>`;
    el.innerHTML = `
      <div class="fp-page-head"><div><div class="fp-kicker">${config.kicker}</div><h1 class="fp-h1" style="margin-top:3px">${config.titre}</h1></div>
        <div class="fp-row fp-wrap" style="gap:8px">${last ? `<a class="fp-btn fp-btn-primary fp-btn-sm" href="#/${last.key}">Reprendre : ${esc(last.titre)}</a>` : ""}<a class="fp-btn fp-btn-sm ${last ? "" : "fp-btn-primary"}" href="#/qcm">Lancer un QCM</a></div></div>
      <div class="fp-grid fp-grid-4">${[["Fiches", entries.length + (methode ? methode.lecons.length : 0)], ["Exemples analysés", exemples], ["Flashcards", cards.length], ["QCM corrigés", qcm.length]].map(([l, n]) => `<div class="fp-card fp-card-sm"><div class="fp-xs fp-muted">${l}</div><div class="fp-h2 tabular-nums" style="margin-top:4px">${n}</div></div>`).join("")}</div>
      <section class="fp-grid fp-grid-3" aria-label="Parties">
        ${config.vues.map(v => tuile(`#/${v.id}`, `${data[v.id].length} ${v.unite}`, esc(v.label), KIND[v.id] === "theme" ? "Synthèse, exemples, sujets" : "Synthèse, carte, notes", data[v.id].filter(e => st.done[`${v.id}/${e.id}`]).length, data[v.id].length)).join("")}
        ${methode ? tuile("#/methode", `${methode.lecons.length} leçons`, "Méthode de la dissertation", "Mots, ponctuation, plan, paragraphe", methode.faites(), methode.lecons.length) + tuile("#/ateliers", `${methode.ateliers.length} ateliers`, "S’entraîner à la dissertation", "Sujet, plan, paragraphe") : ""}
      </section>`;
  }

  function renderList(el, v) {
    const foot = e => e.exemples ? `${e.exemples.length} exemples · ${e.sujets.length} sujets` : e.cartes ? `${e.cartes.length} flashcard${e.cartes.length > 1 ? "s" : ""}` : "Protocole et limite";
    el.innerHTML = `<div class="fp-page-head"><div><h1 class="fp-h1">${esc(v.label)}</h1><p class="fp-sub">${data[v.id].length} ${v.unite}</p></div>
        <input type="search" class="fp-input pp-filter" aria-label="Filtrer" placeholder="Filtrer : ${esc(v.filtre)}" /></div>
      <section class="fp-grid fp-grid-3 pp-cards">${data[v.id].map((e, i) => `<a class="fp-card fp-card-sm pp-card" data-k="${esc(norm(JSON.stringify(e)))}" href="#/${v.id}/${e.id}"><span class="fp-row-between"><span class="fp-badge fp-badge-primary">${KIND[v.id] === "theme" ? `N° ${i + 1}` : esc(e.sous)}</span>${store.get().done[`${v.id}/${e.id}`] ? '<span class="fp-badge fp-badge-success">Sue</span>' : ""}</span><strong class="fp-h3">${esc(e.titre)}</strong><span class="pp-card-foot"><span>${foot(e)}</span><span class="pp-go">Étudier →</span></span></a>`).join("")}</section>
      <p class="pp-empty fp-muted hidden">Aucune fiche ne contient ces mots.</p>`;
    $("input", el).addEventListener("input", ev => {
      const t = norm(ev.target.value).split(/\s+/).filter(Boolean);
      let n = 0;
      $$(".pp-card", el).forEach(c => { const ok = t.every(x => c.dataset.k.includes(x)); c.hidden = !ok; n += ok; });
      $(".pp-empty", el).classList.toggle("hidden", n > 0);
    });
  }

  function renderEntry(el, v, e, wanted) {
    const list = data[v.id], i = list.indexOf(e), key = `${v.id}/${e.id}`, kind = KIND[v.id];
    const st = store.get();
    st.last = key; store.save();
    const tabs = Object.keys(TABS).filter(t => (t !== "exemples" || e.exemples) && (t !== "sujets" || e.sujets));
    const tab = tabs.includes(wanted) ? wanted : "synthese";
    const question = e.enjeu || e.question;
    el.innerHTML = `
      <div class="fp-page-head pp-entry"><div><span class="fp-badge fp-badge-accent">${esc(e.sous)}</span><h1 class="fp-h1" style="margin-top:6px">${esc(e.titre)}</h1></div>
        <div class="fp-row fp-wrap" style="gap:8px"><select class="fp-select" aria-label="Changer de fiche">${list.map(x => `<option value="${x.id}" ${x === e ? "selected" : ""}>${esc(x.titre)}</option>`).join("")}</select><button type="button" class="fp-btn fp-btn-sm" id="pp-done"></button></div></div>
      <div class="fp-tabs" role="navigation" aria-label="Onglets de la fiche">${tabs.map(t => `<a class="fp-tab ${t === tab ? "is-active" : ""}" ${t === tab ? 'aria-current="page"' : ""} href="#/${key}${t === "synthese" ? "" : "/" + t}">${TABS[t]}${t === "exemples" || t === "sujets" ? ` (${e[t].length})` : ""}</a>`).join("")}</div>
      <div class="fp-stack pp-panel"></div>
      <nav class="fp-row-between pp-pn" aria-label="Fiches voisines">${i > 0 ? `<a class="fp-btn fp-btn-sm" href="#/${v.id}/${list[i - 1].id}">← ${esc(list[i - 1].titre)}</a>` : "<span></span>"}${i < list.length - 1 ? `<a class="fp-btn fp-btn-sm" href="#/${v.id}/${list[i + 1].id}">${esc(list[i + 1].titre)} →</a>` : ""}</nav>`;
    const p = $(".pp-panel", el);
    if (tab === "synthese") {
      p.innerHTML = `${question ? `<div class="fp-card fp-card-tinted pp-text pp-key"><p>${inline(question)}</p></div>` : ""}
        ${FIELDS[kind].filter(f => e[f[0]]).map((f, n) => field(e, f, n)).join("")}
        ${e.liens.length ? `<section class="fp-card fp-card-sm"><h2 class="pp-label">Fiches liées</h2><div class="fp-row fp-wrap pp-links" style="gap:6px">${e.liens.map(l => `<a class="fp-btn fp-btn-sm" href="${lienUrl(l)}">${esc(l.t)}${l.s !== config.id ? ` <span class="fp-muted">${l.s === "psycho" ? "ψ" : "φ"}</span>` : ""}</a>`).join("")}</div></section>` : ""}`;
    } else if (tab === "exemples") {
      p.innerHTML = e.exemples.map((x, n) => `<article class="fp-card pp-example"><h2 class="fp-h3"><span class="pp-num">${String(n + 1).padStart(2, "0")}</span>${inline(x.t)}</h2><dl><div><dt>Le fait</dt><dd>${inline(x.fait)}</dd></div><div class="is-use"><dt>Ce qu’il montre</dt><dd>${inline(x.montre)}</dd></div><div class="is-limit"><dt>Sa limite</dt><dd>${inline(x.limite)}</dd></div></dl></article>`).join("");
    } else if (tab === "sujets") {
      p.innerHTML = `<section class="fp-card pp-subjects">${e.sujets.map(s => `<div class="fp-row-between"><strong>${inline(s)}</strong><a class="fp-btn fp-btn-sm fp-btn-subtle" href="${esc(subjectUrl(s))}">Décortiquer →</a></div>`).join("")}</section>`;
    } else if (tab === "carte") {
      maps.render(p, { m: config.vues.indexOf(v), i, embedded: true });
    } else {
      const notes = st.notes[key] || {};
      const champs = v.id === "auteurs"
        ? [["mots", "Sa thèse avec mes mots, sans regarder"], ["exemple", "Un exemple à moi, vécu, lu ou vu"], ["contre", "Ce qui me gêne dans son argument"]]
        : [["mots", "Ce que je retiens, en deux phrases"]];
      p.innerHTML = `<section class="fp-card pp-own">${champs.map(([k, l]) => `<label>${l}<textarea rows="4" data-note="${k}">${esc(notes[k] || "")}</textarea></label>`).join("")}<p class="fp-xs fp-muted">Enregistré dans ce navigateur. Toutes tes notes sont réunies dans « Mon carnet ».</p></section>`;
      $$("[data-note]", p).forEach(t => t.addEventListener("input", () => { (st.notes[key] ||= {})[t.dataset.note] = t.value; store.save(); }));
    }
    $("select", el).addEventListener("change", ev => go(v.id, ev.target.value));
    const b = $("#pp-done", el), paint = () => { const on = !!st.done[key]; b.textContent = on ? "✓ Fiche sue" : "Marquer comme sue"; b.classList.toggle("fp-btn-primary", !on); b.setAttribute("aria-pressed", on); };
    b.addEventListener("click", () => { if (st.done[key]) delete st.done[key]; else st.done[key] = true; store.save(); updateChrome(); paint(); });
    paint();
  }

  function renderNotes(el) {
    const st = store.get();
    const withNotes = entries.filter(e => Object.values(st.notes[e.key] || {}).some(x => x.trim()));
    const lessons = methode ? methode.lecons.filter(l => (methode.store.get().notes[l.id] || "").trim()) : [];
    const bloc = (href, titre, textes) => `<section class="fp-card"><h2 class="fp-h3"><a href="${href}">${esc(titre)}</a></h2>${textes.map(x => `<p class="pp-note">${esc(x)}</p>`).join("")}</section>`;
    el.innerHTML = `<div class="fp-page-head"><div><h1 class="fp-h1">Mon carnet</h1><p class="fp-sub">Tes notes restent dans ce navigateur. Exporte-les pour changer d’appareil.</p></div>
        <div class="fp-row fp-wrap" style="gap:8px"><button type="button" class="fp-btn fp-btn-primary fp-btn-sm" id="nx">Exporter</button><label class="fp-btn fp-btn-sm" tabindex="0">Importer<input type="file" accept="application/json" class="sr-only" id="ni"></label></div></div>
      ${withNotes.map(e => bloc(`#/${e.key}/notes`, e.titre, Object.values(st.notes[e.key]).filter(x => x.trim()))).join("")}
      ${lessons.map(l => bloc(`#/methode/${l.id}`, `Méthode · ${l.titre}`, [methode.store.get().notes[l.id]])).join("")}
      ${withNotes.length + lessons.length ? "" : `<div class="fp-card fp-muted">Rien encore. Ouvre une fiche, puis l’onglet « Mes notes ».</div>`}`;
    $("#nx", el).addEventListener("click", () => store.exportJson(`${config.id}-progression.json`));
    $("#ni", el).addEventListener("change", ev => store.importJson(ev.target.files[0], () => { updateChrome(); renderNotes(el); }));
  }

  const nav = [
    { id: "accueil", label: "Vue d’ensemble", shortLabel: "Accueil" },
    ...config.vues.map(v => ({ id: v.id, label: v.nav, shortLabel: v.court, group: v.group, badge: String(data[v.id].length) })),
    ...(methode ? [{ id: "methode", label: "Méthode", group: "Dissertation", badge: String(methode.lecons.length) }, { id: "ateliers", label: "Ateliers", group: "Dissertation", badge: String(methode.ateliers.length) }] : []),
    { id: "cartes", label: "Flashcards", group: "Réviser", badge: String(cards.length) },
    { id: "qcm", label: "QCM", group: "Réviser", badge: String(qcm.length) },
    { id: "mentales", label: "Cartes mentales", shortLabel: "Cartes", group: "Réviser", badge: String(entries.length) },
    { id: "carnet", label: "Mon carnet", shortLabel: "Carnet", group: "Réviser" }
  ];
  const views = nav.map(n => n.id);
  let route = { vue: "accueil", id: null, tab: null, q: new URLSearchParams() };
  shell = mountAppShell({
    rootEl: root, brand: { title: config.titre, subtitle: config.sousTitre, shortCode: config.embleme, progressLabel: "Avancement" },
    navItems: nav, views,
    shareConfig: { title: `${config.titre} · Philosogie`, text: config.kicker, url: location.href },
    searchSuggestions: config.suggestions, disclaimerHtml: config.mention,
    onViewChange: vue => {
      const el = $(`#view-${vue}`);
      if (route.vue !== vue || !route.fresh) route = { vue, id: null, tab: null, q: new URLSearchParams() };
      route.fresh = false;
      const { id, tab, q } = route;
      const target = ["#", vue, id, tab].filter(Boolean).join("/");
      if (location.hash.split("?")[0] !== target) history.pushState(null, "", target);
      const v = config.vues.find(x => x.id === vue);
      const e = v && id && data[vue].find(x => x.id === id);
      let titre = e ? e.titre : nav.find(n => n.id === vue).label;
      if (vue === "accueil") renderHome(el);
      else if (vue === "cartes") flash.render(el);
      else if (vue === "qcm") quiz.render(el);
      else if (vue === "mentales") maps.render(el, { m: 0, i: 0 });
      else if (vue === "carnet") renderNotes(el);
      else if (vue === "methode") titre = methode.renderLecons(el, id) || titre;
      else if (vue === "ateliers") titre = methode.renderAteliers(el, id, q);
      else if (e) renderEntry(el, v, e, tab);
      else renderList(el, v);
      document.title = `${titre} · ${config.titre}`;
    },
    onSearchSelect: h => go(h.vue, h.id),
    onGlobalKeydown: (ev, view) => { if (view === "cartes") flash.handleKeydown(ev); else if (view === "qcm") quiz.handleKeydown(ev); }
  });
  shell.setSearchIndex([...entries.map(e => ({ vue: e.vue, id: e.id, text: e.titre, normText: norm(plain(JSON.stringify(e, (k, x) => k === "liens" ? undefined : x))), modName: config.vues.find(v => v.id === e.vue).label, mapTitle: e.sous, path: [e.sous], badge: "" })), ...(methode ? methode.index : [])]);
  updateChrome();
  const fromHash = () => {
    const [path, q] = location.hash.split("?");
    const [, vue, id, tab] = path.split("/");
    const known = vue === "methode" || vue === "ateliers" || entries.some(e => e.key === `${vue}/${id}`);
    route = { vue: views.includes(vue) ? vue : "accueil", id: id && known ? id : null, tab: known && tab ? tab : null, q: new URLSearchParams(q || ""), fresh: true };
    shell.setView(route.vue);
  };
  window.addEventListener("hashchange", fromHash);
  window.addEventListener("popstate", fromHash);
  fromHash();
}
