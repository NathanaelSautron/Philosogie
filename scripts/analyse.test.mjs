import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { analyser } from "../shared/js/analyse.js";

const cas = [
  ["La liberté est-elle un fardeau ?", "Question fermée"],
  ["La liberté, un fardeau.", "Affirmation"],
  ["La liberté, un fardeau ?", "Rapprochement étonné"],
  ["Peut-on tout dire ?", "Question fermée"],
  ["Le progrès", "Notion seule"],
  ["L'attente", "Notion seule"],
  ["Mythe et vérité", "Deux notions reliées"],
  ["Pourquoi obéit-on aux lois ?", "Question ouverte"],
  ["À quoi servent les mythes ?", "Question ouverte"],
  ["Qu'est-ce qu'un homme juste ?", "Question ouverte"],
  ["Que gagne-t-on à dialoguer ?", "Question ouverte"],
  ["« Le moi est haïssable. »", "Citation"],
  ["Le corps, une prison", "Affirmation"],
  ["L'homme est un loup pour l'homme.", "Affirmation"],
  ["Faut-il choisir la liberté ou la sécurité ?", "Alternative"],
  ["Le travail n'est-il qu'une contrainte ?", "Question fermée"]
];
for (const [s, forme] of cas) test(`forme : ${s}`, () => assert.equal(analyser(s).forme, forme));

test("les marques découpent le texte sans chevauchement", () => {
  for (const [s] of cas) {
    let fin = 0;
    for (const m of analyser(s).marques.filter(x => x.debut >= 0)) { assert.ok(m.debut >= fin, s); fin = m.fin; }
  }
});
const titres = s => analyser(s).marques.map(m => m.titre).join("|");
test("la ponctuation est interrogée, présente ou absente", () => {
  assert.match(titres("La liberté, un fardeau ?"), /virgule/);
  assert.match(titres("Le progrès"), /Pas de point/);
  assert.match(titres("Peut-on parler d'un « progrès » moral ?"), /guillemets/);
  assert.doesNotMatch(titres("Peut-on tout dire ?"), /Pas de point/);
});
test("la restriction et les petits mots", () => {
  assert.match(titres("Le travail n'est-il qu'une contrainte ?"), /restriction/);
  assert.match(titres("Faut-il toujours dire la vérité ?"), /fréquence/);
});
test("un sujet vide ne casse rien", () => assert.equal(analyser("   "), null));
test("les sujets de l'atelier « plan » sont reconnus de la même façon", () => {
  for (const p of JSON.parse(readFileSync(new URL("../content/methode/plans.json", import.meta.url)))) assert.equal(analyser(p.sujet).plan, p.bon, p.sujet);
});
