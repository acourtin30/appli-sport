# Appli sport

Application d'entraînement pour téléphone : objectif, planification automatique, saisie des séances, bibliothèque d'exercices, nutrition et progrès.
Thème noir, sobre. **Toutes les données restent sur le téléphone** (stockage local du navigateur), rien n'est envoyé sur un serveur.

## Installer sur son téléphone

1. Ouvrir **https://acourtin30.github.io/appli-sport** :
   - iPhone : dans **Safari**
   - Android : dans **Chrome**
2. Ajouter l'appli à l'écran d'accueil :
   - iPhone : bouton Partager → « Sur l'écran d'accueil »
   - Android : menu ⋮ → « Installer l'application »
3. Au premier lancement : profil → objectif → disponibilités → nombre de séances. Le plan est généré automatiquement.

L'appli fonctionne ensuite **hors ligne**, à la salle par exemple.

> ⚠️ Vider les données du navigateur efface tout. Pense à faire **Réglages → Exporter** de temps en temps (fichier `.json`), puis **Importer** pour restaurer.

## Fonctionnalités (V1)

- **Objectif** : sport (Hyrox, course, trail, force), épreuve, date, cible.
- **Disponibilités** : jours et créneaux (matin / midi / soir) libres, et nombre de séances par semaine.
- **Plan automatique** : séances placées sur tes créneaux, charge progressive (+6 %/semaine), une semaine de décharge toutes les 4 semaines, affûtage avant l'épreuve.
- **Séance** : une série à la fois, avec poids et reps (ou distance et temps) et minuteur de repos. Les valeurs de ta dernière séance sont reprises automatiquement.
- **Bibliothèque** : exercices par catégorie, tu peux ajouter les tiens.
- **Nutrition** : besoins du jour (kcal, protéines, glucides, lipides) selon le profil, l'objectif et la séance prévue.
- **Progrès** : volume par semaine, records, courbe de poids.

## Partager avec des amis

Envoie-leur simplement le lien. Chacun a ses propres données sur son téléphone.

## Développement

Pas de compilation : HTML, CSS et JavaScript (modules ES) à la racine.

```bash
python3 -m http.server 8000
# puis ouvrir http://localhost:8000
```

Structure :

```
index.html            page unique
css/app.css           styles
js/app.js             navigation et rendu
js/store.js           stockage local, export / import
js/data.js            exercices, sports, modèles de séances
js/plan.js            génération du plan
js/nutrition.js       calcul des besoins
js/workout.js         séances réalisées, statistiques
js/views/*.js         écrans
sw.js                 mode hors ligne
```

Après une modification, incrémente `VERSION` dans `sw.js` pour que les téléphones récupèrent la mise à jour.

## Mise en ligne (GitHub Pages)

Dans le dépôt : Settings → Pages → Source « Deploy from a branch » → branche `main`, dossier `/ (root)`.
