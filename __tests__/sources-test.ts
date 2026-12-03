// Keeps the rules data tied to the reviewed official documents (src/data/sources.json).
import { CATALOG } from '../src/data/catalog';
import { ERRATA_LOG, errataFor } from '../src/data/errata';
import sources from '../src/data/sources.json';
import { SPEARHEADS, spearheadById } from '../src/data/spearheads';

const file = (url: string) => url.split('/').pop() ?? '';
const reviewed = new Set(sources.documents.map((d) => d.file));

describe('official sources', () => {
  it('has been reviewed at least once', () => {
    expect(sources.reviewed).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  // If this fails, a PDF was added or changed in the data: run `npm run check-sources`,
  // review the document, then `npm run check-sources -- --write`.
  it.each(CATALOG.map((c) => [c.name, file(c.pdf)]))('catalog PDF of %s is a reviewed document', (_, f) => {
    expect(reviewed.has(f)).toBe(true);
  });

  it.each(SPEARHEADS.map((s) => [s.name, file(s.source.url)]))('source PDF of %s is a reviewed document', (_, f) => {
    expect(reviewed.has(f)).toBe(true);
  });
});

describe('errata log', () => {
  it('points to reviewed documents and existing Spearheads', () => {
    for (const e of ERRATA_LOG) {
      expect(reviewed.has(file(e.url))).toBe(true);
      expect(e.applied >= e.published).toBe(true);
      for (const c of e.changes) if (c.spearheadId) expect(spearheadById(c.spearheadId)).toBeDefined();
    }
  });

  it('lists the changes per Spearhead', () => {
    expect(errataFor('std-bloodwind-legion')).toHaveLength(2);
    expect(errataFor('sce-vigilant-brotherhood')).toHaveLength(0);
  });
});

describe('November 2026 rules updates', () => {
  it('Bloodwind Legion: Chaos Knights arrive from reserve in round 2', () => {
    const sh = spearheadById('std-bloodwind-legion')!;
    expect(sh.roster.find((e) => e.unitId === 'std-chaos-knights')?.reserve).toBe(true);
    const trait = sh.battleTraits.find((a) => a.id === 'dreaded-arrival');
    expect(trait?.timing).toMatchObject({ phase: 'movement', turn: 'yours', fromRound: 2 });
  });
});
