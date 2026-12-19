'use strict';

const assert = require('assert');
const { createController } = require('../src/controller');
const { createRenderer } = require('../src/render');
const { PHASE, TIMING, createSkewerAnimator, pointOnSkewer } = require('../src/skewer-animation');

let checks = 0;
let clock = 100000;

function makeController() {
  const events = [];
  const controller = createController({
    now: () => clock,
    save: { practiceCompleted: true, best: {} },
    loadSave: () => ({ practiceCompleted: true, best: {} }),
    saveProgress: () => ({ practiceCompleted: true, best: {} }),
    track: name => events.push(name),
  });
  controller.app.layout = { width: 393, height: 852, dpr: 1, safeTop: 53, safeBottom: 8 };
  return { controller, app: controller.app, events };
}

function renderFrame(app) {
  const ctx = new Proxy({}, {
    get(target, key) {
      if (key === 'createLinearGradient' || key === 'createRadialGradient') {
        return () => ({ addColorStop() {} });
      }
      if (!(key in target)) target[key] = function noop() {};
      return target[key];
    },
    set(target, key, value) {
      target[key] = value;
      return true;
    },
  });
  createRenderer(ctx)(app);
}

function startPractice() {
  const { controller, app } = makeController();
  assert(controller.startMode('practice'));
  renderFrame(app);
  return { controller, app, game: app.game };
}

function tapVisibleItem(controller, app, predicate) {
  const hit = app.ui.hits.slice().reverse().find(entry => (
    entry.action === 'item'
    && entry.visiblePoint
    && (!predicate || predicate(app.game.items[entry.payload]))
  ));
  assert(hit, '应找到可点击水果');
  const result = controller.tap(hit.visiblePoint.x, hit.visiblePoint.y, clock);
  assert(result && result.action === 'item', `点击应命中水果：${JSON.stringify(result)}`);
  return hit.payload;
}

// 纯状态机：四个阶段按时间推进，最终归位并清理。
{
  const animator = createSkewerAnimator({ now: () => clock });
  const target = { x: 200, top: 100, fruitTop: 39, fruitSpan: 40 };
  const to = pointOnSkewer(target, 1, 3);
  assert(pointOnSkewer(target, 0, 3).y < pointOnSkewer(target, 1, 3).y, '第1颗在1号位（最上）');
  assert(pointOnSkewer(target, 1, 3).y < pointOnSkewer(target, 2, 3).y, '第2颗在3号位，第3颗在5号位');
  animator.start([{ itemId: 7, type: 'pot-to-skewer', from: { x: 80, y: 400 }, to }], clock);
  let state = animator.frame(clock)[0];
  assert.strictEqual(state.phase, PHASE.LIFT);
  clock += TIMING.lift * 1000 + 1;
  state = animator.frame(clock)[0];
  assert.strictEqual(state.phase, PHASE.FLIGHT);
  clock += TIMING.flight * 1000 + 1;
  state = animator.frame(clock)[0];
  assert.strictEqual(state.phase, PHASE.THREAD);
  clock += TIMING.thread * 1000 + 1;
  state = animator.frame(clock)[0];
  assert.strictEqual(state.phase, PHASE.SEATED);
  assert(Math.abs(state.x - to.x) < 0.001);
  assert(Math.abs(state.y - to.y) < 0.001);
  clock += TIMING.seated * 1000 + 1;
  assert.strictEqual(animator.frame(clock).length, 0);
  checks += 1;
}

// 点中当前订单水果：生成锅→竹签事件，目标来自点击前的真实订单签。
{
  const { controller, app, game } = startPractice();
  const wantedType = game.containers[game.active.skewer[0]].recipe[0].type;
  const id = tapVisibleItem(controller, app, item => item.type === wantedType);
  const events = app.lastResult.animationEvents;
  assert.strictEqual(events.length, 1);
  assert.strictEqual(events[0].itemId, id);
  assert.strictEqual(events[0].type, 'pot-to-skewer');
  assert(events[0].to && Number.isFinite(events[0].x === undefined ? events[0].to.x : 0));
  assert(app.skewerTargets[events[0].containerId || game.active.skewer[0]] || events[0].to);
  assert.strictEqual(game.lastDrain.length, 1);
  assert.strictEqual(game.lastDrain[0].itemId, id);
  assert.strictEqual(game.lastDrain[0].slotIndex, 2, '第一颗要从最下面（5号位）往上串');
  clock += 320;
  controller.updateFrame(clock);
  assert(app.skewerAnimations.length >= 1);
  checks += 1;
}

// 不匹配当前订单：生成锅→托盘事件，不伪造穿串目标。
{
  const { controller, app, game } = startPractice();
  const wanted = new Set();
  game.active.skewer.forEach(id => game.containers[id].recipe.forEach(entry => wanted.add(entry.type)));
  const id = tapVisibleItem(controller, app, item => !wanted.has(item.type));
  const events = app.lastResult.animationEvents;
  assert.strictEqual(events.length, 1);
  assert.strictEqual(events[0].itemId, id);
  assert.strictEqual(events[0].type, 'pot-to-tray');
  assert.strictEqual(game.items[id].status, 'slot');
  assert(game.slots.includes(id));
  checks += 1;
}

// 托盘旧果被新果自动消耗：旧果从原托盘格飞向竹签，而不是从锅起飞。
{
  const { controller, app, game } = startPractice();
  const containerId = game.active.skewer[0];
  const wantedType = game.containers[containerId].type;
  const oldId = tapVisibleItem(controller, app, item => item.type === wantedType);
  assert.strictEqual(game.lastDrain[0].itemId, oldId);

  // 先找一个非订单水果留在托盘，再补两颗同类型订单果不会触发旧果消耗。
  // 这里直接构造“托盘已有两颗目标果，再点第三颗”的稳定场景。
  const g = game;
  g.history = [];
  g.slots.forEach(id => { g.items.find(item => item.id === id).status = 'pile'; });
  g.slots = [];
  const same = g.items.filter(item => item.status === 'pile' && item.type === wantedType).slice(0, 3);
  same.slice(0, 2).forEach(item => {
    item.status = 'slot';
    g.slots.push(item.id);
  });
  g.containers[containerId].filled = 0;
  g.containers[containerId].placements = [];
  Object.keys(g.containers[containerId].delivered).forEach(type => {
    g.containers[containerId].delivered[type] = 0;
  });
  renderFrame(app);
  const oldFirst = g.slots[0];
  const thirdHit = app.ui.hits.slice().reverse().find(hit => hit.action === 'item' && hit.payload === same[2].id && hit.visiblePoint);
  assert(thirdHit, '第三颗目标果应有可见点');
  controller.tap(thirdHit.visiblePoint.x, thirdHit.visiblePoint.y, clock + 200);
  const drains = g.lastDrain;
  assert.strictEqual(drains.length, 3, '三颗同类应依次穿签');
  assert.deepStrictEqual(drains.slice(0, 2).map(drain => drain.itemId), same.slice(0, 2).map(item => item.id));
  assert.strictEqual(drains[2].itemId, same[2].id);
  const events = app.lastResult.animationEvents;
  const oldEvent = events.find(event => event.itemId === oldFirst);
  assert(oldEvent, '应有旧托盘果的穿串动画');
  assert.strictEqual(oldEvent.type, 'tray-to-skewer');
  const oldTray = app.slotRects[0];
  assert(Math.abs(oldEvent.from.x - oldTray.x) < 0.001, '第一颗旧果应从点击前的0号托盘格起飞');
  assert(Math.abs(oldEvent.from.y - oldTray.y) < 0.001);
  assert.strictEqual(events.filter(event => event.type === 'tray-to-skewer').length, 2);
  assert(
    events[0].to.x !== events[1].to.x || events[0].to.y !== events[1].to.y,
    '两颗果应落到同一签的不同位置',
  );
  checks += 1;
}

// 第三颗完成订单、队列立即补位时，仍飞向点击前记录的原容器签位。
{
  const { controller, app, game } = startPractice();
  const containerId = game.active.skewer[0];
  const container = game.containers[containerId];
  const wantedType = container.recipe[0].type;
  const same = game.items.filter(item => item.type === wantedType).slice(0, 3);
  same.slice(0, 2).forEach(item => {
    item.status = 'slot';
    game.slots.push(item.id);
  });
  renderFrame(app);
  const targetBefore = { ...app.skewerTargets[containerId] };
  const hit = app.ui.hits.slice().reverse().find(entry => entry.action === 'item' && entry.payload === same[2].id && entry.visiblePoint);
  assert(hit);
  controller.tap(hit.visiblePoint.x, hit.visiblePoint.y, clock + 300);
  const event = app.lastResult.animationEvents.find(entry => entry.itemId === same[2].id);
  assert(event, '第三颗应有动画');
  // 从下往上串：最后补上的第三颗落在最上面（1号位）。
  const expected = pointOnSkewer(targetBefore, 0, 3);
  assert(Math.abs(event.to.x - expected.x) < 0.001);
  assert(Math.abs(event.to.y - expected.y) < 0.001);
  assert(!game.active.skewer.includes(containerId), '原订单应已完成并移出活动队列');
  // [CHG-20261219-COMPLETEFX] 完成后要留一张金光反馈卡在原位置，而不是立刻凭空消失。
  assert(app.completionFx && app.completionFx.length === 1, '完成后应有一张完成反馈卡');
  assert.strictEqual(app.completionFx[0].slotIndex, 0);
  assert.strictEqual(app.completionFx[0].capacity, 3);
  renderFrame(app); // 金光/粒子/滑出渲染不应报错
  clock += 1200;
  controller.updateFrame(clock);
  assert.strictEqual(app.completionFx.length, 0, '反馈播完应自动清理');
  checks += 1;
}

// 重开清空旧动画，避免上一局果实飞到新订单。
{
  const { controller, app } = startPractice();
  tapVisibleItem(controller, app);
  assert(app.lastResult.animationEvents.length > 0);
  controller.startMode('challenge');
  assert.strictEqual(app.skewerAnimations.length, 0);
  assert.strictEqual(app.lastResult, null);
  checks += 1;
}

// [CHG-20261219-DRAG] 拖到指定订单卡上：直接串给这一单，并推进新手教程的“拖动”步骤。
{
  const { controller, app, game } = startPractice();
  assert.strictEqual(app.tutorial.tapDone, false);
  const containerId = game.active.skewer[1];
  const container = game.containers[containerId];
  const wantedType = container.recipe[0].type;
  const hit = app.ui.hits.slice().reverse().find(entry => (
    entry.action === 'item'
    && entry.visiblePoint
    && game.items[entry.payload].type === wantedType
  ));
  assert(hit, '应找到可拖动的目标水果');
  const card = app.orderCards[containerId];
  assert(card, '订单卡应登记拖放热区');
  controller.touchStart(hit.visiblePoint.x, hit.visiblePoint.y, clock + 100);
  controller.touchMove(hit.visiblePoint.x - 18, hit.visiblePoint.y - 18, clock + 120);
  controller.touchMove(card.x + card.w / 2, card.y + card.h / 2, clock + 140);
  assert.strictEqual(app.drag && app.drag.out, true, '拖到订单卡时应已出锅');
  assert.strictEqual(app.drag.targetContainerId, containerId);
  controller.touchEnd(card.x + card.w / 2, card.y + card.h / 2, clock + 160);
  assert.strictEqual(game.items[hit.payload].status, 'done');
  assert(container.placements.some(entry => entry.itemId === hit.payload), '水果应串进被拖到的订单');
  const dragEvent = app.lastResult.animationEvents.find(entry => entry.itemId === hit.payload);
  assert(dragEvent && dragEvent.type === 'pot-to-skewer');
  assert.strictEqual(app.tutorial.dragDone, true, '拖动成功后教程记为已学会');
  checks += 1;
}

// [CHG-20261219-DRAG] 拖出锅外又拖回锅里松手：出锅已锁死，仍按出锅处理；锅内小幅拖动松手=取消。
{
  const { controller, app, game } = startPractice();
  const board = app.boardRect;
  const cx = board.x + board.w / 2;
  const cy = board.y + board.h / 2;
  const outside = cy - board.w * 0.48 * 0.885 - 12;
  // 选一颗不属于任何活动订单的水果：出锅后只能进托盘。
  const activeTypes = new Set();
  game.active.skewer.forEach(id => game.containers[id].recipe.forEach(entry => activeTypes.add(entry.type)));
  const hit = app.ui.hits.slice().reverse().find(entry => (
    entry.action === 'item' && entry.visiblePoint && !activeTypes.has(game.items[entry.payload].type)
  ));
  assert(hit);
  controller.touchStart(hit.visiblePoint.x, hit.visiblePoint.y, clock + 10);
  controller.touchMove(cx, outside, clock + 20);
  controller.touchMove(cx, cy, clock + 30);
  controller.touchEnd(cx, cy, clock + 40);
  assert.strictEqual(game.items[hit.payload].status, 'slot', '出锅后拖回锅里也不能取消，应进托盘');

  // 锅内拖动但没出锅：松手取消，水果留在锅里。
  const hit2 = app.ui.hits.slice().reverse().find(entry => (
    entry.action === 'item' && entry.visiblePoint && game.items[entry.payload].status === 'pile'
  ));
  const movesBefore = game.moves;
  controller.touchStart(hit2.visiblePoint.x, hit2.visiblePoint.y, clock + 100);
  controller.touchMove(hit2.visiblePoint.x + 12, hit2.visiblePoint.y + 4, clock + 120);
  controller.touchEnd(hit2.visiblePoint.x + 12, hit2.visiblePoint.y + 4, clock + 140);
  assert.strictEqual(game.items[hit2.payload].status, 'pile');
  assert.strictEqual(game.moves, movesBefore);
  checks += 1;
}

console.log(`穿串状态机测试通过：${checks} 组检查（阶段计时、锅到签、锅到托盘、旧果到签、订单补位目标、拖拽指定订单、出锅锁死、重开清理）。`);
