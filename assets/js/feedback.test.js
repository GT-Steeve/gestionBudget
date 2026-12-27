import { describe, it, expect } from 'vitest';
const createFeedback = require('./feedback.js');

/** localStorage minimal en mémoire. */
const fakeStorage = () => {
  const data = new Map();
  return {
    data,
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: (k) => data.delete(k)
  };
};

describe('Feedback', () => {
  it('starts empty, then lists added items newest first', () => {
    const fb = createFeedback(fakeStorage());
    expect(fb.list()).toEqual([]);
    fb.add({ type: 'bug', titre: 'Ancien', texte: 'a', date: '2026-12-01' }, 1);
    fb.add({ type: 'idee', titre: 'Récent', texte: 'b', date: '2026-12-10' }, 2);
    fb.add({ type: 'bug', titre: 'Même jour, ajouté après', texte: 'c', date: '2026-12-10' }, 3);
    expect(fb.list().map((r) => r.titre)).toEqual(['Même jour, ajouté après', 'Récent', 'Ancien']);
  });

  it('refuses an empty title or comment', () => {
    const fb = createFeedback(fakeStorage());
    expect(fb.add({ type: 'bug', titre: '  ', texte: 'x', date: '2026-12-01' })).toBeNull();
    expect(fb.add({ type: 'bug', titre: 'x', texte: '', date: '2026-12-01' })).toBeNull();
    expect(fb.list()).toEqual([]);
  });

  it('cleans what it reads: unknown type, bad date, overlong title', () => {
    const storage = fakeStorage();
    const fb = createFeedback(storage);
    storage.setItem(fb.KEY, JSON.stringify([
      { id: 'a', type: 'autre', titre: 'x'.repeat(200), texte: 'ok', date: '13/12/2026', cree: 1 },
      { id: 'b', titre: '', texte: 'sans titre' },
      'pas un objet'
    ]));
    const [item, ...rest] = fb.list();
    expect(rest).toEqual([]);
    expect(item.type).toBe('bug');
    expect(item.date).toBe('');
    expect(item.titre).toHaveLength(fb.MAX_TITLE);
  });

  it('survives unreadable storage', () => {
    const storage = fakeStorage();
    const fb = createFeedback(storage);
    storage.setItem(fb.KEY, '{pas du json');
    expect(fb.list()).toEqual([]);
  });

  it('removes an item by id', () => {
    const fb = createFeedback(fakeStorage());
    const item = fb.add({ type: 'idee', titre: 'Idée', texte: 'texte', date: '2026-12-13' });
    expect(fb.remove(item.id)).toBe(true);
    expect(fb.remove(item.id)).toBe(false);
    expect(fb.list()).toEqual([]);
  });

  it('updates an item, keeps its id and order, refuses an empty title', () => {
    const storage = fakeStorage();
    const Feedback = createFeedback(storage);
    const a = Feedback.add({ type: 'bug', titre: 'A', texte: 'texte a', date: '2026-12-20' }, 1);
    const b = Feedback.add({ type: 'bug', titre: 'B', texte: 'texte b', date: '2026-12-21' }, 2);
    const up = Feedback.update(a.id, { type: 'idee', titre: ' A modifié ', texte: 'nouveau' });
    expect(up).toMatchObject({ id: a.id, type: 'idee', titre: 'A modifié', texte: 'nouveau', date: '2026-12-20', cree: 1 });
    expect(Feedback.list().map((r) => r.titre)).toEqual(['B', 'A modifié']);
    expect(Feedback.update(b.id, { titre: '  ' })).toBeNull();
    expect(Feedback.list()[0].titre).toBe('B');
    expect(Feedback.update('inconnu', { titre: 'X' })).toBeNull();
  });

  it('exports every item as Markdown, bugs then improvements', () => {
    const Feedback = createFeedback(fakeStorage());
    Feedback.add({ type: 'idee', titre: 'Thème', texte: 'Mode sombre', date: '2026-12-26' }, 1);
    Feedback.add({ type: 'bug', titre: 'Total', texte: 'Ne bouge pas', date: '2026-12-20' }, 2);
    const md = Feedback.toMarkdown(undefined, new Date(2026, 11, 27));
    expect(md).toContain('Exporté le 2026-12-27 · 2 retours');
    expect(md.indexOf('## Bugs (1)')).toBeLessThan(md.indexOf('## Améliorations (1)'));
    expect(md).toContain('### 1. Total\n\n- Date : 2026-12-20\n\nNe bouge pas');
    expect(createFeedback(fakeStorage()).toMarkdown()).toContain('0 retour\n');
  });

  it('formats today as AAAA-MM-JJ in local time', () => {
    const fb = createFeedback(fakeStorage());
    expect(fb.today(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});
