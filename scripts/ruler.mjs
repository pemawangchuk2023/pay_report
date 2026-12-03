import { ruler } from './lib/extract.mjs';
const [mode, pg, from, to] = process.argv.slice(2);
console.log(ruler(mode, Number(pg), from !== undefined ? Number(from) : undefined, to !== undefined ? Number(to) : undefined));
