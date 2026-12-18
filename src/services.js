'use strict';

const SAVE_KEY = 'tanghulu_sort_save_v1';
const EVENT_KEY = 'tanghulu_sort_events_v1';

function hasTT() {
  return typeof tt !== 'undefined';
}

function emptySave() {
  return {
    practiceCompleted: false,
    best: {},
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
      };
    }
  } catch (error) {
    console.warn('读取糖葫芦存档失败', error);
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
    console.warn('保存糖葫芦进度失败', error);
  }
  return data;
}

function track(eventName, params) {
  const event = {
    name: eventName,
    time: Date.now(),
    ...(params || {}),
  };

  console.log('[糖葫芦灰盒埋点]', eventName, params || {});

  if (!hasTT()) {
    return;
  }

  try {
    const old = tt.getStorageSync(EVENT_KEY);
    const events = Array.isArray(old) ? old : [];
    events.push(event);
    while (events.length > 300) {
      events.shift();
    }
    tt.setStorageSync(EVENT_KEY, events);
  } catch (error) {
    console.warn('写入糖葫芦测试埋点失败', error);
  }
}

// 首版没有正式广告位，也不声称已经接通流量主。
// 所有调用都模拟“完整看完”，正式接入时只替换这个函数。
function showRewardedAd(onComplete) {
  track('mock_ad_show');
  setTimeout(() => {
    track('mock_ad_complete');
    onComplete();
  }, 650);
}

module.exports = {
  SAVE_KEY,
  loadSave,
  saveProgress,
  track,
  showRewardedAd,
};
