/* CleanScore scoring engine — deterministic, rule-based, reproducible.
 * Same input -> same output, every time. No randomness, no AI, no network.
 * Weights (frozen 2026-11-27): Completeness 25, Uniqueness 20,
 * Consistency 15, Validity 20, Accuracy 10, Conformance 10.
 * Full rules: see README.md "How scoring works" and docs/scoring-rules.md
 * UMD: works in browser (window.CleanScore) and Node (module.exports).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CleanScore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var WEIGHTS = { completeness: 0.25, uniqueness: 0.20, consistency: 0.15, validity: 0.20, accuracy: 0.10, conformance: 0.10 };

  // Values treated as missing (case-insensitive, after trim). Empty string included.
  var PLACEHOLDERS = new Set(['', 'null', 'n/a', 'na', 'none', 'nil', '-', '--', 'n\\a', '#n/a', 'unknown', 'missing']);
  // Synonym normalisation for consistency checks (lower-cased, trimmed input).
  var SYNONYMS = {
    'male': 'male', 'm': 'male', '男': 'male', 'man': 'male', 'boy': 'male',
    'female': 'female', 'f': 'female', '女': 'female', 'woman': 'female', 'girl': 'female',
    'yes': 'yes', 'y': 'yes', '是': 'yes', 'true': 'yes', '1': 'yes',
    'no': 'no', 'n': 'no', '否': 'no', 'false': 'no', '0': 'no'
  };
  // Range rules applied only when the column name matches (documented in README).
  var RANGE_RULES = [
    { re: /score|grade|mark|percent|分数|成绩/, min: 0, max: 100, label: '0–100' },
    { re: /age|年龄/, min: 0, max: 120, label: '0–120' },
    { re: /price|amount|total|价格|金额|总价/, min: 0, max: null, label: '>= 0' },
    { re: /quantity|qty|count|数量/, min: 0, max: null, label: '>= 0' }
  ];

  function isMissing(v) { return v == null || PLACEHOLDERS.has(String(v).trim().toLowerCase()); }
  function trim(v) { return v == null ? '' : String(v); }
  function round1(x) { return Math.round(x * 10) / 10; }
  function clamp(x) { return Math.max(0, Math.min(100, x)); }
  function isNumber(v) { var s = trim(v).trim(); if (s === '') return false; return !isNaN(Number(s)) && isFinite(Number(s)); }
  function parseDate(v) {
    var s = trim(v).trim(); if (!s) return null;
    var d = new Date(s); if (!isNaN(d.getTime())) return d;
    var m = s.match(/^(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})$/);
    if (m) { var d2 = new Date(+m[1], +m[2] - 1, +m[3]); return isNaN(d2.getTime()) ? null : d2; }
    return null;
  }
  function normalise(v) {
    var s = trim(v).trim().toLowerCase();
    return Object.prototype.hasOwnProperty.call(SYNONYMS, s) ? SYNONYMS[s] : s;
  }
  function quartile(sorted, q) {
    if (!sorted.length) return 0;
    var pos = (sorted.length - 1) * q, base = Math.floor(pos), rest = pos - base;
    return sorted[base + 1] !== undefined ? sorted[base] + rest * (sorted[base + 1] - sorted[base]) : sorted[base];
  }
  function guessPkColumn(headers, rows) {
    var best = -1, bestRatio = 0;
    for (var c = 0; c < headers.length; c++) {
      var seen = new Set(), nonMissing = 0;
      for (var r = 0; r < rows.length; r++) { var v = rows[r][c]; if (!isMissing(v)) { nonMissing++; seen.add(trim(v).trim()); } }
      if (!nonMissing) continue;
      var ratio = seen.size / nonMissing;
      var hint = /id|no\.?|number|code|学号|订单|order|student/i.test(headers[c]) ? 0.05 : 0;
      if (ratio + hint > bestRatio + 0.001 && ratio >= 0.8) { bestRatio = ratio + hint; best = c; }
    }
    return best;
  }

  function audit(headers, rows) {
    headers = (headers || []).map(function (h) { return trim(h); });
    rows = (rows || []).map(function (r) { return headers.map(function (_, c) { return trim(r[c] == null ? '' : r[c]); }); });
    var nRows = rows.length, nCols = headers.length;
    var totalCells = nRows * nCols;
    var issues = [];
    function addIssue(dim, severity, column, row, message, suggestion, fix) {
      issues.push({ dimension: dim, severity: severity, column: column, row: row, message: message, suggestion: suggestion, fix: fix || null });
    }

    /* --- Conformance --- */
    var confIssues = 0;
    var seenNames = {};
    headers.forEach(function (h, c) {
      if (h === '') { confIssues++; addIssue('conformance', 'error', c, null, 'Empty column header', 'Give this column a name.', null); }
      else {
        if (seenNames[h] !== undefined) { confIssues++; addIssue('conformance', 'error', c, null, 'Duplicate column name "' + h + '"', 'Rename one of the duplicate columns.', null); }
        seenNames[h] = c;
        if (h !== h.trim() || /[^A-Za-z0-9_\u4e00-\u9fa5]/.test(h)) { confIssues++; addIssue('conformance', 'warning', c, null, 'Column name "' + h + '" contains spaces or special characters', 'Use letters, digits and underscores only.', 'trim-headers'); }
      }
    });
    rows.forEach(function (r, ri) {
      if (r.every(function (v) { return isMissing(v); })) { confIssues++; addIssue('conformance', 'warning', null, ri, 'Row ' + (ri + 2) + ' is completely empty', 'Delete this empty row.', 'drop-empty-rows'); }
    });
    for (var c0 = 0; c0 < nCols; c0++) {
      var allMissing = nRows > 0 && rows.every(function (r) { return isMissing(r[c0]); });
      if (allMissing) { confIssues++; addIssue('conformance', 'warning', c0, null, 'Column "' + headers[c0] + '" is completely empty', 'Delete this empty column.', 'drop-empty-cols'); }
    }
    var confDenom = Math.max(1, nCols + nRows);
    var confScore = nRows === 0 ? 0 : clamp(100 * (1 - confIssues / confDenom));

    /* --- Completeness --- */
    var missing = 0;
    rows.forEach(function (r, ri) { r.forEach(function (v, ci) { if (isMissing(v)) { missing++; addIssue('completeness', 'warning', ci, ri, 'Missing value in "' + headers[ci] + '", row ' + (ri + 2), 'Fill it in, or delete the row if it is unusable.', 'fill-or-drop-missing'); } }); });
    var rowsWithMissing = new Set();
    rows.forEach(function (r, ri) { if (r.some(function (v) { return isMissing(v); })) rowsWithMissing.add(ri); });
    // Row-based: a row counts as incomplete if any cell is missing.
    // (Cell-based rates understate dirt: 2 missing cells in 75 can hide in a 97 score.)
    var compScore = nRows === 0 ? 0 : clamp(100 * (1 - rowsWithMissing.size / nRows));

    /* --- Uniqueness --- */
    var seenRows = {}, dupRows = 0;
    rows.forEach(function (r, ri) {
      var key = JSON.stringify(r.map(function (v) { return trim(v).trim().toLowerCase(); }));
      if (seenRows[key] !== undefined) { dupRows++; addIssue('uniqueness', 'error', null, ri, 'Row ' + (ri + 2) + ' duplicates row ' + (seenRows[key] + 2), 'Delete this duplicate row.', 'drop-duplicates'); }
      else seenRows[key] = ri;
    });
    var pkCol = guessPkColumn(headers, rows), dupPk = 0;
    if (pkCol >= 0) {
      var seenPk = {};
      rows.forEach(function (r, ri) { var v = trim(r[pkCol]).trim(); if (isMissing(v)) return; if (seenPk[v] !== undefined) { dupPk++; addIssue('uniqueness', 'error', pkCol, ri, 'Duplicate key "' + v + '" in "' + headers[pkCol] + '", row ' + (ri + 2), 'Keep one copy and fix or delete the others.', 'drop-duplicates'); } else seenPk[v] = ri; });
    }
    var uniqDenom = nRows * (pkCol >= 0 ? 2 : 1);
    var uniqScore = nRows === 0 ? 0 : clamp(100 * (1 - (dupRows + dupPk) / Math.max(1, uniqDenom)));

    /* --- Consistency --- */
    var inconsistent = 0;
    var rowsInconsistent = new Set();
    for (var c1 = 0; c1 < nCols; c1++) {
      var groups = {};
      rows.forEach(function (r) { var v = r[c1]; if (isMissing(v)) return; var k = normalise(v); (groups[k] = groups[k] || []).push(v); });
      Object.keys(groups).forEach(function (k) {
        var vals = groups[k];
        var distinctRaw = Array.from(new Set(vals.map(function (v) { return trim(v).trim(); })));
        if (distinctRaw.length > 1) {
          var freq = {}; vals.forEach(function (v) { var t = trim(v).trim(); freq[t] = (freq[t] || 0) + 1; });
          var canonical = distinctRaw.slice().sort(function (a, b) { return (freq[b] - freq[a]) || (vals.indexOf(a) - vals.indexOf(b)); })[0];
          rows.forEach(function (r, ri) {
            if (!isMissing(r[c1]) && normalise(r[c1]) === k && trim(r[c1]).trim() !== canonical) {
              inconsistent++;
              rowsInconsistent.add(ri);
              addIssue('consistency', 'warning', c1, ri, '"' + trim(r[c1]).trim() + '" in "' + headers[c1] + '" means the same as "' + canonical + '" (row ' + (ri + 2) + ')', 'Use one spelling: "' + canonical + '".', 'unify-variants');
            }
          });
        }
      });
    }
    var consScore = nRows === 0 ? 0 : clamp(100 * (1 - rowsInconsistent.size / nRows));

    /* --- Validity --- */
    var nonMissing = 0, invalid = 0;
    var rowsInvalid = new Set();
    for (var c2 = 0; c2 < nCols; c2++) {
      var vals2 = rows.map(function (r) { return r[c2]; }).filter(function (v) { return !isMissing(v); });
      if (!vals2.length) continue;
      var numCount = vals2.filter(isNumber).length, dateCount = vals2.filter(function (v) { return parseDate(v) !== null; }).length;
      var type = numCount / vals2.length >= 0.8 ? 'number' : (dateCount / vals2.length >= 0.8 ? 'date' : 'text');
      var range = null;
      RANGE_RULES.forEach(function (rr) { if (!range && rr.re.test(headers[c2])) range = rr; });
      rows.forEach(function (r, ri) {
        var v = r[c2]; if (isMissing(v)) return; nonMissing++;
        if (type === 'number' && !isNumber(v)) { invalid++; rowsInvalid.add(ri); addIssue('validity', 'error', c2, ri, '"' + trim(v) + '" in "' + headers[c2] + '" is not a number (row ' + (ri + 2) + ')', 'Fix the value or leave it blank.', null); }
        else if (type === 'date' && parseDate(v) === null) { invalid++; rowsInvalid.add(ri); addIssue('validity', 'error', c2, ri, '"' + trim(v) + '" in "' + headers[c2] + '" is not a valid date (row ' + (ri + 2) + ')', 'Use one date format, e.g. YYYY-MM-DD.', null); }
        else if (type === 'number' && range) {
          var n = Number(trim(v).trim());
          if ((range.min != null && n < range.min) || (range.max != null && n > range.max)) { invalid++; rowsInvalid.add(ri); addIssue('validity', 'error', c2, ri, 'Value ' + n + ' in "' + headers[c2] + '" is outside ' + range.label + ' (row ' + (ri + 2) + ')', 'Correct the value to be within ' + range.label + '.', null); }
        }
      });
    }
    var validScore = nRows === 0 ? 0 : (nonMissing === 0 ? 100 : clamp(100 * (1 - rowsInvalid.size / nRows)));

    /* --- Accuracy (IQR outliers, numeric columns only) --- */
    var numericCells = 0, outliers = 0;
    for (var c3 = 0; c3 < nCols; c3++) {
      var nums = [];
      rows.forEach(function (r, ri) { if (!isMissing(r[c3]) && isNumber(r[c3])) nums.push({ v: Number(trim(r[c3]).trim()), row: ri }); });
      if (nums.length < 4) continue;
      var sorted = nums.map(function (o) { return o.v; }).sort(function (a, b) { return a - b; });
      var q1 = quartile(sorted, 0.25), q3 = quartile(sorted, 0.75), iqr = q3 - q1;
      if (iqr === 0) continue;
      var lo = q1 - 1.5 * iqr, hi = q3 + 1.5 * iqr;
      nums.forEach(function (o) { numericCells++; if (o.v < lo || o.v > hi) { outliers++; addIssue('accuracy', 'warning', c3, o.row, 'Outlier ' + o.v + ' in "' + headers[c3] + '" (row ' + (o.row + 2) + ', IQR bounds ' + round1(lo) + '–' + round1(hi) + ')', 'Check whether this value is a typo; keep it only if it is real.', null); } });
    }
    var accScore = numericCells === 0 ? 100 : clamp(100 * (1 - outliers / numericCells));

    var dims = {
      completeness: { score: round1(compScore), weight: WEIGHTS.completeness, issues: issues.filter(function (i) { return i.dimension === 'completeness'; }).length },
      uniqueness: { score: round1(uniqScore), weight: WEIGHTS.uniqueness, issues: issues.filter(function (i) { return i.dimension === 'uniqueness'; }).length },
      consistency: { score: round1(consScore), weight: WEIGHTS.consistency, issues: issues.filter(function (i) { return i.dimension === 'consistency'; }).length },
      validity: { score: round1(validScore), weight: WEIGHTS.validity, issues: issues.filter(function (i) { return i.dimension === 'validity'; }).length },
      accuracy: { score: round1(accScore), weight: WEIGHTS.accuracy, issues: issues.filter(function (i) { return i.dimension === 'accuracy'; }).length },
      conformance: { score: round1(confScore), weight: WEIGHTS.conformance, issues: issues.filter(function (i) { return i.dimension === 'conformance'; }).length }
    };
    var total = round1(dims.completeness.score * WEIGHTS.completeness + dims.uniqueness.score * WEIGHTS.uniqueness + dims.consistency.score * WEIGHTS.consistency + dims.validity.score * WEIGHTS.validity + dims.accuracy.score * WEIGHTS.accuracy + dims.conformance.score * WEIGHTS.conformance);
    var sevOrder = { error: 0, warning: 1 };
    issues.sort(function (a, b) { return (sevOrder[a.severity] - sevOrder[b.severity]) || (a.row == null ? 9999 : a.row) - (b.row == null ? 9999 : b.row); });
    var verdict = total >= 90 ? 'Ready to use' : total >= 70 ? 'Usable after minor fixes' : total >= 50 ? 'Needs cleaning before use' : 'Clean first, analyse later';
    return { total: total, verdict: verdict, rows: nRows, cols: nCols, totalCells: totalCells, dimensions: dims, issues: issues, pkColumn: pkCol >= 0 ? headers[pkCol] : null };
  }

  return { WEIGHTS: WEIGHTS, PLACEHOLDERS: Array.from(PLACEHOLDERS), audit: audit, isMissing: isMissing };
});
