/* CleanScore UI — pure front-end. All computation happens in the browser.
 * State: {headers, rows, fileName, audit, fixedAudit, customRules}
 * Custom rules: user-defined per-column rules, re-run on demand.
 * No upload, no account, no network call (except loading this page).
 */
(function () {
  'use strict';
  var state = { headers: [], rows: [], fileName: '', audit: null, fixed: null, customRules: [] };
  var $ = function (id) { return document.getElementById(id); };
  var I18N = {
    en: { title: 'CleanScore', tagline: 'Know if your CSV is trustworthy in 30 seconds.', privacy: 'Privacy first: your file never leaves your browser. No upload, no sign-up, no server.', drop: 'Drop a .csv file here, or', browse: 'Choose a file', sample: 'Or try a sample:', score: 'Data quality score', issues: 'issues', showProblems: 'Problems only', showAll: 'Show all rows', applyFixes: 'Apply selected fixes', downloadClean: 'Download clean CSV', downloadReport: 'Download report (.md)', before: 'Before', after: 'After', custom: 'Custom rules', addRule: 'Add rule', rerun: 'Re-run check' },
    zh: { title: 'CleanScore', tagline: '30 秒判断一份 CSV 可不可信。', privacy: '隐私优先：文件不离开你的浏览器，不上传、不注册、无服务器。', drop: '把 .csv 文件拖到这里，或', browse: '选择文件', sample: '或试试示例数据：', score: '数据质量得分', issues: '个问题', showProblems: '只看问题行', showAll: '显示全部行', applyFixes: '应用选中的修复', downloadClean: '下载清洗后的 CSV', downloadReport: '下载体检报告 (.md)', before: '修复前', after: '修复后', custom: '自定义规则', addRule: '添加规则', rerun: '重新体检' }
  };
  var lang = 'en';
  function t(k) { return (I18N[lang] && I18N[lang][k]) || I18N.en[k] || k; }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function loadText(text, name) {
    var parsed = CleanScoreParser.parseCSV(text);
    if (!parsed.headers.length) { $('status').textContent = 'Could not parse this file. Is it a CSV?'; return; }
    state.headers = parsed.headers; state.rows = parsed.rows; state.fileName = name || 'untitled.csv';
    state.customRules = [];
    runAudit();
  }
  function runAudit() {
    var audit = CleanScore.audit(state.headers, state.rows);
    // Apply custom rules as extra validity checks (documented, deterministic)
    state.customRules.forEach(function (rule) {
      var ci = state.headers.indexOf(rule.column);
      if (ci < 0) return;
      state.rows.forEach(function (r, ri) {
        var v = r[ci];
        if (CleanScore.isMissing(v)) return;
        var bad = false;
        if (rule.type === 'range' && !isNaN(Number(v))) bad = Number(v) < rule.min || Number(v) > rule.max;
        if (rule.type === 'pattern' && rule.pattern) { try { bad = !new RegExp(rule.pattern).test(String(v)); } catch (e) { bad = false; } }
        if (bad) {
          audit.issues.push({ dimension: 'validity', severity: 'error', column: ci, row: ri, message: '"' + v + '" in "' + rule.column + '" breaks custom rule: ' + rule.label + ' (row ' + (ri + 2) + ')', suggestion: 'Fix the value to satisfy: ' + rule.label, fix: null });
          audit.dimensions.validity.issues++;
          audit.dimensions.validity.score = Math.max(0, Math.round((audit.dimensions.validity.score - (100 / Math.max(1, state.rows.length))) * 10) / 10);
        }
      });
    });
    // Recompute total after custom-rule adjustments
    var w = CleanScore.WEIGHTS, d = audit.dimensions;
    audit.total = Math.round((d.completeness.score * w.completeness + d.uniqueness.score * w.uniqueness + d.consistency.score * w.consistency + d.validity.score * w.validity + d.accuracy.score * w.accuracy + d.conformance.score * w.conformance) * 10) / 10;
    audit.verdict = audit.total >= 90 ? 'Ready to use' : audit.total >= 70 ? 'Usable after minor fixes' : audit.total >= 50 ? 'Needs cleaning before use' : 'Clean first, analyse later';
    state.audit = audit; state.fixed = null;
    render();
  }

  function issueCells() {
    var map = {};
    state.audit.issues.forEach(function (iss) { if (iss.row != null && iss.column != null) { var k = iss.row + ':' + iss.column; map[k] = iss.severity; } });
    return map;
  }

  function render() {
    var a = state.audit; if (!a) return;
    $('results').hidden = false;
    $('fileMeta').textContent = state.fileName + ' — ' + a.rows + ' rows × ' + a.cols + ' columns';
    $('totalScore').textContent = a.total;
    $('verdict').textContent = a.verdict;
    $('totalBar').style.width = a.total + '%';
    $('totalBar').style.background = a.total >= 90 ? '#15803d' : a.total >= 70 ? '#a16207' : a.total >= 50 ? '#c2410c' : '#b91c1c';
    var dimsHtml = '';
    [['completeness', 'Completeness'], ['uniqueness', 'Uniqueness'], ['consistency', 'Consistency'], ['validity', 'Validity'], ['accuracy', 'Accuracy (outliers)'], ['conformance', 'Conformance']].forEach(function (pair) {
      var d = a.dimensions[pair[0]];
      dimsHtml += '<div class="dim"><div class="dim-head"><span>' + pair[1] + '</span><b>' + d.score + '</b></div><div class="bar"><div style="width:' + d.score + '%"></div></div><div class="dim-note">' + d.issues + ' issue' + (d.issues === 1 ? '' : 's') + ' · weight ' + Math.round(d.weight * 100) + '%</div></div>';
    });
    $('dims').innerHTML = dimsHtml;
    // Issues grouped by fix type for the fix panel
    var fixTypes = {};
    a.issues.forEach(function (iss) { if (iss.fix) fixTypes[iss.fix] = (fixTypes[iss.fix] || 0) + 1; });
    var fixLabels = { 'drop-duplicates': 'Delete duplicate rows', 'drop-empty-rows': 'Delete empty rows', 'drop-empty-cols': 'Delete empty columns', 'trim-headers': 'Clean up column names', 'unify-variants': 'Unify spellings (e.g. male / M / 男 → one form)', 'fill-or-drop-missing': 'Delete rows with missing values (CleanScore never invents values to fill blanks)' };
    var fixHtml = Object.keys(fixTypes).map(function (ft) {
      return '<label class="fix"><input type="checkbox" class="fix-check" value="' + ft + '" checked> ' + esc(fixLabels[ft] || ft) + ' <span class="count">(' + fixTypes[ft] + ')</span></label>';
    }).join('');
    $('fixPanel').innerHTML = fixHtml || '<p>No automatic fixes apply to this file — the remaining issues need a human decision.</p>';
    renderIssues();
    renderTable(false);
    renderCustomRules();
    $('compare').hidden = true;
  }

  function renderIssues() {
    var a = state.audit;
    $('issueCount').textContent = a.issues.length + ' ' + t('issues');
    $('issueList').innerHTML = a.issues.slice(0, 200).map(function (iss, i) {
      return '<li class="' + iss.severity + '" data-row="' + (iss.row == null ? '' : iss.row) + '"><b>[' + iss.dimension + ']</b> ' + esc(iss.message) + '<br><span class="sugg">Fix: ' + esc(iss.suggestion) + '</span></li>';
    }).join('') || '<li>No issues found — this file scores clean.</li>';
    if (a.issues.length > 200) $('issueList').innerHTML += '<li>…and ' + (a.issues.length - 200) + ' more. Download the report for the full list.</li>';
  }

  function renderTable(problemsOnly) {
    var cells = issueCells();
    var html = '<table><thead><tr><th>#</th>' + state.headers.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>';
    state.rows.forEach(function (r, ri) {
      var hasProblem = r.some(function (_, ci) { return cells[ri + ':' + ci]; });
      if (problemsOnly && !hasProblem) return;
      html += '<tr data-row="' + ri + '"><td class="rownum">' + (ri + 2) + '</td>' + r.map(function (v, ci) {
        var cls = cells[ri + ':' + ci] === 'error' ? ' class="bad"' : cells[ri + ':' + ci] === 'warning' ? ' class="warn"' : '';
        return '<td' + cls + '>' + esc(v) + '</td>';
      }).join('') + '</tr>';
    });
    $('preview').innerHTML = html + '</tbody></table>';
  }

  function renderCustomRules() {
    $('ruleList').innerHTML = state.customRules.map(function (r, i) {
      return '<li>' + esc(r.column) + ': ' + esc(r.label) + ' <button data-i="' + i + '" class="del-rule">Remove</button></li>';
    }).join('');
  }

  function download(name, text, type) {
    var blob = new Blob([text], { type: type || 'text/plain;charset=utf-8' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  function reportMarkdown() {
    var a = state.audit, d = a.dimensions;
    var lines = ['# CleanScore report — ' + state.fileName, '', 'Score: **' + a.total + '/100** — ' + a.verdict, '', '## Dimensions', ''];
    Object.keys(d).forEach(function (k) { lines.push('- ' + k + ': ' + d[k].score + '/100 (weight ' + Math.round(d[k].weight * 100) + '%, ' + d[k].issues + ' issues)'); });
    lines.push('', '## Issues (' + a.issues.length + ')', '');
    a.issues.forEach(function (iss) { lines.push('- [' + iss.severity + '] [' + iss.dimension + '] ' + iss.message + ' — Fix: ' + iss.suggestion); });
    if (state.fixed) lines.push('', '## After fixes', '', 'Score: **' + state.fixed.total + '/100** (' + state.audit.total + ' → ' + state.fixed.total + '), issues ' + a.issues.length + ' → ' + state.fixed.issues.length + '.');
    lines.push('', '_Generated locally by CleanScore. Scoring rules: see README.md. Same file, same score — every time._');
    return lines.join('\n');
  }

  function init() {
    // Language toggle
    document.querySelectorAll('[data-lang]').forEach(function (b) {
      b.addEventListener('click', function () { lang = b.getAttribute('data-lang'); document.querySelectorAll('[data-i18n]').forEach(function (el) { el.textContent = t(el.getAttribute('data-i18n')); }); });
    });
    // Sample buttons
    document.querySelectorAll('[data-sample]').forEach(function (b) {
      b.addEventListener('click', function () {
        var s = CleanScoreSamples[b.getAttribute('data-sample')];
        if (s) loadText(s.csv, b.getAttribute('data-sample'));
      });
    });
    // File input + drag & drop
    var input = $('fileInput');
    input.addEventListener('change', function () { var f = input.files[0]; if (!f) return; readFile(f); });
    var dz = $('dropzone');
    dz.addEventListener('click', function () { input.click(); });
    dz.addEventListener('dragover', function (e) { e.preventDefault(); dz.classList.add('over'); });
    dz.addEventListener('dragleave', function () { dz.classList.remove('over'); });
    dz.addEventListener('drop', function (e) { e.preventDefault(); dz.classList.remove('over'); var f = e.dataTransfer.files[0]; if (f) readFile(f); });
    function readFile(f) {
      if (f.size > 5 * 1024 * 1024) { $('status').textContent = 'File is over 5 MB. CleanScore is designed for files up to 5 MB / 20,000 rows — please split larger files first.'; return; }
      var reader = new FileReader();
      reader.onload = function () { loadText(String(reader.result), f.name); };
      reader.readAsText(f);
    }
    $('ruleList').addEventListener('click', function (e) {
      var b = e.target.closest('.del-rule'); if (!b) return;
      state.customRules.splice(parseInt(b.getAttribute('data-i'), 10), 1); runAudit();
    });
    $('toggleProblems').addEventListener('click', function () {
      var only = $('toggleProblems').getAttribute('data-only') !== '1';
      $('toggleProblems').setAttribute('data-only', only ? '1' : '0');
      $('toggleProblems').textContent = only ? t('showAll') : t('showProblems');
      renderTable(only);
    });
    $('issueList').addEventListener('click', function (e) {
      var li = e.target.closest('li'); if (!li || li.getAttribute('data-row') === '') return;
      var tr = document.querySelector('tr[data-row="' + li.getAttribute('data-row') + '"]');
      if (tr) { tr.scrollIntoView({ block: 'center' }); tr.classList.add('highlight'); setTimeout(function () { tr.classList.remove('highlight'); }, 2000); }
    });
    $('applyFixes').addEventListener('click', function () {
      var selected = Array.from(document.querySelectorAll('.fix-check:checked')).map(function (c) { return c.value; });
      if (!selected.length) { $('status').textContent = 'Tick at least one fix first.'; return; }
      var before = state.audit;
      var out = CleanScoreFixer.applyFixes(state.headers, state.rows, selected);
      var fixedAudit = CleanScore.audit(out.headers, out.rows);
      state.fixed = fixedAudit;
      $('compare').hidden = false;
      $('beforeScore').textContent = before.total;
      $('afterScore').textContent = fixedAudit.total;
      $('beforeIssues').textContent = before.issues.length + ' issues';
      $('afterIssues').textContent = fixedAudit.issues.length + ' issues';
      $('compareBarBefore').style.width = before.total + '%';
      $('compareBarAfter').style.width = fixedAudit.total + '%';
      state._clean = out;
      $('status').textContent = 'Fixes applied: ' + out.applied.join(', ') + '. Score ' + before.total + ' → ' + fixedAudit.total + '. Download the clean CSV below, or re-run the check on the fixed data.';
    });
    $('downloadClean').addEventListener('click', function () {
      var out = state._clean || { headers: state.headers, rows: state.rows };
      download(state.fileName.replace(/\.csv$/i, '') + '-clean.csv', CleanScoreParser.toCSV(out.headers, out.rows), 'text/csv;charset=utf-8');
    });
    $('downloadReport').addEventListener('click', function () { download('cleanscore-report.md', reportMarkdown(), 'text/markdown;charset=utf-8'); });
    $('addRule').addEventListener('click', function () {
      var col = $('ruleColumn').value, type = $('ruleType').value;
      var rule = { column: col, type: type, label: '', min: null, max: null, pattern: '' };
      if (type === 'range') { rule.min = parseFloat($('ruleMin').value); rule.max = parseFloat($('ruleMax').value); if (isNaN(rule.min) || isNaN(rule.max)) { $('status').textContent = 'Enter both min and max for a range rule.'; return; } rule.label = 'must be between ' + rule.min + ' and ' + rule.max; }
      else { rule.pattern = $('rulePattern').value; if (!rule.pattern) { $('status').textContent = 'Enter a pattern, e.g. ^\\d{10}$ for a 10-digit ID.'; return; } rule.label = 'must match /' + rule.pattern + '/'; }
      state.customRules.push(rule);
      $('ruleColumn').innerHTML = state.headers.map(function (h) { return '<option>' + esc(h) + '</option>'; }).join('');
      runAudit();
    });
    // Populate rule column select once data is loaded (also on render)
    var origRender = render;
    // Keep it simple: refresh the select whenever results render
    setInterval(function () {
      var sel = $('ruleColumn');
      if (state.headers.length && sel.options.length !== state.headers.length) sel.innerHTML = state.headers.map(function (h) { return '<option>' + esc(h) + '</option>'; }).join('');
    }, 500);
  }
  document.addEventListener('DOMContentLoaded', init);
})();
