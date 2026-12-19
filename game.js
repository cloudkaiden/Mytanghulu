'use strict';

const { createRenderer } = require('./src/render');
const { createController } = require('./src/controller');
const services = require('./src/services');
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
  console.warn('读取菜单按钮位置失败', error);
}

const safeTop = safeArea && safeArea.top ? safeArea.top : 8;
const safeBottom = systemInfo.screenHeight && safeArea
  ? Math.max(0, systemInfo.screenHeight - safeArea.bottom)
  : 0;

const controller = createController({
  save: services.loadSave(),
  loadSave: services.loadSave,
  saveProgress: services.saveProgress,
  track: services.track,
});

// 字体加载是同步的，但失败只回退系统字体，不影响图片和游戏逻辑。
const loadedFont = loadGameFont(tt);
if (loadedFont) {
  console.log('[糖葫芦] 自定义字体加载成功', loadedFont);
} else if (typeof tt.loadFont === 'function') {
  console.warn('[糖葫芦] 自定义字体加载失败，已回退系统字体', FONT_FILE);
}

const app = controller.app;
app.assets = createAssetLoader();
app.assets.load();
app.layout = {
  width,
  height,
  dpr,
  safeTop: Math.max(safeTop + 4, menuBottom + 4),
  safeBottom: safeBottom + 8,
};

const render = createRenderer(ctx);

// 只读状态探针 + 坐标入口，供 IDE 自动化核对。正式玩家不会看到它。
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

function touchPoint(event) {
  if (!event || !event.changedTouches || event.changedTouches.length === 0) {
    return null;
  }
  const touch = event.changedTouches[0];
  return { x: touch.clientX, y: touch.clientY };
}

function onTouchStart(event) {
  const point = touchPoint(event);
  if (!point) return;
  const at = Date.now();
  if (typeof controller.touchStart === 'function') {
    controller.touchStart(point.x, point.y, at);
  } else {
    controller.tap(point.x, point.y, at);
  }
}

// [CHG-20261219-DRAG] 支持按住水果拖到指定订单串子上：移动超过阈值才算拖拽，抬手结算。
function onTouchMove(event) {
  const point = touchPoint(event);
  if (!point || typeof controller.touchMove !== 'function') return;
  controller.touchMove(point.x, point.y, Date.now());
}

function onTouchEnd(event) {
  const point = touchPoint(event);
  if (!point || typeof controller.touchEnd !== 'function') return;
  controller.touchEnd(point.x, point.y, Date.now());
}

function bindTouch(eventName, handler, cacheKey) {
  if (typeof tt[eventName] !== 'function') return;
  const offName = eventName.replace('on', 'off');
  if (tt[cacheKey] && typeof tt[offName] === 'function') {
    tt[offName](tt[cacheKey]);
  }
  tt[cacheKey] = handler;
  tt[eventName](handler);
}

// 热重载时避免重复注册触摸监听。
bindTouch('onTouchStart', onTouchStart, '__tanghuluTouchHandler');
bindTouch('onTouchMove', onTouchMove, '__tanghuluTouchMoveHandler');
bindTouch('onTouchEnd', onTouchEnd, '__tanghuluTouchEndHandler');

function frame() {
  controller.updateFrame(Date.now());
  render(app);
  requestAnimationFrame(frame);
}

services.track('tanghulu_boot', { width, height, dpr });
frame();
