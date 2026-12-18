'use strict';

const assert = require('assert');
const core = require('../vendor/sort-core');
const theme = require('../vendor/sort-core/theme');
const recipes = require('../vendor/sort-core/core/recipes');
const { pointOnSkewer } = require('../src/skewer-animation');

let checks = 0;

// 1. 六格位置是唯一契约：3格=1/3/5，4/5/6格从1连续向下。
{
  assert.deepStrictEqual(recipes.positionNumbers(3), [1, 3, 5]);
  assert.deepStrictEqual(recipes.positionNumbers(4), [1, 2, 3, 4]);
  assert.deepStrictEqual(recipes.positionNumbers(5), [1, 2, 3, 4, 5]);
  assert.deepStrictEqual(recipes.positionNumbers(6), [1, 2, 3, 4, 5, 6]);
  assert.strictEqual(recipes.SKEWER_POSITION_COUNT, 6);
  assert.strictEqual(recipes.unitsForType(theme.itemTypes, 'apple'), 2);
  assert.strictEqual(recipes.unitsForType(theme.itemTypes, 'grape'), 1);

  const target = { x: 100, top: 20, fruitTop: 0, fruitSpan: 50 };
  const p1 = pointOnSkewer(target, 0, 3, 1);
  const p3 = pointOnSkewer(target, 1, 3, 1);
  const p5 = pointOnSkewer(target, 2, 3, 1);
  assert(p1.y < p3.y && p3.y < p5.y, '1号在最上，5号在下方');
  assert.strictEqual(p1.y, 20);
  assert.strictEqual(p5.y, 60);
  const p6 = pointOnSkewer(target, 5, 6, 1);
  assert.strictEqual(p6.y, 70);
  checks += 1;
}

// 2. 订单总量与占格：苹果1件但占2格；3件新手单不放苹果。
{
  for (const modeKey of Object.keys(theme.modes)) {
    const mode = theme.modes[modeKey];
    let total = 0;
    const distribution = {};
    mode.orderQueue.forEach((raw, index) => {
      const entries = recipes.normalizeRecipe(raw);
      const summary = recipes.summarizeRecipe(entries, theme.itemTypes);
      assert(summary.units >= 3 && summary.units <= 6, `${modeKey} 第${index + 1}单占格异常`);
      assert(summary.capacity >= 3, '不能少于3件');
      if (summary.capacity === 3) assert(!raw.apple, '3件新手单不能放苹果');
      if (raw.apple) assert.strictEqual(raw.apple, 1);
      distribution[summary.units] = (distribution[summary.units] || 0) + 1;
      total += summary.capacity;
    });
    assert(distribution[3] > 0 && distribution[4] > 0 && distribution[5] > 0 && distribution[6] > 0);
    const game = core.createGame(theme, modeKey);
    assert.strictEqual(game.items.length, total);
    assert.strictEqual(game.completedContainers, 0);
    console.log(`${modeKey}: ${mode.orderQueue.length}单 / ${total}件，占格分布`, distribution);
  }
  const practice = core.createGame(theme, 'practice');
  assert.strictEqual(practice.containers.c5.units, 5, '苹果2格 + 山楂3格');
  checks += 1;
}

// 3. 混合单按canonical顺序记录位置，苹果占相邻两格；超额水果留在托盘。
{
  const game = core.createGame(theme, 'practice');
  game.active.skewer = ['mixed'];
  game.pending.skewer = [];
  game.containers.mixed = {
    id: 'mixed',
    type: 'apple',
    channel: 'skewer',
    recipe: [{ type: 'apple', count: 1 }, { type: 'grape', count: 2 }],
    capacity: 3,
    units: 4,
    filled: 0,
    delivered: { apple: 0, grape: 0 },
    placements: [],
  };

  const apple = game.items.find(item => item.type === 'apple' && item.status === 'pile');
  const grape = game.items.filter(item => item.type === 'grape' && item.status === 'pile').slice(0, 3);
  const hawthorn = game.items.find(item => item.type === 'hawthorn' && item.status === 'pile');
  [apple, ...grape, hawthorn].forEach(item => {
    item.status = 'slot';
    game.slots.push(item.id);
  });

  core.drainSlots(game);
  const order = game.containers.mixed;
  assert.strictEqual(order.filled, 3);
  assert.strictEqual(order.units, 4);
  assert.strictEqual(order.placements.length, 3);
  assert.deepStrictEqual(order.placements.map(entry => entry.sequenceIndex), [0, 1, 2]);
  assert.strictEqual(order.placements[0].units, 2);
  assert.strictEqual(order.placements[0].unitIndex, 0);
  assert.strictEqual(order.placements[1].unitIndex, 2);
  assert.strictEqual(order.placements[2].unitIndex, 3);
  const slots = recipes.buildSkewerSlots(order, theme.itemTypes);
  assert.deepStrictEqual(slots.map(slot => slot.unitIndex), [0, 2, 3]);
  assert(game.slots.includes(grape[2].id), '超出需求的第三颗葡萄应留在托盘');
  assert(game.slots.includes(hawthorn.id), '不需要的山楂不能被消耗');
  checks += 1;
}

// 4. 撤销恢复分水果进度和sequenceIndex，重绘不会改变目标顺序。
{
  const game = core.createGame(theme, 'practice');
  game.active.skewer = ['mixed'];
  game.pending.skewer = [];
  game.containers.mixed = {
    id: 'mixed',
    type: 'grape',
    channel: 'skewer',
    recipe: [{ type: 'apple', count: 1 }, { type: 'grape', count: 2 }],
    capacity: 3,
    units: 4,
    filled: 0,
    delivered: { apple: 0, grape: 0 },
    placements: [],
  };
  const grape = game.items.find(item => item.type === 'grape' && item.status === 'pile');
  core.clickItem(game, grape.id);
  assert.strictEqual(game.containers.mixed.delivered.grape, 1);
  assert.strictEqual(game.containers.mixed.placements[0].sequenceIndex, 1, '第一颗葡萄对应目标串第2个位置');
  assert.strictEqual(core.useUndo(game), true);
  assert.strictEqual(game.containers.mixed.filled, 0);
  assert.strictEqual(game.containers.mixed.delivered.grape, 0);
  assert.strictEqual(game.containers.mixed.placements.length, 0);
  checks += 1;
}

// 5. 两关都能按真实solution完成，不因六格限制产生死局。
{
  for (const modeKey of ['practice', 'challenge']) {
    const game = core.createGame(theme, modeKey);
    for (const id of game.solution) {
      if (game.phase !== 'playing') break;
      const item = game.items[id];
      if (item.status !== 'pile') continue;
      const result = core.clickItem(game, id);
      assert(result.ok, `${modeKey} 点击失败：${id}/${result.reason}`);
    }
    assert.strictEqual(game.phase, 'won', `${modeKey} 应通关`);
    assert.strictEqual(game.cleared, game.items.length);
  }
  checks += 1;
}

console.log(`六格糖葫芦测试通过：${checks} 组检查（1/3/5、连续4–6格、苹果2格、顺序、撤销、通关）。`);
