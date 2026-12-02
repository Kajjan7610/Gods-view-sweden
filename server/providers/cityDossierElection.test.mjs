// Valmyndigheten's municipal election workbook: the two municipality sheets
// read straight from the xlsx zip, shares among the parties' votes.
import assert from 'node:assert/strict';
import test from 'node:test';
import { deflateRawSync } from 'node:zlib';
import {
  createElectionResults,
  electionByMunicipality,
  parseElectionWorkbook,
  sheetPaths,
} from './cityDossierElection.js';

/** A minimal zip (deflated entries) built for the test. */
function zip(files) {
  const encoder = new TextEncoder();
  const locals = [];
  const central = [];
  let offset = 0;
  for (const [name, text] of Object.entries(files)) {
    const nameBytes = encoder.encode(name);
    const raw = encoder.encode(text);
    const data = deflateRawSync(raw);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(8, 8);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(raw.length, 22);
    local.writeUInt16LE(nameBytes.length, 26);
    locals.push(local, nameBytes, data);
    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50, 0);
    entry.writeUInt16LE(8, 10);
    entry.writeUInt32LE(data.length, 20);
    entry.writeUInt32LE(raw.length, 24);
    entry.writeUInt16LE(nameBytes.length, 28);
    entry.writeUInt32LE(offset, 42);
    central.push(entry, nameBytes);
    offset += 30 + nameBytes.length + data.length;
  }
  const directory = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(Object.keys(files).length, 8);
  end.writeUInt16LE(Object.keys(files).length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  return new Uint8Array(Buffer.concat([...locals, directory, end]));
}

const strings = [
  'Valtyp',
  'Kommun',
  'Kommunkod',
  'Arbetarepartiet-Socialdemokraterna',
  'Moderaterna',
  'Skärgårdspartiet',
  'Piratpartiet',
  'Gävle',
  'Värmdö',
  'Valdeltagande (%)',
  // Municipality codes are text in Valmyndigheten's workbook.
  '2180',
  '0120',
];
const cell = (column, value, shared = false) =>
  shared
    ? `<c r="${column}1" t="s"><v>${strings.indexOf(value)}</v></c>`
    : `<c r="${column}1"><v>${value}</v></c>`;
const row = (cells) => `<row>${cells.join('')}</row>`;
const votes = `<sheetData>${[
  row([
    cell('A', 'Valtyp', true),
    cell('B', 'Kommun', true),
    cell('C', 'Kommunkod', true),
    cell('D', 'Arbetarepartiet-Socialdemokraterna', true),
    cell('E', 'Moderaterna', true),
    cell('F', 'Skärgårdspartiet', true),
    cell('G', 'Piratpartiet', true),
  ]),
  row([
    cell('A', 'Kommun', true),
    cell('B', 'Gävle', true),
    cell('C', '2180', true),
    cell('D', 600),
    cell('E', 380),
    cell('G', 20),
  ]),
  row([
    cell('A', 'Kommun', true),
    cell('B', 'Värmdö', true),
    cell('C', '0120', true),
    cell('D', 500),
    cell('E', 450),
    cell('F', 50),
  ]),
].join('')}</sheetData>`;
const turnout = `<sheetData>${[
  row([cell('A', 'Kommunkod', true), cell('B', 'Valdeltagande (%)', true)]),
  row([cell('A', '2180', true), cell('B', 0.8286)]),
].join('')}</sheetData>`;

const workbook = zip({
  'xl/workbook.xml':
    '<workbook><sheets><sheet name="Information" r:id="rId1"/><sheet name="Antal_kommun" r:id="rId3"/><sheet name="Valdeltagande_kommun" r:id="rId9"/></sheets></workbook>',
  'xl/_rels/workbook.xml.rels':
    '<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/><Relationship Id="rId3" Target="worksheets/sheet3.xml"/><Relationship Id="rId9" Target="worksheets/sheet9.xml"/></Relationships>',
  'xl/sharedStrings.xml': `<sst>${strings.map((t) => `<si><t>${t}</t></si>`).join('')}</sst>`,
  'xl/worksheets/sheet1.xml': '<worksheet/>',
  'xl/worksheets/sheet3.xml': `<worksheet>${votes}</worksheet>`,
  'xl/worksheets/sheet9.xml': `<worksheet>${turnout}</worksheet>`,
});

test('sheet names lead to their parts', () => {
  assert.deepEqual(
    [
      ...sheetPaths(
        '<sheet name="Antal_kommun" r:id="rId3"/>',
        '<Relationship Id="rId3" Target="worksheets/sheet3.xml"/>',
      ),
    ],
    [['Antal_kommun', 'xl/worksheets/sheet3.xml']],
  );
});

test('the workbook gives shares per municipality, local parties named from 3 %', () => {
  const results = parseElectionWorkbook(workbook);
  assert.deepEqual(results['2180'], {
    year: 2026,
    turnout: 82.86,
    parties: [
      { party: 'S', share: 60 },
      { party: 'M', share: 38 },
      { party: 'other', share: 2 },
    ],
  });
  assert.deepEqual(results['0120'].parties, [
    { party: 'S', share: 50 },
    { party: 'M', share: 45 },
    { party: 'local', name: 'Skärgårdspartiet', share: 5 },
  ]);
  assert.equal(results['0120'].turnout, null);
  assert.deepEqual(electionByMunicipality([{ Kommunkod: 'x' }], []), {});
});

test('the results are fetched once through the raw-data page', async () => {
  const urls = [];
  const election = createElectionResults({
    cacheFile: null,
    fetchImpl: async (url) => {
      urls.push(url);
      if (url.endsWith('radata-val-2026'))
        return new Response(
          '<a href="/download/18.1/2/roster-per-distrikt-slutligt-antal-roster-inklusive-totalt-valdeltagande-kommunvalen-2026.xlsx">x</a>',
        );
      return new Response(workbook);
    },
  });
  assert.equal((await election.forMunicipality('2180')).parties[0].share, 60);
  assert.equal(await election.forMunicipality('9999'), null);
  assert.equal(urls.length, 2);
  assert.match(
    urls[1],
    /^https:\/\/www\.val\.se\/download\/18\.1\/2\/.*kommunvalen-2026\.xlsx$/,
  );
});

import * as fsMore from 'node:fs/promises';
import * as osMore from 'node:os';
import * as pathMore from 'node:path';
import {
  createElectionResults as resultsFrom,
  electionByMunicipality as tableOf,
} from './cityDossierElection.js';

test('an empty turnout cell is no turnout, never 0 %', () => {
  const votes = [{ Kommunkod: '2180', Kommun: 'Gävle', 'Lokala partiet': 100 }];
  const turnout = (cell) =>
    tableOf(votes, [{ Kommunkod: '2180', 'Valdeltagande (%)': cell }])['2180']
      .turnout;
  assert.equal(turnout(0.8298), 82.98);
  for (const empty of [null, '', '  ', undefined])
    assert.equal(turnout(empty), null);
});

test('val.se is not waited for for ever', async () => {
  const election = resultsFrom({
    cacheFile: null,
    timeoutMs: 20,
    fetchImpl: (url, { signal }) =>
      new Promise((resolve, reject) =>
        signal.addEventListener('abort', () => reject(new Error('aborted'))),
      ),
  });
  await assert.rejects(election.forMunicipality('2180'), /aborted/);
});

test('a kept table that is not the whole country is read again', async (t) => {
  const dir = await fsMore.mkdtemp(pathMore.join(osMore.tmpdir(), 'val-'));
  t.after(() => fsMore.rm(dir, { recursive: true, force: true }));
  const cacheFile = pathMore.join(dir, 'election.json');
  await fsMore.writeFile(cacheFile, '{}');
  const urls = [];
  const election = resultsFrom({
    cacheFile,
    fetchImpl: async (url) => {
      urls.push(url);
      if (url.endsWith('radata-val-2026'))
        return new Response(
          '<a href="/download/18.1/2/roster-per-distrikt-slutligt-antal-roster-inklusive-totalt-valdeltagande-kommunvalen-2026.xlsx">x</a>',
        );
      return new Response(workbook);
    },
  });
  assert.equal((await election.forMunicipality('2180')).parties[0].share, 60);
  assert.equal(urls.length, 2, 'the empty file was not believed');
  assert.equal(
    await fsMore.readFile(cacheFile, 'utf8'),
    '{}',
    'a handful of municipalities is not kept as the country',
  );
});

/** A raw-data page linking the workbook. */
const RAW_PAGE =
  '<a href="/download/18.1/2/roster-per-distrikt-slutligt-antal-roster-inklusive-totalt-valdeltagande-kommunvalen-2026.xlsx">x</a>';

test('a failed read leaves val.se alone for half an hour, then asks again', async () => {
  let clock = Date.parse('2026-12-02T10:00:00Z');
  const urls = [];
  let down = true;
  const election = resultsFrom({
    cacheFile: null,
    now: () => clock,
    fetchImpl: async (url) => {
      urls.push(url);
      if (down) return new Response('busy', { status: 503 });
      if (url.endsWith('radata-val-2026')) return new Response(RAW_PAGE);
      return new Response(workbook);
    },
  });
  await assert.rejects(election.forMunicipality('2180'), /val\.se HTTP 503/);
  down = false;
  clock += 29 * 60_000;
  for (let i = 0; i < 3; i++)
    await assert.rejects(election.forMunicipality('2180'), /a moment ago/);
  assert.equal(urls.length, 1, 'no retry storm');
  clock += 2 * 60_000;
  assert.equal((await election.forMunicipality('2180')).parties[0].share, 60);
  assert.equal(urls.length, 3);
});

test('the raw-data page is read with a User-Agent and only so far', async () => {
  const asked = [];
  const election = resultsFrom({
    cacheFile: null,
    fetchImpl: async (url, init) => {
      asked.push(init?.headers?.['User-Agent']);
      // A page far larger than the link needs, sent without a length.
      const chunk = new TextEncoder().encode('x'.repeat(1024 * 1024));
      let sent = 0;
      return new Response(
        new ReadableStream({
          pull(controller) {
            if (sent++ < 64) controller.enqueue(chunk);
            else controller.close();
          },
        }),
      );
    },
  });
  await assert.rejects(election.forMunicipality('2180'), (error) => {
    assert.equal(error.code, 'RESPONSE_TOO_LARGE');
    return true;
  });
  assert.match(asked[0], /^gods-eye-view-election-proxy\/1\.0 \(\+https:/);
});

test('results that cannot be kept on disk are still the answer', async (t) => {
  const dir = await fsMore.mkdtemp(pathMore.join(osMore.tmpdir(), 'val-'));
  t.after(() => fsMore.rm(dir, { recursive: true, force: true }));
  // The whole country: 290 municipalities, so the table is worth keeping.
  const codes = Array.from({ length: 290 }, (_, i) =>
    String(i + 100).padStart(4, '0'),
  );
  const names = ['Kommunkod', 'Moderaterna', 'Valdeltagande (%)', ...codes];
  const text = (value) =>
    `<c r="A1" t="s"><v>${names.indexOf(value)}</v></c>`;
  const number = (value) => `<c r="B1"><v>${value}</v></c>`;
  const country = zip({
    'xl/workbook.xml':
      '<workbook><sheets><sheet name="Antal_kommun" r:id="rId1"/><sheet name="Valdeltagande_kommun" r:id="rId2"/></sheets></workbook>',
    'xl/_rels/workbook.xml.rels':
      '<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Target="worksheets/sheet2.xml"/></Relationships>',
    'xl/sharedStrings.xml': `<sst>${names.map((n) => `<si><t>${n}</t></si>`).join('')}</sst>`,
    'xl/worksheets/sheet1.xml': `<worksheet><sheetData>${[
      row([text('Kommunkod'), text('Moderaterna').replace('A1', 'B1')]),
      ...codes.map((code) => row([text(code), number(100)])),
    ].join('')}</sheetData></worksheet>`,
    'xl/worksheets/sheet2.xml': `<worksheet><sheetData>${[
      row([text('Kommunkod'), text('Valdeltagande (%)').replace('A1', 'B1')]),
      ...codes.map((code) => row([text(code), number(0.8)])),
    ].join('')}</sheetData></worksheet>`,
  });
  // A file where the cache's folder should be: it cannot be written.
  const blocked = pathMore.join(dir, 'blocked');
  await fsMore.writeFile(blocked, '');
  const warnings = [];
  t.mock.method(console, 'warn', (line) => warnings.push(line));
  const election = resultsFrom({
    cacheFile: pathMore.join(blocked, 'election.json'),
    fetchImpl: async (url) =>
      new Response(url.endsWith('radata-val-2026') ? RAW_PAGE : country),
  });
  const kept = await election.forMunicipality('0100');
  assert.equal(kept.parties[0].party, 'M');
  assert.equal(kept.turnout, 80);
  assert.match(warnings.join('\n'), /could not be kept on disk/);
});
