# CleanScore — test report
Date: 2026-11-27. Command: `node tests/test-scorer.js` (Node v24, no dependencies).
Result: **15 / 15 tests passed.**

## Measured scores (all from this run — see `tests/measured-scores.json`)
| Dataset | Total | Issues | Dimensions (C/U/Co/V/A/Cf) |
|---|---|---|---|
| sample-grades.csv (15 rows) | 86.3 | 13 | 86.7 / 93.3 / 60.0 / 86.7 / 96.4 / 100 |
| sample-survey.csv (15 rows) | 87.3 | 11 | 73.3 / 93.3 / 80.0 / 93.3 / 96.7 / 100 |
| sample-sales.csv (16 rows) | 92.2 | 11 | 93.8 / 93.8 / 100 / 81.3 / 87.1 / 100 |
| Clean synthetic (6 rows) | 100 | 0 | 100 across all dimensions |
| Heavily dirty synthetic (7 rows) | 75 | 10 | 71.4 / 85.7 / 57.1 / 57.1 / 100 / 100 |

## Fixer — before → after (all fix types except fill-or-drop-missing)
| Dataset | Before | After | Issues |
|---|---|---|---|
| Grades | 86.3 | 93.2 | 13 → 5 |
| Survey | 87.3 | 90.0 | 11 → 7 |
| Sales | 92.2 | 93.3 | 11 → 8 |

Fixing never lowers a score and never adds issues (asserted in tests).
Re-running the audit on the fixed file gives the same score (determinism
asserted). The remaining issues after fixing are the ones that need a human
decision (e.g. the 150 score, the KAN-style missing description) — the
fixer does not guess values.

## What the tests cover
- Parser: quoted commas, escaped quotes (`""`), semicolon delimiter, CSV round-trip.
- Determinism: same file audited twice gives identical totals and dimensions.
- Clean file: 100, 0 issues.
- Row-based completeness: 1 row with a missing cell in 4 rows → 75.
- Uniqueness: 1 duplicate row + 1 duplicate key in 4 rows → 75.
- IQR outlier: a single 1000 among small values is flagged.
- Fixer: never invents values (fill-or-drop-missing only deletes rows).

## Scoring-rule change found by testing (2026-11-27)
The first version scored dimensions by *cell* rates. The dirty samples
scored 95.9–96.1 while listing 11–13 issues and the verdict said "Ready to
use" — a contradiction a judge would spot. Dimensions that count affected
*cells* (Completeness, Consistency, Validity) were changed to affected
*rows* and the change is documented in `docs/scoring-rules.md` §§2/4/5.
After the change the samples score 86.3–92.2, which matches their issue
lists. The old planning-doc figure "62 → 91" was a placeholder and is not
used anywhere in the product, README, or video script.

## Browser / serving check (2026-11-27)
- `node --check` passes for all 5 JS files.
- All `src`/`href` references in `index.html` resolve to existing files.
- Served locally with `python3 -m http.server`: `index.html` 200,
  `js/scorer.js` 200, `data/sample-grades.csv` served correctly.
- **Not yet checked in a real browser** (no browser available on this
  machine): the parent agent must open the GitHub Pages link in a browser
  and click through all 3 samples + one fix + one download before
  submitting. That step is in SUBMISSION-CHECKLIST.md.

## Known limitations (not hidden)
- Custom-rule validity adjustment in `main.js` is a simple per-cell
  deduction; it is shown in the issue list, but it is not covered by the
  Node test suite yet — add a test before 12-18 freeze if time allows.
- No automated UI test; manual click-through is the acceptance test.
- GitHub Pages link is not live yet (no GitHub login on this machine).
