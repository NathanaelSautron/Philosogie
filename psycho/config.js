const programme = ["themes", "experiences"];
export const CONFIG = {
  id: "psycho", storageKey: "pp_psycho_v1", nom: "psychologie", titre: "Psychologie", sousTitre: "Histoire, expériences, auteurs", embleme: "ψ",
  accroche: "Ce que l’on a observé, et ce que l’on peut en conclure.",
  intro: "Huit moments d’histoire, seize expériences célèbres avec leurs limites, huit thèmes et dix-huit auteurs. De quoi nourrir une dissertation sans faire dire aux études plus qu’elles ne disent.",
  vues: [
    { id: "histoire", label: "Histoire de la psychologie", nav: "Histoire", court: "Histoire", filtre: "une école, un auteur, un concept", desc: "De l’âme des philosophes aux neurosciences : huit manières de définir ce qu’il faut étudier dans l’esprit." },
    { id: "themes", label: "Exemples par thème", nav: "Exemples · Thèmes", court: "Thèmes", filtre: "mémoire, émotion, normal…", desc: "Mémoire, perception, émotions, influence sociale… avec des exemples, leurs limites et le lien vers la philosophie.", siblings: programme },
    { id: "experiences", label: "Expériences à mobiliser", nav: "Exemples · Expériences", court: "Expériences", filtre: "une expérience, une notion", desc: "Le protocole, le résultat, ce que cela montre, ce que cela ne prouve pas, et une phrase pour ta copie.", siblings: programme },
    { id: "auteurs", label: "Auteurs classiques à s’approprier", nav: "Auteurs", court: "Auteurs", filtre: "un nom, un concept, une notion", desc: "Leur question, leur réponse, leur argument, et ce qu’on leur a objecté. Et une place pour tes mots." }
  ],
  suggestions: ["Milgram", "mémoire", "inconscient", "conditionnement", "attachement", "biais", "réplication"],
  mention: "Fiches pédagogiques, sans valeur de diagnostic ni de conseil de santé. Si tu traverses une période difficile, parles-en à un professionnel ou à un proche."
};
