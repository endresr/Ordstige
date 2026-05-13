# Ordstigen

A Norwegian acrostic puzzle — share a custom word puzzle as a single URL, with no server required.

---

## What it is

**Ordstigen** (lit. *word ladder*) is a browser-based acrostic puzzle inspired by *Påskenøtter* and *Julenøtter*. The solver fills in a grid of words; the first letter of each word spells out a hidden solution word read top to bottom. The intended use is for it to supplement a puzzle given through external sources (video, oral or written).

Every puzzle lives entirely in the URL hash — no database, no backend, no login.

---

## Features

- **Instant sharing** — the full puzzle encodes into a `#c=…` URL you can copy or scan as a QR code
- **Custom theming** — choose an accent colour with the inline colour picker and select a background photo
- **Optional hints** — attach a hint to any row, shown on demand via a `?` button
- **Keyboard navigation** — arrow keys, Tab, and Backspace move between cells naturally
- **Editor built in** — create and preview puzzles in the same page, no separate tool needed
- **Zero dependencies** — one HTML file, one JS file, one CSS file

---

## Using a puzzle

Open a puzzle link. The highlighted cells (first column) are what you fill in.

| Button | Action |
|---|---|
| **Sjekk løsning** | Mark cells green (correct) or red (wrong) |
| **Vis løsning** | Reveal all answers and show the solution word |
| **Nullstill** | Clear the grid and start over |

Click `?` next to a row to show its hint.

---

## Creating a puzzle

Click **Rediger** in the footer to open the editor.

1. Enter a **solution word** (e.g. `JULAFTEN`)
2. Fill in one **word per row** — each must start with the corresponding letter
3. Optionally add a **hint** for each row
4. Pick an **accent colour** and **background photo**
5. Click **Generer lenke** — the URL is copied to your clipboard and a QR code appears

Click **Forhåndsvis** at any point to test the puzzle as a player.

---

## URL format

```
https://example.com/index.html#c=<base64-encoded-payload>
```

The payload is a plain-text structure encoded as URL-safe base64:

```
title:My Puzzle        ← optional header keys
accent:#e9c25a
bg:1
---
WORD1|WORD2|WORD3      ← words, pipe-separated
Hint 1|Hint 2|Hint 3   ← hints, pipe-separated (omitted if all empty)
```

The solution word is **never stored** — it is derived from the first letter of each word, so sharing the URL does not spoil the answer.

---

## Adding background photos

Open [app.js](app.js) and append an entry to the `BACKGROUNDS` array at the top of the file:

```js
{
  file:       'bg-yourimage.jpg',
  label:      'Location name',
  author:     'Photographer Name',
  license:    'CC BY 2.0',
  profileUrl: 'https://...',
  photoUrl:   'https://...',
  licenseUrl: 'https://creativecommons.org/licenses/by/2.0/'
}
```

Place the image file in the project root alongside the existing backgrounds. **Only append** to this array — reordering or removing entries breaks existing URLs that reference a background by index.

---

## Running locally

No build step needed. Open `index.html` directly in a browser, or serve the folder with any static file server:

```bash
npx serve .
# or
python3 -m http.server
```

---

## Deploying

Drop the four files on any static host (GitHub Pages, Netlify, Vercel, etc.):

```
index.html
app.js
style.css
bg-*.jpg
```

---

## Project structure

```
index.html        Page shell — two section placeholders: playerView / editorView
app.js            All logic: encoding, rendering, editor, custom colour picker
style.css         Design tokens, grid, editor, colour picker, responsive rules
bg-bryggen.jpg    Background photo — Bryggen, Bergen
bg-operaen.jpg    Background photo — Operaen, Oslo
bg-munch.jpg      Background photo — Munch-museet, Oslo
```
