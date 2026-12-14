// The text layer of a PDF, read without a PDF library, only so a quote the
// model takes from a student's PDF can be checked word for word. Nothing here
// goes to the model, which reads the PDF itself.
//
// It covers what student files are made of: Word, Google Docs, LibreOffice and
// browser "Save as PDF" output. Objects, compressed object streams, Flate,
// ASCII85 and ASCIIHex streams, the page tree with inherited resources, form XObjects, and fonts
// with a ToUnicode map (or a plain one-byte encoding). A scanned PDF has no
// text layer and gives back nothing, so its quotes stay unchecked.
//
// Arabic is often stored in visual order (right to left reversed). Every line
// is returned twice, as stored and turned back to reading order, so a quote
// matches either way.

import { inflateSync, constants } from 'node:zlib';

export type PdfTextLimits = { maxPages: number; maxInflatedBytes: number; maxChars: number };

const DEFAULTS: PdfTextLimits = { maxPages: 60, maxInflatedBytes: 60 * 1024 * 1024, maxChars: 400_000 };

// ---------------------------------------------------------------- values

type Name = { name: string };
type Ref = { ref: number };
type Dict = { dict: Map<string, Value> };
type Op = { op: string };
type Value = number | boolean | null | string | Uint8Array | Name | Ref | Dict | Value[];

const isName = (v: unknown): v is Name => typeof v === 'object' && v !== null && 'name' in v;
const isRef = (v: unknown): v is Ref => typeof v === 'object' && v !== null && 'ref' in v;
const isDict = (v: unknown): v is Dict => typeof v === 'object' && v !== null && 'dict' in v;

const WS = new Set([0, 9, 10, 12, 13, 32]);
const DELIM = new Set('()<>[]{}/%'.split('').map((c) => c.charCodeAt(0)));

/** A tokenizer over a latin1 string (one char per byte). */
class Lexer {
  pos = 0;
  readonly s: string;
  constructor(s: string) {
    this.s = s;
  }

  private skip(): void {
    const s = this.s;
    while (this.pos < s.length) {
      const c = s.charCodeAt(this.pos);
      if (WS.has(c)) this.pos += 1;
      else if (c === 37) { // %
        while (this.pos < s.length && s[this.pos] !== '\n' && s[this.pos] !== '\r') this.pos += 1;
      } else break;
    }
  }

  /** The next token: a value, or an operator/keyword as { op }. Undefined at the end. */
  next(): Value | Op | undefined {
    this.skip();
    const s = this.s;
    if (this.pos >= s.length) return undefined;
    const c = s[this.pos];
    if (c === '(') return this.literal();
    if (c === '<') {
      if (s[this.pos + 1] === '<') { this.pos += 2; return { op: '<<' }; }
      return this.hex();
    }
    if (c === '>') {
      this.pos += s[this.pos + 1] === '>' ? 2 : 1;
      return { op: '>>' };
    }
    if (c === '[' || c === ']' || c === '{' || c === '}') { this.pos += 1; return { op: c }; }
    if (c === '/') {
      this.pos += 1;
      let name = '';
      while (this.pos < s.length) {
        const k = s.charCodeAt(this.pos);
        if (WS.has(k) || DELIM.has(k)) break;
        if (k === 35 && /^[0-9a-fA-F]{2}$/.test(s.slice(this.pos + 1, this.pos + 3))) {
          name += String.fromCharCode(parseInt(s.slice(this.pos + 1, this.pos + 3), 16));
          this.pos += 3;
        } else { name += s[this.pos]; this.pos += 1; }
      }
      return { name };
    }
    const start = this.pos;
    while (this.pos < s.length) {
      const k = s.charCodeAt(this.pos);
      if (WS.has(k) || DELIM.has(k)) break;
      this.pos += 1;
    }
    if (this.pos === start) { this.pos += 1; return { op: c }; }
    const word = s.slice(start, this.pos);
    if (/^[+-]?(\d+\.?\d*|\.\d+)$/.test(word)) return Number(word);
    if (word === 'true') return true;
    if (word === 'false') return false;
    if (word === 'null') return null;
    return { op: word };
  }

  private literal(): Uint8Array {
    const s = this.s;
    const out: number[] = [];
    let depth = 0;
    this.pos += 1;
    while (this.pos < s.length) {
      const c = s[this.pos];
      this.pos += 1;
      if (c === '\\') {
        const e = s[this.pos];
        this.pos += 1;
        if (e === undefined) break;
        if (e === 'n') out.push(10);
        else if (e === 'r') out.push(13);
        else if (e === 't') out.push(9);
        else if (e === 'b') out.push(8);
        else if (e === 'f') out.push(12);
        else if (e === '\r') { if (s[this.pos] === '\n') this.pos += 1; }
        else if (e === '\n') { /* line continuation */ }
        else if (e >= '0' && e <= '7') {
          let oct = e;
          while (oct.length < 3 && s[this.pos] >= '0' && s[this.pos] <= '7') { oct += s[this.pos]; this.pos += 1; }
          out.push(parseInt(oct, 8) & 0xff);
        } else out.push(e.charCodeAt(0));
      } else if (c === '(') { depth += 1; out.push(40); }
      else if (c === ')') {
        if (depth === 0) break;
        depth -= 1;
        out.push(41);
      } else out.push(c.charCodeAt(0));
    }
    return Uint8Array.from(out);
  }

  private hex(): Uint8Array {
    const end = this.s.indexOf('>', this.pos);
    const body = this.s.slice(this.pos + 1, end < 0 ? this.s.length : end).replace(/[^0-9a-fA-F]/g, '');
    this.pos = end < 0 ? this.s.length : end + 1;
    const even = body.length % 2 ? body + '0' : body;
    const out = new Uint8Array(even.length / 2);
    for (let i = 0; i < out.length; i += 1) out[i] = parseInt(even.slice(i * 2, i * 2 + 2), 16);
    return out;
  }

  /** One complete value: arrays and dicts nested, `n g R` as a reference. */
  value(first?: Value | Op): Value | Op | undefined {
    const t = first === undefined ? this.next() : first;
    if (t === undefined) return undefined;
    if (typeof t === 'object' && t !== null && 'op' in t) {
      if (t.op === '[') {
        const arr: Value[] = [];
        for (;;) {
          const v = this.value();
          if (v === undefined || (isOp(v) && v.op === ']')) break;
          if (!isOp(v)) arr.push(v);
        }
        return arr;
      }
      if (t.op === '<<') {
        const dict = new Map<string, Value>();
        for (;;) {
          const k = this.value();
          if (k === undefined || (isOp(k) && k.op === '>>')) break;
          if (!isName(k)) continue;
          const v = this.value();
          if (v === undefined || (isOp(v) && v.op === '>>')) break;
          if (!isOp(v)) dict.set(k.name, v);
        }
        return { dict };
      }
      return t;
    }
    if (typeof t === 'number' && Number.isInteger(t) && t >= 0) {
      const save = this.pos;
      const g = this.next();
      if (typeof g === 'number' && Number.isInteger(g)) {
        const r = this.next();
        if (isOp(r) && r.op === 'R') return { ref: t };
      }
      this.pos = save;
    }
    return t;
  }
}

function isOp(v: unknown): v is Op {
  return typeof v === 'object' && v !== null && 'op' in v;
}

// --------------------------------------------------------------- objects

type PdfObject = { value: Value; stream: Uint8Array | null };

class Pdf {
  objects = new Map<number, PdfObject>();
  private inflated = 0;
  private decoded = new Map<number, Uint8Array | null>();
  readonly src: string;
  readonly limits: PdfTextLimits;

  constructor(src: string, limits: PdfTextLimits) {
    this.src = src;
    this.limits = limits;
    const re = /(\d+)\s+(\d+)\s+obj\b/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(src))) {
      const num = Number(m[1]);
      const lex = new Lexer(src);
      lex.pos = re.lastIndex;
      const value = lex.value();
      if (value === undefined || isOp(value)) continue;
      let stream: Uint8Array | null = null;
      const after = src.slice(lex.pos, lex.pos + 40);
      const sm = /^\s*stream(\r\n|\n|\r)/.exec(after);
      if (sm && isDict(value)) {
        const start = lex.pos + sm[0].length;
        const len = value.dict.get('Length');
        let end = typeof len === 'number' && src.startsWith('endstream', skipWs(src, start + len)) ? start + len : -1;
        if (end < 0) {
          end = src.indexOf('endstream', start);
          if (end < 0) end = src.length;
          while (end > start && (src[end - 1] === '\n' || src[end - 1] === '\r')) end -= 1;
        }
        stream = latin1Bytes(src.slice(start, end));
        re.lastIndex = end;
      } else re.lastIndex = lex.pos;
      this.objects.set(num, { value, stream });
      if (isDict(value) && nameOf(value.dict.get('Type')) === 'ObjStm' && stream) this.unpack(value, num);
    }
  }

  /** Objects packed in a compressed object stream. */
  private unpack(d: Dict, num: number): void {
    const data = this.data(num);
    if (!data) return;
    const text = bytesLatin1(data);
    const n = d.dict.get('N');
    const first = d.dict.get('First');
    if (typeof n !== 'number' || typeof first !== 'number') return;
    const head = new Lexer(text.slice(0, first));
    const pairs: [number, number][] = [];
    for (let i = 0; i < n; i += 1) {
      const a = head.next();
      const b = head.next();
      if (typeof a !== 'number' || typeof b !== 'number') break;
      pairs.push([a, b]);
    }
    for (const [objNum, offset] of pairs) {
      const lex = new Lexer(text);
      lex.pos = first + offset;
      const value = lex.value();
      if (value !== undefined && !isOp(value) && !this.objects.has(objNum)) this.objects.set(objNum, { value, stream: null });
    }
  }

  resolve(v: Value | undefined, depth = 0): Value | undefined {
    if (isRef(v) && depth < 16) return this.resolve(this.objects.get(v.ref)?.value, depth + 1);
    return v;
  }

  dict(v: Value | undefined): Map<string, Value> | null {
    const r = this.resolve(v);
    return isDict(r) ? r.dict : null;
  }

  /** The decoded bytes of a stream object, or null when a filter isn't Flate, ASCII85 or ASCIIHex. */
  data(num: number): Uint8Array | null {
    if (this.decoded.has(num)) return this.decoded.get(num) ?? null;
    const obj = this.objects.get(num);
    let out: Uint8Array | null = null;
    if (obj?.stream && isDict(obj.value)) {
      const f = this.resolve(obj.value.dict.get('Filter'));
      const filters = (Array.isArray(f) ? f : f === undefined || f === null ? [] : [f]).map((x) => nameOf(this.resolve(x)));
      out = obj.stream;
      for (const filter of filters) {
        if (filter === 'ASCII85Decode' || filter === 'A85') { out = ascii85(out); continue; }
        if (filter === 'ASCIIHexDecode' || filter === 'AHx') { out = asciiHex(out); continue; }
        if (filter !== 'FlateDecode' && filter !== 'Fl') { out = null; break; }
        const budget = this.limits.maxInflatedBytes - this.inflated;
        if (budget <= 0) { out = null; break; }
        try {
          out = inflateSync(out, { finishFlush: constants.Z_SYNC_FLUSH, maxOutputLength: budget });
        } catch {
          out = null;
          break;
        }
        this.inflated += out.length;
      }
    }
    this.decoded.set(num, out);
    return out;
  }

  /** Decoded data of a stream given as a reference (or array of references). */
  streams(v: Value | undefined): Uint8Array[] {
    if (Array.isArray(v)) return v.flatMap((x) => this.streams(x));
    if (isRef(v)) {
      const target = this.objects.get(v.ref);
      if (Array.isArray(target?.value)) return this.streams(target.value);
      const d = this.data(v.ref);
      return d ? [d] : [];
    }
    return [];
  }

  /** Pages in reading order, from the catalog; every /Type /Page as a fallback. */
  pages(): Map<string, Value>[] {
    const out: Map<string, Value>[] = [];
    const seen = new Set<Map<string, Value>>();
    const walk = (node: Value | undefined, inherited: Value | undefined, depth: number): void => {
      const d = this.dict(node);
      if (!d || seen.has(d) || depth > 32 || out.length >= this.limits.maxPages) return;
      seen.add(d);
      const resources = d.get('Resources') ?? inherited;
      const type = nameOf(this.resolve(d.get('Type')));
      const kids = this.resolve(d.get('Kids'));
      if (type === 'Pages' || (Array.isArray(kids) && type !== 'Page')) {
        for (const kid of Array.isArray(kids) ? kids : []) walk(kid, resources, depth + 1);
      } else {
        const page = new Map(d);
        if (resources !== undefined) page.set('Resources', resources);
        out.push(page);
      }
    };
    const roots = [...this.src.matchAll(/\/Root\s+(\d+)\s+\d+\s+R/g)];
    const root = roots.length ? this.dict({ ref: Number(roots[roots.length - 1][1]) }) : null;
    if (root) walk(root.get('Pages'), undefined, 0);
    if (out.length === 0) {
      for (const obj of this.objects.values()) {
        if (isDict(obj.value) && nameOf(obj.value.dict.get('Type')) === 'Page' && out.length < this.limits.maxPages) out.push(obj.value.dict);
      }
    }
    return out;
  }
}

function ascii85(b: Uint8Array): Uint8Array {
  const text = bytesLatin1(b).replace(/\s+/g, '');
  const end = text.indexOf('~>');
  const body = (end >= 0 ? text.slice(0, end) : text).replace(/^<~/, '');
  const out: number[] = [];
  let group: number[] = [];
  const emit = (g: number[], keep: number): void => {
    let n = 0;
    for (const c of g) n = n * 85 + c;
    const bytes = [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
    out.push(...bytes.slice(0, keep));
  };
  for (const ch of body) {
    if (ch === 'z' && group.length === 0) { out.push(0, 0, 0, 0); continue; }
    const c = ch.charCodeAt(0) - 33;
    if (c < 0 || c > 84) continue;
    group.push(c);
    if (group.length === 5) { emit(group, 4); group = []; }
  }
  if (group.length > 1) {
    const keep = group.length - 1;
    while (group.length < 5) group.push(84);
    emit(group, keep);
  }
  return Uint8Array.from(out);
}

function asciiHex(b: Uint8Array): Uint8Array {
  const text = bytesLatin1(b);
  const end = text.indexOf('>');
  const digits = (end >= 0 ? text.slice(0, end) : text).replace(/[^0-9a-fA-F]/g, '');
  const even = digits.length % 2 ? digits + '0' : digits;
  return Uint8Array.from(Buffer.from(even, 'hex'));
}

function skipWs(s: string, i: number): number {
  while (i < s.length && WS.has(s.charCodeAt(i))) i += 1;
  return i;
}

const nameOf = (v: Value | undefined): string | null => (isName(v) ? v.name : null);

function latin1Bytes(s: string): Uint8Array {
  return Uint8Array.from(Buffer.from(s, 'latin1'));
}

function bytesLatin1(b: Uint8Array): string {
  return Buffer.from(b.buffer, b.byteOffset, b.byteLength).toString('latin1');
}

// ----------------------------------------------------------------- fonts

type Font = { widths: number[]; map: Map<number, string> | null; oneByte: (code: number) => string };

// The few Windows-1252 characters that differ from Latin-1.
const CP1252: Record<number, string> = {
  0x80: '€', 0x82: '‚', 0x84: '„', 0x85: '…', 0x91: '‘', 0x92: '’', 0x93: '“', 0x94: '”', 0x95: '•', 0x96: '–', 0x97: '—', 0x99: '™',
};

/** Reads a ToUnicode CMap: code lengths, and code -> text. */
export function parseCMap(text: string): { widths: number[]; map: Map<number, string> } {
  const map = new Map<number, string>();
  const widths = new Set<number>();
  const utf16 = (b: Uint8Array): string => {
    let s = '';
    for (let i = 0; i + 1 < b.length; i += 2) s += String.fromCharCode((b[i] << 8) | b[i + 1]);
    return s;
  };
  const code = (b: Uint8Array): number => b.reduce((n, x) => n * 256 + x, 0);
  const lex = new Lexer(text);
  const stack: (Value | Op)[] = [];
  let section = '';
  let n = 0;
  for (let t = lex.value(); t !== undefined; t = lex.value()) {
    if (isOp(t)) {
      if (/^begin(codespacerange|bfchar|bfrange)$/.test(t.op)) { section = t.op.slice(5); stack.length = 0; }
      else if (/^end(codespacerange|bfchar|bfrange)$/.test(t.op)) section = '';
      continue;
    }
    if (!section) continue;
    stack.push(t);
    if (section === 'codespacerange' && stack.length === 2) {
      const lo = stack[0];
      if (lo instanceof Uint8Array) widths.add(lo.length);
      stack.length = 0;
    } else if (section === 'bfchar' && stack.length === 2) {
      const [src, dst] = stack;
      if (src instanceof Uint8Array && dst instanceof Uint8Array) map.set(code(src), utf16(dst));
      stack.length = 0;
    } else if (section === 'bfrange' && stack.length === 3) {
      const [lo, hi, dst] = stack;
      if (lo instanceof Uint8Array && hi instanceof Uint8Array) {
        const a = code(lo);
        const b = Math.min(code(hi), a + 65535);
        if (!widths.size) widths.add(lo.length);
        for (let c = a; c <= b && n < 200_000; c += 1, n += 1) {
          if (Array.isArray(dst)) {
            const item = dst[c - a];
            if (item instanceof Uint8Array) map.set(c, utf16(item));
          } else if (dst instanceof Uint8Array) {
            const base = Uint8Array.from(dst);
            const last = base.length - 1;
            const bumped = ((base[last - 1] ?? 0) << 8 | base[last]) + (c - a);
            if (last >= 1) { base[last - 1] = (bumped >> 8) & 0xff; base[last] = bumped & 0xff; }
            else base[last] = bumped & 0xff;
            map.set(c, utf16(base));
          }
        }
      }
      stack.length = 0;
    }
  }
  return { widths: [...widths].sort(), map };
}

function glyphToChar(name: string): string | null {
  let m = /^uni([0-9A-Fa-f]{4})/.exec(name);
  if (m) return String.fromCharCode(parseInt(m[1], 16));
  m = /^u([0-9A-Fa-f]{4,6})$/.exec(name);
  if (m) return String.fromCodePoint(parseInt(m[1], 16));
  if (name.length === 1) return name;
  const common: Record<string, string> = { space: ' ', period: '.', comma: ',', hyphen: '-', colon: ':', percent: '%', slash: '/', zero: '0', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9' };
  return common[name] ?? null;
}

function loadFont(pdf: Pdf, ref: Value | undefined, cache: Map<unknown, Font>): Font {
  const key = isRef(ref) ? ref.ref : ref;
  const hit = cache.get(key);
  if (hit) return hit;
  const d = pdf.dict(ref);
  const subtype = nameOf(pdf.resolve(d?.get('Subtype')));
  let map: Map<number, string> | null = null;
  let widths = subtype === 'Type0' ? [2] : [1];
  const tu = d?.get('ToUnicode');
  if (isRef(tu)) {
    const data = pdf.data(tu.ref);
    if (data) {
      const cmap = parseCMap(bytesLatin1(data));
      if (cmap.map.size) { map = cmap.map; if (cmap.widths.length) widths = cmap.widths; }
    }
  }
  const differences = new Map<number, string>();
  const enc = pdf.dict(d?.get('Encoding'));
  const diffs = pdf.resolve(enc?.get('Differences'));
  if (Array.isArray(diffs)) {
    let at = 0;
    for (const item of diffs) {
      if (typeof item === 'number') at = item;
      else if (isName(item)) { const ch = glyphToChar(item.name); if (ch) differences.set(at, ch); at += 1; }
    }
  }
  const oneByte = (c: number): string => differences.get(c) ?? CP1252[c] ?? (c >= 32 ? String.fromCharCode(c) : '');
  const font: Font = { widths, map, oneByte: subtype === 'Type0' && !map ? () => '' : oneByte };
  cache.set(key, font);
  return font;
}

/** The text of one shown string, one entry per character code (so a ligature stays whole). */
function decodeString(font: Font, bytes: Uint8Array): string[] {
  const out: string[] = [];
  let i = 0;
  while (i < bytes.length) {
    let used = 0;
    let text: string | undefined;
    if (font.map) {
      for (const w of font.widths) {
        if (i + w > bytes.length) continue;
        let c = 0;
        for (let k = 0; k < w; k += 1) c = c * 256 + bytes[i + k];
        const hit = font.map.get(c);
        if (hit !== undefined) { text = hit; used = w; break; }
      }
      if (!used) used = font.widths[0] ?? 1;
    } else {
      used = font.widths[0] ?? 1;
      text = used === 1 ? font.oneByte(bytes[i]) : '';
    }
    if (text) out.push(text.replace(/[\u0000-\u001f]/g, ''));
    i += used;
  }
  return out.filter((u) => u.length > 0);
}

// --------------------------------------------------------------- content

/** One line: the chunks of text shown on it, each as its character codes' text. */
type Line = string[][];

function runContent(pdf: Pdf, data: Uint8Array, resources: Value | undefined, lines: Line[], cache: Map<unknown, Font>, depth: number, budget: { chars: number }): void {
  const res = pdf.dict(resources);
  const fonts = pdf.dict(res?.get('Font'));
  const xobjects = pdf.dict(res?.get('XObject'));
  const lex = new Lexer(bytesLatin1(data));
  const stack: Value[] = [];
  let font: Font | null = null;
  let size = 12;
  let tm = [1, 0, 0, 1, 0, 0];
  let tlm = [1, 0, 0, 1, 0, 0];
  let leading = 0;
  let lastY: number | null = null;
  let line: Line = [];
  const flush = (): void => {
    if (line.length) lines.push(line);
    line = [];
  };
  const moveTo = (tx: number, ty: number): void => {
    tlm = [tlm[0], tlm[1], tlm[2], tlm[3], tx * tlm[0] + ty * tlm[2] + tlm[4], tx * tlm[1] + ty * tlm[3] + tlm[5]];
    tm = tlm.slice();
  };
  const show = (units: string[]): void => {
    const y = tm[5];
    const scale = Math.max(Math.abs(tm[3]), Math.abs(tm[0]), 0.01);
    if (lastY !== null && Math.abs(y - lastY) > Math.max(1, 0.4 * size * scale)) flush();
    lastY = y;
    const chunk: string[] = [];
    for (const u of units) {
      if (budget.chars <= 0) break;
      chunk.push(u);
      budget.chars -= u.length;
    }
    if (chunk.length) line.push(chunk);
  };

  for (let t = lex.value(); t !== undefined && budget.chars > 0; t = lex.value()) {
    if (!isOp(t)) { stack.push(t); if (stack.length > 64) stack.shift(); continue; }
    const op = t.op;
    switch (op) {
      case 'BT': tm = [1, 0, 0, 1, 0, 0]; tlm = tm.slice(); break;
      case 'Tf': {
        const n = stack[stack.length - 2];
        const s = stack[stack.length - 1];
        if (typeof s === 'number') size = Math.abs(s) || size;
        font = isName(n) ? loadFont(pdf, fonts?.get(n.name), cache) : null;
        break;
      }
      case 'TL': { const v = stack[stack.length - 1]; if (typeof v === 'number') leading = v; break; }
      case 'Td': case 'TD': {
        const tx = stack[stack.length - 2];
        const ty = stack[stack.length - 1];
        if (typeof tx === 'number' && typeof ty === 'number') { if (op === 'TD') leading = -ty; moveTo(tx, ty); }
        break;
      }
      case 'Tm': {
        const v = stack.slice(-6);
        if (v.length === 6 && v.every((x) => typeof x === 'number')) { tlm = v as number[]; tm = tlm.slice(); }
        break;
      }
      case 'T*': moveTo(0, -leading); break;
      case 'Tj': case "'": case '"': {
        if (op !== 'Tj') moveTo(0, -leading);
        const s = stack[stack.length - 1];
        if (font && s instanceof Uint8Array) show(decodeString(font, s));
        break;
      }
      case 'TJ': {
        const arr = stack[stack.length - 1];
        if (font && Array.isArray(arr)) {
          const units: string[] = [];
          for (const item of arr) {
            if (item instanceof Uint8Array) units.push(...decodeString(font, item));
            else if (typeof item === 'number' && item < -180 && units.length && units[units.length - 1] !== ' ') units.push(' ');
          }
          show(units);
        }
        break;
      }
      case 'Do': {
        const n = stack[stack.length - 1];
        const ref = isName(n) ? xobjects?.get(n.name) : undefined;
        const xd = pdf.dict(ref);
        if (isRef(ref) && xd && nameOf(pdf.resolve(xd.get('Subtype'))) === 'Form' && depth < 6) {
          const body = pdf.data(ref.ref);
          if (body) { flush(); runContent(pdf, body, xd.get('Resources') ?? resources, lines, cache, depth + 1, budget); lastY = null; }
        }
        break;
      }
      case 'ID': {
        // Inline image data: skip to EI.
        const end = lex.s.indexOf('EI', lex.pos);
        lex.pos = end < 0 ? lex.s.length : end + 2;
        break;
      }
      default: break;
    }
    if (op !== '[' && op !== '<<') stack.length = 0;
  }
  flush();
}

// -------------------------------------------------------------- ordering

const LTR = /^[\p{Script=Latin}\p{Nd}]+$/u;
const JOINER = /^[.,:%/\-+]$/;

/** A line stored in visual order, put back into reading order. Latin words and numbers keep their own direction. */
export function toReadingOrder(units: string[]): string {
  const rev = [...units].reverse();
  const out: string[] = [];
  let i = 0;
  while (i < rev.length) {
    if (!LTR.test(rev[i])) { out.push(rev[i]); i += 1; continue; }
    let j = i;
    while (j + 1 < rev.length && (LTR.test(rev[j + 1]) || ((rev[j + 1] === ' ' || JOINER.test(rev[j + 1])) && j + 2 < rev.length && LTR.test(rev[j + 2])))) j += 1;
    out.push(...rev.slice(i, j + 1).reverse());
    i = j + 1;
  }
  return out.join('');
}

const ARABIC = /[؀-ۿﭐ-﷿ﹰ-﻿]/;

/**
 * The PDF's text, for checking quotes: every page's lines as stored, then, if
 * any line has Arabic, the same lines put back into reading order. Null when
 * the file has no text layer (a scan) or can't be parsed.
 */
export function pdfText(bytes: Uint8Array, limits: Partial<PdfTextLimits> = {}): string | null {
  const lim = { ...DEFAULTS, ...limits };
  try {
    const pdf = new Pdf(bytesLatin1(bytes), lim);
    const lines: Line[] = [];
    const cache = new Map<unknown, Font>();
    const budget = { chars: lim.maxChars };
    for (const page of pdf.pages()) {
      for (const data of pdf.streams(page.get('Contents'))) runContent(pdf, data, page.get('Resources'), lines, cache, 0, budget);
      if (budget.chars <= 0) break;
    }
    const keep = (rows: string[]): string => rows.map((r) => r.normalize('NFKC')).filter((r) => r.trim()).join('\n');
    const stored = keep(lines.map((l) => l.map((c) => c.join('')).join(' ')));
    if (stored.replace(/[^\p{L}\p{N}]/gu, '').length < 20) return null;
    if (!lines.some((l) => l.some((c) => c.some((u) => ARABIC.test(u))))) return stored;
    // Generators differ: some store each chunk reversed in reading order of
    // chunks, others the whole line reversed. Both readings are kept.
    const byChunk = keep(lines.map((l) => l.map((c) => toReadingOrder(c)).join(' ')));
    const byLine = keep(lines.map((l) => toReadingOrder(l.flatMap((c, i) => (i ? [' ', ...c] : c)))));
    return [stored, byChunk, byLine].join('\n\n');
  } catch {
    return null;
  }
}
