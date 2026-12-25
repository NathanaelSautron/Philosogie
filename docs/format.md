# Format des fiches

Un fichier par rubrique dans `content/philo/` et `content/psycho/`. Une fiche commence par `#`, un champ par `##` :

```
# identifiant :: Titre :: Sous-titre
## champ
Texte, avec **gras** et *italique*.
```

Les champs acceptés dépendent de la rubrique : copier une fiche voisine. `npm run content` signale un champ manquant, inconnu ou un lien cassé.

| Élément | Écriture |
|---|---|
| Exemple | `### Titre`, puis `Fait :`, `Montre :`, `Limite :` |
| Flashcard | `Question => Réponse` |
| QCM | `? question`, `+ bonne réponse`, `- mauvaise réponse`, `> explication` |
| Citation | `« texte » \| *Œuvre*, passage` |

Les ateliers lisent `content/methode/plans.json`, `comparer.json` et `ordre.json`.
