/* 页面：统计（周 / 月 / 学期） */
(function (App) {
  'use strict';

  var S = App.Store, U = App.Utils, C = App.Charts;
  var esc = U.escapeHtml, fmt = U.formatNum;
  var tab = 'week';
  var bound = false;

  function memberHeads() {
    return S.getMembers().map(function (m) { return '<th>' + esc(m) + '</th>'; }).join('');
  }

  function renderWeek() {
    var rows = S.weeklySummary();
    if (!rows.length) return empty();
    var members = S.getMembers();
    var tableRows = rows.map(function (r) {
      return '<tr><td class="row-head">' + esc(r.week.name) + '</td><td>' + esc(r.week.date) + '</td>' +
        members.map(function (m) { return '<td class="num">' + fmt(r.memberTotals[m]) + '</td>'; }).join('') +
        '<td class="num"><strong>' + fmt(r.groupTotal) + '</strong></td></tr>';
    }).join('');
    var series = [{ name: '小组总分', color: '#2563eb', points: rows.map(function (r) { return { label: r.week.name, value: r.groupTotal }; }) }];
    members.forEach(function (m, i) {
      series.push({ name: m, color: C.palette[i % C.palette.length], points: rows.map(function (r) { return { label: r.week.name, value: r.memberTotals[m] }; }) });
    });

    return '<div class="card"><h3 class="card-title">周统计明细<span class="sub">共 ' + rows.length + ' 周</span></h3>' +
      '<div class="table-scroll"><table class="data-table"><thead><tr><th class="row-head">周次</th><th>起始日期</th>' + memberHeads() + '<th>小组总分</th></tr></thead><tbody>' +
      tableRows + '</tbody></table></div></div>' +
      '<section class="card chart-box"><h3 class="card-title">周得分趋势对比</h3>' + C.line(series) +
      '<div class="chart-legend">' + series.map(function (s) {
        return '<span class="item"><span class="dot" style="background:' + s.color + '"></span>' + esc(s.name) + '</span>';
      }).join('') + '</div></section>';
  }

  function renderMonth() {
    var rows = S.monthlySummary();
    if (!rows.length) return empty();
    var members = S.getMembers();
    var tableRows = rows.map(function (r) {
      return '<tr><td class="row-head">' + esc(U.monthLabel(r.month)) + '</td><td>' + r.weekCount + '</td>' +
        members.map(function (m) { return '<td class="num">' + fmt(r.memberTotals[m]) + '</td>'; }).join('') +
        '<td class="num"><strong>' + fmt(r.groupTotal) + '</strong></td></tr>';
    }).join('');
    return '<div class="card"><h3 class="card-title">月统计明细<span class="sub">按周次起始日期归月</span></h3>' +
      '<div class="table-scroll"><table class="data-table"><thead><tr><th class="row-head">月份</th><th>包含周数</th>' + memberHeads() + '<th>小组总分</th></tr></thead><tbody>' +
      tableRows + '</tbody></table></div></div>' +
      '<section class="card chart-box"><h3 class="card-title">各月小组总分</h3>' +
      C.bar(rows.map(function (r, i) { return { label: U.monthLabel(r.month), value: r.groupTotal, color: C.palette[i % C.palette.length] }; })) + '</section>';
  }

  function renderSemester() {
    var s = S.semesterSummary();
    if (!s.weekCount) return empty();
    var members = S.getMembers();
    var maxMember = Math.max.apply(null, members.map(function (m) { return s.memberTotals[m]; }).concat([0]));
    var topMembers = members.filter(function (m) { return s.memberTotals[m] === maxMember; });

    var catRows = S.CATEGORIES.map(function (cat, i) {
      return '<tr><td class="row-head"><span style="display:inline-block;width:8px;height:8px;border-radius:2px;background:' + cat.color + ';margin-right:6px"></span>' + esc(cat.name) + '</td>' +
        '<td class="num">' + fmt(s.catTotals[cat.key]) + '</td></tr>';
    }).join('');

    return '<div class="stat-grid">' +
      '<div class="stat-card"><div class="label">学期</div><div class="value" style="font-size:20px">' + esc(s.name) + '</div><div class="hint">可在设置中修改</div></div>' +
      '<div class="stat-card green"><div class="label">学期小组总分</div><div class="value ' + (s.groupTotal > 0 ? 'positive' : s.groupTotal < 0 ? 'negative' : '') + '">' + fmt(s.groupTotal) + '</div><div class="hint">累计 ' + s.weekCount + ' 周</div></div>' +
      '<div class="stat-card amber"><div class="label">最高个人</div><div class="value" style="font-size:20px">' + esc(topMembers.join('、')) + '</div><div class="hint">' + fmt(maxMember) + ' 分</div></div>' +
      '<div class="stat-card purple"><div class="label">人均总分</div><div class="value">' + fmt(members.length ? s.groupTotal / members.length : 0) + '</div><div class="hint">' + members.length + ' 名成员</div></div>' +
      '</div>' +

      '<div class="chart-grid">' +
      '<section class="card chart-box"><h3 class="card-title">成员学期总分排行</h3>' +
      C.bar(members.map(function (m, i) { return { label: m, value: s.memberTotals[m], color: C.palette[i % C.palette.length] }; })) + '</section>' +
      '<section class="card chart-box"><h3 class="card-title">各评分项学期累计</h3>' +
      C.hbar(S.CATEGORIES.map(function (cat) { return { label: cat.name, value: s.catTotals[cat.key], color: cat.color }; }), { labelWidth: 84 }) + '</section>' +
      '<section class="card chart-box" style="grid-column:1/-1"><h3 class="card-title">评分项汇总表</h3>' +
      '<div class="table-scroll"><table class="data-table"><thead><tr><th class="row-head">评分项目</th><th>学期累计</th></tr></thead><tbody>' + catRows + '</tbody></table></div></section>' +
      '</div>';
  }

  function empty() {
    return '<div class="card"><div class="empty"><strong>暂无统计数据</strong><p>请先到「每周录入」创建周次并录入分值。</p></div></div>';
  }

  function render() {
    var content = tab === 'week' ? renderWeek() : tab === 'month' ? renderMonth() : renderSemester();
    var settings = S.getSettings();
    var tabName = tab === 'week' ? '周统计' : tab === 'month' ? '月统计' : '学期统计';
    return '<div class="print-header"><h2>班级小组积分统计 · ' + tabName + '</h2>' +
      '<p>' + esc(settings.groupName) + (settings.semester ? ' · ' + esc(settings.semester) : '') + '</p></div>' +
      '<div class="page-header"><div><h2>统计分析</h2><p>按周、月、学期三个维度汇总积分数据</p></div>' +
      '<div class="page-actions">' +
      '<button class="btn" id="exportStatsExcelBtn">导出 Excel</button>' +
      '<button class="btn" id="printStatsBtn">打印统计</button>' +
      '<div class="segmented">' +
      '<button data-stat-tab="week" class="' + (tab === 'week' ? 'active' : '') + '">周统计</button>' +
      '<button data-stat-tab="month" class="' + (tab === 'month' ? 'active' : '') + '">月统计</button>' +
      '<button data-stat-tab="semester" class="' + (tab === 'semester' ? 'active' : '') + '">学期统计</button>' +
      '</div></div></div>' + content;
  }

  function bind() {
    if (bound) return;
    bound = true;
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-stat-tab]');
      if (btn) { tab = btn.dataset.statTab; App.App.render(); return; }
      if (e.target.closest('#exportStatsExcelBtn')) { App.Xlsx.download(); return; }
      if (e.target.closest('#printStatsBtn')) { window.print(); return; }
    });
  }

  App.Stats = { render: render, bind: bind };
})(window.App);
