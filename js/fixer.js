/* CleanScore fixer — applies only the fixes the user ticks.
 * Every fix is a pure, deterministic transformation of the parsed table.
 * Fix types: drop-duplicates, drop-empty-rows, drop-empty-cols,
 * trim-headers, unify-variants, fill-or-drop-missing (drop rows with any
 * missing cell; filling with a guessed value is NOT offered — guessing
 * would invent data, so CleanScore refuses to do it).
 * UMD: browser + Node.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CleanScoreFixer = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var SYNONYMS = { 'male': 'male', 'm': 'male', '男': 'male', 'female': 'female', 'f': 'female', '女': 'female', 'yes': 'yes', 'y': 'yes', '是': 'yes', 'true': 'yes', 'no': 'no', 'n': 'no', '否': 'no', 'false': 'no' };
  var PLACEHOLDERS = new Set(['', 'null', 'n/a', 'na', 'none', 'nil', '-', '--', 'n\\a', '#n/a', 'unknown', 'missing']);
  function isMissing(v) { return v == null || PLACEHOLDERS.has(String(v).trim().toLowerCase()); }
  function canonical(v) {
    var s = String(v).trim(), k = s.toLowerCase();
    return Object.prototype.hasOwnProperty.call(SYNONYMS, k) ? SYNONYMS[k] : s;
  }
  // Canonical spelling per column: the most frequent raw value per normalised group.
  function canonicalMap(headers, rows) {
    var map = {};
    headers.forEach(function (_, c) {
      var groups = {};
      rows.forEach(function (r) { var v = r[c]; if (isMissing(v)) return; var k = canonical(v).toLowerCase(); (groups[k] = groups[k] || {})[String(v).trim()] = ((groups[k] || {})[String(v).trim()] || 0) + 1; });
      map[c] = {};
      Object.keys(groups).forEach(function (k) {
        var best = Object.keys(groups[k]).sort(function (a, b) { return groups[k][b] - groups[k][a]; })[0];
        map[c][k] = best;
      });
    });
    return map;
  }
  function applyFixes(headers, rows, selected) {
    var h = headers.slice(), r = rows.map(function (x) { return x.slice(); });
    var applied = [];
    function has(t) { return selected.indexOf(t) !== -1; }
    if (has('trim-headers')) {
      h = h.map(function (x) { return String(x).trim().replace(/[^A-Za-z0-9_\u4e00-\u9fa5]+/g, '_').replace(/^_+|_+$/g, '') || 'column'; });
      applied.push('trim-headers');
    }
    if (has('drop-empty-cols')) {
      var keep = h.map(function (_, c) { return !r.every(function (row) { return isMissing(row[c]); }); });
      h = h.filter(function (_, c) { return keep[c]; });
      r = r.map(function (row) { return row.filter(function (_, c) { return keep[c]; }); });
      applied.push('drop-empty-cols');
    }
    if (has('drop-empty-rows')) {
      var before = r.length;
      r = r.filter(function (row) { return !row.every(isMissing); });
      if (r.length !== before) applied.push('drop-empty-rows');
    }
    if (has('unify-variants')) {
      var cmap = canonicalMap(h, r);
      r = r.map(function (row) { return row.map(function (v, c) { if (isMissing(v)) return v; var k = canonical(v).toLowerCase(); return cmap[c][k] !== undefined ? cmap[c][k] : v; }); });
      // Also trim whitespace-only differences
      r = r.map(function (row) { return row.map(function (v) { return String(v).trim(); }); });
      applied.push('unify-variants');
    }
    if (has('drop-duplicates')) {
      var seen = new Set(), out = [];
      r.forEach(function (row) { var k = JSON.stringify(row.map(function (v) { return String(v).trim().toLowerCase(); })); if (!seen.has(k)) { seen.add(k); out.push(row); } });
      r = out; applied.push('drop-duplicates');
    }
    if (has('fill-or-drop-missing')) {
      r = r.filter(function (row) { return !row.some(isMissing); });
      applied.push('fill-or-drop-missing');
    }
    return { headers: h, rows: r, applied: applied };
  }
  return { applyFixes: applyFixes, isMissing: isMissing };
});
