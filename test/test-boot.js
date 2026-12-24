'use strict';

const assert = require('assert');
const path = require('path');

const storage = {};
const listeners = {};
let frames = 0;
let frameCallback = null;
let lastTouch = null;

const gradient = { addColorStop() {} };
const ctx = new Proxy({}, {
  get(target, key) {
    if (key === 'canvas') {
      return canvas;
    }
    if (key === 'createLinearGradient' || key === 'createRadialGradient') {
      return () => gradient;
    }
    if (!(key in target)) {
      target[key] = function noop() {};
    }
    return target[key];
  },
  set(target, key, value) {
    target[key] = value;
    return true;
  },
});

const canvas = {
  width: 0,
  height: 0,
  getContext() {
    return ctx;
  },
};

global.tt = {
  getSystemInfoSync() {
    return {
      pixelRatio: 3,
      windowWidth: 393,
      windowHeight: 852,
      screenHeight: 852,
      safeArea: { top: 48, bottom: 844 },
    };
  },
  getMenuButtonBoundingClientRect() {
    return { bottom: 88 };
  },
  createCanvas() {
    return canvas;
  },
  loadFont(filePath) {
    assert.strictEqual(filePath, 'assets/fonts/TanghuluCute.ttf');
    return 'Douyin Test Cute';
  },
  getStorageSync(key) {
    return storage[key];
  },
  setStorageSync(key, value) {
    storage[key] = value;
  },
  onTouchStart(handler) {
    listeners.touchStart = handler;
  },
  offTouchStart(handler) {
    if (listeners.touchStart === handler) {
      delete listeners.touchStart;
    }
  },
  onTouchCancel(handler) {
    listeners.touchCancel = handler;
  },
  offTouchCancel(handler) {
    if (listeners.touchCancel === handler) {
      delete listeners.touchCancel;
    }
  },
  onHide(handler) {
    listeners.hide = handler;
  },
  offHide(handler) {
    if (listeners.hide === handler) {
      delete listeners.hide;
    }
  },
  onShow(handler) {
    listeners.show = handler;
  },
  offShow(handler) {
    if (listeners.show === handler) {
      delete listeners.show;
    }
  },
  __gameTouchStartHandler: null,
};

global.requestAnimationFrame = function requestAnimationFrame(callback) {
  frameCallback = callback;
  return frames + 1;
};

function drawOneFrame() {
  assert.strictEqual(typeof frameCallback, 'function', '应该已注册主循环');
  const callback = frameCallback;
  frameCallback = null;
  callback();
  frames += 1;
}

require(path.join(__dirname, '..', 'game.js'));

assert(canvas.width === 786, '画布宽度应按最多2倍dpr设置');
assert(canvas.height === 1704, '画布高度应按最多2倍dpr设置');
assert.strictEqual(typeof listeners.touchStart, 'function');
assert(global.__tanghuluAutomation__, '应暴露只读状态探针');

const automation = global.__tanghuluAutomation__;
drawOneFrame();
assert(ctx.font.includes("'Douyin Test Cute'"), '首屏文字应使用 tt.loadFont 返回的字体');
let state = automation.getState();
assert.strictEqual(state.screen, 'splash');
const enterButton = state.hits.find(hit => hit.action === 'enterGame');
assert(enterButton, '启动画面应有进入游戏按钮');
assert(state.hits.some(hit => hit.action === 'openPrivacy'), '启动画面应有隐私协议入口');
listeners.touchStart({
  changedTouches: [{
    clientX: enterButton.x + enterButton.w / 2,
    clientY: enterButton.y + enterButton.h / 2,
  }],
});
drawOneFrame();
state = automation.getState();
assert.strictEqual(state.screen, 'home');
assert(state.hits.some(hit => hit.action === 'startMode' && hit.payload === 'practice'));

const practiceButton = state.hits.find(hit => hit.action === 'startMode' && hit.payload === 'practice');
listeners.touchStart({
  changedTouches: [{
    clientX: practiceButton.x + practiceButton.w / 2,
    clientY: practiceButton.y + practiceButton.h / 2,
  }],
});
drawOneFrame();
state = automation.getState();
assert.strictEqual(state.screen, 'game');
assert.strictEqual(state.mode, 'practice');
assert.strictEqual(state.total, 67);
assert.strictEqual(state.active.skewer.length, 3);
assert.strictEqual(state.pending.skewer.length, 13);
assert(state.nextTap, '应给出下一件 solution 物品的可见坐标；若被遮挡则可能为空');

const before = state.moves;
lastTouch = state.nextTap;
const tapped = automation.tap(lastTouch.x, lastTouch.y);
assert.strictEqual(tapped.moves, before + 1);

// 用同一入口再点一次首页，确认触摸热区与真实事件链路一致。
const homeHit = tapped.hits.find(hit => hit.action === 'backHome');
listeners.touchStart({
  changedTouches: [{ clientX: homeHit.x + homeHit.w / 2, clientY: homeHit.y + homeHit.h / 2 }],
});
drawOneFrame();
state = automation.getState();
assert.deepStrictEqual(state.confirm, { type: 'backHome' });
drawOneFrame();
const confirmHit = state.hits.find(hit => hit.action === 'confirmAccept');
assert(confirmHit, '确认弹窗应提供确认返回按钮');
listeners.touchStart({
  changedTouches: [{ clientX: confirmHit.x + confirmHit.w / 2, clientY: confirmHit.y + confirmHit.h / 2 }],
});
drawOneFrame();
state = automation.getState();
assert.strictEqual(state.screen, 'home');

// [2026/12/24] 生命周期：切后台停帧并暂停，回前台恢复主循环。
assert.strictEqual(typeof listeners.hide, 'function', '应注册 onHide');
assert.strictEqual(typeof listeners.show, 'function', '应注册 onShow');
assert.strictEqual(typeof listeners.touchCancel, 'function', '应注册 onTouchCancel');
listeners.hide();
drawOneFrame();
assert.strictEqual(frameCallback, null, '切后台后不应继续注册下一帧');
assert.strictEqual(automation.getState().paused, true, '切后台应暂停控制器');
listeners.show();
assert.strictEqual(typeof frameCallback, 'function', '回前台应恢复主循环');
assert.strictEqual(automation.getState().paused, false, '回前台应恢复控制器');

console.log('抖音入口启动冒烟通过：tt 画布、安全区、触摸注册、启动画面进入游戏、首页开局、坐标点击、返回确认和后台恢复均正常。');
