// Extracts the raster images embedded in the PDF, locally, with Node only.
//
// The report's two figures are pictures rather than text, so there is nothing
// in the text layer to rebuild them from. This reads the PDF's own image
// XObjects straight out of the file and writes them to public/figures/, which
// lets the site show each figure exactly as the report draws it. No pixel is
// redrawn and no value is read off a chart.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const PDF = path.join(
  process.cwd(),
  'public',
  'report',
  'REPORT OF THE SEVENTH PAY COMMISSION.pdf',
);
const OUT = path.join(process.cwd(), 'public', 'figures');
fs.mkdirSync(OUT, { recursive: true });

// Which image object in the PDF is which figure. The size is declared too, so
// that if the PDF is ever replaced the script stops rather than writing the
// wrong picture under a figure's name.
const FIGURE_IMAGES = [
  { id: 'figure-1', obj: 69, width: 1386, height: 538 },
  { id: 'figure-2', obj: 93, width: 1340, height: 539 },
];

const buf = fs.readFileSync(PDF);
const latin = buf.toString('latin1');

// The keys of an image dictionary that matter here.
const WIDTH = /\/Width\s+(\d+)/;
const HEIGHT = /\/Height\s+(\d+)/;
const BPC = /\/BitsPerComponent\s+(\d+)/;
const LENGTH = /\/Length\s+(\d+)/;
const CS_NAME = /\/ColorSpace\s*\/(\w+)/;
const CS_REF = /\/ColorSpace\s+(\d+)\s+\d+\s+R/;
const SMASK_REF = /\/SMask\s+(\d+)\s+\d+\s+R/;
const DEVICE = /\/(DeviceRGB|DeviceGray|DeviceCMYK)/;
const PALETTE_HEX = /\/Indexed\s*\/(\w+)\s+(\d+)\s*<([0-9A-Fa-f\s]+)>/;

/** One colour of a palette, whatever base space the palette is given in. */
function paletteColour(palette, base, index) {
  if (base === 'DeviceCMYK') {
    const at = index * 4;
    return cmykToRgb(palette[at], palette[at + 1], palette[at + 2], palette[at + 3]);
  }
  if (base === 'DeviceGray') {
    const v = palette[index] ?? 0;
    return [v, v, v];
  }
  const at = index * 3;
  return [palette[at] ?? 0, palette[at + 1] ?? 0, palette[at + 2] ?? 0];
}

function cmykToRgb(c, m, y, k) {
  const C = (c ?? 0) / 255;
  const M = (m ?? 0) / 255;
  const Y = (y ?? 0) / 255;
  const K = (k ?? 0) / 255;
  return [
    Math.round(255 * (1 - Math.min(1, C + K))),
    Math.round(255 * (1 - Math.min(1, M + K))),
    Math.round(255 * (1 - Math.min(1, Y + K))),
  ];
}

function intOf(dict, re) {
  const m = dict.match(re);
  return m ? Number(m[1]) : null;
}

/** The body of object `n`, for resolving an indirect colour space. */
function objectBody(n) {
  const re = new RegExp('(?:^|[^0-9])' + n + '\\s+0\\s+obj');
  const m = latin.match(re);
  if (!m) return null;
  const from = m.index + m[0].length;
  const to = latin.indexOf('endobj', from);
  return latin.slice(from, to < 0 ? from + 8000 : to);
}

const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

function crc32(data) {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** PNG encoder: 8-bit grey, RGB, RGBA and indexed images. */
function png(width, height, colorType, bitDepth, body, palette) {
  const chunks = [Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])];
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const payload = Buffer.concat([Buffer.from(type, 'latin1'), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(payload));
    chunks.push(len, payload, crc);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = bitDepth;
  ihdr[9] = colorType;
  chunk('IHDR', ihdr);
  if (palette) chunk('PLTE', palette);
  chunk('IDAT', zlib.deflateSync(body, { level: 9 }));
  chunk('IEND', Buffer.alloc(0));
  return Buffer.concat(chunks);
}

/** Adds the PNG per-row filter byte (0 = none) to packed sample rows. */
function addFilterBytes(data, bytesPerRow, height) {
  const out = Buffer.alloc((bytesPerRow + 1) * height);
  for (let y = 0; y < height; y++) {
    out[y * (bytesPerRow + 1)] = 0;
    data.copy(out, y * (bytesPerRow + 1) + 1, y * bytesPerRow, (y + 1) * bytesPerRow);
  }
  return out;
}

/** Every image XObject in the file, with its decoded samples. */
function readImages() {
  const images = new Map();
  const objRe = /(\d+)\s+(\d+)\s+obj\b/g;
  let match;
  while ((match = objRe.exec(latin)) !== null) {
    const num = Number(match[1]);
    const start = match.index;
    const streamAt = latin.indexOf('stream', objRe.lastIndex);
    const endObj = latin.indexOf('endobj', objRe.lastIndex);
    if (streamAt < 0 || (endObj >= 0 && endObj < streamAt)) continue;
    const dict = latin.slice(start, streamAt);
    if (!/\/Subtype\s*\/Image/.test(dict)) continue;

    let dataStart = streamAt + 'stream'.length;
    if (latin[dataStart] === '\r') dataStart++;
    if (latin[dataStart] === '\n') dataStart++;
    const declared = intOf(dict, LENGTH);
    let dataEnd =
      declared && declared > 0 && latin.startsWith('endstream', dataStart + declared + 1)
        ? dataStart + declared
        : latin.indexOf('endstream', dataStart);
    if (declared && declared > 0) {
      const guess = dataStart + declared;
      if (latin.slice(guess, guess + 20).includes('endstream')) dataEnd = guess;
    }
    const data = buf.subarray(dataStart, dataEnd);

    const width = intOf(dict, WIDTH) ?? 0;
    const height = intOf(dict, HEIGHT) ?? 0;
    const bpc = intOf(dict, BPC) ?? 8;
    const filter = (dict.match(/\/Filter\s*(?:\[\s*)?\/(\w+)/) ?? [])[1] ?? null;

    let cs = (dict.match(CS_NAME) ?? [])[1] ?? null;
    let csBody = dict;
    const csRef = dict.match(CS_REF);
    if ((!cs || cs === 'Indexed') && csRef) {
      csBody = objectBody(Number(csRef[1])) ?? dict;
      cs = (csBody.match(DEVICE) ?? [])[1] ?? cs;
    }
    const indexed = /\/Indexed/.test(dict) || /\/Indexed/.test(csBody);
    const smask = dict.match(SMASK_REF) ? Number(dict.match(SMASK_REF)[1]) : null;

    images.set(num, { num, width, height, bpc, filter, cs, indexed, csBody, data, smask });
  }
  return images;
}

const images = readImages();

function samples(image) {
  if (image.filter !== 'FlateDecode') return null;
  try {
    return zlib.inflateSync(image.data);
  } catch {
    return null;
  }
}

/** The palette of an indexed image, with the colour space it is given in. */
function paletteOf(image) {
  const m = image.csBody.match(PALETTE_HEX);
  if (!m) return null;
  return { base: m[1], bytes: Buffer.from(m[3].replace(/\s+/g, ''), 'hex') };
}

/** Writes one image, folding in its soft mask when it has one. */
function write(image, name) {
  if (image.filter === 'DCTDecode') {
    const file = path.join(OUT, `${name}.jpg`);
    fs.writeFileSync(file, image.data);
    return file;
  }
  const raw = samples(image);
  if (!raw) return null;

  const mask = image.smask ? images.get(image.smask) : null;
  const maskRaw = mask ? samples(mask) : null;
  const w = image.width;
  const h = image.height;

  let rgb = null;
  if (image.indexed) {
    const palette = paletteOf(image);
    if (!palette) return null;
    // Resolve each index once, since a palette has at most 256 entries.
    const lookup = [];
    for (let i = 0; i < 256; i++) lookup.push(paletteColour(palette.bytes, palette.base, i));
    rgb = Buffer.alloc(w * h * 3);
    for (let i = 0; i < w * h; i++) {
      const colour = lookup[raw[i]];
      rgb[i * 3] = colour[0];
      rgb[i * 3 + 1] = colour[1];
      rgb[i * 3 + 2] = colour[2];
    }
  } else if (image.cs === 'DeviceRGB') {
    rgb = raw.subarray(0, w * h * 3);
  } else if (image.cs === 'DeviceGray') {
    rgb = Buffer.alloc(w * h * 3);
    for (let i = 0; i < w * h; i++) {
      rgb[i * 3] = raw[i];
      rgb[i * 3 + 1] = raw[i];
      rgb[i * 3 + 2] = raw[i];
    }
  } else if (image.cs === 'DeviceCMYK') {
    rgb = Buffer.alloc(w * h * 3);
    for (let i = 0; i < w * h; i++) {
      const colour = cmykToRgb(raw[i * 4], raw[i * 4 + 1], raw[i * 4 + 2], raw[i * 4 + 3]);
      rgb[i * 3] = colour[0];
      rgb[i * 3 + 1] = colour[1];
      rgb[i * 3 + 2] = colour[2];
    }
  } else {
    return null;
  }

  // A soft mask is transparency. Composite it onto white, because these
  // figures are printed on a white page.
  if (maskRaw && maskRaw.length >= w * h) {
    const flat = Buffer.from(rgb);
    for (let i = 0; i < w * h; i++) {
      const a = maskRaw[i] / 255;
      for (let c = 0; c < 3; c++) {
        flat[i * 3 + c] = Math.round(flat[i * 3 + c] * a + 255 * (1 - a));
      }
    }
    rgb = flat;
  }

  const file = path.join(OUT, `${name}.png`);
  fs.writeFileSync(file, png(w, h, 2, 8, addFilterBytes(rgb, w * 3, h), null));
  return file;
}

const manifest = [];
for (const figure of FIGURE_IMAGES) {
  const image = images.get(figure.obj);
  if (!image) throw new Error(`${figure.id}: image object ${figure.obj} is not in the PDF`);
  if (image.width !== figure.width || image.height !== figure.height) {
    throw new Error(
      `${figure.id}: object ${figure.obj} is ${image.width}x${image.height}, expected ` +
        `${figure.width}x${figure.height}. The PDF is not the one this mapping was made for.`,
    );
  }
  const file = write(image, figure.id);
  if (!file) throw new Error(`${figure.id}: could not decode object ${figure.obj}`);
  manifest.push({
    id: figure.id,
    src: `/figures/${path.basename(file)}`,
    width: image.width,
    height: image.height,
    pdfObject: figure.obj,
  });
  console.log(
    `${figure.id}  <- PDF image object ${figure.obj}  ${image.width}x${image.height}  ` +
      `${image.indexed ? 'Indexed/' : ''}${image.cs}  -> ${path.relative(process.cwd(), file)}`,
  );
}

fs.writeFileSync(
  path.join(process.cwd(), 'content', 'figure-images.json'),
  `${JSON.stringify(manifest, null, 2)}\n`,
);
console.log(`${images.size} image objects in the PDF; ${manifest.length} written as figures`);
