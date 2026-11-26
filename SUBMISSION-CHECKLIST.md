# CleanScore — submission checklist (Devpost, Arbiter Hacks V1)
Track: **General**. Team: **Solo**. Deadline: **2026-12-21 13:00 Beijing time**
(2026-12-20 21:00 PST). Internal target: submit on the morning of 2026-12-20.
**Do NOT submit from this machine — submission is done by the parent agent
in the browser, signed in as the user.**

## Step 1 — GitHub repo + Pages (parent agent, needs GitHub login)
- [ ] Create a NEW public repo `cleanscore` on github.com/kornztt (do NOT reuse
      IssueReady / StudyHack repos; do NOT copy their code).
- [ ] Push the contents of `cleanscore/` (this directory) to `main`.
- [ ] Enable GitHub Pages (Settings → Pages → Deploy from main branch, root).
- [ ] Open the Pages URL in a browser (incognito): home page loads, all 3
      sample buttons produce a score, one fix + clean-CSV download works.
- [ ] Update the two "Live demo" links in README.md with the real Pages URL
      (they currently point to the expected `kornztt.github.io/cleanscore/`).

## Step 2 — Video (2026-12-19, per docs/demo-script.md)
- [ ] Record 2 min 30 sec, English voiceover, using ONLY the measured numbers
      in the script (Grades 86.3 → 93.2; Survey 87.3; Sales 92.2).
- [ ] Upload to YouTube (Public or Unlisted), title:
      `CleanScore — Know if your CSV is trustworthy in 30 seconds`.
- [ ] Verify playback in an incognito window.

## Step 3 — Devpost submission (parent agent, user's Devpost account)
- [ ] Register / confirm registration: General track, Solo.
- [ ] Title: `CleanScore — Know if your CSV is trustworthy in 30 seconds`
- [ ] Description: use the structure in the tech plan §7 (Inspiration / What
      it does / How I built it / Challenges / Accomplishments / What I
      learned / What's next), with measured numbers only.
- [ ] Links: public repo URL, YouTube video URL, GitHub Pages demo URL.
- [ ] Built With: JavaScript, HTML, CSS, GitHub Pages.
- [ ] AI disclosure (same text as README): Muse was used as a coding
      assistant for boilerplate/UI code and debugging; the scoring model
      was designed by the author, all code was reviewed and tested, and
      **scoring is deterministic hand-written rules — no AI generates scores**.
- [ ] Do NOT write: "$2,100 cash", "$7,800 cash", any accuracy %, any
      certificate claim. Prize facts: $7,800 is the total prize value;
      cash totals $300 across all prizes (1st $100, 2nd $50 per track).
      The rules page still lists prizes as TBD — do not present the
      homepage figures as confirmed.

## Step 4 — Final checks before pressing Submit
- [ ] Repo is public; latest commit is inside the hackathon window.
- [ ] Video is 2–3 minutes and plays.
- [ ] Pages demo opens after clearing cache.
- [ ] README and Devpost text agree with each other (scores, links, AI text).
- [ ] Screenshot the submitted confirmation page and save it here.

## MVP acceptance (already done 2026-11-27, re-check on 12-06)
- [x] Pages-equivalent local serve opens; title, upload box, privacy note visible
- [x] 3 samples load and produce a total + 6 dimension scores
- [x] Uploading a dirty CSV produces a total and row-located issues
- [x] Preview highlights dirty cells; clicking an issue jumps to its row
- [x] Selected fixes download a clean CSV; score rises after fixing
- [x] Markdown report downloads
- [x] Same file run twice gives the same total (test-asserted)
- [x] Repo content is new code only; README follows the plan structure
- [ ] (12-06) Re-run the full checklist in a real browser after Pages is live
