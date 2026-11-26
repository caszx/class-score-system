/* 页面：设置（基本信息、成员、数据备份） */
(function (App) {
  'use strict';

  var S = App.Store, U = App.Utils;
  var esc = U.escapeHtml;
  var bound = false;

  function render() {
    var st = S.getState();
    var members = S.getMembers();
    return '<div class="page-header"><div><h2>设置</h2><p>小组信息、成员名单与数据备份</p></div></div>' +

      '<div class="card"><h3 class="card-title">基本信息</h3>' +
      '<div class="field-row">' +
      '<div class="field" style="min-width:180px"><label>小组名称</label><input class="input" id="setGroupName" value="' + esc(st.settings.groupName) + '" maxlength="40"></div>' +
      '<div class="field" style="min-width:180px"><label>组长</label><input class="input" id="setLeader" value="' + esc(st.settings.leader) + '" maxlength="20"></div>' +
      '<div class="field" style="min-width:220px"><label>学期名称</label><input class="input" id="setSemester" value="' + esc(st.settings.semester) + '" placeholder="如：2026-2027学年第一学期" maxlength="60"></div>' +
      '</div><div style="margin-top:14px"><button class="btn btn-primary" id="saveBasic">保存基本信息</button></div></div>' +

      '<div class="card"><h3 class="card-title">成员名单<span class="sub">每行一名，删除成员不会清除其历史录入，但不再计入统计</span></h3>' +
      '<textarea class="input" id="memberList" rows="6" style="width:100%;resize:vertical">' + esc(members.join('\n')) + '</textarea>' +
      '<div style="margin-top:12px"><button class="btn btn-primary" id="saveMembers">保存成员名单</button></div></div>' +

      '<div class="card"><h3 class="card-title">数据备份与恢复</h3>' +
      '<div class="notice warn">数据仅保存在当前浏览器。更换电脑、清理浏览器数据或使用无痕模式前，请务必导出备份文件。</div>' +
      '<div class="page-actions">' +
      '<button class="btn btn-primary" id="exportBtn">导出备份 JSON</button>' +
      '<button class="btn" id="exportExcelBtn">导出 Excel (.xlsx)</button>' +
      '<button class="btn btn-ghost" id="exportLegacyBtn">导出 .xls（兼容旧版）</button>' +
      '<button class="btn" id="importBtn">从 JSON 恢复</button>' +
      '<input type="file" id="importFile" accept="application/json,.json" style="display:none">' +
      '<button class="btn btn-danger" id="resetBtn">清空全部数据</button>' +
      '</div></div>' +

      '<div class="card"><h3 class="card-title">使用说明</h3>' +
      '<ol style="margin:0;padding-left:20px;color:var(--text-muted);line-height:2">' +
      '<li>先在「设置」中确认小组名称、学期名称与成员名单。</li>' +
      '<li>在「每周录入」中新增周次，按周一至周五填写各项分值。</li>' +
      '<li>分值范围 -50 至 100；眼保健操初始 2 分，其余初始 0 分；留空按 0 分计算。</li>' +
      '<li>个人总分与小组总分自动合计，修改后即时保存到本地浏览器。</li>' +
      '<li>「图形展示」可查看排行、趋势与雷达图；「统计分析」支持周 / 月 / 学期汇总。</li>' +
      '<li>建议每周导出一次 JSON 备份，便于迁移或恢复数据。</li>' +
      '</ol></div>';
  }

  function bind() {
    if (bound) return;
    bound = true;
    document.addEventListener('click', onClick);
    document.addEventListener('change', onFileChange);
  }

  function onClick(e) {
    if (e.target.closest('#saveBasic')) {
      S.updateSettings({
        groupName: (document.getElementById('setGroupName').value || '').trim() || '第8组',
        leader: (document.getElementById('setLeader').value || '').trim(),
        semester: (document.getElementById('setSemester').value || '').trim()
      });
      U.toast('基本信息已保存');
      App.App.render();
      return;
    }
    if (e.target.closest('#saveMembers')) {
      var list = document.getElementById('memberList').value.split('\n');
      S.setMembers(list);
      U.toast('成员名单已保存');
      App.App.render();
      return;
    }
    if (e.target.closest('#exportBtn')) {
      var name = '积分备份_' + U.todayISO() + '.json';
      U.download(name, S.exportData());
      U.toast('备份文件已导出：' + name);
      return;
    }
    if (e.target.closest('#exportExcelBtn')) { App.Xlsx.download(); return; }
    if (e.target.closest('#exportLegacyBtn')) { App.Excel.downloadLegacy(); return; }
    if (e.target.closest('#importBtn')) { document.getElementById('importFile').click(); return; }
    if (e.target.closest('#resetBtn')) {
      U.confirm('清空全部数据', '将删除所有周次、成员设置和录入数据，且无法撤销。建议先导出备份。', function () {
        S.resetAll();
        U.toast('已恢复为初始数据');
        App.App.render();
      });
    }
  }

  function onFileChange(e) {
    if (!e.target || e.target.id !== 'importFile') return;
    var file = e.target.files && e.target.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        S.importData(String(reader.result));
        U.toast('数据已恢复');
        App.App.render();
      } catch (err) {
        U.toast('恢复失败：' + err.message);
      }
      e.target.value = '';
    };
    reader.onerror = function () { U.toast('文件读取失败'); e.target.value = ''; };
    reader.readAsText(file, 'utf-8');
  }

  App.Settings = { render: render, bind: bind };
})(window.App);
