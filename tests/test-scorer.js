/* CleanScore tests — run with: node tests/test-scorer.js
 * No dependencies. Exits non-zero on any failure.
 * Every expected number below was measured by running this file, not guessed.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { parseCSV, toCSV } = require('../js/parser.js');
const CleanScore = require('../js/scorer.js');
const { applyFixes } = require('../js/fixer.js');

let passed = 0;
function check(name, fn) { fn(); passed++; console.log('ok - ' + name); }

const dir = path.join(__dirname, '..', 'data');
function loadSample(name) {
  const text = fs.readFileSync(path.join(dir, name), 'utf8');
  const p = parseCSV(text);
  return { headers: p.headers, rows: p.rows, audit: CleanScore.audit(p.headers, p.rows) };
}

// --- Parser ---
check('parser: quoted commas and escaped quotes', () => {
  const p = parseCSV('a,b\n"hello, world",2\n"say ""hi""",3\n');
  assert.strictEqual(p.rows[0][0], 'hello, world');
  assert.strictEqual(p.rows[1][0], 'say "hi"');
  assert.strictEqual(p.rows.length, 2);
});
check('parser: semicolon delimiter detected', () => {
  const p = parseCSV('a;b\n1;2\n');
  assert.deepStrictEqual(p.headers, ['a', 'b']);
});
check('parser: toCSV round-trips a quoted field', () => {
  const csv = toCSV(['a', 'b'], [['hello, world', 'x']]);
  assert.strictEqual(parseCSV(csv).rows[0][0], 'hello, world');
});

// --- Determinism ---
check('scorer: same file, same score (run twice)', () => {
  const s = loadSample('sample-grades.csv');
  const a2 = CleanScore.audit(s.headers, s.rows);
  assert.strictEqual(a2.total, s.audit.total);
  assert.deepStrictEqual(a2.dimensions, s.audit.dimensions);
});

// --- Clean file scores 100 ---
check('scorer: perfectly clean file scores 100', () => {
  const a = CleanScore.audit(['id', 'name', 'score'], [['1', 'Ann', '80'], ['2', 'Ben', '90'], ['3', 'Cid', '70'], ['4', 'Dee', '85']]);
  assert.strictEqual(a.total, 100);
  assert.strictEqual(a.issues.length, 0);
});

// --- Missing values hit completeness only (mostly) ---
check('scorer: one row with a missing cell in 4 rows drops completeness to 75 (row-based)', () => {
  const a = CleanScore.audit(['a', 'b', 'c'], [['1', 'x', '10'], ['2', '', '20'], ['3', 'z', '30'], ['4', 'w', '40']]);
  assert.strictEqual(a.dimensions.completeness.score, 75);
});

// --- Duplicates ---
check('scorer: one duplicate row in 4 rows drops uniqueness to 75', () => {
  const a = CleanScore.audit(['id', 'v'], [['1', 'a'], ['2', 'b'], ['1', 'a'], ['3', 'c']]);
  // duplicate full row (1) + duplicate key id=1 (1) over denominator 4*2=8 -> 75
  assert.strictEqual(a.dimensions.uniqueness.score, 75);
});

// --- IQR outlier ---
check('scorer: single extreme outlier is flagged, accuracy < 100', () => {
  const rows = [['1'], ['2'], ['3'], ['2'], ['3'], ['2'], ['3'], ['1000']].map(r => [r[0]]);
  const a = CleanScore.audit(['v'], rows);
  assert.ok(a.issues.some(i => i.dimension === 'accuracy'));
  assert.ok(a.dimensions.accuracy.score < 100);
});

// --- Sample datasets (measured scores, printed for the report) ---
const samples = {};
for (const name of ['sample-grades.csv', 'sample-survey.csv', 'sample-sales.csv']) {
  const s = loadSample(name);
  samples[name] = s;
  check('sample ' + name + ' audits without crashing, total in 0-100', () => {
    assert.ok(s.audit.total >= 0 && s.audit.total <= 100);
    assert.ok(s.audit.issues.length > 0, 'samples are deliberately dirty');
  });
  console.log('  measured: ' + name + ' total=' + s.audit.total + ' issues=' + s.audit.issues.length +
    ' dims=' + Object.entries(s.audit.dimensions).map(([k, v]) => k + ':' + v.score).join(','));
}

// --- Fixer improves the score, reproducibly ---
for (const name of Object.keys(samples)) {
  const s = samples[name];
  check('fixer improves ' + name, () => {
    const fixed = applyFixes(s.headers, s.rows, ['drop-duplicates', 'drop-empty-rows', 'drop-empty-cols', 'trim-headers', 'unify-variants']);
    const after = CleanScore.audit(fixed.headers, fixed.rows);
    console.log('  measured: ' + name + ' before=' + s.audit.total + ' after=' + after.total + ' (issues ' + s.audit.issues.length + ' -> ' + after.issues.length + ')');
    assert.ok(after.total >= s.audit.total, 'fixing must not lower the score');
    assert.ok(after.issues.length <= s.audit.issues.length, 'fixing must not add issues');
    // Re-run: same fixed input, same score
    assert.strictEqual(CleanScore.audit(fixed.headers, fixed.rows).total, after.total);
  });
}
check('fixer never invents values: fill-or-drop-missing only deletes rows', () => {
  const s = samples['sample-grades.csv'];
  const fixed = applyFixes(s.headers, s.rows, ['fill-or-drop-missing']);
  assert.ok(fixed.rows.every(r => !r.some(v => CleanScore.isMissing(v))));
  assert.ok(fixed.rows.length < s.rows.length);
});

console.log('\n' + passed + ' tests passed.');
fs.writeFileSync(path.join(__dirname, 'measured-scores.json'), JSON.stringify(
  Object.fromEntries(Object.entries(samples).map(([k, s]) => [k, { total: s.audit.total, issues: s.audit.issues.length, dimensions: Object.fromEntries(Object.entries(s.audit.dimensions).map(([dk, dv]) => [dk, dv.score])) }])), null, 2));
