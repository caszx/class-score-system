/* 数据层：localStorage 持久化、默认数据、统计聚合 */
(function (App) {
  'use strict';

  var STORAGE_KEY = 'class-score-system-v1';
  var U = App.Utils;

  /** 评分项目。eyeExercise 初始固定 2 分，其余初始 0 分。 */
  var CATEGORIES = [
    { key: 'late',            name: '迟到',     initial: 0, color: '#dc2626' },
    { key: 'classPerformance',name: '课堂表现', initial: 0, color: '#2563eb' },
    { key: 'notes',           name: '笔记',     initial: 0, color: '#0891b2' },
    { key: 'homework',        name: '作业',     initial: 0, color: '#7c3aed' },
    { key: 'recessDiscipline',name: '课间纪律', initial: 0, color: '#d97706' },
    { key: 'duty',            name: '值日',     initial: 0, color: '#16a34a' },
    { key: 'breakExercise',   name: '课间操',   initial: 0, color: '#0d9488' },
    { key: 'eyeExercise',     name: '眼保健操', initial: 2, color: '#059669' },
    { key: 'appearance',      name: '仪容仪表', initial: 0, color: '#db2777' },
    { key: 'practice',        name: '过关练习', initial: 0, color: '#4f46e5' },
    { key: 'weeklyFeedback',  name: '周反馈',   initial: 0, color: '#ea580c' },
    { key: 'monthlyFeedback', name: '月反馈',   initial: 0, color: '#ca8a04' },
    { key: 'midtermFinal',    name: '期中期末', initial: 0, color: '#9333ea' },
    { key: 'goodDeed',        name: '好人好事', initial: 0, color: '#16a34a' }
  ];

  var DAYS = [
    { key: 'mon', name: '星期一' },
    { key: 'tue', name: '星期二' },
    { key: 'wed', name: '星期三' },
    { key: 'thu', name: '星期四' },
    { key: 'fri', name: '星期五' }
  ];

  var DEFAULT_MEMBERS = ['黄诗宸', '刘若安', '李辰', '王瑞钰'];

  function makeEmptyDay() {
    var scores = {};
    CATEGORIES.forEach(function (cat) { scores[cat.key] = cat.initial; });
    return { scores: scores };
  }

  function makeEmptyWeek(name, date) {
    var days = {};
    DAYS.forEach(function (day) {
      days[day.key] = { members: {}, scores: {} };
      DEFAULT_MEMBERS.forEach(function (member) {
        days[day.key].members[member] = makeEmptyDay().scores;
      });
    });
    return {
      id: U.uid('week'),
      name: name || '第1周',
      date: date || U.todayISO(),
      days: days
    };
  }

  function defaultState() {
    return {
      version: 1,
      settings: {
        groupName: '第8组',
        leader: '黄诗宸',
        semester: '',
        members: DEFAULT_MEMBERS.slice()
      },
      weeks: [makeEmptyWeek('第1周', U.todayISO())],
      activeWeekId: null
    };
  }

  var state = null;

  function load() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.settings && Array.isArray(parsed.weeks)) {
          state = parsed;
          normalize();
          return state;
        }
      }
    } catch (e) {
      console.warn('读取本地数据失败，将使用默认数据', e);
    }
    state = defaultState();
    save();
    return state;
  }

  /** 兼容旧数据：补齐缺失的成员/项目/天数结构 */
  function normalize() {
    var members = state.settings.members;
    state.weeks.forEach(function (week) {
      if (!week.days) week.days = {};
      if (!week.date) week.date = U.todayISO();
      DAYS.forEach(function (day) {
        if (!week.days[day.key]) week.days[day.key] = { members: {}, scores: {} };
        var dm = week.days[day.key].members || {};
        members.forEach(function (member) {
          if (!dm[member]) dm[member] = makeEmptyDay().scores;
          CATEGORIES.forEach(function (cat) {
            var v = dm[member][cat.key];
            if (v === undefined || v === null || !isFinite(Number(v))) dm[member][cat.key] = cat.initial;
          });
        });
        week.days[day.key].members = dm;
      });
    });
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (e) {
      console.error('保存失败', e);
      U.toast('保存失败：浏览器存储不可用或空间已满');
      return false;
    }
  }

  function getState() { return state || load(); }

  function getSettings() { return getState().settings; }

  function updateSettings(patch) {
    Object.assign(getState().settings, patch);
    normalize();
    save();
  }

  function getMembers() { return getState().settings.members.slice(); }

  function setMembers(list) {
    var cleaned = [];
    var seen = {};
    list.forEach(function (name) {
      var n = String(name || '').trim();
      if (n && !seen[n]) { seen[n] = true; cleaned.push(n); }
    });
    if (!cleaned.length) cleaned = DEFAULT_MEMBERS.slice();
    getState().settings.members = cleaned;
    normalize();
    save();
  }

  function getWeeks() { return getState().weeks.slice(); }

  function getWeek(id) {
    var weeks = getState().weeks;
    for (var i = 0; i < weeks.length; i++) if (weeks[i].id === id) return weeks[i];
    return null;
  }

  function getActiveWeek() {
    var s = getState();
    var w = getWeek(s.activeWeekId);
    if (w) return w;
    return s.weeks.length ? s.weeks[s.weeks.length - 1] : null;
  }

  function setActiveWeek(id) {
    getState().activeWeekId = id;
    save();
  }

  function addWeek(name, date) {
    var week = makeEmptyWeek(name, date);
    getState().weeks.push(week);
    getState().activeWeekId = week.id;
    save();
    return week;
  }

  function deleteWeek(id) {
    var s = getState();
    s.weeks = s.weeks.filter(function (w) { return w.id !== id; });
    if (s.activeWeekId === id) s.activeWeekId = s.weeks.length ? s.weeks[s.weeks.length - 1].id : null;
    save();
  }

  function updateWeek(id, patch) {
    var week = getWeek(id);
    if (!week) return;
    Object.assign(week, patch);
    save();
  }

  function getScore(weekId, dayKey, member, catKey) {
    var week = getWeek(weekId);
    if (!week || !week.days[dayKey] || !week.days[dayKey].members[member]) return 0;
    var v = week.days[dayKey].members[member][catKey];
    return Number(v) || 0;
  }

  function setScore(weekId, dayKey, member, catKey, value) {
    var parsed = U.parseScore(value);
    if (parsed === null) return false;
    var week = getWeek(weekId);
    if (!week || !week.days[dayKey]) return false;
    if (!week.days[dayKey].members[member]) week.days[dayKey].members[member] = makeEmptyDay().scores;
    week.days[dayKey].members[member][catKey] = parsed;
    save();
    return true;
  }

  /** 批量写入分值，仅保存一次 */
  function setScores(items) {
    if (!Array.isArray(items)) return 0;
    var count = 0;
    items.forEach(function (item) {
      var parsed = U.parseScore(item.value);
      if (parsed === null) return;
      var week = getWeek(item.weekId);
      if (!week || !week.days[item.dayKey]) return;
      if (!week.days[item.dayKey].members[item.member]) {
        week.days[item.dayKey].members[item.member] = makeEmptyDay().scores;
      }
      week.days[item.dayKey].members[item.member][item.catKey] = parsed;
      count++;
    });
    if (count) save();
    return count;
  }

  /** 某人某天总分 */
  function dayTotal(weekId, dayKey, member) {
    return CATEGORIES.reduce(function (sum, cat) {
      return sum + getScore(weekId, dayKey, member, cat.key);
    }, 0);
  }

  /** 某人某周总分 */
  function memberWeekTotal(weekId, member) {
    return DAYS.reduce(function (sum, day) {
      return sum + dayTotal(weekId, day.key, member);
    }, 0);
  }

  /** 某周小组总分 */
  function groupWeekTotal(weekId) {
    return getMembers().reduce(function (sum, member) {
      return sum + memberWeekTotal(weekId, member);
    }, 0);
  }

  /** 某周某评分项合计（全组全周） */
  function categoryWeekTotal(weekId, catKey) {
    var sum = 0;
    getMembers().forEach(function (member) {
      DAYS.forEach(function (day) { sum += getScore(weekId, day.key, member, catKey); });
    });
    return sum;
  }

  /** 某周某成员在某评分项的合计 */
  function memberCategoryWeekTotal(weekId, member, catKey) {
    return DAYS.reduce(function (sum, day) {
      return sum + getScore(weekId, day.key, member, catKey);
    }, 0);
  }

  /** 按周聚合列表 [{week, groupTotal, memberTotals}] */
  function weeklySummary() {
    return getWeeks().map(function (week) {
      var memberTotals = {};
      getMembers().forEach(function (m) { memberTotals[m] = memberWeekTotal(week.id, m); });
      return { week: week, groupTotal: groupWeekTotal(week.id), memberTotals: memberTotals };
    });
  }

  /** 按月聚合 [{month, groupTotal, weekCount, memberTotals}] */
  function monthlySummary() {
    var buckets = {};
    weeklySummary().forEach(function (item) {
      var key = U.monthKey(item.week.date) || '未设置日期';
      if (!buckets[key]) buckets[key] = { month: key, groupTotal: 0, weekCount: 0, memberTotals: {} };
      buckets[key].groupTotal += item.groupTotal;
      buckets[key].weekCount += 1;
      getMembers().forEach(function (m) {
        buckets[key].memberTotals[m] = (buckets[key].memberTotals[m] || 0) + item.memberTotals[m];
      });
    });
    return Object.keys(buckets).sort().map(function (k) { return buckets[k]; });
  }

  /** 学期汇总 */
  function semesterSummary() {
    var weeks = getWeeks();
    var memberTotals = {};
    getMembers().forEach(function (m) {
      memberTotals[m] = weeks.reduce(function (sum, w) { return sum + memberWeekTotal(w.id, m); }, 0);
    });
    var catTotals = {};
    CATEGORIES.forEach(function (cat) {
      catTotals[cat.key] = weeks.reduce(function (sum, w) { return sum + categoryWeekTotal(w.id, cat.key); }, 0);
    });
    return {
      name: getSettings().semester || '本学期',
      weekCount: weeks.length,
      groupTotal: weeks.reduce(function (sum, w) { return sum + groupWeekTotal(w.id); }, 0),
      memberTotals: memberTotals,
      catTotals: catTotals
    };
  }

  function exportData() {
    return JSON.stringify(getState(), null, 2);
  }

  function importData(json) {
    var parsed;
    try { parsed = JSON.parse(json); }
    catch (e) { throw new Error('JSON 格式无效'); }
    if (!parsed || !parsed.settings || !Array.isArray(parsed.weeks)) throw new Error('数据结构不符合要求');
    state = parsed;
    normalize();
    save();
  }

  function resetAll() {
    state = defaultState();
    save();
  }

  App.Store = {
    STORAGE_KEY: STORAGE_KEY,
    CATEGORIES: CATEGORIES,
    DAYS: DAYS,
    load: load,
    save: save,
    getState: getState,
    getSettings: getSettings,
    updateSettings: updateSettings,
    getMembers: getMembers,
    setMembers: setMembers,
    getWeeks: getWeeks,
    getWeek: getWeek,
    getActiveWeek: getActiveWeek,
    setActiveWeek: setActiveWeek,
    addWeek: addWeek,
    deleteWeek: deleteWeek,
    updateWeek: updateWeek,
    getScore: getScore,
    setScore: setScore,
    setScores: setScores,
    dayTotal: dayTotal,
    memberWeekTotal: memberWeekTotal,
    groupWeekTotal: groupWeekTotal,
    categoryWeekTotal: categoryWeekTotal,
    memberCategoryWeekTotal: memberCategoryWeekTotal,
    weeklySummary: weeklySummary,
    monthlySummary: monthlySummary,
    semesterSummary: semesterSummary,
    exportData: exportData,
    importData: importData,
    resetAll: resetAll
  };
})(window.App);
