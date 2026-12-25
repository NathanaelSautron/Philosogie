# Philosogie

Site pour réviser la philosophie et la psychologie, construit sur le modèle de finance-prep. L'accueil ouvre sur deux versants ; chacun a sa barre latérale et son identité visuelle.

| Versant | Onglets |
|---|---|
| **Philosophie** | Histoire (10), Exemples Terminale (17), Exemples Prépa ECG 1re année (9), Auteurs (26), Méthode de la dissertation (11 leçons), Ateliers (5) |
| **Psychologie** | Histoire (8), Exemples par thème (8), Expériences (16), Auteurs (18) |

Les deux ont aussi des flashcards, des QCM corrigés, des cartes mentales et un carnet. La progression reste dans le navigateur, sans compte.

## Lancer le site

Il faut seulement Node 20 ou plus, sans installation de paquets.

```bash
npm run serve
```

Puis ouvrir http://localhost:8000/.

## Ajouter ou corriger une fiche

1. Modifier un fichier de `content/` (format : [docs/format.md](docs/format.md)).
2. Lancer `npm run content`.
3. Lancer `npm run check`, puis publier.

## Les livres

Ils sont dans le dépôt **privé** `philo-psycho-sources`, à cloner à côté de celui-ci. Aucun livre ni extrait n'entre ici : `npm run check` le vérifie. L'état des citations est dans [docs/citations.md](docs/citations.md).

## Mise en ligne

Le site est à l'adresse https://nathanaelsautron.github.io/Philosogie/.

Chaque envoi sur `main` lance les vérifications, puis copie le site sur la branche `gh-pages`, que GitHub Pages publie. Ne pas modifier `gh-pages` à la main. Réglage attendu : Settings → Pages → Deploy from a branch → `gh-pages`, `/ (root)`.
