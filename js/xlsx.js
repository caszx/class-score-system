/* XLSX 导出：将统一工作表数据打包为标准 OOXML (.xlsx) */
(function (App) {
  'use strict';

  var U = App.Utils, E = App.Excel;
  var esc = E.escXml;

  var NS_MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  var NS_REL_DOC = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  var NS_REL_PKG = 'http://schemas.openxmlformats.org/package/2006/relationships';
  var NS_CT = 'http://schemas.openxmlformats.org/package/2006/content-types';
  var XML_HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';

  function colName(index) {
    var result = '', n = index + 1;
    while (n > 0) {
      result = String.fromCharCode(65 + ((n - 1) % 26)) + result;
      n = Math.floor((n - 1) / 26);
    }
    return result;
  }

  function worksheetXml(sheet) {
    var totalRows = sheet.totalRows || [];
    var cols = (sheet.columns || []).map(function (width, i) {
      return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + (width / 7).toFixed(2) + '" customWidth="1"/>';
    }).join('');

    var rows = sheet.rows.map(function (row, ri) {
      var style = ri === 0 ? ' s="1"' : (totalRows.indexOf(ri) >= 0 ? ' s="2"' : '');
      var cells = row.map(function (value, ci) {
        var ref = colName(ci) + (ri + 1);
        if (typeof value === 'number' && isFinite(value)) {
          return '<c r="' + ref + '"' + style + '><v>' + value + '</v></c>';
        }
        var text = String(value == null ? '' : value);
        if (!text) return '<c r="' + ref + '"' + style + '/>';
        return '<c r="' + ref + '" t="inlineStr"' + style + '><is><t xml:space="preserve">' + esc(text) + '</t></is></c>';
      }).join('');
      return '<row r="' + (ri + 1) + '">' + cells + '</row>';
    }).join('');

    return XML_HEAD + '<worksheet xmlns="' + NS_MAIN + '">' +
      (cols ? '<cols>' + cols + '</cols>' : '') +
      '<sheetData>' + rows + '</sheetData></worksheet>';
  }

  function contentTypesXml(count) {
    var overrides = '';
    for (var i = 1; i <= count; i++) {
      overrides += '<Override PartName="/xl/worksheets/sheet' + i + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>';
    }
    return XML_HEAD + '<Types xmlns="' + NS_CT + '">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      overrides +
      '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      '</Types>';
  }

  function rootRelsXml() {
    return XML_HEAD + '<Relationships xmlns="' + NS_REL_PKG + '">' +
      '<Relationship Id="rId1" Type="' + NS_REL_DOC + '/officeDocument" Target="xl/workbook.xml"/>' +
      '</Relationships>';
  }

  function workbookXml(sheets) {
    return XML_HEAD + '<workbook xmlns="' + NS_MAIN + '" xmlns:r="' + NS_REL_DOC + '"><sheets>' +
      sheets.map(function (s, i) {
        return '<sheet name="' + esc(s.name) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>';
      }).join('') + '</sheets></workbook>';
  }

  function workbookRelsXml(count) {
    var rels = '';
    for (var i = 1; i <= count; i++) {
      rels += '<Relationship Id="rId' + i + '" Type="' + NS_REL_DOC + '/worksheet" Target="worksheets/sheet' + i + '.xml"/>';
    }
    rels += '<Relationship Id="rId' + (count + 1) + '" Type="' + NS_REL_DOC + '/styles" Target="styles.xml"/>';
    return XML_HEAD + '<Relationships xmlns="' + NS_REL_PKG + '">' + rels + '</Relationships>';
  }

  function stylesXml() {
    return XML_HEAD + '<styleSheet xmlns="' + NS_MAIN + '">' +
      '<fonts count="3">' +
      '<font><sz val="11"/><name val="Microsoft YaHei"/></font>' +
      '<font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Microsoft YaHei"/></font>' +
      '<font><b/><sz val="11"/><name val="Microsoft YaHei"/></font>' +
      '</fonts>' +
      '<fills count="4">' +
      '<fill><patternFill patternType="none"/></fill>' +
      '<fill><patternFill patternType="gray125"/></fill>' +
      '<fill><patternFill patternType="solid"><fgColor rgb="FF2563EB"/><bgColor indexed="64"/></patternFill></fill>' +
      '<fill><patternFill patternType="solid"><fgColor rgb="FFEFF6FF"/><bgColor indexed="64"/></patternFill></fill>' +
      '</fills>' +
      '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
      '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
      '<cellXfs count="3">' +
      '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
      '<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>' +
      '<xf numFmtId="0" fontId="2" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1"/>' +
      '</cellXfs>' +
      '</styleSheet>';
  }

  function buildBlob() {
    var sheets = E.buildSheets();
    var files = [
      { name: '[Content_Types].xml', content: contentTypesXml(sheets.length) },
      { name: '_rels/.rels', content: rootRelsXml() },
      { name: 'xl/workbook.xml', content: workbookXml(sheets) },
      { name: 'xl/_rels/workbook.xml.rels', content: workbookRelsXml(sheets.length) },
      { name: 'xl/styles.xml', content: stylesXml() }
    ];
    sheets.forEach(function (sheet, i) {
      files.push({ name: 'xl/worksheets/sheet' + (i + 1) + '.xml', content: worksheetXml(sheet) });
    });
    return App.Zip.createBlob(files);
  }

  function download() {
    var filename = '班级小组积分_' + U.todayISO() + '.xlsx';
    U.download(filename, buildBlob(), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    U.toast('Excel 文件已导出：' + filename);
  }

  App.Xlsx = { buildBlob: buildBlob, download: download, worksheetXml: worksheetXml };
})(window.App);
