# CleanScore — Know if your CSV is trustworthy in 30 seconds

**Live demo:** https://kornztt.github.io/cleanscore/ *(GitHub Pages — link goes live once the repo is pushed; see "Deployment status" below)*

**No sign-up. No upload. Your file never leaves your browser.**

Upload any CSV and get a 0–100 data-quality report: where it is dirty, how bad it is, and how to fix it — then download the cleaned CSV.

## Try it now
- Live demo: GitHub Pages link above
- Or run locally: download this repo and open `index.html` in any modern browser. No install, no build step, no server.

## What it does
- Upload / drag-and-drop a `.csv` file (parsed locally; UTF-8 / GBK-tolerant, auto-detects `,` `;` tab `|` delimiters, handles quoted fields)
- 6-dimension quality check, 0–100 total score, each issue located by column and row number
- Data preview with dirty cells highlighted (red = error, yellow = warning); click an issue to jump to its row; filter to problem rows only
- One-click fixes (delete duplicates, unify spellings, trim headers, delete empty rows/columns, delete rows with missing values) with a before → after score comparison
- Download the cleaned CSV and a Markdown quality report
- Custom rules: set a range or pattern rule for any column (e.g. "score must be 0–100", "student ID must be 10 digits") and re-run
- 3 built-in sample datasets, so anyone can try it in 30 seconds without a file

## How scoring works
Deterministic, rule-based, reproducible — **same file, same score, every time**. No AI is used for scoring. Full rules: [`docs/scoring-rules.md`](docs/scoring-rules.md).

| Dimension | Weight | What it measures |
|---|---|---|
| Completeness | 25% | % of rows with no missing value (blank, NULL, N/A, —, …) |
| Uniqueness | 20% | Duplicate full rows + duplicate key values (auto-detected key column) |
| Consistency | 15% | % of rows free of spelling variants for the same meaning (male / M / 男) |
| Validity | 20% | % of rows free of wrong types, unparsable dates, out-of-range values |
| Accuracy | 10% | Outliers by the IQR rule (below Q1 − 1.5×IQR or above Q3 + 1.5×IQR) |
| Conformance | 10% | Bad column names, empty rows and empty columns |

Total = weighted sum of the six dimensions (weights sum to 100%).

**Verdicts:** ≥90 Ready to use · 70–89 Usable after minor fixes · 50–69 Needs cleaning before use · <50 Clean first, analyse later.

## Measured results (not estimates)
Run with `node tests/test-scorer.js` — 15 tests, all passing. Measured on 2026-11-27:

| Dataset | Before | After fixes | Issues before → after |
|---|---|---|---|
| Sample: Grades (15 rows) | **86.3** | **93.2** | 13 → 5 |
| Sample: Survey (15 rows) | **87.3** | **90.0** | 11 → 7 |
| Sample: Sales (16 rows) | **92.2** | **93.3** | 11 → 8 |
| Clean synthetic file (6 rows, no issues) | **100** | — | 0 |
| Heavily dirty synthetic file (7 rows) | **75** | — | 10 |

Fixes applied in the "after" column: delete duplicates, delete empty rows/columns, trim headers, unify spellings. Rows with missing values were **not** auto-filled — CleanScore refuses to invent data; the "delete rows with missing values" fix is opt-in only.

## Sample data
- `data/sample-grades.csv` — class scores. Deliberately dirty: duplicate student, missing scores, scores of 150 and 120, mixed gender spellings, one `2026/11/07` date.
- `data/sample-survey.csv` — course feedback. Deliberately dirty: duplicate response, missing comments, age 200, `Jan 5` date, yes/YES/1 spellings.
- `data/sample-sales.csv` — shop orders. Deliberately dirty: duplicate order, missing quantity, negative quantity, a 100-pen bulk outlier.

## How to run locally
1. Open the GitHub Pages link above, **or**
2. Download the repo, open `index.html` — no install, no build.
3. Tests: `node tests/test-scorer.js` (Node 18+, no dependencies).

## What I built it with
HTML / CSS / JavaScript (no framework), a hand-written RFC 4180-style CSV parser, GitHub Pages. No backend, no database, no AI API.

## Relationship to my past work
IssueReady audits Jira issue data quality (Atlassian Forge + Rovo + MCP) and StudyHack is a CET-4 wrong-question app. CleanScore is a new project: generic CSV files, a new repo, written from scratch in the Arbiter Hacks window. It reuses only the *idea* that data quality can be scored and issues located by row — no code, no repo, no UI is reused.

## AI disclosure
I used Muse (an AI coding assistant) to help write the boilerplate and UI code and to suggest debugging fixes. I designed the scoring model, reviewed and tested all the code myself, and I am responsible for the final code. **The scoring itself is deterministic rules written by hand — no AI generates or guesses any score.**

## Limitations (honest)
- CSV only — no `.xlsx` support.
- Designed for files up to 5 MB / 20,000 rows; larger files are refused with a message, not silently truncated.
- Fix suggestions are rule-based; check important data by hand before using it.
- Outlier detection needs at least 4 numeric values in a column; range rules only apply to columns whose names match documented patterns (score 0–100, age 0–120, price/quantity ≥ 0) or to user-defined custom rules.
- No certificate is promised by the hackathon organisers — see the submission checklist for what is and is not verified.

## What's next
- More sample datasets (real, anonymised survey data)
- Column profiles (per-column distribution cards)
- History of recent checks in localStorage

## Deployment status
- Code: complete, tested locally (see [`TEST-REPORT.md`](TEST-REPORT.md)).
- GitHub repo + GitHub Pages: **not yet pushed** — the build machine has no GitHub login. Pushing the repo and enabling Pages is the first step in [`SUBMISSION-CHECKLIST.md`](SUBMISSION-CHECKLIST.md); the demo link above goes live after that step.

## License
MIT
