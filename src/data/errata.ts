// Official rules updates (errata) applied to the app's data, newest first.
// Workflow: `npm run check-sources` lists updated/new GW documents; after updating the data,
// add an entry here and run `npm run check-sources -- --write` to record the review.
import sources from './sources.json';

export interface ErrataChange {
  /** Spearhead id in spearheads.ts; omitted for game-wide rules. */
  spearheadId?: string;
  /** What changed in the app, in our own words. */
  text: string;
}

export interface ErrataEntry {
  /** Date the official document was published (YYYY-MM-DD). */
  published: string;
  /** Official document title. */
  document: string;
  url: string;
  /** Date the data was updated (YYYY-MM-DD). */
  applied: string;
  changes: ErrataChange[];
  /** Entries in the document that were checked and already matched the data. */
  alreadyMatched?: number;
}

export const ERRATA_LOG: ErrataEntry[] = [
  {
    published: '2026-11-18',
    document: 'Rules Updates (November 2026)',
    url: 'https://assets.warhammer-community.com/eng_18-11_aos_core&key_rules_updates-rpedzeoxhy-dfkljutao4.pdf',
    applied: '2026-12-03',
    changes: [
      { spearheadId: 'std-bloodwind-legion', text: 'Chaos Knights now start in reserve and arrive from round 2 (new battle trait “Dreaded Arrival”).' },
      { spearheadId: 'std-bloodwind-legion', text: 'The Dread Banner: Chaos Warriors only.' },
      { spearheadId: 'ko-skyhammer-task-force', text: 'Arkanaut Frigate’s Bomb Racks: no roll, D3+1 mortal damage.' },
      { spearheadId: 'gg-snarlpack-huntaz', text: 'Flankin’ Force: used in the deployment phase.' },
      { spearheadId: 'gg-snarlpack-huntaz', text: 'Sunsteala Shard: used in the enemy movement phase.' },
      { spearheadId: 'nh-cursed-shacklehorde', text: 'Unholy Visage: 2D3 mortal damage if the target is still in combat after retreating.' },
      { spearheadId: 'ow-ironjawz-bigmob', text: 'Get Stuck In, Ladz!: any friendly unit wholly within 12".' },
      { spearheadId: 'sbg-deathrattle-tomb-host', text: 'King of Shambling Bones: any friendly unit wholly within 12".' },
      { spearheadId: 'ser-sunblooded-prowlers', text: 'Vengeance of Azyr: once per turn (army).' },
      { text: 'Rules search: new entry “Behind terrain (Spearhead)”.' },
    ],
  },
];

/** Changes applied to one Spearhead, with the document each came from. */
export function errataFor(spearheadId: string) {
  return ERRATA_LOG.flatMap((e) => e.changes.filter((c) => c.spearheadId === spearheadId).map((c) => ({ ...c, document: e.document, url: e.url })));
}

/** When the data was last compared with the official downloads (`npm run check-sources -- --write`). */
export const SOURCES_REVIEWED: string | null = sources.reviewed;
