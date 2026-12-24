'use strict';

// [2026/12/24] 抖音小游戏广告统一封装：激励视频、插屏、Banner。
// 约定：
// 1. 广告位 ID 来自 config.js 的 AD_CONFIG，留空或接口不存在时静默跳过；
// 2. 激励视频必须判断 res.isEnded，只有完整看完才发奖励；
// 3. 拉取/展示失败时直接放行一次，避免审核员或低版本用户卡在复活/道具；
// 4. 所有广告请求都埋点，方便上线后看曝光和失败原因。

const DEFAULT_CONFIG = {
  rewardVideoId: '',
  interstitialId: '',
  bannerId: '',
  bannerReserveHeight: 62,
  interstitialMinIntervalMs: 90000,
  interstitialMaxPerSession: 4,
};

function errorText(error) {
  if (!error) return 'unknown';
  if (typeof error === 'string') return error;
  return String(error.errMsg || error.message || error.errCode || 'unknown');
}

function createAdService(options) {
  const opt = options || {};
  const ttRef = opt.tt || (typeof tt !== 'undefined' ? tt : null);
  const config = Object.assign({}, DEFAULT_CONFIG, opt.config || {});
  const track = opt.track || function noop() {};
  const now = opt.now || Date.now;
  const layout = Object.assign({ width: 375, height: 667, safeBottom: 0 }, opt.layout || {});

  const supported = {
    rewarded: Boolean(ttRef && typeof ttRef.createRewardedVideoAd === 'function' && config.rewardVideoId),
    interstitial: Boolean(ttRef && typeof ttRef.createInterstitialAd === 'function' && config.interstitialId),
    banner: Boolean(ttRef && typeof ttRef.createBannerAd === 'function' && config.bannerId),
  };

  let rewardedAd = null;
  let rewardedReady = false;
  let pendingReward = null;

  function ensureRewarded() {
    if (rewardedAd) return rewardedAd;
    if (!supported.rewarded) return null;
    try {
      rewardedAd = ttRef.createRewardedVideoAd({ adUnitId: config.rewardVideoId });
      if (rewardedAd && typeof rewardedAd.onClose === 'function') {
        rewardedAd.onClose(res => {
          finishReward(Boolean(res && res.isEnded === true), res);
        });
      }
      if (rewardedAd && typeof rewardedAd.onError === 'function') {
        rewardedAd.onError(handleRewardError);
      }
      if (rewardedAd && typeof rewardedAd.onLoad === 'function') {
        rewardedAd.onLoad(() => {
          rewardedReady = true;
          track('ad_reward_load', {});
        });
      }
    } catch (error) {
      rewardedAd = null;
    }
    return rewardedAd;
  }

  function preload() {
    const ad = ensureRewarded();
    if (ad && typeof ad.load === 'function') {
      try {
        const result = ad.load();
        if (result && typeof result.then === 'function') {
          result.then(() => {
            rewardedReady = true;
          }).catch(error => {
            track('ad_reward_load_fail', { reason: errorText(error) });
          });
        }
      } catch (error) {
        track('ad_reward_load_fail', { reason: errorText(error) });
      }
    }
    ensureInterstitial();
  }

  function finishRewardFallback(reason) {
    const pending = pendingReward;
    if (!pending || pending.settled) return;
    pending.settled = true;
    pendingReward = null;
    track('ad_reward_fallback', { kind: pending.kind, reason });
    if (typeof pending.onReward === 'function') {
      pending.onReward({ fallback: true, reason });
    }
  }

  function finishReward(ended, res) {
    const pending = pendingReward;
    if (!pending || pending.settled) return;
    pending.settled = true;
    pendingReward = null;
    track('ad_reward_close', { kind: pending.kind, ended: Boolean(ended), count: res && res.count ? res.count : 0 });
    if (ended) {
      track('ad_reward_grant', { kind: pending.kind, fallback: false });
      if (typeof pending.onReward === 'function') {
        pending.onReward({ fallback: false });
      }
    } else if (typeof pending.onCancel === 'function') {
      pending.onCancel({ kind: pending.kind });
    }
  }

  function handleRewardError(error) {
    rewardedReady = false;
    if (pendingReward && !pendingReward.settled) {
      finishRewardFallback('ad_error');
    } else {
      track('ad_reward_error', { reason: errorText(error) });
    }
  }

  function handleRewardShowFailure(retried, error) {
    if (!pendingReward) return;
    if (!retried && rewardedAd && typeof rewardedAd.load === 'function') {
      let loadResult;
      try {
        loadResult = rewardedAd.load();
      } catch (loadError) {
        finishRewardFallback('load_throw');
        return;
      }
      if (loadResult && typeof loadResult.then === 'function') {
        loadResult.then(() => {
          showRewardedAttempt(true);
        }).catch(() => {
          finishRewardFallback('load_failed');
        });
      } else {
        showRewardedAttempt(true);
      }
      return;
    }
    finishRewardFallback('show_failed');
  }

  function showRewardedAttempt(retried) {
    if (!rewardedAd || !pendingReward) return;
    let result;
    try {
      result = rewardedAd.show();
    } catch (error) {
      handleRewardShowFailure(retried, error);
      return;
    }
    if (result && typeof result.then === 'function') {
      result.then(() => {
        if (pendingReward) {
          track('ad_reward_show', { kind: pendingReward.kind });
        }
      }).catch(error => {
        handleRewardShowFailure(retried, error);
      });
    } else if (pendingReward) {
      track('ad_reward_show', { kind: pendingReward.kind });
    }
  }

  // 切后台时如果激励视频还没关闭，放弃这次待领奖励，避免回来一直卡在“广告中”。
  function cancelPendingReward() {
    const pending = pendingReward;
    if (!pending || pending.settled) return;
    pending.settled = true;
    pendingReward = null;
    track('ad_reward_interrupt', { kind: pending.kind });
    if (typeof pending.onCancel === 'function') {
      pending.onCancel({ interrupted: true });
    }
  }

  function showRewarded(request) {
    const req = request || {};
    const kind = req.kind || 'unknown';
    if (pendingReward) {
      return false;
    }
    track('ad_reward_request', { kind });
    const ad = ensureRewarded();
    if (!supported.rewarded || !ad) {
      // 没有广告位 ID / 低版本没有接口 / 创建失败：直接放行，不让主流程卡死。
      track('ad_reward_fallback', { kind, reason: supported.rewarded ? 'create_failed' : 'unsupported' });
      if (typeof req.onReward === 'function') {
        req.onReward({ fallback: true, reason: 'unsupported' });
      }
      return true;
    }
    pendingReward = {
      kind,
      onReward: req.onReward,
      onCancel: req.onCancel,
      settled: false,
    };
    showRewardedAttempt(false);
    return true;
  }

  let interstitialAd = null;
  let interstitialShownAt = 0;
  let interstitialCount = 0;

  function ensureInterstitial() {
    if (interstitialAd) return interstitialAd;
    if (!supported.interstitial) return null;
    try {
      interstitialAd = ttRef.createInterstitialAd({ adUnitId: config.interstitialId });
      if (interstitialAd && typeof interstitialAd.onClose === 'function') {
        interstitialAd.onClose(() => {
          track('ad_interstitial_close', {});
        });
      }
      if (interstitialAd && typeof interstitialAd.onError === 'function') {
        interstitialAd.onError(error => {
          track('ad_interstitial_error', { reason: errorText(error) });
        });
      }
    } catch (error) {
      interstitialAd = null;
    }
    return interstitialAd;
  }

  function showInterstitial(payload) {
    const data = payload || {};
    const trigger = data.trigger || 'unknown';
    if (!supported.interstitial) return false;
    const at = now();
    if (interstitialCount >= config.interstitialMaxPerSession) {
      track('ad_interstitial_skip', { trigger, reason: 'session_cap' });
      return false;
    }
    if (at - interstitialShownAt < config.interstitialMinIntervalMs) {
      track('ad_interstitial_skip', { trigger, reason: 'frequency' });
      return false;
    }
    const ad = ensureInterstitial();
    if (!ad || typeof ad.show !== 'function') return false;
    try {
      const result = ad.show();
      interstitialCount += 1;
      interstitialShownAt = at;
      track('ad_interstitial_request', { trigger });
      if (result && typeof result.then === 'function') {
        result.then(() => {
          track('ad_interstitial_show', { trigger });
        }).catch(error => {
          track('ad_interstitial_fail', { trigger, reason: errorText(error) });
        });
      } else {
        track('ad_interstitial_show', { trigger });
      }
      return true;
    } catch (error) {
      track('ad_interstitial_fail', { trigger, reason: errorText(error) });
      return false;
    }
  }

  let bannerAd = null;
  let bannerVisible = false;
  let bannerHeight = 0;

  function ensureBanner() {
    if (bannerAd) return bannerAd;
    if (!supported.banner) return null;
    const maxWidth = Math.floor(layout.width);
    const desired = Math.min(Math.max(300, layout.width - 32), maxWidth);
    const width = Math.max(1, Math.min(desired, maxWidth));
    const height = config.bannerReserveHeight || 62;
    const left = Math.max(0, Math.floor((layout.width - width) / 2));
    const top = Math.max(0, Math.floor(layout.height - layout.safeBottom - height));
    try {
      bannerAd = ttRef.createBannerAd({
        adUnitId: config.bannerId,
        adIntervals: 30,
        style: { left, top, width },
      });
      if (bannerAd && typeof bannerAd.onResize === 'function') {
        bannerAd.onResize(res => {
          const actualWidth = res && Number(res.width) ? res.width : width;
          const actualHeight = res && Number(res.height) ? res.height : height;
          const nextLeft = Math.max(0, Math.floor((layout.width - actualWidth) / 2));
          const nextTop = Math.max(0, Math.floor(layout.height - layout.safeBottom - actualHeight - 2));
          bannerHeight = actualHeight;
          try {
            bannerAd.style.left = nextLeft;
            bannerAd.style.top = nextTop;
            bannerAd.style.width = actualWidth;
            bannerAd.style.height = actualHeight;
          } catch (error) {
            // 个别基础库 style 只读，保持创建时位置也能正常展示。
          }
        });
      }
      if (bannerAd && typeof bannerAd.onError === 'function') {
        bannerAd.onError(error => {
          bannerVisible = false;
          track('ad_banner_fail', { reason: errorText(error) });
        });
      }
    } catch (error) {
      bannerAd = null;
      track('ad_banner_fail', { reason: errorText(error) });
    }
    return bannerAd;
  }

  function showBanner() {
    if (!supported.banner || bannerVisible) return false;
    const ad = ensureBanner();
    if (!ad || typeof ad.show !== 'function') return false;
    try {
      const result = ad.show();
      // 先记为已展示，避免连续切页面时重复 show；失败回调再改回未展示。
      bannerVisible = true;
      if (result && typeof result.then === 'function') {
        result.then(() => {
          track('ad_banner_show', {});
        }).catch(error => {
          bannerVisible = false;
          track('ad_banner_fail', { reason: errorText(error) });
        });
      } else {
        track('ad_banner_show', {});
      }
      return true;
    } catch (error) {
      track('ad_banner_fail', { reason: errorText(error) });
      return false;
    }
  }

  function hideBanner() {
    if (!bannerAd || !bannerVisible) return;
    try {
      bannerAd.hide();
      bannerVisible = false;
      track('ad_banner_hide', {});
    } catch (error) {
      // 隐藏失败不影响主流程。
    }
  }

  function isBannerEnabled() {
    return supported.banner;
  }

  function isRewardedEnabled() {
    return supported.rewarded;
  }

  return {
    preload,
    showRewarded,
    cancelPendingReward,
    showInterstitial,
    showBanner,
    hideBanner,
    isBannerEnabled,
    isRewardedEnabled,
    getBannerHeight() {
      return bannerHeight || config.bannerReserveHeight || 0;
    },
    getState() {
      return {
        supported,
        rewardedReady,
        pendingReward: Boolean(pendingReward),
        bannerVisible,
        bannerHeight,
        interstitialCount,
        interstitialShownAt,
      };
    },
  };
}

module.exports = {
  createAdService,
};
