/* ==========================================================================
   Gestion budget — état de l'application (partagé navigateur + Node/tests) :
   catégories, budget vide ou d'exemple, lecture des données enregistrées ou
   importées (nettoyées champ par champ) et archivage mensuel des dépenses.
   Sans DOM ni stockage : script.js lit et écrit localStorage.
   ========================================================================== */
'use strict';

(function (root, factory) {
  const state = factory();
  if (typeof module === 'object' && module.exports) module.exports = state;
  if (root) root.BudgetState = state;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  const CATEGORIES = ['Loyer', 'Factures', 'Courses', 'Transport', 'Abonnements', 'Activité', 'Plaisir', 'Assurance', 'Épargne', 'Placement', 'Prêt', 'Famille / Proche', 'Autre'];
  // Budget : une somme de départ (ex. économies pour les vacances), pour suivre
  // ses dépenses à partir d'un montant mis de côté plutôt que d'un revenu.
  const REV_CATEGORIES = ['Salaire', 'Aide', 'Économie', 'Réserve', 'Autre'];
  /** Ressources ponctuelles : comptées dans le mois, jamais répétées sur l'année
      (exclues des calculs « par an », × 12) ni d'un mois à l'autre dans Suivi. */
  const REV_PONCTUELLES = ['Économie', 'Réserve'];
  const isPonctuel = (r) => REV_PONCTUELLES.includes(r?.categorie);
  const DEP_CATEGORIES = ['Course', 'Alimentaire', 'Transport', 'Shopping', 'Divertissement', 'Sortie', 'Détente', 'Équipement', 'Entretien ménager', 'Cadeau', 'Famille / Proche', 'Santé', 'Amende', 'Imprévu', 'Restaurant', 'Fast-food', 'Repas travail', 'Beauté', 'Épargne', 'Placement', 'Autre'];
  const DEFAULT_RATES = [2, 10]; // rendements annuels proposés par défaut, en % (modifiables)
  const MAX_RATE = 100;          // plafond des rendements saisis, en %
  const ROUND_UP_OPTIONS = [1, 2, 3, 5, 10]; // multiples disponibles pour le RoundUp, en €

  const uid = () => Math.random().toString(36).slice(2, 9);
  const num = (v) => {
    const n = parseFloat(String(v).replace(',', '.'));
    return Number.isFinite(n) && n > 0 ? n : 0;
  };
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  /** Clé « AAAA-MM » du mois d'une date, pour comparer/archiver par mois. */
  const monthKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
  /** Taux saisi : valeur absente → défaut ; sinon entre 0 et MAX_RATE. */
  const readRate = (v, fallback) => (v === undefined || v === null || v === '' ? fallback : clamp(num(v), 0, MAX_RATE));

  /** Budget fictif complet (budget d'exemple ou budget pré-rempli), daté par rapport à now. */
  function exampleState(now = new Date()) {
    const loyer = { id: uid(), categorie: 'Loyer', nom: 'Loyer', mensuel: 1200 };
    const elec = { id: uid(), categorie: 'Factures', nom: 'Électricité', mensuel: 120 };
    const inter = { id: uid(), categorie: 'Factures', nom: 'Internet + mobile', mensuel: 90 };
    const courses = { id: uid(), categorie: 'Courses', nom: 'Courses alimentaires', mensuel: 400 };
    const transport = { id: uid(), categorie: 'Transport', nom: 'Pass transport', mensuel: 90 };
    const assurance = { id: uid(), categorie: 'Assurance', nom: 'Assurance habitation', mensuel: 25 };
    const abos = { id: uid(), categorie: 'Abonnements', nom: 'Netflix + Spotify', mensuel: 30 };
    const livret = { id: uid(), categorie: 'Épargne', nom: 'Livret A', mensuel: 150 };

    // Dépenses datées par rapport à aujourd'hui : mois en cours (jours déjà
    // passés uniquement) et deux mois précédents, archivés dans l'historique.
    const depense = (monthsAgo, day, categorie, nom, montant) => {
      const d = new Date(now.getFullYear(), now.getMonth() - monthsAgo, 1, 12);
      d.setDate(monthsAgo ? day : Math.min(day, now.getDate()));
      return { id: uid(), categorie, nom, montant, ajout: d.toISOString() };
    };
    const archive = (monthsAgo, items) => ({
      mois: monthKey(new Date(now.getFullYear(), now.getMonth() - monthsAgo, 1)),
      total: items.reduce((sum, d) => sum + d.montant, 0),
      items
    });

    return {
      revenus: [
        { id: uid(), categorie: 'Salaire', nom: 'Salaire net', mensuel: 2300 },
        { id: uid(), categorie: 'Aide', nom: 'Aide enfant', mensuel: 150 }
      ],
      charges: [loyer, elec, inter, courses, transport, assurance, abos, livret],
      depenses: [
        depense(0, 2, 'Alimentaire', 'Boulangerie', 8.4),
        depense(0, 4, 'Transport', 'Essence', 55),
        depense(0, 6, 'Restaurant', 'Pizzeria', 32.5),
        depense(0, 9, 'Shopping', 'Zara', 49.99),
        depense(0, 12, 'Divertissement', 'Jeu Steam', 19.99),
        depense(0, 15, 'Santé', 'Pharmacie', 14.2),
        depense(0, 18, 'Sortie', 'Cinéma', 22),
        depense(0, 21, 'Cadeau', 'Anniversaire de Léa', 35),
        depense(0, 24, 'Entretien ménager', 'Lessive, éponges', 12.8)
      ],
      depensesHistorique: [
        archive(1, [
          depense(1, 3, 'Alimentaire', 'Marché', 23.6),
          depense(1, 5, 'Transport', 'Essence', 60),
          depense(1, 8, 'Fast-food', 'Burger', 14.9),
          depense(1, 11, 'Famille / Proche', 'Sortie en famille', 45),
          depense(1, 14, 'Équipement', 'Bouilloire', 29.99),
          depense(1, 19, 'Sortie', 'Bowling', 18),
          depense(1, 22, 'Amende', 'Stationnement', 35),
          depense(1, 27, 'Shopping', 'Amazon', 24.5)
        ]),
        archive(2, [
          depense(2, 2, 'Alimentaire', 'Boulangerie', 6.9),
          depense(2, 6, 'Transport', 'Péage', 12.4),
          depense(2, 9, 'Imprévu', 'Garage, plaquettes de frein', 180),
          depense(2, 13, 'Restaurant', 'Restaurant japonais', 41),
          depense(2, 17, 'Santé', 'Médecin', 30),
          depense(2, 20, 'Divertissement', 'Place de concert', 55),
          depense(2, 25, 'Cadeau', 'Fleurs', 25)
        ])
      ],
      produits: [],
      habitudes: [],
      suggestionsMasquees: { lieux: [], motifs: [] },
      depensesMoisCourant: monthKey(now),
      cashbackRate: 1,
      roundUpTo: 1,
      scenarios: [
        { id: uid(), chargeId: elec.id, option: 'Fournisseur moins cher', nouveau: 52 },
        { id: uid(), chargeId: courses.id, option: 'Marque distributeur + drive', nouveau: 260 },
        { id: uid(), chargeId: abos.id, option: 'Offre duo partagée', nouveau: 18 }
      ],
      appliquees: [],
      yield: { capital: 3000, versement: 150, annees: 15, taux1: DEFAULT_RATES[0], taux2: DEFAULT_RATES[1], anneeGain: 5 },
      placement: {
        ...emptyPlacement(),
        items: [{ id: 'world', init: 2000, monthly: 100 }, { id: 'sp500', init: 1000, monthly: 50 }]
      },
      view: 'mois'
    };
  }

  /** Simulateur de placement (page Placement) : options du plan en plus de
      state.yield (capital, versement, durée, taux2 = rendement), produits
      choisis (items), fiches modifiées (edits) et produits créés (custom). */
  const emptyPlacement = () => ({
    bonus: 0, ext: false, extYears: 65, extMonthly: 100, items: [], edits: {}, custom: [], validated: null
  });

  /** Date d'ajout enregistrée (ISO) si valide, sinon null (anciennes lignes). */
  const validDate = (v) => (typeof v === 'string' && !Number.isNaN(Date.parse(v)) ? v : null);

  /** Éléments d'une liste enregistrée ou importée qui sont bien des objets : une
      valeur null ou un nombre dans la liste ferait sinon planter la page. */
  const records = (list) => (Array.isArray(list) ? list : [])
    .filter((x) => x !== null && typeof x === 'object' && !Array.isArray(x));

  /** Comparaison (page Économie) nettoyée. */
  const scenario = (x) => ({
    id: String(x.id || uid()),
    chargeId: String(x.chargeId),
    option: String(x.option || '').slice(0, 60),
    nouveau: num(x.nouveau)
  });

  /** Dépense nettoyée (mois en cours ou historique). Un achat de « besoin
      précis » garde le produit suivi et son prix seul (produitPrix), qui peut
      être inférieur au montant si l'achat comprenait d'autres articles. Une
      dépense d'habitude (café, tabac…) garde le nom de l'habitude suivie et
      son motif (pourquoi cette dépense). */
  const depense = (d, withAdvantages) => {
    const out = {
      id: String(d.id || uid()),
      categorie: DEP_CATEGORIES.includes(d.categorie) ? d.categorie : 'Autre',
      nom: String(d.nom || 'Sans nom').slice(0, 60),
      montant: num(d.montant)
    };
    if (withAdvantages) {
      out.cashbackOn = d.cashbackOn !== false;
      out.roundUpOn = d.roundUpOn !== false;
    }
    out.ajout = validDate(d.ajout);
    const produit = typeof d.produit === 'string' ? d.produit.trim().slice(0, 60) : '';
    if (produit) {
      out.produit = produit;
      out.produitPrix = Math.min(num(d.produitPrix), out.montant);
    }
    const habitude = typeof d.habitude === 'string' ? d.habitude.trim().slice(0, 60) : '';
    if (habitude) {
      out.habitude = habitude;
      const motif = typeof d.motif === 'string' ? d.motif.trim().slice(0, 80) : '';
      if (motif) out.motif = motif;
    }
    return out;
  };

  /** Catalogue des produits (besoins précis) ou des habitudes suivis, sans
      doublon de nom. */
  const suivis = (list) => {
    const seen = new Set();
    return records(list).map((p) => ({
      nom: String(p.nom || '').trim().slice(0, 60),
      categorie: DEP_CATEGORIES.includes(p.categorie) ? p.categorie : 'Autre'
    })).filter((p) => {
      const key = p.nom.toLocaleLowerCase('fr');
      if (!p.nom || seen.has(key)) return false;
      seen.add(key);
      return true;
    }).slice(0, 200);
  };

  /** Suggestions retirées par l'utilisateur (lieux et motifs proposés en
      cartes dans la pop-up Dépense), sans doublon. */
  const masques = (list, max) => {
    const seen = new Set();
    return (Array.isArray(list) ? list : []).filter((x) => typeof x === 'string')
      .map((x) => x.trim().slice(0, max)).filter((x) => {
        const key = x.toLocaleLowerCase('fr');
        if (!x || seen.has(key)) return false;
        seen.add(key);
        return true;
      }).slice(0, 500);
  };
  const suggestionsMasquees = (v) => {
    const o = v !== null && typeof v === 'object' && !Array.isArray(v) ? v : {};
    return { lieux: masques(o.lieux, 60), motifs: masques(o.motifs, 80) };
  };

  /** Budget vide (nouveau budget, première utilisation). */
  const emptyState = (now = new Date()) => ({
    revenus: [], charges: [], depenses: [], depensesHistorique: [], produits: [], habitudes: [],
    suggestionsMasquees: { lieux: [], motifs: [] }, depensesMoisCourant: monthKey(now),
    cashbackRate: 1, roundUpTo: 1, scenarios: [], appliquees: [], view: 'mois',
    yield: { capital: 0, versement: 0, annees: 10, taux1: DEFAULT_RATES[0], taux2: DEFAULT_RATES[1], anneeGain: 1 },
    placement: emptyPlacement()
  });

  /** Texte enregistré coupé à max caractères ('' si ce n'est pas un texte). */
  const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
  /** Rendement d'un produit : peut être négatif ; null = non renseigné. */
  const perf = (v) => {
    if (v === null || v === undefined || v === '') return null;
    const n = parseFloat(String(v).replace(',', '.'));
    return Number.isFinite(n) ? clamp(n, -100, 1000) : null;
  };
  /** 10 premières sociétés : [nom, poids %, pays ?, secteur ?]. */
  const top10 = (list) => (Array.isArray(list) ? list : []).filter(Array.isArray)
    .map(([n, w, c, sec]) => {
      const row = [str(n, 60), clamp(num(w), 0, 100)];
      if (str(c, 40) || str(sec, 40)) row.push(str(c, 40) || null, str(sec, 40) || null);
      return row;
    })
    .filter((row) => row[0]).slice(0, 10);
  /** Champs d'une fiche produit modifiable (fiche modifiée ou produit créé). */
  const productFields = (x) => {
    const o = {};
    if ('name' in x) o.name = str(x.name, 80) || 'Sans nom';
    for (const [k, max] of [['ticker', 20], ['isin', 20], ['desc', 200], ['period', 120], ['compDate', 40]]) {
      if (k in x) o[k] = str(x[k], max);
    }
    if ('type' in x) o.type = ['Action', 'Obligation'].includes(x.type) ? x.type : 'ETF';
    if ('perf' in x) o.perf = perf(x.perf);
    if ('rest' in x) o.rest = str(x.rest, 40) || null;
    if ('top10' in x) o.top10 = top10(x.top10);
    return o;
  };
  const isRecord = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

  /** Simulateur de placement nettoyé (absent des anciennes données : vide). */
  function placement(v) {
    const p = isRecord(v) ? v : {};
    const out = emptyPlacement();
    out.bonus = num(p.bonus);
    out.ext = p.ext === true;
    out.extYears = clamp(Math.round(num(p.extYears)) || out.extYears, 1, 80);
    out.extMonthly = p.extMonthly === undefined ? out.extMonthly : num(p.extMonthly);
    const seen = new Set();
    out.items = records(p.items).map((i) => ({ id: str(i.id, 40), init: num(i.init), monthly: num(i.monthly) }))
      .filter((i) => i.id && !seen.has(i.id) && seen.add(i.id)).slice(0, 100);
    if (isRecord(p.edits)) {
      for (const [id, e] of Object.entries(p.edits).slice(0, 200)) {
        if (isRecord(e) && id.length <= 40) out.edits[id] = productFields(e);
      }
    }
    out.custom = records(p.custom).slice(0, 100).map((c) => ({
      type: 'ETF', name: 'Sans nom', ticker: '', isin: '', desc: '', perf: null, period: '', compDate: '', rest: null, top10: [],
      ...productFields(c),
      id: /^cu-[\w-]{1,36}$/.test(c.id) ? c.id : `cu-${uid()}`,
      approx: true,
      color: '#3A56D4'
    }));
    out.validated = validDate(p.validated);
    return out;
  }

  /** État de l'application à partir des données enregistrées ou importées
      (saved), nettoyées champ par champ ; un budget vide si elles sont
      absentes ou illisibles. Les comparaisons dont la charge n'existe plus
      sont retirées, comme les économies appliquées. */
  function load(saved, now = new Date()) {
    if (!saved || !Array.isArray(saved.charges) || !Array.isArray(saved.scenarios)
      || saved.yield === null || typeof saved.yield !== 'object') {
      return emptyState(now);
    }
    const state = {
      charges: records(saved.charges).map((c) => ({
        id: String(c.id || uid()),
        categorie: CATEGORIES.includes(c.categorie) ? c.categorie : 'Autre',
        nom: String(c.nom || 'Sans nom').slice(0, 60),
        mensuel: num(c.mensuel),
        cashbackOn: c.cashbackOn !== false,
        roundUpOn: c.roundUpOn !== false,
        ajout: validDate(c.ajout)
      })),
      revenus: records(saved.revenus).map((r) => ({
        id: String(r.id || uid()),
        // « Budget » (ancienne catégorie) devient « Économie ».
        categorie: r.categorie === 'Budget' ? 'Économie' : REV_CATEGORIES.includes(r.categorie) ? r.categorie : 'Salaire',
        nom: String(r.nom || 'Sans nom').slice(0, 60),
        mensuel: num(r.mensuel),
        ajout: validDate(r.ajout)
      })),
      depenses: records(saved.depenses).map((d) => depense(d, true)),
      depensesHistorique: records(saved.depensesHistorique).map((m) => ({
        mois: /^\d{4}-\d{2}$/.test(m.mois) ? m.mois : monthKey(now),
        total: num(m.total),
        items: records(m.items).map((d) => depense(d, false))
      })).slice(0, 12),
      produits: suivis(saved.produits),
      habitudes: suivis(saved.habitudes),
      suggestionsMasquees: suggestionsMasquees(saved.suggestionsMasquees),
      depensesMoisCourant: /^\d{4}-\d{2}$/.test(saved.depensesMoisCourant) ? saved.depensesMoisCourant : monthKey(now),
      cashbackRate: Number.isFinite(saved.cashbackRate) ? clamp(saved.cashbackRate, 0, MAX_RATE) : 1,
      roundUpTo: ROUND_UP_OPTIONS.includes(saved.roundUpTo) ? saved.roundUpTo : 1,
      scenarios: records(saved.scenarios).map(scenario),
      // Économies appliquées (la plus récente en premier) : de quoi rendre à la
      // charge son libellé et son montant, et remettre ses comparaisons.
      appliquees: records(saved.appliquees).map((a) => ({
        id: String(a.id || uid()),
        chargeId: String(a.chargeId),
        ancienNom: String(a.ancienNom || 'Sans nom').slice(0, 60),
        ancienMensuel: num(a.ancienMensuel),
        nom: String(a.nom || 'Sans nom').slice(0, 60),
        nouveau: num(a.nouveau),
        scenarios: records(a.scenarios).map(scenario)
      })).slice(0, 100),
      view: saved.view === 'an' ? 'an' : 'mois',
      yield: (() => {
        const annees = clamp(Math.round(num(saved.yield.annees)) || 10, 1, 50);
        return {
          capital: num(saved.yield.capital),
          versement: num(saved.yield.versement),
          annees,
          taux1: readRate(saved.yield.taux1, DEFAULT_RATES[0]),
          taux2: readRate(saved.yield.taux2, DEFAULT_RATES[1]),
          anneeGain: clamp(Math.round(num(saved.yield.anneeGain)) || 1, 1, annees)
        };
      })(),
      placement: placement(saved.placement)
    };
    const chargeExists = (x) => state.charges.some((c) => c.id === x.chargeId);
    state.scenarios = state.scenarios.filter(chargeExists);
    state.appliquees = state.appliquees.filter(chargeExists);
    return state;
  }


  /** Archive les dépenses du mois précédent dès qu'on change de mois (ex. premier
      chargement de l'app en un nouveau mois) : la liste en cours repart à zéro,
      l'ancienne reste consultable dans l'historique (12 mois glissants max).
      Renvoie true si l'état a changé (à enregistrer). */
  /** Supprime une ligne (objet de state) selon son type : 'revenus',
      'charges' (avec ses comparaisons et économies appliquées) ou 'depenses'
      (mois en cours ou archivé). */
  function removeItem(state, item, kind) {
    if (kind === 'depenses') {
      state.depenses = state.depenses.filter((x) => x !== item);
      state.depensesHistorique.forEach((m) => { m.items = m.items.filter((x) => x !== item); });
      return;
    }
    state[kind] = state[kind].filter((x) => x !== item);
    if (kind === 'charges') {
      state.scenarios = state.scenarios.filter((x) => x.chargeId !== item.id);
      state.appliquees = state.appliquees.filter((x) => x.chargeId !== item.id);
    }
  }

  function archiveMonth(state, now = new Date()) {
    const nowKey = monthKey(now);
    if (state.depensesMoisCourant === nowKey) return false;
    if (state.depenses.length) {
      state.depensesHistorique = [
        { mois: state.depensesMoisCourant, total: state.depenses.reduce((sum, d) => sum + d.montant, 0), items: state.depenses },
        ...state.depensesHistorique
      ].slice(0, 12);
    }
    state.depenses = [];
    state.depensesMoisCourant = nowKey;
    return true;
  }

  return {
    CATEGORIES, REV_CATEGORIES, REV_PONCTUELLES, isPonctuel, DEP_CATEGORIES, DEFAULT_RATES, MAX_RATE, ROUND_UP_OPTIONS,
    uid, num, clamp, monthKey, readRate, emptyState, exampleState, load, productFields, archiveMonth, removeItem
  };
});
