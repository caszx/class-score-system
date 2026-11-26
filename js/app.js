/* 应用入口：初始化与路由 */
(function (App) {
  'use strict';

  var pages = {
    dashboard: App.Dashboard,
    entry: App.Entry,
    stats: App.Stats,
    settings: App.Settings
  };

  function route() {
    var hash = (location.hash || '').replace(/^#\/?/, '');
    if (!pages[hash]) hash = 'dashboard';
    var main = document.getElementById('main');
    main.innerHTML = pages[hash].render();
    main.scrollTop = 0;
    document.querySelectorAll('#nav a').forEach(function (a) {
      a.classList.toggle('active', a.dataset.route === hash);
    });
    var st = App.Store.getState();
    document.getElementById('groupSubtitle').textContent =
      st.settings.groupName + (st.settings.leader ? ' · 组长：' + st.settings.leader : '') +
      (st.settings.semester ? ' · ' + st.settings.semester : '');
    window.scrollTo(0, 0);
  }

  function init() {
    App.Store.load();
    Object.keys(pages).forEach(function (key) {
      if (pages[key].bind) pages[key].bind();
    });
    document.getElementById('modalOverlay').addEventListener('click', function (e) {
      if (e.target === this) App.Utils.closeModal();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') App.Utils.closeModal();
    });
    if (!location.hash) location.hash = '#/dashboard';
    else route();
  }

  App.App = { render: route, init: init, route: route };
  window.addEventListener('hashchange', route);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(window.App);
