// Checks the official Games Workshop downloads against what the app's rules data was
// reviewed against, to catch errata, updated Spearhead PDFs and new Spearheads.
//
//   npm run check-sources            report only (exit code 1 if something needs review)
//   npm run check-sources -- --write after reviewing: record the current state as reviewed
//
// Source: the list behind https://www.warhammer-community.com/en-gb/downloads/warhammer-age-of-sigmar/
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SNAPSHOT = path.join(ROOT, 'src/data/sources.json');
const API = 'https://www.warhammer-community.com/api/search/downloads/';

/** Core documents Spearhead games depend on, besides the Spearhead category. */
const CORE_SLUGS = ['core-rules-spearhead-rules-terrain-list-and-glossary', 'rules-updates'];

/** GW dates are DD/MM/YYYY. */
const isoDate = (d) => (d ? d.split('/').reverse().join('-') : '');

async function fetchDownloads() {
  const res = await fetch(API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'User-Agent': 'spearhead-companion source check' },
    body: JSON.stringify({ index: 'downloads_v2', searchTerm: '', gameSystem: 'warhammer-age-of-sigmar', language: 'english' }),
  });
  if (!res.ok) throw new Error(`Downloads list: HTTP ${res.status}`);
  const { hits } = await res.json();
  return hits
    .filter((h) => h.download_categories?.includes('spearhead') || CORE_SLUGS.includes(h.id?.slug))
    .map((h) => ({
      slug: h.id.slug,
      title: h.title,
      file: h.id.file,
      lastUpdated: isoDate(h.id.last_updated),
      category: h.download_categories.includes('spearhead') ? 'spearhead' : 'core',
    }))
    .sort((a, b) => a.slug.localeCompare(b.slug));
}

/** PDF file names the data files point to, with the ids of the Spearheads using each. */
function referencedFiles() {
  const files = new Map();
  const add = (file, id) => files.set(file, [...new Set([...(files.get(file) ?? []), ...(id ? [id] : [])])]);
  const catalog = fs.readFileSync(path.join(ROOT, 'src/data/catalog.ts'), 'utf8');
  for (const m of catalog.matchAll(/id: '([^']+)'[^\n]*?pdf: A \+ '([^']+)'/g)) add(m[2], m[1]);
  for (const name of ['spearheads.ts', 'rules.ts', 'version.ts', 'catalog.ts']) {
    const text = fs.readFileSync(path.join(ROOT, 'src/data', name), 'utf8');
    for (const m of text.matchAll(/assets\.warhammer-community\.com\/([^'"\s)]+\.pdf)/g)) add(m[1]);
  }
  return files;
}

function readSnapshot() {
  return fs.existsSync(SNAPSHOT) ? JSON.parse(fs.readFileSync(SNAPSHOT, 'utf8')) : { reviewed: null, documents: [] };
}

const current = await fetchDownloads();
const snapshot = readSnapshot();
const before = new Map(snapshot.documents.map((d) => [d.slug, d]));
const refs = referencedFiles();
const liveFiles = new Set(current.map((d) => d.file));
const users = (file) => (refs.get(file) ?? []).join(', ');

const updated = [];
const added = [];
for (const d of current) {
  const old = before.get(d.slug);
  if (!old) added.push(d);
  else if (old.file !== d.file || old.lastUpdated !== d.lastUpdated) updated.push({ old, d });
}
const removed = snapshot.documents.filter((d) => !current.some((c) => c.slug === d.slug));
const stale = [...refs.keys()].filter((f) => !liveFiles.has(f));

console.log(`Official downloads tracked: ${current.length} (${current.filter((d) => d.category === 'core').length} core, ${current.filter((d) => d.category === 'spearhead').length} Spearhead)`);
console.log(`Last review: ${snapshot.reviewed ?? 'never'}\n`);

if (updated.length) {
  console.log(`UPDATED since the last review (${updated.length}): re-read these and update the data`);
  for (const { old, d } of updated) {
    console.log(`  • ${d.title}: ${old.lastUpdated} → ${d.lastUpdated}${old.file !== d.file ? ' (new file)' : ''}`);
    if (users(old.file)) console.log(`      used by: ${users(old.file)}`);
    console.log(`      https://assets.warhammer-community.com/${d.file}`);
  }
  console.log();
}
if (added.length) {
  console.log(`NEW since the last review (${added.length}):`);
  for (const d of added) console.log(`  • ${d.title} (${d.lastUpdated})${refs.has(d.file) ? '' : ' — not in the app yet'}\n      https://assets.warhammer-community.com/${d.file}`);
  console.log();
}
if (removed.length) {
  console.log(`REMOVED from the downloads page (${removed.length}):`);
  for (const d of removed) console.log(`  • ${d.title} (was ${d.lastUpdated})`);
  console.log();
}
if (stale.length) {
  console.log(`Data points to files no longer on the downloads page (${stale.length}):`);
  for (const f of stale) console.log(`  • ${f}${users(f) ? `  (${users(f)})` : ''}`);
  console.log();
}

const needsReview = updated.length + added.length + removed.length + stale.length > 0;
if (!needsReview) console.log('Everything matches the last review. ✔');

if (process.argv.includes('--write')) {
  const reviewed = new Date().toISOString().slice(0, 10);
  fs.writeFileSync(SNAPSHOT, JSON.stringify({ reviewed, documents: current }, null, 2) + '\n');
  console.log(`\nRecorded ${current.length} documents as reviewed on ${reviewed} in src/data/sources.json.`);
} else if (needsReview) {
  process.exitCode = 1;
}
