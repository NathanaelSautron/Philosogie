# Philo & Psycho

Site pour apprendre la philosophie et la psychologie, et s'entraîner à la dissertation.

| Partie | Contenu |
|---|---|
| **Philosophie** | 10 moments d'histoire, les 17 notions de terminale, les 9 rubriques d'ECG 1re année, 26 auteurs |
| **Psychologie** | 8 moments d'histoire, 8 thèmes, 16 expériences avec leurs limites, 18 auteurs |
| **Méthode** | 11 leçons et 5 ateliers : décortiquer un sujet, comparer des énoncés, choisir un plan, construire un paragraphe, remettre un paragraphe en ordre |

Chaque versant a aussi des flashcards, des QCM corrigés et un carnet personnel. La progression reste dans le navigateur, sans compte.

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

Dans GitHub : Settings → Pages → Source → **GitHub Actions**. Chaque envoi sur `main` vérifie puis publie le site.
