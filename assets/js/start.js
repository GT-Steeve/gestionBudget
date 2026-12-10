/* ==========================================================================
   Gestion budget — page de départ : en arrivant sur le site (première page
   de la session de l'onglet), l'accueil envoie sur la page Dépenses, celle
   qu'on utilise au quotidien. Inclus dans le <head> de index.html seulement,
   avant tout le reste, pour partir sans afficher l'accueil.
   Ensuite, pendant la session, l'accueil (Synthèse) s'ouvre normalement :
   bouton Accueil, fin du guide… nav.js note l'arrivée sur les autres pages.
   Sans stockage de session (navigation privée stricte…), rien ne change.
   ========================================================================== */
'use strict';

(() => {
  const KEY = 'gestion-budget-arrivee';
  try {
    if (sessionStorage.getItem(KEY)) return;
    sessionStorage.setItem(KEY, '1');
    location.replace('pages/depenses.html');
  } catch { /* stockage indisponible : on reste sur l'accueil */ }
})();
