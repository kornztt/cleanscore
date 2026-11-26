/* CleanScore CSV parser — RFC 4180-style: quoted fields, embedded commas,
 * escaped double quotes (""), newlines inside quotes. Deterministic.
 * Detects delimiter (comma / semicolon / tab / pipe) from the first lines
 * and strips a UTF-8 BOM. UMD: browser + Node.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CleanScoreParser = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  function detectDelimiter(text) {
    var lines = text.split(/\r\n|\n|\r/).filter(function (l) { return l.trim() !== ''; }).slice(0, 5);
    var cands = [',', ';', '\t', '|'];
    var best = ',', bestScore = -1;
    cands.forEach(function (d) {
      var counts = lines.map(function (l) { return l.split(d).length; });
      var avg = counts.reduce(function (a, b) { return a + b; }, 0) / counts.length;
      var variance = counts.reduce(function (a, b) { return a + Math.pow(b - avg, 2); }, 0);
      var score = avg - variance;
      if (avg > 1 && score > bestScore) { bestScore = score; best = d; }
    });
    return best;
  }
  function parseCSV(text) {
    if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
    var delim = detectDelimiter(text);
    var rows = [], row = [], field = '', inQuotes = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (inQuotes) {
        if (ch === '"') {
          if (text[i + 1] === '"') { field += '"'; i++; } else inQuotes = false;
        } else field += ch;
      } else if (ch === '"') inQuotes = true;
      else if (ch === delim) { row.push(field); field = ''; }
      else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && text[i + 1] === '\n') i++;
        row.push(field); field = '';
        if (row.length > 1 || row[0] !== '') rows.push(row);
        row = [];
      } else field += ch;
    }
    if (field !== '' || row.length) { row.push(field); rows.push(row); }
    // Drop trailing fully-empty rows
    while (rows.length && rows[rows.length - 1].every(function (v) { return v.trim() === ''; })) rows.pop();
    if (!rows.length) return { headers: [], rows: [], delimiter: delim };
    var headers = rows[0];
    var data = rows.slice(1).map(function (r) {
      return headers.map(function (_, c) { return r[c] == null ? '' : r[c]; });
    });
    return { headers: headers, rows: data, delimiter: delim };
  }
  function toCSV(headers, rows) {
    function esc(v) {
      v = v == null ? '' : String(v);
      return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
    }
    var lines = [headers.map(esc).join(',')];
    rows.forEach(function (r) { lines.push(r.map(esc).join(',')); });
    return lines.join('\r\n') + '\r\n';
  }
  return { parseCSV: parseCSV, toCSV: toCSV, detectDelimiter: detectDelimiter };
});
