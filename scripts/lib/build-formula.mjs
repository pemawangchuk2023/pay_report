import { lines } from './extract.mjs';
import { squash } from './source.mjs';

/** Builds one definition box from its line ranges in the -layout text. */
export function buildFormula(spec) {
  const page = spec.page;
  const title = spec.titleLine !== undefined
    ? squash(lines('layout', page, spec.titleLine)[0] ?? '')
    : null;

  const rows = spec.rows.map(([from, to]) => {
    const raw = lines('layout', page, from, to);
    const anchorIdx = raw.findIndex((l) => l.includes('='));
    if (anchorIdx === -1) throw new Error(`no "=" in formula row p.${page}:${from}`);
    const anchor = raw[anchorIdx];
    const eq = anchor.indexOf('=');
    const labelParts = [anchor.slice(0, eq)];
    const valueParts = [anchor.slice(eq + 1)];
    raw.forEach((l, i) => {
      if (i === anchorIdx || l.trim() === '') return;
      const indent = l.length - l.replace(/^\s+/, '').length;
      (indent < eq ? labelParts : valueParts).push(l);
    });
    return { label: squash(labelParts.join(' ')), value: squash(valueParts.join(' ')) };
  });

  return { kind: 'formula', id: spec.id, page, title, rows };
}
