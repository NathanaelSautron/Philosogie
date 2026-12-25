const programme = ["terminale", "prepa"];
export const CONFIG = {
  id: "philo", storageKey: "pp_philo_v1", nom: "philosophie", titre: "Philosophie", sousTitre: "Histoire, exemples, auteurs", embleme: "φ",
  accroche: "Comprendre une idée, puis savoir s’en servir.",
  intro: "Dix moments d’histoire, les notions de terminale, les rubriques de prépa ECG et vingt-six auteurs classiques, avec des exemples prêts à être discutés.",
  vues: [
    { id: "histoire", label: "Histoire de la philosophie", nav: "Histoire", court: "Histoire", filtre: "une époque, un auteur, un concept", desc: "Dix moments, des présocratiques à aujourd’hui. Chacun part de la question que son époque ne pouvait plus éviter." },
    { id: "terminale", label: "Exemples : programme de terminale", nav: "Exemples · Terminale", court: "Terminale", filtre: "une œuvre, un fait, un auteur", desc: "Les dix-sept notions du tronc commun. Pour chacune : le problème, des positions, des exemples et leurs limites.", siblings: programme },
    { id: "prepa", label: "Exemples : prépa ECG, 1re année", nav: "Exemples · Prépa ECG", court: "Prépa", filtre: "mythologie, progrès, Lumières…", desc: "Les neuf rubriques de lettres et philosophie : mythologie et héritage antique, progrès, figures du moi…", siblings: programme },
    { id: "auteurs", label: "Auteurs classiques à s’approprier", nav: "Auteurs", court: "Auteurs", filtre: "un nom, un concept, une notion", desc: "Pour chacun : sa question, sa réponse, son argument pas à pas, le contresens à éviter. Et une place pour tes mots.", titreCourt: e => e.titre.replace(/^G\. W\. F\. /, "") }
  ],
  suggestions: ["Prométhée", "progrès", "temps", "caverne", "Camus", "contrat", "Antigone", "diable"],
  mention: "Fiches rédigées pour ce site à partir d’ouvrages de référence cités dans chaque fiche. Vérifie une citation dans son texte avant de l’apprendre."
};
