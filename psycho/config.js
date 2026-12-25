export const CONFIG = {
  id: "psycho", storageKey: "pp_psycho_v1", nom: "psychologie", titre: "Psychologie", sousTitre: "Histoire et expériences", embleme: "ψ",
  kicker: "8 époques · 8 thèmes · 16 expériences",
  vues: [
    { id: "histoire", label: "Histoire de la psychologie", nav: "Histoire", court: "Histoire", group: "Cours", unite: "époques", filtre: "une école, un auteur…" },
    { id: "themes", label: "Exemples · Thèmes", nav: "Exemples · Thèmes", court: "Thèmes", group: "Cours", unite: "thèmes", filtre: "mémoire, émotion…" },
    { id: "experiences", label: "Exemples · Expériences", nav: "Exemples · Expériences", court: "Expériences", group: "Cours", unite: "expériences", filtre: "une expérience, une notion…" },
    { id: "auteurs", label: "Auteurs classiques", nav: "Auteurs classiques", court: "Auteurs", group: "Cours", unite: "auteurs", filtre: "un nom, un concept…" }
  ],
  suggestions: ["Milgram", "mémoire", "inconscient", "conditionnement", "attachement", "biais", "réplication"],
  mention: "Fiches pédagogiques, sans valeur de diagnostic ni de conseil de santé. Si tu traverses une période difficile, parles-en à un professionnel ou à un proche."
};
