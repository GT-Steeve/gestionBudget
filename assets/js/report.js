/* ==========================================================================
   Gestion budget — export (pages Sauvegarder et Imprimer) : un même rapport,
   rendu en HTML pour le PDF et l'impression (fenêtre d'impression du
   navigateur), ou en fichier .docx pour Word et Google Docs (docx.js).
   Format du rapport : voir docx.js. Chargé par ces deux pages, avant
   script.js, qui appelle Report.bindExport avec l'état du budget, et par les
   pages Suivi et CashBack pour sauvegarder / imprimer l'activité d'un jour
   (Report.bindPopupExport, rapport court sans page de garde ni sommaire).
   ========================================================================== */
'use strict';

(() => {
  const { $, h, s, MOBILE_QUERY, eur2, eur0, eurCompact, pct1, fmtRate, capitalize, monthLabel,
    currentMonthWithPreposition, openModal, closeModal, bindAddWizard, niceScale, arcPath, ringPath, openPicker, pickerOpt } = UI;
  const { CATEGORIES, REV_CATEGORIES, DEP_CATEGORIES, isPonctuel } = BudgetState;

  /** Tableau du rapport, ou une phrase si la liste est vide (extra.empty : autre phrase). */
  const reportTable = (head, rows, { empty, ...extra } = {}) => (rows.length
    ? { type: 'table', head, rows, align: head.map((_, i) => (i >= (extra.textCols || 1) ? 'right' : 'left')), ...extra }
    : { type: 'p', text: empty || 'Aucune donnée pour le moment.' });

  /** Camembert du rapport + légende (libellé, montant, part et barre de proportion). */
  function reportDonut(c) {
    const SIZE = 180, C = SIZE / 2, R1 = 86, R0 = 56;
    const svg = s('svg', { viewBox: `0 0 ${SIZE} ${SIZE}`, width: SIZE, height: SIZE, 'aria-hidden': 'true' });
    let a = -Math.PI / 2;
    for (const sl of c.slices) {
      const a1 = a + sl.share * 2 * Math.PI;
      svg.append(s('path', {
        d: sl.share >= 0.9999 ? ringPath(C, C, R0, R1) : arcPath(C, C, R0, R1, a, a1),
        'fill-rule': 'evenodd', fill: sl.color, stroke: '#fff', 'stroke-width': 1.5
      }));
      a = a1;
    }
    svg.append(
      s('text', { class: 'report__c1', x: C, y: C - 5, 'text-anchor': 'middle' }, c.centerLabel),
      s('text', { class: 'report__c2', x: C, y: C + 17, 'text-anchor': 'middle' }, c.centerValue)
    );
    const max = Math.max(...c.slices.map((sl) => sl.share));
    return h('div', { class: 'report__chart' },
      svg,
      h('ul', { class: 'report__legend' }, c.slices.map((sl) => h('li', {},
        h('span', { class: 'sw', style: `--c:${sl.color}` }),
        h('span', { class: 'rl-name' }, sl.label),
        h('span', { class: 'rl-val' }, eur2.format(sl.value)),
        h('span', { class: 'rl-pct' }, pct1.format(sl.share)),
        h('span', { class: 'rl-bar' }, h('span', { style: `width:${(sl.share / max) * 100}%;background:${sl.color}` }))
      ))));
  }

  /** Courbes du rapport (capital année par année), au-dessus du tableau du placement. */
  function reportGrowth(c) {
    const W = 640, H = 220, m0 = { t: 14, r: 12, b: 26, l: 58 };
    const iw = W - m0.l - m0.r, ih = H - m0.t - m0.b;
    const last = c.years.length - 1;
    const { max: yMax, step } = niceScale(Math.max(1, ...c.series.flatMap((sr) => sr.values)), 4);
    const X = (i) => m0.l + (last ? (i / last) * iw : iw / 2);
    const Y = (v) => m0.t + ih - (v / yMax) * ih;
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, width: '100%', 'aria-hidden': 'true' });
    for (let v = 0; v <= yMax + 1e-9; v += step) {
      svg.append(
        s('line', { class: v === 0 ? 'report__axis' : 'report__grid', x1: m0.l, x2: W - m0.r, y1: Y(v), y2: Y(v) }),
        s('text', { class: 'report__tick', x: m0.l - 8, y: Y(v) + 4, 'text-anchor': 'end' }, eurCompact.format(v))
      );
    }
    const every = Math.max(1, Math.ceil(c.years.length / 10));
    c.years.forEach((year, i) => {
      // Dernière année toujours affichée ; la graduation précédente saute si elle la chevauche.
      if (i === last || (i % every === 0 && last - i > every / 2)) {
        svg.append(s('text', { class: 'report__tick', x: X(i), y: H - 8, 'text-anchor': 'middle' }, year ? `${year} an${year > 1 ? 's' : ''}` : 'Départ'));
      }
    });
    for (const sr of c.series) {
      svg.append(s('polyline', {
        points: sr.values.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' '),
        fill: 'none', stroke: sr.color, 'stroke-width': sr.dashed ? 1.5 : 2.5,
        'stroke-dasharray': sr.dashed ? '5 4' : 'none', 'stroke-linejoin': 'round'
      }));
    }
    return h('div', { class: 'report__growth' },
      svg,
      h('ul', { class: 'report__keys' }, c.series.map((sr) => h('li', {},
        h('span', { class: `sw${sr.dashed ? ' sw--dashed' : ''}`, style: `--c:${sr.color}` }), sr.label))));
  }

  /** Rapport → HTML (zone #printReport, seule visible à l'impression sur la page Sauvegarder).
      dataUrl : lien « Gestion budget » de la page de garde, qui porte les
      données du budget pour l'import du PDF (pdflink.js). */
  function renderReportHtml(report, box, { dataUrl } = {}) {
    const cells = (tag, values, align = []) => values.map((v, i) => h(tag, { class: align[i] === 'right' ? 'num' : null }, v));
    const block = (b) => {
      if (b.type === 'h3') return h('h3', {}, b.text);
      if (b.type === 'p') return h('p', {}, b.text);
      if (b.type === 'kv' && b.tiles) {
        return h('div', { class: 'report__tiles' }, b.tiles.map((t) => h('div', { class: `report__tile${t.tone ? ` is-${t.tone}` : ''}` },
          h('span', {}, t.label), h('strong', {}, t.value), t.sub ? h('small', {}, t.sub) : null)));
      }
      if (b.type === 'kv') {
        return h('table', { class: 'report__kv' },
          h('tbody', {}, b.rows.map(([k, v]) => h('tr', {}, h('th', { scope: 'row' }, k), h('td', { class: 'num' }, v)))));
      }
      if (b.chart?.kind === 'donut') return reportDonut(b.chart);
      return [
        b.chart?.kind === 'growth' ? reportGrowth(b.chart) : null,
        h('table', {},
          h('thead', {}, h('tr', {}, cells('th', b.head, b.align))),
          h('tbody', {}, b.rows.map((r) => h('tr', {}, cells('td', r, b.align)))),
          b.foot ? h('tfoot', {}, h('tr', {}, cells('td', b.foot, b.align))) : null)
      ];
    };
    const num = (i) => String(i + 1).padStart(2, '0');
    const { cover } = report;
    // Rapport court (activité d'un jour) : sans page de garde ni sommaire,
    // un seul bloc sous un en-tête titre + sous-titre.
    if (!cover) {
      box.replaceChildren(h('section', { class: 'report__chapter' },
        h('header', { class: 'report__chapter-head' },
          h('span', { class: 'report__chapter-num' }, 'Gestion budget'),
          h('h2', {}, report.title),
          report.subtitle ? h('p', {}, report.subtitle) : null),
        report.sections.flatMap((sec) => [sec.title ? h('h3', {}, sec.title) : null, ...sec.blocks.flatMap(block)])));
      return;
    }
    box.replaceChildren(
      // Page de garde
      h('div', { class: 'report__cover' },
        h('p', { class: 'report__brand' }, dataUrl ? h('a', { href: dataUrl }, 'Gestion budget') : 'Gestion budget'),
        h('div', { class: 'report__cover-main' },
          h('p', { class: 'report__kicker' }, `Modèle ${cover.model}`),
          h('h1', {}, 'Rapport de compte'),
          h('p', { class: 'report__sub' }, `Budget « ${cover.budget} »`))),
      // Sommaire
      h('nav', { class: 'report__toc', 'aria-label': 'Sommaire' },
        h('h2', {}, 'Sommaire'),
        h('ol', {}, report.sections.map((sec, i) => h('li', {},
          h('a', { href: `#report-ch-${i + 1}` },
            h('span', { class: 'toc-num' }, num(i)),
            h('span', { class: 'toc-text' }, h('strong', {}, sec.title), sec.summary ? h('small', {}, sec.summary) : null)))))),
      // Chapitres
      ...report.sections.map((sec, i) => h('section', { class: 'report__chapter', id: `report-ch-${i + 1}` },
        h('header', { class: 'report__chapter-head' },
          h('span', { class: 'report__chapter-num' }, `Chapitre ${num(i)}`),
          h('h2', {}, sec.title),
          sec.summary ? h('p', {}, sec.summary) : null),
        sec.blocks.flatMap(block)))
    );
  }

  function downloadFile(bytes, mime, filename) {
    const url = URL.createObjectURL(new Blob([bytes], { type: mime }));
    const link = h('a', { href: url, download: filename });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  /** Imprime le rapport (ou l'enregistre en PDF, même fenêtre) : dans la zone
      #printReport de la page (Sauvegarder, Imprimer), ou dans une zone créée
      le temps de l'impression (pop-ups du jour), pour qu'un Ctrl+P ordinaire
      imprime ensuite la page elle-même. */
  function printReport(report, opts) {
    let box = $('#printReport');
    if (!box) {
      box = h('section', { id: 'printReport', class: 'report', 'aria-hidden': 'true' });
      $('main').append(box);
      window.addEventListener('afterprint', () => box.remove(), { once: true });
    }
    renderReportHtml(report, box, opts);
    window.print();
  }

  /** Sauvegarde le rapport au format choisi (pdf, print, word, gdocs) et
      écrit le message dans status. data : données du budget embarquées
      (lien de la page de garde du PDF, partie invisible du .docx). */
  function saveReport(report, format, baseName, status, { data } = {}) {
    if (format === 'print' || format === 'pdf') {
      // PDF : pas de bibliothèque ni de serveur, la fenêtre d'impression du
      // navigateur propose « Enregistrer au format PDF » comme destination.
      // Message écrit avant : la fenêtre d'impression bloque la page.
      status.textContent = format === 'pdf' ? 'Dans la fenêtre d\'impression, choisissez « Enregistrer au format PDF » comme destination.' : '';
      printReport(report, { dataUrl: data && PdfLink.url(data) });
      return;
    }
    downloadFile(Docx.build(report, { data }), Docx.MIME, `${baseName}.docx`);
    // Google Docs : aucune connexion n'est possible depuis l'application,
    // le même fichier .docx s'importe dans Google Drive.
    status.textContent = format === 'gdocs'
      ? 'Fichier .docx téléchargé. Pour l\'ouvrir dans Google Docs : sur Google Drive, Nouveau → Importer un fichier, puis « Ouvrir avec Google Docs ».'
      : 'Fichier Word (.docx) téléchargé.';
  }

  /* ---------- Sauvegarder / imprimer le contenu d'un pop-up ---------- */

  // Mêmes icônes que les onglets Sauvegarder et Imprimer du menu.
  const SAVE_ICON = '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 3.5a1 1 0 0 1 1-1h7.3l2.7 2.7v7.3a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M5.2 2.5v3h5v-3" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><rect x="4.7" y="9" width="6.6" height="4.5" rx="0.6" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>';
  const PRINT_ICON = '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 5.5v-4h7v4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><rect x="2" y="5.5" width="12" height="5.5" rx="1" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M4.5 9.5h7v5h-7z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>';
  // Mêmes formats que la page Sauvegarder.
  const SAVE_FORMATS = [
    ['pdf', 'PDF', 'Via la fenêtre d\'impression : « Enregistrer au format PDF »'],
    ['word', 'Word', 'Fichier .docx, à ouvrir avec Word ou LibreOffice'],
    ['gdocs', 'Google Docs', 'Fichier .docx à importer dans Google Drive']
  ];

  /** Pop-up « Sauvegarder » (choix du format), créé une fois par page et
      ouvert par-dessus le pop-up du jour. */
  let saveDialog = null;
  function openSaveDialog(build, name) {
    if (!saveDialog) {
      const status = h('p', { class: 'note', role: 'status', 'aria-live': 'polite' });
      const form = h('form', { class: 'modal popup-save', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'popupSaveTitle' },
        h('p', { id: 'popupSaveTitle', class: 'modal__title' }, 'Sauvegarder'),
        h('div', { class: 'choices choices--list', role: 'radiogroup', 'aria-label': 'Format' },
          SAVE_FORMATS.map(([value, label, sub], i) => h('label', { class: 'choice' },
            h('input', { type: 'radio', name: 'format', value, checked: i === 0 }),
            h('span', { class: 'choice__label' }, label),
            h('span', { class: 'choice__sub' }, sub)))),
        status,
        h('div', { class: 'modal__actions modal__actions--split' },
          h('button', { type: 'button', class: 'btn btn--ghost', onclick: () => closeModal(saveDialog.overlay) }, 'Fermer'),
          h('button', { type: 'submit', class: 'btn' }, 'Sauvegarder')));
      const overlay = h('div', { class: 'modal-overlay', hidden: true }, form);
      document.body.append(overlay);
      saveDialog = { overlay, form, status, build: null, name: null };
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        saveReport(saveDialog.build(), form.elements.format.value, saveDialog.name(), status);
      });
    }
    Object.assign(saveDialog, { build, name });
    saveDialog.status.textContent = '';
    openModal(saveDialog.overlay, { focus: 'input[name="format"]:checked' });
  }

  /** Icônes Sauvegarder (toujours) et Imprimer (bureau seulement : .desk-only,
      comme l'onglet Imprimer) dans l'en-tête d'un pop-up, à gauche de sa
      croix. build() : rapport du contenu affiché ; name() : nom du fichier,
      sans extension ; label : ce qui est sauvegardé (bulles et lecteurs d'écran). */
  function bindPopupExport(overlay, { build, name, label }) {
    const head = $('.wizard__head', overlay);
    const close = $('.wizard__close', head);
    if (!head || !close) return;
    const btn = (icon, text, onclick, cls = '') => {
      const b = h('button', { type: 'button', class: `icon-btn icon-btn--view ${cls}`.trim(), 'aria-label': `${text} ${label}`, title: text, onclick });
      b.innerHTML = icon;
      return b;
    };
    head.append(h('div', { class: 'modal__tools' },
      btn(SAVE_ICON, 'Sauvegarder', () => openSaveDialog(build, name)),
      btn(PRINT_ICON, 'Imprimer', () => printReport(build()), 'desk-only'),
      close));
  }

  /** Relie le formulaire d'export. ctx : état du budget actif et calculs de
      script.js (totaux, économies, placement, CashBack, RoundUp, couleurs). */
  function bindExport({ state, totalRevenus, totalMonthly, computeSavings, computeYield, cashbackFraction, roundUpAmount, CAT_KEY }) {
    const annual = Calc.annual;
    const EXPORT_MODELS = {
      simple: { label: 'Simple', sections: ['synthese', 'depenses'] },
      standard: { label: 'Standard', sections: ['synthese', 'depenses', 'revenus', 'charges', 'placement'] },
      complet: {
        label: 'Complet',
        sections: ['synthese', 'depenses', 'revenus', 'charges', 'placement', 'historique', 'economie', 'cashback', 'roundup']
      }
    };

    const fmtDay = (iso) => (iso ? new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short' }).format(new Date(iso)) : '–');
    /* Graphiques du rapport (PDF / impression uniquement, ignorés par docx.js) :
       un bloc table peut porter un champ `chart` (camembert qui remplace le
       tableau, ou courbe de capital affichée au-dessus) et un bloc kv un champ
       `tiles` (tuiles affichées à la place des lignes). Couleurs fixes, celles
       du thème clair, pour rester lisibles sur papier. */
    const REPORT_CAT_COLORS = {
      salaire: '#1baf7a', aide: '#008300', economie: '#0e7c86', reserve: '#3d7fa8', loyer: '#2a78d6', factures: '#eb6834', courses: '#eda100',
      transport: '#e87ba4', abonnements: '#4a3aa7', activite: '#9a6a3a', plaisir: '#7a9a0e', autre: '#e34948',
      assurance: '#0f8b8d', epargne: '#b04fb5', placement: '#1f3f75', pret: '#5b6b7a', famille: '#b0285f'
    };
    const REPORT_PALETTE = ['#2a78d6', '#eb6834', '#eda100', '#1baf7a', '#e87ba4', '#4a3aa7', '#9a6a3a',
      '#7a9a0e', '#e34948', '#0f8b8d', '#b04fb5', '#5b6b7a', '#b0285f', '#00838f', '#8d6e63'];
    const RESTE_LABEL = 'Budget';
    /** Une couleur par libellé : celle de la catégorie quand elle existe, sinon une couleur libre de la palette. */
    const reportColors = (labels) => {
      const fixed = labels.map((l) => (l === RESTE_LABEL ? '#d6ccb6' : REPORT_CAT_COLORS[CAT_KEY[l]] || null));
      const free = REPORT_PALETTE.filter((c) => !fixed.includes(c));
      let next = 0;
      return fixed.map((c) => c || free[next++ % free.length]);
    };
    /** Répartition (montant et part du total), de la plus grosse à la plus petite, « Restant ou solde » en dernier. */
    const breakdownTable = (entries, centerLabel) => {
      const kept = entries.filter((e) => e.value > 0)
        .sort((a, b) => (a.label === RESTE_LABEL) - (b.label === RESTE_LABEL) || b.value - a.value);
      const total = kept.reduce((sum, e) => sum + e.value, 0);
      const block = reportTable(['Catégorie', 'Montant', 'Part'],
        kept.map((e) => [e.label, eur2.format(e.value), pct1.format(e.value / total)]));
      if (block.type === 'table') {
        const colors = reportColors(kept.map((e) => e.label));
        block.chart = {
          kind: 'donut', centerLabel, centerValue: eur0.format(total),
          slices: kept.map((e, i) => ({ label: e.label, value: e.value, share: e.value / total, color: colors[i] }))
        };
      }
      return block;
    };
    const categoryTable = (cats, items, key, centerLabel) => breakdownTable(
      cats.map((cat) => ({ label: cat, value: items.filter((x) => x.categorie === cat).reduce((sum, x) => sum + x[key], 0) })),
      centerLabel);
    /** Bloc kv doublé de tuiles : [libellé, valeur, sous-titre?, ton ('good' | 'bad')?]. */
    const tilesBlock = (tiles) => ({
      type: 'kv',
      rows: tiles.map(([label, value, sub]) => [label, sub ? `${value} · ${sub}` : value]),
      tiles: tiles.map(([label, value, sub, tone]) => ({ label, value, sub, tone }))
    });
    const toneOf = (v) => (v > 0.004 ? 'good' : v < -0.004 ? 'bad' : null);
    // Ressource ponctuelle (Économie, Réserve) : « Ponctuel » et hors total annuel.
    const lineTable = (lines) => reportTable(['Catégorie', 'Libellé', 'Mensuel', 'Annuel'],
      lines.map((l) => [l.categorie, l.nom, eur2.format(l.mensuel), isPonctuel(l) ? 'Ponctuel' : eur2.format(annual(l.mensuel))]),
      { textCols: 2, foot: ['Total', '', eur2.format(lines.reduce((sum, l) => sum + l.mensuel, 0)),
        eur2.format(annual(lines.reduce((sum, l) => sum + (isPonctuel(l) ? 0 : l.mensuel), 0)))] });
    const depenseTable = (items) => reportTable(['Date', 'Catégorie', 'Libellé', 'Montant'],
      [...items].sort((a, b) => String(a.ajout).localeCompare(String(b.ajout)))
        .map((d) => [fmtDay(d.ajout), d.categorie, d.nom, eur2.format(d.montant)]),
      { textCols: 3, foot: ['Total', '', '', eur2.format(items.reduce((sum, d) => sum + d.montant, 0))] });
    /** Tableau CashBack / RoundUp : lignes concernées (charges puis dépenses du mois). */
    const extraTable = (flag, amountOf, label) => {
      const rows = [
        ...state.charges.filter((c) => c[flag] !== false).map((c) => [c.nom, eur2.format(c.mensuel), eur2.format(amountOf(c.mensuel))]),
        ...state.depenses.filter((d) => d[flag] !== false).map((d) => [d.nom, eur2.format(d.montant), eur2.format(amountOf(d.montant))])
      ];
      return reportTable(['Libellé', 'Montant', label], rows);
    };
    const extraTotals = (flag, amountOf) => {
      const charges = state.charges.reduce((sum, c) => sum + (c[flag] !== false ? amountOf(c.mensuel) : 0), 0);
      const depenses = state.depenses.reduce((sum, d) => sum + (d[flag] !== false ? amountOf(d.montant) : 0), 0);
      return [
        ['Sur les charges', `${eur2.format(charges)} par mois · ${eur2.format(annual(charges))} par an`],
        [`Sur les dépenses ${currentMonthWithPreposition()}`, eur2.format(depenses)]
      ];
    };

    /** Mois archivés du rapport : tous, sauf pour Personnalisé quand des
        mois précis ont été choisis dans la pop-up de l'historique (période). */
    let customHistMonths = null;
    const histMonthsFor = (modelKey) => (modelKey === 'personnalise' && customHistMonths
      ? state.depensesHistorique.filter((m) => customHistMonths.includes(m.mois))
      : state.depensesHistorique);

    const REPORT_SECTIONS = {
      synthese() {
        const rev = totalRevenus();
        const ch = totalMonthly();
        const solde = rev - ch;
        const eco = computeSavings().monthly;
        // Par an : sans les ressources ponctuelles (Économie, Réserve), jamais × 12.
        const revAn = annual(state.revenus.reduce((sum, r) => sum + (isPonctuel(r) ? 0 : r.mensuel), 0));
        const { years, results: [low, high] } = computeYield();
        // Même répartition que le camembert de la Synthèse : charges par catégorie + reste à épargner.
        const entries = CATEGORIES.map((cat) => ({
          label: cat, value: state.charges.filter((c) => c.categorie === cat).reduce((sum, c) => sum + c.mensuel, 0)
        }));
        if (solde > 0.004) entries.push({ label: RESTE_LABEL, value: solde });
        return {
          title: 'Synthèse',
          blocks: [
            tilesBlock([
              ['Ressources par mois', eur2.format(rev), `${eur2.format(revAn)} par an`],
              ['Charges par mois', eur2.format(ch), `${eur2.format(annual(ch))} par an`],
              ['Budget par mois (ressources − charges)', eur2.format(solde), `${eur2.format(revAn - annual(ch))} par an`, toneOf(solde)],
              ['Taux d\'épargne', rev > 0 ? pct1.format(solde / rev) : '–', 'budget ÷ ressources', toneOf(solde)],
              ['Économie possible', `${eur2.format(eco)} par mois`, eco > 0 ? `budget après économies : ${eur2.format(solde + eco)}` : null],
              [`Capital dans ${years} an${years > 1 ? 's' : ''}`, `${eur0.format(high.pts[years].balance)} à ${fmtRate(high.rate)}`,
                `${eur0.format(low.pts[years].balance)} à ${fmtRate(low.rate)}`]
            ]),
            { type: 'h3', text: 'Où va votre argent ?' },
            breakdownTable(entries, rev >= ch && rev > 0 ? 'Ressources par mois' : 'Charges par mois')
          ]
        };
      },
      revenus: () => ({
        title: 'Ressources',
        blocks: [lineTable(state.revenus), { type: 'h3', text: 'Répartition par catégorie' },
          categoryTable(REV_CATEGORIES, state.revenus, 'mensuel', 'Ressources par mois')]
      }),
      charges: () => ({
        title: 'Charges',
        blocks: [lineTable(state.charges), { type: 'h3', text: 'Répartition par catégorie' },
          categoryTable(CATEGORIES, state.charges, 'mensuel', 'Charges par mois')]
      }),
      depenses() {
        const total = state.depenses.reduce((sum, d) => sum + d.montant, 0);
        const n = state.depenses.length;
        return {
          title: `Dépenses de ${monthLabel(state.depensesMoisCourant)}`,
          blocks: [
            tilesBlock([
              ['Total dépensé', eur2.format(total)],
              ['Nombre de dépenses', String(n)],
              ['Montant moyen', n ? eur2.format(total / n) : '–']
            ]),
            depenseTable(state.depenses),
            { type: 'h3', text: 'Répartition par catégorie' },
            categoryTable(DEP_CATEGORIES, state.depenses, 'montant', 'Total dépensé')
          ]
        };
      },
      // Modèle Personnalisé : seulement les mois choisis
      // dans la pop-up de l'historique (customHistMonths, null = tous).
      historique: (modelKey) => ({
        title: 'Historique des dépenses',
        blocks: histMonthsFor(modelKey).length
          ? histMonthsFor(modelKey).flatMap((m) => [
            { type: 'h3', text: `${capitalize(monthLabel(m.mois))} · ${eur2.format(m.total)}` },
            depenseTable(m.items)
          ])
          : [{ type: 'p', text: 'Aucun mois archivé pour le moment.' }]
      }),
      economie() {
        const { rows, monthly, annual: yearly } = computeSavings();
        return {
          title: 'Économie',
          blocks: [
            reportTable(['Charge', 'Alternative', 'Actuel', 'Nouveau', 'Économie / mois'],
              rows.map((r) => [r.charge.nom, r.sc.option || '–', eur2.format(r.charge.mensuel), eur2.format(r.sc.nouveau), eur2.format(r.eco)]),
              { textCols: 2 }),
            { type: 'kv', rows: [['Économie possible (meilleure option par charge)', `${eur2.format(monthly)} par mois · ${eur2.format(yearly)} par an`]] }
          ]
        };
      },
      placement() {
        const { years, results: [low, high] } = computeYield();
        const table = reportTable(['Année', 'Total versé', `Capital à ${fmtRate(low.rate)}`, `Capital à ${fmtRate(high.rate)}`],
          low.pts.slice(1).map((p, i) => [String(p.year), eur0.format(p.deposited), eur0.format(p.balance), eur0.format(high.pts[i + 1].balance)]));
        if (table.type === 'table') {
          table.chart = {
            kind: 'growth',
            years: low.pts.map((p) => p.year),
            series: [
              { label: 'Total versé', color: '#9a9283', dashed: true, values: low.pts.map((p) => p.deposited) },
              { label: `Capital à ${fmtRate(low.rate)}`, color: '#2a78d6', values: low.pts.map((p) => p.balance) },
              { label: `Capital à ${fmtRate(high.rate)}`, color: '#1baf7a', values: high.pts.map((p) => p.balance) }
            ]
          };
        }
        return {
          title: 'Placement',
          blocks: [
            tilesBlock([
              ['Épargne mensuelle', eur2.format(state.yield.versement)],
              ['Capital de départ', eur2.format(state.yield.capital)],
              ['Durée', `${years} an${years > 1 ? 's' : ''}`],
              [`Capital à ${fmtRate(low.rate)}`, eur0.format(low.pts[years].balance), `dont ${eur0.format(low.pts[years].deposited)} versés`],
              [`Capital à ${fmtRate(high.rate)}`, eur0.format(high.pts[years].balance), `dont ${eur0.format(high.pts[years].deposited)} versés`, 'good']
            ]),
            table
          ]
        };
      },
      cashback: () => ({
        title: `CashBack (${fmtRate(state.cashbackRate)})`,
        blocks: [extraTable('cashbackOn', (m) => m * cashbackFraction(), 'Cashback'),
          { type: 'kv', rows: extraTotals('cashbackOn', (m) => m * cashbackFraction()) }]
      }),
      roundup: () => ({
        title: `RoundUp (x${state.roundUpTo})`,
        blocks: [extraTable('roundUpOn', roundUpAmount, 'Arrondi'),
          { type: 'kv', rows: extraTotals('roundUpOn', roundUpAmount) }]
      })
    };

    /** Contenu de chaque chapitre, affiché sous son titre dans le sommaire (PDF / impression). */
    const SECTION_SUMMARIES = {
      synthese: 'Chiffres clés et répartition de vos ressources',
      revenus: 'Détail des ressources et répartition par catégorie',
      depenses: 'Dépenses du mois et répartition par catégorie',
      charges: 'Détail des charges fixes et répartition par catégorie',
      historique: 'Dépenses des mois précédents',
      economie: 'Comparaisons et économies possibles',
      placement: 'Simulation d\'épargne et évolution du capital',
      cashback: 'Cashback estimé sur les charges et dépenses',
      roundup: 'Arrondi automatique mis de côté'
    };

    /* ---------- Modèle Personnalisé ----------
       Éléments choisis par les interrupteurs de la tuile (pages Sauvegarder
       et Imprimer), dans l'ordre du modèle Complet ; au départ, seuls la synthèse et
       l'historique des dépenses sont inclus. */
    const ALL_SECTIONS = EXPORT_MODELS.complet.sections;
    const SECTION_NAMES = {
      synthese: 'synthèse', revenus: 'ressources', depenses: 'dépenses du mois', charges: 'charges',
      historique: 'historique des dépenses', economie: 'économie', placement: 'placement',
      cashback: 'cashback', roundup: 'RoundUp'
    };
    EXPORT_MODELS.personnalise = { label: 'Personnalisé', sections: ['synthese', 'historique'] };
    /** Pages Sauvegarder et Imprimer (data-model-checks) : sous chaque tuile de modèle, les
        éléments du rapport, dans son ordre. Modèles fixes : liste à puces de
        ce qu'ils incluent (des span, et non ul/li : seul du contenu en ligne
        est permis dans un label ; les rôles list / listitem gardent la
        lecture en liste). Personnalisé : une vraie case à cocher par élément
        (voir bindCustomChecks). */
    function renderModelChecks() {
      const group = $('[data-model-checks]');
      if (!group) return;
      for (const input of group.querySelectorAll('input[name="modele"]')) {
        const model = EXPORT_MODELS[input.value];
        if (!model || input.value === 'personnalise') continue;
        const tile = input.closest('.choice');
        const list = $('.choice__checks', tile) || tile.appendChild(
          h('span', { class: 'choice__checks', role: 'list', 'aria-label': `Éléments du modèle ${model.label}` }));
        list.replaceChildren(...model.sections.map((key) => h('span', { class: 'choice__check', role: 'listitem' },
          h('span', { class: 'choice__dot', 'aria-hidden': 'true' }), capitalize(SECTION_NAMES[key]))));
      }
      bindCustomChecks(group);
    }

    /** Tuile Personnalisé (pages Sauvegarder et Imprimer), sans pop-up : les neuf
        éléments, chacun avec un interrupteur (activé si inclus).
        Cocher ou décocher choisit aussi ce modèle ; au moins un élément reste
        coché (la dernière case ne se décoche pas, un message le dit). */
    function bindCustomChecks(group) {
      const tile = $('.choice--custom', group);
      if (!tile || $('.choice__checks', tile)) return;
      const radio = $('input[type="radio"]', tile);
      const model = EXPORT_MODELS.personnalise;
      const error = h('span', { class: 'choice__error', role: 'alert' });
      const boxes = ALL_SECTIONS.map((key) => h('input', {
        type: 'checkbox', value: key, checked: model.sections.includes(key),
        onchange: (e) => {
          const chosen = ALL_SECTIONS.filter((k, i) => boxes[i].checked);
          if (!chosen.length) {
            e.target.checked = true;
            error.textContent = 'Gardez au moins un élément.';
            return;
          }
          error.textContent = '';
          model.sections = chosen;
          radio.checked = true;
        }
      }));
      const sync = () => { model.sections = ALL_SECTIONS.filter((k, i) => boxes[i].checked); };
      // « Historique des dépenses », quand il y a des mois à choisir : l'activer
      // (souris, Espace) ouvre la pop-up des mois au lieu de basculer
      // l'interrupteur ; le désactiver se fait directement, sans pop-up.
      const histIndex = ALL_SECTIONS.indexOf('historique');
      const histBox = boxes[histIndex];
      const histCount = h('span', { class: 'choice__check-count' });
      const histUi = bindHistMonths({
        apply: (on) => {
          histBox.checked = on;
          sync();
          radio.checked = true;
          error.textContent = '';
          histCount.textContent = on && customHistMonths ? ` · ${customHistMonths.length} mois` : '';
        }
      });
      if (histUi) {
        histBox.addEventListener('click', (e) => {
          // Pendant le clic, la case est déjà basculée : cochée ici = elle était
          // désactivée. On annule la bascule et la pop-up décide.
          if (histBox.checked) {
            e.preventDefault();
            setTimeout(histUi.open);
            return;
          }
          // Désactivation : bascule normale (onchange), plus de nombre de mois.
          setTimeout(() => { if (!histBox.checked) histCount.textContent = ''; });
        });
      }
      tile.append(
        h('div', { class: 'choice__checks', role: 'group', 'aria-label': 'Éléments du modèle Personnalisé' },
          // Interrupteur à gauche, à la place des puces des autres modèles, puis le nom
          // (même .switch que « Configurer » du CashBack, en plus petit).
          ALL_SECTIONS.map((key, i) => h('label', { class: 'choice__check choice__check--box' },
            h('span', { class: 'switch' }, boxes[i],
              h('span', { class: 'switch__track', 'aria-hidden': 'true' }, h('span', { class: 'switch__thumb' }))),
            h('span', { class: 'choice__check-name' }, capitalize(SECTION_NAMES[key]), key === 'historique' ? histCount : null)))),
        error);
      // Clic ailleurs dans la tuile (marges) : choisit aussi Personnalisé.
      tile.addEventListener('click', (e) => { if (e.target === tile) radio.checked = true; });
    }

    /** Pop-up de l'historique (#histOverlay, pages Sauvegarder et Imprimer) :
        la période à inclure, « De [mois] à [mois] », parmi les mois archivés
        qui ont des dépenses ; chaque bouton ouvre le sélecteur maison
        (openPicker), et un mois de début après la fin (ou l'inverse) déplace
        l'autre borne. Ouverte quand on active l'historique, sur la dernière
        période choisie (toute la période par défaut). Valider : historique
        inclus avec ces mois (customHistMonths, null si tous). Renvoie
        { open }, ou null sans pop-up dans la page ou sans mois à choisir. */
    function bindHistMonths({ apply }) {
      const overlay = $('#histOverlay');
      // Du plus ancien au plus récent (« AAAA-MM » se trie comme du texte).
      const months = state.depensesHistorique.filter((m) => m.items.length)
        .sort((a, b) => a.mois.localeCompare(b.mois));
      if (!overlay || !months.length) return null;
      const fromBtn = $('#histFrom');
      const toBtn = $('#histTo');
      const summary = $('#histSummary');
      const label = (i) => capitalize(monthLabel(months[i].mois));
      let from = 0;
      let to = months.length - 1;
      const render = () => {
        fromBtn.textContent = label(from);
        toBtn.textContent = label(to);
        const chosen = months.slice(from, to + 1);
        const n = chosen.reduce((t, m) => t + m.items.length, 0);
        summary.textContent = `${chosen.length} mois · ${n} dépense${n > 1 ? 's' : ''} · ${eur2.format(chosen.reduce((t, m) => t + m.total, 0))}`;
      };
      const pick = (which) => {
        const current = which === 'from' ? from : to;
        openPicker(which === 'from' ? 'Choisir le premier mois' : 'Choisir le dernier mois', (list, close) => {
          const buttons = months.map((m, i) => pickerOpt(label(i), i === current, () => {
            close();
            if (which === 'from') { from = i; to = Math.max(to, i); } else { to = i; from = Math.min(from, i); }
            render();
            (which === 'from' ? fromBtn : toBtn).focus();
          }));
          list.style.gridTemplateColumns = '';
          list.replaceChildren(...buttons);
          return buttons[current];
        });
      };
      fromBtn.addEventListener('click', () => pick('from'));
      toBtn.addEventListener('click', () => pick('to'));
      let close = null;
      $('#histCancel').addEventListener('click', () => close?.());
      $('#histOk').addEventListener('click', () => {
        const all = from === 0 && to === months.length - 1;
        customHistMonths = all ? null : months.slice(from, to + 1).map((m) => m.mois);
        apply(true);
        close?.();
      });
      return {
        open() {
          // Dernière période choisie, sinon toute la période.
          const idx = (customHistMonths || []).map((mois) => months.findIndex((m) => m.mois === mois)).filter((i) => i >= 0);
          from = idx.length ? Math.min(...idx) : 0;
          to = idx.length ? Math.max(...idx) : months.length - 1;
          render();
          close = openModal(overlay, { focus: fromBtn, onClose: () => { close = null; } });
        }
      };
    }

    /** Page Sauvegarder sur mobile (assistant, #exportWizardSlot) : les
        tuiles de modèle en carrousel horizontal (style.css), une à la fois,
        entre deux flèches précédent / suivant placées dans les marges. La
        tuile centrée après un glissement devient le modèle choisi ; un appui
        sur une tuile la centre. Hors carrousel (bureau), rien ne change. */
    function bindModelCarousel() {
      const group = $('#exportStepModele [data-model-checks]');
      if (!group) return;
      const tiles = [...group.children].filter((t) => t.classList.contains('choice'));
      const radios = tiles.map((t) => $('input[type="radio"]', t));
      const isCarousel = () => getComputedStyle(group).overflowX === 'auto' && group.clientWidth > 0;
      const left = (i) => tiles[i].offsetLeft - (group.clientWidth - tiles[i].offsetWidth) / 2;
      const show = (i, smooth = true) => group.scrollTo({ left: left(i), behavior: smooth ? 'smooth' : 'instant' });
      const checkedIndex = () => Math.max(0, radios.findIndex((r) => r.checked));
      // Flèches précédent / suivant, masquées (visibility) au bout du carrousel.
      const CHEVRON = { prev: 'M10 3 5 8l5 5', next: 'M6 3l5 5-5 5' };
      const arrow = (dir, label) => {
        const b = h('button', {
          type: 'button', class: `icon-btn icon-btn--view carousel-arrow carousel-arrow--${dir}`, 'aria-label': label,
          onclick: () => go(checkedIndex() + (dir === 'next' ? 1 : -1))
        });
        b.innerHTML = `<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="${CHEVRON[dir]}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
        return b;
      };
      const prev = arrow('prev', 'Modèle précédent');
      const next = arrow('next', 'Modèle suivant');
      const sync = () => {
        const cur = checkedIndex();
        prev.style.visibility = cur > 0 ? '' : 'hidden';
        next.style.visibility = cur < tiles.length - 1 ? '' : 'hidden';
      };
      const go = (i) => {
        if (i < 0 || i >= tiles.length) return;
        radios[i].checked = true;
        sync();
        show(i);
      };
      // Cadre : flèches dans les marges, de part et d'autre du carrousel (style.css).
      const frame = h('div', { class: 'carousel' });
      group.before(frame);
      frame.append(prev, group, next);
      // Tuile la plus proche du centre une fois le glissement fini : elle devient le modèle.
      let timer;
      group.addEventListener('scroll', () => {
        clearTimeout(timer);
        timer = setTimeout(() => {
          if (!isCarousel()) return;
          const mid = group.scrollLeft + group.clientWidth / 2;
          const i = tiles.reduce((best, t, k) => (Math.abs(t.offsetLeft + t.offsetWidth / 2 - mid)
            < Math.abs(tiles[best].offsetLeft + tiles[best].offsetWidth / 2 - mid) ? k : best), 0);
          if (!radios[i].checked) { radios[i].checked = true; radios[i].dispatchEvent(new Event('change', { bubbles: true })); }
          sync();
        }, 120);
      }, { passive: true });
      // Appui sur une tuile (ou un interrupteur de Personnalisé) : elle se centre.
      group.addEventListener('change', (e) => {
        sync();
        const i = radios.indexOf(e.target);
        if (i >= 0 && isCarousel()) show(i);
      });
      // Étape affichée (largeur qui passe de 0 à la taille de l'écran) : sur le modèle choisi.
      new ResizeObserver(() => { if (isCarousel()) show(checkedIndex(), false); }).observe(group);
      sync();
    }

    function buildReport(modelKey) {
      const model = EXPORT_MODELS[modelKey] || EXPORT_MODELS.simple;
      const date = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long' }).format(new Date());
      const budget = Budgets.active().nom;
      return {
        title: `Gestion budget · modèle ${model.label}`,
        subtitle: `Budget « ${budget} » · exporté le ${date}`,
        // Page de garde (PDF / impression uniquement, ignorée par docx.js).
        cover: { model: model.label, budget },
        sections: model.sections.map((key) => ({ ...REPORT_SECTIONS[key](modelKey), summary: SECTION_SUMMARIES[key] }))
      };
    }

    /** Document sur mobile : sous MOBILE_QUERY, le formulaire passe dans une
        pop-up guidée, une étape par choix (Format, Modèle), comme « Nouvelle
        dépense » ; il revient dans la page au-delà. Un seul formulaire, donc
        une seule logique d'export. */
    function bindExportWizard(form, status) {
      const overlay = $('#exportWizardOverlay');
      const slot = $('#exportWizardSlot');
      if (!overlay || !slot) return;
      const STEPS = { '#exportStepFormat': 'format', '#exportStepModele': 'modele', '#exportStepDonnees': 'donnees' };
      // Étapes présentes dans la page (la page Sauvegarder n'a plus « Données du budget »).
      const steps = Object.keys(STEPS).filter((sel) => $(sel, form));
      const home = $('#saveDocPanel') || form.parentNode;
      bindAddWizard({
        overlay: '#exportWizardOverlay',
        openBtn: '#btnOpenExportWizard',
        form: '#exportForm',
        closeBtn: '#exportWizardClose',
        backBtn: '#exportWizardBack',
        nextBtn: '#exportWizardNext',
        finishBtn: '#exportWizardFinish',
        stepLabel: '#exportWizardStepLabel',
        steps,
        stepsRoot: form,
        fields: steps.map((sel) => `input[name="${STEPS[sel]}"]:checked`)
      });
      // Titre selon le format choisi (« Sauvegarder dans un PDF »…), mis à
      // jour dès qu'il change ; « … un document » sans format connu.
      const title = $('#exportWizardTitle');
      const FORMAT_TITLES = { pdf: 'un PDF', word: 'un Word', gdocs: 'un Google Docs' };
      const syncTitle = () => {
        title.textContent = `Sauvegarder dans ${FORMAT_TITLES[form.elements.format?.value] || 'un document'}`;
      };
      form.addEventListener('change', (e) => { if (e.target.name === 'format') syncTitle(); });
      syncTitle();
      // Nouvelle pop-up : le message du dernier export est effacé.
      $('#btnOpenExportWizard').addEventListener('click', () => { status.textContent = ''; });
      const place = () => {
        if (MOBILE_QUERY.matches) {
          slot.append(form);
          return;
        }
        home.append(form);
        // En bureau, toutes les étapes sont visibles et la pop-up n'a plus lieu d'être.
        steps.forEach((sel) => { $(sel, form).hidden = false; });
        closeModal(overlay);
      };
      place();
      MOBILE_QUERY.addEventListener('change', place);
    }

    /** Page Sauvegarder, étape 1 : chaque choix affiche sa suite et masque
        l'autre. « Dans un document » : formulaire du rapport (pop-up guidée sur
        mobile). « Votre budget » : la tuile Rapport + données, seule et déjà
        choisie, et le bouton qui télécharge le fichier .gbudget, qui ne sert
        qu'à recharger le budget sur un autre appareil (page Paramètres → Importer). */
    function bindSaveChoice() {
      const docBtn = $('#saveDoc');
      const budgetBtn = $('#saveBudget');
      if (!docBtn || !budgetBtn) return;
      const docPanel = $('#saveDocPanel');
      const budgetPanel = $('#saveBudgetPanel');
      const status = $('#exportStatus');
      const show = (doc) => {
        status.textContent = '';
        docBtn.setAttribute('aria-pressed', String(doc));
        budgetBtn.setAttribute('aria-pressed', String(!doc));
        docPanel.hidden = !doc;
        budgetPanel.hidden = doc;
      };

      docBtn.addEventListener('click', () => {
        show(true);
        if (MOBILE_QUERY.matches) $('#btnOpenExportWizard').click();
        else $('input[name="format"]:checked', docPanel)?.focus();
      });

      budgetBtn.addEventListener('click', () => {
        show(false);
        $('#saveBudgetName').textContent = `« ${Budgets.active().nom} »`;
        $('#saveBudgetOk').focus();
      });
      $('#saveBudgetOk').addEventListener('click', () => {
        const file = Budgets.budgetFile(state);
        downloadFile(file.text, file.mime, file.name);
        status.textContent = `Fichier « ${file.name} » téléchargé. Sur l'autre appareil, ouvrez la page Paramètres puis « Importer un budget ».`;
      });
    }

    /** Pages Sauvegarder et Imprimer : même formulaire, la page Imprimer fixe le
        format à « print » (champ caché) et ne propose que le choix du modèle. */
    function bindExportForm() {
      const form = $('#exportForm');
      if (!form) return;
      const status = $('#exportStatus');
      // Avant l'export : la pop-up mobile se ferme d'abord, pour ne pas être imprimée.
      bindExportWizard(form, status);
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const format = form.elements.format.value;
        const modelKey = form.elements.modele.value;
        const report = buildReport(modelKey);
        // Les documents ne contiennent que le rapport (champ caché « non ») : les
        // données du budget se sauvegardent à part, en fichier .gbudget.
        const data = form.elements.donnees?.value === 'oui' ? Budgets.exportData(state) : null;
        saveReport(report, format, `gestion-budget-${modelKey}-${new Date().toISOString().slice(0, 10)}`, status, { data });
      });
    }

    bindExportForm();
    renderModelChecks();
    bindModelCarousel();
    bindSaveChoice();
  }

  window.Report = { bindExport, bindPopupExport, reportTable };
})();
