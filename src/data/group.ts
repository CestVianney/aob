import type { Spearhead } from './types';

/** Spearheads grouped by faction, in catalog order. */
export function groupByFaction(list: Spearhead[]) {
  const groups: { faction: string; items: Spearhead[] }[] = [];
  for (const s of list) {
    const g = groups.find((x) => x.faction === s.faction);
    if (g) g.items.push(s);
    else groups.push({ faction: s.faction, items: [s] });
  }
  return groups;
}

/** Copy sorted by faction, then by Spearhead name (alphabetical, accent-aware). */
export function sortByFactionAndName(list: Spearhead[]) {
  return [...list].sort((a, b) => a.faction.localeCompare(b.faction) || a.name.localeCompare(b.name));
}

/** Case-insensitive match on Spearhead name or faction. */
export function matchesQuery(s: Spearhead, query: string) {
  const q = query.trim().toLowerCase();
  return !q || `${s.name} ${s.faction}`.toLowerCase().includes(q);
}
