# Gestion budget

Petite application web pour suivre son budget : revenus, charges, dépenses,
cashback et arrondi automatique, économies potentielles, simulation de
placement, exemples de produits financiers et synthèse visuelle,
**le tout avec AUCUNE FUITE DE DONNÉE !!**

**Version actuelle :** v1.29.0 (historique dans [`patchNote.txt`](patchNote.txt))

**Démo en ligne :** https://gt-steeve.github.io/gestionBudget/

**Dépôt GitHub :** https://github.com/GT-Steeve/gestionBudget

> **Avertissement :** cet outil ne fournit qu'une **estimation**. Il ne tient
> pas compte de nombreux paramètres réels (inflation, fiscalité, frais…) et
> les simulations de rendement supposent un taux annuel constant, ce qui
> n'est jamais le cas d'un placement réel. Il ne remplace pas un conseil
> financier.

## Fonctionnalités

- **Revenus, charges & dépenses** — saisie par catégorie via une pop-up
  guidée (un champ par étape), totaux mensuels et annuels (× 12) calculés
  automatiquement, édition et suppression en ligne. Ressources : Salaire,
  Aide, Économie, Réserve et Autre ; **Économie** et **Réserve** sont des
  ressources **ponctuelles** : comptées dans le mois, jamais dans les calculs
  par an (« Ponctuel » dans la colonne Annuel), et affichées dans Suivi
  seulement dans leur mois. Le **budget** = ressources − charges (par mois et
  par an), et le **budget restant** de la page Dépenses en retire les
  dépenses du mois. Catégories de dépenses dont **Fast-food**, **Repas
  travail** et **Beauté**. La page Revenus résume Ressources et Budget du
  mois. Sur mobile, l'écran s'adapte au clavier : la pop-up reste au-dessus
  et le champ saisi reste visible. Les dépenses se suivent
  au mois ; un bouton Suivi mène au calendrier. Le Suivi donne accès à
  l'historique des mois précédents (bouton Historique, sous le calendrier) : un mois à la fois, choisi avec des flèches (une flèche
  disparaît quand il n'y a plus de mois archivé de ce côté).
- **Pop-up Détail** (bouton œil sur chaque revenu, charge et dépense) —
  libellé, catégorie, montant, annuel, cashback et RoundUp, avec la date et
  l'heure d'ajout. Le bouton **Modifier** rend ces valeurs éditables
  (Valider / Annuler), date et heure comprises.
- **Sélecteurs maison** — catégories, calendrier (avec choix de l'année) et
  heure à molettes chiffre par chiffre, en boutons plutôt que les listes et
  sélecteurs natifs du navigateur, plus lisibles sur mobile.
- **Suivi** — calendrier du mois, une case par jour (toutes de même hauteur) :
  le cumul du jour (revenus − charges − dépenses) sur la ligne du numéro, le
  solde en fin de journée dessous, et une pastille par type présent (revenu,
  charge, dépense), regroupée avec son total quand il y en a plusieurs. La
  check-list (Revenus, Charges, Dépenses, Restant) filtre seulement l'affichage :
  solde et cumul comptent toujours tous les évènements. Toucher un jour avec
  activité agrandit sa case en pop-up (effet de zoom) : évènements du jour,
  total (dès deux évènements) et solde en fin de journée.
- **Activité du jour à sauvegarder ou imprimer** — dans le pop-up du jour de
  Suivi et du calendrier CashBack / Round Up, une icône **Sauvegarder** (PDF,
  Word ou Google Docs, comme la page Sauvegarder) et, sur bureau seulement,
  une icône **Imprimer** : un rapport court reprend l'activité affichée
  (tableau des lignes et total ; taux du cashback dans l'en-tête de colonne).
- **Répartition par catégorie** — vue synthétique des revenus, des charges et
  des dépenses avec barres de proportion. Un appui sur une catégorie (ou sur
  la barre d'un produit ou d'une habitude, dont le nom sert à le renommer)
  ouvre un pop-up simplifié : libellé, date, heure et montant de chaque
  ligne, puis le total.
- **CashBack & RoundUp** — estimation du cashback reversé par la banque et de
  l'arrondi automatique (différence mise de côté, comme sur Trade Republic),
  activables ligne par ligne dès l'ajout d'une charge ou d'une dépense. Un
  montant déjà rond est arrondi au multiple suivant (x1 → 1,00 €, x2 → 2,00 €).
  Sous le calendrier des gains, **Tout voir** ouvre la liste CashBack ou
  Round Up : un appui sur une ligne affiche son détail (modifiable et
  effaçable).
- **Économie potentielle** — comparez une charge à une alternative
  (fournisseur moins cher, autre offre…) et voyez l'économie mensuelle/annuelle.
  Avant de l'appliquer, chaque comparaison se modifie en ligne (poste de
  charge, option, montant actuel et nouveau) ou via le bouton œil
  (**Modifier**) ; les économies déjà appliquées ne se modifient pas.
- **Simulateur de placement** — construire un placement long terme en 3 étapes
  puis un aperçu : **Objectif** (épargne de départ, versement mensuel avec
  exemples prêts à l'emploi et bouton « Simuler avec mes économies
  mensuelles », durée, rendement hypothétique avec un avis selon le taux —
  prudent, modéré, dynamique ou très optimiste —, courbe du compte), **Produits** (catalogue d'ETF, d'actions
  et d'obligations, repris aussi de la page Produits financiers, avec fiche,
  top 10 et rendement moyen, produits à créer ou à modifier),
  **Répartition** (montant au départ et par mois sur chaque produit, sans
  dépasser le budget ; un œil après le nom rouvre la fiche du produit) et **Aperçu** (liste d'achats et exposition par
  sociétés, secteurs et pays). Les données sont gardées dans le budget actif.
- **Produits financiers** — exemples concrets d'actions, d'obligations et
  d'ETF (dont des ETN crypto) classés par onglets, avec ISIN et un bouton
  « Voir la fiche » qui ouvre la même fiche que le simulateur de placement
  (rendement, frais, top 10, source [justETF](https://www.justetf.com/fr/)
  datée). Accessible depuis l'Annexe.
- **Annexe** — lexique des termes financiers courants (action, obligation,
  ETF, cashback, arrondi automatique).
- **Synthèse graphique** — quatre tuiles cliquables en haut (Ressources,
  Charges, Budget vers le Suivi, Charges + dépenses du mois vers les
  Dépenses), puis un camembert de répartition des dépenses et un graphique
  en barres, par mois ou par an.
- **Bugs et améliorations** — bouton rond en bas à droite de chaque page : un
  pop-up pour noter un bug ou une idée (type, titre, date, commentaire) et un
  onglet pour relire et effacer les retours déposés. Un appui sur un retour
  l'affiche en grand (commentaire complet), avec un crayon pour le modifier
  (Retour / Valider) ; une croix ferme la pop-up à tout moment et seule la
  liste défile, même avec beaucoup de retours. Le bouton rond **Envoyer** (avion
  en papier, en haut à gauche) télécharge tous les retours dans un fichier
  Markdown (`retours-AAAA-MM-JJ.md`, bugs puis améliorations), prêt à être
  résumé en prompt. Ils restent sur l'appareil,
  rien n'est envoyé.
- **Sauvegarder** — page dédiée, qui commence par un choix :
  - **Dans un document** : un rapport à lire, imprimer ou partager, au format
    **PDF** (fenêtre d'impression du navigateur, « Enregistrer en PDF »),
    **Word** (fichier `.docx` généré dans le navigateur, sans bibliothèque)
    ou **Google Docs** (le même `.docx`, à importer dans Google Drive : aucune
    connexion n'est faite). Quatre tuiles de modèle, chacune avec la liste de
    ce qu'elle contient : **Simple** (synthèse + dépenses du mois),
    **Standard** (+ revenus, charges, placement), **Complet** (+ historique
    des dépenses, économie, cashback, RoundUp) et **Personnalisé**, où un
    interrupteur par élément choisit le contenu (synthèse et historique des
    dépenses par défaut) ; activer l'historique ouvre le choix de la période
    (« De [mois] À [mois] » parmi les mois archivés). Sur mobile, un
    assistant en deux étapes (format, puis modèle) : son titre suit le format
    (« Sauvegarder dans un PDF »…) et les modèles défilent en carrousel, avec
    des flèches. Le document ne contient que le rapport.
  - **Votre budget** : après confirmation, toutes les données du budget sont
    enregistrées dans un fichier **`.gbudget`**, propre à l'application et
    réservé au transfert vers un autre appareil (import depuis la page Paramètres).
- **Imprimer** (bureau) — page dédiée avec les mêmes modèles, qui imprime
  directement le rapport. Les boutons « Exporter » (PDF) et « Imprimer » restent
  aussi disponibles sous la synthèse.
- **Budgets** — plusieurs budgets indépendants sur le même appareil (le vôtre,
  celui d'un proche…) : chacun garde ses propres revenus, charges, dépenses et
  placements, sans rien mélanger. Chaque budget de la liste affiche ses
  revenus, charges, dépenses du mois et son budget, avec un bouton œil pour
  masquer ses montants. Création d'un budget vide ou pré-rempli (point de
  départ choisi dans une pop-up), changement, renommage et suppression depuis
  la page Paramètres. **Import** d'un budget à partir du fichier `.gbudget` de la page
  Sauvegarder (glisser-déposer sur bureau) ; les `.docx` / PDF « Rapport +
  données » des versions précédentes restent acceptés. Tout autre fichier est
  refusé (rapport sans données, autre application, sauvegarde modifiée), et un
  nom déjà pris doit être changé. Après une création ou un import, l'application ouvre
  la page où continuer et y confirme l'action dans une pop-up.
- **Guide** — au premier lancement, ou à l'ouverture d'un budget créé vide,
  l'application démarre vide et ouvre la page Guide : présentation des étapes
  (revenus, charges, dépenses, économies, placement), puis deux choix, collés
  en bas de l'écran dans des tuiles translucides qui laissent voir le texte
  à faire défiler derrière.
  **Simuler un budget** y charge un budget fictif, à modifier pour
  apprendre sur le tas ; **Suivre le guide** accompagne pas à pas, avec en haut
  de chaque page l'étape en cours (Revenus → Charges → Dépenses → Économie →
  Placement) et un bouton qui ouvre l'ajout. L'avancement est gardé par budget ;
  la page reste accessible depuis le menu.
- **Budget d'exemple** — un budget fictif complet (dépenses du mois et des
  deux mois précédents, comparaisons, placement) pour découvrir chaque page.
  Il s'ouvre à part et le bouton « Fermer l'exemple » le supprime en ramenant
  au budget d'avant : vos données ne sont jamais touchées.
- **Sélecteur de budget** — en haut du menu (au centre de la barre sur
  mobile, en haut du menu latéral déplié sur tablette et bureau) : liste des
  budgets pour passer de l'un à l'autre, et bouton « + Nouveau » qui ouvre la
  création d'un budget. Sur mobile, une pop-up « Changer » : le budget actuel
  au centre, avec un bouton crayon pour le renommer sur place : le titre
  devient « Renommer » et les boutons « Retour » / « Valider » (Entrée
  valide, Échap revient, nom déjà pris refusé) ; puis les autres budgets. Le premier
  budget s'appelle « Découverte » par défaut.
- **Paramètres** — gestion des budgets (voir ci-dessus), taille d'affichage petite (100 %), normale (115 %, par
  défaut) ou agrandie (130 %), comme le zoom du navigateur, et thème clair ou sombre (automatique selon le système
  tant qu'aucun choix n'est fait).
- **Écran de chargement** — si une page met plus d'un quart de seconde à
  s'afficher, une animation de pièces se joue avec l'étape en cours
  (revenus, charges, dépenses, économies, synthèse) : un joli tas, trois
  piles, puis une pyramide d'où sort une étoile, avec des monnaies tirées au
  hasard (€ $ £ ¥ ₱ ₩) : trier son argent, bâtir, puis faire fructifier son
  capital. Une fois la page prête, l'animation n'est pas coupée net : elle va
  au bout de l'étape suivante (le tas devient trois piles ; les piles
  deviennent la pyramide, montée plus vite, et son étoile), ou au bout de
  « Objectif atteint » si elle y est déjà, puis disparaît en fondu (6 s au
  plus). Le contenu arrive ensuite bloc par bloc. Rien ne s'affiche sur un
  chargement rapide, et l'animation reste figée sur sa dernière étape si
  l'appareil demande des animations réduites.
  L'animation existe en **deux versions** :
  - **version 2** (par défaut) — utilisée par l'écran de chargement de
    toutes les pages ;
  - **version 1** — la même, précédée d'une pluie de pièces (« Les pièces
    tombent ») ; elle est **réservée à la page Placement** pour de futures
    fonctionnalités et n'est utilisée nulle part pour l'instant.
- **Interface responsive** — sur bureau, menu latéral replié sur ses icônes
  qui se déplie au survol ; sur tablette, menu latéral déplié ; sur mobile,
  icône du projet à gauche (vers la Synthèse), sélecteur de budget au centre,
  Paramètres en icône à droite et onglets en dessous (Synthèse, Ressources…, puis Guide et À propos en dernier).
- Toutes les données restent **dans le navigateur** (`localStorage`) —
  aucun serveur, aucun compte. Effacer l'historique et les données de
  navigation les efface aussi (rappel en pied de chaque page).
- **Aucune connexion sortante** — chaque page déclare une
  Content-Security-Policy (`connect-src 'none'`, aucun script ni fichier
  externe) : même un script ajouté par erreur ne pourrait rien envoyer.
  `npm run build` échoue si une page n'en a pas.

  **Pourquoi bloquer les connexions ?** Ça sert aux deux : contre les
  intrusions, et surtout contre la fuite de données. L'application manipule
  des données financières personnelles et lit des contenus qui viennent de
  l'extérieur : des fichiers importés (`.gbudget`, Word, PDF) et des noms
  saisis. Si un jour un bug laissait passer du code caché dans un de ces
  contenus (une attaque « XSS », c'est-à-dire une injection de script), deux
  protections s'appliquent :
  - **Contre l'intrusion** : `script-src 'self'`. Le navigateur n'exécute que
    les fichiers JS du site, jamais un script glissé dans la page ou chargé
    depuis un autre site.
  - **Contre la fuite** : `connect-src 'none'`, `img-src 'self' data:` et
    `form-action 'none'`. Même si un script malveillant tournait quand même,
    il ne pourrait rien envoyer : ni requête réseau, ni « fausse image » vers
    un serveur pirate (une technique classique pour faire sortir des données),
    ni envoi de formulaire.

## Utilisation

Aucune installation ni dépendance : ouvrez simplement `index.html` dans un
navigateur, ou servez le dossier avec n'importe quel serveur statique.

```bash
python3 -m http.server
```

## Stack technique

HTML, CSS et JavaScript « vanilla » côté application : aucun framework, aucun
bundler, aucune étape de build pour faire tourner le site (ouvrir `index.html`
suffit). Un outillage Node existe en parallèle uniquement pour la qualité et
les releases (lint, tests, CI/CD) — voir « Contribuer » ci-dessous.

- `index.html` — tableau de bord (page d'accueil)
- `pages/` — pages dédiées (Revenus, Dépenses, Charges, Suivi, CashBack/RoundUp,
  Économie, Placement, Produits financiers, Guide, Annexe, Sauvegarder (`exporter.html`), Imprimer,
  Paramètres, À propos, Vos données ; `budget.html` ne fait que rediriger vers
  la section Budget des Paramètres)
- `assets/css/style.css` — thème (clair/sombre), taille agrandie, mise en page, responsive, impression
- `assets/js/script.js` — logique des pages du tableau de bord (rendu, saisie, stockage local)
- `assets/js/state.js` — état de l'application : catégories, budget d'exemple, lecture des données enregistrées ou importées et archivage mensuel, partagé avec les tests
- `assets/js/ui.js` — outils d'interface partagés : formats, éléments DOM, pop-ups (pile, Échap, focus), choix en boutons, ajout guidé, tracés SVG
- `assets/js/report.js` — rapport d'export et d'impression, sauvegarde du budget (pages Sauvegarder et Imprimer)
- `assets/js/guide.js` — guide de démarrage : page Guide, premier usage, étape en cours sur les pages
- `assets/js/docx.js` — génération de fichiers Word (.docx) dans le navigateur (XML Word + archive ZIP), partagée avec les tests
- `assets/js/pdflink.js` — données du budget dans le lien de la page de garde du rapport PDF, et leur relecture à l'import
- `assets/js/calc.js` — calculs financiers purs (intérêts composés, plan d'épargne, économies), partagés avec les tests
- `assets/js/placement.js` — simulateur de placement de la page Placement (étapes Objectif, Produits, Répartition, Aperçu)
- `assets/js/placement-data.js` — catalogue du simulateur : ETF, actions et obligations (rendement, top 10, pays et secteurs), relevés le 28 nov. 2026
- `assets/js/fiche.js` — fiche produit (rendement, top 10, source datée), partagée par le simulateur et la page Produits financiers
- `assets/js/produits.js` — page Produits financiers : « Voir la fiche » ouvre la fiche du produit en pop-up
- `assets/js/budgets.js` — budgets : liste, budget actif, données de chaque budget sous sa propre clé `localStorage`, fichier de sauvegarde `.gbudget`
- `assets/js/coin-story.js` — animation CoinStory (source unique, deux versions : v2 par défaut, v1 avec pluie de pièces réservée à la page Placement), utilisée par l'écran de chargement et par la démo
- `assets/js/start.js` — page de départ : en arrivant sur le site, l'accueil envoie sur la page Dépenses (une fois par session d'onglet), inclus dans le `<head>` de `index.html`
- `assets/js/loader.js` — écran de chargement « pièces » (CoinStory version 2), inclus dans le `<head>` de chaque page juste après `coin-story.js`
- `assets/js/nav.js` — menu, sélecteur de budget, thème et taille d'affichage, bouton « Fermer l'exemple », effacement des données
- `assets/js/budget.js` / `assets/js/parametres.js` — page Paramètres : gestion des budgets, puis affichage (taille, thème)
- `assets/js/tabs.js` — onglets accessibles (page Produits financiers)
- `assets/img/` — favicons et image de partage (Open Graph)
- `animation-pieces/` — démo de l'animation CoinStory (ouvrir `animation-pieces/index.html`, qui charge `assets/js/coin-story.js` et `assets/css/style.css`) : lecture, pause, navigation entre les étapes, thème clair/sombre et bascule entre la version 1 et la version 2. Hors site publié.

## Contribuer

Le dépôt utilise [Conventional Commits](https://www.conventionalcommits.org/fr/)
et une release automatisée :

```bash
npm install       # installe l'outillage (lint, tests, hooks Git)
npm run lint      # ESLint sur assets/js
npm test          # Vitest sur calc.js, budgets.js, docx.js et pdflink.js
npm run build     # vérifie les références des pages et la version de cache des CSS/JS
npm run bump-assets  # augmente le ?v= des CSS/JS après les avoir modifiés
```

Les hooks Git (Husky) vérifient localement le message de commit, le lint,
les tests et le build avant chaque commit.

Les pages chargent les CSS/JS avec un numéro de cache (`style.css?v=1.01.25`).
Après toute modification d'un fichier de `assets/css` ou `assets/js`, lancez
`npm run bump-assets` : sinon le build échoue, car les navigateurs garderaient
l'ancienne version en cache.

Toute PR passe par la CI (lint, tests, build) ; une fois
mergée sur `main`, si tout est vert, **semantic-release** détermine la
prochaine version à partir des commits (`fix` → patch, `feat` → minor,
`BREAKING CHANGE` → major), génère le tag, le `CHANGELOG.md` et la GitHub
Release, puis le site est déployé sur GitHub Pages.

## Licence

Distribué sous licence [MIT](LICENSE).
