'use strict';

const SAVE_KEY = 'tanghulu_sort_save_v1';
const EVENT_KEY = 'tanghulu_sort_events_v1';
const MAX_EVENTS = 300;

function hasTT() {
  return typeof tt !== 'undefined';
}

function emptySettings() {
  return { soundOn: true };
}

function emptySave() {
  return {
    practiceCompleted: false,
    best: {},
    gamesFinished: 0,
    challengeHintSeen: false,
    settings: emptySettings(),
  };
}

// [2026/12/24] 区分正式版和开发/体验版：正式版关掉 console 日志，调试入口也不暴露。
function readEnvVersion() {
  if (!hasTT()) {
    return 'develop';
  }
  // [2026/12/24] 抖音小游戏用 tt.getEnvInfoSync().envType：production 为线上/审核版。
  try {
    if (typeof tt.getEnvInfoSync === 'function') {
      const info = tt.getEnvInfoSync();
      if (info && typeof info.envType === 'string') {
        return info.envType === 'production' ? 'release' : info.envType;
      }
    }
  } catch (error) {
    // 老基础库没有该接口时继续尝试其他方式。
  }
  try {
    if (typeof tt.getEnvVersion === 'function') {
      const value = tt.getEnvVersion();
      if (typeof value === 'string') return value === 'production' ? 'release' : value;
      if (value && typeof value.envVersion === 'string') return value.envVersion;
    }
  } catch (error) {
    // 忽略，按开发环境兜底。
  }
  try {
    if (tt.env && typeof tt.env.VERSION === 'string') {
      return tt.env.VERSION === 'production' ? 'release' : tt.env.VERSION;
    }
  } catch (error) {
    // 忽略。
  }
  return 'develop';
}

function isRelease() {
  const version = readEnvVersion();
  return version === 'release' || version === 'production';
}

function log() {
  if (!isRelease()) {
    console.log.apply(console, arguments);
  }
}

function warn() {
  if (!isRelease()) {
    console.warn.apply(console, arguments);
  }
}

function normalizeSettings(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  return {
    soundOn: source.soundOn !== false,
  };
}

function loadSave() {
  if (!hasTT()) {
    return emptySave();
  }

  try {
    const value = tt.getStorageSync(SAVE_KEY);
    if (value && typeof value === 'object') {
      return {
        practiceCompleted: Boolean(value.practiceCompleted),
        best: value.best && typeof value.best === 'object' ? value.best : {},
        gamesFinished: Math.max(0, Number(value.gamesFinished) || 0),
        challengeHintSeen: Boolean(value.challengeHintSeen),
        settings: normalizeSettings(value.settings),
      };
    }
  } catch (error) {
    warn('读取糖葫芦存档失败', error);
  }
  return emptySave();
}

function saveProgress(modeKey, result) {
  const data = loadSave();
  if (!data.best) {
    data.best = {};
  }

  if (modeKey === 'practice') {
    data.practiceCompleted = true;
  }
  // 记录一共通关几局，新手前几局不弹插屏广告。
  data.gamesFinished = Math.max(0, Number(data.gamesFinished) || 0) + 1;

  const old = data.best[modeKey];
  if (!old || result.seconds < old.bestSeconds) {
    data.best[modeKey] = {
      bestSeconds: result.seconds,
      moves: result.moves,
      skewers: result.skewers,
      updatedAt: Date.now(),
    };
  }

  try {
    if (hasTT()) {
      tt.setStorageSync(SAVE_KEY, data);
    }
  } catch (error) {
    warn('保存糖葫芦进度失败', error);
  }
  return data;
}

// 失败也算打完一局，用来控制新手期插屏保护。
function markGameEnded() {
  const data = loadSave();
  data.gamesFinished = Math.max(0, Number(data.gamesFinished) || 0) + 1;
  try {
    if (hasTT()) {
      tt.setStorageSync(SAVE_KEY, data);
    }
  } catch (error) {
    warn('记录对局结束次数失败', error);
  }
  return data;
}

// 挑战模式首次进入提示只展示一次，记进存档避免每次开局都弹。
function markChallengeHintSeen() {
  const data = loadSave();
  data.challengeHintSeen = true;
  try {
    if (hasTT()) {
      tt.setStorageSync(SAVE_KEY, data);
    }
  } catch (error) {
    warn('保存挑战提示状态失败', error);
  }
  return data;
}

function saveSettings(patch) {
  const data = loadSave();
  data.settings = normalizeSettings(Object.assign({}, data.settings, patch || {}));
  try {
    if (hasTT()) {
      tt.setStorageSync(SAVE_KEY, data);
    }
  } catch (error) {
    warn('保存糖葫芦设置失败', error);
  }
  return data;
}

function clearSave() {
  try {
    if (hasTT() && typeof tt.removeStorageSync === 'function') {
      tt.removeStorageSync(SAVE_KEY);
    }
  } catch (error) {
    warn('清除糖葫芦本地记录失败', error);
  }
  return emptySave();
}

// [2026/12/24] 埋点改为先放内存、定时批量落盘，避免每点一下都同步写 storage 卡帧。
let pendingEvents = [];
let flushTimer = null;

function flushEvents() {
  if (flushTimer) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }
  if (!pendingEvents.length) {
    return;
  }
  const batch = pendingEvents;
  pendingEvents = [];
  if (!hasTT()) {
    return;
  }
  try {
    const old = tt.getStorageSync(EVENT_KEY);
    const events = Array.isArray(old) ? old : [];
    events.push.apply(events, batch);
    while (events.length > MAX_EVENTS) {
      events.shift();
    }
    tt.setStorageSync(EVENT_KEY, events);
  } catch (error) {
    warn('写入糖葫芦测试埋点失败', error);
  }
}

function scheduleFlush() {
  if (flushTimer) return;
  if (typeof setTimeout !== 'function') {
    flushEvents();
    return;
  }
  flushTimer = setTimeout(() => {
    flushTimer = null;
    flushEvents();
  }, 600);
}

function reportPlatformAnalytics(eventName, params) {
  if (!hasTT() || typeof tt.reportAnalytics !== 'function') {
    return;
  }
  try {
    const data = {};
    Object.keys(params || {}).forEach(key => {
      const value = params[key];
      if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
        data[key] = value;
      }
    });
    tt.reportAnalytics(eventName, data);
  } catch (error) {
    // 平台未配置对应分析事件时会抛错，这里静默跳过，不能影响玩家操作。
  }
}

function track(eventName, params) {
  const event = {
    name: eventName,
    time: Date.now(),
    ...(params || {}),
  };

  if (!isRelease()) {
    log('[糖葫芦埋点]', eventName, params || {});
  }
  reportPlatformAnalytics(eventName, params || {});

  if (!hasTT()) {
    return;
  }

  pendingEvents.push(event);
  while (pendingEvents.length > MAX_EVENTS) {
    pendingEvents.shift();
  }
  scheduleFlush();
}

module.exports = {
  SAVE_KEY,
  EVENT_KEY,
  isRelease,
  log,
  warn,
  loadSave,
  saveProgress,
  markGameEnded,
  markChallengeHintSeen,
  saveSettings,
  clearSave,
  flushEvents,
  track,
};
