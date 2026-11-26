/* 页面：每周积分录入（周一至周五同页分区，自动合计） */
(function (App) {
  'use strict';

  var S = App.Store, U = App.Utils;
  var esc = U.escapeHtml, fmt = U.formatNum;

  var currentWeekId = null;
  var bound = false;
  var batchOpen = false;

  function catHeaders() {
    return S.CATEGORIES.map(function (c) {
      var hint = c.initial ? ' title="初始 ' + c.initial + ' 分"' : '';
      return '<th' + hint + '>' + esc(c.name) + '</th>';
    }).join('');
  }

  function renderWeekTabs() {
    var weeks = S.getWeeks();
    var active = S.getActiveWeek();
    var html = weeks.map(function (w) {
      return '<button class="week-tab' + (active && w.id === active.id ? ' active' : '') + '" data-week-id="' + w.id + '">' +
        esc(w.name) + '<span class="del" data-del-week="' + w.id + '" title="删除该周">×</span></button>';
    }).join('');
    return '<div class="week-tabs">' + html +
      '<button class="btn btn-sm" id="addWeekBtn">+ 新增周次</button>' +
      (active ? '<button class="btn btn-sm btn-ghost" id="editWeekBtn">编辑当前周</button>' : '') +
      '</div>';
  }

  function renderDayBlock(week, day, members) {
    var rows = members.map(function (member, mi) {
      var inputs = S.CATEGORIES.map(function (cat, ci) {
        var v = S.getScore(week.id, day.key, member, cat.key);
        var cls = 'score-input' + (v !== 0 ? ' has-value' : '') + (v > 0 ? ' pos' : v < 0 ? ' neg' : '');
        var title = esc(member + ' · ' + day.name + ' · ' + cat.name + '（' + cat.initial + ' 分起）');
        return '<td class="score-input-cell"><input class="' + cls + '" type="number" min="-50" max="100" step="1" ' +
          'value="' + (v === 0 ? '' : fmt(v)) + '" placeholder="0" title="' + title + '" ' +
          'data-week="' + week.id + '" data-day="' + day.key + '" data-member-index="' + mi + '" data-cat="' + cat.key + '"></td>';
      }).join('');
      var total = S.dayTotal(week.id, day.key, member);
      return '<tr><td class="row-head" style="min-width:90px">' + esc(member) + '</td>' + inputs +
        '<td class="num" data-day-total="' + mi + '" data-day="' + day.key + '"><strong>' + fmt(total) + '</strong></td></tr>';
    }).join('');

    var dayGroupTotal = members.reduce(function (sum, m) { return sum + S.dayTotal(week.id, day.key, m); }, 0);
    return '<section class="card day-block">' +
      '<div class="day-head"><h3>' + day.name + '</h3><div class="day-summary">当日小计合计：<strong class="day-group-total" data-day="' + day.key + '">' + fmt(dayGroupTotal) + '</strong> 分</div></div>' +
      '<div class="table-scroll"><table class="data-table"><thead><tr><th class="row-head">姓名</th>' + catHeaders() + '<th>当日小计</th></tr></thead>' +
      '<tbody>' + rows + '</tbody></table></div></section>';
  }

  function renderWeekSummary(week, members) {
    var head = '<tr><th class="name-col row-head">姓名</th>' +
      S.DAYS.map(function (d) { return '<th>' + d.name + '</th>'; }).join('') +
      '<th>周总分</th></tr>';
    var rows = members.map(function (member, mi) {
      var cells = S.DAYS.map(function (d) {
        return '<td class="num" data-week-cell="' + mi + '" data-day="' + d.key + '">' + fmt(S.dayTotal(week.id, d.key, member)) + '</td>';
      }).join('');
      return '<tr><td class="name-col">' + esc(member) + '</td>' + cells +
        '<td class="num" data-week-total="' + mi + '"><strong>' + fmt(S.memberWeekTotal(week.id, member)) + '</strong></td></tr>';
    }).join('');
    var groupTotal = S.groupWeekTotal(week.id);
    return '<div class="card"><h3 class="card-title">本周汇总<span class="sub">小组周总分</span></h3>' +
      '<div class="table-scroll"><table class="data-table week-summary-table"><thead>' + head + '</thead><tbody>' + rows +
      '<tr class="total-row"><td class="name-col">小组总分</td>' +
      S.DAYS.map(function (d) {
        var t = members.reduce(function (sum, m) { return sum + S.dayTotal(week.id, d.key, m); }, 0);
        return '<td class="num">' + fmt(t) + '</td>';
      }).join('') + '<td class="num">' + fmt(groupTotal) + '</td></tr>' +
      '</tbody></table></div></div>';
  }

  function renderEntryContent(week, members) {
    return S.DAYS.map(function (day) { return renderDayBlock(week, day, members); }).join('') +
      '<div id="weekSummaryWrap">' + renderWeekSummary(week, members) + '</div>';
  }

  function refreshEntryContent() {
    var week = S.getWeek(currentWeekId);
    var container = document.getElementById('entryContent');
    if (week && container) container.innerHTML = renderEntryContent(week, S.getMembers());
  }

  function renderBatchPanel() {
    var members = S.getMembers();
    var memberChecks = members.map(function (m, i) {
      return '<label><input type="checkbox" data-batch-member="' + i + '" checked> ' + esc(m) + '</label>';
    }).join('');
    var dayChecks = S.DAYS.map(function (d) {
      return '<label><input type="checkbox" data-batch-day="' + d.key + '" checked> ' + d.name + '</label>';
    }).join('');
    var catChecks = S.CATEGORIES.map(function (c) {
      return '<label><input type="checkbox" data-batch-cat="' + c.key + '"> ' + esc(c.name) + '</label>';
    }).join('');

    return '<section class="card batch-panel"' + (batchOpen ? '' : ' style="display:none"') + ' id="batchPanel">' +
      '<h3 class="card-title">批量模式<span class="sub">一次处理多个成员 / 星期 / 评分项</span></h3>' +
      '<div class="batch-row"><div class="batch-label">成员</div><div class="batch-checks">' + memberChecks + '</div>' +
      '<div class="batch-tools"><button class="btn btn-sm" data-batch-all="member">全选</button><button class="btn btn-sm" data-batch-none="member">全不选</button></div></div>' +
      '<div class="batch-row"><div class="batch-label">星期</div><div class="batch-checks">' + dayChecks + '</div>' +
      '<div class="batch-tools"><button class="btn btn-sm" data-batch-all="day">全选</button><button class="btn btn-sm" data-batch-none="day">全不选</button></div></div>' +
      '<div class="batch-row"><div class="batch-label">评分项</div><div class="batch-checks">' + catChecks + '</div>' +
      '<div class="batch-tools"><button class="btn btn-sm" data-batch-all="cat">全选</button><button class="btn btn-sm" data-batch-none="cat">全不选</button></div></div>' +
      '<div class="batch-actions">' +
      '<div class="field"><label>分值（-50 ~ 100）</label><input class="input" type="number" min="-50" max="100" step="1" id="batchValue" value="0" style="width:110px"></div>' +
      '<div class="field"><label>应用方式</label><select class="select" id="batchMode">' +
      '<option value="set">覆盖</option><option value="add">累加</option><option value="clear">清零</option></select></div>' +
      '<button class="btn btn-primary" id="batchApplyBtn">应用到选中区域</button>' +
      '<span class="batch-result" id="batchResult"></span></div>' +
      '<div style="margin-top:14px;border-top:1px dashed var(--border);padding-top:12px">' +
      '<strong style="font-size:13px">从 Excel 粘贴导入</strong>' +
      '<p style="font-size:12px;color:var(--text-muted);margin:4px 0 0">从 Excel 复制表格区域后粘贴到下方。每行格式：<strong>姓名、星期、评分项、分值</strong>（Tab 或逗号分隔）。示例：黄诗宸　星期一　课堂表现　5</p>' +
      '<textarea class="input batch-paste" id="batchPaste" placeholder="黄诗宸\t星期一\t课堂表现\t5"></textarea>' +
      '<div style="margin-top:8px"><button class="btn" id="batchPasteBtn">解析并导入</button>' +
      '<span class="batch-result" id="pasteResult" style="margin-left:10px"></span></div></div>' +
      '</section>';
  }

  function render() {
    var week = S.getActiveWeek();
    var members = S.getMembers();
    currentWeekId = week ? week.id : null;

    if (!week) {
      return '<div class="page-header"><div><h2>每周积分录入</h2><p>请先新建一个周次</p></div></div>' +
        '<div class="card"><div class="empty"><strong>暂无周次</strong><p>点击下方按钮创建第一个周次开始录入。</p>' +
        '<button class="btn btn-primary" id="addWeekBtn">+ 新增周次</button></div></div>';
    }

    var settings = S.getSettings();
    var html = '<div class="print-header"><h2>班级小组积分表 · ' + esc(week.name) + '</h2>' +
      '<p>' + esc(settings.groupName) + ' · 组长：' + esc(settings.leader) + ' · 起始日期：' + esc(week.date) + '</p></div>' +
      '<div class="page-header"><div><h2>每周积分录入</h2>' +
      '<p>当前：' + esc(week.name) + '（' + esc(week.date) + '） · 分值范围 -50 至 100 · 留空即为 0 分 · 修改后自动保存</p></div>' +
      '<div class="page-actions">' +
      '<button class="btn' + (batchOpen ? ' btn-primary' : '') + '" id="batchToggleBtn">' + (batchOpen ? '关闭批量模式' : '批量模式') + '</button>' +
      '<button class="btn" id="exportEntryExcelBtn">导出 Excel</button>' +
      '<button class="btn" id="printEntryBtn">打印本周</button>' +
      '<button class="btn" id="goDashboardBtn">查看图表</button></div></div>' +
      '<div class="notice">眼保健操每天初始 <strong>2 分</strong>，其余项目初始 <strong>0 分</strong>；所有分值均可自行修改。</div>' +
      '<div id="batchWrap">' + renderBatchPanel() + '</div>' +
      '<div id="weekTabsWrap">' + renderWeekTabs() + '</div>' +
      '<div id="entryContent">' + renderEntryContent(week, members) + '</div>';
    return html;
  }

  function refreshDayRow(dayKey, mi) {
    var week = S.getWeek(currentWeekId);
    var member = S.getMembers()[mi];
    if (!week || !member) return;
    var cell = document.querySelector('[data-day-total="' + mi + '"][data-day="' + dayKey + '"]');
    if (cell) cell.innerHTML = '<strong>' + fmt(S.dayTotal(week.id, dayKey, member)) + '</strong>';
    var groupCell = document.querySelector('[data-day="' + dayKey + '"].day-group-total');
    if (groupCell) {
      var t = S.getMembers().reduce(function (sum, m) { return sum + S.dayTotal(week.id, dayKey, m); }, 0);
      groupCell.textContent = fmt(t);
    }
  }

  function refreshWeekSummary() {
    var week = S.getWeek(currentWeekId);
    if (!week) return;
    var wrap = document.getElementById('weekSummaryWrap');
    if (wrap) wrap.innerHTML = renderWeekSummary(week, S.getMembers());
  }

  function bind() {
    if (bound) return;
    bound = true;
    document.addEventListener('click', onClick);
    document.addEventListener('input', onInput);
    document.addEventListener('change', onChange);
  }

  function onInput(e) {
    var target = e.target;
    if (!target.classList || !target.classList.contains('score-input')) return;
    var raw = target.value.trim();
    if (raw === '' || raw === '-') return; // 允许清空后重新输入
    var parsed = U.parseScore(raw);
    if (parsed === null) { U.toast('请输入 -50 到 100 之间的数字'); return; }
    var ok = S.setScore(target.dataset.week, target.dataset.day, S.getMembers()[Number(target.dataset.memberIndex)], target.dataset.cat, parsed);
    if (!ok) { U.toast('保存失败'); return; }
    target.value = parsed === 0 ? '' : fmt(parsed);
    target.classList.toggle('has-value', parsed !== 0);
    target.classList.toggle('pos', parsed > 0);
    target.classList.toggle('neg', parsed < 0);
    refreshDayRow(target.dataset.day, Number(target.dataset.memberIndex));
    refreshWeekSummary();
  }

  function onChange(e) {
    var target = e.target;
    if (!target.classList || !target.classList.contains('score-input')) return;
    if (target.value.trim() === '') {
      S.setScore(target.dataset.week, target.dataset.day, S.getMembers()[Number(target.dataset.memberIndex)], target.dataset.cat, 0);
      refreshDayRow(target.dataset.day, Number(target.dataset.memberIndex));
      refreshWeekSummary();
    }
  }

  function normalizeDay(raw) {
    var s = String(raw || '').trim().toLowerCase();
    var map = { '星期一': 'mon', '周一': 'mon', 'mon': 'mon', '1': 'mon',
      '星期二': 'tue', '周二': 'tue', 'tue': 'tue', '2': 'tue',
      '星期三': 'wed', '周三': 'wed', 'wed': 'wed', '3': 'wed',
      '星期四': 'thu', '周四': 'thu', 'thu': 'thu', '4': 'thu',
      '星期五': 'fri', '周五': 'fri', 'fri': 'fri', '5': 'fri' };
    return map[s] || null;
  }

  function setAllChecks(kind, checked) {
    document.querySelectorAll('[data-batch-' + kind + ']').forEach(function (el) { el.checked = checked; });
  }

  function checkedValues(kind) {
    return Array.prototype.slice.call(document.querySelectorAll('[data-batch-' + kind + ']:checked'))
      .map(function (el) { return el.dataset.batchMember !== undefined ? Number(el.dataset.batchMember) : el.getAttribute('data-batch-' + kind); });
  }

  function applyBatch() {
    var week = S.getWeek(currentWeekId);
    if (!week) return;
    var result = document.getElementById('batchResult');
    var memberIdx = checkedValues('member');
    var days = checkedValues('day');
    var cats = checkedValues('cat');
    var mode = document.getElementById('batchMode').value;
    var raw = document.getElementById('batchValue').value;
    var value = mode === 'clear' ? 0 : U.parseScore(raw);

    if (!memberIdx.length || !days.length || !cats.length) {
      if (result) result.textContent = '请先选择成员、星期和评分项';
      return;
    }
    if (value === null) { U.toast('请输入 -50 到 100 之间的数字'); return; }

    var members = S.getMembers();
    var updates = [];
    memberIdx.forEach(function (mi) {
      var member = members[mi];
      if (!member) return;
      days.forEach(function (day) {
        cats.forEach(function (cat) {
          var next = mode === 'add' ? U.clamp(S.getScore(week.id, day, member, cat) + value, -50, 100) : value;
          updates.push({ weekId: week.id, dayKey: day, member: member, catKey: cat, value: next });
        });
      });
    });
    var count = S.setScores(updates);
    U.toast('批量处理完成：' + count + ' 个分值');
    refreshEntryContent(); // 局部刷新，保留批量面板的勾选状态
  }

  function importPasted() {
    var result = document.getElementById('pasteResult');
    var text = (document.getElementById('batchPaste').value || '').trim();
    var week = S.getWeek(currentWeekId);
    if (!week) return;
    if (!text) { if (result) result.textContent = '请先粘贴数据'; return; }

    var members = S.getMembers();
    var skipped = [];
    var updates = [];
    text.split(/\r?\n/).forEach(function (line, index) {
      if (!line.trim()) return;
      var cols = line.split(/[\t,，;；]/).map(function (s) { return s.trim(); });
      if (cols.length < 4) { skipped.push(index + 1); return; }
      var member = members.filter(function (m) { return m === cols[0]; })[0];
      var day = normalizeDay(cols[1]);
      var cat = S.CATEGORIES.filter(function (c) { return c.name === cols[2]; })[0];
      var value = U.parseScore(cols[3]);
      if (!member || !day || !cat || value === null) { skipped.push(index + 1); return; }
      updates.push({ weekId: week.id, dayKey: day, member: member, catKey: cat.key, value: value });
    });

    if (!updates.length) {
      if (result) result.textContent = '未识别到有效数据，请检查姓名、星期、评分项是否正确';
      return;
    }
    S.setScores(updates);
    var msg = '成功导入 ' + updates.length + ' 条' + (skipped.length ? '；跳过第 ' + skipped.join('、') + ' 行' : '');
    refreshEntryContent();
    document.getElementById('batchPaste').value = '';
    if (result) result.textContent = msg;
    U.toast(msg);
  }

  function onClick(e) {
    var tab = e.target.closest('[data-week-id]');
    if (tab && !e.target.closest('[data-del-week]')) {
      S.setActiveWeek(tab.dataset.weekId);
      App.App.render();
      return;
    }
    var del = e.target.closest('[data-del-week]');
    if (del) {
      e.stopPropagation();
      var w = S.getWeek(del.dataset.delWeek);
      if (!w) return;
      U.confirm('删除周次', '确定删除「' + w.name + '」？该周所有录入数据将一并删除，且无法恢复。', function () {
        S.deleteWeek(w.id);
        U.toast('已删除周次');
        App.App.render();
      });
      return;
    }
    var allBtn = e.target.closest('[data-batch-all]');
    if (allBtn) { setAllChecks(allBtn.dataset.batchAll, true); return; }
    var noneBtn = e.target.closest('[data-batch-none]');
    if (noneBtn) { setAllChecks(noneBtn.dataset.batchNone, false); return; }
    if (e.target.closest('#batchToggleBtn')) { batchOpen = !batchOpen; App.App.render(); return; }
    if (e.target.closest('#printEntryBtn')) { window.print(); return; }
    if (e.target.closest('#exportEntryExcelBtn')) { App.Xlsx.download(); return; }
    if (e.target.closest('#batchApplyBtn')) { applyBatch(); return; }
    if (e.target.closest('#batchPasteBtn')) { importPasted(); return; }
    if (e.target.closest('#goDashboardBtn')) { location.hash = '#/dashboard'; return; }
    if (e.target.closest('#addWeekBtn')) { openWeekForm(); return; }
    if (e.target.closest('#editWeekBtn')) { openWeekForm(S.getActiveWeek()); return; }
  }

  function openWeekForm(week) {
    var weeks = S.getWeeks();
    var suggested = '第' + (weeks.length + 1) + '周';
    var modal = U.openModal(
      '<h3>' + (week ? '编辑周次' : '新增周次') + '</h3>' +
      '<div class="field"><label>周次名称</label><input class="input" id="weekName" value="' + esc(week ? week.name : suggested) + '" maxlength="30"></div>' +
      '<div class="field"><label>起始日期（用于月统计）</label><input class="input" type="date" id="weekDate" value="' + esc(week ? week.date : U.todayISO()) + '"></div>' +
      '<div class="modal-actions"><button class="btn" id="cancelWeek">取消</button><button class="btn btn-primary" id="saveWeek">保存</button></div>'
    );
    modal.querySelector('#cancelWeek').onclick = U.closeModal;
    modal.querySelector('#saveWeek').onclick = function () {
      var name = modal.querySelector('#weekName').value.trim() || suggested;
      var date = modal.querySelector('#weekDate').value || U.todayISO();
      if (week) { S.updateWeek(week.id, { name: name, date: date }); U.toast('周次已更新'); }
      else { S.addWeek(name, date); U.toast('已新增周次：' + name); }
      U.closeModal();
      App.App.render();
    };
  }

  App.Entry = { render: render, bind: bind, currentWeekId: function () { return currentWeekId; } };
})(window.App);
