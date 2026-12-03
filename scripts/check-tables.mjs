import { TABLES } from './tables.mjs';
import { ANNEXURES } from './annexures.mjs';
import { ANNEXURE_E, ANNEXURE_F } from './annexures-ef.mjs';
import { buildTable } from './lib/build-table.mjs';

const all = [...TABLES, ...ANNEXURES, ...ANNEXURE_E, ...ANNEXURE_F];
let ok = 0;
const bad = [];
for (const entry of all) {
  const { table, error } = buildTable(entry);
  if (error) {
    bad.push(`${entry.id} (p.${entry.page}): ${error}`);
    continue;
  }
  ok++;
  if (process.argv[2] === '-v' || process.argv[2] === entry.id) {
    console.log(`--- ${entry.id} | ${table.rows.length} rows x ${table.width} cols`);
    for (const r of table.rows.slice(0, process.argv[2] === '-v' ? 2 : 99)) {
      console.log(
        (r.groupHeading ? 'G ' : '  ') + JSON.stringify(r.cells.map((c) => c.v))
      );
    }
  }
}
console.log(`\n${ok}/${all.length} tables built`);
if (bad.length) console.log('FAILED:\n' + bad.map((b) => '  ' + b).join('\n'));
