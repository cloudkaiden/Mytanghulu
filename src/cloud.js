'use strict';

// [2026/12/24] 云能力占位：好友排行榜、每日挑战榜、云存档等要等软著下来后开通云服务再补。
// 现在先把接口和登录入口摆好；enabled 为 false 时所有方法都安全返回未配置，
// 不弹登录、不请求网络，单机流程完全不受影响。

const DEFAULT_CONFIG = {
  enabled: false,
  envId: '',
  leaderboardEnabled: false,
};

function createCloudService(options) {
  const opt = options || {};
  const ttRef = opt.tt || (typeof tt !== 'undefined' ? tt : null);
  const config = Object.assign({}, DEFAULT_CONFIG, opt.config || {});

  function isEnabled() {
    return Boolean(config.enabled && config.envId);
  }

  // 后续接 tt.login + 云函数时把 code 传给后端换取 openid。
  function login() {
    if (!isEnabled() || !ttRef || typeof ttRef.login !== 'function') {
      return Promise.resolve({ ok: false, reason: 'not_configured' });
    }
    return new Promise(resolve => {
      try {
        ttRef.login({
          success(res) {
            resolve({ ok: true, code: res && res.code ? res.code : '' });
          },
          fail(error) {
            resolve({ ok: false, reason: 'login_fail', error });
          },
        });
      } catch (error) {
        resolve({ ok: false, reason: 'login_throw', error });
      }
    });
  }

  // 占位：上传最佳成绩到云排行榜。
  function submitBest() {
    return Promise.resolve({ ok: false, reason: 'not_configured' });
  }

  // 占位：拉取好友榜 / 每日挑战榜。
  function getLeaderboard() {
    return Promise.resolve({ ok: false, reason: 'not_configured', list: [] });
  }

  // 占位：读取云端最佳成绩。
  function getCloudBest() {
    return Promise.resolve({ ok: false, reason: 'not_configured', best: null });
  }

  return {
    isEnabled,
    login,
    submitBest,
    getLeaderboard,
    getCloudBest,
  };
}

module.exports = {
  createCloudService,
};
