// Turns the file a student attached into something the grading model can
// read. Server code only (it uses node:zlib), and pure otherwise: it gets the
// bytes, it returns what goes into the request, so the tests run it as is.
//
//   PDF              -> sent as a document block (the model reads text and pages)
//   PNG, JPEG, WEBP  -> sent as an image block
//   Word, PowerPoint, Excel (.docx .pptx .xlsx) -> text pulled out here
//   TXT, CSV         -> the text itself
//   anything else    -> 'unreadable', with the reason, so the prompt and the
//                       trainer both know the file was not read
//
// Limits keep one submission from costing a fortune or failing the call.
import { inflateRawSync } from 'node:zlib';
import { pdfText } from './pdf-text.ts';

export type AttachmentKind = 'document' | 'image' | 'text' | 'unreadable';

export type AttachmentBlock = { type: 'document' | 'image'; mediaType: string; data: string };

/** What the pipeline gets for one attached file. */
export type PreparedAttachment = {
  name: string;
  mimeType: string;
  sizeBytes: number;
  kind: AttachmentKind;
  /** Base64 block for a PDF or an image; null otherwise. */
  block: AttachmentBlock | null;
  /** Text pulled out of an Office or text file, or a PDF's text layer (only to check quotes); null otherwise. */
  text: string | null;
  pages: number | null;
  truncated: boolean;
  /** Why the file was not read, in a few words the trainer can see. */
  note: string | null;
};

/** What is logged and shown about the file: no bytes, no extracted text. */
export type AttachmentInfo = {
  name: string;
  mimeType: string;
  sizeBytes: number;
  kind: AttachmentKind;
  pages: number | null;
  textChars: number | null;
  truncated: boolean;
  note: string | null;
};

export type AttachmentLimits = {
  maxPdfPages: number;
  maxPdfBytes: number;
  maxImageBytes: number;
  maxImageSide: number;
  maxTextChars: number;
  maxUnzippedBytes: number;
};

// The Claude API takes images up to about 10 MB once base64-encoded (so about
// 7.5 MB raw) and 8000 px a side, and PDFs far bigger than this app accepts.
// Pages cost tokens (roughly 1,500-3,000 text tokens plus an image each), so
// the page cap is the one that matters for cost; set ZT_MAX_PDF_PAGES to move it.
export const DEFAULT_LIMITS: AttachmentLimits = {
  maxPdfPages: 40,
  maxPdfBytes: 20 * 1024 * 1024,
  maxImageBytes: 7 * 1024 * 1024,
  maxImageSide: 8000,
  maxTextChars: 60_000,
  maxUnzippedBytes: 40 * 1024 * 1024,
};

export function limitsFromEnv(env: Record<string, string | undefined> = {}): AttachmentLimits {
  const pages = Number(env.ZT_MAX_PDF_PAGES);
  return { ...DEFAULT_LIMITS, ...(Number.isInteger(pages) && pages > 0 ? { maxPdfPages: pages } : {}) };
}

// ---------------------------------------------------------------- detect

const MIME_DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const MIME_PPTX = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
const MIME_XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

function starts(b: Uint8Array, sig: number[], at = 0): boolean {
  return sig.every((v, i) => b[at + i] === v);
}

/** The type the bytes really are; the stored MIME type is only a hint. */
function sniff(b: Uint8Array): 'pdf' | 'png' | 'jpeg' | 'webp' | 'gif' | 'zip' | 'ole' | 'other' {
  if (starts(b, [0x25, 0x50, 0x44, 0x46])) return 'pdf';
  if (starts(b, [0x89, 0x50, 0x4e, 0x47])) return 'png';
  if (starts(b, [0xff, 0xd8, 0xff])) return 'jpeg';
  if (starts(b, [0x52, 0x49, 0x46, 0x46]) && starts(b, [0x57, 0x45, 0x42, 0x50], 8)) return 'webp';
  if (starts(b, [0x47, 0x49, 0x46, 0x38])) return 'gif';
  if (starts(b, [0x50, 0x4b, 0x03, 0x04])) return 'zip';
  if (starts(b, [0xd0, 0xcf, 0x11, 0xe0])) return 'ole';
  return 'other';
}

function extension(name: string): string {
  const dot = name.lastIndexOf('.');
  return dot < 0 ? '' : name.slice(dot + 1).toLowerCase();
}

// ------------------------------------------------------------------- main

export function prepareAttachment(
  file: { name: string; mimeType: string; bytes: Uint8Array },
  limits: AttachmentLimits = DEFAULT_LIMITS,
): PreparedAttachment {
  const { name, mimeType, bytes } = file;
  const base = { name, mimeType, sizeBytes: bytes.length, block: null, text: null, pages: null, truncated: false, note: null };
  const unreadable = (note: string): PreparedAttachment => ({ ...base, kind: 'unreadable', note });
  if (bytes.length === 0) return unreadable('الملف فاضي');

  const type = sniff(bytes);
  try {
    if (type === 'pdf') return pdf(base, bytes, limits, unreadable);
    if (type === 'png' || type === 'jpeg' || type === 'webp' || type === 'gif') return image(base, bytes, type, limits, unreadable);
    if (type === 'zip') return office(base, bytes, mimeType, limits, unreadable);
    if (type === 'ole') return unreadable('ملف Excel قديم (.xls) مبيتقريش؛ اطلب نسخة .xlsx أو PDF');
    if (mimeType === 'text/plain' || mimeType === 'text/csv' || ['txt', 'csv', 'md'].includes(extension(name))) {
      if (bytes.subarray(0, 4096).includes(0)) return unreadable('الملف مش نص');
      const { text, truncated } = cap(new TextDecoder('utf-8').decode(bytes).replace(/^﻿/, ''), limits.maxTextChars);
      return { ...base, kind: 'text', text, truncated };
    }
    return unreadable('نوع الملف مبيتقريش');
  } catch {
    return unreadable('الملف بايظ أو مبيتفتحش');
  }
}

type Base = Omit<PreparedAttachment, 'kind'>;
type Unreadable = (note: string) => PreparedAttachment;

function cap(text: string, max: number): { text: string; truncated: boolean } {
  const clean = text.replace(/\r\n?/g, '\n').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  return clean.length > max ? { text: clean.slice(0, max), truncated: true } : { text: clean, truncated: false };
}

function base64(bytes: Uint8Array): string {
  return Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString('base64');
}

// -------------------------------------------------------------------- PDF

/**
 * Page count without a PDF library: the largest /Count of a /Pages node, or
 * failing that the number of /Type /Page objects. Null when neither shows
 * (pages packed into compressed object streams); the file is sent anyway,
 * since the upload cap keeps it small.
 */
export function pdfPageCount(bytes: Uint8Array): number | null {
  const src = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString('latin1');
  let best = 0;
  for (const m of src.matchAll(/\/Type\s*\/Pages\b[^>]*?\/Count\s+(\d+)|\/Count\s+(\d+)[^>]*?\/Type\s*\/Pages\b/g)) {
    best = Math.max(best, Number(m[1] ?? m[2]));
  }
  if (best > 0) return best;
  const pages = src.match(/\/Type\s*\/Page(?![a-zA-Z])/g)?.length ?? 0;
  return pages > 0 ? pages : null;
}

function pdf(base: Base, bytes: Uint8Array, limits: AttachmentLimits, unreadable: Unreadable): PreparedAttachment {
  if (bytes.length > limits.maxPdfBytes) return unreadable('ملف الـPDF أكبر من المسموح');
  const head = Buffer.from(bytes.buffer, bytes.byteOffset, Math.min(bytes.byteLength, 2_000_000)).toString('latin1');
  const tail = Buffer.from(bytes.buffer, bytes.byteOffset + Math.max(0, bytes.byteLength - 4096), Math.min(bytes.byteLength, 4096)).toString('latin1');
  if (/\/Encrypt\b/.test(head) || /\/Encrypt\b/.test(tail)) return unreadable('ملف الـPDF محمي بباسورد');
  const pages = pdfPageCount(bytes);
  if (pages !== null && pages > limits.maxPdfPages) {
    return { ...unreadable(`الـPDF فيه ${pages} صفحة، والحد ${limits.maxPdfPages}`), pages };
  }
  // The text layer is kept only to check quotes; the model reads the PDF itself.
  const text = pdfText(bytes, { maxPages: limits.maxPdfPages });
  return { ...base, kind: 'document', pages, text, block: { type: 'document', mediaType: 'application/pdf', data: base64(bytes) } };
}

// ----------------------------------------------------------------- images

/** Width and height from the file header, or null when it can't be read. */
export function imageSize(bytes: Uint8Array, type: string): { width: number; height: number } | null {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (type === 'png' && bytes.length >= 24) return { width: dv.getUint32(16), height: dv.getUint32(20) };
  if (type === 'gif' && bytes.length >= 10) return { width: dv.getUint16(6, true), height: dv.getUint16(8, true) };
  if (type === 'webp' && bytes.length >= 30) {
    const chunk = String.fromCharCode(...bytes.subarray(12, 16));
    if (chunk === 'VP8X') return { width: 1 + (bytes[24] | (bytes[25] << 8) | (bytes[26] << 16)), height: 1 + (bytes[27] | (bytes[28] << 8) | (bytes[29] << 16)) };
    if (chunk === 'VP8 ') return { width: dv.getUint16(26, true) & 0x3fff, height: dv.getUint16(28, true) & 0x3fff };
    if (chunk === 'VP8L') {
      const b = dv.getUint32(21, true);
      return { width: (b & 0x3fff) + 1, height: ((b >> 14) & 0x3fff) + 1 };
    }
    return null;
  }
  if (type === 'jpeg') {
    let i = 2;
    while (i + 9 < bytes.length) {
      if (bytes[i] !== 0xff) { i += 1; continue; }
      const marker = bytes[i + 1];
      if (marker === 0xff) { i += 1; continue; }
      if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) { i += 2; continue; }
      const len = dv.getUint16(i + 2);
      const sof = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
      if (sof) return { height: dv.getUint16(i + 5), width: dv.getUint16(i + 7) };
      i += 2 + len;
    }
    return null;
  }
  return null;
}

function image(base: Base, bytes: Uint8Array, type: string, limits: AttachmentLimits, unreadable: Unreadable): PreparedAttachment {
  if (bytes.length > limits.maxImageBytes) return unreadable('الصورة أكبر من المسموح');
  const size = imageSize(bytes, type);
  if (!size || size.width < 1 || size.height < 1) return unreadable('الصورة بايظة أو مبتتقريش');
  if (size.width > limits.maxImageSide || size.height > limits.maxImageSide) return unreadable('أبعاد الصورة أكبر من المسموح');
  return { ...base, kind: 'image', block: { type: 'image', mediaType: `image/${type}`, data: base64(bytes) } };
}

// ------------------------------------------------------------------ Office

type ZipEntry = { name: string; method: number; compressed: number; size: number; offset: number };

/** The entries of a zip file, from its central directory. */
export function zipEntries(bytes: Uint8Array): ZipEntry[] {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 22 - 65535); i -= 1) {
    if (dv.getUint32(i, true) === 0x06054b50) { end = i; break; }
  }
  if (end < 0) throw new Error('not a zip');
  const count = dv.getUint16(end + 10, true);
  let p = dv.getUint32(end + 16, true);
  const out: ZipEntry[] = [];
  for (let n = 0; n < count && p + 46 <= bytes.length; n += 1) {
    if (dv.getUint32(p, true) !== 0x02014b50) throw new Error('bad zip directory');
    const nameLen = dv.getUint16(p + 28, true);
    out.push({
      name: new TextDecoder().decode(bytes.subarray(p + 46, p + 46 + nameLen)),
      method: dv.getUint16(p + 10, true),
      compressed: dv.getUint32(p + 20, true),
      size: dv.getUint32(p + 24, true),
      offset: dv.getUint32(p + 42, true),
    });
    p += 46 + nameLen + dv.getUint16(p + 30, true) + dv.getUint16(p + 32, true);
  }
  return out;
}

function unzip(bytes: Uint8Array, entry: ZipEntry, budget: { left: number }): string {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (dv.getUint32(entry.offset, true) !== 0x04034b50) throw new Error('bad zip entry');
  const start = entry.offset + 30 + dv.getUint16(entry.offset + 26, true) + dv.getUint16(entry.offset + 28, true);
  const data = bytes.subarray(start, start + entry.compressed);
  if (entry.size > budget.left) throw new Error('zip too large');
  let raw: Uint8Array;
  if (entry.method === 0) raw = data;
  else if (entry.method === 8) raw = inflateRawSync(data, { maxOutputLength: Math.max(1, budget.left) });
  else throw new Error('unsupported zip method');
  budget.left -= raw.length;
  return new TextDecoder('utf-8').decode(raw);
}

export function decodeXml(text: string): string {
  return text
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

function runsText(xml: string, ns: 'w' | 'a'): string {
  const re = ns === 'w'
    ? /<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>|<\/w:p>|<w:tab\/>|<w:br\/>/g
    : /<a:t(?:\s[^>]*)?>([^<]*)<\/a:t>|<\/a:p>|<a:br\/>/g;
  let out = '';
  for (const m of xml.matchAll(re)) {
    if (m[1] !== undefined) out += decodeXml(m[1]);
    else if (m[0].includes('tab')) out += '\t';
    else out += '\n';
  }
  return out;
}

const byNumber = (a: string, b: string) => Number(a.match(/(\d+)\.xml$/)?.[1] ?? 0) - Number(b.match(/(\d+)\.xml$/)?.[1] ?? 0);

function office(base: Base, bytes: Uint8Array, mimeType: string, limits: AttachmentLimits, unreadable: Unreadable): PreparedAttachment {
  const entries = zipEntries(bytes);
  const has = (n: string) => entries.find((e) => e.name === n);
  const budget = { left: limits.maxUnzippedBytes };
  const read = (e: ZipEntry) => unzip(bytes, e, budget);
  const ext = extension(base.name);
  let text = '';
  let pages: number | null = null;

  if (has('word/document.xml') || mimeType === MIME_DOCX || ext === 'docx') {
    const doc = has('word/document.xml');
    if (!doc) return unreadable('ملف Word ناقص');
    text = runsText(read(doc), 'w');
  } else if (has('ppt/presentation.xml') || mimeType === MIME_PPTX || ext === 'pptx') {
    const slides = entries.filter((e) => /^ppt\/slides\/slide\d+\.xml$/.test(e.name)).sort((a, b) => byNumber(a.name, b.name));
    pages = slides.length;
    text = slides.map((s, i) => `[شريحة ${i + 1}]\n${runsText(read(s), 'a').trim()}`).join('\n\n');
  } else if (has('xl/workbook.xml') || mimeType === MIME_XLSX || ext === 'xlsx') {
    const shared: string[] = [];
    const ss = has('xl/sharedStrings.xml');
    if (ss) {
      for (const si of read(ss).matchAll(/<si>([\s\S]*?)<\/si>/g)) {
        shared.push([...si[1].matchAll(/<t(?:\s[^>]*)?>([^<]*)<\/t>/g)].map((t) => decodeXml(t[1])).join(''));
      }
    }
    const sheets = entries.filter((e) => /^xl\/worksheets\/sheet\d+\.xml$/.test(e.name)).sort((a, b) => byNumber(a.name, b.name));
    pages = sheets.length;
    text = sheets.map((sheet, i) => {
      const rows: string[] = [];
      for (const row of read(sheet).matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
        const cells: string[] = [];
        for (const c of row[1].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
          const attrs = c[1];
          const inner = c[2] ?? '';
          const v = inner.match(/<v>([^<]*)<\/v>/)?.[1];
          if (/\bt="s"/.test(attrs) && v !== undefined) cells.push(shared[Number(v)] ?? '');
          else if (/\bt="inlineStr"/.test(attrs)) cells.push([...inner.matchAll(/<t(?:\s[^>]*)?>([^<]*)<\/t>/g)].map((t) => decodeXml(t[1])).join(''));
          else cells.push(v === undefined ? '' : decodeXml(v));
        }
        if (cells.some((x) => x !== '')) rows.push(cells.join('\t'));
      }
      return `[ورقة ${i + 1}]\n${rows.join('\n')}`;
    }).join('\n\n');
  } else {
    return unreadable('ملف مضغوط مش Word ولا Excel ولا PowerPoint');
  }

  const { text: capped, truncated } = cap(text, limits.maxTextChars);
  if (!capped.replace(/\[(شريحة|ورقة) \d+\]/g, '').trim()) return { ...unreadable('الملف مفيهوش نص يتقري'), pages };
  return { ...base, kind: 'text', text: capped, truncated, pages };
}
