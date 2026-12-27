/* ==========================================================================
   Gestion budget — retours (bugs et améliorations)
   Bouton rond en bas à droite de chaque page, visible à tout moment : il ouvre
   un pop-up à deux onglets.
   - Nouveau : type (Bug / Amélioration), titre, date (aujourd'hui par défaut)
     et commentaire.
   - Lire : les retours déposés, du plus récent au plus ancien, avec Effacer ;
     un appui sur un retour l'affiche en grand (Retour / Effacer), où un
     crayon permet de le modifier (Retour / Valider).
   - Bouton rond en haut à gauche (avion en papier, « Envoyer ») : télécharge
     tous les retours dans un fichier Markdown (bugs puis améliorations).
   Une croix en haut à droite ferme la pop-up ; seule la liste défile.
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
    /** Modifie un retour (type, titre, commentaire, date) ; renvoie-le, ou null
        s'il n'existe plus, si titre / commentaire devient vide ou stockage plein. */
    update(id, fields) {
      const list = read();
      const i = list.findIndex((r) => r.id === id);
      if (i < 0) return null;
      const { type, titre, texte, date } = { ...list[i], ...fields };
      const item = clean({ id, cree: list[i].cree, type, titre, texte, date });
      if (!item) return null;
      list[i] = item;
      return write(list) ? item : null;
    },
    remove(id) {
      const list = read();
      const next = list.filter((r) => r.id !== id);
      return next.length !== list.length && write(next);
    },
    /** Tous les retours en Markdown, bugs puis améliorations (du plus récent au
        plus ancien), prêts à être résumés en prompt. */
    toMarkdown(items = api.list(), now = new Date()) {
      const lines = [
        '# Retours — Gestion budget',
        '',
        `Exporté le ${today(now)} · ${items.length} retour${items.length > 1 ? 's' : ''}`,
        ''
      ];
      const groups = [['bug', 'Bugs'], ['idee', 'Améliorations']];
      for (const [type, heading] of groups) {
        const group = items.filter((r) => r.type === type);
        if (!group.length) continue;
        lines.push(`## ${heading} (${group.length})`, '');
        group.forEach((r, i) => {
          lines.push(`### ${i + 1}. ${r.titre}`, '', `- Date : ${r.date || 'sans date'}`, '', r.texte, '');
        });
      }
      return lines.join('\n');
    }
  };

  if (typeof document !== 'undefined' && typeof UI !== 'undefined') initUi(api);
  return api;

  /* ---------- Bouton et pop-up ---------- */

  function initUi(Feedback) {
    const { h } = UI;
    const LABELS = { bug: 'Bug', idee: 'Amélioration' };
    const ICON = '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4A1.5 1.5 0 0 1 4 14.5Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M12 6.5v4.5M12 13.4v.1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
    const PEN = '<svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true"><path d="M11 2.5l2.5 2.5L5.5 13H3v-2.5L11 2.5Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>';
    const TRASH = '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 4.5h10M6.5 4.5V3a1 1 0 0 1 1-1h1a1 1 0 0 1 1 1v1.5M4.5 4.5l.6 8.4a1 1 0 0 0 1 .9h3.8a1 1 0 0 0 1-.9l.6-8.4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M6.5 7.5v4M9.5 7.5v4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>';
    // Avion en papier poussé par le vent (traits à gauche).
    const SEND = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 3 9.5 13.5M21 3l-6.5 18-3.4-7.6L3.5 10Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/><path d="M2 15.5h4M3.5 19h4.5M2 22h2.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
    const fmtDate = (iso) => {
      if (!iso) return 'Sans date';
      const [y, m, d] = iso.split('-').map(Number);
      return new Date(y, m - 1, d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
    };

    /** Télécharge les retours dans retours-AAAA-MM-JJ.md (rien ne quitte l'appareil). */
    const downloadMarkdown = (items) => {
      const url = URL.createObjectURL(new Blob([Feedback.toMarkdown(items)], { type: 'text/markdown;charset=utf-8' }));
      const link = h('a', { href: url, download: `retours-${Feedback.today()}.md` });
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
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
      // Croix toujours visible en haut à droite : fermer, même avec une longue liste.
      const closeBtn = h('button', { type: 'button', class: 'icon-btn wizard__close feedback__close', 'aria-label': 'Fermer la fenêtre', title: 'Fermer', onclick: () => close() });
      closeBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
      // Bouton rond en haut à gauche : télécharge tous les retours en Markdown
      // (masqué tant qu'il n'y a aucun retour).
      const sendBtn = h('button', {
        type: 'button', class: 'feedback__send', title: 'Envoyer : télécharger les retours (Markdown)',
        'aria-label': 'Envoyer : télécharger tous les retours en Markdown', onclick: () => downloadMarkdown(Feedback.list())
      });
      sendBtn.innerHTML = SEND;
      const modal = h('div', { class: 'modal feedback', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'feedbackTitle' },
        h('div', { class: 'modal__head' }, sendBtn, title, tabs, closeBtn), body);
      const overlay = h('div', { class: 'modal-overlay' }, modal);
      document.body.append(overlay);

      const renderTabs = () => {
        const n = Feedback.list().length;
        sendBtn.hidden = !n;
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

      /** Champs d'un retour (type, titre, date, commentaire) sur l'objet d, partagés
          par « Nouveau » et la modification ; check() renvoie false (avec un
          message et le focus) si titre ou commentaire est vide. */
      function buildFields(d) {
        const typeSeg = h('div', { class: 'pf-seg', role: 'group', 'aria-label': 'Type' },
          Object.entries(LABELS).map(([key, label]) => h('button', {
            type: 'button', 'aria-pressed': String(d.type === key),
            onclick: (e) => {
              d.type = key;
              typeSeg.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget)));
            }
          }, label)));
        const titre = h('input', {
          type: 'text', id: 'feedbackTitre', maxlength: String(Feedback.MAX_TITLE), required: true,
          placeholder: 'Ex. : le total ne se met pas à jour', oninput: (e) => { d.titre = e.target.value; }
        });
        titre.value = d.titre;
        const dateBtn = h('button', { type: 'button', class: 'select-btn', id: 'feedbackDate' }, fmtDate(d.date));
        dateBtn.addEventListener('click', () => {
          const [y, m, dd] = (d.date || Feedback.today()).split('-').map(Number);
          UI.pickDate(new Date(y, m - 1, dd), (py, pm, pd) => {
            d.date = Feedback.today(new Date(py, pm, pd));
            dateBtn.textContent = fmtDate(d.date);
          });
        });
        dateBtn.setAttribute('aria-labelledby', 'feedbackDateLabel feedbackDate');
        const texte = h('textarea', {
          id: 'feedbackTexte', rows: '5', maxlength: String(Feedback.MAX_TEXT), required: true,
          placeholder: 'Ce qui se passe, sur quelle page, ce que vous attendiez…', oninput: (e) => { d.texte = e.target.value; }
        });
        texte.value = d.texte;
        const error = h('p', { class: 'feedback__error', role: 'alert' });
        const rows = [
          h('div', { class: 'feedback__field feedback__field--center' }, h('span', { class: 'feedback__label' }, 'Type'), typeSeg),
          h('label', { class: 'feedback__field', for: 'feedbackTitre' }, h('span', { class: 'feedback__label' }, 'Titre'), titre),
          h('div', { class: 'feedback__field' }, h('span', { class: 'feedback__label', id: 'feedbackDateLabel' }, 'Date'), dateBtn),
          h('label', { class: 'feedback__field', for: 'feedbackTexte' }, h('span', { class: 'feedback__label' }, 'Commentaire'), texte),
          error
        ];
        const check = () => {
          if (!d.titre.trim()) { error.textContent = 'Ajoutez un titre.'; titre.focus(); return false; }
          if (!d.texte.trim()) { error.textContent = 'Ajoutez un commentaire.'; texte.focus(); return false; }
          return true;
        };
        return { rows, error, check, titre };
      }

      /* Nouveau : type, titre, date, commentaire. */
      function renderForm() {
        modal.classList.remove('feedback--large');
        mode = null;
        const f = buildFields(draft);
        const form = h('form', { class: 'feedback__form', novalidate: true }, ...f.rows,
          h('div', { class: 'modal__actions' },
            h('button', { type: 'button', class: 'btn btn--ghost', onclick: () => close() }, 'Annuler'),
            h('button', { type: 'submit', class: 'btn' }, 'Enregistrer')));
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          if (!f.check()) return;
          if (!Feedback.add(draft)) { f.error.textContent = 'Enregistrement impossible : le stockage du navigateur est indisponible ou plein.'; return; }
          draft = { type: draft.type, titre: '', texte: '', date: Feedback.today() };
          show('lire');
        });
        body.replaceChildren(form);
      }

      /* Lire : les retours déposés sur cet appareil. */
      function renderList() {
        const items = Feedback.list();
        if (!items.length) {
          modal.classList.remove('feedback--large');
          detail = null;
          mode = null;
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
          // Toute la carte ouvre le retour en grand (sauf la corbeille).
          const openBig = () => renderDetail(r);
          return h('li', {
            class: 'feedback__item feedback__item--open', tabindex: '0', role: 'button',
            'aria-label': `Afficher en grand : ${r.titre}`,
            onclick: (e) => { if (!e.target.closest('.icon-btn')) openBig(); },
            onkeydown: (e) => {
              if (e.target !== e.currentTarget || (e.key !== 'Enter' && e.key !== ' ')) return;
              e.preventDefault();
              openBig();
            }
          },
            h('div', { class: 'feedback__item-head' },
              h('span', { class: `feedback__badge feedback__badge--${r.type}` }, LABELS[r.type]),
              h('time', { class: 'feedback__date', datetime: r.date || null }, fmtDate(r.date)),
              del),
            h('p', { class: 'feedback__item-title' }, r.titre),
            h('p', { class: 'feedback__item-text' }, r.texte));
        }));
        modal.classList.remove('feedback--large');
        detail = null;
        mode = null;
        body.replaceChildren(list,
          h('p', { class: 'feedback__note' }, 'Ces retours restent sur cet appareil. L\'avion en papier, en haut à gauche, les télécharge tous dans un fichier Markdown.'),
          h('div', { class: 'modal__actions' }, h('button', { type: 'button', class: 'btn btn--ghost', onclick: () => close() }, 'Fermer')));
      }

      /* Un retour en grand : pop-up élargie, titre et commentaire en plus gros
         (texte complet, qui défile s'il est long) ; Retour (ou Échap) revient
         à la liste, Effacer demande confirmation. */
      let detail = null; // retour affiché en grand
      let mode = null;   // 'detail' (en grand) ou 'edit' (modification), sinon null
      function renderDetail(r) {
        detail = r;
        mode = 'detail';
        modal.classList.add('feedback--large');
        // Crayon : modifier ce retour (type, titre, date, commentaire).
        const pen = h('button', {
          type: 'button', class: 'icon-btn feedback__pen', title: 'Modifier', 'aria-label': `Modifier le retour ${r.titre}`,
          onclick: () => renderEdit(r)
        });
        pen.innerHTML = PEN;
        const back = h('button', { type: 'button', class: 'btn btn--ghost', onclick: () => backToList() }, 'Retour');
        const del = h('button', {
          type: 'button', class: 'btn btn--ghost btn--ghost-danger',
          onclick: () => UI.confirmDialog('Effacer ce retour ?', [['Titre', r.titre]], () => {
            Feedback.remove(r.id);
            backToList();
          }, { okLabel: 'Effacer' })
        }, 'Effacer');
        body.replaceChildren(
          h('article', { class: 'feedback__detail' },
            h('div', { class: 'feedback__item-head' },
              h('span', { class: `feedback__badge feedback__badge--${r.type}` }, LABELS[r.type]),
              h('time', { class: 'feedback__date', datetime: r.date || null }, fmtDate(r.date)),
              pen),
            h('h3', { class: 'feedback__detail-title' }, r.titre),
            h('p', { class: 'feedback__detail-text' }, r.texte)),
          h('div', { class: 'modal__actions modal__actions--split' }, del, back));
        back.focus();
      }
      /** Modification d'un retour, en grand : mêmes champs que « Nouveau » ;
          Retour (ou Échap) revient à la vue en grand sans rien changer,
          Valider enregistre puis y revient. */
      function renderEdit(r) {
        mode = 'edit';
        modal.classList.add('feedback--large');
        const d = { type: r.type, titre: r.titre, texte: r.texte, date: r.date };
        const f = buildFields(d);
        const form = h('form', { class: 'feedback__form feedback__form--edit', novalidate: true }, ...f.rows,
          h('div', { class: 'modal__actions modal__actions--split' },
            h('button', { type: 'button', class: 'btn btn--ghost', onclick: () => renderDetail(r) }, 'Retour'),
            h('button', { type: 'submit', class: 'btn' }, 'Valider')));
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          if (!f.check()) return;
          const saved = Feedback.update(r.id, d);
          if (!saved) { f.error.textContent = 'Enregistrement impossible : le stockage du navigateur est indisponible ou plein.'; return; }
          renderDetail(saved);
        });
        body.replaceChildren(form);
        f.titre.focus();
      }
      /** Retour à la liste, le focus sur la carte qu'on vient de quitter (si elle existe encore). */
      function backToList() {
        const id = detail?.id;
        show('lire', false);
        const cards = [...body.querySelectorAll('.feedback__item--open')];
        const items = Feedback.list();
        (cards[items.findIndex((x) => x.id === id)] || cards[0] || body.querySelector('button'))?.focus();
      }
      // Échap : en modification, revient à la vue en grand ; en grand, à la
      // liste (au lieu de fermer la pop-up). Pas quand une autre pop-up est
      // ouverte par-dessus (confirmation, calendrier).
      modal.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape' || !mode || document.querySelector('#confirmOverlay:not([hidden]), #catPickerOverlay:not([hidden])')) return;
        e.preventDefault(); e.stopPropagation();
        if (mode === 'edit') renderDetail(detail); else backToList();
      });

      show(tab, false);
      // Pop-up créée pour l'occasion : retirée de la page une fois fermée.
      const close = UI.openModal(overlay, { focus: body.querySelector('input, button'), onClose: () => overlay.remove() });
    }
  }
});
