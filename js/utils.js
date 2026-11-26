/* 通用工具函数 —— 全局命名空间 App */
window.App = window.App || {};

(function (App) {
  'use strict';

  var toastTimer = null;

  App.Utils = {
    escapeHtml: function (value) {
      return String(value == null ? '' : value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    },

    clamp: function (n, min, max) {
      return Math.min(max, Math.max(min, n));
    },

    /** 将任意输入解析为 -50~100 的数值；无效输入返回 null */
    parseScore: function (raw) {
      if (raw === '' || raw === null || raw === undefined) return 0;
      var n = Number(raw);
      if (!isFinite(n)) return null;
      return App.Utils.clamp(Math.round(n * 100) / 100, -50, 100);
    },

    formatNum: function (n) {
      var num = Number(n) || 0;
      return Number.isInteger(num) ? String(num) : num.toFixed(2).replace(/\.?0+$/, '');
    },

    signed: function (n) {
      var num = Number(n) || 0;
      return (num > 0 ? '+' : '') + App.Utils.formatNum(num);
    },

    uid: function (prefix) {
      return (prefix || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    },

    todayISO: function () {
      var d = new Date();
      var m = String(d.getMonth() + 1).padStart(2, '0');
      var day = String(d.getDate()).padStart(2, '0');
      return d.getFullYear() + '-' + m + '-' + day;
    },

    monthKey: function (dateStr) {
      return dateStr ? dateStr.slice(0, 7) : '';
    },

    monthLabel: function (key) {
      var parts = String(key).split('-');
      return parts.length === 2 ? parts[0] + '年' + Number(parts[1]) + '月' : String(key);
    },

    toast: function (message) {
      var el = document.getElementById('toast');
      if (!el) return;
      el.textContent = message;
      el.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2200);
    },

    /** 打开模态框。content 为 HTML 字符串；返回 modal 元素 */
    openModal: function (html) {
      var overlay = document.getElementById('modalOverlay');
      var modal = document.getElementById('modal');
      modal.innerHTML = html;
      overlay.classList.remove('hidden');
      return modal;
    },

    closeModal: function () {
      var overlay = document.getElementById('modalOverlay');
      if (overlay) overlay.classList.add('hidden');
    },

    confirm: function (title, message, onConfirm) {
      var modal = App.Utils.openModal(
        '<h3>' + App.Utils.escapeHtml(title) + '</h3>' +
        '<p style="color:var(--text-muted);margin:0">' + App.Utils.escapeHtml(message) + '</p>' +
        '<div class="modal-actions">' +
        '<button class="btn" data-act="cancel">取消</button>' +
        '<button class="btn btn-danger" data-act="ok">确定</button>' +
        '</div>'
      );
      modal.querySelector('[data-act="cancel"]').onclick = App.Utils.closeModal;
      modal.querySelector('[data-act="ok"]').onclick = function () {
        App.Utils.closeModal();
        onConfirm();
      };
    },

    download: function (filename, content, mime) {
      var blob = new Blob([content], { type: mime || 'application/json;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    }
  };
})(window.App);
