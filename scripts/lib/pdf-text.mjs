// Reads the PDF's own text layer with the font of every run, so that the pages
// can show bold exactly where the report prints bold.
//
// pdftotext gives the characters but not the fonts, so this module walks the
// content streams itself: it decodes each shown string through the font's
// ToUnicode CMap and records which font drew it.  Nothing here reads a picture
// or guesses at styling; a run is bold only if the PDF says the font is bold.
//
// Pure and local: one file in, no network, no external process.
import fs from 'node:fs';
import zlib from 'node:zlib';

/** Every indirect object's byte offset, found by scanning for "N 0 obj". */
function indexObjects(latin) {
  const offsets = new Map();
  for (const m of latin.matchAll(/(?:^|[^0-9])(\d+)\s+0\s+obj\b/g)) {
    offsets.set(Number(m[1]), m.index + m[0].indexOf(m[1]));
  }
  return offsets;
}

export function openPdf(file) {
  const buf = fs.readFileSync(file);
  const latin = buf.toString('latin1');
  const offsets = indexObjects(latin);

  /** The source text of one object, without the "endobj". */
  const body = (num) => {
    const at = offsets.get(num);
    if (at === undefined) return '';
    return latin.slice(at, latin.indexOf('endobj', at));
  };

  /** One object's stream, decompressed when it is Flate. */
  const stream = (num) => {
    const at = offsets.get(num);
    if (at === undefined) return '';
    const sAt = latin.indexOf('stream', at);
    const endObj = latin.indexOf('endobj', at);
    if (sAt < 0 || (endObj >= 0 && endObj < sAt)) return '';
    let start = sAt + 'stream'.length;
    if (latin[start] === '\r') start += 1;
    if (latin[start] === '\n') start += 1;
    const end = latin.indexOf('endstream', start);
    const dict = latin.slice(at, sAt);
    const raw = buf.subarray(start, end);
    if (!/FlateDecode/.test(dict)) return raw.toString('latin1');
    try {
      return zlib.inflateSync(raw).toString('latin1');
    } catch {
      return '';
    }
  };

  // The page objects, in the order the file lists them, which for this report
  // is also the order they are printed in; the page count is checked against
  // the pdftotext output by the caller.
  const pages = [];
  for (const num of [...offsets.keys()].sort((a, b) => a - b)) {
    const b = body(num);
    if (/\/Type\s*\/Page(?![a-zA-Z])/.test(b)) pages.push(num);
  }

  return { buf, latin, offsets, body, stream, pages };
}

// ---- ToUnicode -------------------------------------------------------------

const hexes = (chunk) => [...chunk.matchAll(/<([0-9A-Fa-f\s]*)>/g)].map((m) => m[1].replace(/\s+/g, ''));

/** UTF-16BE hex to a string. */
function fromHex(hex) {
  let out = '';
  for (let i = 0; i + 3 < hex.length + 1; i += 4) {
    const unit = Number.parseInt(hex.slice(i, i + 4), 16);
    if (Number.isNaN(unit)) break;
    out += String.fromCharCode(unit);
  }
  return out;
}

/**
 * Parses a ToUnicode CMap into a code-to-string map.  Handles both of the forms
 * this PDF uses: single `bfchar` pairs and `bfrange` runs, with either a
 * starting value or an explicit list of destinations.
 */
function parseToUnicode(text) {
  const map = new Map();
  for (const block of text.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)) {
    const items = hexes(block[1]);
    for (let i = 0; i + 1 < items.length; i += 2) {
      map.set(Number.parseInt(items[i], 16), fromHex(items[i + 1]));
    }
  }
  for (const block of text.matchAll(/beginbfrange([\s\S]*?)endbfrange/g)) {
    // Each entry is "<lo> <hi> <dst>" or "<lo> <hi> [<d> <d> ...]".
    const entry = /<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*(?:<([0-9A-Fa-f]+)>|\[([\s\S]*?)\])/g;
    for (const m of block[1].matchAll(entry)) {
      const lo = Number.parseInt(m[1], 16);
      const hi = Number.parseInt(m[2], 16);
      if (m[3] !== undefined) {
        const base = m[3];
        const tail = Number.parseInt(base.slice(-4), 16);
        const head = base.slice(0, -4);
        for (let c = lo; c <= hi; c++) {
          map.set(c, fromHex(head + (tail + (c - lo)).toString(16).padStart(4, '0')));
        }
      } else {
        const list = hexes(m[4]);
        list.forEach((dst, i) => map.set(lo + i, fromHex(dst)));
      }
    }
  }
  return map;
}

// ---- fonts -----------------------------------------------------------------

/** The fonts named in one page's resources, by resource name. */
function pageFonts(pdf, pageBody, cache) {
  const resRef = pageBody.match(/\/Resources\s+(\d+)\s+0\s+R/);
  const res = resRef ? pdf.body(Number(resRef[1])) : pageBody;
  const dict = res.match(/\/Font\s*<<([\s\S]*?)>>/);
  const fonts = new Map();
  if (!dict) return fonts;
  for (const m of dict[1].matchAll(/\/([A-Za-z0-9]+)\s+(\d+)\s+0\s+R/g)) {
    const num = Number(m[2]);
    if (!cache.has(num)) {
      const fb = pdf.body(num);
      const base = fb.match(/\/BaseFont\s*\/([A-Za-z0-9+,#-]+)/);
      const type0 = /\/Subtype\s*\/Type0/.test(fb);
      const tu = fb.match(/\/ToUnicode\s+(\d+)\s+0\s+R/);
      cache.set(num, {
        base: base ? base[1].replace(/^[A-Z]{6}\+/, '') : `obj ${num}`,
        bytes: type0 ? 2 : 1,
        cmap: tu ? parseToUnicode(pdf.stream(Number(tu[1]))) : new Map(),
      });
    }
    fonts.set(m[1], cache.get(num));
  }
  return fonts;
}

// ---- the content stream ----------------------------------------------------

const DELIM = new Set(['(', ')', '<', '>', '[', ']', '{', '}', '/', '%']);
const SPACE = new Set([' ', '\t', '\r', '\n', '\f', '\0']);

/**
 * Splits a content stream into tokens.  Strings come back as `{ str }` with
 * their bytes already unescaped; everything else is the raw token text.
 */
function tokenize(text) {
  const out = [];
  let i = 0;
  while (i < text.length) {
    const c = text[i];
    if (SPACE.has(c)) {
      i += 1;
      continue;
    }
    if (c === '%') {
      while (i < text.length && text[i] !== '\n' && text[i] !== '\r') i += 1;
      continue;
    }
    if (c === '(') {
      let depth = 1;
      let s = '';
      i += 1;
      while (i < text.length && depth > 0) {
        const ch = text[i];
        if (ch === '\\') {
          const next = text[i + 1];
          const simple = { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f' };
          if (next >= '0' && next <= '7') {
            let oct = '';
            i += 1;
            while (oct.length < 3 && text[i] >= '0' && text[i] <= '7') {
              oct += text[i];
              i += 1;
            }
            s += String.fromCharCode(Number.parseInt(oct, 8));
            continue;
          }
          s += simple[next] ?? next;
          i += 2;
          continue;
        }
        if (ch === '(') depth += 1;
        if (ch === ')') {
          depth -= 1;
          if (depth === 0) {
            i += 1;
            break;
          }
        }
        s += ch;
        i += 1;
      }
      out.push({ str: s });
      continue;
    }
    if (c === '<' && text[i + 1] !== '<') {
      const end = text.indexOf('>', i);
      const hex = text.slice(i + 1, end).replace(/[^0-9A-Fa-f]/g, '');
      let s = '';
      const padded = hex.length % 2 ? `${hex}0` : hex;
      for (let k = 0; k < padded.length; k += 2) {
        s += String.fromCharCode(Number.parseInt(padded.slice(k, k + 2), 16));
      }
      out.push({ str: s });
      i = end + 1;
      continue;
    }
    if (c === '<' || c === '>') {
      out.push(text.slice(i, i + 2));
      i += 2;
      continue;
    }
    if (DELIM.has(c)) {
      if (c === '/') {
        let j = i + 1;
        while (j < text.length && !SPACE.has(text[j]) && !DELIM.has(text[j])) j += 1;
        out.push(text.slice(i, j));
        i = j;
        continue;
      }
      out.push(c);
      i += 1;
      continue;
    }
    let j = i;
    while (j < text.length && !SPACE.has(text[j]) && !DELIM.has(text[j])) j += 1;
    out.push(text.slice(i, j));
    i = j;
  }
  return out;
}

/** Decodes one shown string through the current font. */
function decode(font, bytes) {
  if (!font) return '';
  let out = '';
  const step = font.bytes;
  for (let i = 0; i + step - 1 < bytes.length; i += step) {
    let code = 0;
    for (let k = 0; k < step; k++) code = (code << 8) | bytes.charCodeAt(i + k);
    const mapped = font.cmap.get(code);
    // A code the CMap does not cover is left out rather than guessed at.
    if (mapped !== undefined) out += mapped;
  }
  return out;
}

/**
 * The text runs of one page, in the order the content stream draws them.
 * Each run is `{ font, bold, text }`.  A run ends at a font change or at a
 * text-positioning operator, which is where a new line begins.
 */
export function pageRuns(pdf, pageIndex, cache = new Map()) {
  const num = pdf.pages[pageIndex];
  if (num === undefined) return [];
  const pb = pdf.body(num);
  const fonts = pageFonts(pdf, pb, cache);

  let text = '';
  for (const c of pb.matchAll(/\/Contents\s+(?:(\d+)\s+0\s+R|\[([^\]]*)\])/g)) {
    if (c[1]) text += `${pdf.stream(Number(c[1]))}\n`;
    else for (const r of c[2].matchAll(/(\d+)\s+0\s+R/g)) text += `${pdf.stream(Number(r[1]))}\n`;
  }

  const tokens = tokenize(text);
  const runs = [];
  let font = null;
  let name = '';
  let line = 0;
  const show = (s) => {
    if (s === '') return;
    const last = runs[runs.length - 1];
    if (last && last.font === name && last.line === line) last.text += s;
    else runs.push({ font: name, base: font?.base ?? '?', bold: /Bold/i.test(font?.base ?? ''), line, text: s });
  };

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (typeof t !== 'string') continue;
    if (t === 'Tf') {
      // "/TT6 12 Tf": the name is two tokens back.
      const ref = tokens[i - 2];
      if (typeof ref === 'string' && ref.startsWith('/')) {
        name = ref.slice(1);
        font = fonts.get(name) ?? null;
      }
      continue;
    }
    if (t === 'Td' || t === 'TD' || t === 'Tm' || t === 'T*' || t === 'BT' || t === 'ET') {
      line += 1;
      continue;
    }
    if (t === 'Tj' || t === "'" || t === '"') {
      const s = tokens[i - 1];
      if (s && typeof s === 'object') show(decode(font, s.str));
      continue;
    }
    if (t === 'TJ') {
      // The array is the tokens between the matching "[" and "]".
      let depth = 0;
      let k = i - 1;
      for (; k >= 0; k--) {
        if (tokens[k] === ']') depth += 1;
        else if (tokens[k] === '[') {
          depth -= 1;
          if (depth === 0) break;
        }
      }
      let s = '';
      for (let j = k + 1; j < i - 1; j++) {
        const item = tokens[j];
        if (item && typeof item === 'object') s += decode(font, item.str);
      }
      show(s);
    }
  }
  return runs;
}
