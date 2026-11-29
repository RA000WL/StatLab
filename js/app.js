/* ==========================================================================
   StatLab — js/app.js
   Shell: sidebar routing, theme switching, keyboard shortcuts, and the
   per-section controllers.
   ========================================================================== */
(function (global) {
  'use strict';

  var el = UI.el;

  /* Inline stroke icons, authored here so the sidebar stays crisp at any
     density instead of relying on font glyphs that render inconsistently. */
  var ICONS = {
    data: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="4" width="17" height="16" rx="2"/><path d="M3.5 9.5h17M9.5 9.5V20"/></svg>',
    descriptives: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M3 19c3.5 0 4-13 9-13s5.5 13 9 13"/><path d="M3 19h18"/></svg>',
    frequencies: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M5 20V12M10 20V6M15 20v-9M20 20V9"/><path d="M3 20h18"/></svg>',
    ttest: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M8 7H3.5M8 7l2.5-2.5M8 7l2.5 2.5M16 17h4.5M16 17l-2.5-2.5M16 17l-2.5 2.5"/><circle cx="8" cy="7" r="0.5"/><circle cx="16" cy="17" r="0.5"/></svg>',
    anova: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M12 20V9M12 9L5 4.5M12 9l7-4.5"/><circle cx="5" cy="4.5" r="1.6"/><circle cx="19" cy="4.5" r="1.6"/><circle cx="12" cy="20" r="1.6"/></svg>',
    correlation: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="6" cy="17" r="1.4"/><circle cx="10" cy="12" r="1.4"/><circle cx="15" cy="13" r="1.4"/><circle cx="18" cy="6" r="1.4"/><path d="M4 20L20 4" opacity="0.55"/></svg>',
    chisquare: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/></svg>',
    regression: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M4 19L20 5"/><circle cx="7" cy="13" r="1.3"/><circle cx="12" cy="14" r="1.3"/><circle cx="16" cy="8" r="1.3"/></svg>',
    export: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.5h8L19 8.5V20a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1z"/><path d="M14 3.5V9h5M9 14h6M9 17h6"/></svg>',
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5 5l1.7 1.7M17.3 17.3L19 19M19 5l-1.7 1.7M6.7 17.3L5 19"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 13.5A8.5 8.5 0 0 1 10.5 4a7 7 0 1 0 9.5 9.5z"/></svg>',
    help: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 0 1 4.9.6c0 1.6-2.4 2.1-2.4 3.6"/><circle cx="12" cy="17" r="0.4" fill="currentColor"/></svg>'
  };

  var SECTIONS = [
    { id: 'data', label: 'Data', icon: 'data', ctrl: 'DataController' },
    { id: 'descriptives', label: 'Descriptive Statistics', short: 'Descriptives', icon: 'descriptives', ctrl: 'DescriptivesController' },
    { id: 'frequencies', label: 'Frequencies', icon: 'frequencies', ctrl: 'FrequenciesController' },
    { id: 'ttest', label: 'T-Tests', icon: 'ttest', ctrl: 'TTestController' },
    { id: 'anova', label: 'One-Way ANOVA', short: 'ANOVA', icon: 'anova', ctrl: 'ANOVAController' },
    { id: 'correlation', label: 'Correlation', icon: 'correlation', ctrl: 'CorrelationController' },
    { id: 'chisquare', label: 'Chi-Square', icon: 'chisquare', ctrl: 'ChiSquareController' },
    { id: 'regression', label: 'Linear Regression', short: 'Regression', icon: 'regression', ctrl: 'RegressionController' },
    { id: 'export', label: 'Report', icon: 'export', ctrl: 'ExportController' }
  ];

  var els = {};

  function store(key, value) {
    try {
      if (value === undefined) return localStorage.getItem(key);
      localStorage.setItem(key, value);
    } catch (err) { return null; }
  }

  function boot() {
    els.nav = document.getElementById('nav');
    els.main = document.getElementById('main');
    els.meta = document.getElementById('dataset-meta');
    els.count = document.getElementById('result-count');
    els.themeBtn = document.getElementById('theme-toggle');
    els.menuBtn = document.getElementById('menu-toggle');
    els.helpBtn = document.getElementById('help-toggle');

    applyTheme(store('statlab-theme') || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'));
    buildNav();
    els.themeBtn.addEventListener('click', function () {
      applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
    });
    if (els.helpBtn) els.helpBtn.addEventListener('click', showHelp);
    els.menuBtn.addEventListener('click', function () {
      document.body.classList.toggle('nav-open');
      els.menuBtn.setAttribute('aria-expanded', document.body.classList.contains('nav-open') ? 'true' : 'false');
    });
    // Tapping the dimmed backdrop on a narrow screen closes the sidebar.
    document.addEventListener('click', function (e) {
      if (!document.body.classList.contains('nav-open')) return;
      if (e.target.closest('.sidebar') || e.target.closest('#menu-toggle')) return;
      document.body.classList.remove('nav-open');
    });

    warnMissingLibraries();

    // Re-render the active section when the dataset itself changes (upload,
    // clear, edit) — keeping scroll position so editing a cell far down the
    // preview does not throw the student back to the top. The Report section
    // also refreshes when results are cleared or removed while it is open.
    var lastDataset = State.get().dataset;
    var lastResults = State.get().results;
    State.subscribe(function (s) {
      renderMeta();
      renderNav();
      if (s.dataset !== lastDataset) {
        lastDataset = s.dataset;
        lastResults = s.results;
        go(s.active, { keepScroll: true });
      } else if (s.results !== lastResults) {
        lastResults = s.results;
        if (s.active === 'export') go('export', { keepScroll: true });
      }
    });
    document.addEventListener('keydown', onKey);

    /* Back/forward and manual hash edits should navigate too. go() replaces
       the hash with replaceState, which does not fire this event, so a guard
       keeps the two from bouncing. */
    window.addEventListener('hashchange', function () {
      var id = location.hash.replace('#', '') || 'data';
      if (id !== State.get().active) go(id);
    });

    renderMeta();
    go(location.hash.replace('#', '') || 'data');
  }

  function warnMissingLibraries() {
    var missing = [];
    if (!global.jStat) missing.push('jStat (p-values)');
    if (!global.Plotly) missing.push('Plotly (charts)');
    if (!global.XLSX) missing.push('SheetJS (Excel import)');
    if (!missing.length) return;
    var bar = el('div', { class: 'lib-warning', role: 'alert' }, [
      el('strong', { text: 'Some libraries did not load. ' }),
      el('span', { text: missing.join(', ') + ' could not be fetched from the CDN. Check your connection and reload the page — CSV import and editing still work.' })
    ]);
    var col = document.querySelector('.main-col');
    col.insertBefore(bar, els.main);
  }

  function onKey(e) {
    if (e.defaultPrevented) return;
    var t = e.target;
    if (t && t.closest && t.closest('input, select, textarea, [contenteditable]')) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key >= '1' && e.key <= '9') {
      var s = SECTIONS[Number(e.key) - 1];
      if (s && (s.id === 'data' || State.hasData())) go(s.id);
    }
    if (e.key === '?') showHelp();
    if (e.key === 'g' || e.key === 'G') toggleSidebar();
  }

  function toggleSidebar() {
    if (matchMedia('(max-width: 720px)').matches) {
      document.body.classList.toggle('nav-open');
    } else {
      document.body.classList.toggle('nav-collapsed');
    }
  }

  function showHelp() {
    var rows = [
      ['1 – 9', 'Jump to a section (Data is 1, Report is 9)'],
      ['G', 'Show or hide the sidebar'],
      ['?', 'Open this shortcut list'],
      ['Esc', 'Close dialogs'],
      ['Enter', 'Commit a cell edit in the data preview']
    ];
    var list = el('div', { class: 'shortcut-list' }, rows.map(function (r) {
      return el('div', { class: 'shortcut-row' }, [
        el('kbd', { text: r[0] }),
        el('span', { text: r[1] })
      ]);
    }));
    UI.modal('Keyboard shortcuts', [
      list,
      UI.note('info', 'Shortcuts are ignored while you are typing in a field, so they never interfere with data entry.')
    ]);
  }

  /* ---------------------------------------------------------------- theme */

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    store('statlab-theme', theme);
    var metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', theme === 'dark' ? '#0c1118' : '#f5f2ea');
    if (els.themeBtn) {
      els.themeBtn.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
      els.themeBtn.innerHTML = theme === 'dark' ? ICONS.sun : ICONS.moon;
    }
    if (global.Charts) requestAnimationFrame(Charts.redrawAll);
  }

  /* ------------------------------------------------------------------ nav */

  function buildNav() {
    UI.clear(els.nav);
    var list = el('nav', { class: 'nav-list', 'aria-label': 'Analysis sections' });
    SECTIONS.forEach(function (s, i) {
      var btn = el('button', {
        class: 'nav-item', type: 'button', dataset: { id: s.id },
        onclick: function () { go(s.id); },
        title: s.label + '  (press ' + (i + 1) + ')'
      }, [
        el('span', { class: 'nav-icon', 'aria-hidden': 'true', html: ICONS[s.icon] }),
        el('span', { class: 'nav-text' }, [
          el('span', { class: 'nav-label', text: s.label }),
          el('span', { class: 'nav-num mono', text: String(i + 1) })
        ])
      ]);
      list.appendChild(btn);
    });
    els.nav.appendChild(el('div', { class: 'nav-brand' }, [
      el('span', { class: 'nav-brand-mark', 'aria-hidden': 'true', text: '∑' }),
      el('span', { class: 'nav-brand-text' }, [
        el('strong', { text: 'StatLab' }),
        el('span', { class: 'nav-brand-sub', text: 'Analytical notebook' })
      ])
    ]));
    els.nav.appendChild(list);
    els.nav.appendChild(el('div', { class: 'nav-foot' }, [
      el('p', { class: 'nav-privacy' }, [
        el('span', { class: 'dot' }),
        el('span', { text: 'Runs entirely in your browser' })
      ]),
      el('button', { class: 'nav-help', type: 'button', text: 'Keyboard shortcuts', onclick: showHelp })
    ]));
    renderNav();
  }

  function renderNav() {
    if (!els.nav) return;
    var active = State.get().active;
    var has = State.hasData();
    els.nav.querySelectorAll('.nav-item').forEach(function (b) {
      var id = b.dataset.id;
      b.classList.toggle('is-active', id === active);
      if (id === active) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
      b.disabled = !has && id !== 'data';
      b.classList.toggle('is-disabled', !has && id !== 'data');
    });
  }

  function renderMeta() {
    if (!els.meta) return;
    UI.clear(els.meta);
    var m = State.meta();
    if (!m) {
      els.meta.appendChild(el('span', { class: 'pill pill-empty', text: 'No dataset loaded' }));
    } else {
      els.meta.appendChild(el('span', { class: 'pill', title: m.name }, [
        el('span', { class: 'pill-dot', 'aria-hidden': 'true' }),
        el('strong', { text: m.name }),
        el('span', { class: 'pill-sep', text: '·' }),
        el('span', { class: 'mono', text: m.rows + ' × ' + m.cols })
      ]));
    }
    var n = State.get().results.length;
    if (els.count) {
      els.count.textContent = n ? n + (n === 1 ? ' analysis' : ' analyses') : 'No analyses yet';
      els.count.classList.toggle('is-empty', !n);
    }
  }

  /* -------------------------------------------------------------- routing */

  function go(id, opts) {
    opts = opts || {};
    var section = SECTIONS.filter(function (s) { return s.id === id; })[0] || SECTIONS[0];
    var scrollPos = els.main ? els.main.scrollTop : 0;
    var pageScroll = window.scrollY;
    State.set({ active: section.id });
    if (location.hash.replace('#', '') !== section.id) history.replaceState(null, '', '#' + section.id);
    document.body.classList.remove('nav-open');
    renderMeta();
    renderNav();
    UI.clear(els.main);
    var controller = global[section.ctrl];
    if (!controller) {
      els.main.appendChild(UI.empty('That section is not available yet.'));
      return;
    }
    if (section.id !== 'data' && !State.hasData()) {
      els.main.appendChild(el('div', { class: 'page-head' }, [
        el('h2', { class: 'page-title', text: section.label })
      ]));
      els.main.appendChild(UI.empty('Load a dataset before running an analysis.',
        UI.button('Go to Data', function () { go('data'); }, 'primary')));
      return;
    }
    try {
      controller.render(els.main);
    } catch (err) {
      els.main.appendChild(el('div', { class: 'page-head' }, [
        el('h2', { class: 'page-title', text: section.label })
      ]));
      els.main.appendChild(UI.note('error', 'This section hit an unexpected error: ' + err.message +
        (global.jStat ? '' : ' The statistics library (jStat) did not load — check your connection and reload.')));
      if (global.console) console.error(err);
    }
    if (opts.keepScroll) {
      els.main.scrollTop = scrollPos;
      window.scrollTo(0, pageScroll);
    } else {
      els.main.scrollTop = 0;
      window.scrollTo(0, 0);
    }
  }

  global.App = { boot: boot, go: go, applyTheme: applyTheme, SECTIONS: SECTIONS, ICONS: ICONS };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(window);