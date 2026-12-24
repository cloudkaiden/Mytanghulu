'use strict';

const assert = require('assert');
const { createRenderer, computeGameLayout } = require('../src/render');
const { createController } = require('../src/controller');
const theme = require('../vendor/sort-core/theme');
const core = require('../vendor/sort-core');

function makeContext() {
  const noop = function noop() {};
  return {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    font: '',
    textAlign: 'left',
    textBaseline: 'middle',
    save: noop,
    restore: noop,
    setTransform: noop,
    translate: noop,
    rotate: noop,
    beginPath: noop,
    closePath: noop,
    moveTo: noop,
    lineTo: noop,
    quadraticCurveTo: noop,
    bezierCurveTo: noop,
    fill: noop,
    stroke: noop,
    clearRect: noop,
    fillRect: noop,
    strokeRect: noop,
    fillText: noop,
    clip: noop,
    ellipse: noop,
    arc: noop,
    createLinearGradient: () => ({ addColorStop: noop }),
    createRadialGradient: () => ({ addColorStop: noop }),
  };
}

const sizes = [
  { width: 320, height: 568, safeTop: 20, safeBottom: 8 },
  { width: 375, height: 667, safeTop: 20, safeBottom: 8 },
  { width: 393, height: 852, safeTop: 53, safeBottom: 8 },
  { width: 430, height: 932, safeTop: 53, safeBottom: 20 },
];

function assertRectInside(hit, layout, label) {
  assert(Number.isFinite(hit.x) && Number.isFinite(hit.y), `${label}热区坐标必须是数字`);
  assert(hit.w > 0 && hit.h > 0, `${label}热区宽高必须为正`);
  assert(hit.x >= -0.5 && hit.y >= -0.5, `${label}热区起点不能为负：${JSON.stringify(hit)}`);
  assert(hit.x + hit.w <= layout.width + 0.5, `${label}热区超出右边：${JSON.stringify(hit)}`);
  assert(hit.y + hit.h <= layout.height + 0.5, `${label}热区超出底部：${JSON.stringify(hit)}`);

  if (hit.action !== 'item') {
    assert(hit.h >= 40, `${label}主要按钮高度应至少40：${JSON.stringify(hit)}`);
  }
}

function assertNoOverlap(a, b, label) {
  const overlapW = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const overlapH = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  if (overlapW > 1 && overlapH > 1) {
    assert(false, `${label}区域重叠：${JSON.stringify(a)} / ${JSON.stringify(b)}`);
  }
}

let renderCount = 0;
let coordinateClickCount = 0;

sizes.forEach(size => {
  const ctx = makeContext();
  const render = createRenderer(ctx);
  const layout = { ...size, dpr: 2 };
  const controller = createController({
    now: () => 100000,
    save: { practiceCompleted: true, best: {} },
    loadSave: () => ({ practiceCompleted: true, best: {} }),
    saveProgress: (mode, result) => ({
      practiceCompleted: true,
      best: { [mode]: { bestSeconds: result.seconds } },
    }),
    track: () => {},
  });
  const app = controller.app;
  app.layout = layout;
  app.now = () => 100000;

  render(app);
  // 启动画面：进入游戏按钮、隐私协议入口都在屏幕内，按钮高度不小于 40。
  assert(app.ui.hits.some(hit => hit.action === 'enterGame'), `${size.width}启动画面应有进入游戏按钮`);
  assert(app.ui.hits.some(hit => hit.action === 'openPrivacy'), `${size.width}启动画面应有隐私协议入口`);
  app.ui.hits.forEach(hit => assertRectInside(hit, layout, `${size.width}启动画面`));
  renderCount += 1;

  controller.handleAction('openPrivacy');
  render(app);
  assert(app.ui.hits.some(hit => hit.action === 'closePrivacy'), `${size.width}隐私协议应有我知道了按钮`);
  assert.strictEqual(app.ui.hits.length, 1, `${size.width}隐私协议弹窗只保留关闭按钮`);
  app.ui.hits.forEach(hit => assertRectInside(hit, layout, `${size.width}隐私协议`));
  renderCount += 1;
  controller.handleAction('closePrivacy');
  controller.handleAction('enterGame');
  render(app);
  assert(app.ui.hits.some(hit => hit.action === 'startMode' && hit.payload === 'practice'));
  assert(app.ui.hits.some(hit => hit.action === 'startMode' && hit.payload === 'challenge'));
  assert(app.ui.hits.some(hit => hit.action === 'openSettings'), '首页应有设置入口');
  assert(app.ui.hits.some(hit => hit.action === 'share'), '首页应有分享入口');
  app.ui.hits.forEach(hit => assertRectInside(hit, layout, `${size.width}首页`));
  renderCount += 1;

  // [2026/12/24] 配置 Banner 广告位后首页底部要留出广告条，卡片按钮不能越界。
  app.adBannerActive = true;
  render(app);
  app.ui.hits.forEach(hit => assertRectInside(hit, layout, `${size.width}首页-Banner`));
  renderCount += 1;
  app.adBannerActive = false;

  controller.handleAction('openSettings');
  render(app);
  assert(app.ui.hits.some(hit => hit.action === 'toggleSound'));
  assert(app.ui.hits.some(hit => hit.action === 'openPrivacy'));
  assert(app.ui.hits.some(hit => hit.action === 'clearSave'));
  assert(app.ui.hits.some(hit => hit.action === 'closeSettings'));
  app.ui.hits.forEach(hit => assertRectInside(hit, layout, `${size.width}设置弹窗`));
  renderCount += 1;
  controller.handleAction('closeSettings');

  ['practice', 'challenge'].forEach(modeKey => {
    assert(controller.startMode(modeKey));
    render(app);
    const geometry = computeGameLayout(app);
    assert(geometry.board.h >= 70, `${modeKey}果堆高度不能被吃光：${geometry.board.h}`);
    assertNoOverlap(geometry.order, geometry.board, `${size.width}/${modeKey}订单与果堆`);
    assertNoOverlap(geometry.board, geometry.slots, `${size.width}/${modeKey}果堆与托盘`);
    assertNoOverlap(geometry.slots, geometry.tools, `${size.width}/${modeKey}托盘与工具`);

    app.ui.hits.forEach(hit => assertRectInside(hit, layout, `${size.width}/${modeKey}`));
    assert(app.ui.hits.filter(hit => hit.action === 'item').length > 0);
    ['completeOrder', 'undo', 'restart'].forEach(action => {
      assert(app.ui.hits.some(hit => hit.action === action), `${modeKey}应有${action}按钮`);
    });
    assert(!app.ui.hits.some(hit => hit.action === 'hint'), '提示道具应已移除');
    if (modeKey === 'challenge') {
      assert(app.ui.hits.some(hit => hit.action === 'shake'));
    }
    renderCount += 1;

    // 用真实绘制热区的中心点走控制器坐标命中，而不是直接调 clickItem。
    const game = app.game;
    const nextId = game.solution.find(id => game.items[id].status === 'pile');
    let nextHit = app.ui.hits
      .slice()
      .reverse()
      .find(hit => hit.action === 'item' && hit.payload === nextId && hit.visiblePoint);
    if (game.picking === 'pot-physics' && !nextHit) {
      // 物理锅的 solution 下一件可能正被其他水果挡住；改点任意实际可见水果。
      nextHit = app.ui.hits.slice().reverse().find(hit => hit.action === 'item' && hit.visiblePoint);
    }
    assert(nextHit, '应找到可点击物品的真实可见点');
    // [2026/12/16] 包围盒中心可能被上层覆盖，真实点击必须使用可见点。
    assert(nextHit.visiblePoint, `物品${nextId}应有真实可见点`);
    const tapX = nextHit.visiblePoint.x;
    const tapY = nextHit.visiblePoint.y;
    const beforeMoves = game.moves;
    const hit = controller.tap(tapX, tapY, 100001);
    assert(hit && hit.action === 'item');
    assert.strictEqual(game.moves, beforeMoves + 1);
    coordinateClickCount += 1;

    // 重复同点事件应被过滤，模拟 IDE 偶发双发。
    controller.tap(tapX, tapY, 100002);
    assert.strictEqual(game.moves, beforeMoves + 1);
    coordinateClickCount += 1;

    game.phase = 'lost';
    render(app);
    app.ui.hits.forEach(hit => assertRectInside(hit, layout, `${size.width}/${modeKey}失败弹窗`));
    // 无广告版本：首次失败显示预设复活按钮（每局 1 次），用完后只剩重开与返回首页。
    assert(app.ui.hits.some(hit => hit.action === 'revive'));
    assert(!app.ui.hits.some(hit => hit.action === 'item'), '失败后不能继续点果堆');
    renderCount += 1;

    game.revivesUsed = 1;
    render(app);
    app.ui.hits.forEach(hit => assertRectInside(hit, layout, `${size.width}/${modeKey}失败弹窗-看广告复活`));
    assert(app.ui.hits.some(hit => hit.action === 'revive'), '免费复活用完后仍应有看广告复活按钮');
    assert(app.ui.hits.some(hit => hit.action === 'restart'));
    assert(app.ui.hits.some(hit => hit.action === 'backHome'));
    renderCount += 1;

    app.adRewards.revives = 2;
    render(app);
    app.ui.hits.forEach(hit => assertRectInside(hit, layout, `${size.width}/${modeKey}失败弹窗-复活已用完`));
    assert(!app.ui.hits.some(hit => hit.action === 'revive'), '广告复活次数也用完后不应再出现复活按钮');
    renderCount += 1;
    app.adRewards.revives = 0;
    game.revivesUsed = 0;

    game.phase = 'won';
    render(app);
    app.ui.hits.forEach(hit => assertRectInside(hit, layout, `${size.width}/${modeKey}结算弹窗`));
    assert(app.ui.hits.some(hit => hit.action === 'restart'));
    assert(app.ui.hits.some(hit => hit.action === 'backHome'));
    renderCount += 1;

    // [2026/12/16] 放弃确认层在四档屏幕上都不能越界，且只保留两个决策按钮。
    game.phase = 'playing';
    game.moves = 1;
    controller.handleAction('backHome');
    render(app);
    assert(app.ui.hits.length === 2, '确认层只能有确认和取消两个热区');
    app.ui.hits.forEach(hit => assertRectInside(hit, layout, `${size.width}/${modeKey}返回确认`));
    renderCount += 1;
    controller.handleAction('confirmCancel');
  });
});

// 圆锅复杂度来自水果物理堆积与遮挡，不再检查 cluster/暗牌/备用区。
{
  const game = core.createGame(theme, 'challenge');
  const expectedChallengeCount = theme.modes.challenge.orderQueue.reduce((sum, recipe) => (
    sum + Object.values(recipe).reduce((orderSum, count) => orderSum + count, 0)
  ), 0);
  assert.strictEqual(game.items.length, expectedChallengeCount);
  assert(game.items.every(item => item.shape === 'circle' && item.potBody));
  assert(game.items.some(item => Math.abs(item.rotation || 0) > 0.01));
  const visible = game.items.filter(item => core.findVisiblePoint(game, item, { rows: 7, cols: 9 }));
  assert(visible.length > 0, '锅中至少应有可点水果');
  let overlappingPairs = 0;
  for (let i = 0; i < game.items.length; i += 1) {
    for (let j = i + 1; j < game.items.length; j += 1) {
      const a = game.items[i].potBody;
      const b = game.items[j].potBody;
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      if (dx * dx + dy * dy < ((a.visualRadius + b.visualRadius) ** 2)) overlappingPairs += 1;
    }
  }
  assert(overlappingPairs > 0, '水果图案之间应形成自然局部遮挡');
  assert(game.items.every(item => item.revealed !== false));
}

console.log(`糖葫芦布局测试通过：${sizes.length} 种屏幕，${renderCount} 次绘制检查，${coordinateClickCount} 次坐标/去重点击。`);
