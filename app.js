/**
 * Ordstigen — Norwegian acrostic puzzle
 *
 * URL hash format:  #c=<base64(text)>
 *
 * Encoded text structure:
 *   Optional header lines of the form  key:value
 *   followed by a separator line:      ---
 *   followed by data lines:
 *     Line 1: words joined by "|"
 *     Line 2 (optional): hints joined by "|"
 *
 * Header keys (all optional):
 *   title     — custom puzzle title
 *   accent    — accent colour hex, e.g. #e9c25a
 *   highlight — cell-highlight colour hex, e.g. #e9c25a
 *   bg        — index into BACKGROUNDS array
 *
 * The solution word is never stored; it is derived from the first
 * letter of each word. BACKGROUNDS entries must never be reordered
 * or removed — only appended — so that existing URLs remain valid.
 */

'use strict';

/* ==========================================================================
   Background image catalogue
   Add new entries only at the end to keep existing URL indices valid.
   For each image, optionally place a  <file>-thumb.jpg  alongside it
   for a smaller thumbnail in the picker; the full image is used if absent.
   ========================================================================== */

var BACKGROUNDS = [
  {
    file:       'bg-bryggen.jpg',
    label:      'Bryggen, Bergen',
    author:     'scott1346',
    license:    'CC BY 2.0',
    profileUrl: 'https://www.flickr.com/photos/bluecorvette/',
    photoUrl:   'https://www.flickr.com/photos/bluecorvette/33036414222/',
    licenseUrl: 'https://creativecommons.org/licenses/by/2.0/'
  },
  {
    file : 'bg-operaen.jpg',
    label : 'Operaen, Oslo',
    author : 'Helge Høifødt',
    license : 'CC BY-SA 4.0',
    profileUrl : 'https://commons.wikimedia.org/wiki/User:Helge_H%C3%B8if%C3%B8dt',
    photoUrl : 'https://commons.wikimedia.org/wiki/File:Deichman_Bj%C3%B8rvika_og_Operaen_med_Dronning_Eufemias_gate_og_Operagata.jpg',
    licenseUrl : 'https://creativecommons.org/licenses/by-sa/4.0/'
  },
  {
    file : 'bg-munch.jpg',
    label : 'Munch-museet, Oslo',
    author : 'Helge Høifødt',
    license : 'CC BY-SA 4.0',
    profileUrl : 'https://commons.wikimedia.org/wiki/User:Helge_H%C3%B8if%C3%B8dt',
    photoUrl : 'https://commons.wikimedia.org/wiki/File:MUNCH_Munch_Museum_Oslo_opened_22_October_2021.jpg',
    licenseUrl : 'https://creativecommons.org/licenses/by-sa/4.0/'
  }
  /* Add more entries here, e.g.:
  {
    file:       'bg-floyen.jpg',
    label:      'Fløyen',
    author:     'Photographer Name',
    license:    'CC BY 2.0',
    profileUrl: 'https://...',
    photoUrl:   'https://...',
    licenseUrl: 'https://creativecommons.org/licenses/by/2.0/'
  }
  */
];

var DEFAULT_ACCENT    = '#e9c25a';
var DEFAULT_HIGHLIGHT = DEFAULT_ACCENT;
var DEFAULT_BG        = 0;


/* ==========================================================================
   URL encoding / decoding
   ========================================================================== */

function b64Encode(str) {
  var raw = btoa(str);
  return raw.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64Decode(encoded) {
  var standard = encoded.replace(/-/g, '+').replace(/_/g, '/');
  return atob(standard);
}

function encodeState(state) {
  var lines = [];

  // Header — only write non-default values to keep URLs short
  if (state.title && state.title.trim())              lines.push('title:' + state.title.trim());
  if (state.accent    && state.accent    !== DEFAULT_ACCENT)    lines.push('accent:'    + state.accent);
  /*if (state.highlight && state.highlight !== DEFAULT_HIGHLIGHT) lines.push('highlight:' + state.highlight);*/
  if (typeof state.bg === 'number' && state.bg !== DEFAULT_BG)  lines.push('bg:'        + state.bg);

  // Separator (only needed when there is a header)
  if (lines.length > 0) lines.push('---');

  // Data
  lines.push(state.words.join('|'));
  var hasHints = (state.hints || []).some(function (h) { return h && h.trim(); });
  if (hasHints) lines.push(state.hints.map(function (h) { return h || ''; }).join('|'));

  return b64Encode(lines.join('\n'));
}

function decodeState(encoded) {
  try {
    var text  = b64Decode(encoded);
    if (!text) return null;

    var lines  = text.split('\n');
    var header = {};
    var dataStart = 0;

    // Parse optional header
    var sepIdx = lines.indexOf('---');
    if (sepIdx !== -1) {
      for (var i = 0; i < sepIdx; i++) {
        var colonIdx = lines[i].indexOf(':');
        if (colonIdx !== -1) {
          var key = lines[i].slice(0, colonIdx).trim();
          var val = lines[i].slice(colonIdx + 1).trim();
          header[key] = val;
        }
      }
      dataStart = sepIdx + 1;
    }

    var words = lines[dataStart].split('|').map(function (w) { return w.toUpperCase(); });
    var hints = lines[dataStart + 1]
      ? lines[dataStart + 1].split('|')
      : words.map(function () { return ''; });
    var sol = words.map(function (w) { return w[0] || ''; }).join('');
    return {
      sol:       sol,
      words:     words,
      hints:     hints,
      title:     header.title     || '',
      accent:    header.accent    || DEFAULT_ACCENT,
      bg:        header.bg !== undefined ? parseInt(header.bg, 10) : DEFAULT_BG
    };
  } catch (e) {
    return null;
  }
}

function loadFromHash() {
  
  var match = location.hash.match(/^#c=(.+)$/);
  return match ? decodeState(match[1]) : null;
}

function saveToHash(state) {
  location.hash = 'c=' + encodeState(state);
}


/* ==========================================================================
   Theme application
   Called on load and whenever the editor changes a theme value.
   ========================================================================== */

function applyTheme(state) {
  var root   = document.documentElement;
  var accent    = (state && state.accent)    || DEFAULT_ACCENT;
  var bgIdx     = (state && typeof state.bg === 'number') ? state.bg : DEFAULT_BG;
  var bg        = BACKGROUNDS[bgIdx] || BACKGROUNDS[0];

  root.style.setProperty('--color-accent',          accent);
  root.style.setProperty('--color-cell-highlight',  accent);
  root.style.setProperty('--bg-image',              "url('" + bg.file + "')");

  // Button text contrast: switch to dark text on light accent
  var btnTextColor = perceivedLuminance(accent) > 128 ? '#1a1410' : '#f0ebe0';
  root.style.setProperty('--btn-primary-text', btnTextColor);
  root.style.setProperty('--color-cell-highlight-text',btnTextColor);

  // Update photo credit footer
  var credit = document.getElementById('photoCredit');
  if (credit) {
    credit.innerHTML =
      'Bakgrunnsfoto: \u00ab' + '<a href="' + bg.photoUrl + '" target="_blank" rel="noopener">' + bg.label + '</a>' + '\u00bb av ' +
      '<a href="' + bg.profileUrl + '" target="_blank" rel="noopener">' + bg.author + '</a>' +
      ', lisensiert under ' +
      '<a href="' + bg.licenseUrl + '" target="_blank" rel="noopener">' + bg.license + '</a>';
  }

  // Page title
  var titleEl = document.getElementById('pageTitle');
  if (titleEl) {
    titleEl.textContent = (state && state.title && state.title.trim())
      ? state.title
      : 'Ordstigen';
    document.title = (state && state.title && state.title.trim())
      ? state.title
      : 'Ordstigen';
    // Reset the dot span
    var dot = document.createElement('span');
    dot.className = 'header__title-dot';
    dot.textContent = '.';
    titleEl.appendChild(dot);
  }
}

/** Returns perceived luminance 0–1 for a hex colour string. */
function perceivedLuminance(hex) {
  // Remove the hash if it exists
    hex = hex.replace(/^#/, '');

    // Extract R, G, B components from the hex string
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);

    // Apply the standard ITU-R BT.601 formula
    return (0.299 * r) + (0.587 * g) + (0.114 * b);
}


/* ==========================================================================
   Helpers
   ========================================================================== */

function normalizeWord(s) {
  return (s || '').toUpperCase().replace(/[^A-ZÆØÅ ]/g, '').replace(/ +/g, ' ');
}

function normalizeSolution(s) {
  return (s || '').toUpperCase().replace(/[^A-ZÆØÅ]/g, '');
}

function escapeAttr(s) {
  return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

function hexToHsv(hex) {
  var r = parseInt(hex.slice(1, 3), 16) / 255;
  var g = parseInt(hex.slice(3, 5), 16) / 255;
  var b = parseInt(hex.slice(5, 7), 16) / 255;
  var max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  var h = 0, s = max === 0 ? 0 : d / max, v = max;
  if (d > 0) {
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }
  return { h: h * 360, s: s, v: v };
}

function hsvToHex(h, s, v) {
  var i = Math.floor(h / 60) % 6;
  var f = h / 60 - Math.floor(h / 60);
  var p = v * (1 - s), q = v * (1 - f * s), t = v * (1 - (1 - f) * s);
  var rgb = [[v,t,p],[q,v,p],[p,v,t],[p,q,v],[t,p,v],[v,p,q]][i];
  return '#' + rgb.map(function (x) {
    return Math.round(x * 255).toString(16).padStart(2, '0');
  }).join('');
}

function showToast(msg) {
  var t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('toast--visible');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(function () {
    t.classList.remove('toast--visible');
  }, 2200);
}

function showSolutionWord(sol) {
  var el = document.getElementById('solWord');
  el.innerHTML = sol.split('').map(function (ch, i) {
    return '<span class="celebration__letter" style="animation-delay:' + (i * 0.07) + 's">' + ch + '</span>';
  }).join('');
}

function launchConfetti(originEl) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var canvas = document.getElementById('confettiCanvas');
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.id = 'confettiCanvas';
    canvas.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:999;';
    document.body.appendChild(canvas);
  }
  if (canvas._rafId) cancelAnimationFrame(canvas._rafId);
  canvas.width  = window.innerWidth;
  canvas.height = window.innerHeight;

  var ctx    = canvas.getContext('2d');
  var rect   = originEl ? originEl.getBoundingClientRect() : { left: canvas.width / 2, top: canvas.height / 2, width: 0, height: 0 };
  var ox     = rect.left + rect.width / 2;
  var oy     = rect.top  + rect.height / 2;
  var accent = getComputedStyle(document.documentElement).getPropertyValue('--color-accent').trim() || '#e9c25a';
  var colors = [accent, '#ffffff', '#f0ebe0', '#d4a843', '#fff8e7'];

  var particles = [];
  for (var i = 0; i < 90; i++) {
    var angle = Math.random() * Math.PI * 2;
    var speed = 5 + Math.random() * 9;
    particles.push({
      x: ox, y: oy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 7,
      w: 7 + Math.random() * 6,
      h: 3 + Math.random() * 3,
      rot: Math.random() * Math.PI * 2,
      rspd: (Math.random() - 0.5) * 0.28,
      color: colors[Math.floor(Math.random() * colors.length)]
    });
  }

  var start = null;
  var DURATION = 2800;

  function tick(ts) {
    if (!start) start = ts;
    var t = ts - start;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    var alive = false;
    particles.forEach(function (p) {
      p.x   += p.vx;
      p.y   += p.vy;
      p.vy  += 0.28;
      p.vx  *= 0.99;
      p.rot += p.rspd;
      var alpha = Math.max(0, 1 - t / DURATION);
      if (alpha > 0) {
        alive = true;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
    });
    if (alive) {
      canvas._rafId = requestAnimationFrame(tick);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      canvas._rafId = null;
    }
  }
  canvas._rafId = requestAnimationFrame(tick);
}


/* ==========================================================================
   Player view
   ========================================================================== */

function renderPlayer(state) {
  var view = document.getElementById('playerView');
  view.innerHTML = '';

  applyTheme(state);

  if (!state || !state.sol || !state.words || state.words.length === 0) {
    view.innerHTML =
      '<div class="empty-state">' +
      '<p class="empty-state__heading">Ingen oppgave lastet</p>' +
      '<p>Trykk på <em>Rediger</em> for å lage en ny oppgave.</p>' +
      '</div>';
    return;
  }

  var sol   = normalizeSolution(state.sol);
  var words = state.words.map(normalizeWord);
  var hints = state.hints || [];

  // Grid
  var wrap = document.createElement('div');
  wrap.className = 'grid-wrap';

  var grid = document.createElement('div');
  grid.className = 'grid';
  grid.id = 'grid';

  words.forEach(function (word, ri) {
    var row = document.createElement('div');
    row.className = 'row';
    row.dataset.row = ri;

    var colIdx = 0;
    for (var ci = 0; ci < word.length; ci++) {
      if (word[ci] === ' ') {
        var gap = document.createElement('div');
        gap.className = 'gap';
        row.appendChild(gap);
        continue;
      }
      var cell = document.createElement('input');
      cell.type = 'text';
      cell.maxLength = 1;
      cell.className = 'cell' + (colIdx === 0 ? ' cell--highlight' : '');
      cell.dataset.row = ri;
      cell.dataset.col = colIdx;
      cell.dataset.answer = word[ci];
      cell.autocomplete = 'off';
      cell.autocapitalize = 'characters';
      cell.spellcheck = false;
      cell.inputMode = 'text';
      cell.setAttribute('aria-label', 'Rad ' + (ri + 1) + ', bokstav ' + (colIdx + 1));
      row.appendChild(cell);
      colIdx++;
    }

    // Hint
    if (hints[ri] && hints[ri].trim()) {
      var mark = document.createElement('span');
      mark.className = 'hint-mark';
      mark.textContent = '?';
      mark.dataset.hint = hints[ri];
      mark.tabIndex = 0;
      mark.setAttribute('role', 'button');
      mark.setAttribute('aria-label', 'Vis hint for rad ' + (ri + 1));
      row.appendChild(mark);
    }

    grid.appendChild(row);
  });

  wrap.appendChild(grid);
  view.appendChild(wrap);

  // Action buttons
  var actions = document.createElement('div');
  actions.className = 'actions';
  actions.innerHTML =
    '<button class="btn btn--primary" id="btnCheck">Sjekk løsning</button>' +
    '<button class="btn" id="btnReveal">Vis løsning</button>' +
    '<button class="btn" id="btnReset">Nullstill</button>';
  view.appendChild(actions);

  // Celebration area
  var celeb = document.createElement('div');
  celeb.className = 'celebration';
  celeb.id = 'celebration';
  celeb.innerHTML =
    '<div class="celebration__label">Løsning</div>' +
    '<div class="celebration__word" id="solWord"></div>';
  view.appendChild(celeb);

  // Size cells, attach behavior
  sizeCells();
  window.addEventListener('resize', sizeCells);
  attachGridBehavior(grid);

  document.getElementById('btnCheck').addEventListener('click',  function () { 
    checkSolution(grid, sol); 
  });
  document.getElementById('btnReveal').addEventListener('click', function () { 
    revealSolution(grid, sol); 
  });
  document.getElementById('btnReset').addEventListener('click',  function () { 
    resetGrid(grid); 
  });

  attachHintBehavior(view);
}


/* ---------- Cell sizing ---------- */

function sizeCells() {
  var grid = document.getElementById('grid');
  if (!grid) return;

  var maxUnits = 1;
  grid.querySelectorAll('.row').forEach(function (row) {
    var units = 0;
    row.querySelectorAll('.cell, .gap').forEach(function (el) {
      units += el.classList.contains('gap') ? 0.55 : 1;
    });
    if (row.querySelector('.hint-mark')) units += 0.85;
    if (units > maxUnits) maxUnits = units;
  });

  var available = Math.min(window.innerWidth - 32, 900);
  var cs = Math.floor((available - (maxUnits - 1) * 4) / maxUnits);
  var clamped = Math.max(24, Math.min(48, cs));
  grid.style.setProperty('--cell-size', clamped + 'px');
}


/* ---------- Grid keyboard behaviour ---------- */

function attachGridBehavior(grid) {
  var cells = Array.from(grid.querySelectorAll('.cell'));

  function cellsInRow(r) {
    return cells
      .filter(function (c) { return +c.dataset.row === r; })
      .sort(function (a, b) { return +a.dataset.col - +b.dataset.col; });
  }

  function focusNext(cell) {
    var r = +cell.dataset.row;
    var c = +cell.dataset.col;
    var row = cellsInRow(r);
    var next = row.find(function (x) { return +x.dataset.col === c + 1; });
    if (next) { next.focus(); return; }
    var nextRow = cellsInRow(r + 1);
    var empty = nextRow.find(function (x) { return !x.value; });
    if (empty) empty.focus();
    else if (nextRow[0]) nextRow[0].focus();
  }

  function focusPrev(cell) {
    var r = +cell.dataset.row;
    var c = +cell.dataset.col;
    var row = cellsInRow(r);
    var prev = row.find(function (x) { return +x.dataset.col === c - 1; });
    if (prev) { prev.focus(); return; }
    var prevRow = cellsInRow(r - 1);
    if (prevRow.length) prevRow[prevRow.length - 1].focus();
  }

  function focusVertical(cell, dir) {
    var r = +cell.dataset.row;
    var c = +cell.dataset.col;
    var targetRow = cellsInRow(r + dir);
    if (!targetRow.length) return;
    var target = targetRow.find(function (x) { return +x.dataset.col === c; });
    if (!target) target = targetRow[Math.min(c, targetRow.length - 1)];
    target.focus();
  }

  cells.forEach(function (cell) {
    cell.addEventListener('input', function () {
      cell.classList.remove('cell--correct', 'cell--incorrect');
      var v = (cell.value || '').toUpperCase().replace(/[^A-ZÆØÅ]/g, '');
      if (v.length > 1) v = v.slice(-1);
      cell.value = v;
      if (v) focusNext(cell);
    });

    cell.addEventListener('keydown', function (e) {
      switch (e.key) {
        case 'Backspace':
          if (!cell.value) {
            e.preventDefault();
            focusPrev(cell);
            var focused = document.activeElement;
            if (focused && focused.classList.contains('cell')) {
              focused.value = '';
              focused.classList.remove('cell--correct', 'cell--incorrect');
            }
          }
          break;
        case 'ArrowRight': 
          e.preventDefault(); focusNext(cell); break;
        case 'ArrowLeft':  
          e.preventDefault(); focusPrev(cell); break;
        case 'ArrowDown': 
          e.preventDefault(); focusVertical(cell, 1); break;
        case 'ArrowUp':    
          e.preventDefault(); focusVertical(cell, -1); break;
        case 'Tab': {
          e.preventDefault();
          var dir = e.shiftKey ? -1 : 1;
          var nextRow = cellsInRow(+cell.dataset.row + dir);
          if (nextRow.length) {
            var empty = nextRow.find(function (x) { return !x.value; });
            (empty || nextRow[0]).focus();
          }
          break;
        }
        /*case 'Enter':
          e.preventDefault();
          document.getElementById('btnCheck').click();
          break;*/
      }
    });

    cell.addEventListener('focus', function () { cell.select(); });
  });

  if (cells[0]) setTimeout(function () { cells[0].focus(); }, 100);
}


/* ---------- Check / reveal / reset ---------- */

function checkSolution(grid, sol) {
  var cells = grid.querySelectorAll('.cell');
  var allCorrect = true;
  var allFilled = true;

  cells.forEach(function (cell) {
    var v = (cell.value || '').toUpperCase();
    cell.classList.remove('cell--correct', 'cell--incorrect');
    if (!v) { allFilled = false; allCorrect = false; return; }
    if (v === cell.dataset.answer) {
      cell.classList.add('cell--correct');
    } else {
      cell.classList.add('cell--incorrect');
      allCorrect = false;
    }
  });

  var celeb = document.getElementById('celebration');
  if (allCorrect && allFilled) {
    showSolutionWord(sol);
    celeb.classList.add('celebration--show');
    setTimeout(function () { launchConfetti(celeb); }, 350);
  } else {
    celeb.classList.remove('celebration--show');
  }
}

function revealSolution(grid, sol) {
  grid.querySelectorAll('.cell').forEach(function (cell) {
    cell.value = cell.dataset.answer;
    cell.classList.remove('cell--correct', 'cell--incorrect');
    cell.disabled = true;
  });
  var celeb = document.getElementById('celebration');
  showSolutionWord(sol);
  celeb.classList.add('celebration--show');
  setTimeout(function () { launchConfetti(celeb); }, 350);
  document.getElementById('btnCheck').disabled  = true;
  document.getElementById('btnReveal').disabled = true;
}

function resetGrid(grid) {
  grid.querySelectorAll('.cell').forEach(function (cell) {
    cell.value = '';
    cell.classList.remove('cell--correct', 'cell--incorrect');
    cell.disabled = false;
  });
  document.getElementById('btnCheck').disabled  = false;
  document.getElementById('btnReveal').disabled = false;
  document.getElementById('celebration').classList.remove('celebration--show');
  var first = grid.querySelector('.cell');
  if (first) first.focus();
}


/* ---------- Hint tooltips ---------- */

function attachHintBehavior(view) {
  var activeTip = null;
  var activeMark = null;

  function closeTip() {
    if (activeTip) { activeTip.remove(); activeTip = null; }
    if (activeMark) { activeMark.classList.remove('hint-mark--open'); activeMark = null; }
  }

  function showTip(mark) {
    closeTip();

    var tip = document.createElement('div');
    tip.className = 'tooltip';
    tip.textContent = mark.dataset.hint;
    document.body.appendChild(tip);

    var rect = mark.getBoundingClientRect();
    tip.style.top = (window.scrollY + rect.top + rect.height / 2 - tip.offsetHeight / 2) + 'px';

    var left = window.scrollX + rect.right + 12;
    if (left + tip.offsetWidth > window.innerWidth - 8) {
      left = window.scrollX + rect.left - tip.offsetWidth - 12;
    }
    tip.style.left = Math.max(8, left) + 'px';

    activeTip = tip;
    activeMark = mark;
    mark.classList.add('hint-mark--open');
  }

  view.querySelectorAll('.hint-mark').forEach(function (mark) {
    mark.addEventListener('mouseenter', function () { showTip(mark); });
    mark.addEventListener('mouseleave', function () { 
      if (activeMark === mark) closeTip(); 
    });
    mark.addEventListener('click', function (e) {
      e.stopPropagation();
      if (activeMark === mark) closeTip(); 
      else showTip(mark);
    });
    mark.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (activeMark === mark) closeTip(); 
        else showTip(mark);
      } else if (e.key === 'Escape') {
        closeTip();
      }
    });
  });

  document.addEventListener('click', function (e) {
    if (activeTip && !e.target.classList.contains('hint-mark')) closeTip();
  });
  window.addEventListener('scroll', closeTip, true);
  window.addEventListener('resize', closeTip);
}


/* ==========================================================================
   Editor view
   ========================================================================== */

function renderEditor(initial) {
  var view = document.getElementById('editorView');
  view.innerHTML = '';

  // Working copy of editor state
  var state = {
    sol:       initial && initial.sol       ? normalizeSolution(initial.sol) : '',
    words:     initial && initial.words     ? initial.words.map(normalizeWord) : [],
    hints:     initial && initial.hints     ? initial.hints.slice() : [],
    title:     initial && initial.title     ? initial.title : '',
    accent:    initial && initial.accent    ? initial.accent    : DEFAULT_ACCENT,
    bg:        initial && typeof initial.bg === 'number' ? initial.bg : DEFAULT_BG
  };

  applyTheme(state);

  // ---- Scaffold ----
  var ed = document.createElement('div');
  ed.className = 'editor';

  ed.innerHTML =
    '<h2 class="editor__title">Lag oppgave</h2>' +

    // Title
    '<div class="field">' +
    '  <label class="field__label" for="titleInput">Tittel på oppgaven</label>' +
    '  <input type="text" class="field__input" id="titleInput"' +
    '         placeholder="F.eks. Juleordstigen" value="' + escapeAttr(state.title) + '">' +
    '</div>' +

    // Solution word
    '<div class="field">' +
    '  <label class="field__label" for="solInput">Løsningsord</label>' +
    '  <input type="text" class="field__input" id="solInput"' +
    '         placeholder="F.eks. JULAFTEN" value="' + escapeAttr(state.sol) + '">' +
    '</div>' +

    // Row words + hints
    '<div class="field">' +
    '  <label class="field__label">Ordrekker — første bokstav må stemme med løsningsordet</label>' +
    '  <div class="rows-editor" id="rowsEditor"></div>' +
    '</div>' +

    // Colours
    '<div class="field">' +
    '  <label class="field__label" for="accentHex">Aksentfarge</label>' +
    '  <div class="cp-wrap" id="cpWrap">' +
    '    <button type="button" class="cp-swatch" id="accentSwatch" style="background:' + escapeAttr(state.accent) + '" aria-label="Åpne fargevelger"></button>' +
    '    <input type="text" class="color-picker-hex" id="accentHex" maxlength="7" spellcheck="false" value="' + escapeAttr(state.accent) + '">' +
    '    <div class="cp-popover" id="cpPopover" hidden>' +
    '      <div class="cp-canvas-wrap" id="cpCanvasWrap">' +
    '        <canvas class="cp-canvas" id="cpCanvas"></canvas>' +
    '        <div class="cp-thumb" id="cpThumb"></div>' +
    '      </div>' +
    '      <div class="cp-hue-wrap">' +
    '        <input type="range" class="cp-hue" id="cpHue" min="0" max="359" step="1">' +
    '      </div>' +
    '    </div>' +
    '  </div>' +
    '</div>' +

    // Background picker
    '<div class="field">' +
    '  <label class="field__label">Bakgrunnsbilde</label>' +
    '  <div class="bg-picker" id="bgPicker"></div>' +
    '</div>' +

    // Actions
    '<div class="editor__actions">' +
    '  <button class="btn btn--primary" id="btnGenerate">Generer lenke</button>' +
    '  <button class="btn" id="btnPreview">Forhåndsvis</button>' +
    '</div>' +
    '<div class="link-output" id="linkOut">' +
    '  <span class="link-output__url" id="linkUrl"></span>' +
    '  <div class="link-output__qr" id="linkQr"></div>' +
    '</div>';

  view.appendChild(ed);

  // ---- Refs ----
  var rowsEditor   = ed.querySelector('#rowsEditor');
  var solInput     = ed.querySelector('#solInput');
  var titleInput   = ed.querySelector('#titleInput');
  var accentHex    = ed.querySelector('#accentHex');
  var accentSwatch = ed.querySelector('#accentSwatch');
  var cpPopover    = ed.querySelector('#cpPopover');
  var cpCanvasWrap = ed.querySelector('#cpCanvasWrap');
  var cpCanvas     = ed.querySelector('#cpCanvas');
  var cpThumb      = ed.querySelector('#cpThumb');
  var cpHue        = ed.querySelector('#cpHue');
  var bgPicker     = ed.querySelector('#bgPicker');

  function getSol() { return normalizeSolution(solInput.value); }

  // ---- Row editor ----
  function renderRows() {
    var sol = getSol();
    rowsEditor.innerHTML = '';
    var n = Math.max(sol.length, state.words.length);

    for (var i = 0; i < n; i++) {
      var required = sol[i] || '?';
      var word = state.words[i] || '';
      var hint = state.hints[i] || '';
      var isInvalid = word && word[0] !== required;

      var row = document.createElement('div');
      row.className = 'row-edit';
      row.innerHTML =
        '<div class="row-edit__letter">' + required + '</div>' +
        '<input type="text" class="row-edit__input' + (isInvalid ? ' row-edit__input--invalid' : '') + '"' +
        '  data-i="' + i + '" placeholder="Ord som starter med ' + required + '"' +
        '  value="' + escapeAttr(word) + '">' +
        '<input type="text" class="row-edit__input row-edit__input--hint"' +
        '  data-i="' + i + '" placeholder="Hint (valgfri)" value="' + escapeAttr(hint) + '">' +
        '<button class="row-edit__remove" data-i="' + i + '"' +
        '  title="Fjern rad" aria-label="Fjern rad ' + (i + 1) + '">×</button>';
      rowsEditor.appendChild(row);
    }

    // Add row buttom
    var addBtn = document.createElement('button');
    addBtn.className = 'btn';
    addBtn.textContent = '+ Legg til rad';
    addBtn.style.marginTop = '8px';
    addBtn.style.alignSelf = 'flex-start';
    addBtn.addEventListener('click', function () {
      state.words.push('');
      state.hints.push('');
      renderRows();
    });
    rowsEditor.appendChild(addBtn);

    // Wire word inputs
    rowsEditor.querySelectorAll('.row-edit__input:not(.row-edit__input--hint)').forEach(function (inp) {
      inp.addEventListener('input', function () {
        var idx = +inp.dataset.i;
        state.words[idx] = normalizeWord(inp.value);
        var req = getSol()[idx] || '';
        inp.classList.toggle('row-edit__input--invalid', !!(state.words[idx] && state.words[idx][0] !== req));
        if (inp.value !== state.words[idx]) inp.value = state.words[idx];
      });
    });

    // Wire hint inputs
    rowsEditor.querySelectorAll('.row-edit__input--hint').forEach(function (inp) {
      inp.addEventListener('input', function () {
        state.hints[+inp.dataset.i] = inp.value;
      });
    });

    // Wire remove buttons
    rowsEditor.querySelectorAll('.row-edit__remove').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var idx = +btn.dataset.i;
        state.words.splice(idx, 1);
        state.hints.splice(idx, 1);
        renderRows();
      });
    });
  }

  // ---- Background picker ----
  function renderBgPicker() {
    bgPicker.innerHTML = '';
    BACKGROUNDS.forEach(function (bg, idx) {
      var thumbFile = bg.file.replace(/(\.[^.]+)$/, '-thumb$1');
      var card = document.createElement('button');
      card.className  = 'bg-card' + (state.bg === idx ? ' bg-card--selected' : '');
      card.type       = 'button';
      card.setAttribute('aria-label', bg.label);
      card.setAttribute('aria-pressed', state.bg === idx ? 'true' : 'false');

      // Try thumb first; fall back to full image via onerror
      card.innerHTML =
        '<img class="bg-card__thumb"' +
        '  src="' + escapeAttr(thumbFile) + '"' +
        '  onerror="this.src=\'' + escapeAttr(bg.file) + '\'"' +
        '  alt="' + escapeAttr(bg.label) + '" loading="lazy">' +
        '<span class="bg-card__label">' + escapeAttr(bg.label) + '</span>';

      card.addEventListener('click', function () {
        state.bg = idx;
        applyTheme(state);
        renderBgPicker(); // re-render to update selected state
      });

      bgPicker.appendChild(card);
    });
  }

  // ---- Custom colour picker ----
  var cpHsv = hexToHsv(state.accent);

  function drawCpCanvas() {
    var dpr = window.devicePixelRatio || 1;
    var w   = cpCanvasWrap.offsetWidth;
    var h   = cpCanvasWrap.offsetHeight;
    if (cpCanvas.width !== w * dpr || cpCanvas.height !== h * dpr) {
      cpCanvas.width  = w * dpr;
      cpCanvas.height = h * dpr;
    }
    var ctx = cpCanvas.getContext('2d');
    ctx.save();
    ctx.scale(dpr, dpr);
    var gradH = ctx.createLinearGradient(0, 0, w, 0);
    gradH.addColorStop(0, '#fff');
    gradH.addColorStop(1, 'hsl(' + cpHsv.h + ',100%,50%)');
    ctx.fillStyle = gradH;
    ctx.fillRect(0, 0, w, h);
    var gradV = ctx.createLinearGradient(0, 0, 0, h);
    gradV.addColorStop(0, 'rgba(0,0,0,0)');
    gradV.addColorStop(1, '#000');
    ctx.fillStyle = gradV;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  function positionCpThumb() {
    cpThumb.style.left = (cpHsv.s * cpCanvasWrap.offsetWidth)  + 'px';
    cpThumb.style.top  = ((1 - cpHsv.v) * cpCanvasWrap.offsetHeight) + 'px';
  }

  function syncFromHsv() {
    var hex = hsvToHex(cpHsv.h, cpHsv.s, cpHsv.v);
    state.accent = hex;
    accentHex.value = hex;
    accentSwatch.style.background = hex;
    positionCpThumb();
    applyTheme(state);
  }

  function openCpPopover() {
    cpPopover.hidden = false;
    drawCpCanvas();
    positionCpThumb();
    cpHue.value = Math.round(cpHsv.h);
  }

  accentSwatch.addEventListener('click', function (e) {
    e.stopPropagation();
    if (cpPopover.hidden) openCpPopover();
    else cpPopover.hidden = true;
  });

  cpHue.addEventListener('input', function () {
    cpHsv.h = +cpHue.value;
    drawCpCanvas();
    syncFromHsv();
  });

  var cpDragging = false;
  function pickSV(e) {
    var pt   = e.touches ? e.touches[0] : e;
    var rect = cpCanvasWrap.getBoundingClientRect();
    cpHsv.s  = Math.max(0, Math.min(1, (pt.clientX - rect.left)  / rect.width));
    cpHsv.v  = Math.max(0, Math.min(1, 1 - (pt.clientY - rect.top) / rect.height));
    syncFromHsv();
  }

  cpCanvasWrap.addEventListener('mousedown', function (e) {
    cpDragging = true; pickSV(e); e.preventDefault();
  });
  document.addEventListener('mousemove', function (e) {
    if (cpDragging && cpCanvas.isConnected) pickSV(e);
  });
  document.addEventListener('mouseup', function () { cpDragging = false; });

  cpCanvasWrap.addEventListener('touchstart', function (e) {
    cpDragging = true; pickSV(e); e.preventDefault();
  }, { passive: false });
  document.addEventListener('touchmove', function (e) {
    if (cpDragging && cpCanvas.isConnected) pickSV(e);
  }, { passive: false });
  document.addEventListener('touchend', function () { cpDragging = false; });

  document.addEventListener('click', function (e) {
    if (!cpPopover.hidden && !cpPopover.contains(e.target) && e.target !== accentSwatch) {
      cpPopover.hidden = true;
    }
  });

  accentHex.addEventListener('input', function () {
    var hex = accentHex.value.trim().replace(/^#/, '');
    if (/^[0-9a-fA-F]{3}$/.test(hex)) {
      hex = hex[0]+hex[0]+hex[1]+hex[1]+hex[2]+hex[2];
    }
    if (/^[0-9a-fA-F]{6}$/.test(hex)) {
      var full = '#' + hex.toLowerCase();
      state.accent = full;
      accentSwatch.style.background = full;
      cpHsv = hexToHsv(full);
      cpHue.value = Math.round(cpHsv.h);
      if (!cpPopover.hidden) { drawCpCanvas(); positionCpThumb(); }
      applyTheme(state);
    }
  });



  // ---- Title ----
  titleInput.addEventListener('input', function () {
    state.title = titleInput.value;
    applyTheme(state);
  });

  // ---- Solution word ----
  solInput.addEventListener('input', function () {
    solInput.value = solInput.value.toUpperCase().replace(/[^A-ZÆØÅ]/g, '');
    renderRows();
  });

  // Generate link
  ed.querySelector('#btnGenerate').addEventListener('click', function () {
    var sol = getSol();
    if (!sol) { showToast('Skriv inn et løsningsord'); return; }
    if (state.words.length !== sol.length) {
      showToast('Trenger ' + sol.length + ' ordrekker, har ' + state.words.length);
      return;
    }
    for (var i = 0; i < sol.length; i++) {
      if (!state.words[i]) { showToast('Rad ' + (i + 1) + ' mangler ord'); return; }
      if (state.words[i][0] !== sol[i]) {
        showToast('Rad ' + (i + 1) + ' må starte med "' + sol[i] + '"');
        return;
      }
    }

    var payload = {
      sol: sol,
      words: state.words,
      hints: state.hints,
      title: state.title,
      accent: state.accent,
      bg: state.bg
    };
    var url = location.origin + location.pathname + '#c=' + encodeState(payload);
    var out = ed.querySelector('#linkOut');
    ed.querySelector('#linkUrl').textContent = url;
    out.classList.add('link-output--visible');
    var qrcode = new QRCode(
      document.getElementById('linkQr'),
      {
        text : url,
        width : 120,
        height : 128,
        margin : 1
      }
    );
    

    if (navigator.clipboard) {
      navigator.clipboard.writeText(url).then(
        function () { showToast('Lenke kopiert'); },
        function () { showToast('Lenke generert'); }
      );
    } else {
      showToast('Lenke generert');
    }
  });

  // Preview
  ed.querySelector('#btnPreview').addEventListener('click', function () {
    var sol = getSol();
    if (!sol || state.words.length === 0) { showToast('Fyll ut oppgaven først'); return; }
    saveToHash({
      sol: sol,
      words: state.words,
      hints: state.hints,
      title: state.title,
      accent: state.accent,
      bg: state.bg
    });
    switchMode(false);
  });

  // ---- Initial render ----
  renderRows();
  renderBgPicker();
}


/* ==========================================================================
   Mode switching & init
   ========================================================================== */

function switchMode(toEditor) {
  document.getElementById('playerView').style.display = toEditor ? 'none' : '';
  document.getElementById('editorView').style.display = toEditor ? '' : 'none';
  document.getElementById('modeToggle').textContent = toEditor ? 'Tilbake' : 'Rediger';

  if (toEditor) {
    renderEditor(loadFromHash());
  } else {
    renderPlayer(loadFromHash());
  }
}

document.getElementById('modeToggle').addEventListener('click', function () {
  var isEditor = document.getElementById('editorView').style.display !== 'none';
  switchMode(!isEditor);
});

window.addEventListener('hashchange', function () {
  var isEditor = document.getElementById('editorView').style.display !== 'none';
  if (!isEditor) renderPlayer(loadFromHash());
});

// Boot
(function init() {
  var state = loadFromHash();
  var wantEditor = new URLSearchParams(location.search).has('edit') || !state;
  switchMode(wantEditor);
}());
