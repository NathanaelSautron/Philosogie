export const CONFIG = {
  id: "philo", storageKey: "pp_philo_v1", nom: "philosophie", titre: "Philosophie", sousTitre: "Terminale et prépa ECG", embleme: "φ",
  kicker: "10 époques · 17 notions · 9 rubriques ECG",
  methode: true,
  vues: [
    { id: "histoire", label: "Histoire de la philosophie", nav: "Histoire", court: "Histoire", group: "Cours", unite: "époques", filtre: "une époque, un auteur…" },
    { id: "terminale", label: "Exemples · Terminale", nav: "Exemples · Terminale", court: "Terminale", group: "Cours", unite: "notions", filtre: "une œuvre, un fait, un auteur…" },
    { id: "prepa", label: "Exemples · Prépa ECG 1re année", nav: "Exemples · Prépa ECG", court: "Prépa ECG", group: "Cours", unite: "rubriques", filtre: "mythologie, progrès…" },
    { id: "auteurs", label: "Auteurs classiques", nav: "Auteurs classiques", court: "Auteurs", group: "Cours", unite: "auteurs", filtre: "un nom, un concept…" }
  ],
  suggestions: ["Prométhée", "progrès", "temps", "caverne", "ponctuation", "paragraphe", "Antigone", "plan dialectique"],
  mention: "Fiches rédigées à partir d’ouvrages de référence. Vérifie une citation dans son texte avant de l’apprendre."
};
