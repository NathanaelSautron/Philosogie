/* Méthode de la dissertation : leçons et cinq ateliers, montés dans le versant philosophie. */
import { createStore } from "./storage.js";
import { $, $$, esc, norm, shuffle, showToast } from "./utils.js";
import { rich, inline, plain } from "./rich.js";
import { analyser } from "./analyse.js";

const PLANS = {
  dialectique: ["Plan dialectique", ["La réponse la plus évidente, défendue sérieusement", "Ce que cette réponse ne peut pas expliquer", "Le déplacement : ce qui, dans la question, créait le conflit"]],
  progressif: ["Plan progressif", ["La réponse immédiate", "Une réponse plus profonde, que la première supposait", "La réponse qui éclaire les deux autres"]],
  relationnel: ["Plan relationnel", ["Les deux notions semblent s’opposer ou s’accorder", "L’une a besoin de l’autre", "Elles se transforment, à certaines conditions"]],
  paradoxes: ["Plan par paradoxes", ["Une première tension, la plus visible", "Une seconde tension, née de la première", "Ce que ces tensions disent de l’homme"]],
  citation: ["Plan pour une affirmation", ["Ce que la phrase veut dire, et contre qui", "Ce qui lui résiste", "À quelles conditions elle reste juste"]]
};
const TEMPS = [
  ["idee", "Idée", "Une phrase affirmative, sans auteur ni exemple.", "On ne se connaît pas en se regardant seul."],
  ["explication", "Explication", "Pourquoi serait-ce vrai ? Déplie et définis.", "Connaître suppose une distance, or…"],
  ["reference", "Référence", "Un auteur prête sa force à l’idée. Dis ce qu’il pense, pas seulement son nom.", "Nietzsche voit dans la conscience une surface…"],
  ["exemple", "Exemple", "Un cas précis : une œuvre, un fait, une expérience.", "Dans l’expérience de…"],
  ["analyse", "Analyse de l’exemple", "Que montre-t-il que l’idée seule ne montrait pas ?", "On voit ici que…"],
  ["utilite", "Utilité", "En quoi avons-nous avancé vers la réponse au sujet ?", "La question n’est donc plus…"]
];
const ATELIERS = [
  ["analyser", "Décortiquer un sujet", "Écris un énoncé : mots, place et ponctuation sont interrogés un à un."],
  ["comparer", "Comparer deux sujets", "Une virgule ou un adverbe change. Que faut-il faire de différent ?"],
  ["plan", "Choisir un plan", "Reconnais la forme et choisis le plan qui lui convient."],
  ["paragraphe", "Construire un paragraphe", "Les six temps, de l’idée à l’utilité de l’argument."],
  ["ordre", "Remettre dans l’ordre", "Un paragraphe en désordre. Retrouve son mouvement."]
];

export async function createMethode({ onProgress }) {
  const [lecons, plans, comparer, ordre] = await Promise.all(["methode", "plans", "comparer", "ordre"].map(async n => {
    const r = await fetch(`./data/${n}.json`);
    if (!r.ok) throw new Error(`${n}.json (HTTP ${r.status})`);
    return r.json();
  }));
  const store = createStore("pp_methode_v1", () => ({ done: {}, notes: {}, para: {}, planOk: {} }));
  const st = () => store.get();
  const faites = () => lecons.filter(l => st().done[l.id]).length;

  function lessonList(el) {
    el.innerHTML = `<div class="fp-page-head"><div><h1 class="fp-h1">Méthode de la dissertation</h1><p class="fp-sub">${lecons.length} leçons, dans l’ordre du travail · ${faites()} faite${faites() > 1 ? "s" : ""}</p></div><a class="fp-btn fp-btn-primary fp-btn-sm" href="#/ateliers/analyser">Décortiquer un sujet</a></div>
      <section class="fp-grid fp-grid-3">${lecons.map(l => `<a class="fp-card fp-card-sm pp-card" href="#/methode/${l.id}"><span class="fp-row-between"><span class="fp-badge fp-badge-primary">${esc(l.sous)}</span>${st().done[l.id] ? '<span class="fp-badge fp-badge-success">Faite</span>' : ""}</span><strong class="fp-h3">${esc(l.titre)}</strong><span class="pp-card-foot"><span>Leçon et exercice</span><span class="pp-go">Étudier →</span></span></a>`).join("")}</section>`;
  }

  function lesson(el, l) {
    const i = lecons.indexOf(l);
    const parts = l.lecon.split(/^### /m).map(x => x.trim()).filter(Boolean);
    const cards = parts.map((x, k) => (k === 0 && !l.lecon.trimStart().startsWith("### ")) ? ["L’essentiel", x] : [x.split("\n")[0], x.split("\n").slice(1).join("\n")]);
    el.innerHTML = `<div class="fp-page-head"><div><span class="fp-badge fp-badge-accent">${esc(l.sous)}</span><h1 class="fp-h1" style="margin-top:6px">${esc(l.titre)}</h1></div>
        <div class="fp-row fp-wrap" style="gap:8px"><select class="fp-select" aria-label="Choisir une leçon">${lecons.map(x => `<option value="${x.id}" ${x === l ? "selected" : ""}>${esc(x.sous)} · ${esc(x.titre)}</option>`).join("")}</select><button type="button" class="fp-btn fp-btn-sm ${st().done[l.id] ? "" : "fp-btn-primary"}" id="ld"></button></div></div>
      <div class="fp-card fp-card-tinted pp-text pp-key">${rich(l.essentiel)}</div>
      ${cards.map(([t, x], k) => `<details class="fp-card fp-card-sm pp-fold" open><summary><span class="pp-num">${String(k + 1).padStart(2, "0")}</span>${inline(t)}</summary><div class="pp-text pp-lesson">${rich(x)}</div></details>`).join("")}
      <section class="fp-card pp-own"><h2 class="fp-h3">À toi</h2><div class="pp-text">${rich(l.exercice)}</div><label>Ma réponse<textarea rows="5" id="lr">${esc(st().notes[l.id] || "")}</textarea></label></section>
      <nav class="fp-row-between pp-pn" aria-label="Leçons voisines">${i ? `<a class="fp-btn fp-btn-sm" href="#/methode/${lecons[i - 1].id}">← ${esc(lecons[i - 1].titre)}</a>` : "<span></span>"}${lecons[i + 1] ? `<a class="fp-btn fp-btn-sm" href="#/methode/${lecons[i + 1].id}">${esc(lecons[i + 1].titre)} →</a>` : ""}</nav>`;
    $("select", el).addEventListener("change", e => { location.hash = `#/methode/${e.target.value}`; });
    $("#lr", el).addEventListener("input", e => { st().notes[l.id] = e.target.value; store.save(); });
    const b = $("#ld", el), paint = () => { const on = !!st().done[l.id]; b.textContent = on ? "✓ Leçon faite" : "Marquer comme faite"; b.classList.toggle("fp-btn-primary", !on); b.setAttribute("aria-pressed", on); };
    b.addEventListener("click", () => { if (st().done[l.id]) delete st().done[l.id]; else st().done[l.id] = true; store.save(); onProgress(); paint(); });
    paint();
  }

  const planHtml = k => `<h3>${PLANS[k][0]}</h3><ol>${PLANS[k][1].map(x => `<li>${x}</li>`).join("")}</ol>`;

  const views = {
    analyser(el, q) {
      const exemples = ["La liberté, un fardeau ?", "Peut-on tout dire ?", "Le progrès", "Le travail n’est-il qu’une contrainte ?", "Mythe et vérité", "Pourquoi obéit-on aux lois ?", "Peut-on parler d’un « progrès » moral ?"];
      el.innerHTML = `<form class="fp-card pp-ask"><label for="sj">Ton sujet, avec sa ponctuation exacte</label><div><input id="sj" class="fp-input" maxlength="300" autocomplete="off" value="${esc(q.get("s") || exemples[0])}"><button class="fp-btn fp-btn-primary">Décortiquer</button></div></form>
        <ul class="pp-chips pp-chips--btn">${exemples.map(x => `<li><button type="button">${esc(x)}</button></li>`).join("")}</ul><div id="out" aria-live="polite"></div>`;
      const run = () => {
        const r = analyser($("#sj", el).value), out = $("#out", el);
        if (!r) { out.innerHTML = "<p>Écris d’abord un sujet.</p>"; return; }
        let html = "", pos = 0;
        const placed = r.marques.filter(m => m.debut >= 0);
        placed.forEach((m, i) => { html += esc(r.texte.slice(pos, m.debut)) + `<mark data-t="${m.type}">${esc(r.texte.slice(m.debut, m.fin))}<sup>${i + 1}</sup></mark>`; pos = m.fin; });
        html += esc(r.texte.slice(pos));
        out.innerHTML = `<div class="fp-card"><p class="pp-subject">${html}</p>
          <ol class="pp-marks">${r.marques.map(m => `<li data-t="${m.type}"><strong>${esc(m.titre)}</strong> ${esc(m.note)}</li>`).join("")}</ol></div>
          <section class="fp-card pp-out"><h2>${esc(r.forme)}</h2><div class="pp-body"><p>${esc(r.conseil)}</p>${planHtml(r.plan)}</div></section>
          <section class="fp-card pp-own"><h2>Ton problème</h2><div class="pp-body"><label>D’un côté, il semble évident que…<textarea rows="2" data-p="a"></textarea></label><label>Mais de l’autre, il faut bien reconnaître que…<textarea rows="2" data-p="b"></textarea></label><label>Dès lors, comment comprendre que…<textarea rows="2" data-p="c"></textarea></label></div></section>
          <p class="pp-sous">Ces remarques viennent de règles simples. Elles peuvent manquer un mot important : c’est toi qui lis.</p>`;
        const key = "pb:" + r.texte;
        $$("[data-p]", out).forEach(t => { t.value = (st().notes[key] || {})[t.dataset.p] || ""; t.addEventListener("input", () => { (st().notes[key] ||= {})[t.dataset.p] = t.value; store.save(); }); });
      };
      $("form", el).addEventListener("submit", e => { e.preventDefault(); run(); });
      $$(".pp-chips--btn button", el).forEach(b => b.addEventListener("click", () => { $("#sj", el).value = b.textContent; run(); }));
      run();
    },
    comparer(el) {
      el.innerHTML = comparer.map((c, i) => `<section class="fp-card pp-pair"><p class="pp-subject"><span>A</span>${esc(c.a)}</p><p class="pp-subject"><span>B</span>${esc(c.b)}</p><details><summary>${esc(c.q)}</summary><p>${esc(c.r)}</p></details></section>`).join("");
    },
    plan(el) {
      let i = 0, ok = 0;
      const order = shuffle(plans);
      el.innerHTML = `<div id="pl" class="fp-card" aria-live="polite"></div>`;
      const box = $("#pl", el);
      const show = () => {
        if (i >= order.length) { box.innerHTML = `<p class="pp-lead">${ok} sur ${order.length} du premier coup.</p><button type="button" class="fp-btn fp-btn-primary">Recommencer</button>`; $("button", box).addEventListener("click", () => views.plan(el)); return; }
        const p = order[i];
        box.innerHTML = `<p class="pp-sous">Sujet ${i + 1} sur ${order.length}</p><p class="pp-subject">${esc(p.sujet)}</p><div class="pp-choices">${Object.entries(PLANS).map(([k, v]) => `<button type="button" class="fp-btn" data-k="${k}">${v[0]}</button>`).join("")}</div><div class="pp-answer"></div>`;
        $$("[data-k]", box).forEach(b => b.addEventListener("click", () => {
          const good = b.dataset.k === p.bon;
          if (good) ok++;
          $$("[data-k]", box).forEach(x => { x.disabled = true; if (x.dataset.k === p.bon) x.classList.add("is-good"); else if (x === b) x.classList.add("is-bad"); });
          $(".pp-answer", box).innerHTML = `<p><strong>${good ? "C’est le plus adapté." : `Plutôt un ${PLANS[p.bon][0].toLowerCase()}.`}</strong> ${esc(p.forme)}. ${esc(p.pourquoi)}</p>${planHtml(p.bon)}<button type="button" class="fp-btn fp-btn-primary">Continuer</button>`;
          const n = $(".pp-answer button", box); n.focus(); n.addEventListener("click", () => { i++; show(); });
        }));
      };
      show();
    },
    paragraphe(el) {
      const v = st().para;
      el.innerHTML = `<div class="pp-build"><form><label>Sujet<input class="fp-input" data-f="sujet" value="${esc(v.sujet || "")}" placeholder="Suis-je le mieux placé pour me connaître ?"></label>
        ${TEMPS.map(([k, t, aide, ph], i) => `<label><b>${i + 1}. ${t}</b><small>${aide}</small><textarea rows="3" data-f="${k}" placeholder="${esc(ph)}">${esc(v[k] || "")}</textarea></label>`).join("")}</form>
        <aside><h2>Ton paragraphe</h2><p class="pp-sheet" aria-live="polite"></p><ul class="pp-checks"></ul><div class="fp-row fp-wrap" style="gap:8px"><button type="button" class="fp-btn fp-btn-primary" id="pc">Copier</button><button type="button" class="fp-btn" id="pv">Vider</button></div></aside></div>`;
      const text = () => TEMPS.map(([k]) => (v[k] || "").trim()).filter(Boolean).join(" ");
      const upd = () => {
        $(".pp-sheet", el).innerHTML = TEMPS.filter(([k]) => (v[k] || "").trim()).map(([k, t]) => `<span data-k="${k}" title="${t}">${esc(v[k].trim())}</span>`).join(" ") || "<em>Il apparaîtra ici à mesure que tu écris.</em>";
        const w = s => (s || "").trim().split(/\s+/).filter(Boolean).length;
        const c = [];
        const miss = TEMPS.filter(([k]) => !(v[k] || "").trim()).map(x => x[1].toLowerCase());
        if (w(text()) > 0) {
          if (miss.length) c.push(`Il manque : ${miss.join(", ")}.`);
          if (/^(?:selon|pour|d['’]après|chez)\s+[A-ZÉ]/.test((v.idee || "").trim())) c.push("Ton idée commence par un auteur. Dis-la d’abord toi-même.");
          if (/\?\s*$/.test(v.idee || "")) c.push("L’idée est une question. Transforme-la en affirmation.");
          if (v.exemple && w(v.analyse) < w(v.exemple) / 2) c.push("L’exemple est plus long que son analyse. Raccourcis le récit, développe ce qu’il montre.");
          if (/beaucoup de gens|certaines personnes|de nos jours|de tout temps/i.test(text())) c.push("Une expression vague affaiblit le passage. Remplace-la par un cas précis.");
          if (w(text()) > 260) c.push("Le paragraphe dépasse 260 mots : il contient peut-être deux idées.");
          if (!c.length) c.push("Les six temps sont là. Relis à voix haute : chaque phrase appelle-t-elle la suivante ?");
        }
        $(".pp-checks", el).innerHTML = c.map(x => `<li>${x}</li>`).join("");
      };
      $$("[data-f]", el).forEach(t => t.addEventListener("input", () => { v[t.dataset.f] = t.value; store.save(); upd(); }));
      $("form", el).addEventListener("submit", e => e.preventDefault());
      $("#pc", el).addEventListener("click", () => { if (!text()) return showToast("Le paragraphe est encore vide."); navigator.clipboard?.writeText(text()).then(() => showToast("Paragraphe copié."), () => showToast("La copie a été refusée par le navigateur.")); });
      $("#pv", el).addEventListener("click", () => { if (text() && !confirm("Effacer ce paragraphe ?")) return; Object.keys(v).forEach(k => delete v[k]); store.save(); views.paragraphe(el); });
      upd();
    },
    ordre(el) {
      el.innerHTML = ordre.map((o, n) => `<section class="fp-card pp-order" data-n="${n}"><h2>${esc(o.sujet)}</h2><p>Choisis les phrases dans l’ordre : idée, explication, référence, exemple, analyse, utilité.</p><ol></ol><div class="pp-pool"></div><p class="pp-msg" role="status"></p></section>`).join("");
      $$(".pp-order", el).forEach(sec => {
        const o = ordre[sec.dataset.n]; let k = 0;
        const pool = $(".pp-pool", sec), msg = $(".pp-msg", sec);
        shuffle(o.blocs).forEach(b => {
          const bt = document.createElement("button"); bt.type = "button"; bt.textContent = b[1]; pool.append(bt);
          bt.addEventListener("click", () => {
            if (o.blocs[k] === b) { const li = document.createElement("li"); li.innerHTML = `<strong>${esc(b[0])}</strong> ${esc(b[1])}`; $("ol", sec).append(li); bt.remove(); k++; msg.textContent = k === o.blocs.length ? "Le mouvement est complet : la dernière phrase revient au sujet." : ""; }
            else msg.textContent = `Pas encore. On cherche ici ${["l’idée, une affirmation simple", "l’explication, la raison de l’idée", "la référence, un auteur", "l’exemple, un cas précis", "l’analyse, ce que montre l’exemple", "l’utilité, le retour au sujet"][k]}.`;
          });
        });
      });
    }
  };

  return {
    lecons, ateliers: ATELIERS, faites, store,
    renderLecons(el, id) { const l = lecons.find(x => x.id === id); if (l) lesson(el, l); else lessonList(el); return l ? l.titre : null; },
    renderAteliers(el, id, q) {
      const a = ATELIERS.find(x => x[0] === id) || ATELIERS[0];
      el.innerHTML = `<div class="fp-page-head"><div><h1 class="fp-h1">Ateliers</h1><p class="fp-sub">${a[2]}</p></div></div>
        <div class="fp-tabs" role="navigation" aria-label="Ateliers">${ATELIERS.map(x => `<a class="fp-tab ${x === a ? "is-active" : ""}" ${x === a ? 'aria-current="page"' : ""} href="#/ateliers/${x[0]}">${x[1]}</a>`).join("")}</div>
        <div class="fp-stack pp-atelier"></div>`;
      views[a[0]]($(".pp-atelier", el), q);
      return a[1];
    },
    index: [
      ...lecons.map(l => ({ vue: "methode", id: l.id, text: l.titre, normText: norm(plain(JSON.stringify(l))), modName: "Méthode", mapTitle: l.sous, path: [l.sous] })),
      ...ATELIERS.map(a => ({ vue: "ateliers", id: a[0], text: a[1], normText: norm(a[1] + " " + a[2]), modName: "Atelier", mapTitle: "", path: ["Dissertation"] }))
    ]
  };
}
