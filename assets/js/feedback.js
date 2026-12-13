/* ==========================================================================
   Gestion budget — retours (bugs et améliorations)
   Bouton rond en bas à droite de chaque page, visible à tout moment : il ouvre
   un pop-up à deux onglets.
   - Nouveau : type (Bug / Amélioration), titre, date (aujourd'hui par défaut)
     et commentaire.
   - Lire : les retours déposés, du plus récent au plus ancien, avec Effacer.
   Les retours restent sur l'appareil (localStorage, clé à part des budgets :
   changer de budget ou effacer un budget ne les touche pas). Rien n'est
   envoyé : la Content-Security-Policy interdit toute connexion sortante.
   Inclus par toutes les pages, après nav.js.
   ========================================================================== */
'use strict';

(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory;
  if (root && root.document) {
    let storage = null;
    try { storage = root.localStorage; } catch { /* stockage indisponible */ }
    root.Feedback = factory(storage);
  }
})(typeof window !== 'undefined' ? window : globalThis, function (storage) {
  const KEY = 'gestion-budget-retours';
  const TYPES = ['bug', 'idee'];
  const MAX_TITLE = 80;
  const MAX_TEXT = 2000;
  const MAX_ITEMS = 200;
  const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

  /** Retour lu depuis le stockage, nettoyé champ par champ ; null s'il est illisible. */
  const clean = (r) => {
    if (!r || typeof r !== 'object') return null;
    const titre = typeof r.titre === 'string' ? r.titre.trim().slice(0, MAX_TITLE) : '';
    const texte = typeof r.texte === 'string' ? r.texte.trim().slice(0, MAX_TEXT) : '';
    if (!titre || !texte || typeof r.id !== 'string') return null;
    return {
      id: r.id,
      type: TYPES.includes(r.type) ? r.type : 'bug',
      titre,
      texte,
      date: typeof r.date === 'string' && DATE_RE.test(r.date) ? r.date : '',
      cree: Number.isFinite(r.cree) ? r.cree : 0
    };
  };

  function read() {
    let saved = null;
    try { saved = JSON.parse(storage?.getItem(KEY) || 'null'); } catch { /* illisible : liste vide */ }
    return Array.isArray(saved) ? saved.map(clean).filter(Boolean) : [];
  }

  function write(list) {
    try { storage?.setItem(KEY, JSON.stringify(list)); return true; } catch { return false; }
  }

  /** Date du jour au format AAAA-MM-JJ (heure locale). */
  const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  const api = {
    KEY,
    MAX_TITLE,
    MAX_TEXT,
    today,
    /** Retours, du plus récent (date, puis ordre d'ajout) au plus ancien. */
    list: () => read().sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.cree - a.cree),
    /** Ajoute un retour ; renvoie-le, ou null si titre / commentaire vide ou stockage plein. */
    add({ type, titre, texte, date }, now = Date.now()) {
      const item = clean({ id: `r${now.toString(36)}${Math.random().toString(36).slice(2, 6)}`, type, titre, texte, date, cree: now });
      if (!item) return null;
      const list = [item, ...read()].slice(0, MAX_ITEMS);
      return write(list) ? item : null;
    },
    remove(id) {
      const list = read();
      const next = list.filter((r) => r.id !== id);
      return next.length !== list.length && write(next);
    }
  };

  if (typeof document !== 'undefined' && typeof UI !== 'undefined') initUi(api);
  return api;

  /* ---------- Bouton et pop-up ---------- */

  function initUi(Feedback) {
    const { h } = UI;
    const LABELS = { bug: 'Bug', idee: 'Amélioration' };
    const ICON = '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4A1.5 1.5 0 0 1 4 14.5Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M12 6.5v4.5M12 13.4v.1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
    const TRASH = '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 4.5h10M6.5 4.5V3a1 1 0 0 1 1-1h1a1 1 0 0 1 1 1v1.5M4.5 4.5l.6 8.4a1 1 0 0 0 1 .9h3.8a1 1 0 0 0 1-.9l.6-8.4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M6.5 7.5v4M9.5 7.5v4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>';
    const fmtDate = (iso) => {
      if (!iso) return 'Sans date';
      const [y, m, d] = iso.split('-').map(Number);
      return new Date(y, m - 1, d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
    };

    const fab = h('button', {
      type: 'button', class: 'feedback-fab', title: 'Signaler un bug ou proposer une amélioration',
      'aria-label': 'Bugs et améliorations', 'aria-haspopup': 'dialog'
    });
    fab.innerHTML = ICON;
    fab.addEventListener('click', () => open('nouveau'));
    document.body.append(fab);

    /* Barres collées en bas de l'écran (boutons Retour / Suivant du simulateur
       de placement, choix du Guide) : le bouton se place juste au-dessus quand
       l'une d'elles est à l'écran, pour ne jamais en cacher un bouton. Recalculé
       au défilement, au redimensionnement et après un clic (changement d'étape). */
    let frame = 0;
    const place = () => {
      frame = 0;
      fab.style.bottom = '';
      const base = fab.getBoundingClientRect();
      const top = [...document.querySelectorAll('.pf-navbar, .guide-choices')]
        .map((bar) => bar.getBoundingClientRect())
        .filter((r) => r.height && r.top < base.bottom && r.bottom > base.top - 8 && r.left < base.right && r.right > base.left)
        .reduce((min, r) => Math.min(min, r.top), Infinity);
      if (top !== Infinity) fab.style.bottom = `${Math.ceil(window.innerHeight - top + 12)}px`;
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(place); };
    ['scroll', 'resize'].forEach((type) => window.addEventListener(type, schedule, { passive: true }));
    document.addEventListener('click', schedule);
    schedule();

    function open(startTab) {
      let tab = startTab;
      let draft = { type: 'bug', titre: '', texte: '', date: Feedback.today() };

      const title = h('p', { class: 'modal__title', id: 'feedbackTitle' }, 'Bugs et améliorations');
      const tabs = h('div', { class: 'pf-seg feedback__tabs', role: 'group', 'aria-label': 'Section' });
      const body = h('div', { class: 'feedback__body' });
      const modal = h('div', { class: 'modal feedback', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'feedbackTitle' },
        h('div', { class: 'modal__head' }, title, tabs), body);
      const overlay = h('div', { class: 'modal-overlay' }, modal);
      document.body.append(overlay);

      const renderTabs = () => {
        const n = Feedback.list().length;
        tabs.replaceChildren(
          h('button', { type: 'button', 'aria-pressed': String(tab === 'nouveau'), onclick: () => show('nouveau') }, 'Nouveau'),
          h('button', { type: 'button', 'aria-pressed': String(tab === 'lire'), onclick: () => show('lire') }, n ? `Lire (${n})` : 'Lire'));
      };
      const show = (next, focus = true) => {
        tab = next;
        renderTabs();
        if (tab === 'nouveau') renderForm(); else renderList();
        if (focus) body.querySelector('input, textarea, button')?.focus();
      };

      /* Nouveau : type, titre, date, commentaire. */
      function renderForm() {
        const typeSeg = h('div', { class: 'pf-seg', role: 'group', 'aria-label': 'Type' },
          Object.entries(LABELS).map(([key, label]) => h('button', {
            type: 'button', 'aria-pressed': String(draft.type === key),
            onclick: (e) => {
              draft.type = key;
              typeSeg.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget)));
            }
          }, label)));
        const titre = h('input', {
          type: 'text', id: 'feedbackTitre', maxlength: String(Feedback.MAX_TITLE), required: true,
          placeholder: 'Ex. : le total ne se met pas à jour', oninput: (e) => { draft.titre = e.target.value; }
        });
        titre.value = draft.titre;
        const dateBtn = h('button', { type: 'button', class: 'select-btn', id: 'feedbackDate' }, fmtDate(draft.date));
        dateBtn.addEventListener('click', () => {
          const [y, m, d] = draft.date.split('-').map(Number);
          UI.pickDate(new Date(y, m - 1, d), (py, pm, pd) => {
            draft.date = Feedback.today(new Date(py, pm, pd));
            dateBtn.textContent = fmtDate(draft.date);
          });
        });
        const texte = h('textarea', {
          id: 'feedbackTexte', rows: '5', maxlength: String(Feedback.MAX_TEXT), required: true,
          placeholder: 'Ce qui se passe, sur quelle page, ce que vous attendiez…', oninput: (e) => { draft.texte = e.target.value; }
        });
        texte.value = draft.texte;
        const error = h('p', { class: 'feedback__error', role: 'alert' });
        const form = h('form', { class: 'feedback__form', novalidate: true },
          h('div', { class: 'feedback__field feedback__field--center' }, h('span', { class: 'feedback__label' }, 'Type'), typeSeg),
          h('label', { class: 'feedback__field', for: 'feedbackTitre' }, h('span', { class: 'feedback__label' }, 'Titre'), titre),
          h('div', { class: 'feedback__field' }, h('span', { class: 'feedback__label', id: 'feedbackDateLabel' }, 'Date'), dateBtn),
          h('label', { class: 'feedback__field', for: 'feedbackTexte' }, h('span', { class: 'feedback__label' }, 'Commentaire'), texte),
          error,
          h('div', { class: 'modal__actions' },
            h('button', { type: 'button', class: 'btn btn--ghost', onclick: () => close() }, 'Annuler'),
            h('button', { type: 'submit', class: 'btn' }, 'Enregistrer')));
        dateBtn.setAttribute('aria-labelledby', 'feedbackDateLabel feedbackDate');
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          if (!draft.titre.trim()) { error.textContent = 'Ajoutez un titre.'; titre.focus(); return; }
          if (!draft.texte.trim()) { error.textContent = 'Ajoutez un commentaire.'; texte.focus(); return; }
          if (!Feedback.add(draft)) { error.textContent = 'Enregistrement impossible : le stockage du navigateur est indisponible ou plein.'; return; }
          draft = { type: draft.type, titre: '', texte: '', date: Feedback.today() };
          show('lire');
        });
        body.replaceChildren(form);
      }

      /* Lire : les retours déposés sur cet appareil. */
      function renderList() {
        const items = Feedback.list();
        if (!items.length) {
          body.replaceChildren(
            h('p', { class: 'feedback__empty' }, 'Aucun retour pour l\'instant.'),
            h('div', { class: 'modal__actions' }, h('button', { type: 'button', class: 'btn btn--ghost', onclick: () => close() }, 'Fermer')));
          return;
        }
        const list = h('ul', { class: 'feedback__list' }, items.map((r) => {
          const del = h('button', {
            type: 'button', class: 'icon-btn', title: 'Effacer', 'aria-label': `Effacer le retour ${r.titre}`,
            onclick: () => UI.confirmDialog('Effacer ce retour ?', [['Titre', r.titre]], () => {
              Feedback.remove(r.id);
              show('lire', false);
              (body.querySelector('.feedback__list .icon-btn') || body.querySelector('button'))?.focus();
            }, { okLabel: 'Effacer' })
          });
          del.innerHTML = TRASH;
          return h('li', { class: 'feedback__item' },
            h('div', { class: 'feedback__item-head' },
              h('span', { class: `feedback__badge feedback__badge--${r.type}` }, LABELS[r.type]),
              h('time', { class: 'feedback__date', datetime: r.date || null }, fmtDate(r.date)),
              del),
            h('p', { class: 'feedback__item-title' }, r.titre),
            h('p', { class: 'feedback__item-text' }, r.texte));
        }));
        body.replaceChildren(list,
          h('p', { class: 'feedback__note' }, 'Ces retours restent sur cet appareil : ils ne sont envoyés nulle part.'),
          h('div', { class: 'modal__actions' }, h('button', { type: 'button', class: 'btn btn--ghost', onclick: () => close() }, 'Fermer')));
      }

      show(tab, false);
      // Pop-up créée pour l'occasion : retirée de la page une fois fermée.
      const close = UI.openModal(overlay, { focus: body.querySelector('input, button'), onClose: () => overlay.remove() });
    }
  }
});
