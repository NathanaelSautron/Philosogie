/* Analyse d'un énoncé de dissertation : repère les mots, leur place et la ponctuation.
   Règles simples et transparentes : elles posent des questions, elles ne remplacent pas la réflexion. */

const W = s => new RegExp(`(?<!\\p{L})(?:${s})(?:(?<=[’])|(?!\\p{L}))`, "giu");

const REGLES = [
  ["restriction", W("n[’]est-(?:ce|il|elle) qu(?:e|[’])|n[’]est qu(?:e|[’])|ne sont-(?:ils|elles) qu(?:e|[’])|seulement|uniquement|simplement"), "La restriction", "L’énoncé accorde déjà la chose et demande ce qu’elle est de plus. Ne perds pas une partie à prouver ce qui est accordé."],
  ["verbe", W("(?:ne )?peut-on|puis-je|pouvons-nous|(?:peut|peuvent)-(?:il|elle|ils|elles)"), "« Pouvoir »", "Deux sens à séparer : est-ce possible (en ai-je la capacité ?) et est-ce permis (en ai-je le droit ?). Lequel domine ici ?"],
  ["verbe", W("doit-on|dois-je|devons-nous|(?:doit|doivent)-(?:il|elle|ils|elles)"), "« Devoir »", "Obligation morale, contrainte de fait ou simple conseil ? Au nom de quoi le devrait-on ?"],
  ["verbe", W("faut-il"), "« Falloir »", "Il faut… pour obtenir quoi ? Cherche le but caché. Est-ce une condition, une prudence ou un devoir ?"],
  ["verbe", W("suffit-il|suffit-elle|suffisent-(?:ils|elles)|suffit"), "« Suffire »", "L’énoncé accorde que la condition est utile. La question porte sur ce qui manque encore."],
  ["verbe", W("a-t-on raison|avons-nous raison"), "« Avoir raison de »", "Est-ce vrai, est-ce légitime, est-ce avantageux ? Trois manières d’avoir raison."],
  ["verbe", W("a-t-on besoin|avons-nous besoin|a-t-(?:il|elle) besoin|ont-(?:ils|elles) besoin"), "« Avoir besoin »", "Besoin vital, moyen utile ou désir déguisé en besoin ?"],
  ["verbe", W("est-ce que|est-ce|est-il|est-elle|sont-ils|sont-elles|suis-je|sommes-nous|est-on"), "Le verbe « être »", "Identité, ressemblance ou simple qualité ? Dire que A est B n’a pas le même sens dans les trois cas."],
  ["interrogatif", W("pourquoi"), "« Pourquoi »", "Cause (par quoi ?) ou but (en vue de quoi ?) ? Et le fait est présenté comme acquis : l’est-il ?"],
  ["interrogatif", W("comment"), "« Comment »", "On demande un moyen ou une manière. L’énoncé suppose que la chose est possible."],
  ["interrogatif", W("à quoi"), "« À quoi »", "On cherche une utilité ou un signe. Tout doit-il servir à quelque chose ?"],
  ["interrogatif", W("qu[’]est-ce qu(?:e|[’])|qu[’]est-ce qui|quels?|quelles?|que(?= \\p{L}+-)"), "Mot interrogatif ouvert", "Un oui ou un non ne suffit pas. Il faut approfondir la réponse par étapes."],
  ["quantite", W("toujours|jamais|parfois|souvent"), "Adverbe de fréquence", "Cherche l’exception, et la règle qui l’explique. Que devient la question si tu enlèves ce mot ?"],
  ["quantite", W("encore|désormais|aujourd[’]hui|déjà"), "Adverbe de temps", "Il suppose un avant et un après. Qu’est-ce qui aurait changé ?"],
  ["quantite", W("tout|toute|tous|toutes|aucune?|chacun|chaque"), "La totalité", "Un seul contre-exemple suffit à répondre non. Le vrai travail est donc de trouver le critère qui permet de trier."],
  ["quantite", W("vraiment|réellement|véritable(?:ment)?|nécessairement|forcément"), "Adverbe d’exigence", "Il sépare l’apparence et la réalité, ou le fréquent et le nécessaire. Laquelle de ces séparations est en jeu ?"],
  ["quantite", W("naturel(?:le)?s?|naturellement"), "« Naturel »", "Spontané, inné, normal ou conforme à une essence ? Ce mot cache souvent un jugement de valeur."],
  ["lien", W("et"), "« Et »", "Addition, opposition, cause, dépendance ? Le lien peut être tout le sujet."],
  ["lien", W("ou"), "« Ou »", "Faut-il vraiment choisir ? Teste d’abord si les deux termes s’excluent."],
  ["lien", W("sans"), "« Sans »", "Absence totale ou simple manque ? Imagine concrètement la situation où la chose a disparu."],
  ["lien", W("contre|malgré"), "Un mot d’opposition", "Un conflit est supposé. Est-il réel, ou vient-il de la façon dont on définit les termes ?"],
  ["personne", W("on"), "« On »", "Qui est ce « on » : tout homme, un citoyen, une époque, moi ?"],
  ["personne", W("nous|je|moi|notre|nos|mon|ma|mes|se|soi"), "La personne", "Qui parle ? L’énoncé engage celui qui le lit : est-ce chacun séparément ou tous ensemble ?"]
];

const SANS_INVERSION = /(?:-t-(?:il|elle|on)|-(?:il|elle|on|ils|elles|je|nous|vous|ce))(?!\p{L})/iu;

export function analyser(brut) {
  const texte = String(brut || "").trim().replace(/'/g, "’").replace(/\s+/g, " ").slice(0, 300);
  if (!texte) return null;
  const marques = [];
  const pose = (debut, fin, type, titre, note) => {
    if (marques.some(m => debut < m.fin && fin > m.debut)) return;
    marques.push({ debut, fin, type, titre, note });
  };
  for (const [type, re, titre, note] of REGLES) for (const m of texte.matchAll(re)) pose(m.index, m.index + m[0].length, type, titre, note);
  for (const m of texte.matchAll(/-t-(?:il|elle|on)|-(?:ils|elles|il|elle|on)(?!\p{L})/giu)) pose(m.index, m.index + m[0].length, "verbe", "L’inversion du sujet", "Elle fait la question. Le mot placé avant le verbe est interrogé ; ce qui vient après sert de critère. Essaie d’intervertir les deux : quel autre sujet obtiens-tu ?");

  // Ponctuation
  const question = /\?\s*[»"]?$/.test(texte);
  const guillemets = /^[«"“].*[»"”]\s*\.?$/.test(texte);
  for (const m of texte.matchAll(/[?!:;,…]|\.{3}|[«»“”"]/gu)) {
    const c = m[0], p = (t, n) => pose(m.index, m.index + c.length, "ponctuation", t, n);
    if (c === "?") p("Le point d’interrogation", "Une réponse est attendue. Ta conclusion doit pouvoir se dire en une phrase.");
    else if (c === "!") p("Le point d’exclamation", "Émotion, ordre ou ironie ? Demande-toi qui a intérêt à s’exclamer.");
    else if (c === ",") p("La virgule", question && !SANS_INVERSION.test(texte) ? "Elle remplace le verbe et marque l’étonnement : deux termes inattendus sont rapprochés. Explique d’abord ce qui surprend." : "Que sépare-t-elle, que rapproche-t-elle ? Si elle remplace un verbe, elle vaut presque un signe égal.");
    else if (c === ":" || c === ";") p("Une pause", "Le second membre explique, prolonge ou contredit le premier : lequel des trois ?");
    else if (c === "…" || c === "...") p("Les points de suspension", "La pensée est laissée ouverte. Quelle suite attends-tu, et pourquoi ne pas la dire ?");
    else p("Les guillemets", guillemets ? "Une voix parle. Restitue sa thèse avant de la discuter." : "Le mot est mis à distance. Est-il bien choisi ? Commence par là.");
  }

  const mots = texte.replace(/[?.!«»“”"…,:;]/g, " ").trim().split(/\s+/);
  const inversion = SANS_INVERSION.test(texte);
  const ouvert = question && /^(?:[«"“] ?)?(?:pourquoi|comment|à quoi|en quoi|de quoi|sur quoi|que |qu’|qui |quel|où |quand|d’où|jusqu’où)/iu.test(texte) && !/^qu’est-ce que .* n’est-/iu.test(texte);
  const verbal = /(?<!\p{L})(?:est|sont|a|ont|n’est|n’a|doit|doivent|peut|peuvent|faut|fait|font|rend|rendent|nous|se)(?!\p{L})/iu.test(texte);
  let forme, plan, conseil;
  if (guillemets) [forme, plan, conseil] = ["Citation", "citation", "Expliquer la thèse, chercher ce qui lui résiste, puis dire à quelles conditions elle reste juste."];
  else if (/ ou /i.test(texte) && question && !ouvert) [forme, plan, conseil] = ["Alternative", "dialectique", "Vérifier d’abord que les deux termes s’excluent : la troisième partie peut refuser le choix."];
  else if (ouvert) [forme, plan, conseil] = ["Question ouverte", "progressif", "Avancer de la réponse immédiate à celle qui éclaire les autres. « Oui / non » n’a pas de sens ici."];
  else if (question && inversion) [forme, plan, conseil] = ["Question fermée", "dialectique", "Défendre la réponse évidente, montrer ce qu’elle n’explique pas, puis déplacer la question."];
  else if (question) [forme, plan, conseil] = ["Rapprochement étonné", "dialectique", "Expliquer d’abord pourquoi on a pu rapprocher ces termes, puis trancher."];
  else if (/ et /i.test(texte) && mots.length <= 7 && !verbal) [forme, plan, conseil] = ["Deux notions reliées", "relationnel", "Le sujet est le lien. N’écris jamais une partie sur l’une puis une partie sur l’autre."];
  else if (mots.length <= 3 && !texte.includes(",") && !verbal) [forme, plan, conseil] = ["Notion seule", "paradoxes", "Rien n’est demandé : fais naître toi-même deux tensions, dont la seconde sort de la première."];
  else [forme, plan, conseil] = ["Affirmation", "citation", "Personne ne pose de question : comprends dans quelle situation on peut dire cela, puis éprouve-en les limites."];

  if (!question) marques.push({ debut: -1, fin: -1, type: "ponctuation", titre: "Pas de point d’interrogation", note: "Aucune réponse n’est demandée. À toi d’inventer la question que cette phrase fait naître." });
  if (/^(?:le|la|l’)/iu.test(texte) && !texte.includes("’on ")) marques.push({ debut: -1, fin: -1, type: "place", titre: "Une notion en tête, avec l’article défini", note: "Elle est posée comme une réalité unique. Essaie le pluriel ou « un » : la question change-t-elle ?" });

  return { texte, forme, plan, conseil, marques: marques.sort((a, b) => (a.debut < 0) - (b.debut < 0) || a.debut - b.debut) };
}
