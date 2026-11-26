/* Excel 数据层与 .xls (SpreadsheetML) 导出；.xlsx 生成器复用 buildSheets() */
(function (App) {
  'use strict';

  var S = App.Store, U = App.Utils;

  function escXml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&apos;');
  }

  function safeSheetName(name, used) {
    var base = String(name || '').replace(/[\[\]:*?\/\\]/g, '_').slice(0, 31) || '工作表';
    var result = base, i = 2;
    while (used[result.toLowerCase()]) {
      result = (base.slice(0, 28) + '_' + i).slice(0, 31);
      i++;
    }
    used[result.toLowerCase()] = true;
    return result;
  }

  /** 统一工作表数据：[{name, rows, columns, totalRows}] */
  function buildSheets() {
    var members = S.getMembers();
    var weeks = S.getWeeks();
    var used = {};
    var sheets = [];

    /* 1. 周汇总 */
    var weekRows = [['周次', '起始日期'].concat(members).concat(['小组总分'])];
    S.weeklySummary().forEach(function (item) {
      weekRows.push([item.week.name, item.week.date]
        .concat(members.map(function (m) { return item.memberTotals[m]; }))
        .concat([item.groupTotal]));
    });
    var grandTotal = weeks.reduce(function (sum, w) { return sum + S.groupWeekTotal(w.id); }, 0);
    var grandMembers = members.map(function (m) {
      return weeks.reduce(function (sum, w) { return sum + S.memberWeekTotal(w.id, m); }, 0);
    });
    weekRows.push(['合计', ''].concat(grandMembers).concat([grandTotal]));
    weekRows.push([]);
    weekRows.push(['说明', '分值范围 -50~100；眼保健操每天初始 2 分；留空按 0 分计。']);
    sheets.push({ name: '周汇总', rows: weekRows,
      columns: [100, 100].concat(members.map(function () { return 76; })).concat([90]),
      totalRows: [weekRows.length - 3] });

    /* 2. 月统计 */
    var monthRows = [['月份', '包含周数'].concat(members).concat(['小组总分'])];
    S.monthlySummary().forEach(function (item) {
      monthRows.push([U.monthLabel(item.month), item.weekCount]
        .concat(members.map(function (m) { return item.memberTotals[m]; }))
        .concat([item.groupTotal]));
    });
    monthRows.push([]);
    monthRows.push(['说明', '按周次起始日期归属月份统计。']);
    sheets.push({ name: '月统计', rows: monthRows,
      columns: [110, 90].concat(members.map(function () { return 76; })).concat([90]) });

    /* 3. 学期统计 */
    var sem = S.semesterSummary();
    var semRows = [['学期', sem.name], ['统计周数', sem.weekCount], ['小组总分', sem.groupTotal], [], ['姓名', '学期总分']];
    var semTotalRows = [4];
    members.forEach(function (m) { semRows.push([m, sem.memberTotals[m]]); });
    semRows.push([]);
    semRows.push(['评分项目', '学期累计']);
    semTotalRows.push(semRows.length - 1);
    S.CATEGORIES.forEach(function (cat) { semRows.push([cat.name, sem.catTotals[cat.key]]); });
    sheets.push({ name: '学期统计', rows: semRows, columns: [120, 110], totalRows: semTotalRows });

    /* 4. 每周明细：每天一个区块，纵向排列，与录入页一致 */
    weeks.forEach(function (week) {
      var rows = [];
      var totalRows = [];
      S.DAYS.forEach(function (day) {
        rows.push([day.name + '（' + week.name + '）']);
        totalRows.push(rows.length - 1);
        rows.push(['姓名'].concat(S.CATEGORIES.map(function (c) { return c.name; })).concat(['当日小计']));
        totalRows.push(rows.length - 1);
        members.forEach(function (m) {
          rows.push([m]
            .concat(S.CATEGORIES.map(function (c) { return S.getScore(week.id, day.key, m, c.key); }))
            .concat([S.dayTotal(week.id, day.key, m)]));
        });
        var dayGroup = members.reduce(function (sum, m) { return sum + S.dayTotal(week.id, day.key, m); }, 0);
        rows.push(['当日小组合计'].concat(S.CATEGORIES.map(function (c) {
          return members.reduce(function (sum, m) { return sum + S.getScore(week.id, day.key, m, c.key); }, 0);
        })).concat([dayGroup]));
        totalRows.push(rows.length - 1);
        rows.push([]);
      });
      rows.push(['本周小组总分', S.groupWeekTotal(week.id)]);
      totalRows.push(rows.length - 1);
      sheets.push({ name: safeSheetName(week.name, used), rows: rows,
        columns: [100].concat(S.CATEGORIES.map(function () { return 66; })).concat([82]),
        totalRows: totalRows });
    });

    return sheets;
  }

  function cell(value, styleId) {
    var style = styleId ? ' ss:StyleID="' + styleId + '"' : '';
    if (typeof value === 'number' && isFinite(value)) {
      return '<Cell' + style + '><Data ss:Type="Number">' + value + '</Data></Cell>';
    }
    return '<Cell' + style + '><Data ss:Type="String">' + escXml(value) + '</Data></Cell>';
  }

  function sheetXml(sheet) {
    var totalRows = sheet.totalRows || [];
    var html = '<Worksheet ss:Name="' + escXml(sheet.name) + '"><Table>';
    (sheet.columns || []).forEach(function (width) {
      html += '<Column ss:Width="' + width + '"/>';
    });
    sheet.rows.forEach(function (row, ri) {
      var style = ri === 0 ? 'header' : (totalRows.indexOf(ri) >= 0 ? 'total' : null);
      html += '<Row>';
      row.forEach(function (value) { html += cell(value, style); });
      html += '</Row>';
    });
    return html + '</Table></Worksheet>';
  }

  function buildWorkbook() {
    var styles = '<Styles>' +
      '<Style ss:ID="Default" ss:Name="Normal"><Font ss:FontName="Microsoft YaHei" ss:Size="11"/><Alignment ss:Vertical="Center"/></Style>' +
      '<Style ss:ID="header"><Font ss:FontName="Microsoft YaHei" ss:Size="11" ss:Bold="1" ss:Color="#FFFFFF"/><Interior ss:Color="#2563EB" ss:Pattern="Solid"/><Alignment ss:Horizontal="Center" ss:Vertical="Center"/></Style>' +
      '<Style ss:ID="total"><Font ss:FontName="Microsoft YaHei" ss:Size="11" ss:Bold="1"/><Interior ss:Color="#EFF6FF" ss:Pattern="Solid"/></Style>' +
      '</Styles>';
    return '\ufeff<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<?mso-application progid="Excel.Sheet"?>\n' +
      '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" ' +
      'xmlns:o="urn:schemas-microsoft-com:office:office" ' +
      'xmlns:x="urn:schemas-microsoft-com:office:excel" ' +
      'xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">' +
      styles + buildSheets().map(sheetXml).join('') + '</Workbook>';
  }

  /** 兼容旧版 Excel / WPS 的 .xls 导出 */
  function downloadLegacy() {
    var filename = '班级小组积分_' + U.todayISO() + '.xls';
    U.download(filename, buildWorkbook(), 'application/vnd.ms-excel;charset=utf-8');
    U.toast('Excel 文件已导出：' + filename);
  }

  App.Excel = {
    buildSheets: buildSheets,
    buildWorkbook: buildWorkbook,
    downloadLegacy: downloadLegacy,
    safeSheetName: safeSheetName,
    escXml: escXml
  };
})(window.App);
