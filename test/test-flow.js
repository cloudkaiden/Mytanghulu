'use strict';

const assert = require('assert');
const { createController } = require('../src/controller');
const { createRenderer } = require('../src/render');
const theme = require('../vendor/sort-core/theme');
const core = require('../vendor/sort-core');
const { CHANNEL } = require('../src/config');

let checks = 0;

function createFakeStorage() {
  const data = {};
  return {
    data,
    loadSave() {
      const value = data.tanghulu_sort_save_v1;
      return value ? JSON.parse(JSON.stringify(value)) : { practiceCompleted: false, best: {} };
    },
    saveProgress(modeKey, result) {
      const current = this.loadSave();
      if (modeKey === 'practice') {
        current.practiceCompleted = true;
      }
      const old = current.best[modeKey];
      if (!old || result.seconds < old.bestSeconds) {
        current.best[modeKey] = {
          bestSeconds: result.seconds,
          moves: result.moves,
          skewers: result.skewers,
          updatedAt: 1,
        };
      }
      data.tanghulu_sort_save_v1 = current;
      return current;
    },
  };
}

function createTestController(options) {
  const storage = createFakeStorage();
  let clock = 100000;
  const events = [];
  const controller = createController({
    now: () => clock,
    save: storage.loadSave(),
    loadSave: () => storage.loadSave(),
    saveProgress: (modeKey, result) => storage.saveProgress(modeKey, result),
    track: name => events.push(name),
    ...(options || {}),
  });

  return {
    controller,
    app: controller.app,
    storage,
    events,
    advance(ms) {
      clock += ms;
    },
  };
}

// 1. 启动画面（隐私协议/进入游戏）-> 首页锁定挑战；练习通关后解锁并保存用时和拿取次数。
{
  const t = createTestController();
  assert.strictEqual(t.app.screen, 'splash');
  assert.strictEqual(t.app.privacyOpen, false);
  t.controller.handleAction('openPrivacy');
  assert.strictEqual(t.app.privacyOpen, true);
  t.controller.handleAction('enterGame');
  assert.strictEqual(t.app.screen, 'splash', '隐私协议打开时不能进入游戏');
  t.controller.handleAction('closePrivacy');
  assert.strictEqual(t.app.privacyOpen, false);
  t.controller.handleAction('enterGame');
  assert.strictEqual(t.app.screen, 'home');
  assert.strictEqual(t.controller.startMode('challenge'), false);
  assert.strictEqual(t.app.screen, 'home');
  assert(/先完成练习/.test(t.app.toast.message));
  checks += 1;

  assert.strictEqual(t.controller.startMode('practice'), true);
  t.advance(12345);
  const game = t.app.game;
  game.solution.forEach(id => {
    const result = core.clickItem(game, id);
    assert.strictEqual(result.ok, true);
  });
  // 上面直接调用内核不会走控制器结算，所以用新对局走真实分发。
  t.controller.startMode('practice');
  const second = t.app.game;
  second.solution.forEach(id => t.controller.handleAction('item', id));
  assert.strictEqual(second.phase, 'won');
  assert.strictEqual(t.app.screen, 'game');
  assert.strictEqual(t.app.save.practiceCompleted, true);
  assert.strictEqual(t.storage.loadSave().practiceCompleted, true);
  assert(t.app.save.best.practice.bestSeconds > 0);
  assert.strictEqual(t.app.save.best.practice.skewers, theme.modes.practice.orderQueue.length);
  t.advance(5000);
  assert.strictEqual(t.controller.elapsedSeconds(), t.app.finishedSeconds);
  checks += 1;

  t.controller.backHome();
  assert.strictEqual(t.app.screen, 'home');
  assert.strictEqual(t.controller.startMode('challenge'), true);
  checks += 1;
}

// 2. 两种模式数量、布局和订单预览符合策划案。
['practice', 'challenge'].forEach(modeKey => {
  const game = core.createGame(theme, modeKey);
  const isPractice = modeKey === 'practice';
  const mode = theme.modes[modeKey];
  const expectedItems = mode.orderQueue.reduce((sum, recipe) => (
    sum + Object.values(recipe).reduce((orderSum, count) => orderSum + count, 0)
  ), 0);
  assert.strictEqual(game.items.length, expectedItems);
  assert.strictEqual(game.completedGroups, 0);
  assert.strictEqual(game.maxSlots, 7);
  assert.strictEqual(game.active[CHANNEL].length, mode.activeContainersPerChannel);
  assert.strictEqual(game.pending[CHANNEL].length, mode.orderQueue.length - mode.activeContainersPerChannel);
  assert.strictEqual(game.layout, 'pot');
  assert.strictEqual(game.picking, 'pot-physics');
  assert.strictEqual(game.maxShuffles, isPractice ? 3 : 4);
  assert(game.items.every(item => item.revealed === true && item.faceDown === false));
  assert(game.items.every(item => item.potBody && item.shape === 'circle'));
  checks += 1;
});

// 3-4. [2026/12/16] 问号暗牌已废止；所有水果始终显示真实类型。
{
  const game = core.createGame(theme, 'challenge');
  assert(game.items.every(item => item.revealed && !item.faceDown));
  assert.strictEqual(game.layoutOptions.faceDownRatio, 0);
  const expectedChallengeCount = theme.modes.challenge.orderQueue.reduce((sum, recipe) => (
    sum + Object.values(recipe).reduce((orderSum, count) => orderSum + count, 0)
  ), 0);
  assert.strictEqual(game.items.length, expectedChallengeCount);
  checks += 1;
}

// 5. 三件成串、当前队列前进、后续补上；托盘旧水果优先自动穿签。
{
  const game = core.createGame(theme, 'practice');
  const firstContainerId = game.active[CHANNEL][0];
  const first = game.containers[firstContainerId];
  const type = first.type;
  const sameType = game.items.filter(item => item.type === type).slice(0, 3).map(item => item.id);
  assert.strictEqual(sameType.length, 3);

  // 直接构造两张同类等待牌，验证第三件入盘后三件一起收走。
  const waiting = sameType.slice(0, 2);
  waiting.forEach(id => {
    game.items[id].status = 'slot';
    game.slots.push(id);
  });
  const thirdId = sameType[2];
  const beforeCompleted = game.completedContainers;
  const result = core.clickItem(game, thirdId);
  assert.strictEqual(result.ok, true);
  assert.strictEqual(result.completed, true);
  assert.strictEqual(game.completedContainers, beforeCompleted + 1);
  assert.strictEqual(game.containers[firstContainerId].filled, 3);
  assert.strictEqual(game.slots.length, 0);
  assert(!game.active[CHANNEL].includes(firstContainerId), '完成的竹签应离开当前队列');
  assert.strictEqual(game.active[CHANNEL].length, game.mode.activeContainersPerChannel);
  checks += 1;

  // 托盘里先放一张当前订单水果，再点一张不匹配水果，
  // 队列刷新时旧水果应优先被消耗。
  const g2 = core.createGame(theme, 'practice');
  const c1 = g2.containers[g2.active[CHANNEL][0]];
  const wanted = g2.items.find(item => item.type === c1.type && item.status === 'pile');
  wanted.status = 'slot';
  g2.slots.push(wanted.id);
  const activeTypes = g2.active[CHANNEL].map(id => g2.containers[id].type);
  const other = g2.items.find(item => item.status === 'pile' && !activeTypes.includes(item.type));
  assert(other, '应找到不属于当前订单的水果');
  const beforeCleared = g2.cleared;
  const r2 = core.clickItem(g2, other.id);
  assert.strictEqual(r2.ok, true);
  assert.strictEqual(g2.cleared, beforeCleared + 1);
  assert.strictEqual(g2.slots.includes(wanted.id), false);
  checks += 1;
}

// 6. [2026/12/24] 提示已去掉，改成“完成订单/撤销道具库存 + 拖动到订单卡/指定托盘水果上使用”。
{
  const t = createTestController();
  t.app.layout = { width: 393, height: 852, dpr: 1, safeTop: 53, safeBottom: 8 };
  const fakeCtx = new Proxy({}, {
    get(target, key) {
      if (key === 'createLinearGradient' || key === 'createRadialGradient') {
        return () => ({ addColorStop() {} });
      }
      if (key === 'measureText') {
        return () => ({ width: 24 });
      }
      if (!(key in target)) target[key] = function noop() {};
      return target[key];
    },
    set(target, key, value) {
      target[key] = value;
      return true;
    },
  });
  const render = createRenderer(fakeCtx);
  t.controller.startMode('practice');
  const game = t.app.game;
  assert.strictEqual(t.app.adPlaying, false, '初始不应处于广告播放状态');
  assert.strictEqual(t.app.toolStock.completeOrder, 1, '开局道具栏应有 1 个免费完成订单');
  assert.strictEqual(t.app.toolStock.undo, 2, '开局道具栏应有 2 个免费撤销');
  t.controller.handleAction('hint');
  assert.strictEqual(game.hintsUsed, 0, '提示道具应已移除');

  // 按在完成订单道具上：进入拖动状态；拖到指定订单卡松手才消耗并完成那一张。
  render(t.app);
  const completeHit = t.app.ui.hits.find(entry => entry.action === 'completeOrder');
  assert(completeHit, '游戏界面应有完成订单按钮');
  const beforeCompleted = game.completedContainers;
  const beforeCleared = game.cleared;
  t.controller.touchStart(completeHit.x + completeHit.w / 2, completeHit.y + completeHit.h / 2, 101000);
  assert(t.app.toolDrag && t.app.toolDrag.kind === 'completeOrder', '按住库存道具应进入拖动状态');
  assert.strictEqual(game.completesUsed, 0, '仅按住还不能消耗道具');
  const targetId = game.active[CHANNEL][1] || game.active[CHANNEL][0];
  const card = t.app.orderCards[targetId];
  assert(card, '应有目标订单卡位置');
  const cardCx = card.x + card.w / 2;
  const cardCy = card.y + card.h / 2;
  t.controller.touchMove(cardCx, cardCy);
  assert(t.app.toolDrag.target && t.app.toolDrag.target.id === targetId, '拖到订单卡应高亮这张订单');
  render(t.app); // 拖动过程中要能正常画出顶部提示、目标高亮和手指浮标
  t.controller.touchEnd(cardCx, cardCy, 101100);
  assert.strictEqual(t.app.toolDrag, null);
  assert.strictEqual(game.completesUsed, 1, '拖放成功后应记 1 次完成订单');
  assert.strictEqual(game.completedContainers, beforeCompleted + 1, '应完成指定的那一张订单');
  assert(game.cleared > beforeCleared, '完成订单应消耗对应数量的水果');
  assert.strictEqual(t.app.toolStock.completeOrder, 0, '使用后道具栏数量应减 1');
  assert.strictEqual(game.active[CHANNEL].length, game.mode.activeContainersPerChannel, '完成一张应马上补一张');

  // 撤销道具：拖到托盘里指定的那颗水果上，才撤销那一颗并放回锅里。
  const stray = game.items.find(item => item.status === 'pile');
  stray.status = 'slot';
  game.slots.push(stray.id);
  game.moves = 1;
  render(t.app);
  const undoHit = t.app.ui.hits.find(entry => entry.action === 'undo');
  assert(undoHit, '游戏界面应有撤销按钮');
  const slotRect = t.app.slotRects[0];
  assert(slotRect && slotRect.left !== undefined, '托盘格子应提供可拖放区域');
  t.controller.touchStart(undoHit.x + undoHit.w / 2, undoHit.y + undoHit.h / 2, 101200);
  assert(t.app.toolDrag && t.app.toolDrag.kind === 'undo', '按住撤销应进入拖动状态');
  const slotCx = slotRect.x;
  const slotCy = slotRect.y;
  t.controller.touchMove(slotCx, slotCy);
  assert(t.app.toolDrag.target && t.app.toolDrag.target.itemId === stray.id, '拖到托盘水果上应高亮那一颗');
  render(t.app); // 撤销道具拖动时同样要能正常画提示和高亮
  t.controller.touchEnd(slotCx, slotCy, 101300);
  assert.strictEqual(game.slots.includes(stray.id), false);
  assert.strictEqual(stray.status, 'pile');
  assert.strictEqual(game.moves, 0);
  assert.strictEqual(game.undosUsed, 1);
  assert.strictEqual(t.app.toolStock.undo, 1, '使用后撤销道具栏数量应减 1');
  assert.strictEqual(core.useUndo(game), false, '托盘为空时撤销不生效');

  // 连续强行完成所有订单：最终应正常通关，且 322 件水果全部被订单消耗，不能凭空多/少水果。
  const fresh = core.createGame(theme, 'practice');
  let guard = 0;
  while (fresh.phase === 'playing' && guard < 100) {
    const forced = core.completeOrder(fresh);
    assert.strictEqual(forced.ok, true, '还有订单时应能继续强行完成');
    guard += 1;
  }
  assert.strictEqual(fresh.phase, 'won', '强行完成所有订单后应通关');
  assert.strictEqual(fresh.cleared, fresh.items.length, '强行完成不应多出或漏掉水果');
  assert(fresh.items.every(item => item.status === 'done'), '所有水果都应被订单消耗');
  checks += 1;
}

// 7. 颠锅给物理冲量，推进后位置改变且仍可完成规则通关；次数会耗尽。
{
  const t = createTestController();
  t.app.save.practiceCompleted = true;
  t.controller.startMode('challenge');
  const game = t.app.game;
  const firstBody = game.items[game.solution[0]].potBody;
  const beforeX = firstBody.x;
  const beforeVZ = firstBody.vz;
  t.controller.handleAction('shake');
  assert.strictEqual(game.shufflesUsed, 1);
  assert(firstBody.vz < beforeVZ, '颠锅冲量应作用于俯视 Z 轴');
  for (let i = 0; i < 20; i += 1) t.controller.updateFrame(100000 + i * 16);
  assert.notStrictEqual(game.items[game.solution[0]].x, beforeX);
  assert.strictEqual(game.maxShuffles - game.shufflesUsed, 3);
  for (let i = 1; i < game.maxShuffles; i += 1) t.controller.handleAction('shake');
  assert.strictEqual(game.shufflesUsed, game.maxShuffles);
  t.controller.handleAction('shake');
  assert.strictEqual(game.shufflesUsed, game.maxShuffles, '免费次数用完后没有广告服务应保持原次数');
  assert(/广告暂时不可用/.test(t.app.toast.message), '缺少广告服务时应提示广告不可用');

  for (const id of game.solution) {
    if (game.items[id].status === 'pile') t.controller.handleAction('item', id);
  }
  assert.strictEqual(game.phase, 'won');
  checks += 1;
}

// 8. 七格失败 -> 预设 1 次免费复活 -> 最前3件回到物理锅中；免费次数用完后需要广告。
['practice', 'challenge'].forEach(modeKey => {
  const t = createTestController();
  t.app.save.practiceCompleted = true;
  t.controller.startMode(modeKey);
  const game = t.app.game;
  // 用最小状态夹具稳定验证失败/复活状态机，不依赖新增物品后的固定种子序列。
  for (let i = 0; i < 7; i += 1) {
    const id = game.items.find(item => item.status === 'pile').id;
    const item = game.items[id];
    item.status = 'slot';
    game.slots.push(id);
  }
  game.phase = 'lost';
  const returning = game.slots.slice(0, 3);
  t.controller.handleAction('revive');
  assert.strictEqual(game.phase, 'playing');
  assert.strictEqual(game.revivesUsed, 1);
  assert.strictEqual(game.slots.length, 4);
  assert.strictEqual(game.history.length, 0);
  returning.forEach(id => {
    assert.strictEqual(game.items[id].status, 'pile');
    assert(game.items[id].potBody, '复活物品必须有物理刚体');
  });

  // 免费复活已用完且没有广告服务：保持失败，并给出广告不可用提示。
  while (game.slots.length < 7) {
    const id = game.items.find(item => item.status === 'pile').id;
    game.items[id].status = 'slot';
    game.slots.push(id);
  }
  game.phase = 'lost';
  t.controller.handleAction('revive');
  assert.strictEqual(game.phase, 'lost');
  assert.strictEqual(game.revivesUsed, 1);
  assert(/广告暂时不可用/.test(t.app.toast.message));
  checks += 1;
});

// 9. [2026/12/16] 进行中重开/返回先确认；弹窗屏蔽底层操作，取消后保留原局。
{
  const t = createTestController();
  t.controller.startMode('practice');
  const game = t.app.game;
  t.controller.handleAction('item', game.solution[0]);
  const movesBefore = game.moves;

  t.controller.handleAction('restart');
  assert.deepStrictEqual(t.app.confirm, { type: 'restart' });
  t.controller.handleAction('item', game.solution[1]);
  t.controller.handleAction('shake');
  assert.strictEqual(game.moves, movesBefore, '确认期间不能继续拿牌');
  assert.strictEqual(game.shufflesUsed, 0, '确认期间不能使用颠锅');
  t.controller.handleAction('confirmCancel');
  assert.strictEqual(t.app.confirm, null);
  assert.strictEqual(t.app.game, game);

  t.controller.handleAction('backHome');
  assert.deepStrictEqual(t.app.confirm, { type: 'backHome' });
  t.controller.handleAction('confirmAccept');
  assert.strictEqual(t.app.screen, 'home');
  assert.strictEqual(t.app.game, null);

  t.controller.startMode('practice');
  const zeroMoveGame = t.app.game;
  t.controller.handleAction('restart');
  assert.strictEqual(t.app.confirm, null, '零步对局重开不增加确认');
  assert.notStrictEqual(t.app.game, zeroMoveGame);
  checks += 1;
}

// 10. [2026/12/16] 开局和结算跳转后的同点补发都不能穿透到新牌局。
// [2026/12/16] 抖音模拟器实测“进入挑战/再玩一次”后约 347–366ms
// 仍会收到同坐标事件，旧的 300ms 保护窗外会误拿一颗水果，这里固定覆盖 360ms。
{
  const t = createTestController();
  t.app.layout = { width: 393, height: 852, dpr: 1, safeTop: 53, safeBottom: 8 };
  const render = createRenderer(new Proxy({}, {
    get(target, key) {
      if (!(key in target)) target[key] = function noop() {};
      return target[key];
    },
    set(target, key, value) {
      target[key] = value;
      return true;
    },
  }));
  render(t.app);
  const enter = t.app.ui.hits.find(entry => entry.action === 'enterGame');
  assert(enter, '启动画面应有进入游戏按钮');
  t.controller.tap(enter.x + enter.w / 2, enter.y + enter.h / 2, 900);
  assert.strictEqual(t.app.screen, 'home');
  render(t.app);
  const start = t.app.ui.hits.find(entry => entry.action === 'startMode' && entry.payload === 'practice');
  const x = start.x + start.w / 2;
  const y = start.y + start.h / 2;
  t.controller.tap(x, y, 1000);
  const game = t.app.game;
  assert(game, '首次点击应开始练习');
  assert.strictEqual(t.app.pressedButton.action, 'startMode', '主按钮点击后应留下短暂按压状态');
  t.controller.updateFrame(1160);
  assert.strictEqual(t.app.pressedButton, null, '按压反馈到期后应自动清除');
  t.controller.tap(x, y, 1065);
  assert.strictEqual(game.moves, 0, '65ms 后的同点补发不能拿取新局物品');
  t.controller.tap(x, y, 1360);
  const lateRecord = t.app.touchLog[t.app.touchLog.length - 1];
  assert.strictEqual(lateRecord.ignored, 'duplicate', '360ms 后的同点补发也应识别为重复事件');
  assert.strictEqual(game.moves, 0, '360ms 后的同点补发不能拿取新局物品');
  assert.strictEqual(t.app.screen, 'game');
  checks += 1;
}

console.log(`糖葫芦流程测试通过：${checks} 组检查（启动画面与隐私协议、解锁、队列、无暗牌、完成订单、托盘撤销、颠锅、预设复活、存档、确认与防穿透）。`);
