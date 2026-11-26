/* 页面：图形化展示 */
(function (App) {
  'use strict';

  var S = App.Store, U = App.Utils, C = App.Charts;
  var esc = U.escapeHtml, fmt = U.formatNum;
  var bound = false;

  function statCard(label, value, hint, cls) {
    return '<div class="stat-card ' + (cls || '') + '"><div class="label">' + esc(label) + '</div>' +
      '<div class="value ' + (value > 0 ? 'positive' : value < 0 ? 'negative' : '') + '">' + fmt(value) + '</div>' +
      '<div class="hint">' + esc(hint) + '</div></div>';
  }

  function legend(items) {
    return '<div class="chart-legend">' + items.map(function (it) {
      return '<span class="item"><span class="dot" style="background:' + it.color + '"></span>' + esc(it.name) + '</span>';
    }).join('') + '</div>';
  }

  function render() {
    var weeks = S.getWeeks();
    if (!weeks.length) {
      return '<div class="page-header"><div><h2>图形化展示</h2><p>暂无数据，请先到「每周录入」创建周次</p></div></div>' +
        '<div class="card"><div class="empty"><strong>暂无积分数据</strong><p>创建周次并录入分值后，这里会自动生成图表。</p></div></div>';
    }

    var active = S.getActiveWeek() || weeks[weeks.length - 1];
    var members = S.getMembers();
    var groupTotal = S.groupWeekTotal(active.id);
    var ranked = members.map(function (m, i) { return { name: m, value: S.memberWeekTotal(active.id, m), color: C.palette[i % C.palette.length] }; })
      .sort(function (a, b) { return b.value - a.value; });
    var top = ranked[0];
    var avg = members.length ? groupTotal / members.length : 0;

    var weekOptions = weeks.map(function (w) {
      return '<option value="' + w.id + '"' + (w.id === active.id ? ' selected' : '') + '>' + esc(w.name) + '</option>';
    }).join('');

    var trendSeries = [{ name: '小组总分', color: '#2563eb', points: weeks.map(function (w) {
      return { label: w.name, value: S.groupWeekTotal(w.id) };
    }) }];

    var daySeries = members.map(function (m, i) {
      return { name: m, color: C.palette[i % C.palette.length], points: S.DAYS.map(function (d) {
        return { label: d.name.replace('星期', '周'), value: S.dayTotal(active.id, d.key, m) };
      }) };
    });

    var catData = S.CATEGORIES.map(function (cat) {
      return { label: cat.name, value: S.categoryWeekTotal(active.id, cat.key), color: cat.color };
    }).sort(function (a, b) { return b.value - a.value; });

    var radarAxes = S.CATEGORIES.map(function (cat) { return { label: cat.name }; });
    var radarSets = members.map(function (m, i) {
      return { name: m, color: C.palette[i % C.palette.length], values: S.CATEGORIES.map(function (cat) {
        return S.memberCategoryWeekTotal(active.id, m, cat.key);
      }) };
    });

    return '<div class="page-header"><div><h2>图形化展示</h2><p>' + esc(S.getSettings().groupName) + ' · 数据随录入实时更新</p></div>' +
      '<div class="page-actions"><select class="select" id="dashWeekSelect">' + weekOptions + '</select>' +
      '<button class="btn" id="goEntryBtn">去录入</button></div></div>' +

      '<div class="stat-grid">' +
      statCard('本周小组总分', groupTotal, active.name + ' · ' + active.date) +
      statCard('最高个人本周分', top ? top.value : 0, top ? top.name : '暂无成员', 'green') +
      statCard('人均本周分', Math.round(avg * 100) / 100, '共 ' + members.length + ' 名成员', 'amber') +
      statCard('累计周数', weeks.length, '已建立周次', 'purple') +
      '</div>' +

      '<div class="chart-grid">' +
      '<section class="card chart-box"><h3 class="card-title">成员本周得分排行<span class="sub">由高到低</span></h3>' +
      C.bar(ranked.map(function (r) { return { label: r.name, value: r.value, color: r.color }; })) + '</section>' +

      '<section class="card chart-box"><h3 class="card-title">小组总分趋势<span class="sub">跨周对比</span></h3>' +
      C.line(trendSeries) + '</section>' +

      '<section class="card chart-box"><h3 class="card-title">每日得分走势<span class="sub">' + esc(active.name) + '</span></h3>' +
      C.line(daySeries) + legend(daySeries) + '</section>' +

      '<section class="card chart-box"><h3 class="card-title">各评分项分布<span class="sub">本周全组合计</span></h3>' +
      C.hbar(catData, { labelWidth: 84 }) + '</section>' +

      '<section class="card chart-box" style="grid-column:1/-1"><h3 class="card-title">成员评分项雷达图<span class="sub">周六日不录入，仅统计周一至周五；数值映射范围 -50 ~ 100</span></h3>' +
      C.radar(radarAxes, radarSets, { min: -50, max: 100, height: 420 }) + legend(radarSets) + '</section>' +
      '</div>';
  }

  function bind() {
    if (bound) return;
    bound = true;
    document.addEventListener('change', function (e) {
      if (e.target && e.target.id === 'dashWeekSelect') {
        S.setActiveWeek(e.target.value);
        App.App.render();
      }
    });
    document.addEventListener('click', function (e) {
      if (e.target.closest('#goEntryBtn')) location.hash = '#/entry';
    });
  }

  App.Dashboard = { render: render, bind: bind };
})(window.App);
