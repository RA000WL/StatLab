/* ==========================================================================
   StatLab — js/utils/charts.js
   Theme-aware Plotly wrappers. Every builder returns { traces, layout } so
   the same spec can be re-themed, re-rendered, or exported as a PNG.
   The palette mirrors css/style.css: instrument amber and teal lead, with
   six more separable hues for categorical series.
   ========================================================================== */
(function (global) {
  'use strict';

  var FONT = '"Instrument Sans", "Segoe UI", system-ui, sans-serif';

  var SERIES = {
    dark: ['#e8a33d', '#3ec9b0', '#f07a68', '#7ba0f5', '#b39af0', '#8fd18a', '#e093c8', '#c9b458'],
    light: ['#b06f14', '#0f766e', '#c2452d', '#2f5bd0', '#7048b0', '#2e7d4f', '#a83a72', '#6b7787']
  };

  function theme() {
    var dark = document.documentElement.getAttribute('data-theme') === 'dark';
    return {
      dark: dark,
      paper: dark ? '#131a24' : '#fffdf8',
      plot: dark ? '#131a24' : '#fffdf8',
      ink: dark ? '#e9edf4' : '#1d2735',
      muted: dark ? '#93a1b5' : '#5d6b7e',
      grid: dark ? '#243040' : '#e7e0d2',
      zero: dark ? '#35455c' : '#cfc6b4',
      series: dark ? SERIES.dark : SERIES.light
    };
  }

  /** Attach a rebuild closure so a stored spec can be regenerated with the
      current theme's colours when the user switches dark/light. Without it,
      redrawAll would repaint the old palette baked in at build time. */
  function tag(spec, rebuild) {
    spec._rebuild = rebuild;
    return spec;
  }

  function base(t, opts) {
    opts = opts || {};
    return {
      paper_bgcolor: t.plot,
      plot_bgcolor: t.plot,
      font: { family: FONT, color: t.ink, size: 12 },
      margin: { l: opts.marginLeft || 56, r: 20, t: opts.title ? 44 : 18, b: opts.marginBottom || 48 },
      title: opts.title ? { text: opts.title, font: { size: 13, color: t.muted, family: FONT }, x: 0.01, xanchor: 'left' } : undefined,
      xaxis: { gridcolor: t.grid, zerolinecolor: t.zero, linecolor: t.grid, tickfont: { color: t.muted, size: 11, family: FONT }, title: opts.xTitle ? { text: opts.xTitle, font: { color: t.muted, size: 11, family: FONT } } : undefined },
      yaxis: { gridcolor: t.grid, zerolinecolor: t.zero, linecolor: t.grid, tickfont: { color: t.muted, size: 11, family: FONT }, title: opts.yTitle ? { text: opts.yTitle, font: { color: t.muted, size: 11, family: FONT } } : undefined },
      showlegend: !!opts.legend,
      legend: { font: { color: t.muted, size: 11, family: FONT }, orientation: 'h', y: -0.18, x: 0 },
      hoverlabel: { bgcolor: t.dark ? '#1c2534' : '#1d2735', font: { color: '#fff', size: 12, family: FONT } },
      bargap: 0.25
    };
  }

  function histogram(values, name) {
    var t = theme();
    return tag({
      traces: [{ type: 'histogram', x: values, name: name, marker: { color: t.series[0], line: { color: t.plot, width: 1 } }, hovertemplate: '%{x}<br>%{y} cases<extra></extra>' }],
      layout: base(t, { title: 'Distribution of ' + name, xTitle: name, yTitle: 'Frequency' })
    }, function () { return histogram(values, name); });
  }

  function boxplot(values, name) {
    var t = theme();
    return tag({
      traces: [{ type: 'box', y: values, name: name, marker: { color: t.series[0] }, line: { color: t.series[0], width: 1.5 }, fillcolor: t.series[0] + '22', boxpoints: 'all', jitter: 0.3, pointpos: 0, hovertemplate: '%{y}<extra></extra>' }],
      layout: base(t, { title: 'Boxplot of ' + name, yTitle: name, marginBottom: 30 })
    }, function () { return boxplot(values, name); });
  }

  function groupedBox(groups) {
    var t = theme();
    return tag({
      traces: groups.map(function (g, i) {
        var c = t.series[i % t.series.length];
        return {
          type: 'box', y: g.values, name: g.label, marker: { color: c },
          line: { color: c, width: 1.5 }, fillcolor: c + '22',
          boxpoints: false, hovertemplate: '%{y}<extra>' + g.label + '</extra>'
        };
      }),
      layout: base(t, { title: 'Distribution by group', legend: true, marginBottom: 70 })
    }, function () { return groupedBox(groups); });
  }

  function bar(labels, values, title, yTitle) {
    var t = theme();
    return tag({
      traces: [{ type: 'bar', x: labels, y: values, marker: { color: t.series[0], line: { color: t.plot, width: 1 } }, text: values.map(String), textposition: 'outside', textfont: { color: t.muted, size: 11, family: FONT }, cliponaxis: false, hovertemplate: '%{x}<br>%{y}<extra></extra>' }],
      layout: base(t, { title: title, yTitle: yTitle || 'Count', marginBottom: 70 })
    }, function () { return bar(labels, values, title, yTitle); });
  }

  function pie(labels, values) {
    var t = theme();
    return tag({
      traces: [{ type: 'pie', labels: labels, values: values, hole: 0.45, marker: { colors: t.series, line: { color: t.plot, width: 1.5 } }, textinfo: 'label+percent', textfont: { size: 11, family: FONT }, hovertemplate: '%{label}: %{value} (%{percent})<extra></extra>' }],
      layout: base(t, { title: 'Share of responses', legend: true, marginBottom: 90 })
    }, function () { return pie(labels, values); });
  }

  function heatScale(t) {
    return t.dark
      ? [[0, '#7ba0f5'], [0.5, '#1c2534'], [1, '#f07a68']]
      : [[0, '#2f5bd0'], [0.5, '#f3ede0'], [1, '#c2452d']];
  }

  function correlationHeatmap(matrix, labels) {
    var t = theme();
    return tag({
      traces: [{
        type: 'heatmap', z: matrix, x: labels, y: labels, zmin: -1, zmax: 1,
        colorscale: heatScale(t),
        text: matrix.map(function (row) { return row.map(function (v) { return typeof v === 'number' && isFinite(v) ? v.toFixed(2).replace('0.', '.') : '—'; }); }),
        texttemplate: '%{text}', textfont: { size: 11, color: t.dark ? '#e9edf4' : '#1d2735', family: FONT },
        hovertemplate: '%{y} / %{x}<br>r = %{z:.3f}<extra></extra>', hoverongaps: false
      }],
      layout: base(t, { title: 'Correlation matrix', marginBottom: 80, marginLeft: 110 })
    }, function () { return correlationHeatmap(matrix, labels); });
  }

  function scatter(x, y, xName, yName, fit) {
    var t = theme();
    var traces = [{
      type: 'scatter', mode: 'markers', x: x, y: y, name: 'Responses',
      marker: { color: t.series[3], size: 7, opacity: 0.7, line: { color: t.plot, width: 0.5 } },
      hovertemplate: '%{x}, %{y}<extra></extra>'
    }];
    if (fit) {
      traces.push({
        type: 'scatter', mode: 'lines', x: fit.x, y: fit.y, name: 'Fitted line',
        line: { color: t.series[2], width: 2.5 }
      });
    }
    return tag({
      traces: traces,
      layout: base(t, { title: yName + ' against ' + xName, xTitle: xName, yTitle: yName, legend: !!fit, marginBottom: fit ? 70 : 48 })
    }, function () { return scatter(x, y, xName, yName, fit); });
  }

  function stackedBar(rowLabels, colLabels, table) {
    var t = theme();
    return tag({
      traces: colLabels.map(function (c, j) {
        return { type: 'bar', x: rowLabels, y: table.map(function (r) { return r[j]; }), name: c, marker: { color: t.series[j % t.series.length], line: { color: t.plot, width: 0.5 } }, hovertemplate: c + ': %{y}<extra></extra>' };
      }),
      layout: base(t, { title: 'Contingency table', yTitle: 'Count', legend: true, marginBottom: 80 })
    }, function () { return stackedBar(rowLabels, colLabels, table); });
  }

  /** Q-Q plot: sample quantiles against normal theoretical quantiles. */
  function qq(values, name) {
    var t = theme();
    var s = values.slice().sort(function (a, b) { return a - b; });
    var n = s.length;
    var theo = [], obs = [];
    for (var i = 0; i < n; i++) {
      theo.push(Stats.normInv((i + 0.5) / n));
      obs.push(s[i]);
    }
    var m = Stats.mean(obs), sd = Stats.std(obs);
    var z = theo.slice();
    return tag({
      traces: [
        { type: 'scatter', mode: 'markers', x: theo, y: obs, name: 'Observed', marker: { color: t.series[3], size: 6, opacity: 0.75 }, hovertemplate: 'theoretical %{x:.2f}<br>observed %{y:.2f}<extra></extra>' },
        { type: 'scatter', mode: 'lines', x: z, y: z.map(function (q) { return m + sd * q; }), name: 'Normal reference', line: { color: t.series[0], width: 2, dash: 'dash' } }
      ],
      layout: base(t, { title: 'Normal Q-Q plot: ' + name, xTitle: 'Theoretical quantile', yTitle: 'Observed value', legend: true, marginBottom: 70 })
    }, function () { return qq(values, name); });
  }

  /* ------------------------------------------------------------ rendering */

  function config() {
    return { displayModeBar: false, responsive: true, scrollZoom: false };
  }

  function draw(el, spec) {
    if (!el || !global.Plotly || !spec) return;
    var layout = JSON.parse(JSON.stringify(spec.layout || {}));
    delete layout.template;
    try {
      global.Plotly.react(el, spec.traces || [], layout, config());
    } catch (err) {
      el.textContent = 'This chart could not be drawn.';
    }
  }

  /** Helper used by controllers: replace an element's content with a plot. */
  function mount(el, spec) {
    if (!el) return;
    el.classList.add('chart');
    drawStored(el, spec);
  }

  function exportImage(el, width) {
    return global.Plotly.toImage(el, {
      format: 'png', width: width || 900, height: Math.round((width || 900) * 0.52), scale: 2
    });
  }

  /** Re-theme every live plot. Called on theme switch. */
  function redrawAll() {
    document.querySelectorAll('.chart').forEach(function (el) {
      if (!el._spec) return;
      if (el._spec._rebuild) el._spec = el._spec._rebuild();
      draw(el, el._spec);
    });
  }

  /** Keep the spec on the element so it survives a theme change. */
  function drawStored(el, spec) {
    if (!el) return;
    el._spec = spec;
    draw(el, spec);
  }

  /**
   * Convert a stored (possibly dark-themed) spec into the light print palette
   * used by the exported report: white paper, ink text, and series colours
   * swapped to their light-theme equivalents so contrast stays readable.
   */
  function toLightSpec(spec) {
    var s = JSON.parse(JSON.stringify(spec));
    var map = {};
    SERIES.dark.forEach(function (c, i) { map[c.toLowerCase()] = SERIES.light[i]; });
    function swap(color) {
      if (typeof color !== 'string') return color;
      var m = /^#[0-9a-f]{6}/i.exec(color);
      if (!m) return color;
      var base = m[0].toLowerCase();
      var rest = color.slice(m[0].length);
      return (map[base] || base) + rest;
    }
    (s.traces || []).forEach(function (tr) {
      if (tr.marker) {
        if (typeof tr.marker.color === 'string') tr.marker.color = swap(tr.marker.color);
        if (Array.isArray(tr.marker.colors)) tr.marker.colors = tr.marker.colors.map(swap);
        if (tr.marker.line && typeof tr.marker.line.color === 'string') tr.marker.line.color = swap(tr.marker.line.color);
      }
      if (tr.line && typeof tr.line.color === 'string') tr.line.color = swap(tr.line.color);
      if (typeof tr.fillcolor === 'string') tr.fillcolor = swap(tr.fillcolor);
      if (tr.type === 'heatmap') {
        tr.colorscale = heatScale({ dark: false });
        if (tr.textfont) tr.textfont.color = '#1d2735';
      }
      if (tr.textfont && tr.type !== 'heatmap') tr.textfont.color = '#5d6b7e';
    });
    var L = s.layout || (s.layout = {});
    L.paper_bgcolor = '#ffffff';
    L.plot_bgcolor = '#ffffff';
    L.font = { family: FONT, color: '#1d2735', size: 12 };
    delete L.hoverlabel;
    ['xaxis', 'yaxis'].forEach(function (ax) {
      if (L[ax]) {
        L[ax].gridcolor = '#e7e0d2';
        L[ax].zerolinecolor = '#cfc6b4';
        L[ax].linecolor = '#e7e0d2';
        L[ax].tickfont = { color: '#5d6b7e', size: 11, family: FONT };
        if (L[ax].title) L[ax].title.font = { color: '#5d6b7e', size: 11, family: FONT };
      }
    });
    if (L.legend) L.legend.font = { color: '#5d6b7e', size: 11, family: FONT };
    if (L.title) L.title = { text: '', font: { color: '#5d6b7e' } };
    return s;
  }

  global.Charts = {
    theme: theme, SERIES: SERIES, FONT: FONT,
    histogram: histogram, boxplot: boxplot, groupedBox: groupedBox,
    bar: bar, pie: pie, correlationHeatmap: correlationHeatmap,
    scatter: scatter, stackedBar: stackedBar, qq: qq,
    draw: drawStored, mount: mount, exportImage: exportImage, redrawAll: redrawAll,
    toLightSpec: toLightSpec
  };
})(window);