# philosogie : consignes pour Claude Code

Site statique en modules ES natifs, sans framework ni compilation côté navigateur, sur le modèle de finance-prep. Contenu en français, tutoiement.

- `content/**/*.md` est la seule source des fiches. `*/data/*.json` et `shared/stats.json` sont générés par `npm run content` : ne pas les modifier à la main, mais les commiter.
- `shared/js/section-app.js` porte les deux versants (`config.js` liste leurs onglets). `methode-app.js` ajoute la méthode et les ateliers au versant philosophie. `mindmap-engine.js`, `quiz-engine.js` et `flashcard-engine.js` viennent de finance-prep ; les cartes mentales sont générées depuis les fiches (`carte()`).
- `analyse.js` : analyseur de sujets, testé dans `scripts/analyse.test.mjs`.
- Styles : `base.css` (finance-prep), `course.css` (composants), un `theme-*.css` par versant. Les deux versants doivent rester visuellement distincts. Interface dense et sobre, comme finance-prep : pas de grands titres ni de textes d'accroche.
- Adresses : `#/vue/fiche/onglet`. `methode/index.html` redirige les anciens liens : le garder.
- Progression dans `localStorage` : `pp_philo_v1`, `pp_psycho_v1`, `pp_methode_v1`. Ne jamais renommer ces clés, ni l'identifiant d'une fiche publiée : l'utilisateur perdrait sa progression.
- `npm run check` avant chaque envoi ; `npm run e2e` après un changement d'interface (Playwright requis).

## Droits et exactitude

1. Les livres sont dans `../philo-psycho-sources/` (dépôt privé), en lecture seule. Aucun livre, extrait ou figure ici.
2. Reformuler phrase par phrase reste une copie. Les livres donnent le périmètre ; explications et exemples sont originaux.
3. Citation courte, entre guillemets, avec l'œuvre. Mettre à jour `docs/citations.md`. En cas de doute, paraphraser et l'écrire.
4. Une expérience de psychologie est toujours présentée avec sa limite.
