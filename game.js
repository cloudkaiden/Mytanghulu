'use strict';

const { createRenderer } = require('./src/render');
const { createController } = require('./src/controller');
const services = require('./src/services');
const { AD_CONFIG, CLOUD_CONFIG } = require('./src/config');
const { createAdService } = require('./src/ads');
const { createAudioService } = require('./src/audio');
const { createCloudService } = require('./src/cloud');
const { createAssetLoader, loadGameFont, FONT_FILE } = require('./src/assets');

const systemInfo = tt.getSystemInfoSync();
const canvas = tt.createCanvas();
const ctx = canvas.getContext('2d');
const dpr = Math.min(systemInfo.pixelRatio || 1, 2);
const width = systemInfo.windowWidth;
const height = systemInfo.windowHeight;

canvas.width = Math.floor(width * dpr);
canvas.height = Math.floor(height * dpr);

const safeArea = systemInfo.safeArea || null;
let menuBottom = 0;
try {
  if (typeof tt.getMenuButtonBoundingClientRect === 'function') {
    const menuRect = tt.getMenuButtonBoundingClientRect();
    menuBottom = menuRect && menuRect.bottom ? menuRect.bottom : 0;
  }
} catch (error) {
  services.warn('读取菜单按钮位置失败', error);
}

const safeTop = safeArea && safeArea.top ? safeArea.top : 8;
const safeBottom = systemInfo.screenHeight && safeArea
  ? Math.max(0, systemInfo.screenHeight - safeArea.bottom)
  : 0;
const layoutBottom = safeBottom + 8;

// [2026/12/24] 广告服务：配置了广告位 ID 才会真正拉广告，否则静默跳过/激励动作直接放行。
const ads = createAdService({
  tt,
  config: AD_CONFIG,
  track: services.track,
  layout: { width, height, safeBottom: layoutBottom },
});

const initialSave = services.loadSave();
// 音效开关跟着本地设置走；没有音效文件或接口时自动静默。
const audio = createAudioService({
  tt,
  enabled: initialSave.settings ? initialSave.settings.soundOn !== false : true,
});

function shareGame(payload) {
  const from = payload && payload.from ? payload.from : 'menu';
  services.track('share_trigger', { from });
  if (typeof tt.shareAppMessage !== 'function') {
    if (typeof controller !== 'undefined' && controller && controller.showToast) {
      controller.showToast('当前版本暂不支持分享');
    }
    return;
  }
  let title = '消消糖葫芦：从果堆里找订单水果，来比比谁串得快！';
  try {
    const state = controller.getState();
    if (state && state.screen === 'game' && state.phase === 'won') {
      const modeName = state.mode === 'practice' ? '练习串摊' : '夜市挑战';
      title = `我${modeName}通关用了${Math.round(state.finishedSeconds || 0)}秒，来挑战我！`;
    }
  } catch (error) {
    // 取不到对局状态时用默认分享文案。
  }
  try {
    tt.shareAppMessage({
      title,
      desc: '点水果按订单从下往上串成糖葫芦，串错会进托盘',
      query: `from=${from}`,
      success() {
        services.track('share_success', { from });
      },
      fail() {
        services.track('share_cancel', { from });
      },
    });
  } catch (error) {
    services.warn('分享失败', error);
  }
}

const controller = createController({
  save: initialSave,
  loadSave: services.loadSave,
  saveProgress: services.saveProgress,
  saveSettings: services.saveSettings,
  clearSave: services.clearSave,
  markGameEnded: services.markGameEnded,
  markChallengeHintSeen: services.markChallengeHintSeen,
  track: services.track,
  ads,
  audio,
  share: shareGame,
});

// [2026/12/24] 云服务先占位：等软著下来开通云服务后填 CLOUD_CONFIG 并补排行榜/云存档。
const cloud = createCloudService({ tt, config: CLOUD_CONFIG });

// 字体加载是同步的，但失败只回退系统字体，不影响图片和游戏逻辑。
const loadedFont = loadGameFont(tt);
if (loadedFont) {
  services.log('[糖葫芦] 自定义字体加载成功', loadedFont);
} else if (typeof tt.loadFont === 'function') {
  services.warn('[糖葫芦] 自定义字体加载失败，已回退系统字体', FONT_FILE);
}

const app = controller.app;
app.cloud = cloud;
app.assets = createAssetLoader();
app.assets.load();
app.layout = {
  width,
  height,
  dpr,
  safeTop: Math.max(safeTop + 4, menuBottom + 4),
  safeBottom: layoutBottom,
};

const render = createRenderer(ctx);

// [2026/12/24] 只读状态探针 + 坐标入口，仅开发/体验环境暴露；正式版不挂到 tt/globalThis。
if (!services.isRelease()) {
  const automation = {
    getState: controller.getState,
    findSafeItemPoint: controller.findSafeItemPoint,
    tap(x, y) {
      controller.tap(x, y);
      return controller.getState();
    },
    tapNext() {
      const state = controller.getState();
      if (!state.nextTap) {
        return state;
      }
      controller.tap(state.nextTap.x, state.nextTap.y);
      return controller.getState();
    },
  };
  if (typeof globalThis !== 'undefined') {
    globalThis.__tanghuluAutomation__ = automation;
  }
  tt.__tanghuluAutomation__ = automation;
}

// [2026/12/24] 只跟踪一根手指：第二根手指按下/抬起不干扰当前拖拽，触摸被系统打断时取消拖拽。
let activeTouchId = null;

function touchIdOf(touch) {
  if (touch && touch.identifier !== undefined && touch.identifier !== null) {
    return touch.identifier;
  }
  return 'first';
}

function readTouch(event, allowStart) {
  if (!event || !event.changedTouches || event.changedTouches.length === 0) {
    return null;
  }
  if (activeTouchId === null) {
    if (!allowStart) return null;
    const touch = event.changedTouches[0];
    activeTouchId = touchIdOf(touch);
    return { x: touch.clientX, y: touch.clientY };
  }
  for (let i = 0; i < event.changedTouches.length; i += 1) {
    const touch = event.changedTouches[i];
    if (touchIdOf(touch) === activeTouchId) {
      return { x: touch.clientX, y: touch.clientY };
    }
  }
  return null;
}

function onTouchStart(event) {
  const point = readTouch(event, true);
  if (!point) return;
  const at = Date.now();
  if (typeof controller.touchStart === 'function') {
    controller.touchStart(point.x, point.y, at);
  } else {
    controller.tap(point.x, point.y, at);
  }
}

// [2026/12/19] 支持按住水果拖到指定订单串子上：移动超过阈值才算拖拽，抬手结算。
function onTouchMove(event) {
  const point = readTouch(event, false);
  if (!point || typeof controller.touchMove !== 'function') return;
  controller.touchMove(point.x, point.y, Date.now());
}

function onTouchEnd(event) {
  const point = readTouch(event, false);
  // 第二根手指抬起时 point 为空，不能清掉主手指的跟踪状态。
  if (!point) return;
  activeTouchId = null;
  if (typeof controller.touchEnd !== 'function') return;
  controller.touchEnd(point.x, point.y, Date.now());
}

function onTouchCancel(event) {
  if (activeTouchId !== null && event && event.changedTouches && event.changedTouches.length > 0) {
    let matched = false;
    for (let i = 0; i < event.changedTouches.length; i += 1) {
      if (touchIdOf(event.changedTouches[i]) === activeTouchId) {
        matched = true;
        break;
      }
    }
    // 被取消的不是当前手指（比如第二根手指），不打断正在进行的拖拽。
    if (!matched) return;
  }
  activeTouchId = null;
  if (typeof controller.cancelDrag === 'function') {
    controller.cancelDrag();
  }
}

function bindTT(eventName, handler, cacheKey) {
  if (typeof tt[eventName] !== 'function') return;
  const offName = eventName.replace('on', 'off');
  if (tt[cacheKey] && typeof tt[offName] === 'function') {
    tt[offName](tt[cacheKey]);
  }
  tt[cacheKey] = handler;
  tt[eventName](handler);
}

// 热重载时避免重复注册触摸和生命周期监听。
bindTT('onTouchStart', onTouchStart, '__tanghuluTouchHandler');
bindTT('onTouchMove', onTouchMove, '__tanghuluTouchMoveHandler');
bindTT('onTouchEnd', onTouchEnd, '__tanghuluTouchEndHandler');
bindTT('onTouchCancel', onTouchCancel, '__tanghuluTouchCancelHandler');

let hidden = false;
let rafRunning = false;
let rafId = null;

function frame() {
  rafId = null;
  if (!rafRunning || hidden) return;
  controller.updateFrame(Date.now());
  render(app);
  if (rafRunning && !hidden) {
    rafId = requestAnimationFrame(frame);
  }
}

function startLoop() {
  if (rafRunning) return;
  rafRunning = true;
  rafId = requestAnimationFrame(frame);
}

function stopLoop() {
  rafRunning = false;
  if (rafId !== null && typeof cancelAnimationFrame === 'function') {
    try {
      cancelAnimationFrame(rafId);
    } catch (error) {
      // 个别环境没有取消帧回调，忽略即可。
    }
  }
  rafId = null;
}

// [2026/12/24] 切后台/来电：暂停计时和物理、取消拖拽、停帧、暂停音效并隐藏 Banner。
function onHide() {
  if (hidden) return;
  hidden = true;
  stopLoop();
  activeTouchId = null;
  if (typeof controller.pause === 'function') controller.pause(Date.now());
  ads.hideBanner();
  audio.pauseAll();
  services.track('app_hide', {});
  services.flushEvents();
}

// 回到前台：进行中的对局补回暂停时间继续跑；已经结算的对局保持原成绩。
function onShow() {
  if (!hidden) return;
  hidden = false;
  if (typeof controller.resume === 'function') controller.resume(Date.now());
  startLoop();
  services.track('app_show', {});
}

bindTT('onHide', onHide, '__tanghuluHideHandler');
bindTT('onShow', onShow, '__tanghuluShowHandler');

// [2026/12/24] 全局错误上报，方便上线后看崩溃和资源加载失败。
function reportError(source, error) {
  const message = error && (error.message || error.errMsg)
    ? String(error.message || error.errMsg)
    : String(error);
  services.warn('[糖葫芦错误]', source, message);
  services.track('runtime_error', { source, message: message.slice(0, 120) });
}

if (typeof tt.onError === 'function') {
  try {
    tt.onError(function handleTTError(error) {
      reportError('tt_onError', error);
    });
  } catch (error) {
    services.warn('注册 tt.onError 失败', error);
  }
}
if (typeof tt.onUnhandledRejection === 'function') {
  try {
    tt.onUnhandledRejection(function handleRejection(event) {
      reportError('unhandled_rejection', event && event.reason ? event.reason : event);
    });
  } catch (error) {
    // 老基础库没有该监听，忽略。
  }
}

// 分享：右上角菜单和首页“分享”按钮共用同一套文案。
if (typeof tt.onShareAppMessage === 'function') {
  try {
    tt.onShareAppMessage(function buildShare() {
      let title = '消消糖葫芦：从果堆里找订单水果，来比比谁串得快！';
      try {
        const state = controller.getState();
        if (state && state.screen === 'game' && state.phase === 'won') {
          title = `我用了${Math.round(state.finishedSeconds || 0)}秒收完糖葫芦，来试试！`;
        }
      } catch (error) {
        // 使用默认文案。
      }
      return {
        title,
        desc: '点水果按订单从下往上串成糖葫芦，串错会进托盘',
        query: 'from=menu',
      };
    });
  } catch (error) {
    services.warn('注册分享菜单失败', error);
  }
}
if (typeof tt.showShareMenu === 'function') {
  try {
    tt.showShareMenu({ withShareTicket: false });
  } catch (error) {
    // 不支持分享菜单时保留首页分享按钮。
  }
}

// 记录启动场景（侧边栏/桌面/分享等），方便后续配置复访活动。
try {
  if (typeof tt.getLaunchOptionsSync === 'function') {
    const launchOptions = tt.getLaunchOptionsSync() || {};
    services.track('app_launch', { scene: launchOptions.scene === undefined ? 'unknown' : String(launchOptions.scene) });
  }
} catch (error) {
  // 读不到启动参数不影响进入游戏。
}

// [2026/12/24] 小游戏更新管理：检测到新版本时弹确认，再由玩家决定是否重启更新。
function setupUpdateManager() {
  if (typeof tt.getUpdateManager !== 'function') return;
  try {
    const updateManager = tt.getUpdateManager();
    if (!updateManager) return;
    if (typeof updateManager.onCheckForUpdate === 'function') {
      updateManager.onCheckForUpdate(function handleCheck(res) {
        services.track('update_check', { hasUpdate: Boolean(res && res.hasUpdate) });
      });
    }
    if (typeof updateManager.onUpdateReady === 'function') {
      updateManager.onUpdateReady(function handleReady() {
        services.track('update_ready', {});
        if (typeof tt.showModal === 'function') {
          tt.showModal({
            title: '发现新版本',
            content: '新版本已经准备好，是否马上重启更新？',
            confirmText: '马上更新',
            cancelText: '稍后',
            success(res) {
              if (res && res.confirm) {
                services.track('update_apply', {});
                updateManager.applyUpdate();
              } else {
                services.track('update_later', {});
              }
            },
          });
        } else {
          controller.showToast('新版本已准备好，下次打开生效', 2200);
        }
      });
    }
    if (typeof updateManager.onUpdateFailed === 'function') {
      updateManager.onUpdateFailed(function handleFailed() {
        services.track('update_failed', {});
      });
    }
  } catch (error) {
    services.warn('更新管理初始化失败', error);
  }
}

setupUpdateManager();
ads.preload();
services.track('tanghulu_boot', {
  width,
  height,
  dpr,
  env: services.isRelease() ? 'release' : 'dev',
  cloudEnabled: cloud.isEnabled(),
});
startLoop();
