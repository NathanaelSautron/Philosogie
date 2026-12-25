/* Application commune aux versants philosophie et psychologie.
   Une section = config (vues) + data/<vue>.json. Navigation par adresse : #/vue/identifiant */
import { initTheme } from "./theme.js";
import { createStore } from "./storage.js";
import { mountAppShell } from "./app-shell.js";
import { createFlashcardEngine } from "./flashcard-engine.js";
import { createQuizEngine } from "./quiz-engine.js";
import { $, $$, esc, norm } from "./utils.js";
import { rich, inline, plain } from "./rich.js";

const FIELDS = {
  histoire: [["recit", "Le récit", "rich"], ["idees", "Idées à retenir", "rich"], ["confusion", "À ne pas confondre", "alert"], ["dissertation", "Dans ta dissertation", "use"], ["lire", "Pour aller plus loin", "rich"]],
  theme: [["definition", "Définir", "rich"], ["mots", "Distinguer", "chips"], ["probleme", "Le problème", "lead"], ["theses", "Des positions", "rich"], ["exemples", "Des exemples analysés", "examples"], ["sujets", "Sujets d’entraînement", "subjects"], ["piege", "Le piège", "alert"], ["psycho", "Le regard de la psychologie", "use"], ["philo", "Le regard de la philosophie", "use"]],
  auteurs: [["these", "Sa réponse", "lead"], ["concepts", "Son vocabulaire", "chips"], ["argument", "Son argument, pas à pas", "rich"], ["exemple", "Son image ou son exemple", "rich"], ["citation", "À citer", "quote"], ["usage", "Quand le mobiliser", "use"], ["contresens", "Le contresens à éviter", "alert"], ["objection", "Ce qu’on peut lui répondre", "rich"], ["lire", "À lire en premier", "rich"]],
  experiences: [["protocole", "Ce qu’ils ont fait", "rich"], ["resultat", "Ce qu’ils ont observé", "rich"], ["montre", "Ce que cela montre", "use"], ["limite", "Ce que cela ne prouve pas", "alert"], ["phrase", "Une phrase pour ta copie", "lead"]]
};
const KIND = { histoire: "histoire", terminale: "theme", prepa: "theme", themes: "theme", auteurs: "auteurs", experiences: "experiences" };
const subjectUrl = s => `../methode/#/atelier/analyser?s=${encodeURIComponent(s)}`;

function block(entry, [key, label, type]) {
  const v = entry[key];
  if (!v) return "";
  const body = {
    rich: () => rich(v),
    lead: () => `<p class="pp-lead">${inline(v)}</p>`,
    alert: () => rich(v), use: () => rich(v),
    chips: () => `<ul class="pp-chips">${v.replace(/\.$/, "").split(/[\u00a0 ]; /).map(c => `<li>${inline(c)}</li>`).join("")}</ul>`,
    quote: () => `<blockquote class="pp-quote"><p>${inline(v.t)}</p><footer>${inline(v.s)}</footer></blockquote>`,
    subjects: () => `<ul class="pp-subjects">${v.map(s => `<li><span>${inline(s)}</span><a href="${esc(subjectUrl(s))}">Analyser →</a></li>`).join("")}</ul>`,
    examples: () => v.map(x => `<article class="pp-example"><h3>${inline(x.t)}</h3><dl><dt>Le fait</dt><dd>${inline(x.fait)}</dd><dt>Ce qu’il montre</dt><dd>${inline(x.montre)}</dd><dt>Sa limite</dt><dd>${inline(x.limite)}</dd></dl></article>`).join("")
  }[type]();
  return `<section class="pp-block pp-block--${type}"><h2>${label}</h2><div class="pp-body">${body}</div></section>`;
}

export async function startSection(config) {
  initTheme(config.id);
  const root = $("#app");
  let data;
  try {
    data = Object.fromEntries(await Promise.all(config.vues.map(async v => {
      const r = await fetch(`./data/${v.id}.json`);
      if (!r.ok) throw new Error(`${v.id}.json (HTTP ${r.status})`);
      return [v.id, await r.json()];
    })));
  } catch (e) {
    root.innerHTML = `<div class="pp-fail"><h1>Le contenu n’a pas pu être chargé</h1><p>${esc(e.message)}. En local, lance <code>npm run serve</code> au lieu d’ouvrir le fichier directement.</p></div>`;
    return;
  }

  const store = createStore(config.storageKey, () => ({ done: {}, notes: {}, fcRating: {}, qcmSeen: {}, qcmMissed: {}, qcmByMod: {}, manualRates: [], quizHistory: [], mockExams: {} }));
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

  let shell;
  const go = (vue, id) => { location.hash = id ? `#/${vue}/${id}` : `#/${vue}`; };
  const updateChrome = () => {
    const n = entries.filter(e => store.get().done[e.key]).length;
    shell?.updateProgress(Math.round(100 * n / entries.length), `${n} / ${entries.length}`, "fiches que tu sais refaire");
  };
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

  const lienUrl = l => l.s === config.id ? `#/${l.v}/${l.id}` : `../${l.s}/#/${l.v}/${l.id}`;

  function renderHome(el) {
    const last = store.get().last && entries.find(e => e.key === store.get().last);
    el.innerHTML = `
      <header class="pp-hero"><h1>${config.accroche}</h1><p>${config.intro}</p>
        ${last ? `<a class="fp-btn fp-btn-primary" href="#/${last.key}">Reprendre : ${esc(last.titre)}</a>` : `<a class="fp-btn fp-btn-primary" href="#/${config.vues[0].id}/${data[config.vues[0].id][0].id}">Commencer par le début</a>`}
      </header>
      ${config.vues.map(v => {
        const n = data[v.id].filter(e => store.get().done[`${v.id}/${e.id}`]).length;
        return `<section class="pp-homerow"><div><h2><a href="#/${v.id}">${esc(v.label)}</a></h2><p>${esc(v.desc)}</p><p class="pp-count">${n} / ${data[v.id].length} fiches sues</p></div>
          <ul class="pp-index">${data[v.id].map(e => `<li><a href="#/${v.id}/${e.id}">${esc(v.titreCourt ? v.titreCourt(e) : e.titre)}</a></li>`).join("")}</ul></section>`;
      }).join("")}`;
  }

  function renderList(el, v) {
    const ordered = v.id === "histoire";
    el.innerHTML = `<header class="pp-head"><h1>${esc(v.label)}</h1><p>${esc(v.desc)}</p></header>
      ${v.siblings ? `<nav class="pp-switch" aria-label="Programme">${v.siblings.map(s => { const o = config.vues.find(x => x.id === s); return `<a href="#/${s}" ${s === v.id ? 'aria-current="page"' : ""}>${esc(o.label)}</a>`; }).join("")}</nav>` : ""}
      <label class="pp-filter"><span>Filtrer</span><input type="search" class="fp-input" placeholder="${esc(v.filtre)}" /></label>
      <${ordered ? "ol" : "ul"} class="pp-list ${ordered ? "pp-list--time" : ""}">${data[v.id].map(e => `<li data-k="${esc(norm(JSON.stringify(e)))}"><a href="#/${v.id}/${e.id}"><span class="pp-sous">${esc(e.sous)}</span><strong>${esc(e.titre)}</strong><span class="pp-desc">${inline(e.enjeu || e.question || e.probleme || e.montre)}</span></a>${store.get().done[`${v.id}/${e.id}`] ? '<span class="pp-ok">Sue</span>' : ""}</li>`).join("")}</${ordered ? "ol" : "ul"}><p class="pp-empty hidden">Aucune fiche ne contient ces mots.</p>`;
    $("input", el).addEventListener("input", ev => {
      const t = norm(ev.target.value).split(/\s+/).filter(Boolean);
      let n = 0;
      $$("li[data-k]", el).forEach(li => { const ok = t.every(x => li.dataset.k.includes(x)); li.hidden = !ok; n += ok; });
      $(".pp-empty", el).classList.toggle("hidden", n > 0);
    });
  }

  function renderEntry(el, v, e) {
    const list = data[v.id], i = list.indexOf(e), key = `${v.id}/${e.id}`;
    const st = store.get();
    st.last = key; store.save();
    const blocks = FIELDS[KIND[v.id]].filter(f => e[f[0]]);
    const question = e.enjeu || e.question;
    const notes = st.notes[key] || {};
    const champs = v.id === "auteurs"
      ? [["mots", "Sa thèse avec mes mots, sans regarder"], ["exemple", "Un exemple à moi, vécu, lu ou vu"], ["contre", "Ce qui me gêne dans son argument"]]
      : [["mots", "Ce que je retiens, en deux phrases"]];
    el.innerHTML = `
      <article class="pp-entry">
        <header class="pp-head"><a class="pp-back" href="#/${v.id}">← ${esc(v.label)}</a><p class="pp-sous">${esc(e.sous)}</p><h1>${esc(e.titre)}</h1>${question ? `<p class="pp-question">${inline(question)}</p>` : ""}</header>
        ${blocks.map(b => block(e, b)).join("")}
        ${e.liens.length ? `<section class="pp-block"><h2>Fiches liées</h2><div class="pp-body"><ul class="pp-links">${e.liens.map(l => `<li><a href="${lienUrl(l)}">${esc(l.t)}</a>${l.s !== config.id ? ` <span>${l.s === "psycho" ? "psychologie" : "philosophie"}</span>` : ""}</li>`).join("")}</ul></div></section>` : ""}
        <section class="pp-block pp-block--own"><h2>${v.id === "auteurs" ? "Je me l’approprie" : "Avec mes mots"}</h2><div class="pp-body">
          ${champs.map(([k, l]) => `<label>${l}<textarea rows="3" data-note="${k}">${esc(notes[k] || "")}</textarea></label>`).join("")}
          <button type="button" class="fp-btn ${st.done[key] ? "" : "fp-btn-primary"}" id="pp-done" aria-pressed="${!!st.done[key]}">${st.done[key] ? "Fiche sue. Annuler" : "Je sais refaire cette fiche"}</button>
        </div></section>
        <nav class="pp-pn" aria-label="Fiches voisines">${i > 0 ? `<a href="#/${v.id}/${list[i - 1].id}">← ${esc(list[i - 1].titre)}</a>` : "<span></span>"}${i < list.length - 1 ? `<a href="#/${v.id}/${list[i + 1].id}">${esc(list[i + 1].titre)} →</a>` : ""}</nav>
      </article>`;
    $$("[data-note]", el).forEach(t => t.addEventListener("input", () => { (st.notes[key] ||= {})[t.dataset.note] = t.value; store.save(); }));
    $("#pp-done", el).addEventListener("click", () => {
      if (st.done[key]) delete st.done[key]; else st.done[key] = true;
      store.save(); updateChrome();
      const b = $("#pp-done", el), on = !!st.done[key];
      b.textContent = on ? "Fiche sue. Annuler" : "Je sais refaire cette fiche";
      b.classList.toggle("fp-btn-primary", !on); b.setAttribute("aria-pressed", on);
    });
  }

  function renderNotes(el) {
    const st = store.get();
    const withNotes = entries.filter(e => Object.values(st.notes[e.key] || {}).some(x => x.trim()));
    el.innerHTML = `<header class="pp-head"><h1>Mon carnet</h1><p>Tout ce que tu as écrit dans les fiches. Ces notes restent dans ce navigateur : exporte-les pour les garder ou changer d’appareil.</p></header>
      <div class="fp-row fp-wrap" style="gap:8px"><button type="button" class="fp-btn fp-btn-primary" id="nx">Exporter ma progression</button><label class="fp-btn" tabindex="0">Importer<input type="file" accept="application/json" class="sr-only" id="ni"></label></div>
      ${withNotes.length ? withNotes.map(e => `<section class="pp-block"><h2><a href="#/${e.key}">${esc(e.titre)}</a></h2><div class="pp-body">${Object.values(st.notes[e.key]).filter(x => x.trim()).map(x => `<p class="pp-note">${esc(x)}</p>`).join("")}</div></section>`).join("") : `<p>Rien encore. Ouvre un auteur et résume sa thèse avec tes mots.</p>`}`;
    $("#nx", el).addEventListener("click", () => store.exportJson(`${config.id}-progression.json`));
    $("#ni", el).addEventListener("change", ev => store.importJson(ev.target.files[0], () => { updateChrome(); renderNotes(el); }));
  }

  const nav = [
    { id: "accueil", label: "Vue d’ensemble", shortLabel: "Accueil" },
    ...config.vues.map(v => ({ id: v.id, label: v.nav, shortLabel: v.court })),
    { id: "methode", label: "Méthode de la dissertation", shortLabel: "Méthode", href: "../methode/" },
    { id: "cartes", label: "Flashcards" }, { id: "qcm", label: "QCM" }, { id: "carnet", label: "Mon carnet", shortLabel: "Carnet" }
  ];
  const views = nav.filter(n => !n.href).map(n => n.id);
  let route = { vue: "accueil", id: null };
  shell = mountAppShell({
    rootEl: root, brand: { title: config.titre, subtitle: config.sousTitre, shortCode: config.embleme, progressLabel: "Fiches sues" },
    navItems: nav, views,
    shareConfig: { title: `${config.titre} · Philo & Psycho`, text: config.intro, url: location.href },
    searchSuggestions: config.suggestions, disclaimerHtml: config.mention,
    onViewChange: vue => {
      const el = $(`#view-${vue}`);
      const id = route.vue === vue ? route.id : null;
      route = { vue, id };
      const target = id ? `#/${vue}/${id}` : `#/${vue}`;
      if (location.hash !== target) history.pushState(null, "", target);
      const v = config.vues.find(x => x.id === vue);
      const e = v && id && data[vue].find(x => x.id === id);
      document.title = `${e ? e.titre : nav.find(n => n.id === vue).label} · ${config.titre}`;
      if (vue === "accueil") renderHome(el);
      else if (vue === "cartes") flash.render(el);
      else if (vue === "qcm") quiz.render(el);
      else if (vue === "carnet") renderNotes(el);
      else if (e) renderEntry(el, v, e);
      else renderList(el, v);
    },
    onSearchSelect: h => go(h.vue, h.id),
    onGlobalKeydown: (ev, view) => { if (view === "cartes") flash.handleKeydown(ev); else if (view === "qcm") quiz.handleKeydown(ev); }
  });
  shell.setSearchIndex(entries.map(e => ({ vue: e.vue, id: e.id, text: e.titre, normText: norm(plain(JSON.stringify(e, (k, x) => k === "liens" ? undefined : x))), modName: config.vues.find(v => v.id === e.vue).label, mapTitle: e.sous, path: [e.sous], badge: "" })));
  updateChrome();
  const fromHash = () => {
    const [, vue, id] = decodeURIComponent(location.hash).split("/");
    route = { vue: views.includes(vue) ? vue : "accueil", id: id && entries.some(e => e.key === `${vue}/${id}`) ? id : null };
    shell.setView(route.vue);
  };
  window.addEventListener("hashchange", fromHash);
  window.addEventListener("popstate", fromHash);
  fromHash();
}
