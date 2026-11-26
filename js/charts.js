/* 轻量 SVG 图表（无外部依赖，离线可用） */
(function (App) {
  'use strict';

  var esc = App.Utils.escapeHtml;
  var fmt = App.Utils.formatNum;

  var PALETTE = ['#2563eb', '#16a34a', '#d97706', '#7c3aed', '#0891b2', '#db2777', '#ea580c', '#4f46e5'];

  function niceMax(values) {
    var max = Math.max.apply(null, values.concat([0]));
    var min = Math.min.apply(null, values.concat([0]));
    var span = Math.max(1, max - min);
    var step = Math.pow(10, Math.floor(Math.log10(span / 4)));
    var candidates = [1, 2, 2.5, 5, 10].map(function (m) { return m * step; });
    for (var i = 0; i < candidates.length; i++) {
      if (span / candidates[i] <= 5) {
        step = candidates[i];
        break;
      }
    }
    var lo = Math.floor(min / step) * step;
    var hi = Math.ceil(max / step) * step;
    if (hi <= lo) hi = lo + step; // 全为 0 时避免纵轴范围退化
    return { min: lo, max: hi, step: step };
  }

  /** 垂直柱状图 data: [{label, value, color}] */
  function bar(data, opts) {
    opts = opts || {};
    var W = 680, H = opts.height || 320;
    var padL = 48, padR = 16, padT = 18, padB = 52;
    var iw = W - padL - padR, ih = H - padT - padB;
    var values = data.map(function (d) { return Number(d.value) || 0; });
    var scale = niceMax(values.length ? values : [0]);
    var y0 = padT + (scale.max / (scale.max - scale.min)) * ih;
    var y = function (v) { return padT + ((scale.max - v) / (scale.max - scale.min)) * ih; };
    var n = Math.max(data.length, 1);
    var slot = iw / n;
    var bw = Math.min(56, slot * 0.62);
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="柱状图">';

    for (var v = scale.min; v <= scale.max + 1e-9; v += scale.step) {
      var gy = y(v);
      s += '<line x1="' + padL + '" y1="' + gy.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + gy.toFixed(1) + '" stroke="' + (Math.abs(v) < 1e-9 ? '#cbd5e1' : '#e2e8f0') + '" stroke-width="1"/>';
      s += '<text x="' + (padL - 8) + '" y="' + (gy + 4).toFixed(1) + '" text-anchor="end" font-size="11" fill="#94a3b8">' + fmt(v) + '</text>';
    }

    data.forEach(function (d, i) {
      var val = Number(d.value) || 0;
      var cx = padL + slot * i + slot / 2;
      var top = Math.min(y(val), y0);
      var h = Math.max(1, Math.abs(y(val) - y0));
      var color = d.color || PALETTE[i % PALETTE.length];
      s += '<rect x="' + (cx - bw / 2).toFixed(1) + '" y="' + top.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="4" fill="' + color + '" opacity="0.9"><title>' + esc(d.label) + '：' + fmt(val) + '</title></rect>';
      s += '<text x="' + cx.toFixed(1) + '" y="' + (val >= 0 ? top - 6 : top + h + 14).toFixed(1) + '" text-anchor="middle" font-size="11" font-weight="600" fill="#334155">' + fmt(val) + '</text>';
      var label = String(d.label);
      var short = label.length > 7 ? label.slice(0, 6) + '…' : label;
      s += '<text x="' + cx.toFixed(1) + '" y="' + (H - 16) + '" text-anchor="middle" font-size="11" fill="#64748b">' + esc(short) + '</text>';
    });
    s += '<line x1="' + padL + '" y1="' + y0.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y0.toFixed(1) + '" stroke="#94a3b8" stroke-width="1.5"/>';
    return s + '</svg>';
  }

  /** 折线图 series: [{name, color, points:[{label,value}]}] */
  function line(series, opts) {
    opts = opts || {};
    var W = 680, H = opts.height || 320;
    var padL = 48, padR = 16, padT = 18, padB = 46;
    var iw = W - padL - padR, ih = H - padT - padB;
    var labels = [];
    series.forEach(function (se) { se.points.forEach(function (p) { if (labels.indexOf(p.label) < 0) labels.push(p.label); }); });
    var all = [];
    series.forEach(function (se) { se.points.forEach(function (p) { all.push(Number(p.value) || 0); }); });
    var scale = niceMax(all.length ? all : [0]);
    var y = function (v) { return padT + ((scale.max - v) / (scale.max - scale.min)) * ih; };
    var x = function (i) { return labels.length <= 1 ? padL + iw / 2 : padL + (iw / (labels.length - 1)) * i; };
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="折线图">';

    for (var v = scale.min; v <= scale.max + 1e-9; v += scale.step) {
      var gy = y(v);
      s += '<line x1="' + padL + '" y1="' + gy.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + gy.toFixed(1) + '" stroke="' + (Math.abs(v) < 1e-9 ? '#cbd5e1' : '#e2e8f0') + '"/>';
      s += '<text x="' + (padL - 8) + '" y="' + (gy + 4).toFixed(1) + '" text-anchor="end" font-size="11" fill="#94a3b8">' + fmt(v) + '</text>';
    }
    labels.forEach(function (label, i) {
      var txt = String(label).length > 8 ? String(label).slice(0, 7) + '…' : label;
      s += '<text x="' + x(i).toFixed(1) + '" y="' + (H - 14) + '" text-anchor="middle" font-size="11" fill="#64748b">' + esc(txt) + '</text>';
    });

    series.forEach(function (se, si) {
      var color = se.color || PALETTE[si % PALETTE.length];
      var pts = se.points.map(function (p) {
        var idx = labels.indexOf(p.label);
        return x(idx) + ',' + y(Number(p.value) || 0);
      });
      if (pts.length > 1) {
        s += '<polyline points="' + pts.join(' ') + '" fill="none" stroke="' + color + '" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>';
      }
      se.points.forEach(function (p) {
        var idx = labels.indexOf(p.label);
        var val = Number(p.value) || 0;
        s += '<circle cx="' + x(idx).toFixed(1) + '" cy="' + y(val).toFixed(1) + '" r="4" fill="#fff" stroke="' + color + '" stroke-width="2"><title>' + esc(se.name + ' · ' + p.label + '：' + fmt(val)) + '</title></circle>';
      });
    });
    return s + '</svg>';
  }

  /** 横向条形图 data: [{label, value, color}] */
  function hbar(data, opts) {
    opts = opts || {};
    var W = 680;
    var rowH = opts.rowHeight || 30;
    var padL = opts.labelWidth || 88, padR = 40, padT = 10, padB = 10;
    var H = padT + padB + Math.max(data.length, 1) * rowH;
    var iw = W - padL - padR;
    var scale = niceMax(data.map(function (d) { return Number(d.value) || 0; }));
    var zero = padL + ((0 - scale.min) / (scale.max - scale.min)) * iw;
    var x = function (v) { return padL + ((v - scale.min) / (scale.max - scale.min)) * iw; };
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="横向条形图">';

    s += '<line x1="' + zero.toFixed(1) + '" y1="' + padT + '" x2="' + zero.toFixed(1) + '" y2="' + (H - padB) + '" stroke="#cbd5e1" stroke-width="1"/>';
    data.forEach(function (d, i) {
      var val = Number(d.value) || 0;
      var cy = padT + i * rowH + rowH / 2;
      var left = Math.min(x(val), zero), width = Math.max(1, Math.abs(x(val) - zero));
      var color = d.color || PALETTE[i % PALETTE.length];
      s += '<text x="' + (padL - 10) + '" y="' + (cy + 4).toFixed(1) + '" text-anchor="end" font-size="12" fill="#475569">' + esc(d.label) + '</text>';
      s += '<rect x="' + left.toFixed(1) + '" y="' + (cy - 9).toFixed(1) + '" width="' + width.toFixed(1) + '" height="18" rx="3" fill="' + color + '" opacity="0.88"><title>' + esc(d.label) + '：' + fmt(val) + '</title></rect>';
      s += '<text x="' + (val >= 0 ? (left + width + 6) : (left - 6)).toFixed(1) + '" y="' + (cy + 4).toFixed(1) + '" text-anchor="' + (val >= 0 ? 'start' : 'end') + '" font-size="11" fill="#334155">' + fmt(val) + '</text>';
    });
    return s + '</svg>';
  }

  /** 雷达图 axes: [{label}], datasets: [{name, color, values:[]}], min/max 固定映射 */
  function radar(axes, datasets, opts) {
    opts = opts || {};
    var W = 680, H = opts.height || 400;
    var cx = W / 2, cy = H / 2 + 8, R = opts.radius || 140;
    var min = opts.min != null ? opts.min : -50;
    var max = opts.max != null ? opts.max : 100;
    var n = Math.max(axes.length, 3);
    var angle = function (i) { return -Math.PI / 2 + (Math.PI * 2 * i) / n; };
    var rOf = function (v) { return 12 + ((v - min) / (max - min)) * (R - 12); };
    var point = function (i, r) { return [cx + Math.cos(angle(i)) * r, cy + Math.sin(angle(i)) * r]; };
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="雷达图">';

    [0.25, 0.5, 0.75, 1].forEach(function (ratio) {
      var pts = [];
      for (var i = 0; i < n; i++) {
        var p = point(i, 12 + ratio * (R - 12));
        pts.push(p[0].toFixed(1) + ',' + p[1].toFixed(1));
      }
      s += '<polygon points="' + pts.join(' ') + '" fill="none" stroke="#e2e8f0" stroke-width="1"/>';
    });
    for (var i = 0; i < n; i++) {
      var p = point(i, R);
      s += '<line x1="' + cx + '" y1="' + cy + '" x2="' + p[0].toFixed(1) + '" y2="' + p[1].toFixed(1) + '" stroke="#e2e8f0"/>';
      var lp = point(i, R + 22);
      var anchor = Math.abs(lp[0] - cx) < 8 ? 'middle' : (lp[0] > cx ? 'start' : 'end');
      s += '<text x="' + lp[0].toFixed(1) + '" y="' + (lp[1] + 4).toFixed(1) + '" text-anchor="' + anchor + '" font-size="11" fill="#64748b">' + esc(axes[i].label) + '</text>';
    }

    datasets.forEach(function (ds, di) {
      var color = ds.color || PALETTE[di % PALETTE.length];
      var pts = ds.values.map(function (v, i) {
        var p = point(i, rOf(App.Utils.clamp(Number(v) || 0, min, max)));
        return p[0].toFixed(1) + ',' + p[1].toFixed(1);
      });
      s += '<polygon points="' + pts.join(' ') + '" fill="' + color + '" fill-opacity="0.10" stroke="' + color + '" stroke-width="2"/>';
      ds.values.forEach(function (v, i) {
        var p = point(i, rOf(App.Utils.clamp(Number(v) || 0, min, max)));
        s += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="3" fill="' + color + '"><title>' + esc(ds.name + ' · ' + axes[i].label + '：' + fmt(v)) + '</title></circle>';
      });
    });
    return s + '</svg>';
  }

  App.Charts = {
    palette: PALETTE,
    bar: bar,
    line: line,
    hbar: hbar,
    radar: radar
  };
})(window.App);
