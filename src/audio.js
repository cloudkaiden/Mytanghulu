'use strict';

// [2026/12/24] 基础音效服务：按钮、出锅、串上、完成、失败。
// 占位音效放在 assets/audio/，后续换成正式音效时同名替换即可；
// 没有 tt.createInnerAudioContext 或静音时静默跳过，不影响游戏逻辑。

const SOUND_FILES = {
  tap: 'assets/audio/tap.wav',
  pick: 'assets/audio/pick.wav',
  thread: 'assets/audio/thread.wav',
  complete: 'assets/audio/complete.wav',
  fail: 'assets/audio/fail.wav',
};

function createAudioService(options) {
  const opt = options || {};
  const ttRef = opt.tt || (typeof tt !== 'undefined' ? tt : null);
  let enabled = opt.enabled !== false;
  const pools = {};

  function createContext(name) {
    if (!ttRef || typeof ttRef.createInnerAudioContext !== 'function') return null;
    try {
      const ctx = ttRef.createInnerAudioContext();
      ctx.src = SOUND_FILES[name];
      ctx.loop = false;
      ctx.autoplay = false;
      ctx.volume = 0.8;
      if (typeof ctx.onError === 'function') {
        ctx.onError(() => {
          // 占位音效缺失或解码失败时不打扰玩家，继续静音运行。
        });
      }
      return ctx;
    } catch (error) {
      return null;
    }
  }

  function ensurePool(name) {
    if (pools[name]) return pools[name];
    const list = [];
    for (let i = 0; i < 2; i += 1) {
      const ctx = createContext(name);
      if (ctx) list.push(ctx);
    }
    if (!list.length) return null;
    pools[name] = { list, next: 0 };
    return pools[name];
  }

  function play(name) {
    if (!enabled || !SOUND_FILES[name]) return;
    const pool = ensurePool(name);
    if (!pool) return;
    const ctx = pool.list[pool.next % pool.list.length];
    pool.next += 1;
    try {
      if (typeof ctx.stop === 'function') ctx.stop();
      ctx.play();
    } catch (error) {
      // 播放失败直接吞掉，避免影响点击反馈。
    }
  }

  function pauseAll() {
    Object.keys(pools).forEach(name => {
      pools[name].list.forEach(ctx => {
        try {
          if (typeof ctx.pause === 'function') ctx.pause();
        } catch (error) {
          // 忽略暂停失败。
        }
      });
    });
  }

  function setEnabled(on) {
    enabled = Boolean(on);
    if (!enabled) pauseAll();
  }

  return {
    play,
    pauseAll,
    setEnabled,
    isEnabled() {
      return enabled;
    },
  };
}

module.exports = {
  SOUND_FILES,
  createAudioService,
};
