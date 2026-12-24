'use strict';

const assert = require('assert');
const core = require('../vendor/sort-core');
const theme = require('../vendor/sort-core/theme');
const recipes = require('../vendor/sort-core/core/recipes');
const { pointOnSkewer } = require('../src/skewer-animation');

let checks = 0;

// 1. [2026/12/19] 竹签固定长度：水果紧挨着填满顶部 3/4 果位段，
//    3/4/5/6 格都在同一段长度里按占格均分；苹果/梨占 2 格，落点在两格正中。
{
  const close = (a, b) => Math.abs(a - b) < 1e-9;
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
  assert(p1.y < p3.y && p3.y < p5.y, '3格单从上往下紧挨着排');
  assert(close(p1.y, 20 + 50 / 6), '第一颗中心在第一个格的正中');
  assert(close(p3.y, 20 + 50 / 2), '第二颗中心在中间');
  assert(close(p5.y, 20 + 50 * 5 / 6), '第三颗中心在最后格的正中');
  assert(p5.y < 70, '所有水果都在顶部 3/4 果位段内，下面 1/4 留签柄');
  const p6 = pointOnSkewer(target, 5, 6, 1);
  assert(close(p6.y, 20 + 50 * 5.5 / 6), '6格单也填满同一段 3/4 长度，每格更小');
  assert(close(p3.y - p1.y, 50 / 3), '3格单相邻中心距 = 果位段 / 3');
  const sixFirst = pointOnSkewer(target, 0, 6, 1);
  const sixSecond = pointOnSkewer(target, 1, 6, 1);
  assert(close(sixSecond.y - sixFirst.y, 50 / 6), '6格单相邻中心距 = 果位段 / 6');
  const appleCenter = pointOnSkewer(target, 0, 5, 2);
  assert(close(appleCenter.y, 20 + (0 + 1) * (50 / 5)), '苹果占2格，落点在两格正中');
  checks += 1;
}

// 2. 订单总量与占格：大果占2格，每张订单只需满足 3~6 格总占位；不再限制每单大果数量。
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
      if (summary.units === 3) assert(!raw.apple, '3格单不能放苹果');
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

// 2.1 去掉大果每单最多 1 个的限制：同一单可放多个同种/不同种大果，只要不超过 6 格（最多 3 个）。
{
  const multiBigMode = {
    ...theme.modes.practice,
    piles: 4,
    orderQueue: [
      { apple: 2, pear: 1 },
      { watermelon: 3 },
      { starfruit: 2, hawthorn: 2 },
    ],
  };
  core.validateMode(theme, 'practice', multiBigMode);
  assert.throws(() => core.validateMode(theme, 'practice', {
    ...theme.modes.practice,
    orderQueue: [{ apple: 3, hawthorn: 1 }],
  }), /超过上限/, '超过 6 格仍应被校验拒绝');

  const multiTheme = { ...theme, modes: { ...theme.modes, practice: multiBigMode } };
  const game = core.createGame(multiTheme, 'practice');
  assert.strictEqual(game.items.filter(item => item.type === 'apple').length, 2, '允许同一单放 2 个苹果');
  const firstOrder = game.containers[game.active.skewer[0]];
  assert.strictEqual(firstOrder.units, 6);
  const threeWatermelon = game.containers[game.active.skewer[1]];
  assert.strictEqual(threeWatermelon.units, 6);
  assert.strictEqual(threeWatermelon.capacity, 3);
  checks += 1;
}

// 2.2 [2026/12/24] 正式关第17单起切成“同果成块”排列：目标串和实际串法都必须按块连续。
{
  const simpleTypes = { a: {}, b: {} };
  const blocks = recipes.recipeSequence([{ type: 'a', count: 2 }, { type: 'b', count: 2 }], simpleTypes, 'blocks');
  const cycle = recipes.recipeSequence([{ type: 'a', count: 2 }, { type: 'b', count: 2 }], simpleTypes, 'cycle');
  assert.deepStrictEqual(blocks.map(entry => entry.type), ['a', 'a', 'b', 'b']);
  assert.deepStrictEqual(cycle.map(entry => entry.type), ['a', 'b', 'a', 'b']);

  const game = core.createGame(theme, 'challenge');
  assert.strictEqual(game.containers.c0.sequencePattern, 'cycle', '前16单仍是轮转交错');
  assert.strictEqual(game.containers.c15.sequencePattern, 'cycle');
  assert.strictEqual(game.containers.c16.sequencePattern, 'blocks', '第17单开始块状连续');
  assert.strictEqual(game.containers.c69.sequencePattern, 'blocks');
  const staged = game.active.skewer[0];
  assert.strictEqual(game.containers[staged].sequencePattern, 'cycle');
  assert.strictEqual(theme.modes.challenge.grabRule, undefined, '正式关不能再用遮挡视线的只拿果心规则');
  assert(theme.modes.challenge.layoutOptions.layerMix.length > 0, '正式关需要靠相邻混层调整水果分布');
  assert.strictEqual(theme.modes.challenge.layoutOptions.layerShares.length, 6, '正式关需要按 6 层配置水果分布');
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
  // 从下往上串：最下面的葡萄(unitIndex 3)最先串，再往上串 unitIndex 2，最后才是顶上的苹果(unitIndex 0)。
  assert.deepStrictEqual(order.placements.map(entry => entry.sequenceIndex), [2, 1, 0]);
  assert.strictEqual(order.placements[0].units, 1);
  assert.strictEqual(order.placements[0].unitIndex, 3);
  assert.strictEqual(order.placements[1].unitIndex, 2);
  assert.strictEqual(order.placements[2].unitIndex, 0);
  assert.strictEqual(order.placements[2].units, 2);
  const slots = recipes.buildSkewerSlots(order, theme.itemTypes);
  assert.deepStrictEqual(slots.map(slot => slot.unitIndex), [0, 2, 3]);
  assert(slots.every(slot => slot.filled), '四格里三颗水果应全部标成已串好');
  assert(game.slots.includes(grape[2].id), '超出需求的第三颗葡萄应留在托盘');
  assert(game.slots.includes(hawthorn.id), '不需要的山楂不能被消耗');
  checks += 1;
}

// 4. [2026/12/24] sequenceIndex 正确；撤销只撤销托盘里的水果，不回滚已经串上订单的进度。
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
  assert.strictEqual(game.containers.mixed.placements[0].sequenceIndex, 2, '第一颗葡萄从最下面串上去，对应目标串最下方那格');

  // 苹果不是当前该串的水果，点它会进托盘；撤销只能把它从托盘拿回来，已经串好的葡萄不能回滚。
  const apple = game.items.find(item => item.type === 'apple' && item.status === 'pile');
  core.clickItem(game, apple.id);
  assert(game.slots.includes(apple.id), '点错的水果应进托盘');
  assert.strictEqual(game.containers.mixed.filled, 1);
  assert.strictEqual(core.useUndo(game), true);
  assert.strictEqual(apple.status, 'pile');
  assert.strictEqual(game.slots.includes(apple.id), false);
  assert.strictEqual(game.containers.mixed.filled, 1, '撤销托盘不改变已串好的订单进度');
  assert.strictEqual(game.containers.mixed.delivered.grape, 1);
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

// 6. 从下往上串：苹果+山楂必须在最下面先串山楂，苹果点早了先留在托盘；
//    轮到的水果一进托盘，会把托盘里等着的苹果一起自动补上。
{
  const game = core.createGame(theme, 'practice');
  game.active.skewer = ['bottomup'];
  game.pending.skewer = [];
  game.slots = [];
  game.containers.bottomup = {
    id: 'bottomup',
    type: 'apple',
    channel: 'skewer',
    recipe: [{ type: 'apple', count: 1 }, { type: 'hawthorn', count: 2 }],
    capacity: 3,
    units: 4,
    filled: 0,
    delivered: { apple: 0, hawthorn: 0 },
    placements: [],
  };
  const apple = game.items.find(item => item.type === 'apple' && item.status === 'pile');
  const haws = game.items.filter(item => item.type === 'hawthorn' && item.status === 'pile').slice(0, 2);

  core.clickItem(game, apple.id);
  const order = game.containers.bottomup;
  assert.strictEqual(order.filled, 0, '苹果还轮不到，不能先串上去');
  assert(game.slots.includes(apple.id), '苹果应先留在托盘');
  const blocked = core.describeOrderBlock(game, 'apple');
  assert(blocked && blocked.nextType === 'hawthorn', '错序时应指出下一步要先串山楂');

  core.clickItem(game, haws[0].id);
  assert.strictEqual(order.placements[0].type, 'hawthorn');
  assert.strictEqual(order.placements[0].unitIndex, 3, '第一颗山楂串在最下面（5号位，苹果占两格）');
  assert(game.slots.includes(apple.id), '只串了一颗山楂，苹果继续留在托盘');

  const result = core.clickItem(game, haws[1].id);
  assert.strictEqual(result.completed, true, '第二颗山楂串上后应完成订单');
  // 托盘里的苹果被自动补到最上面（1-2号位），顺序固定为自下而上 3,2,0。
  assert.deepStrictEqual(order.placements.map(entry => entry.unitIndex), [3, 2, 0]);
  assert.strictEqual(order.placements[2].type, 'apple');
  checks += 1;
}

// 7. 多个客人都要同一种水果：优先串给剩下水果最少的订单，一样多就放左边。
{
  const makeOrder = id => ({
    id,
    type: 'hawthorn',
    channel: 'skewer',
    recipe: [{ type: 'hawthorn', count: 3 }],
    capacity: 3,
    units: 3,
    filled: 1,
    delivered: { hawthorn: 1 },
    placements: [{ itemId: null, type: 'hawthorn', units: 1, unitIndex: 2, sequenceIndex: 2 }],
  });
  const game = core.createGame(theme, 'practice');
  game.active.skewer = ['left', 'right'];
  game.pending.skewer = [];
  game.slots = [];
  game.containers.left = makeOrder('left');
  game.containers.right = makeOrder('right');
  game.containers.right.filled = 2;
  game.containers.right.delivered.hawthorn = 2;
  game.containers.right.placements.push({ itemId: null, type: 'hawthorn', units: 1, unitIndex: 1, sequenceIndex: 1 });
  const haw = game.items.find(item => item.type === 'hawthorn' && item.status === 'pile');
  core.clickItem(game, haw.id);
  assert.strictEqual(game.containers.right.filled, 3, '应优先串给剩下水果最少的右边订单');
  assert.strictEqual(game.containers.left.filled, 1);

  const game2 = core.createGame(theme, 'practice');
  game2.active.skewer = ['left', 'right'];
  game2.pending.skewer = [];
  game2.slots = [];
  game2.containers.left = makeOrder('left');
  game2.containers.right = makeOrder('right');
  const haw2 = game2.items.find(item => item.type === 'hawthorn' && item.status === 'pile');
  core.clickItem(game2, haw2.id);
  assert.strictEqual(game2.containers.left.filled, 2, '两边一样多时应放到左边订单');
  assert.strictEqual(game2.containers.right.filled, 1);
  checks += 1;
}

// 8. [2026/12/19] 指定订单串子：类型/顺序对得上才直接穿进这一单，否则退回普通出锅处理。
{
  const game = core.createGame(theme, 'practice');
  const containerId = game.active.skewer[0];
  const container = game.containers[containerId];
  const wantedType = container.recipe[0].type;
  const item = game.items.find(entry => entry.type === wantedType && entry.status === 'pile');
  const result = core.clickItem(game, item.id, undefined, { containerId });
  assert.strictEqual(result.ok, true);
  assert.strictEqual(result.targeted, true, '拖到正确串子上应直接串进这一单');
  assert(container.placements.some(entry => entry.itemId === item.id));

  // 拖到不匹配的另一单：不串给错误订单，按普通出锅自动处理。
  const otherId = game.active.skewer[1];
  const otherWanted = game.containers[otherId].recipe[0].type;
  const wrongItem = game.items.find(entry => entry.type !== otherWanted && entry.status === 'pile' && entry.type === wantedType);
  if (wrongItem) {
    const res2 = core.clickItem(game, wrongItem.id, undefined, { containerId: otherId });
    assert.strictEqual(res2.ok, true);
    assert.strictEqual(res2.targeted, false, '不匹配的串子不能强塞');
    assert(!game.containers[otherId].placements.some(entry => entry.itemId === wrongItem.id));
  }
  checks += 1;
}

console.log(`六格糖葫芦测试通过：${checks} 组检查（1/3/5、连续4–6格、苹果2格、从下往上串、多单分配、顺序、撤销、通关、指定订单）。`);
