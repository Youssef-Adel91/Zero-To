// Reading a PDF's text layer to check the model's quotes from it, and what
// happens to a quote that can't be found there.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { pdfText, parseCMap, toReadingOrder } from '../lib/grading/pdf-text.ts';
import { prepareAttachment, DEFAULT_LIMITS } from '../lib/grading/attachments.ts';
import { isInFileText, parseGrading, runCoachFeedback, scoreRubric } from '../lib/grading/core.ts';

// ------------------------------------------------------------ a PDF writer

/** Objects as [number, dictText, streamBytes?]; writes them with a trailer. */
function pdfFile(objects, root) {
  const parts = [Buffer.from('%PDF-1.7\n%\xe2\xe3\xcf\xd3\n', 'latin1')];
  for (const [num, dict, stream] of objects) {
    if (stream) {
      parts.push(Buffer.from(`${num} 0 obj\n${dict.replace('LEN', String(stream.length))}\nstream\n`, 'latin1'), Buffer.from(stream), Buffer.from('\nendstream\nendobj\n', 'latin1'));
    } else parts.push(Buffer.from(`${num} 0 obj\n${dict}\nendobj\n`, 'latin1'));
  }
  parts.push(Buffer.from(`trailer\n<< /Root ${root} 0 R >>\n%%EOF\n`, 'latin1'));
  return new Uint8Array(Buffer.concat(parts));
}

const hex = (codes) => '<' + codes.map((c) => c.toString(16).padStart(4, '0')).join('') + '>';
const utf16hex = (s) => '<' + [...s].map((c) => c.charCodeAt(0).toString(16).padStart(4, '0')).join('') + '>';

// Units of an Arabic line in reading order; "لا" is one glyph (a ligature).
const LINE1 = ['ب', 'ت', 'ا', 'خ', 'د', ' ', '٤', '٠', ' ', 'د', 'ق', 'ي', 'ق', 'ة', ' ', 'و', 'لا', 'ق', 'ي', 'ن', 'ا'];
const LINE2 = ['س', 'أ', 'ل', 'ن', 'ا', ' ', '3', ' ', 'ص', 'ي', 'د', 'ل', 'ي', 'ا', 'ت'];

function arabicPdf({ packed }) {
  const glyphs = [...new Set([...LINE1, ...LINE2])];
  const code = (u) => glyphs.indexOf(u) + 1;
  // Stored in visual order, the way LibreOffice and browsers write RTL text.
  const store = reverseKeepingLtr;
  const l1 = store(LINE1).map(code);
  const l2 = store(LINE2).map(code);
  // First half of the glyphs by bfchar, the rest by a bfrange array, and the
  // digits 3 and the space by a plain bfrange.
  const half = Math.floor(glyphs.length / 2);
  const chars = glyphs.slice(0, half).map((g, i) => `${hex([i + 1])} ${utf16hex(g)}`).join('\n');
  const rest = glyphs.slice(half);
  const cmap = `/CIDInit /ProcSet findresource begin 12 dict begin begincmap
/CMapName /Test def
1 begincodespacerange <0000> <ffff> endcodespacerange
${half} beginbfchar
${chars}
endbfchar
1 beginbfrange
${hex([half + 1])} ${hex([glyphs.length])} [${rest.map(utf16hex).join(' ')}]
endbfrange
endcmap CMapName currentdict /CMap defineresource pop end end`;
  const content = `BT /F1 12 Tf 1 0 0 1 72 720 Tm [${hex(l1.slice(0, 8))} -40 ${hex(l1.slice(8))}] TJ ET
BT /F1 12 Tf 1 0 0 1 72 700 Tm ${hex(l2)} Tj ET
BT /F2 10 Tf 72 680 Td (Next step \\(survey\\): 20 pharmacies) Tj T* ET
q 100 0 0 50 0 0 cm BI /W 1 /H 1 /CS /G /BPC 8 ID \x00\x01EI Q`;
  const zcontent = deflateSync(Buffer.from(content, 'latin1'));
  const zcmap = deflateSync(Buffer.from(cmap, 'latin1'));
  const dicts = {
    1: '<< /Type /Catalog /Pages 2 0 R >>',
    2: '<< /Type /Pages /Kids [3 0 R] /Count 1 /Resources << /Font << /F1 5 0 R /F2 7 0 R >> >> >>',
    3: '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R >>',
    5: '<< /Type /Font /Subtype /Type0 /BaseFont /Test /Encoding /Identity-H /ToUnicode 6 0 R >>',
    7: '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
  };
  const objects = [
    [4, '<< /Length LEN /Filter /FlateDecode >>', zcontent],
    [6, '<< /Length LEN /Filter [/FlateDecode] >>', zcmap],
  ];
  if (packed) {
    // Dictionaries inside a compressed object stream, as recent PDF writers do.
    const nums = [1, 2, 3, 5, 7];
    let body = '';
    const offsets = [];
    for (const n of nums) { offsets.push(`${n} ${body.length}`); body += dicts[n] + '\n'; }
    const headText = offsets.join(' ') + '\n';
    const zs = deflateSync(Buffer.from(headText + body, 'latin1'));
    objects.push([8, `<< /Type /ObjStm /N ${nums.length} /First ${headText.length} /Length LEN /Filter /FlateDecode >>`, zs]);
  } else {
    for (const [n, d] of Object.entries(dicts)) objects.push([Number(n), d]);
  }
  return pdfFile(objects, 1);
}

/** Reading order to the order a shaping engine stores it: reversed, Latin and digit runs kept. */
function reverseKeepingLtr(units) {
  const rev = [...units].reverse();
  const out = [];
  let i = 0;
  const ltr = (u) => /^[\p{Script=Latin}\p{Nd}]+$/u.test(u);
  while (i < rev.length) {
    if (!ltr(rev[i])) { out.push(rev[i]); i += 1; continue; }
    let j = i;
    while (j + 1 < rev.length && ltr(rev[j + 1])) j += 1;
    out.push(...rev.slice(i, j + 1).reverse());
    i = j + 1;
  }
  return out;
}

// ------------------------------------------------------------------ tests

test('a ToUnicode CMap: bfchar, bfrange with an array, and a running bfrange', () => {
  const { widths, map } = parseCMap(`1 begincodespacerange <00> <ff> endcodespacerange
1 beginbfchar <01> <0627> endbfchar
2 beginbfrange <02> <03> [<0628> <06440627>] <10> <12> <0030> endbfrange`);
  assert.deepEqual(widths, [1]);
  assert.equal(map.get(1), 'ا');
  assert.equal(map.get(3), 'لا');
  assert.equal(map.get(0x12), '2');
});

test('visual-order Arabic comes back in reading order, numbers and Latin words kept', () => {
  assert.equal(toReadingOrder(reverseKeepingLtr(LINE1)), LINE1.join(''));
  assert.equal(toReadingOrder(reverseKeepingLtr([...'نعمل ', ...'survey', ...' على'])), 'نعمل survey على');
});

for (const packed of [false, true]) {
  test(`a PDF's text layer is read${packed ? ' from a compressed object stream' : ''}`, () => {
    const text = pdfText(arabicPdf({ packed }));
    assert.ok(text, 'no text came back');
    assert.ok(text.includes('بتاخد ٤٠ دقيقة ولاقينا'), text);
    assert.ok(text.includes('سألنا 3 صيدليات'), text);
    assert.ok(text.includes('Next step (survey): 20 pharmacies'), text);
    assert.ok(isInFileText('بتاخد ٤٠ دقيقة', text));
    assert.ok(!isInFileText('بتاخد ٥٠ دقيقة', text));
  });
}

test('a PDF made by LibreOffice: real quotes are found, a made-up one is not', () => {
  const text = pdfText(new Uint8Array(readFileSync(new URL('./fixtures/arabic-libreoffice.pdf', import.meta.url))));
  assert.ok(text);
  for (const quote of [
    'الصيدليات الفردية في الإسكندرية بتستنى ٤٠ دقيقة',
    'سألنا 3 صيدليات في نوفمبر',
    'نعمل survey على 20 صيدلية قبل 15 يناير',
    'المشكله: الصيدليات الفرديه', // taa marbuta written as haa, and the colon
  ]) assert.ok(isInFileText(quote, text), quote);
  for (const quote of ['سألنا 30 صيدلية في القاهرة', 'بتستنى ساعتين', 'نعمل survey على 200 صيدلية']) {
    assert.ok(!isInFileText(quote, text), quote);
  }
});

test('more real files: an RTL page (LibreOffice) and ASCII85-wrapped streams (ReportLab)', () => {
  const read = (name) => pdfText(new Uint8Array(readFileSync(new URL(`./fixtures/${name}`, import.meta.url)))) ?? '';
  const rtl = read('arabic-rtl-libreoffice.pdf');
  assert.ok(isInFileText('الصيدليات الفردية في الإسكندرية بتستنى 40 دقيقة عشان تأكد طلبية واحدة', rtl));
  assert.ok(isInFileText('هنكلم 20 صيدلية في سموحة قبل 15 يناير', rtl));
  assert.ok(isInFileText('الـ WhatsApp ordering', rtl));
  assert.ok(!isInFileText('هنكلم 50 صيدلية', rtl));
  const rl = read('arabic-reportlab.pdf');
  assert.ok(isInFileText('سألنا 12 عيادة أسنان في مدينة نصر', rl));
  assert.ok(isInFileText('Interviewed 12 dental clinics', rl));
  assert.ok(!isInFileText('سألنا 15 عيادة', rl));
});

test('a scan (no text layer), a broken file and an unknown filter give no text', () => {
  const scan = pdfFile([
    [1, '<< /Type /Catalog /Pages 2 0 R >>'],
    [2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>'],
    [3, '<< /Type /Page /Parent 2 0 R /Contents 4 0 R /Resources << /XObject << /Im1 5 0 R >> >> >>'],
    [4, '<< /Length LEN >>', Buffer.from('q 600 0 0 800 0 0 cm /Im1 Do Q')],
    [5, '<< /Type /XObject /Subtype /Image /Width 1 /Height 1 /Length LEN /Filter /DCTDecode >>', Buffer.from([0xff, 0xd8, 0xff, 0xd9])],
  ], 1);
  assert.equal(pdfText(scan), null);
  assert.equal(pdfText(new Uint8Array(Buffer.from('%PDF-1.4\n1 0 obj << /Type /Catalog'))), null);
  const lzw = pdfFile([
    [1, '<< /Type /Catalog /Pages 2 0 R >>'],
    [2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>'],
    [3, '<< /Type /Page /Parent 2 0 R /Contents 4 0 R >>'],
    [4, '<< /Length LEN /Filter /LZWDecode >>', Buffer.from('garbage')],
  ], 1);
  assert.equal(pdfText(lzw), null);
});

test('prepareAttachment keeps the PDF text layer for checking only', () => {
  const a = prepareAttachment({ name: 'plan.pdf', mimeType: 'application/pdf', bytes: arabicPdf({ packed: true }) }, DEFAULT_LIMITS);
  assert.equal(a.kind, 'document');
  assert.ok(a.block);
  assert.ok(a.text?.includes('سألنا 3 صيدليات'));
});

// ---------------------------------------------- checked and unchecked quotes

const criteria = [
  { id: 'c1', key: 'numbers', label: 'الأرقام', weight: 50, maxScore: 10, requiredEvidence: 'رقم', passAt: 6, rules: [] },
  { id: 'c2', key: 'next', label: 'الخطوة', weight: 50, maxScore: 10, requiredEvidence: 'خطوة', passAt: 6, rules: [] },
];
const submission = { id: 's1', version: 1, summary: 'الملف مرفق', body: '', fileName: 'plan.pdf' };
const reply = (items) => JSON.stringify({ criteria: items });
const pdfWithText = { name: 'plan.pdf', mimeType: 'application/pdf', sizeBytes: 9, kind: 'document', pages: 1, truncated: false, note: null,
  block: { type: 'document', mediaType: 'application/pdf', data: 'JVBERi0=' }, text: 'سألنا 3 صيدليات في نوفمبر\nNext step: survey 20' };

test('a PDF quote found in its text is checked; one that is not is unverified and left out of the score', () => {
  const out = parseGrading(reply([
    { key: 'numbers', status: 'scored', score: 8, evidence: 'سألنا ٣ صيدليات في نوفمبر', source: 'attachment', reason: 'ر' },
    { key: 'next', status: 'scored', score: 9, evidence: 'هنكلم ٢٠٠ صيدلية الأسبوع الجاي', source: 'attachment', reason: 'ر' },
  ]), { submission, criteria }, pdfWithText);
  assert.equal(out[0].evidenceSource, 'file_text');
  assert.equal(out[1].evidenceSource, 'file');
  assert.equal(out[1].status, 'scored');
  const score = scoreRubric(out);
  assert.equal(score.score10, 8);
  assert.equal(score.coverage, 0.5);

  // An image (or a scan) has no text, so every quote from it is unverified.
  const image = { ...pdfWithText, kind: 'image', text: null, block: { type: 'image', mediaType: 'image/png', data: 'iVBO' } };
  const fromImage = parseGrading(reply([
    { key: 'numbers', status: 'scored', score: 8, evidence: 'سألنا 3 صيدليات في نوفمبر', source: 'attachment', reason: 'ر' },
    { key: 'next', status: 'insufficient_evidence', score: null, evidence: null, source: 'text', reason: 'ر' },
  ]), { submission, criteria }, image);
  assert.equal(fromImage[0].evidenceSource, 'file');
  assert.equal(scoreRubric(fromImage).score10, null);
});

test('the student coach treats an unverified quote as missing', async () => {
  const model = async () => ({
    text: reply([
      { key: 'numbers', status: 'scored', score: 8, evidence: 'سألنا 3 صيدليات في نوفمبر', source: 'attachment', reason: 'ر' },
      { key: 'next', status: 'scored', score: 7, evidence: 'هنعمل survey على 500', source: 'attachment', reason: 'ر' },
    ]),
    model: 'claude-opus-5-5', requestedModel: 'claude-opus-5-5', stopReason: 'end_turn',
    usage: { inputTokens: 10, outputTokens: 10, cacheReadTokens: 0, cacheWriteTokens: 0 }, raw: {},
  });
  const coachCtx = { submission, task: { id: 't', title: 'ت', brief: 'ب', week: 1, position: 1 }, track: { id: 'tr', name: 'م' }, criteria };
  const run = await runCoachFeedback(coachCtx, model, Date.now, pdfWithText);
  assert.equal(run.criteria[0].evidenceSource, 'file_text');
  assert.equal(run.criteria[1].status, 'insufficient_evidence');
  assert.equal(run.criteria[1].evidence, null);
  assert.equal(run.score10, 8);
});
