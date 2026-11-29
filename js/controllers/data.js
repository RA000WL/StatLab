/* ==========================================================================
   StatLab — js/controllers/data.js
   Upload (CSV / XLSX), type detection, preview, in-browser editing,
   sample dataset, and CSV export.
   ========================================================================== */
(function (global) {
  'use strict';

  var el = UI.el;

  /* -------------------------------------------------------------- parsing */

  /** RFC-4180-ish CSV reader that handles quotes, embedded commas and newlines. */
  function parseCSV(text) {
    // Strip a UTF-8 BOM so the first header name does not start with \uFEFF.
    if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
    var delim = detectDelimiter(text);
    var rows = [], row = [], field = '', i = 0, inQuotes = false;
    while (i < text.length) {
      var ch = text[i];
      if (inQuotes) {
        if (ch === '"') {
          if (text[i + 1] === '"') { field += '"'; i += 2; continue; }
          inQuotes = false; i++; continue;
        }
        field += ch; i++; continue;
      }
      if (ch === '"') { inQuotes = true; i++; continue; }
      if (ch === delim) { row.push(field); field = ''; i++; continue; }
      if (ch === '\r') { i++; continue; }
      if (ch === '\n') { row.push(field); rows.push(row); row = []; field = ''; i++; continue; }
      field += ch; i++;
    }
    if (field.length || row.length) { row.push(field); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (c) { return String(c).trim() !== ''; }); });
  }

  function detectDelimiter(text) {
    var head = text.split(/\r?\n/).slice(0, 5).join('\n');
    var counts = { ',': 0, ';': 0, '\t': 0, '|': 0 };
    var inQ = false;
    for (var i = 0; i < head.length; i++) {
      var c = head[i];
      if (c === '"') inQ = !inQ;
      else if (!inQ && counts[c] !== undefined) counts[c]++;
    }
    var best = ',', bestN = -1;
    Object.keys(counts).forEach(function (k) { if (counts[k] > bestN) { bestN = counts[k]; best = k; } });
    return bestN > 0 ? best : ',';
  }

  /** Turn a SheetJS array-of-arrays into { columns, rows }. */
  function fromAOA(aoa) {
    var trimmed = aoa.filter(function (r) {
      return r && r.some(function (c) { return c !== null && c !== undefined && String(c).trim() !== ''; });
    });
    if (!trimmed.length) throw new Error('That file has no rows.');
    var header = trimmed[0].map(function (h, i) {
      var s = h === null || h === undefined ? '' : String(h).trim();
      return s || ('Column' + (i + 1));
    });
    // Guarantee unique names so lookups by column name stay unambiguous.
    // Generated suffixes are registered too, so "A", "A", "A_2" cannot collide.
    var seen = Object.create(null);
    header = header.map(function (h) {
      var name = h;
      if (seen[name]) {
        var n = 2;
        while (seen[h + '_' + n]) n++;
        name = h + '_' + n;
      }
      seen[name] = 1;
      return name;
    });
    var rows = trimmed.slice(1).map(function (r) {
      return header.map(function (_, i) {
        var v = r[i];
        if (v === null || v === undefined) return '';
        if (v instanceof Date) return v.toISOString().slice(0, 10);
        return String(v).trim();
      });
    });
    return { columns: header, rows: rows };
  }

  function readFile(file) {
    return new Promise(function (resolve, reject) {
      var name = file.name.toLowerCase();
      var reader = new FileReader();
      reader.onerror = function () { reject(new Error('Could not read that file.')); };
      reader.onload = function (e) {
        try {
          if (/\.(csv|txt|tsv)$/.test(name)) {
            // The buffer must be decoded as text — String(arrayBuffer) would
            // produce "[object ArrayBuffer]" and silently lose every row.
            var text = new TextDecoder('utf-8').decode(new Uint8Array(e.target.result));
            resolve(fromAOA(parseCSV(text)));
          } else if (/\.xlsx?$/.test(name)) {
            if (!global.XLSX) throw new Error('The Excel library did not load. Check your connection and reload.');
            var wb = XLSX.read(new Uint8Array(e.target.result), { type: 'array' });
            var sheet = wb.Sheets[wb.SheetNames[0]];
            resolve(fromAOA(XLSX.utils.sheet_to_json(sheet, { header: 1, raw: false, defval: '' })));
          } else {
            reject(new Error('StatLab reads .csv and .xlsx files. Choose one of those.'));
          }
        } catch (err) { reject(err); }
      };
      reader.readAsArrayBuffer(file);
    });
  }

  /* ------------------------------------------------------ sample dataset */
  /* A small synthetic coffee-roastery batch log, so a student can try every
     analysis before uploading anything of their own. Origins shift the cup
     score (ANOVA), process depends on origin (chi-square), and moisture /
     roast time drive the score (regression), so every test has a real
     signal to find. */
  function sampleData() {
    var origins = ['Ethiopia', 'Colombia', 'Brazil'];
    var roasts = ['Light', 'Medium', 'Dark'];
    var washedShare = { Ethiopia: 0.8, Colombia: 0.55, Brazil: 0.25 };
    var altitudeBase = { Ethiopia: 1900, Colombia: 1600, Brazil: 1100 };
    var originBonus = { Ethiopia: 2.2, Colombia: 0.6, Brazil: -1.4 };
    // Deterministic pseudo-random so the sample is identical for everyone.
    var seed = 20260930;
    function rnd() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }
    function pick(arr) { return arr[Math.floor(rnd() * arr.length)]; }
    function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
    function gauss() { return (rnd() + rnd() + rnd() + rnd() + rnd() + rnd() - 3) / Math.sqrt(0.5); }

    var rows = [];
    for (var i = 0; i < 120; i++) {
      var origin = pick(origins);
      var roast = pick(roasts);
      var process = rnd() < washedShare[origin] ? 'Washed' : 'Natural';
      var altitude = Math.round(clamp(altitudeBase[origin] + gauss() * 120, 700, 2300));
      var charge = clamp(+(198 + gauss() * 4).toFixed(1), 188, 210);
      var roastMin = clamp(+(10.8 + gauss() * 1.4 + (roast === 'Dark' ? 1.6 : roast === 'Light' ? -1.4 : 0)).toFixed(1), 7.5, 15);
      var moisture = clamp(+(10.6 + gauss() * 1.1 - (roast === 'Dark' ? 0.6 : 0)).toFixed(1), 8, 13);
      var acidity = clamp(+(6.6 + (origin === 'Ethiopia' ? 0.9 : origin === 'Colombia' ? 0.3 : 0) +
        (roast === 'Light' ? 0.6 : roast === 'Dark' ? -0.5 : 0) + (altitude - 1500) / 400 + gauss() * 0.35).toFixed(1), 5, 9.5);
      var body = clamp(+(6.8 + (origin === 'Brazil' ? 0.7 : 0) +
        (roast === 'Dark' ? 0.7 : roast === 'Light' ? -0.4 : 0) + gauss() * 0.35).toFixed(1), 5, 9.5);
      // Cup score is built from charge temperature, moisture and roast time
      // plus an origin effect, so regression and ANOVA both find something.
      var cup = clamp(+(78 + 0.06 * charge - 1.3 * moisture + 0.35 * roastMin + originBonus[origin] + gauss() * 0.7).toFixed(1), 75, 94);
      var moistureCell = String(moisture), cupCell = String(cup);
      if (i % 29 === 0) moistureCell = '';   // a few blanks to show missing-value handling
      if (i % 41 === 0) cupCell = 'NA';
      rows.push([
        'B' + String(i + 1).padStart(3, '0'),
        origin, process, roast,
        cupCell, moistureCell, String(roastMin), String(charge),
        String(acidity), String(body), String(altitude)
      ]);
    }
    return {
      columns: ['Batch', 'Origin', 'Process', 'Roast', 'Cup_Score', 'Moisture_Pct', 'Roast_Min', 'Charge_C', 'Acidity', 'Body', 'Altitude_m'],
      rows: rows
    };
  }

  /* ------------------------------------------------------------ rendering */

  var PREVIEW_PAGE_SIZE = 60;
  var previewPage = 0;
  var rootHost = null;

  function render(host) {
    rootHost = host;
    UI.clear(host);
    if (!State.hasData()) { previewPage = 0; host.appendChild(uploadPanel()); return; }
    host.appendChild(datasetPanel());
  }

  function uploadPanel() {
    var drop = el('div', { class: 'dropzone', tabindex: '0', role: 'button', 'aria-label': 'Upload a CSV or Excel file' }, [
      el('div', { class: 'dropzone-inner' }, [
        el('div', { class: 'dropzone-icon', 'aria-hidden': 'true', html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V4M12 4L7.5 8.5M12 4l4.5 4.5"/><path d="M4 15v3.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V15"/></svg>' }),
        el('p', { class: 'dropzone-title', text: 'Drop a CSV or Excel file here' }),
        el('p', { class: 'dropzone-sub', text: 'or press Enter to choose a file' }),
        el('p', { class: 'dropzone-note', text: 'Everything is read in your browser. Nothing is uploaded to a server.' })
      ])
    ]);
    var fileInput = el('input', { type: 'file', accept: '.csv,.txt,.tsv,.xlsx,.xls', class: 'visually-hidden' });
    var status = el('div', { class: 'upload-status' });

    function handle(file) {
      if (!file) return;
      status.textContent = 'Reading ' + file.name + '…';
      readFile(file).then(function (parsed) {
        if (!parsed.rows.length) { status.textContent = 'That file has a header but no data rows.'; return; }
        State.setDataset(file.name.replace(/\.[^.]+$/, ''), parsed.columns, parsed.rows);
        UI.toast('Loaded ' + parsed.rows.length + ' rows × ' + parsed.columns.length + ' columns from ' + file.name + '.', 'ok');
      }).catch(function (err) {
        status.innerHTML = '';
        status.appendChild(UI.note('error', err.message));
      });
    }

    drop.addEventListener('click', function () { fileInput.click(); });
    drop.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInput.click(); } });
    fileInput.addEventListener('change', function () { handle(fileInput.files[0]); });
    ['dragenter', 'dragover'].forEach(function (ev) {
      drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('dragging'); });
    });
    ['dragleave', 'drop'].forEach(function (ev) {
      drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('dragging'); });
    });
    drop.addEventListener('drop', function (e) {
      if (e.dataTransfer && e.dataTransfer.files.length) handle(e.dataTransfer.files[0]);
    });

    var sample = sampleData();
    return el('div', { class: 'stack' }, [
      el('div', { class: 'page-head' }, [
        el('h2', { class: 'page-title', text: 'Start with your data' }),
        el('p', { class: 'page-lede', text: 'Upload a file, or load a sample dataset to see how StatLab works.' })
      ]),
      drop, fileInput, status,
      UI.buttonRow([
        UI.button('Load sample data', function () {
          State.setDataset('Sample roastery batches', sample.columns, sample.rows);
          UI.toast('Sample roastery loaded — 120 batches, 11 variables.', 'ok');
        }, 'primary')
      ]),
      UI.card('What StatLab expects', [
        el('ul', { class: 'bullets' }, [
          el('li', { text: 'One row per observation — a respondent, a batch, a plot — and one column per variable.' }),
          el('li', { text: 'A header row naming each variable. Names become the labels in every table, so keep them short.' }),
          el('li', { text: 'Leave a cell empty (or type NA) when a value is missing. StatLab drops that pair rather than guessing.' }),
          el('li', { text: 'Text columns are treated as categories. Numeric columns are treated as measurements. You can change any of this below.' })
        ])
      ], 'read this first')
    ]);
  }

  function datasetPanel() {
    var m = State.meta();
    var ds = State.get().dataset;
    var head = el('div', { class: 'page-head' }, [
      el('h2', { class: 'page-title', text: m.name }),
      el('p', { class: 'page-lede' }, [
        m.rows + ' rows × ' + m.cols + ' columns · ',
        m.continuous + ' continuous, ' + m.categorical + ' categorical' +
          (m.identifiers ? ', ' + m.identifiers + ' identifier' + (m.identifiers === 1 ? '' : 's') : '') +
          ' · ',
        m.missing === 0 ? 'no missing values' : (m.missing + ' missing cells')
      ])
    ]);

    var typeCard = UI.card('Variable types', [typeTable()], 'StatLab guesses these from your values. Change one if the guess is wrong — your choice is kept even when you edit cells.');
    var preview = previewTable();
    return el('div', { class: 'stack' }, [
      head,
      UI.buttonRow([
        UI.button('Replace data', function () { State.clearDataset(); }, 'ghost'),
        UI.button('Add row', function () {
          State.addRow();
          previewPage = Math.max(0, Math.ceil(State.rowCount() / PREVIEW_PAGE_SIZE) - 1);
          if (rootHost) render(rootHost);
          UI.toast('Blank row added at the end of the dataset.');
        }),
        UI.button('Delete last row', function () {
          if (!State.rowCount()) return;
          State.deleteRow(State.rowCount() - 1);
          UI.toast('Last row deleted.');
        }, 'ghost'),
        UI.button('Download as CSV', function () { exportCSV(); UI.toast('CSV exported.', 'ok'); }, 'ghost'),
        UI.button('Remove dataset', function () { State.clearDataset(); UI.toast('Dataset removed.'); }, 'ghost danger')
      ]),
      typeCard,
      preview
    ]);
  }

  function typeTable() {
    var ds = State.get().dataset;
    var rows = ds.columns.map(function (c, ci) {
      // Compare the stored type against a fresh read of the same column.
      var guess = State.detectColumn(ds.rows.map(function (r) { return r[ci]; }));
      return { name: c.name, type: c.type, detail: typeDetail(c), guess: guess.type, ci: ci };
    });
    var cols = [
      { key: 'name', label: 'Variable', align: 'left', mono: false },
      { key: 'type', label: 'Use as', align: 'left', mono: false, render: function (r) {
          return UI.select(
            [{ value: 'continuous', label: 'Continuous (measure)' },
             { value: 'categorical', label: 'Categorical (group)' },
             { value: 'identifier', label: 'Identifier (exclude from analysis)' }],
            r.type,
            function (v) { State.setColumnType(r.name, v); },
            { class: 'input input-sm', id: 'type_' + r.ci, 'aria-label': 'Type for ' + r.name }
          );
        }
      },
      { key: 'detail', label: 'Detected', align: 'left', mono: false },
      { key: 'guess', label: 'StatLab read it as', align: 'left', mono: false, render: function (r) {
          var cls = r.guess === 'continuous' ? 'tag-cont' : r.guess === 'identifier' ? 'tag-id' : 'tag-cat';
          return el('span', { class: 'tag ' + cls, text: r.guess });
        }
      }
    ];
    return UI.table(cols, rows);
  }

  function typeDetail(c) {
    if (c.type === 'continuous') return c.nonEmpty + ' numbers';
    if (c.type === 'identifier') return c.distinctCount + ' unique labels';
    return c.levels.length + ' level' + (c.levels.length === 1 ? '' : 's');
  }

  function previewTable() {
    var ds = State.get().dataset;
    var pageCount = Math.max(1, Math.ceil(ds.rows.length / PREVIEW_PAGE_SIZE));
    if (previewPage >= pageCount) previewPage = pageCount - 1;
    if (previewPage < 0) previewPage = 0;
    var start = previewPage * PREVIEW_PAGE_SIZE;
    var limit = Math.min(ds.rows.length, start + PREVIEW_PAGE_SIZE);
    var rows = [];
    for (var i = start; i < limit; i++) rows.push({ i: i, cells: ds.rows[i] });
    var cols = [{ key: 'i', label: '#', mono: true, render: function (r) { return el('span', { class: 'row-num mono', text: String(r.i + 1) }); } }].concat(ds.columns.map(function (c, ci) {
      return {
        key: 'c' + ci, label: c.name, align: 'left', mono: false, render: function (r) {
          return el('input', {
            class: 'cell-input' + (c.type === 'continuous' ? ' is-num' : ''),
            value: r.cells[ci],
            name: 'cell-r' + (r.i + 1) + '-c' + ci,
            'aria-label': c.name + ' row ' + (r.i + 1),
            onchange: function (e) {
              var label = c.name + ' row ' + (r.i + 1);
              State.updateCell(r.i, c.name, e.target.value);
              // The router rebuilt this page synchronously; put the cursor
              // back in the same cell so editing several values flows.
              var again = document.querySelector('input[aria-label="' + label.replace(/"/g, '\\"') + '"]');
              if (again) { again.focus(); again.select(); }
            },
            onkeydown: function (e) { if (e.key === 'Enter') e.target.blur(); }
          });
        }
      };
    }));
    var caption = ds.rows.length + ' rows total. Edits apply immediately; analyses always use the full dataset.';
    var body = [UI.table(cols, rows)];
    if (pageCount > 1) {
      body.push(el('div', { class: 'pager' }, [
        UI.button('← Previous', function () { if (previewPage > 0) { previewPage--; render(rootHost); } }, 'ghost'),
        el('span', { class: 'pager-status mono', text: 'Rows ' + (start + 1) + '–' + limit + ' of ' + ds.rows.length }),
        UI.button('Next →', function () { if (previewPage < pageCount - 1) { previewPage++; render(rootHost); } }, 'ghost')
      ]));
    }
    var card = UI.card('Data preview', body, caption);
    // Disable pager buttons at the bounds after construction.
    var btns = card.querySelectorAll('.pager .btn');
    if (btns.length === 2) {
      btns[0].disabled = previewPage === 0;
      btns[1].disabled = previewPage >= pageCount - 1;
    }
    return card;
  }

  function exportCSV() {
    var ds = State.get().dataset;
    var esc = function (v) {
      var s = String(v === null || v === undefined ? '' : v);
      return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    var lines = [ds.columns.map(function (c) { return esc(c.name); }).join(',')];
    ds.rows.forEach(function (r) { lines.push(r.map(esc).join(',')); });
    UI.download((ds.name.replace(/\s+/g, '-').toLowerCase() || 'statlab-data') + '.csv', lines.join('\r\n'), 'text/csv;charset=utf-8');
  }

  global.DataController = { render: render, sampleData: sampleData, parseCSV: parseCSV };
})(window);
