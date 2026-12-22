/* Generates the frozen v3 -> v4 step-id map.

   v3 ids were positional (`topics-2`). v4 ids are derived from an item's text. To move
   someone's saved ticks across we need to know what was at each position *at the moment
   v3 ended* — so this is generated once, from the data.json of that moment, and then
   frozen. It is deliberately NOT regenerated on later builds: if a chapter is reordered
   next year, a user who has not opened the app since will still migrate correctly,
   because this table remembers the old world rather than describing the new one.
   
   Run once:  node tools/gen-migration.mjs
   Overwrite: node tools/gen-migration.mjs --force   (you almost certainly should not)
*/
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { keysByField } from '../src/core/progress.js';

const OUT = 'src/core/migrations/v3-to-v4.js';
if (existsSync(OUT) && !process.argv.includes('--force')) {
  console.error(`${OUT} already exists and is frozen. Pass --force only if you are certain.`);
  process.exit(1);
}

const data = JSON.parse(readFileSync('data.json', 'utf8'));
const entries = [...(data.modules || []), ...(data.projects || [])];
const FIELDS = ['topics', 'reading', 'coding', 'written', 'milestones', 'resources'];

const table = {};
let count = 0;
for (const e of entries) {
  const K = keysByField(e);
  const row = {};
  for (const f of FIELDS) if (K[f].length) { row[f] = K[f]; count += K[f].length; }
  if (Object.keys(row).length) table[e.id] = row;
}

const body = Object.entries(table).map(([id, row]) =>
  `  ${/^[a-z][a-z0-9]*$/i.test(id) ? id : JSON.stringify(id)}: {\n` +
  Object.entries(row).map(([f, ks]) =>
    `    ${f}: [${ks.map(k => `'${k}'`).join(', ')}]`).join(',\n') + '\n  }'
).join(',\n');

writeFileSync(OUT, `/* GENERATED ONCE, THEN FROZEN — do not regenerate. See tools/gen-migration.mjs.

   Maps each entry's v3 positional step ids to their v4 content-derived ids, by
   position: V3_TO_V4.m1.topics[2] is the v4 id of what used to be 'topics-2'.
   Generated ${new Date().toISOString().slice(0, 10)} from data.json as it stood at the
   end of schema v3: ${entries.length} entries, ${count} steps.

   This describes the past on purpose. Editing it to match a newer data.json would
   corrupt the saved progress of anyone who has not yet migrated. */

export const V3_TO_V4 = {\n${body}\n};\n`);
console.log(`wrote ${OUT}: ${Object.keys(table).length} entries, ${count} steps`);
