'use strict';

const assert = require('assert');
const core = require('../vendor/sort-core');
const theme = require('../vendor/sort-core/theme');
const recipes = require('../vendor/sort-core/core/recipes');
const { CHANNEL } = require('../src/config');

let checks = 0;

function blankGame() {
  return {
    phase: 'playing',
    picking: 'visible-region',
    items: [],
    invalidClicks: 0,
    slots: [],
    maxSlots: 7,
    active: { [CHANNEL]: ['c0'] },
    pending: { [CHANNEL]: [] },
    containers: {
      c0: { id: 'c0', type: 'hawthorn', filled: 0, capacity: 3, status: 'active' },
    },
    moves: 0,
    cleared: 0,
    combos: 0,
    history: [],
    hintId: null,
    hintPoint: null,
    hintsUsed: 0,
    undoUsed: 0,
    shufflesUsed: 0,
    revivesUsed: 0,
    deadlockRecoveries: 0,
    completedGroups: 0,
    completedContainers: 0,
    cleared: 0,
    reserveCount: 0,
    mode: { maxShuffles: 0 },
    lastAction: null,
    solution: [],
  };
}

function addCard(game, id, x, y, z, rotation) {
  game.items[id] = {
    id,
    type: id === 1 ? 'hawthorn' : 'strawberry',
    x,
    y,
    w: 0.2,
    h: 0.12,
    rotation: rotation || 0,
    z,
    zone: 'main',
    cluster: 0,
    status: 'pile',
    revealed: true,
  };
}

// [2026/12/16] 窄边可见即可拿，但被覆盖的点绝不能选到下面的牌。
{
  const game = blankGame();
  addCard(game, 0, 0.2, 0.3, 1);
  addCard(game, 1, 0.26, 0.3, 2);

  // 0 号牌左侧约 0.06 归一化宽度未被覆盖，模拟小屏上的窄边。
  const edge = { x: 0.225, y: 0.36 };
  const hit = core.hitTest(game, edge.x, edge.y, { visibleOnly: true });
  assert.strictEqual(hit.id, 0, '窄边应命中下面的 0 号牌');
  const result = core.clickItem(game, 0, edge);
  assert.strictEqual(result.ok, true, '下面牌的可见窄边应可拾取');
  assert.strictEqual(game.slots.length, 1);
  assert.strictEqual(game.items[0].status, 'slot');
  checks += 1;
}

// 重叠区必须选最上层；点击上面牌不能意外拿下面的牌。
{
  const game = blankGame();
  addCard(game, 0, 0.2, 0.3, 1);
  addCard(game, 1, 0.26, 0.3, 2);
  const overlap = { x: 0.31, y: 0.36 };
  const hit = core.hitTest(game, overlap.x, overlap.y, { visibleOnly: true });
  assert.strictEqual(hit.id, 1);
  const wrong = core.clickItem(game, 0, overlap);
  assert.strictEqual(wrong.ok, false);
  assert.strictEqual(wrong.reason, 'blocked');
  assert.strictEqual(game.slots.length, 0, '拿错尝试不能占用容错格');
  const right = core.clickItem(game, 1, overlap);
  assert.strictEqual(right.ok, true);
  checks += 1;
}

// 上面牌左上角的圆角透明点不应挡住位置略错开、在该处仍有实体的下面牌。
{
  const game = blankGame();
  addCard(game, 0, 0.19, 0.29, 1);
  addCard(game, 1, 0.2, 0.3, 2);
  const transparentCorner = { x: 0.201, y: 0.301 };
  assert.strictEqual(core.itemContainsPoint(game.items[1], transparentCorner.x, transparentCorner.y), false);
  assert.strictEqual(core.itemContainsPoint(game.items[0], transparentCorner.x, transparentCorner.y), true);
  const hit = core.hitTest(game, transparentCorner.x, transparentCorner.y, { visibleOnly: true });
  assert(hit && hit.id === 0, '上面牌的圆角透明区域不应挡住下面的牌');
  checks += 1;
}

// 空白处不选最近物品，也不产生拿取。
{
  const game = blankGame();
  addCard(game, 0, 0.2, 0.3, 1);
  const empty = { x: 0.8, y: 0.8 };
  assert.strictEqual(core.hitTest(game, empty.x, empty.y, { visibleOnly: true }), null);
  assert.strictEqual(game.slots.length, 0);
  checks += 1;
}

// 旋转后，视觉上的右侧窄边仍映射回同一张牌的局部坐标。
{
  const game = blankGame();
  addCard(game, 0, 0.35, 0.35, 1, Math.PI / 2);
  const point = core.findVisiblePoint(game, game.items[0]);
  assert(point, '旋转牌应存在可见点');
  const hit = core.hitTest(game, point.x, point.y, { visibleOnly: true });
  assert.strictEqual(hit.id, 0);
  const result = core.clickItem(game, 0, point);
  assert.strictEqual(result.ok, true);
  checks += 1;
}

// 真实挑战局：提示坐标必须能通过同一几何函数点中提示物品。
for (const mode of ['practice', 'challenge']) {
  for (const seed of [20261216, 7919, 20261221]) {
    const game = core.createGame(theme, mode, seed);
    const id = core.useHint(game);
    if (id === null) continue;
    assert(game.hintPoint, `${mode}/${seed} 应返回可见提示点`);
    const hit = core.hitTest(game, game.hintPoint.x, game.hintPoint.y, { visibleOnly: true });
    assert(hit && hit.id === id, `${mode}/${seed} 提示点必须命中提示物品`);
    const result = core.clickItem(game, id, game.hintPoint);
    assert.strictEqual(result.ok, true, `${mode}/${seed} 提示点应可实际拾取`);
  }
  checks += 1;
}

// [2026/12/24] 玩家看见的水果必须能点：露出任意可见点的水果都要能通过同一坐标拾取。
{
  const game = core.createGame(theme, 'challenge', 20261216);
  const visibleItems = game.items.filter(item => item.status === 'pile' && core.findVisiblePoint(game, item));
  assert(visibleItems.length > 0, '锅里应该有能看见、能点的水果');
  for (const item of visibleItems.slice(0, 8)) {
    const point = core.findVisiblePoint(game, item);
    const hit = core.hitTest(game, point.x, point.y, { visibleOnly: true });
    assert(hit && hit.id === item.id, `可见水果${item.id}的露出点必须能点中自己`);
  }
  checks += 1;
}

// [2026/12/16] 不能只用无坐标 clickItem 按 solution 通关。
// 每个 solution 目标都必须找到当前真实可见点，并通过该坐标完成整局。
// [2026/12/24] 正式关按新难度曲线设计：允许使用复活和颠锅兜底，验证“带道具一定能通关”。
for (const mode of ['practice', 'challenge']) {
  for (const seed of [7919, 20261216, 20261221]) {
    const game = core.createGame(theme, mode, seed);
    if (game.picking === 'pot-physics') {
      // 俯视 Z 层会改变可点顺序；每一步从当前真实可见水果中选择，而不是套用静态 solution。
      const allowTools = mode === 'challenge';
      const tools = { revives: 0, shakes: 0 };
      let steps = 0;
      while (game.phase !== 'won' && steps < game.items.length * 4) {
        if (game.phase === 'lost') {
          if (!allowTools) break;
          assert(tools.revives < 3, `${mode}/${seed} 3次复活后仍失败`);
          assert.strictEqual(core.revive(game, 3), true);
          tools.revives += 1;
          continue;
        }
        const activeTypes = new Set();
        const nextTypes = new Set();
        const gapByType = new Map();
        game.active[CHANNEL].forEach(id => {
          const container = game.containers[id];
          (container.recipe || [{ type: container.type, count: container.capacity }]).forEach(entry => {
            const delivered = container.delivered && container.delivered[entry.type]
              ? container.delivered[entry.type]
              : 0;
            if (delivered < entry.count) activeTypes.add(entry.type);
          });
          // 从下往上串：只有最下面那颗该串的水果现在能直接穿上去。
          const next = recipes.nextRequiredSlot(container, theme.itemTypes);
          if (next) nextTypes.add(next.type);
          // 记录每种水果离下一颗还有几步，用来在找不到下一颗时挑最有用的。
          const slots = recipes.buildSkewerSlots(container, theme.itemTypes)
            .filter(slot => !slot.filled)
            .sort((a, b) => b.unitIndex - a.unitIndex);
          slots.forEach((slot, gap) => {
            if (!gapByType.has(slot.type) || gap < gapByType.get(slot.type)) {
              gapByType.set(slot.type, gap);
            }
          });
        });
        const waitingCounts = {};
        game.slots.forEach(id => {
          const type = game.items[id].type;
          waitingCounts[type] = (waitingCounts[type] || 0) + 1;
        });
        const candidates = [];
        for (const item of game.items) {
          if (item.status !== 'pile') continue;
          const point = core.findVisiblePoint(game, item, { rows: 9, cols: 9 });
          if (!point) continue;
          let score = 100;
          if (nextTypes.has(item.type) && !waitingCounts[item.type]) score = 0;
          else if (gapByType.has(item.type)) {
            score = 20 + gapByType.get(item.type) * 8 + (waitingCounts[item.type] || 0) * 3;
          } else {
            score = 200 + (waitingCounts[item.type] || 0) * 10;
          }
          candidates.push({ item, point, score });
        }
        candidates.sort((a, b) => a.score - b.score || a.item.id - b.item.id);
        // 正式关找不到下一颗时先颠锅翻一翻，再考虑拿别的过渡。
        const hasNext = candidates.some(entry => entry.score === 0);
        if (allowTools && !hasNext && tools.shakes < game.maxShuffles) {
          assert.strictEqual(core.shakeBoard(game, 1000 + tools.shakes * 77 + steps).ok, true);
          tools.shakes += 1;
          for (let frame = 0; frame < 24; frame += 1) core.update(game, 1 / 60);
          continue;
        }
        assert(candidates.length > 0, `${mode}/${seed} 应至少存在一个真实可见水果`);
        const chosen = candidates[0];
        const result = core.clickItem(game, chosen.item.id, chosen.point);
        assert.strictEqual(result.ok, true, `${mode}/${seed} 物品${chosen.item.id}坐标拾取失败：${result.reason}`);
        steps += 1;
      }
      assert.strictEqual(game.phase, 'won', `${mode}/${seed} 应能通关，当前${game.phase}，托盘=${game.slots.map(id => game.items[id].type).join(',')}`);
    } else {
      for (const id of game.solution) {
        if (game.phase !== 'playing') break;
        const item = game.items[id];
        if (item.status !== 'pile') continue;
        const point = core.findVisiblePoint(game, item);
        assert(point, `${mode}/${seed} 通关路径物品${id}应存在可见点`);
        const result = core.clickItem(game, id, point);
        assert.strictEqual(result.ok, true, `${mode}/${seed} 物品${id}坐标拾取失败：${result.reason}`);
      }
    }
    assert.strictEqual(game.phase, 'won', `${mode}/${seed} 应能通过真实可见点通关，当前${game.phase}`);
    const modeConfig = theme.modes[mode];
    const expectedGroups = modeConfig.orderQueue
      ? modeConfig.orderQueue.length
      : Object.values(modeConfig.groupsByType).reduce((total, count) => total + count, 0);
    assert.strictEqual(game.completedGroups, expectedGroups);
    assert.strictEqual(game.cleared, game.items.length);
    assert.strictEqual(game.slots.length, 0);
    checks += 1;
  }
}

// [2026/12/16] 订单队列异常只能修复数据，不能把已完成订单重新塞回队列。
{
  const game = core.createGame(theme, 'practice', 7919);
  const originalOrder = game.pending[CHANNEL].slice();
  game.active[CHANNEL] = [];
  game.pending[CHANNEL] = [];
  const result = core.repairOrderQueues(game);
  assert.strictEqual(result.repaired, true);
  assert(game.active[CHANNEL].length > 0, '活动订单为空时必须补回');
  assert(game.pending[CHANNEL].length > 0, '后续订单也应恢复');
  const allIds = game.active[CHANNEL].concat(game.pending[CHANNEL]);
  assert.strictEqual(new Set(allIds).size, allIds.length, '恢复后不得重复引用');
  originalOrder.forEach(id => {
    const container = game.containers[id];
    if (container.filled < container.capacity) assert(allIds.includes(id));
  });
  checks += 1;
}

{
  const game = core.createGame(theme, 'practice', 7919);
  const duplicate = game.pending[CHANNEL][0];
  game.pending[CHANNEL].push(duplicate);
  const result = core.repairOrderQueues(game);
  assert.strictEqual(result.repaired, true);
  const allIds = game.active[CHANNEL].concat(game.pending[CHANNEL]);
  assert.strictEqual(new Set(allIds).size, allIds.length);
  checks += 1;
}

// 仍有场上牌却全部不可见属于系统软锁：应急展开后必须出现真实可拿点。
{
  const game = blankGame();
  addCard(game, 0, 0.4, 0.3, 1);
  addCard(game, 1, 0.4, 0.3, 2);
  // 让两张牌完全重合；高牌遮住低牌，但高牌本身仍可见，因此先移除高牌可见性，
  // 构造“引用仍在、几何上却无法拾取”的异常状态。
  game.items[1].revealed = false;
  game.items[1].faceDown = true;
  const before = core.diagnoseSoftLock(game, core, core.isExposed);
  assert.strictEqual(before.noVisibleMove, true);
  const recovery = core.recoverSystemSoftLock(game);
  assert(recovery && recovery.noVisibleMove);
  assert.strictEqual(game.deadlockRecoveries, 1);
  assert(core.findVisiblePoint(game, game.items[0]), '恢复后低牌应可拾取');
  checks += 1;
}

// 七格满是合法策略失败，不属于系统软锁，不能被自动消除或自动通关。
// 使用最小状态机夹具，避免真实订单/三同自动消耗干扰失败条件。
{
  const game = blankGame();
  for (let id = 10; id < 16; id += 1) {
    addCard(game, id, 0.1 + (id - 10) * 0.02, 0.7, 1);
    game.items[id].type = `unused-${id}`;
    game.items[id].status = 'slot';
    game.slots.push(id);
  }
  addCard(game, 20, 0.5, 0.3, 1);
  game.items[20].type = 'unused-20';
  const result = core.clickItem(game, 20, { x: 0.6, y: 0.36 });
  assert.strictEqual(result.ok, true);
  assert.strictEqual(result.lost, true);
  assert.strictEqual(game.phase, 'lost');
  assert.strictEqual(game.slots.length, 7);
  assert.strictEqual(game.deadlockRecoveries, 0);
  const after = core.clickItem(game, 20, { x: 0.6, y: 0.36 });
  assert.strictEqual(after.ok, false);
  assert.strictEqual(after.reason, 'not_playing');
  checks += 1;
}

console.log(`糖葫芦精确拾取与恢复测试通过：${checks} 组检查（窄边、重叠、圆角、空白、旋转、提示、真实通关、订单恢复、正常失败）。`);
