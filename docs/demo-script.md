# CleanScore demo video script — target 2 min 30 sec, max 3 min
## All numbers below are MEASURED (2026-11-27, `node tests/test-scorer.js`).
## Do not use the old 62 → 91 figures from the planning docs — they were
## placeholders and were never measured.

| Time | Screen | Voiceover (English, slow, pause between sentences) |
|---|---|---|
| 0:00–0:15 | GitHub Pages home page, one-line title | "Every CSV looks fine — until it breaks your analysis. CleanScore tells you in 30 seconds whether your CSV is trustworthy." |
| 0:15–0:50 | Click "Grades — class scores" sample. Total appears: **86.3**, verdict "Usable after minor fixes". Six dimension bars visible. | "Here is a real-looking grades file. One click, and CleanScore scores it 86.3 out of 100 — and shows why. Consistency is only 60: the same gender is written five different ways." |
| 0:50–1:20 | Open the issue list. Click "Duplicate key 20260102". Preview table jumps to the row, cells highlighted red. Click the "score 150" issue. | "Each issue points to the exact row: a duplicated student ID, a score of 150 that cannot exist. Nothing is hidden." |
| 1:20–2:00 | Tick the fixes, click "Apply selected fixes". Before/after panel: **86.3 → 93.2**, issues 13 → 5. Click "Download clean CSV". | "Check the fixes, apply them, and the score rises from 86.3 to 93.2. Download the clean CSV and use it right away. CleanScore never invents values to fill blanks — it only deletes or unifies what you approve." |
| 2:00–2:25 | Load the Survey sample quickly (87.3), then point at the privacy line. | "It works on any CSV — survey results, sales records — and your file never leaves your browser." |
| 2:25–2:30 | End card: title + repo link + Pages link. | "CleanScore. Know if your CSV is trustworthy in 30 seconds." |

## Production notes
- Record 1920×1080, browser full-screen, mouse slow, hold key numbers on
  screen ≥ 2 seconds. OBS Studio (free). Edit in CapCut free.
- Upload to YouTube (Public or Unlisted — Devpost must be able to play it).
  Title: `CleanScore — Know if your CSV is trustworthy in 30 seconds`.
  Description: paste the GitHub Pages link + repo link.
- Verify in an incognito window that the video plays before submitting.
- If a re-record is needed, keep the same measured numbers — do not
  re-record to chase a bigger before/after gap.
