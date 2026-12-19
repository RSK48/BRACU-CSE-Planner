<div align="center">

<img src="docs/social-preview.png" alt="BRACU CSE Course Planner" width="720">

# BRACU CSE Course Planner

**Plan every semester. Unlock courses by clearing prerequisites. Level up to graduation.**

[![Live demo](https://img.shields.io/badge/%E2%96%B6%20PLAY-live%20demo-7DB2FF?style=for-the-badge&labelColor=13132B)](https://YOUR-USERNAME.github.io/bracu-cse-planner/)
![HTML](https://img.shields.io/badge/HTML-5-F2C25B?style=flat-square&labelColor=13132B)
![CSS](https://img.shields.io/badge/CSS-3-7DB2FF?style=flat-square&labelColor=13132B)
![JavaScript](https://img.shields.io/badge/JavaScript-vanilla-7BD6A0?style=flat-square&labelColor=13132B)
![No backend](https://img.shields.io/badge/backend-none-FF8F86?style=flat-square&labelColor=13132B)
![Hosted on GitHub Pages](https://img.shields.io/badge/hosted%20on-GitHub%20Pages-A09EC6?style=flat-square&labelColor=13132B)

</div>

> Unofficial student project. It is **not** affiliated with BRAC University. Course data was collected from public BRACU pages and your own spreadsheet; always confirm prerequisites and eligibility with your academic advisor.

<div align="center">
<img src="docs/screenshot-dark.png" alt="Dark mode (default)" width="860">
</div>

## Features

| | |
|---|---|
| **Semester board** | 12 semesters down the left, just like the original spreadsheet. Drag a course code in, or click it then click a semester. |
| **Prerequisite engine** | Courses stay locked until their prerequisites are placed. Hard and soft prerequisites and corequisites are kept separate. |
| **Hover cards** | Hover a code to see title, prerequisites, corequisites and topics. Tap it on a phone. |
| **Course Tree, Programme Electives, COD tabs** | Pick electives and COD courses, send them to the Course Tree, return them anytime. |
| **Credit tracker** | Credits per semester plus a running total against the 136-credit programme. |
| **Undo / redo, search, export / import** | Plans autosave in your browser. Export to a file to back up or move devices. |
| **90s pixel-game look** | Dark mode by default, light mode on a toggle, pixel-notched corners, small step animations. |

<details>
<summary><b>More screenshots</b></summary>

<img src="docs/screenshot-tabs.png" alt="COD tab" width="760">
<img src="docs/screenshot-light.png" alt="Light mode" width="760">

</details>

## Run it on your computer

Browsers block loading the course data from a file you double-clicked, so use a tiny local server:

```bash
cd bracu-cse-planner
python -m http.server 8000
# then open http://localhost:8000
```

## Put it online (GitHub Pages)

1. Upload everything in this folder to a new public repository (keep `index.html` at the top level).
2. **Settings > Pages > Source: Deploy from a branch**, branch `main`, folder `/ (root)`, **Save**.
3. After a minute it is live at `https://YOUR-USERNAME.github.io/REPO-NAME/`.

## Updating course data

All course data lives in `data/courses.json` (explained in [`DATA_NOTES.md`](DATA_NOTES.md)). Edit it, reload the page, done. Raise `meta.version` after edits; saved plans keep working.

## Rules in short

- A course is locked until each hard prerequisite is placed in any semester.
- A placed course shows an amber warning if a prerequisite sits in the same or a later semester (nothing is auto-removed).
- Soft prerequisites (BRACU "SP") are advice only.

## Fonts

- **Lexend** for details (loaded from Google Fonts; see `index.html`).
- **Determination** by Lucca Cedro for titles: not bundled. Download it from [dafont](https://www.dafont.com/determination.font), check its licence, and save it as `fonts/Determination.ttf`. Pixelify Sans (SIL OFL, bundled) is the fallback.

## Project layout

```
index.html        page structure
css/style.css     themes, pixel corners, animations
js/engine.js      prerequisite rules (no DOM)
js/app.js         interface, drag and drop, tabs, themes
js/icons.js       pixel icons
data/courses.json course database
docs/             screenshots and social preview
```
