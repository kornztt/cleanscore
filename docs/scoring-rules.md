# CleanScore scoring rules — frozen 2026-11-27

Every rule below is implemented in `js/scorer.js` and covered by
`tests/test-scorer.js`. If a rule and the code disagree, the code is wrong —
fix the code, not this document.

## 0. Ground rules
- Input: parsed table = `headers` (row 1) + `rows` (row 2 onwards). Row numbers
  shown to the user are spreadsheet row numbers (header = row 1, first data
  row = row 2).
- Missing value = empty, whitespace-only, or (case-insensitive, after trim)
  one of: `null`, `n/a`, `na`, `none`, `nil`, `-`, `--`, `n\a`, `#n/a`,
  `unknown`, `missing`.
- All scores are 0–100, rounded to 1 decimal. Total = weighted sum, rounded
  to 1 decimal. No randomness anywhere.

## 1. Weights
Completeness 25% · Uniqueness 20% · Consistency 15% · Validity 20% ·
Accuracy 10% · Conformance 10%. Weights sum to 100%.

## 2. Completeness (25%) — row-based
`score = 100 × (1 − rowsWithAnyMissing / totalRows)`
A row counts as incomplete if any of its cells is missing. Row-based (not
cell-based): 2 missing cells spread over 2 rows of a 15-row file is 13% of
rows dirty, not 2/75 cells — cell-based rates made visibly dirty files
score 96/100, which contradicted the issue list. This change was made
2026-11-27 after measuring that contradiction.

## 3. Uniqueness (20%)
- Duplicate full rows: rows identical after trim + lower-case, beyond the
  first occurrence. Each extra copy = 1 duplicate.
- Duplicate key: the key column is auto-detected — the column with the
  highest distinct-value ratio (≥ 0.8), with +0.05 for names matching
  `id|no|number|code|学号|订单|order|student`. Each extra occurrence of a
  key value = 1 duplicate. If no column qualifies, no key check runs.
- `score = 100 × (1 − (dupRows + dupKeys) / (rows × (keyDetected ? 2 : 1)))`

## 4. Consistency (15%) — row-based
- Values are grouped per column by a normalised key: trim + lower-case,
  then a synonym map: male/m/男/man → `male`; female/f/女/woman → `female`;
  yes/y/是/true/1 → `yes`; no/n/否/false/0 → `no`.
- If a normalised group has more than one distinct raw spelling, the
  canonical spelling is the most frequent raw value (ties: first seen).
  Every cell whose raw spelling differs from the canonical one is an issue.
- `score = 100 × (1 − rowsWithAnyInconsistentCell / totalRows)`

## 5. Validity (20%) — row-based
- Column type is inferred per column from non-missing values: numeric if
  ≥ 80% parse as numbers; date if ≥ 80% parse as dates (`new Date()` plus
  `YYYY/MM/DD` fallback); otherwise text (no type errors possible).
- Type errors: a non-number in a numeric column; an unparsable date in a
  date column.
- Range errors (numeric columns only, name-matched): score/grade/mark/
  percent/分数/成绩 → 0–100; age/年龄 → 0–120; price/amount/total/价格/
  金额/总价 → ≥ 0; quantity/qty/count/数量 → ≥ 0.
- `score = 100 × (1 − rowsWithAnyInvalidCell / totalRows)`

## 6. Accuracy (10%) — IQR outliers
- Numeric columns with ≥ 4 numeric values and IQR > 0 only.
- Outlier if value < Q1 − 1.5×IQR or > Q3 + 1.5×IQR (Tukey fences,
  quartiles by linear interpolation).
- `score = 100 × (1 − outlierCells / numericCells)`; 100 if no numeric
  column qualifies.

## 7. Conformance (10%)
- Issues, each counted once: empty column header; duplicate column name;
  column name with spaces/special characters (anything other than letters,
  digits, `_`, CJK); completely empty row; completely empty column.
- `score = 100 × (1 − issues / (columns + rows))`

## 8. Verdicts
≥ 90 Ready to use · 70–89 Usable after minor fixes · 50–69 Needs cleaning
before use · < 50 Clean first, analyse later.

## 9. Custom rules (user-defined, in the UI)
A custom rule adds validity issues for one column: a numeric range, or a
regex pattern. Each offending cell adds one issue and lowers the Validity
dimension by `100 / totalRows` points (same row-based scale as §5). The
rule text is shown in the issue list, so a custom rule can never silently
change a score.

## 10. What the scorer deliberately does NOT do
- Never fills in missing values with a guess (fixer only deletes such rows,
  and only if the user ticks that box).
- Never uses AI, a network call, or the current date/time in scoring.
- Never claims an accuracy percentage for itself — there is no ground-truth
  "correct score" for a CSV; the score is defined by the rules above, and
  the rules are public so anyone can re-derive it.
