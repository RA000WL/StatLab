/* ==========================================================================
   StatLab — js/controllers/export.js
   Builds a standalone HTML report of every analysis run this session, with
   chart images embedded as base64 PNG so the file works offline.
   ========================================================================== */
(function (global) {
  'use strict';

  var el = UI.el;

  function render(host) {
    UI.clear(host);
    host.appendChild(el('div', { class: 'page-head' }, [
      el('h2', { class: 'page-title', text: 'Report' }),
      el('p', { class: 'page-lede', text: 'Collect every analysis you have run and save it as one shareable HTML file.' })
    ]));

    var results = State.get().results.slice();
    var m = State.meta();

    if (!results.length) {
      host.appendChild(UI.empty('No analyses yet. Run a test from any other section and it will be collected here.',
        UI.button('Back to Data', function () { App.go('data'); }, 'primary')));
      return;
    }

    var summary = UI.card('Session summary', [
      UI.statGrid([
        ['Analyses', String(results.length)],
        ['Dataset', m ? m.name : '—'],
        ['Rows', m ? String(m.rows) : '—'],
        ['Columns', m ? String(m.cols) : '—']
      ]),
      UI.table([
        { key: 'n', label: '#' },
        { key: 'kind', label: 'Analysis', align: 'left', mono: false },
        { key: 'title', label: 'Variables', align: 'left', mono: false },
        { key: 'meta', label: 'Detail', align: 'left', mono: false }
      ], results.map(function (r, i) {
        return { n: i + 1, kind: r.kind, title: r.title, meta: r.meta || '' };
      }))
    ]);

    var buildBtn = UI.button('Download HTML report', build, 'primary');
    buildBtn.id = 'export-build';
    var actions = UI.card('Export', [
      el('p', { class: 'muted', text: 'The report is a single self-contained HTML file. Charts are embedded as images, so it opens on any computer with no internet and no software to install.' }),
      UI.buttonRow([
        buildBtn,
        UI.button('Download as Markdown', function () { downloadMarkdown(); UI.toast('Markdown report downloaded.', 'ok'); }, 'ghost'),
        UI.button('Clear all results', function () {
          State.clearResults();
          UI.toast('All results cleared.');
        }, 'ghost danger')
      ])
    ]);

    var preview = el('div', { class: 'stack' });
    results.forEach(function (r) {
      preview.appendChild(resultCard(r));
    });

    host.appendChild(el('div', { class: 'stack' }, [summary, actions, el('h3', { class: 'section-head', text: 'Analyses in this session' }), preview]));
  }

  /** Result tables may have any number of columns (the correlation matrix
      has one per variable), so the preview renders them generically. */
  function resultCard(r) {
    var body = [];
    if (r.table && r.table.length) {
      var head = r.table[0];
      var cols = head.map(function (h, j) {
        return { key: 'c' + j, label: String(h === '' ? 'Variable' : h), align: j === 0 ? 'left' : 'right', mono: j !== 0 };
      });
      var rows = r.table.slice(1).map(function (row) {
        var o = {};
        head.forEach(function (_, j) { o['c' + j] = row[j]; });
        return o;
      });
      body.push(UI.table(cols, rows));
    }
    if (r.narrative) body.push(UI.interpretation(r.narrative));
    if (r.chart) body.push(UI.chartBox(r.chart));
    body.push(UI.buttonRow([
      UI.button('Remove from report', function () {
        State.removeResult(r.id);
        UI.toast('Removed "' + r.kind + '" from the report.');
      }, 'ghost danger')
    ]));
    return UI.card(r.kind, body, r.meta);
  }

  /* ---------------------------------------------------------- HTML build */

  function build() {
    var results = State.get().results;
    var m = State.meta();
    var btn = document.getElementById('export-build');
    if (btn) { btn.disabled = true; btn.textContent = 'Building report…'; }

    function finish() {
      if (btn) { btn.disabled = false; btn.textContent = 'Download HTML report'; }
    }

    if (!global.Plotly) {
      // Still produce the report — tables and narrative — just without charts.
      var htmlNoCharts = reportHtml(results, m, {});
      downloadReport(htmlNoCharts, m);
      UI.toast('Report downloaded without charts (chart library did not load).', 'warn');
      finish();
      return;
    }

    // Charts must be rendered somewhere before they can be turned into images.
    var scratch = el('div', { class: 'scratch', style: 'position:fixed;left:-99999px;top:0;width:1000px;', 'aria-hidden': 'true' });
    document.body.appendChild(scratch);

    var jobs = results.map(function (r) {
      if (!r.chart) return Promise.resolve(null);
      var holder = el('div', { style: 'width:1000px;height:520px;' });
      scratch.appendChild(holder);
      return new Promise(function (resolve) {
        try {
          // The report is a printed-style document, so the chart is re-themed
          // to the light palette regardless of the current on-screen theme.
          var spec = Charts.toLightSpec(r.chart);
          Plotly.newPlot(holder, spec.traces, spec.layout, { displayModeBar: false, staticPlot: true })
            .then(function () { return Charts.exportImage(holder, 1000); })
            .then(function (url) { resolve({ id: r.id, url: url }); })
            .catch(function () { resolve(null); });
        } catch (err) { resolve(null); }
      });
    });

    Promise.all(jobs).then(function (images) {
      if (scratch.parentNode) document.body.removeChild(scratch);
      var map = {};
      images.forEach(function (im) { if (im) map[im.id] = im.url; });
      var html = reportHtml(results, m, map);
      downloadReport(html, m);
      var withCharts = Object.keys(map).length;
      UI.toast('HTML report downloaded — ' + results.length + ' analyses, ' + withCharts + ' charts embedded.', 'ok');
      finish();
    }).catch(function (err) {
      if (scratch.parentNode) document.body.removeChild(scratch);
      UI.toast('The report could not be built: ' + err.message, 'error');
      finish();
    });
  }

  function downloadReport(html, m) {
    var slug = (m && m.name ? m.name : 'statlab').replace(/[^a-z0-9]+/gi, '-').toLowerCase();
    UI.download('statlab-report-' + slug + '.html', html, 'text/html;charset=utf-8');
  }

  function reportCss() {
    return [
      ':root{--ink:#1d2735;--muted:#5d6b7e;--rule:#e0d9c9;--accent:#b06f14;--teal:#0f766e;--bg:#f5f2ea;--card:#fffdf8}',
      '*{box-sizing:border-box}',
      'body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.65 "Instrument Sans","Segoe UI",system-ui,-apple-system,sans-serif}',
      '.wrap{max-width:900px;margin:0 auto;padding:40px 24px 80px}',
      'header.doc{border-bottom:3px double var(--ink);padding-bottom:20px;margin-bottom:32px}',
      '.brand{font-size:13px;letter-spacing:.14em;text-transform:uppercase;color:var(--accent);font-weight:700}',
      'h1{font-family:Georgia,"Times New Roman",serif;font-size:32px;margin:8px 0 6px;letter-spacing:-.01em;font-weight:600}',
      '.sub{color:var(--muted);font-size:14px;margin:0}',
      '.facts{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}',
      '.fact{background:var(--card);border:1px solid var(--rule);border-radius:6px;padding:6px 12px;font-size:13px}',
      '.fact b{font-variant-numeric:tabular-nums}',
      'section{background:var(--card);border:1px solid var(--rule);border-radius:8px;padding:22px 24px;margin-bottom:20px}',
      'h2{font-family:Georgia,"Times New Roman",serif;font-size:20px;margin:0 0 4px;font-weight:600}',
      '.kind{color:var(--accent);font-size:12px;letter-spacing:.1em;text-transform:uppercase;font-weight:700;margin:0 0 2px}',
      '.meta{color:var(--muted);font-size:13px;margin:0 0 16px}',
      'h3{font-size:15px;margin:22px 0 8px;color:var(--muted);text-transform:uppercase;letter-spacing:.06em}',
      '.table-scroll{overflow-x:auto}',
      'table{width:100%;border-collapse:collapse;font-size:14px;margin:4px 0 8px}',
      'th,td{padding:7px 10px;text-align:right;border-bottom:1px solid var(--rule);white-space:nowrap}',
      'th:first-child,td:first-child{text-align:left;white-space:normal}',
      'thead th{border-bottom:2px solid var(--ink);font-size:12px;text-transform:uppercase;letter-spacing:.05em;color:var(--muted)}',
      'tbody td{font-variant-numeric:tabular-nums}',
      'tbody td:first-child{font-variant-numeric:normal;color:var(--muted)}',
      'p.narr{background:#f4efe2;border-left:3px solid var(--accent);padding:12px 16px;margin:14px 0 0;font-size:15px;border-radius:0 6px 6px 0}',
      'img.chart{display:block;width:100%;height:auto;margin-top:14px;border:1px solid var(--rule);border-radius:6px}',
      'footer{color:var(--muted);font-size:13px;text-align:center;padding-top:24px;border-top:1px solid var(--rule)}',
      '@media print{body{background:#fff}.wrap{max-width:none;padding:0}section{break-inside:avoid;border-color:#bbb}header.doc{break-after:avoid}}'
    ].join('');
  }

  function reportHtml(results, m, images) {
    var E = UI.escapeHtml;
    var sections = results.map(function (r, i) {
      var table = '';
      if (r.table && r.table.length) {
        var head = r.table[0];
        table = '<h3>Results</h3><div class="table-scroll"><table><thead><tr>' +
          head.map(function (h) { return '<th>' + E(h === '' ? 'Variable' : h) + '</th>'; }).join('') +
          '</tr></thead><tbody>' +
          r.table.slice(1).map(function (row) {
            return '<tr>' + head.map(function (_, j) { return '<td>' + E(row[j]) + '</td>'; }).join('') + '</tr>';
          }).join('') + '</tbody></table></div>';
      }
      var narrative = r.narrative ? '<p class="narr">' + E(r.narrative) + '</p>' : '';
      var img = images[r.id] ? '<img class="chart" alt="' + E(r.kind) + ' chart" src="' + images[r.id] + '">' : '';
      return '<section><p class="kind">' + (i + 1) + '. ' + E(r.kind) + '</p><h2>' + E(r.title) + '</h2>' +
        (r.meta ? '<p class="meta">' + E(r.meta) + '</p>' : '') + table + narrative + img + '</section>';
    }).join('');

    var toc = results.map(function (r, i) {
      return '<li>' + E(r.kind) + ' — ' + E(r.title) + '</li>';
    }).join('');

    return '<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n' +
      '<meta name="viewport" content="width=device-width,initial-scale=1">\n' +
      '<title>StatLab report' + (m ? ' — ' + E(m.name) : '') + '</title>\n' +
      '<style>' + reportCss() + '</style>\n</head>\n<body>\n<div class="wrap">\n' +
      '<header class="doc">\n<p class="brand">StatLab · The analytical notebook</p>\n<h1>Statistical analysis report</h1>\n' +
      '<p class="sub">Generated ' + E(new Date().toLocaleString()) + '</p>\n' +
      '<div class="facts">' +
      (m ? '<span class="fact">Dataset <b>' + E(m.name) + '</b></span>' : '') +
      (m ? '<span class="fact">Rows <b>' + m.rows + '</b></span>' : '') +
      (m ? '<span class="fact">Variables <b>' + m.cols + '</b></span>' : '') +
      '<span class="fact">Analyses <b>' + results.length + '</b></span>' +
      '</div>\n</header>\n' +
      (toc ? '<section><p class="kind">Contents</p><h2>Analyses in this report</h2><ol>' + toc + '</ol></section>' : '') +
      sections +
      '<footer>Produced with <strong>StatLab</strong> — a browser-based statistical tool for undergraduate research. All data was processed in the browser and never uploaded to a server.</footer>\n' +
      '</div>\n</body>\n</html>';
  }

  function downloadMarkdown() {
    var results = State.get().results;
    var m = State.meta();
    var L = [];
    L.push('# StatLab analysis report');
    L.push('');
    L.push('_Generated ' + new Date().toLocaleString() + '_');
    L.push('');
    if (m) {
      L.push('- **Dataset:** ' + m.name);
      L.push('- **Rows:** ' + m.rows);
      L.push('- **Variables:** ' + m.cols);
    }
    L.push('- **Analyses:** ' + results.length);
    L.push('');
    var cell = function (v) { return String(v === null || v === undefined ? '' : v).replace(/\|/g, '\\|'); };
    results.forEach(function (r, i) {
      L.push('## ' + (i + 1) + '. ' + r.kind);
      L.push('');
      L.push('**' + r.title + '**' + (r.meta ? ' — ' + r.meta : ''));
      L.push('');
      if (r.table && r.table.length > 1) {
        var head = r.table[0];
        L.push('| ' + head.map(function (h) { return cell(h === '' ? 'Variable' : h); }).join(' | ') + ' |');
        L.push('| ' + head.map(function () { return '---'; }).join(' | ') + ' |');
        r.table.slice(1).forEach(function (row) {
          L.push('| ' + head.map(function (_, j) { return cell(row[j]); }).join(' | ') + ' |');
        });
        L.push('');
      }
      if (r.narrative) { L.push('> ' + r.narrative); L.push(''); }
    });
    L.push('---');
    L.push('Produced with StatLab. All data was processed in the browser and never uploaded to a server.');
    UI.download('statlab-report.md', L.join('\n'), 'text/markdown;charset=utf-8');
  }

  global.ExportController = { render: render, reportHtml: reportHtml, reportCss: reportCss };
})(window);