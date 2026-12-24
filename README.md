# Scores neuro — application web (iPhone, Android, ordinateur)

Les mêmes six outils que l'application Android : NIHSS, ABCD2, EDSS, score de Garches, MG-ADL,
surface corporelle et IMC. Une page par item, page de bilan, export PDF pour NIHSS, EDSS, Garches et MG-ADL.

- Fonctionne hors connexion une fois ouverte une première fois.
- Aucune donnée n'est envoyée : les réponses restent dans le téléphone (effacées à la fermeture),
  l'identité du patient n'est jamais enregistrée.
- Aucune dépendance, aucune étape de compilation : ce dossier se publie tel quel.

## Mise en ligne (une seule fois), par exemple sur GitHub Pages

1. Créer un dépôt public sur GitHub et y déposer le contenu de ce dossier
   (`index.html` doit être à la racine).
2. Dans le dépôt : Settings → Pages → Source « Deploy from a branch », branche `main`, dossier `/ (root)`.
3. L'adresse est alors `https://<compte>.github.io/<dépôt>/`.

Le code est public, mais il ne contient aucune donnée de patient.

## Installation sur iPhone

1. Ouvrir l'adresse dans **Safari**.
2. Bouton Partager → **Sur l'écran d'accueil** → Ajouter.
3. L'icône « Scores neuro » s'ouvre ensuite en plein écran, comme une application.

Export PDF sur iPhone : « Partager » ouvre la feuille de partage (Mail, Messages, « Enregistrer dans Fichiers »…).

## Mise à jour

Déposer les nouveaux fichiers et changer `VERSION` dans `sw.js` : les téléphones prennent la nouvelle
version à l'ouverture suivante.

## Tests

`node --test tests/*.test.mjs` : mêmes cas de calcul que les tests de l'application Android.
