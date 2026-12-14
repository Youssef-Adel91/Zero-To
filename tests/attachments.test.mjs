// The model reads the student's attached file. These tests cover how each
// kind of file is prepared, what the prompt and the request carry, and how a
// quote from the file is checked.
// Run: npm run test:grading
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deflateRawSync, crc32 } from 'node:zlib';
import { prepareAttachment, pdfPageCount, DEFAULT_LIMITS, limitsFromEnv } from '../lib/grading/attachments.ts';
import { buildPrompt, parseGrading, runGrading, outputSchema } from '../lib/grading/core.ts';
import { userContent } from '../lib/grading/model.ts';

const enc = new TextEncoder();

// ------------------------------------------------------------- fixtures

function pdf(pages, extra = '') {
  const kids = Array.from({ length: pages }, (_, i) => `${i + 3} 0 R`).join(' ');
  let body = `%PDF-1.4\n1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n2 0 obj << /Type /Pages /Kids [${kids}] /Count ${pages} >> endobj\n`;
  for (let i = 0; i < pages; i += 1) body += `${i + 3} 0 obj << /Type /Page /Parent 2 0 R >> endobj\n`;
  return enc.encode(`${body}${extra}trailer << /Root 1 0 R >>\n%%EOF`);
}

function png(width, height) {
  const b = new Uint8Array(33);
  b.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]);
  const dv = new DataView(b.buffer);
  dv.setUint32(16, width);
  dv.setUint32(20, height);
  return b;
}

function jpeg(width, height) {
  // SOI, an APP0 segment, then SOF0 with the size.
  const app0 = [0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0];
  const sof = [0xff, 0xc0, 0x00, 0x11, 0x08, height >> 8, height & 0xff, width >> 8, width & 0xff, 3, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1];
  return new Uint8Array([0xff, 0xd8, ...app0, ...sof, 0xff, 0xd9]);
}

/** A real zip file (deflated entries) from a name -> text map. */
function zip(files) {
  const locals = [];
  const central = [];
  let offset = 0;
  for (const [name, text] of Object.entries(files)) {
    const raw = enc.encode(text);
    const data = deflateRawSync(raw);
    const nameBytes = enc.encode(name);
    const local = new Uint8Array(30 + nameBytes.length + data.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true); lv.setUint16(4, 20, true); lv.setUint16(8, 8, true);
    lv.setUint32(14, crc32(raw), true); lv.setUint32(18, data.length, true); lv.setUint32(22, raw.length, true);
    lv.setUint16(26, nameBytes.length, true);
    local.set(nameBytes, 30); local.set(data, 30 + nameBytes.length);
    const entry = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(entry.buffer);
    cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true); cv.setUint16(10, 8, true);
    cv.setUint32(16, crc32(raw), true); cv.setUint32(20, data.length, true); cv.setUint32(24, raw.length, true);
    cv.setUint16(28, nameBytes.length, true); cv.setUint32(42, offset, true);
    entry.set(nameBytes, 46);
    locals.push(local); central.push(entry);
    offset += local.length;
  }
  const cdSize = central.reduce((n, e) => n + e.length, 0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, central.length, true); ev.setUint16(10, central.length, true);
  ev.setUint32(12, cdSize, true); ev.setUint32(16, offset, true);
  const out = new Uint8Array(offset + cdSize + 22);
  let p = 0;
  for (const part of [...locals, ...central, end]) { out.set(part, p); p += part.length; }
  return out;
}

const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const PPTX = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';

// -------------------------------------------------------------- prepare

test('a PDF goes as a document block, with its page count', () => {
  const bytes = pdf(3);
  const a = prepareAttachment({ name: 'work.pdf', mimeType: 'application/pdf', bytes });
  assert.equal(a.kind, 'document');
  assert.equal(a.pages, 3);
  assert.equal(a.block.mediaType, 'application/pdf');
  assert.deepEqual(new Uint8Array(Buffer.from(a.block.data, 'base64')), bytes);
  assert.equal(pdfPageCount(pdf(12)), 12);
});

test('a PDF over the page cap, or locked with a password, is not sent', () => {
  const long = prepareAttachment({ name: 'long.pdf', mimeType: 'application/pdf', bytes: pdf(5) }, { ...DEFAULT_LIMITS, maxPdfPages: 4 });
  assert.equal(long.kind, 'unreadable');
  assert.equal(long.block, null);
  assert.match(long.note, /5/);
  const locked = prepareAttachment({ name: 'locked.pdf', mimeType: 'application/pdf', bytes: pdf(1, '/Encrypt 9 0 R\n') });
  assert.equal(locked.kind, 'unreadable');
  assert.equal(limitsFromEnv({ ZT_MAX_PDF_PAGES: '12' }).maxPdfPages, 12);
  assert.equal(limitsFromEnv({ ZT_MAX_PDF_PAGES: 'x' }).maxPdfPages, DEFAULT_LIMITS.maxPdfPages);
});

test('images go as image blocks, typed by their bytes; too big or too wide is refused', () => {
  const p = prepareAttachment({ name: 'chart.png', mimeType: 'image/jpeg', bytes: png(800, 600) });
  assert.equal(p.kind, 'image');
  assert.equal(p.block.mediaType, 'image/png');
  const j = prepareAttachment({ name: 'photo.jpg', mimeType: 'image/jpeg', bytes: jpeg(1200, 900) });
  assert.equal(j.kind, 'image');
  assert.equal(prepareAttachment({ name: 'wide.png', mimeType: 'image/png', bytes: png(9000, 10) }).kind, 'unreadable');
  const heavy = prepareAttachment({ name: 'big.png', mimeType: 'image/png', bytes: png(10, 10) }, { ...DEFAULT_LIMITS, maxImageBytes: 20 });
  assert.equal(heavy.kind, 'unreadable');
});

test('Word text comes out in order, paragraphs on their own lines', () => {
  const xml = '<w:document><w:body><w:p><w:r><w:t>الخسارة </w:t></w:r><w:r><w:t xml:space="preserve">12 ميعاد &amp; أكتر</w:t></w:r></w:p>'
    + '<w:p><w:r><w:t>Next step: call 10 clinics</w:t></w:r></w:p></w:body></w:document>';
  const a = prepareAttachment({ name: 'draft.docx', mimeType: DOCX, bytes: zip({ '[Content_Types].xml': '<x/>', 'word/document.xml': xml }) });
  assert.equal(a.kind, 'text');
  assert.equal(a.text, 'الخسارة 12 ميعاد & أكتر\nNext step: call 10 clinics');
  assert.equal(a.block, null);
});

test('Excel cells come out row by row, shared strings and numbers alike', () => {
  const a = prepareAttachment({ name: 'data.xlsx', mimeType: XLSX, bytes: zip({
    'xl/workbook.xml': '<workbook/>',
    'xl/sharedStrings.xml': '<sst><si><t>العيادة</t></si><si><t>مواعيد ملغية</t></si><si><r><t>مدينة </t></r><r><t>نصر</t></r></si></sst>',
    'xl/worksheets/sheet1.xml': '<sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c></row>'
      + '<row r="2"><c r="A2" t="s"><v>2</v></c><c r="B2"><v>14</v></c></row></sheetData>',
  }) });
  assert.equal(a.kind, 'text');
  assert.equal(a.text, '[ورقة 1]\nالعيادة\tمواعيد ملغية\nمدينة نصر\t14');
  assert.equal(a.pages, 1);
});

test('PowerPoint slides come out in slide order', () => {
  const slide = (t) => `<p:sld><a:p><a:r><a:t>${t}</a:t></a:r></a:p></p:sld>`;
  const a = prepareAttachment({ name: 'deck.pptx', mimeType: PPTX, bytes: zip({
    'ppt/presentation.xml': '<p/>',
    'ppt/slides/slide10.xml': slide('العاشرة'),
    'ppt/slides/slide2.xml': slide('التانية'),
    'ppt/slides/slide1.xml': slide('الأولى'),
  }) });
  assert.equal(a.pages, 3);
  assert.ok(a.text.indexOf('الأولى') < a.text.indexOf('التانية') && a.text.indexOf('التانية') < a.text.indexOf('العاشرة'));
});

test('text and CSV files are read; long text is cut and marked', () => {
  const csv = prepareAttachment({ name: 'x.csv', mimeType: 'text/csv', bytes: enc.encode('﻿a,b\r\n1,2\r\n') });
  assert.equal(csv.text, 'a,b\n1,2');
  const long = prepareAttachment({ name: 'x.txt', mimeType: 'text/plain', bytes: enc.encode('ا'.repeat(100)) }, { ...DEFAULT_LIMITS, maxTextChars: 10 });
  assert.equal(long.text.length, 10);
  assert.equal(long.truncated, true);
});

test('files that can\'t be read say why, and never throw', () => {
  const xls = new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, 0, 0]);
  assert.match(prepareAttachment({ name: 'old.xls', mimeType: 'application/vnd.ms-excel', bytes: xls }).note, /xlsx/);
  assert.equal(prepareAttachment({ name: 'x.docx', mimeType: DOCX, bytes: new Uint8Array([0x50, 0x4b, 3, 4, 1, 2, 3]) }).kind, 'unreadable');
  assert.equal(prepareAttachment({ name: 'empty.pdf', mimeType: 'application/pdf', bytes: new Uint8Array() }).kind, 'unreadable');
  assert.equal(prepareAttachment({ name: 'a.bin', mimeType: 'application/octet-stream', bytes: new Uint8Array([1, 2, 0, 4]) }).kind, 'unreadable');
  // A zip that unpacks past the budget is refused, not inflated.
  const bomb = zip({ 'word/document.xml': `<w:p><w:t>${'ا'.repeat(50_000)}</w:t></w:p>` });
  const a = prepareAttachment({ name: 'bomb.docx', mimeType: DOCX, bytes: bomb }, { ...DEFAULT_LIMITS, maxUnzippedBytes: 1000 });
  assert.equal(a.kind, 'unreadable');
});

// ------------------------------------------------------ prompt and checks

const criteria = [
  { id: 'c1', key: 'numbers', label: 'الأرقام', weight: 50, maxScore: 10, requiredEvidence: 'رقم', passAt: 6, rules: [] },
  { id: 'c2', key: 'next', label: 'الخطوة الجاية', weight: 50, maxScore: 10, requiredEvidence: 'خطوة', passAt: 6, rules: [] },
];
const ctx = {
  submission: { id: 's1', version: 1, summary: 'شوف الملف المرفق', body: '', fileName: 'work.docx' },
  task: { id: 't1', title: 'المشكلة', brief: 'اكتبها بالأرقام', week: 1, position: 1 },
  track: { id: 'tr', name: 'مسار' },
  criteria,
  material: [],
  reference: { id: 'r1', body: 'مرجع' },
};
const textFile = { name: 'work.docx', mimeType: DOCX, sizeBytes: 100, kind: 'text', block: null,
  text: 'الخسارة 12 ميعاد في الأسبوع', pages: null, truncated: false, note: null };
const pdfFile = { name: 'work.pdf', mimeType: 'application/pdf', sizeBytes: 9, kind: 'document',
  block: { type: 'document', mediaType: 'application/pdf', data: 'JVBERi0xLjQ=' }, text: null, pages: 2, truncated: false, note: null };

const reply = (items) => JSON.stringify({ criteria: items });

test('the prompt carries extracted file text, names a PDF, and says when a file wasn\'t read', () => {
  assert.match(buildPrompt(ctx, [], textFile).user, /<attached_file>\nwork\.docx\n\nالخسارة 12 ميعاد/);
  assert.match(buildPrompt(ctx, [], pdfFile).user, /included above as a PDF document/);
  const unread = buildPrompt(ctx, [], { ...textFile, kind: 'unreadable', text: null, note: 'الملف بايظ' }).user;
  assert.match(unread, /could not be read: الملف بايظ/);
  assert.match(buildPrompt(ctx, [], null).user, /could not be read\. Grade only/);
  assert.ok(!buildPrompt({ ...ctx, submission: { ...ctx.submission, fileName: null } }, [], null).user.includes('attached'));
  assert.deepEqual(outputSchema(criteria).properties.criteria.items.properties.source.enum, ['text', 'attachment']);
});

test('a quote from the file text is checked; a PDF quote is kept but marked unchecked', () => {
  const fromDoc = parseGrading(reply([
    { key: 'numbers', status: 'scored', score: 8, evidence: 'الخسارة 12 ميعاد', source: 'attachment', reason: 'ر' },
    { key: 'next', status: 'scored', score: 5, evidence: 'هنكلم 10 عيادات', source: 'attachment', reason: 'ر' },
  ]), ctx, textFile);
  assert.equal(fromDoc[0].evidenceSource, 'file_text');
  assert.equal(fromDoc[1].status, 'insufficient_evidence'); // not in the file text: made up

  const fromPdf = parseGrading(reply([
    { key: 'numbers', status: 'scored', score: 8, evidence: 'الخسارة 12 ميعاد', source: 'attachment', reason: 'ر' },
    { key: 'next', status: 'scored', score: 5, evidence: 'شوف الملف', source: 'attachment', reason: 'ر' },
  ]), ctx, pdfFile);
  assert.equal(fromPdf[0].evidenceSource, 'file');
  assert.equal(fromPdf[1].evidenceSource, 'text'); // really in the typed text, whatever the model said

  const noFile = parseGrading(reply([
    { key: 'numbers', status: 'scored', score: 8, evidence: 'الخسارة 12 ميعاد', source: 'attachment', reason: 'ر' },
    { key: 'next', status: 'insufficient_evidence', score: null, evidence: null, source: 'text', reason: 'ر' },
  ]), ctx, null);
  assert.equal(noFile[0].status, 'insufficient_evidence');
  assert.equal(noFile[1].evidenceSource, null);
});

test('a run sends the PDF block, logs what was attached, and stores no bytes', async () => {
  const seen = [];
  const model = async (request) => {
    seen.push(request);
    return {
      text: reply([
        { key: 'numbers', status: 'scored', score: 8, evidence: 'الخسارة 12 ميعاد', source: 'attachment', reason: 'ر' },
        { key: 'next', status: 'insufficient_evidence', score: null, evidence: null, source: 'text', reason: 'ر' },
      ]),
      model: 'claude-opus-5-5', requestedModel: 'claude-opus-5-5', stopReason: 'end_turn',
      usage: { inputTokens: 3000, outputTokens: 200, cacheReadTokens: 0, cacheWriteTokens: 0 }, raw: {},
    };
  };
  const run = await runGrading(ctx, model, Date.now, pdfFile);
  assert.deepEqual(seen[0].attachments, [pdfFile.block]);
  assert.equal(run.status, 'ok');
  assert.equal(run.criteria[0].evidenceSource, 'file');
  assert.deepEqual(run.attachment, { name: 'work.pdf', mimeType: 'application/pdf', sizeBytes: 9, kind: 'document', pages: 2, textChars: null, truncated: false, note: null });
  assert.ok(!JSON.stringify(run).includes(pdfFile.block.data));

  const none = await runGrading({ ...ctx, submission: { ...ctx.submission, fileName: null } }, model);
  assert.equal(none.attachment, null);
  assert.equal(seen[1].attachments, undefined);
  const missing = await runGrading(ctx, model);
  assert.equal(missing.attachment.kind, 'unreadable');
});

test('the API request puts the file block before the prompt text', () => {
  const pdfContent = userContent({ system: 's', user: 'prompt', schema: {}, attachments: [pdfFile.block] });
  assert.equal(pdfContent[0].type, 'document');
  assert.equal(pdfContent[0].source.media_type, 'application/pdf');
  assert.deepEqual(pdfContent[1], { type: 'text', text: 'prompt' });
  const image = userContent({ system: 's', user: 'p', schema: {}, attachments: [{ type: 'image', mediaType: 'image/png', data: 'AA==' }] });
  assert.equal(image[0].source.media_type, 'image/png');
  assert.equal(userContent({ system: 's', user: 'only text', schema: {} }), 'only text');
});
